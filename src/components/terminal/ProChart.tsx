// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
// The Lab's interactive chart, built on TradingView Lightweight Charts (Apache-2.0; the
// TradingView attribution logo stays on, as its licence requires). Drag to scroll back and
// forth, wheel or pinch to zoom, crosshair for exact values. The future stays hidden.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type SeriesType,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import { Check, Maximize2, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Candle } from './market';
import type { Fill } from './exercises';
import { INDICATORS, bollinger, ema, macd, rsi, sma, type IndicatorId, type Series } from './indicators';
import { load, save } from './store';

const A = '#f5a524';
const DOWN = '#6b6b6b';
const GREY = ['#e4e4e4', '#a1a1a1', '#6b6b6b'];
const BASE = Date.UTC(2020, 0, 1) / 1000;
const IND_KEY = 'stonkup.terminal.indicators';
const NO_FLAGS: { bar: number; label: string }[] = [];

type Line = { price: number; label: string; color: string; dash?: string };

const tOf = (i: number) => (BASE + i * 86400) as UTCTimestamp;
const iOf = (t: Time) => Math.round(((t as number) - BASE) / 86400);
const fmt = (p: number) => p.toFixed(p >= 1000 ? 0 : 1);
const vol = (v: number) => (v >= 1e7 ? `${(v / 1e7).toFixed(2)}Cr` : v >= 1e5 ? `${(v / 1e5).toFixed(1)}L` : `${Math.round(v / 1e3)}K`);

export function ProChart({
  candles,
  revealed,
  now,
  lines,
  fills,
  checkpoints,
  flags = NO_FLAGS,
  focus,
}: {
  candles: Candle[];
  revealed: number;
  /** Index of the first hidden bar: the moment the decision is made. */
  now: number;
  lines: Line[];
  fills: Fill[];
  checkpoints: number[];
  /** Numbered rings on the bars the debrief talks about. */
  flags?: { bar: number; label: string }[];
  /** Scrolls the chart to centre on a bar; a new key repeats the move. */
  focus?: { bar: number; key: number } | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const main = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const markers = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const extras = useRef<ISeriesApi<SeriesType>[]>([]);
  const priceLines = useRef<IPriceLine[]>([]);
  const [on, setOn] = useState<IndicatorId[]>(() => load(IND_KEY, ['vol', 'sma20']));
  const [menu, setMenu] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [overlay, setOverlay] = useState({ future: -1, decision: -1, right: 0, height: 0, cps: [] as number[] });

  const dayLabel = (i: number) => {
    const d = i - now + 1;
    return d === 0 ? 'Day 0' : `Day ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
  };
  const labelRef = useRef(dayLabel);
  labelRef.current = dayLabel;

  // Create the chart once.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const c = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#6b6b6b',
        fontFamily: '"Geist Mono", ui-monospace, monospace',
        fontSize: 10,
        attributionLogo: true,
        panes: { separatorColor: '#1c1c1c', separatorHoverColor: 'rgba(245,165,36,0.25)' },
      },
      grid: { vertLines: { color: 'rgba(255,255,255,0.025)' }, horzLines: { color: 'rgba(255,255,255,0.04)' } },
      rightPriceScale: { borderColor: '#1c1c1c' },
      timeScale: {
        borderColor: '#1c1c1c',
        rightOffset: 2,
        tickMarkFormatter: (t: Time) => labelRef.current(iOf(t)),
      },
      localization: { timeFormatter: (t: Time) => labelRef.current(iOf(t)), priceFormatter: fmt },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#5c5c5c', labelBackgroundColor: '#262626', style: LineStyle.Dashed },
        horzLine: { color: '#5c5c5c', labelBackgroundColor: '#262626', style: LineStyle.Dashed },
      },
      // Vertical swipes scroll the page on phones; horizontal drags scroll the chart.
      handleScroll: { vertTouchDrag: false },
    });
    const s = c.addSeries(CandlestickSeries, {
      upColor: A,
      downColor: DOWN,
      borderVisible: false,
      wickUpColor: A,
      wickDownColor: DOWN,
      priceLineColor: A,
    });
    chart.current = c;
    main.current = s;
    markers.current = createSeriesMarkers(s, []);
    c.subscribeCrosshairMove((p) => setHover(p.time === undefined ? null : iOf(p.time)));
    return () => {
      c.remove();
      chart.current = null;
      main.current = null;
      markers.current = null;
      extras.current = [];
      priceLines.current = [];
    };
  }, []);

  // Price bars: only what has been revealed, plus empty slots so the axis spans the whole run.
  useEffect(() => {
    main.current?.setData(
      candles.map((k, i) => (i < revealed ? { time: tOf(i), open: k.o, high: k.h, low: k.l, close: k.c } : { time: tOf(i) })),
    );
  }, [candles, revealed]);

  // A new market shows the whole run, history and hidden future, at once.
  // Done after layout: before the chart has a size the range is ignored.
  const fit = () => chart.current?.timeScale().setVisibleLogicalRange({ from: -1, to: candles.length + 1 });
  useEffect(() => {
    const id = requestAnimationFrame(() => fit());
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles]);

  // Indicators, recomputed from revealed bars only.
  useEffect(() => {
    const c = chart.current;
    if (!c) return;
    for (const s of extras.current) c.removeSeries(s);
    extras.current = [];
    while (c.panes().length > 1) c.removePane(c.panes().length - 1);
    const shown = candles.slice(0, revealed);
    const close = shown.map((k) => k.c);
    const line = (vals: Series, color: string, pane = 0, width: 1 | 2 = 1, style: LineStyle = LineStyle.Solid) => {
      const s = c.addSeries(
        LineSeries,
        { color, lineWidth: width, lineStyle: style, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false },
        pane,
      );
      s.setData(vals.flatMap((v, i) => (v === null ? [] : [{ time: tOf(i), value: v }])));
      extras.current.push(s);
      return s;
    };
    if (on.includes('vol')) {
      const v = c.addSeries(
        HistogramSeries,
        { priceScaleId: 'vol', priceLineVisible: false, lastValueVisible: false, priceFormat: { type: 'volume' } },
        0,
      );
      c.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
      v.setData(shown.map((k, i) => ({ time: tOf(i), value: k.v, color: k.c >= k.o ? 'rgba(245,165,36,0.35)' : 'rgba(107,107,107,0.45)' })));
      extras.current.push(v);
    }
    if (on.includes('sma20')) line(sma(close, 20), A, 0, 1);
    if (on.includes('sma50')) line(sma(close, 50), GREY[0], 0, 1);
    if (on.includes('ema20')) line(ema(close, 20), GREY[1], 0, 1, LineStyle.Dashed);
    if (on.includes('bb')) {
      const b = bollinger(close);
      line(b.up, GREY[2], 0, 1, LineStyle.Dotted);
      line(b.mid, GREY[2], 0, 1);
      line(b.lo, GREY[2], 0, 1, LineStyle.Dotted);
    }
    let pane = 1;
    if (on.includes('rsi')) {
      const r = line(rsi(close), A, pane, 1);
      r.createPriceLine({ price: 70, color: '#333', lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: '' });
      r.createPriceLine({ price: 30, color: '#333', lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: '' });
      pane++;
    }
    if (on.includes('macd')) {
      const m = macd(close);
      const h = c.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane);
      h.setData(
        m.hist.flatMap((v, i) =>
          v === null ? [] : [{ time: tOf(i), value: v, color: v >= 0 ? 'rgba(245,165,36,0.5)' : 'rgba(107,107,107,0.6)' }],
        ),
      );
      extras.current.push(h);
      line(m.line, GREY[0], pane, 1);
      line(m.signal, A, pane, 1, LineStyle.Dashed);
    }
    // Oscillator panes stay smaller than the price pane.
    const panes = c.panes();
    panes.forEach((p, i) => p.setStretchFactor(i === 0 ? 3 : 1));
  }, [candles, revealed, on]);

  // Entry, stop and target as labelled price lines.
  useEffect(() => {
    const s = main.current;
    if (!s) return;
    for (const p of priceLines.current) s.removePriceLine(p);
    priceLines.current = lines.map((l) =>
      s.createPriceLine({
        price: l.price,
        color: l.color,
        lineWidth: 1,
        lineStyle: l.dash ? LineStyle.SparseDotted : LineStyle.Dashed,
        axisLabelVisible: true,
        title: l.label,
      }),
    );
  }, [lines]);

  // Fills as arrows on the bars where they happened, and debrief flags as numbered rings.
  useEffect(() => {
    const arrows = fills.map((f) => ({
      time: tOf(f.bar),
      position: f.action === 'add' ? ('belowBar' as const) : ('aboveBar' as const),
      shape: f.action === 'add' ? ('arrowUp' as const) : ('arrowDown' as const),
      color: f.action === 'add' || f.action === 'target' ? A : f.action === 'stop' ? DOWN : '#e4e4e4',
      text: f.action === 'end' ? 'END' : f.action.toUpperCase(),
    }));
    const rings = flags.map((g) => ({
      time: tOf(g.bar),
      position: 'belowBar' as const,
      shape: 'circle' as const,
      color: A,
      text: g.label,
      size: 1.4,
    }));
    markers.current?.setMarkers([...arrows, ...rings].sort((a, b) => (a.time as number) - (b.time as number)));
  }, [fills, flags]);

  // Centre on the bar the debrief points at, keeping the current zoom.
  useEffect(() => {
    const ts = chart.current?.timeScale();
    const r = ts?.getVisibleLogicalRange();
    if (!ts || !r || !focus) return;
    const half = Math.max(10, (r.to - r.from) / 2);
    ts.setVisibleLogicalRange({ from: focus.bar - half, to: focus.bar + half });
  }, [focus]);

  // The decision line, hidden-future hatch and checkpoint ticks follow the chart as it scrolls.
  useEffect(() => {
    const c = chart.current;
    if (!c) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const measure = () => {
      const ts = c.timeScale();
      // Fractional logical indexes are not supported, so edges are measured from bar centres.
      const at = (i: number) => ts.logicalToCoordinate(i as never);
      const x = (logical: number) => {
        const i = Math.floor(logical);
        const a = at(i);
        const b = at(i + 1);
        return a === null || b === null ? -1 : a + (b - a) * (logical - i);
      };
      const right = c.paneSize(0).width;
      setOverlay({
        future: revealed < candles.length ? x(revealed - 0.5) : -1,
        decision: x(now - 0.5),
        right,
        height: c.panes()[0]?.getHeight() ?? 0,
        cps: checkpoints.map((k) => x(now + k - 1)),
      });
    };
    update();
    const ts = c.timeScale();
    ts.subscribeVisibleLogicalRangeChange(update);
    ts.subscribeSizeChange(update);
    return () => {
      cancelAnimationFrame(frame);
      ts.unsubscribeVisibleLogicalRangeChange(update);
      ts.unsubscribeSizeChange(update);
    };
  }, [candles, revealed, now, checkpoints, on]);

  const toggle = (id: IndicatorId) =>
    setOn((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      save(IND_KEY, next);
      return next;
    });

  // Legend: the bar under the crosshair, or the latest revealed bar.
  const idx = hover !== null && hover >= 0 && hover < revealed ? hover : revealed - 1;
  const bar = candles[idx];
  const prev = candles[idx - 1];
  const chg = prev ? ((bar.c - prev.c) / prev.c) * 100 : 0;
  const close = useMemo(() => candles.slice(0, revealed).map((k) => k.c), [candles, revealed]);
  const legendInd = useMemo(() => {
    const out: string[] = [];
    if (on.includes('sma20')) out.push(`SMA20 ${val(sma(close, 20)[idx])}`);
    if (on.includes('sma50')) out.push(`SMA50 ${val(sma(close, 50)[idx])}`);
    if (on.includes('ema20')) out.push(`EMA20 ${val(ema(close, 20)[idx])}`);
    if (on.includes('rsi')) out.push(`RSI ${val(rsi(close)[idx], 0)}`);
    return out;
  }, [close, idx, on]);

  const visible = (x: number) => x >= 0 && x <= overlay.right;
  const futureLeft = Math.max(0, overlay.future);

  return (
    <div className="relative h-full w-full select-none" role="img" aria-label="Price chart. Drag to scroll, scroll or pinch to zoom.">
      <div ref={box} className="absolute inset-0" />

      {/* Hidden future and the decision line, drawn over the price pane */}
      <div className="pointer-events-none absolute left-0 top-0" style={{ width: overlay.right, height: overlay.height }}>
        {overlay.future >= 0 && overlay.future < overlay.right && (
          <div
            className="absolute inset-y-0"
            style={{
              left: futureLeft,
              right: 0,
              backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.045) 0 2px, transparent 2px 8px)',
            }}
          >
            {revealed <= now && (
              <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#4a4a4a]">
                Hidden until you commit
              </span>
            )}
          </div>
        )}
        {visible(overlay.decision) && (
          <div className="absolute inset-y-0 border-l border-dashed border-[#f5a524]/40" style={{ left: overlay.decision }}>
            <span className="absolute bottom-1 left-1 font-mono text-[9px] uppercase tracking-widest text-[#f5a524]">Decision</span>
          </div>
        )}
        {overlay.cps.map((x, i) =>
          visible(x) ? (
            <div
              key={i}
              className={cn('absolute bottom-0 h-2 border-l', now + checkpoints[i] <= revealed ? 'border-white/40' : 'border-white/15')}
              style={{ left: x }}
              title={`Checkpoint, day +${checkpoints[i]}`}
            />
          ) : null,
        )}
      </div>

      {/* Legend and toolbar */}
      <div className="pointer-events-none absolute left-2 right-2 top-9 z-10 sm:right-[200px] sm:top-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10.5px] tabular-nums">
        <span className="text-[#5c5c5c]">{labelRef.current(idx)}</span>
        <span className="text-[#8a8a8a]">
          O <span className="text-[#e4e4e4]">{fmt(bar.o)}</span> H <span className="text-[#e4e4e4]">{fmt(bar.h)}</span> L{' '}
          <span className="text-[#e4e4e4]">{fmt(bar.l)}</span> C <span className="text-[#e4e4e4]">{fmt(bar.c)}</span>
        </span>
        <span style={{ color: chg >= 0 ? A : '#a1a1a1' }}>
          {chg >= 0 ? '+' : ''}
          {chg.toFixed(2)}%
        </span>
        {on.includes('vol') && <span className="text-[#8a8a8a]">V <span className="text-[#e4e4e4]">{vol(bar.v)}</span></span>}
        {legendInd.map((t) => (
          <span key={t} className="hidden text-[#8a8a8a] sm:inline">
            {t}
          </span>
        ))}
      </div>

      <div className="absolute right-2 top-1 z-20 flex items-center gap-1">
        <button
          onClick={fit}
          className="rounded-sm border border-[#262626] bg-black/70 p-1 text-[#8a8a8a] hover:border-[#f5a524]/50 hover:text-white"
          aria-label="Show the whole run"
          title="Show the whole run"
        >
          <Maximize2 className="size-3.5" />
        </button>
        <button
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          className={cn(
            'inline-flex items-center gap-1 rounded-sm border bg-black/70 px-1.5 py-1 font-mono text-[10.5px]',
            menu ? 'border-[#f5a524]/60 text-white' : 'border-[#262626] text-[#8a8a8a] hover:text-white',
          )}
        >
          <SlidersHorizontal className="size-3.5" /> Indicators
          {on.length > 0 && <span className="text-[#f5a524]">{on.length}</span>}
        </button>
        {menu && (
          <div className="absolute right-0 top-8 w-[280px] rounded-sm border border-[#262626] bg-[#0a0a0a] p-1 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.9)]">
            {INDICATORS.map((ind) => {
              const active = on.includes(ind.id);
              return (
                <button
                  key={ind.id}
                  onClick={() => toggle(ind.id)}
                  className="flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left hover:bg-white/[0.04]"
                >
                  <span
                    className="mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-[2px] border"
                    style={{ borderColor: active ? A : '#333', background: active ? A : 'transparent' }}
                  >
                    {active && <Check className="size-3 text-black" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12px] text-white">
                      {ind.label}
                      {ind.pane && <span className="ml-1.5 font-mono text-[9.5px] uppercase text-[#5c5c5c]">own pane</span>}
                    </span>
                    <span className="block text-[11px] leading-snug text-[#6b6b6b]">{ind.what}</span>
                  </span>
                </button>
              );
            })}
            <p className="border-t border-[#1c1c1c] px-2 pb-1 pt-1.5 text-[10.5px] text-[#5c5c5c]">
              Drag to scroll back, scroll or pinch to zoom. Indicators use revealed days only.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function val(v: number | null | undefined, digits = 1) {
  return v === null || v === undefined ? '—' : v.toFixed(digits);
}
