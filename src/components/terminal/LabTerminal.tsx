// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BadgeCheck, Check, Circle, CircleDot, Crosshair, FastForward, HelpCircle, Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProChart } from './ProChart';
import { debrief, mastery, type Debrief } from './debrief';
import { FIX, LESSONS } from './lessons';
import { Hint, Tour, type TourStop } from './Coach';
import {
  ACCOUNT,
  EXERCISES,
  TYPE_HINT,
  plannedLoss,
  quadrant,
  rewardRisk,
  riskPct,
  type Action,
  type Check as Verdict,
  type Exercise,
  type Fill,
  type Outcome,
  type Phase,
  type Plan,
} from './exercises';
import { HISTORY, makeMarket, randomSeed, ruinOdds } from './market';
import { CURRENT_KEY, LOG_KEY, SESSION_KEY, TOUR_KEY, clear, inr, load, save, type Attempt, type Session, type Sim } from './store';

const AMBER = '#f5a524';
const PHASES: Phase[] = ['brief', 'plan', 'run', 'review'];
const PHASE_LABEL: Record<Phase, string> = { brief: 'Brief', plan: 'Plan', run: 'Run', review: 'Review' };
const ACTION_LABEL: Record<Action, string> = {
  hold: 'Hold · keep the plan',
  trim: 'Trim half',
  exit: 'Exit all',
  add: 'Add 50% more',
  widen: 'Move stop further away',
};


type Result = { outcome: Outcome; verdict: Verdict; attempt: Attempt };

const px = (n: number) => n.toFixed(n >= 1000 ? 0 : 1);

// Starting plans are deliberately imperfect where the exercise is about fixing them.
function startPlan(ex: Exercise, entry: number): Plan {
  const stop = +(entry * (1 - (ex.start?.stopPct ?? 0.05))).toFixed(1);
  const qty = Math.max(1, Math.floor((ACCOUNT * (ex.start?.risk ?? 0.01)) / (entry - stop)));
  const rr = ex.lockedRR ?? ex.start?.rr ?? 2;
  return { direction: 'up', qty, stop, target: +(entry + (entry - stop) * rr).toFixed(1), confidence: 60 };
}

const freshSim = (plan: Plan): Sim => ({
  revealed: HISTORY,
  qty: plan.qty,
  stop: plan.stop,
  open: false,
  fills: [],
  widened: false,
  maxQty: plan.qty,
  paused: null,
  done: false,
});

function PanelHead({ label, children, className }: { label: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex h-8 shrink-0 items-center justify-between gap-2 border-b border-[#1c1c1c] px-3', className)}>
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#f5a524]">{label}</span>
      {children}
    </div>
  );
}

function Row({ k, v, tone, sub }: { k: string; v: ReactNode; tone?: string; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#141414] py-1.5 last:border-0">
      <span className="text-[12px] text-[#8a8a8a]">
        {k}
        {sub && <span className="block font-mono text-[10px] text-[#5c5c5c]">{sub}</span>}
      </span>
      <span className={cn('font-mono text-[13px] tabular-nums text-[#e4e4e7]', tone)}>{v}</span>
    </div>
  );
}

function Field({ label, suffix, children }: { label: string; suffix?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
        {label}
        {suffix && <span className="normal-case tracking-normal text-[#5c5c5c]">{suffix}</span>}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  'h-8 w-full rounded-sm border border-[#262626] bg-[#000000] px-2 font-mono text-[13px] tabular-nums text-white outline-none focus:border-[#f5a524]/70 disabled:opacity-50';

const TOUR: TourStop[] = [
  {
    id: 'exercises',
    side: 'right',
    title: 'Your exercises, in order',
    body: 'Five levels, each training one habit new traders struggle with. The tag shows the type of exercise and the pain point it trains. Start at 1.1 and work down.',
  },
  {
    id: 'objective',
    side: 'bottom',
    title: 'One objective, four steps',
    body: 'Every exercise has one goal and the same four steps: Brief, Plan, Run, Review. This bar always shows the step you are on, and the line at the very bottom says what to do now.',
  },
  {
    id: 'chart',
    side: 'bottom',
    title: 'The market',
    body: 'A model market, never real prices. You see 60 days of history. The hatched area stays hidden until you commit to a plan.',
  },
  {
    id: 'ticket',
    side: 'left',
    title: 'Ticket and risk',
    body: 'Plan the trade here: size, stop and target. The risk panel checks your plan against the objective as you type, in rupees.',
  },
  {
    id: 'bottom',
    side: 'top',
    title: 'Blotter, feed and review',
    body: 'Every attempt is logged in the blotter. The review grades your process separately from your profit, because one outcome says little about a decision.',
  },
];

export function LabTerminal({
  exerciseId,
  onOpen,
  className,
}: {
  /** Exercise to load, for example from the page URL. */
  exerciseId?: string;
  /** Called when the user switches exercise inside the terminal. */
  onOpen?: (id: string) => void;
  className?: string;
} = {}) {
  const [exId, setExId] = useState(() => exerciseId ?? load(CURRENT_KEY, '1.1'));
  const ex = EXERCISES.find((e) => e.id === exId) ?? EXERCISES[0];
  // Pick up an unfinished run of this exercise, if one was saved.
  const [restored] = useState(() => {
    const saved = load<Session | null>(SESSION_KEY, null);
    return saved && saved.ex === exId && (saved.phase === 'plan' || saved.phase === 'run') ? saved : null;
  });
  const [seed, setSeed] = useState(() => restored?.seed ?? randomSeed());
  const candles = useMemo(() => makeMarket(ex.scenario, seed), [ex.scenario, seed]);
  const entry = candles[HISTORY - 1].c;

  const [phase, setPhase] = useState<Phase>(() => restored?.phase ?? 'brief');
  const [plan, setPlan] = useState<Plan>(() => restored?.plan ?? startPlan(ex, entry));
  const [sim, setSim] = useState<Sim>(() => restored?.sim ?? freshSim(plan));
  // A restored run carries on by itself once any checkpoint is answered.
  const [playing, setPlaying] = useState(() => restored?.phase === 'run');
  const [speed, setSpeed] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [tab, setTab] = useState<'blotter' | 'feed' | 'review'>(() =>
    restored && ex.feed && restored.phase === 'run' ? 'feed' : 'blotter',
  );
  const [log, setLog] = useState<Attempt[]>(() => load(LOG_KEY, []));
  const [touring, setTouring] = useState(() => !load(TOUR_KEY, false));
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [cmd, setCmd] = useState('');
  const [cmdMsg, setCmdMsg] = useState('');
  const nextPhase = useRef<Phase>('brief');
  // Below the desktop layout the action bar at the bottom does the hint's job.
  const compact = useMedia('(max-width: 1023px)');
  const started = useRef(restored?.started ?? Date.now());

  // A new exercise or a new market resets the run; the phase it lands on is set by the caller.
  // The first render is already initialised (fresh or restored), so only later changes reset.
  const runKey = useRef(`${exId}:${seed}`);
  useEffect(() => {
    if (runKey.current === `${exId}:${seed}`) return;
    runKey.current = `${exId}:${seed}`;
    const p = startPlan(ex, entry);
    setPlan(p);
    setSim(freshSim(p));
    setResult(null);
    setPlaying(false);
    setPhase(nextPhase.current);
    setTab(ex.feed && nextPhase.current !== 'brief' ? 'feed' : 'blotter');
    started.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exId, seed]);

  // On phones the exercise list is a sideways strip: keep the current one in view.
  useEffect(() => {
    if (!compact) return;
    const el = document.querySelector<HTMLElement>('[data-tour="exercises"] [data-current]');
    const strip = el?.parentElement?.parentElement;
    if (el && strip)
      strip.scrollBy({ left: el.getBoundingClientRect().left - strip.getBoundingClientRect().left - 12, behavior: 'smooth' });
  }, [exId, compact]);

  // Keep the session in progress saved, so it shows on the dashboard and survives a reload.
  useEffect(() => {
    if (phase === 'plan' || phase === 'run') {
      const session: Session = {
        ex: ex.id,
        seed,
        phase,
        plan,
        sim,
        days: candles.length - HISTORY,
        started: started.current,
        updated: Date.now(),
      };
      save(SESSION_KEY, session);
    } else if (load<Session | null>(SESSION_KEY, null)?.ex === ex.id) {
      clear(SESSION_KEY);
    }
  }, [ex.id, seed, phase, plan, sim, candles.length]);

  const open = useCallback((id: string, start: Phase = 'brief') => {
    nextPhase.current = start;
    setExId(id);
    setSeed(randomSeed());
    save(CURRENT_KEY, id);
    onOpen?.(id);
  }, [onOpen]);

  // Follow the URL when it changes from outside (back and forward buttons).
  useEffect(() => {
    if (exerciseId && exerciseId !== exId && EXERCISES.some((e) => e.id === exerciseId)) {
      nextPhase.current = 'brief';
      setExId(exerciseId);
      setSeed(randomSeed());
      save(CURRENT_KEY, exerciseId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId]);

  // Keep the target in step with the stop where the exercise fixes the reward-to-risk.
  const setStop = (stop: number) =>
    setPlan((p) => ({
      ...p,
      stop,
      target: ex.lockedRR ? +(entry + (entry - stop) * ex.lockedRR).toFixed(1) : p.target,
    }));

  const step = useCallback(
    (s: Sim): Sim => {
      if (s.done || s.paused !== null) return s;
      const i = s.revealed;
      const bar = candles[i];
      const next: Sim = { ...s, revealed: i + 1, fills: [...s.fills] };
      if (ex.mode === 'trade' && next.open) {
        if (bar.l <= next.stop) {
          next.fills.push({ bar: i, action: 'stop', price: Math.min(bar.o, next.stop), qty: next.qty });
          next.open = false;
          next.qty = 0;
        } else if (bar.h >= plan.target) {
          next.fills.push({ bar: i, action: 'target', price: Math.max(bar.o, plan.target), qty: next.qty });
          next.open = false;
          next.qty = 0;
        }
      }
      const last = i + 1 >= candles.length;
      if (last) {
        if (next.open) next.fills.push({ bar: i, action: 'end', price: bar.c, qty: next.qty });
        next.open = false;
        next.done = true;
      } else if (next.open && ex.checkpoints.includes(i + 1 - HISTORY)) {
        next.paused = i + 1 - HISTORY;
      }
      return next;
    },
    [candles, ex, plan.target],
  );

  useEffect(() => {
    if (!playing || sim.paused !== null || sim.done) return;
    const t = setInterval(() => setSim(step), 380 / speed);
    return () => clearInterval(t);
  }, [playing, speed, sim.paused, sim.done, step]);

  const decide = (a: Action) => {
    setSim((s) => {
      const price = candles[s.revealed - 1].c;
      const bar = s.revealed - 1;
      const n: Sim = { ...s, paused: null, fills: [...s.fills] };
      if (a === 'exit') {
        n.fills.push({ bar, action: 'exit', price, qty: n.qty });
        n.qty = 0;
        n.open = false;
      } else if (a === 'trim') {
        const q = Math.max(1, Math.floor(n.qty / 2));
        n.fills.push({ bar, action: 'trim', price, qty: q });
        n.qty -= q;
        n.open = n.qty > 0;
      } else if (a === 'add') {
        const q = Math.max(1, Math.ceil(plan.qty * 0.5));
        n.fills.push({ bar, action: 'add', price, qty: q });
        n.qty += q;
        n.maxQty = Math.max(n.maxQty, n.qty);
      } else if (a === 'widen') {
        n.stop = +(n.stop - (entry - plan.stop) * 0.5).toFixed(1);
        n.widened = true;
      }
      return n;
    });
  };

  // Score the run once the last bar is in.
  useEffect(() => {
    if (!sim.done || phase !== 'run') return;
    const close = candles[candles.length - 1].c;
    let attempt: Attempt;
    let outcome: Outcome;
    let verdict: Verdict;
    if (ex.mode === 'predict') {
      const correct = plan.direction === 'up' ? close > entry : close < entry;
      outcome = { entry, plan, fills: [], pnl: 0, maxQty: 0, widened: false, lastClose: close };
      verdict = ex.judge(outcome);
      attempt = {
        ex: ex.id,
        at: Date.now(),
        pass: true,
        pnl: 0,
        r: 0,
        label: correct ? 'Right' : 'Wrong',
        confidence: plan.confidence,
        correct,
        seed,
      };
    } else {
      const cash = sim.fills.reduce(
        (sum, f) => sum + (f.action === 'add' ? -1 : 1) * f.price * f.qty,
        -plan.qty * entry,
      );
      outcome = { entry, plan, fills: sim.fills, pnl: cash, maxQty: sim.maxQty, widened: sim.widened, lastClose: close };
      verdict = ex.judge(outcome);
      const loss = plannedLoss(plan, entry);
      attempt = {
        ex: ex.id,
        at: Date.now(),
        pass: verdict.pass,
        pnl: cash,
        r: loss > 0 ? cash / loss : 0,
        label: quadrant(verdict.pass, cash).name,
        seed,
      };
    }
    setResult({ outcome, verdict, attempt });
    setLog((l) => {
      const next = [attempt, ...l].slice(0, 200);
      save(LOG_KEY, next);
      return next;
    });
    setPlaying(false);
    setPhase('review');
    setTab('review');
    // On phones the review is at the bottom of the page: take the user to it.
    if (compact)
      setTimeout(() => document.querySelector('[data-tour="bottom"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }, [sim.done, phase, candles, entry, ex, plan, sim.fills, sim.maxQty, sim.widened, compact, seed]);

  const commit = () => {
    setSim({ ...freshSim(plan), open: ex.mode === 'trade' });
    setPhase('run');
    setPlaying(true);
    if (ex.feed) setTab('feed');
    // On phones the ticket sits below the chart: bring the chart back into view to watch the run.
    if (compact) document.querySelector('[data-tour="chart"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const gateMsg =
    ex.mode === 'trade'
      ? plan.qty < 1
        ? 'Quantity must be at least 1'
        : plan.stop >= entry
          ? 'Stop must be below the entry price'
          : plan.target <= entry
            ? 'Target must be above the entry price'
            : (ex.gate?.(plan, entry) ?? null)
      : null;

  const rr = rewardRisk(plan, entry);
  const risk = riskPct(plan, entry);
  const odds = useMemo(() => (ex.mode === 'trade' ? ruinOdds(risk, Math.max(rr, 0.1)) : 0), [ex.mode, risk, rr]);
  const live = ex.live?.(plan, entry);
  const shownLast = candles[sim.revealed - 1].c;
  const posValue = (phase === 'run' ? sim.qty : plan.qty) * shownLast;
  const openPnl =
    phase === 'run' && ex.mode === 'trade'
      ? sim.fills.reduce((s, f) => s + (f.action === 'add' ? -1 : 1) * f.price * f.qty, -plan.qty * entry) +
        sim.qty * shownLast
      : 0;

  const passed = new Set(log.filter((a) => a.pass).map((a) => a.ex));
  const mastered = useMemo(() => new Set(EXERCISES.filter((e) => mastery(e, log).mastered).map((e) => e.id)), [log]);
  // The debrief for the finished run, and the bars it flags on the chart.
  const brief = useMemo(() => (result ? debrief(ex, result.outcome, candles, log) : null), [result, ex, candles, log]);
  const flags = useMemo(
    () => (brief ? brief.moments.filter((m) => m.kind === 'mistake').map((m, i) => ({ bar: m.bar, label: String(i + 1) })) : undefined),
    [brief],
  );
  const [focus, setFocus] = useState<{ bar: number; key: number } | null>(null);
  const tried = new Set(log.map((a) => a.ex));
  const nextEx = EXERCISES[EXERCISES.findIndex((e) => e.id === ex.id) + 1];

  const runCommand = (raw: string) => {
    const c = raw.trim().toLowerCase();
    setCmd('');
    if (!c) return;
    const hit = EXERCISES.find((e) => e.id === c || e.title.toLowerCase().startsWith(c));
    if (hit) return open(hit.id);
    if (c === 'next' && nextEx) return open(nextEx.id);
    if (c === 'tour') return setTouring(true);
    if (c === 'new' || c === 'retry') return open(ex.id, 'plan');
    setCmdMsg(c === 'help' ? 'Try 1.1 to 5.1, next, new, tour' : `Unknown command “${c}”. Type help.`);
    setTimeout(() => setCmdMsg(''), 3500);
  };

  // The hint follows whichever panel the current step needs.
  const hintKey = `${ex.id}:${phase}:${sim.paused ?? ''}`;
  const hint =
    touring || compact || dismissed.includes(hintKey)
      ? null
      : phase === 'brief'
        ? { target: 'objective', side: 'bottom' as const, title: 'Start here', body: ex.steps.brief }
        : phase === 'plan'
          ? {
              target: 'ticket',
              side: 'left' as const,
              title: ex.mode === 'predict' ? 'Make your call' : 'Plan the trade',
              body: ex.steps.plan,
            }
          : phase === 'run' && sim.paused !== null
            ? {
                target: 'ticket',
                side: 'left' as const,
                title: `Checkpoint · Day +${sim.paused}`,
                body: `The run is paused. ${ex.steps.run}`,
              }
            : phase === 'review'
              ? { target: 'bottom', side: 'top' as const, title: 'Read the review', body: ex.steps.review }
              : null;

  const endTour = () => {
    setTouring(false);
    save(TOUR_KEY, true);
  };

  const levels = [...new Set(EXERCISES.map((e) => e.level))];
  const name = ex.blind ? 'MYSTERY' : 'MDL-A';
  const change = ((shownLast - candles[0].o) / candles[0].o) * 100;

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-md border border-[#1c1c1c] bg-[#050505] text-[#e4e4e7] lg:h-[calc(100dvh-9rem)] lg:min-h-[700px]',
        className,
      )}
    >
      {/* Command bar */}
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-[#1c1c1c] bg-[#0c0c0c] px-3">
        <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#f5a524]">LAB</span>
        <span className="min-w-0 flex-1 truncate font-mono text-[10px] uppercase tracking-wider text-[#5c5c5c] sm:hidden">
          Paper ₹1,00,000 · model data
        </span>
        <form
          className="hidden min-w-0 flex-1 items-center gap-2 sm:flex"
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(cmd);
          }}
        >
          <span className="font-mono text-[12px] text-[#f5a524]">&gt;</span>
          <input
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            placeholder="Type an exercise code like 2.1, or next, new, tour, help"
            aria-label="Command"
            className="min-w-0 flex-1 bg-transparent font-mono text-[12px] text-white outline-none placeholder:text-[#4a4a4a]"
          />
          {cmdMsg && <span className="hidden font-mono text-[11px] text-[#f5a524] md:inline">{cmdMsg}</span>}
        </form>
        <span className="hidden font-mono text-[10px] uppercase tracking-wider text-[#5c5c5c] lg:inline">
          Paper ₹1,00,000 · Model data, not advice
        </span>
        <button
          onClick={() => setTouring(true)}
          className="inline-flex items-center gap-1 rounded-sm border border-[#262626] px-2 py-1 font-mono text-[11px] text-[#8a8a8a] hover:border-[#f5a524]/50 hover:text-white"
        >
          <HelpCircle className="size-3.5" /> Tour
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[236px_minmax(0,1fr)_300px]">
        {/* Exercises */}
        <aside data-tour="exercises" className="flex min-h-0 flex-col border-b border-[#1c1c1c] bg-[#080808] lg:border-b-0 lg:border-r">
          <PanelHead label="Exercises">
            <span className="font-mono text-[10px] text-[#5c5c5c]">
              {mastered.size}/{EXERCISES.length} mastered
            </span>
          </PanelHead>
          <div className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:gap-3 lg:overflow-y-auto lg:p-2">
            {levels.map((lv) => {
              const items = EXERCISES.filter((e) => e.level === lv);
              return (
                <div key={lv} className="flex shrink-0 gap-1 lg:flex-col lg:gap-0.5">
                  <div className="hidden px-2 pb-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[#5c5c5c] lg:block">
                    Level {lv} · {items[0].levelName}
                  </div>
                  {items.map((e) => {
                    const on = e.id === ex.id;
                    const Icon = mastered.has(e.id) ? BadgeCheck : passed.has(e.id) ? Check : tried.has(e.id) ? CircleDot : Circle;
                    return (
                      <button
                        key={e.id}
                        onClick={() => open(e.id)}
                        title={TYPE_HINT[e.type]}
                        data-current={on || undefined}
                        className={cn(
                          'group relative flex max-w-[240px] shrink-0 items-start gap-2 rounded-sm border-l-2 px-2 py-1.5 text-left transition-colors lg:max-w-none',
                          on ? 'border-[#f5a524] bg-[#f5a524]/[0.07]' : 'border-transparent hover:bg-white/[0.03]',
                        )}
                      >
                        <Icon
                          className={cn(
                            'mt-0.5 size-3.5 shrink-0',
                            mastered.has(e.id) || on ? 'text-[#f5a524]' : passed.has(e.id) ? 'text-[#a1a1aa]' : 'text-[#4a4a4a]',
                          )}
                        />
                        <span className="flex min-w-0 flex-col">
                          <span className={cn('text-[12.5px] leading-tight', on ? 'text-white' : 'text-[#c4c4c4]')}>
                            <span className="font-mono text-[#8a8a8a]">{e.id}</span> {e.title}
                          </span>
                          <span className="mt-0.5 hidden font-mono text-[10px] text-[#5c5c5c] lg:block">
                            {e.type} · {e.pain}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Centre: objective, chart, bottom tabs */}
        <section className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          <div data-tour="objective" className="order-1 shrink-0 border-b lg:order-none border-[#1c1c1c] bg-[#0c0c0c] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-[#f5a524]">{ex.id}</span>
              <span className="text-[14px] font-semibold text-white">{ex.title}</span>
              <span className="rounded-sm border border-[#262626] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
                {ex.type}
              </span>
              <span className="rounded-sm border border-[#262626] px-1.5 py-0.5 font-mono text-[10px] text-[#8a8a8a]">{ex.pain}</span>
              <ol className="flex basis-full items-center gap-1 font-mono text-[10px] uppercase tracking-wider sm:ml-auto sm:basis-auto">
                {PHASES.map((p, i) => {
                  const idx = PHASES.indexOf(phase);
                  return (
                    <li key={p} className="flex items-center gap-1">
                      {i > 0 && <span className="text-[#333333]">›</span>}
                      <span
                        className={cn(
                          'rounded-sm px-1.5 py-0.5',
                          i === idx ? 'bg-[#f5a524] text-black' : i < idx ? 'text-[#f5a524]' : 'text-[#5c5c5c]',
                        )}
                      >
                        {PHASE_LABEL[p]}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
            <p className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-[#a1a1aa]">{ex.objective}</p>
            {phase === 'brief' && (
              <button
                onClick={() => setPhase('plan')}
                className="mt-2.5 hidden h-8 items-center gap-2 rounded-sm bg-[#f5a524] px-4 lg:inline-flex font-mono text-[12px] font-semibold text-black hover:brightness-110"
              >
                Start exercise <Play className="size-3.5" />
              </button>
            )}
          </div>

          <div data-tour="chart" className="order-2 flex h-[420px] flex-col sm:h-[460px] lg:order-none lg:h-auto lg:min-h-[300px] lg:flex-1">
            <PanelHead label={`${name} · Daily`}>
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span className="tabular-nums text-white">{px(shownLast)}</span>
                <span className={cn('tabular-nums', change >= 0 ? 'text-[#f5a524]' : 'text-[#a1a1aa]')}>
                  {change >= 0 ? '+' : ''}
                  {change.toFixed(1)}%
                </span>
                {phase === 'run' && (
                  <span className="flex items-center gap-1">
                    <button
                      onClick={() => setPlaying((v) => !v)}
                      disabled={sim.paused !== null}
                      aria-label={playing ? 'Pause' : 'Play'}
                      className="rounded-sm p-1 text-[#8a8a8a] hover:bg-white/5 hover:text-white disabled:opacity-40"
                    >
                      {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                    </button>
                    <button
                      onClick={() => setSpeed((s) => (s === 1 ? 3 : s === 3 ? 8 : 1))}
                      aria-label="Change speed"
                      className="inline-flex items-center gap-0.5 rounded-sm p-1 text-[#8a8a8a] hover:bg-white/5 hover:text-white"
                    >
                      <FastForward className="size-3.5" /> {speed}×
                    </button>
                  </span>
                )}
                {(phase === 'brief' || phase === 'plan') && (
                  <button
                    onClick={() => open(ex.id, phase)}
                    className="inline-flex items-center gap-1 rounded-sm px-1.5 py-1 text-[#8a8a8a] hover:bg-white/5 hover:text-white"
                  >
                    <Shuffle className="size-3" /> New market
                  </button>
                )}
              </div>
            </PanelHead>
            <div className="min-h-0 flex-1 p-1">
              <ProChart
                candles={candles}
                revealed={sim.revealed}
                now={HISTORY}
                checkpoints={ex.checkpoints}
                fills={sim.fills}
                flags={phase === 'review' ? flags : undefined}
                focus={focus}
                lines={
                  ex.mode === 'trade' && phase !== 'brief'
                    ? [
                        { price: entry, label: 'ENT', color: '#fafafa', dash: '2 3' },
                        { price: phase === 'plan' ? plan.stop : sim.stop, label: 'STP', color: '#8a8a8a' },
                        { price: plan.target, label: 'TGT', color: '#f5a524' },
                      ]
                    : []
                }
              />
            </div>
          </div>

          <div data-tour="bottom" className={cn('order-4 flex shrink-0 flex-col lg:order-none', phase === 'review' ? 'h-[560px] sm:h-[440px] lg:h-[330px]' : 'h-[230px]', 'border-t border-[#1c1c1c] bg-[#080808]')}>
            <div className="flex h-8 shrink-0 items-center gap-1 border-b border-[#1c1c1c] px-2">
              {(['blotter', 'feed', 'review'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    'h-full border-b-2 px-2.5 font-mono text-[10px] uppercase tracking-[0.16em]',
                    tab === t ? 'border-[#f5a524] text-[#f5a524]' : 'border-transparent text-[#5c5c5c] hover:text-[#a1a1aa]',
                  )}
                >
                  {t}
                  {t === 'feed' && ex.feed && <span className="ml-1 inline-block size-1.5 rounded-full bg-[#f5a524] align-middle" />}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {tab === 'blotter' && <Blotter log={log} />}
              {tab === 'feed' && <Feed ex={ex} offset={sim.revealed - HISTORY} running={phase !== 'brief' && phase !== 'plan'} />}
              {tab === 'review' &&
                (result ? (
                  <Review
                    key={result.attempt.at}
                    ex={ex}
                    result={result}
                    brief={brief!}
                    log={log}
                    nextTitle={nextEx ? `${nextEx.id} ${nextEx.title}` : undefined}
                    onFocus={(bar) => setFocus((f) => ({ bar, key: (f?.key ?? 0) + 1 }))}
                    onRetry={() => open(ex.id, 'plan')}
                    onNext={nextEx ? () => open(nextEx.id) : undefined}
                  />
                ) : (
                  <Empty text="Finish the run to see your review here." />
                ))}
            </div>
          </div>
        </section>

        {/* Ticket and risk */}
        <aside className="order-3 flex min-h-0 flex-col border-t border-[#1c1c1c] bg-[#080808] lg:order-none lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div data-tour="ticket">
            <PanelHead
              label={ex.mode === 'predict' ? 'Your call' : phase === 'run' || phase === 'review' ? 'Position' : 'Order ticket'}
            >
              <span className="font-mono text-[10px] text-[#5c5c5c]">{name}</span>
            </PanelHead>
            <div className="flex flex-col gap-3 p-3">
              {sim.paused !== null && (
                <div className="rounded-sm border border-[#f5a524]/50 bg-[#f5a524]/[0.06] p-2.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f5a524]">
                    Checkpoint · Day +{sim.paused}
                  </div>
                  <div className="mt-1 text-[12px] text-[#c4c4c4]">
                    Price {px(shownLast)} ({(((shownLast - entry) / entry) * 100).toFixed(1)}% from entry). Your stop is{' '}
                    {px(sim.stop)}.
                  </div>
                  <div className="mt-2 grid gap-1.5">
                    {ex.actions.map((a) => (
                      <button
                        key={a}
                        onClick={() => decide(a)}
                        className={cn(
                          'h-8 rounded-sm border px-2 text-left font-mono text-[12px]',
                          a === 'hold'
                            ? 'border-[#f5a524] bg-[#f5a524] font-semibold text-black'
                            : 'border-[#333333] text-[#d4d4d8] hover:border-[#5c5c5c]',
                        )}
                      >
                        {ACTION_LABEL[a]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {ex.mode === 'predict' ? (
                <>
                  <Field label="Next 30 days">
                    <div className="grid grid-cols-2 gap-1">
                      {(['up', 'down'] as const).map((d) => (
                        <button
                          key={d}
                          disabled={phase !== 'plan'}
                          onClick={() => setPlan((p) => ({ ...p, direction: d }))}
                          className={cn(
                            'h-9 rounded-sm border font-mono text-[12px] uppercase disabled:opacity-60',
                            plan.direction === d
                              ? d === 'up'
                                ? 'border-[#f5a524] bg-[#f5a524]/15 text-[#f5a524]'
                                : 'border-[#a1a1aa] bg-[#e4e4e7]/15 text-[#a1a1aa]'
                              : 'border-[#262626] text-[#8a8a8a]',
                          )}
                        >
                          {d === 'up' ? 'Higher' : 'Lower'}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label="How sure are you" suffix={`${plan.confidence}%`}>
                    <input
                      type="range"
                      min={50}
                      max={95}
                      step={5}
                      value={plan.confidence}
                      disabled={phase !== 'plan'}
                      onChange={(e) => setPlan((p) => ({ ...p, confidence: Number(e.target.value) }))}
                      className="accent-[#f5a524]"
                    />
                    <span className="text-[11px] text-[#5c5c5c]">
                      You expect to be right about {plan.confidence / 10} times in 10 at this level.
                    </span>
                  </Field>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Side">
                      <div className="flex h-8 items-center rounded-sm border border-[#f5a524]/40 bg-[#f5a524]/10 px-2 font-mono text-[12px] text-[#f5a524]">
                        BUY
                      </div>
                    </Field>
                    <Field label="Entry">
                      <div className="flex h-8 items-center rounded-sm border border-[#262626] px-2 font-mono text-[13px] tabular-nums">
                        {px(entry)}
                      </div>
                    </Field>
                  </div>
                  <Field label="Stop" suffix={`${(((plan.stop - entry) / entry) * 100).toFixed(1)}%`}>
                    <input
                      type="number"
                      step="0.5"
                      value={plan.stop}
                      disabled={phase !== 'plan'}
                      onChange={(e) => setStop(Number(e.target.value))}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Target" suffix={ex.lockedRR ? `fixed at ${ex.lockedRR}× risk` : `+${(((plan.target - entry) / entry) * 100).toFixed(1)}%`}>
                    <input
                      type="number"
                      step="0.5"
                      value={plan.target}
                      disabled={phase !== 'plan' || !!ex.lockedRR}
                      onChange={(e) => setPlan((p) => ({ ...p, target: Number(e.target.value) }))}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Quantity" suffix="shares">
                    <div className="flex gap-1">
                      <button
                        disabled={phase !== 'plan'}
                        onClick={() => setPlan((p) => ({ ...p, qty: Math.max(1, p.qty - 1) }))}
                        className="h-8 w-8 shrink-0 rounded-sm border border-[#262626] font-mono text-[#8a8a8a] hover:text-white disabled:opacity-50"
                        aria-label="One fewer share"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={phase === 'run' || phase === 'review' ? sim.qty : plan.qty}
                        disabled={phase !== 'plan'}
                        onChange={(e) => setPlan((p) => ({ ...p, qty: Math.max(0, Math.floor(Number(e.target.value))) }))}
                        className={inputCls}
                      />
                      <button
                        disabled={phase !== 'plan'}
                        onClick={() => setPlan((p) => ({ ...p, qty: p.qty + 1 }))}
                        className="h-8 w-8 shrink-0 rounded-sm border border-[#262626] font-mono text-[#8a8a8a] hover:text-white disabled:opacity-50"
                        aria-label="One more share"
                      >
                        +
                      </button>
                    </div>
                  </Field>
                </>
              )}

              {phase === 'plan' && (
                <>
                  <button
                    onClick={commit}
                    disabled={!!gateMsg}
                    className="h-9 rounded-sm bg-[#f5a524] font-mono text-[12px] font-semibold text-black hover:brightness-110 disabled:cursor-not-allowed disabled:bg-[#262626] disabled:text-[#5c5c5c]"
                  >
                    {ex.mode === 'predict'
                      ? 'Lock the call'
                      : `Buy ${plan.qty} @ ${px(entry)} · ${inr(plan.qty * entry)}`}
                  </button>
                  {gateMsg && <p className="-mt-1 font-mono text-[11px] text-[#a1a1aa]">{gateMsg}</p>}
                </>
              )}
              {phase === 'brief' && <p className="text-[12px] text-[#5c5c5c]">The ticket unlocks when you start the exercise.</p>}
            </div>
          </div>

          {ex.mode === 'trade' && (
            <div data-tour="risk" className="border-t border-[#1c1c1c]">
              <PanelHead label="Risk" />
              <div className="px-3 py-2">
                {live && phase === 'plan' && (
                  <div
                    className={cn(
                      'mb-2 rounded-sm border px-2 py-1.5 font-mono text-[11px]',
                      live.ok ? 'border-[#f5a524]/40 bg-[#f5a524]/10 text-[#f5a524]' : 'border-[#a1a1aa]/40 bg-[#e4e4e7]/10 text-[#a1a1aa]',
                    )}
                  >
                    {live.ok ? '✓ ' : '✗ '}
                    {live.text}
                  </div>
                )}
                <Row k="Position value" v={inr(posValue)} sub={`${((posValue / ACCOUNT) * 100).toFixed(0)}% of account`} />
                <Row k="Planned loss at stop" v={inr(-plannedLoss(plan, entry))} tone="text-[#a1a1aa]" sub={`${risk.toFixed(2)}% of account`} />
                <Row k="Reward at target" v={inr(plan.qty * (plan.target - entry))} tone="text-[#f5a524]" />
                <Row k="Reward ÷ risk" v={`${rr.toFixed(2)}×`} tone={rr >= 1.5 ? undefined : 'text-[#f5a524]'} />
                <Row
                  k="Ruin odds"
                  sub="−30% drawdown in 100 trades at 45% wins"
                  v={`${(odds * 100).toFixed(1)}%`}
                  tone={odds < 0.05 ? 'text-[#f5a524]' : odds < 0.2 ? 'text-[#f5a524]' : 'text-[#a1a1aa]'}
                />
                {phase === 'run' && <Row k="Open P&L" v={inr(openPnl)} tone={openPnl >= 0 ? 'text-[#f5a524]' : 'text-[#a1a1aa]'} />}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Status line: what to do right now */}
      <div className="hidden min-h-8 shrink-0 items-center gap-3 border-t border-[#1c1c1c] bg-[#0c0c0c] px-3 py-1.5 lg:flex">
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-[#f5a524]">
          Step {PHASES.indexOf(phase) + 1}/4 · {PHASE_LABEL[phase]}
        </span>
        <span className="truncate text-[12px] text-[#a1a1aa]">
          {sim.paused !== null ? `Checkpoint: choose an action in the ticket. ${ex.steps.run}` : ex.steps[phase]}
        </span>
      </div>

      {/* Phones and tablets: what to do now, and the button that does it, always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#262626] bg-black/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur lg:hidden">
        <div className="flex items-baseline gap-2">
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-[#f5a524]">
            {ex.id} · {sim.paused !== null ? `Checkpoint day +${sim.paused}` : `Step ${PHASES.indexOf(phase) + 1}/4 · ${PHASE_LABEL[phase]}`}
          </span>
          {phase === 'run' && sim.paused === null && (
            <span className="ml-auto font-mono text-[10px] tabular-nums text-[#5c5c5c]">
              Day +{sim.revealed - HISTORY} of {candles.length - HISTORY}
            </span>
          )}
        </div>
        <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#a1a1aa]">
          {sim.paused !== null ? ex.steps.run : phase === 'plan' && gateMsg ? gateMsg : ex.steps[phase]}
        </p>
        <div className="mt-2 flex gap-2">
          {phase === 'brief' && (
            <BarButton primary onClick={() => setPhase('plan')}>
              Start exercise <Play className="size-3.5" />
            </BarButton>
          )}
          {phase === 'plan' && (
            <BarButton primary disabled={!!gateMsg} onClick={commit}>
              {ex.mode === 'predict' ? `Lock the call · ${plan.direction === 'up' ? 'Higher' : 'Lower'} ${plan.confidence}%` : `Buy ${plan.qty} @ ${px(entry)}`}
            </BarButton>
          )}
          {phase === 'run' &&
            (sim.paused !== null ? (
              ex.actions.map((a) => (
                <BarButton key={a} primary={a === 'hold'} onClick={() => decide(a)}>
                  {SHORT_ACTION[a]}
                </BarButton>
              ))
            ) : (
              <>
                <BarButton primary onClick={() => setPlaying((v) => !v)}>
                  {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} {playing ? 'Pause' : 'Play'}
                </BarButton>
                <BarButton onClick={() => setSpeed((v) => (v === 1 ? 3 : v === 3 ? 8 : 1))}>
                  <FastForward className="size-3.5" /> {speed}×
                </BarButton>
              </>
            ))}
          {phase === 'review' && (
            <>
              <BarButton onClick={() => open(ex.id, 'plan')}>
                <RotateCcw className="size-3.5" /> Retry
              </BarButton>
              {nextEx && (
                <BarButton primary onClick={() => open(nextEx.id)}>
                  Next · {nextEx.id}
                </BarButton>
              )}
            </>
          )}
        </div>
      </div>

      {touring && (
        <Tour
          stops={TOUR}
          onDone={() => {
            endTour();
            if (phase === 'brief' && ex.id === '1.1') setPhase('plan');
          }}
        />
      )}
      {hint && (
        <Hint
          target={hint.target}
          side={hint.side}
          step={`${ex.id} · Step ${PHASES.indexOf(phase) + 1} of 4`}
          title={hint.title}
          body={hint.body}
          onDismiss={() => setDismissed((d) => [...d, hintKey])}
        />
      )}
    </div>
  );
}

const SHORT_ACTION: Record<Action, string> = { hold: 'Hold', trim: 'Trim half', exit: 'Exit', add: 'Add 50%', widen: 'Widen stop' };

function BarButton({
  primary,
  disabled,
  onClick,
  children,
}: {
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-sm px-3 font-mono text-[12.5px] disabled:cursor-not-allowed disabled:bg-[#1c1c1c] disabled:text-[#5c5c5c]',
        primary ? 'bg-[#f5a524] font-semibold text-black' : 'border border-[#333333] text-[#d4d4d8]',
      )}
    >
      {children}
    </button>
  );
}

function useMedia(query: string) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const sync = () => setOn(m.matches);
    m.addEventListener('change', sync);
    return () => m.removeEventListener('change', sync);
  }, [query]);
  return on;
}

function Empty({ text }: { text: string }) {
  return <div className="grid h-full place-items-center p-4 text-center font-mono text-[11px] text-[#5c5c5c]">{text}</div>;
}

function Blotter({ log }: { log: Attempt[] }) {
  if (!log.length) return <Empty text="No attempts yet. Your first one will appear here." />;
  return (
    <table className="w-full font-mono text-[11px] tabular-nums">
      <thead className="sticky top-0 bg-[#080808] text-[#5c5c5c]">
        <tr className="text-left">
          {['Time', 'Ex', 'Objective', 'P&L', 'R', 'Result'].map((h) => (
            <th key={h} className={cn('px-3 py-1.5 font-normal uppercase tracking-wider', h === 'Time' && 'hidden sm:table-cell')}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {log.map((a) => (
          <tr key={a.at} className="border-t border-[#141414] text-[#c4c4c4]">
            <td className="hidden px-3 py-1.5 text-[#5c5c5c] sm:table-cell">
              {new Date(a.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
            </td>
            <td className="px-3 py-1.5 text-[#f5a524]">{a.ex}</td>
            <td className={cn('px-3 py-1.5', a.pass ? 'text-[#f5a524]' : 'text-[#a1a1aa]')}>{a.pass ? 'PASS' : 'FAIL'}</td>
            <td className={cn('px-3 py-1.5', a.pnl > 0 ? 'text-[#f5a524]' : a.pnl < 0 ? 'text-[#a1a1aa]' : '')}>
              {a.confidence ? '—' : inr(a.pnl)}
            </td>
            <td className="px-3 py-1.5">{a.confidence ? `${a.confidence}%` : `${a.r >= 0 ? '+' : ''}${a.r.toFixed(2)}R`}</td>
            <td className="px-3 py-1.5">{a.label}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Feed({ ex, offset, running }: { ex: Exercise; offset: number; running: boolean }) {
  if (!ex.feed) return <Empty text="No feed in this exercise. Exercise 5.1 adds a hype feed." />;
  if (!running) return <Empty text="The feed starts when the run starts." />;
  const posts = Object.entries(ex.feed)
    .filter(([at]) => Number(at) <= offset)
    .reverse();
  return (
    <div className="flex flex-col">
      <div className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#5c5c5c]">
        Fictional posts, written for this drill
      </div>
      {posts.length === 0 && <Empty text="Quiet so far…" />}
      {posts.map(([at, text]) => {
        const [who, msg] = text.split(' · ');
        return (
          <div key={at} className="border-t border-[#141414] px-3 py-2 text-[12.5px]">
            <span className="font-mono text-[11px] text-[#8a8a8a]">{who}</span>
            <span className="ml-2 font-mono text-[10px] text-[#4a4a4a]">Day +{at}</span>
            <div className="text-[#d4d4d8]">{msg}</div>
          </div>
        );
      })}
    </div>
  );
}

const LOOP = ['Practise', 'What you missed', 'How to be better', 'Relearn', 'Move ahead'] as const;

function Review({
  ex,
  result,
  brief,
  log,
  nextTitle,
  onFocus,
  onRetry,
  onNext,
}: {
  ex: Exercise;
  result: Result;
  brief: Debrief;
  log: Attempt[];
  nextTitle?: string;
  onFocus: (bar: number) => void;
  onRetry: () => void;
  onNext?: () => void;
}) {
  const { outcome, verdict, attempt } = result;
  const [stage, setStage] = useState(1);
  const [answer, setAnswer] = useState<number | null>(null);
  const q = quadrant(verdict.pass, outcome.pnl);
  const lesson = LESSONS[ex.id];
  const m = mastery(ex, log);
  const mistakes = brief.moments.filter((x) => x.kind === 'mistake');
  const check = lesson.relearn.check;
  const learned = answer === check.answer;
  const exit = outcome.fills.find((f) => f.qty > 0 && f.action !== 'add' && f.action !== 'trim') ?? outcome.fills[outcome.fills.length - 1];

  const Next = ({ to, label }: { to: number; label: string }) => (
    <button
      onClick={() => setStage(to)}
      className="h-8 rounded-sm bg-[#f5a524] px-3 font-mono text-[11px] font-semibold text-black hover:brightness-110"
    >
      {label} ›
    </button>
  );
  const retryBtn = (primary: boolean) => (
    <button
      onClick={onRetry}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-sm px-3 font-mono text-[11px]',
        primary ? 'bg-[#f5a524] font-semibold text-black hover:brightness-110' : 'border border-[#333333] text-[#d4d4d8] hover:border-[#5c5c5c]',
      )}
    >
      <RotateCcw className="size-3.5" /> Re-practise on a new market
    </button>
  );

  return (
    <div className="flex flex-col">
      {/* The loop, with where this run stands in it */}
      <ol className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-[#1c1c1c] bg-[#080808] px-3 py-2">
        {LOOP.map((name, i) => (
          <li key={name} className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => i > 0 && setStage(i)}
              disabled={i === 0}
              className={cn(
                'flex items-center gap-1.5 rounded-sm px-1.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em]',
                i === stage ? 'bg-[#f5a524]/10 text-[#f5a524]' : i < stage ? 'text-[#a1a1aa] hover:text-white' : 'text-[#5c5c5c] hover:text-[#a1a1aa]',
              )}
            >
              <span
                className={cn(
                  'grid size-4 place-items-center rounded-full border text-[9px]',
                  i < stage ? 'border-[#f5a524] bg-[#f5a524] text-black' : i === stage ? 'border-[#f5a524]' : 'border-[#333]',
                )}
              >
                {i < stage ? <Check className="size-2.5" strokeWidth={3} /> : i + 1}
              </span>
              {name}
            </button>
            {i < LOOP.length - 1 && <span className="text-[#333]">›</span>}
          </li>
        ))}
      </ol>

      <div className="p-3">
        {stage === 1 && (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {ex.mode === 'predict' ? (
                  <span className={cn('rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold text-black', attempt.correct ? 'bg-[#f5a524]' : 'bg-[#e4e4e7]')}>
                    {attempt.correct ? 'RIGHT' : 'WRONG'} AT {attempt.confidence}%
                  </span>
                ) : (
                  <>
                    <span className={cn('rounded-sm px-2 py-0.5 font-mono text-[11px] font-semibold text-black', verdict.pass ? 'bg-[#f5a524]' : 'bg-[#e4e4e7]')}>
                      OBJECTIVE {verdict.pass ? 'PASSED' : 'MISSED'}
                    </span>
                    <span className="font-mono text-[12px] text-white">{q.name}</span>
                    <span className="text-[12px] text-[#8a8a8a]">{q.text}</span>
                  </>
                )}
              </div>
              <ol className="flex flex-col gap-1.5">
                {brief.moments.map((x, i) => {
                  const n = mistakes.indexOf(x);
                  return (
                    <li key={i} className="flex gap-2.5 rounded-sm border border-[#1c1c1c] p-2">
                      <span
                        className={cn(
                          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px]',
                          x.kind === 'mistake' ? 'bg-[#f5a524] font-semibold text-black' : x.kind === 'good' ? 'border border-[#f5a524]/50 text-[#f5a524]' : 'border border-[#333] text-[#8a8a8a]',
                        )}
                      >
                        {x.kind === 'mistake' ? n + 1 : x.kind === 'good' ? <Check className="size-3" /> : 'i'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12.5px] text-white">{x.title}</span>
                        <span className="block text-[12px] leading-relaxed text-[#a1a1aa]">{x.detail}</span>
                      </span>
                      <button
                        onClick={() => onFocus(x.bar)}
                        className="h-6 shrink-0 self-start rounded-sm px-1.5 text-[#5c5c5c] hover:bg-white/5 hover:text-[#f5a524]"
                        aria-label="Show on chart"
                        title="Show on chart"
                      >
                        <Crosshair className="size-3.5" />
                      </button>
                    </li>
                  );
                })}
                {mistakes.length === 0 && ex.mode === 'trade' && (
                  <li className="text-[12px] text-[#a1a1aa]">Nothing missed on this run: every move came from the plan.</li>
                )}
              </ol>
            </div>
            <div className="flex flex-col gap-2">
              {ex.mode === 'trade' && brief.plan && (
                <div className="rounded-sm border border-[#1c1c1c] px-3 py-1">
                  <Row k="Your result" v={inr(outcome.pnl)} tone={outcome.pnl >= 0 ? 'text-[#f5a524]' : 'text-[#a1a1aa]'} />
                  <Row k="Plan alone, no changes" v={`${inr(brief.plan.pnl)} · ${brief.plan.by}`} />
                  <Row
                    k="Your changes were worth"
                    v={`${brief.plan.diff >= 0 ? '+' : ''}${inr(brief.plan.diff)}`}
                    tone={Math.abs(brief.plan.diff) < 1 ? 'text-[#8a8a8a]' : brief.plan.diff > 0 ? 'text-[#f5a524]' : 'text-[#a1a1aa]'}
                  />
                  <Row k="In units of planned risk" v={`${attempt.r >= 0 ? '+' : ''}${attempt.r.toFixed(2)}R`} />
                  <Row k="Closed by" v={exit ? (exit.action === 'end' ? 'end of run' : exit.action) : '—'} />
                </div>
              )}
              {ex.mode === 'trade' && brief.plan && brief.plan.diff > 0 && mistakes.length > 0 && (
                <p className="text-[11.5px] leading-relaxed text-[#8a8a8a]">
                  Breaking the plan paid this time. That is the outcome, not the process: across many runs it costs more than it saves.
                </p>
              )}
              <div>
                <Next to={2} label="How to be better" />
              </div>
            </div>
          </div>
        )}

        {stage === 2 && (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-2">
              {brief.mistakes.length ? (
                brief.mistakes.map((id) => (
                  <div key={id} className="rounded-sm border border-[#f5a524]/30 bg-[#f5a524]/[0.04] p-3">
                    <div className="text-[13px] font-medium text-white">{FIX[id].title}</div>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#a1a1aa]">{FIX[id].text}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-sm border border-[#1c1c1c] p-3 text-[12px] leading-relaxed text-[#a1a1aa]">
                  No mistakes to fix on this run. The aim now is to repeat it on a market you have not seen, so you know it was the habit and not the chart.
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <div className="rounded-sm border border-[#1c1c1c] p-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f5a524]">The rule</div>
                <div className="mt-1 text-[13px] text-white">{lesson.rule}</div>
                <ol className="mt-2 flex flex-col gap-1 text-[12px] text-[#a1a1aa]">
                  {lesson.how.map((h, i) => (
                    <li key={h} className="flex gap-2">
                      <span className="font-mono text-[#5c5c5c]">{i + 1}</span>
                      {h}
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <Next to={3} label="Relearn" />
              </div>
            </div>
          </div>
        )}

        {stage === 3 && (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-2">
              <div className="text-[13px] text-white">{lesson.relearn.idea}</div>
              <ul className="flex flex-col gap-1 text-[12px] text-[#a1a1aa]">
                {lesson.relearn.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="text-[#f5a524]">›</span>
                    {p}
                  </li>
                ))}
              </ul>
              <div className="rounded-sm border border-[#1c1c1c] p-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f5a524]">Why this matters · {ex.pain}</div>
                <p className="mt-1 text-[12px] leading-relaxed text-[#a1a1aa]">{ex.why}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5c5c5c]">Check before you re-practise</div>
              <div className="text-[12.5px] text-white">{check.q}</div>
              <div className="grid gap-1.5">
                {check.options.map((o, i) => (
                  <button
                    key={o}
                    onClick={() => setAnswer(i)}
                    className={cn(
                      'rounded-sm border px-2.5 py-1.5 text-left text-[12px]',
                      answer === i
                        ? i === check.answer
                          ? 'border-[#f5a524] bg-[#f5a524]/10 text-white'
                          : 'border-[#5c5c5c] bg-white/[0.04] text-[#a1a1aa] line-through'
                        : 'border-[#262626] text-[#d4d4d8] hover:border-[#5c5c5c]',
                    )}
                  >
                    {o}
                  </button>
                ))}
              </div>
              {answer !== null && (
                <p className="text-[12px] leading-relaxed text-[#a1a1aa]">
                  {learned ? <span className="text-[#f5a524]">Right. </span> : <span className="text-white">Not quite. Try again. </span>}
                  {learned && check.why}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {learned ? retryBtn(true) : null}
                {learned && <Next to={4} label="Move ahead" />}
              </div>
            </div>
          </div>
        )}

        {stage === 4 && (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                {m.mastered ? <BadgeCheck className="size-5 text-[#f5a524]" /> : <CircleDot className="size-5 text-[#8a8a8a]" />}
                <span className="text-[14px] text-white">{m.mastered ? `${ex.id} mastered` : `${ex.id} not mastered yet`}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#1c1c1c]">
                <div className="h-full rounded-full bg-[#f5a524]" style={{ width: `${Math.round(m.progress * 100)}%` }} />
              </div>
              <p className="text-[12px] leading-relaxed text-[#a1a1aa]">{m.text}</p>
              <p className="text-[11.5px] leading-relaxed text-[#5c5c5c]">
                Every re-practice uses a market you have not seen, so a pass means the habit held, not that you remembered the chart.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2">
              {m.mastered ? (
                <>
                  {onNext ? (
                    <button
                      onClick={onNext}
                      className="h-8 rounded-sm bg-[#f5a524] px-3 font-mono text-[11px] font-semibold text-black hover:brightness-110"
                    >
                      Move ahead: {nextTitle} ›
                    </button>
                  ) : (
                    <span className="text-[12.5px] text-white">That was the last exercise. Every level done.</span>
                  )}
                  {retryBtn(false)}
                </>
              ) : (
                <>
                  {learned ? retryBtn(true) : <Next to={3} label="Finish the relearn check" />}
                  {onNext && (
                    <button onClick={onNext} className="font-mono text-[11px] text-[#5c5c5c] underline-offset-2 hover:text-[#a1a1aa] hover:underline">
                      Skip ahead anyway
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
