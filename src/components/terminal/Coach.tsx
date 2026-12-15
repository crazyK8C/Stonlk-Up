// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { X } from 'lucide-react';

type Side = 'right' | 'left' | 'bottom' | 'top';
const CARD = 300;

/** Tracks the on-screen box of the element tagged data-tour={id}. */
function useAnchor(id: string | null) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!id) return setRect(null);
    const el = document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
    if (!el) return setRect(null);
    const update = () => setRect(el.getBoundingClientRect());
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [id]);
  return rect;
}

/** Places a card beside the anchor, falling back to below or above when the side is too narrow. */
function place(r: DOMRect, side: Side): CSSProperties {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Phones: a full-width sheet at the top or bottom, away from the panel it points at.
  if (vw < 640) {
    const below = r.top + r.height / 2 < vh / 2;
    return below
      ? { left: 8, right: 8, bottom: 12, width: 'auto', transform: 'none' }
      : { left: 8, right: 8, top: 12, width: 'auto', transform: 'none' };
  }
  const gap = 12;
  let s = side;
  if (s === 'right' && r.right + gap + CARD > vw - 8) s = r.left - gap - CARD > 8 ? 'left' : 'bottom';
  if (s === 'left' && r.left - gap - CARD < 8) s = r.right + gap + CARD < vw - 8 ? 'right' : 'bottom';
  if (s === 'bottom' && r.bottom + 180 > vh) s = 'top';
  const clampX = (x: number) => Math.min(Math.max(8, x), vw - CARD - 8);
  const clampY = (y: number) => Math.min(Math.max(8, y), vh - 160);
  switch (s) {
    case 'right':
      return { left: r.right + gap, top: clampY(r.top + 8), transform: 'none' };
    case 'left':
      return { left: r.left - gap - CARD, top: clampY(r.top + 8), transform: 'none' };
    case 'bottom':
      return { left: clampX(r.left), top: r.bottom + gap, transform: 'none' };
    case 'top':
      return { left: clampX(r.left), top: r.top - gap, transform: 'translateY(-100%)' };
  }
}

function Card({
  eyebrow,
  title,
  children,
  footer,
  onClose,
  style,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  footer: ReactNode;
  onClose: () => void;
  style: CSSProperties;
}) {
  return (
    <div
      role="dialog"
      aria-label={title}
      style={{ width: CARD, ...style }}
      className="fixed z-[90] rounded-md border border-[#f5a524]/40 bg-[#0c0c0c] p-4 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.9)]"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#f5a524]">{eyebrow}</span>
        <button onClick={onClose} aria-label="Close" className="-m-1 p-1 text-[#6b6b6b] hover:text-white">
          <X className="size-3.5" />
        </button>
      </div>
      <div className="mt-1.5 text-sm font-semibold text-white">{title}</div>
      <div className="mt-1.5 text-[13px] leading-relaxed text-[#a1a1aa]">{children}</div>
      <div className="mt-3 flex items-center justify-between gap-2">{footer}</div>
    </div>
  );
}

export type TourStop = { id: string; title: string; body: string; side: Side };

/** First-visit walkthrough: dims the page and spotlights one real panel at a time. */
export function Tour({ stops, onDone }: { stops: TourStop[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const stop = stops[i];
  const rect = useAnchor(stop.id);
  useEffect(() => {
    document.querySelector(`[data-tour="${stop.id}"]`)?.scrollIntoView({ block: window.innerWidth < 640 ? 'center' : 'nearest' });
  }, [stop.id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
      if (e.key === 'ArrowRight' || e.key === 'Enter') i < stops.length - 1 ? setI(i + 1) : onDone();
      if (e.key === 'ArrowLeft' && i > 0) setI(i - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [i, stops.length, onDone]);
  if (!rect) return null;
  return (
    <>
      <div className="fixed inset-0 z-[80]" onClick={onDone} />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-[85] rounded-md ring-1 ring-[#f5a524]/70 transition-all duration-300"
        style={{
          left: rect.left - 4,
          top: rect.top - 4,
          width: rect.width + 8,
          height: rect.height + 8,
          boxShadow: '0 0 0 9999px rgba(0,0,0,0.72)',
        }}
      />
      <Card
        eyebrow={`Tour · ${i + 1} of ${stops.length}`}
        title={stop.title}
        onClose={onDone}
        style={place(rect, stop.side)}
        footer={
          <>
            <button onClick={onDone} className="font-mono text-[11px] text-[#6b6b6b] hover:text-white">
              Skip tour
            </button>
            <div className="flex gap-2">
              {i > 0 && (
                <button
                  onClick={() => setI(i - 1)}
                  className="rounded border border-white/15 px-2.5 py-1 font-mono text-[11px] text-[#d4d4d8] hover:border-white/30"
                >
                  Back
                </button>
              )}
              <button
                onClick={() => (i < stops.length - 1 ? setI(i + 1) : onDone())}
                className="rounded bg-[#f5a524] px-3 py-1 font-mono text-[11px] font-semibold text-black hover:brightness-110"
              >
                {i < stops.length - 1 ? 'Next' : 'Start 1.1'}
              </button>
            </div>
          </>
        }
      >
        {stop.body}
      </Card>
    </>
  );
}

/** A single non-blocking tip pointing at the panel the current step needs. */
export function Hint({
  target,
  side,
  step,
  title,
  body,
  onDismiss,
}: {
  target: string;
  side: Side;
  step: string;
  title: string;
  body: string;
  onDismiss: () => void;
}) {
  const rect = useAnchor(target);
  if (!rect) return null;
  return (
    <Card
      eyebrow={step}
      title={title}
      onClose={onDismiss}
      style={place(rect, side)}
      footer={
        <>
          <span className="flex items-center gap-1.5 font-mono text-[10px] text-[#6b6b6b]">
            <span className="size-1.5 animate-pulse rounded-full bg-[#f5a524]" /> Next step
          </span>
          <button
            onClick={onDismiss}
            className="rounded border border-white/15 px-2.5 py-1 font-mono text-[11px] text-[#d4d4d8] hover:border-white/30"
          >
            Got it
          </button>
        </>
      }
    >
      {body}
    </Card>
  );
}
