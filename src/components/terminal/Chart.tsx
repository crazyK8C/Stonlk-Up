// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useRef, useState } from 'react';
import type { Candle } from './market';
import type { Fill } from './exercises';

const UP = '#f5a524';
const DOWN = '#6b6b6b';
const AMBER = '#f5a524';

type Line = { price: number; label: string; color: string; dash?: string };

export function Chart({
  candles,
  revealed,
  now,
  lines,
  fills,
  checkpoints,
}: {
  candles: Candle[];
  revealed: number;
  /** Index of the first hidden bar: the moment the decision is made. */
  now: number;
  lines: Line[];
  fills: Fill[];
  checkpoints: number[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 360 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: Math.max(280, e.contentRect.width), h: Math.max(200, e.contentRect.height) }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const padL = 8;
  const padR = 64;
  const padT = 12;
  const padB = 22;
  const shown = candles.slice(0, revealed);
  const prices = [...shown.flatMap((c) => [c.h, c.l]), ...lines.map((l) => l.price)];
  let lo = Math.min(...prices);
  let hi = Math.max(...prices);
  const pad = (hi - lo) * 0.06 || hi * 0.02;
  lo -= pad;
  hi += pad;
  const slot = (w - padL - padR) / candles.length;
  const x = (i: number) => padL + slot * (i + 0.5);
  const y = (p: number) => padT + (1 - (p - lo) / (hi - lo)) * (h - padT - padB);
  const body = Math.max(1, slot * 0.62);
  const ticks = Array.from({ length: 6 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 6);
  const last = shown[shown.length - 1];
  const fmt = (p: number) => p.toFixed(p >= 1000 ? 0 : 1);

  return (
    <div ref={box} className="relative h-full w-full">
      <svg width={w} height={h} className="block" role="img" aria-label="Model market price chart">
        <defs>
          <pattern id="hidden-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.05)" strokeWidth="2" />
          </pattern>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.045)" />
            <text x={w - padR + 8} y={y(t) + 3} className="fill-[#6b6b6b] font-mono text-[10px]">
              {fmt(t)}
            </text>
          </g>
        ))}

        {/* The future stays hatched until it is revealed */}
        {revealed < candles.length && (
          <g>
            <rect
              x={x(revealed) - slot / 2}
              y={padT}
              width={w - padR - (x(revealed) - slot / 2)}
              height={h - padT - padB}
              fill="url(#hidden-hatch)"
            />
            {revealed <= now && (
              <text
                x={(x(revealed) + w - padR) / 2}
                y={(h - padB) / 2}
                textAnchor="middle"
                className="fill-[#4a4a4a] font-mono text-[10px] uppercase tracking-[0.2em]"
              >
                Hidden until you commit
              </text>
            )}
          </g>
        )}

        <line x1={x(now) - slot / 2} x2={x(now) - slot / 2} y1={padT} y2={h - padB} stroke="rgba(245,165,36,0.35)" strokeDasharray="2 3" />
        <text x={x(now) - slot / 2 + 4} y={padT + 10} className="fill-[#f5a524] font-mono text-[9px] uppercase tracking-widest">
          Decision
        </text>

        {checkpoints.map((c) => (
          <line
            key={c}
            x1={x(now + c)}
            x2={x(now + c)}
            y1={h - padB}
            y2={h - padB + 4}
            stroke={now + c < revealed ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.15)'}
          />
        ))}

        {shown.map((c, i) => {
          const color = c.c >= c.o ? UP : DOWN;
          return (
            <g key={i}>
              <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth="1" />
              <rect
                x={x(i) - body / 2}
                y={y(Math.max(c.o, c.c))}
                width={body}
                height={Math.max(1, Math.abs(y(c.o) - y(c.c)))}
                fill={color}
              />
            </g>
          );
        })}

        {lines.map((l) => (
          <g key={l.label}>
            <line
              x1={padL}
              x2={w - padR}
              y1={y(l.price)}
              y2={y(l.price)}
              stroke={l.color}
              strokeOpacity="0.75"
              strokeDasharray={l.dash ?? '5 4'}
            />
            <rect x={w - padR + 2} y={y(l.price) - 8} width={padR - 4} height={16} rx="2" fill={l.color} fillOpacity="0.18" />
            <text x={w - padR + 6} y={y(l.price) + 3} className="font-mono text-[10px]" fill={l.color}>
              {l.label} {fmt(l.price)}
            </text>
          </g>
        ))}

        {fills.map((f, i) => (
          <path
            key={i}
            d={
              f.action === 'add'
                ? `M${x(f.bar)} ${y(f.price) + 4} l-5 8 h10 z`
                : `M${x(f.bar)} ${y(f.price) - 4} l-5 -8 h10 z`
            }
            fill={f.action === 'add' ? AMBER : f.action === 'target' ? UP : f.action === 'stop' ? DOWN : '#e5e7eb'}
          />
        ))}

        {last && (
          <g>
            <rect x={w - padR + 2} y={y(last.c) - 8} width={padR - 4} height={16} rx="2" fill={AMBER} />
            <text x={w - padR + 6} y={y(last.c) + 3} className="fill-black font-mono text-[10px] font-semibold">
              {fmt(last.c)}
            </text>
          </g>
        )}

        <text x={padL} y={h - 6} className="fill-[#6b6b6b] font-mono text-[10px]">
          Day −{now}
        </text>
        <text x={x(now) - slot / 2} y={h - 6} textAnchor="middle" className="fill-[#6b6b6b] font-mono text-[10px]">
          Day 0
        </text>
        <text x={w - padR} y={h - 6} textAnchor="end" className="fill-[#6b6b6b] font-mono text-[10px]">
          Day +{candles.length - now}
        </text>
      </svg>
    </div>
  );
}
