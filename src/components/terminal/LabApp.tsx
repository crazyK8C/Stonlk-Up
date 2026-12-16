// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Check, Circle, CircleDot, LayoutGrid, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { go } from '@/lib/route';
import { LogoMark } from '../Logo';
import { LabTerminal } from './LabTerminal';
import { DIFFICULTY, EXERCISES, TYPE_HINT, type Exercise } from './exercises';
import { LOG_KEY, SESSION_KEY, clear, inr, load, type Attempt, type Session } from './store';
import { HISTORY } from './market';
import { DAY, QUADRANTS, dayKey, labStats, type LabStats } from './stats';

// The Lab's own page: black and amber only. Greys are shades, not colours.
const A = '#f5a524';

export function LabApp({ path }: { path: string }) {
  const id = path.split('/')[2];
  const ex = EXERCISES.find((e) => e.id === id);

  useEffect(() => {
    document.title = ex ? `${ex.id} ${ex.title} · Strategy Lab` : 'Strategy Lab · Stonk Up';
    return () => {
      document.title = 'Stonk Up';
    };
  }, [ex]);

  // An unknown exercise code falls back to the dashboard.
  useEffect(() => {
    if (id && !ex) go('/lab', true);
  }, [id, ex]);

  return (
    <div className="flex min-h-dvh flex-col bg-black text-[#e4e4e4] [color-scheme:dark]">
      <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-3 border-b border-[#1c1c1c] bg-black/90 px-3 backdrop-blur md:px-5">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="flex items-center gap-2 text-[#8a8a8a] hover:text-white"
          aria-label="Back to Stonk Up"
        >
          <LogoMark className="size-6" />
        </a>
        <span className="text-[#333]">/</span>
        <a
          href="/lab"
          onClick={(e) => {
            e.preventDefault();
            go('/lab');
          }}
          className="whitespace-nowrap font-mono text-[12px] font-semibold uppercase tracking-[0.22em]"
          style={{ color: A }}
        >
          Strategy Lab
        </a>
        {ex && (
          <>
            <span className="hidden text-[#333] sm:inline">/</span>
            <span className="hidden truncate font-mono text-[12px] text-[#c4c4c4] sm:inline">
              {ex.id} {ex.title}
            </span>
          </>
        )}
        <nav className="ml-auto flex items-center gap-1">
          {ex && (
            <TopButton onClick={() => go('/lab')}>
              <LayoutGrid className="size-3.5" /> <span className="hidden sm:inline">Dashboard</span>
            </TopButton>
          )}
          <TopButton onClick={() => go('/')}>
            <ArrowLeft className="size-3.5" /> <span className="hidden sm:inline">Back to app</span>
          </TopButton>
        </nav>
      </header>

      {ex ? (
        <main className="flex-1 p-0 pb-40 sm:p-2 sm:pb-40 lg:p-3">
          <LabTerminal
            exerciseId={ex.id}
            onOpen={(next) => go(`/lab/${next}`, true)}
            className="rounded-none border-x-0 sm:rounded-sm sm:border-x lg:h-[calc(100dvh-4.5rem)] lg:min-h-[640px]"
          />
        </main>
      ) : (
        <Dashboard />
      )}
    </div>
  );
}

function TopButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-[#262626] px-2.5 font-mono text-[11px] text-[#8a8a8a] hover:border-[#f5a524]/60 hover:text-white"
    >
      {children}
    </button>
  );
}

function Panel({ label, right, children, className }: { label: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('flex min-w-0 flex-col rounded-sm border border-[#1c1c1c] bg-[#070707]', className)}>
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-[#1c1c1c] px-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: A }}>
          {label}
        </span>
        {right}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}

const WEEKS = 36;
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);

function Dashboard() {
  const [log, setLog] = useState<Attempt[]>(() => load(LOG_KEY, []));
  const [session, setSession] = useState(readSession);
  // The Lab can be open in more than one tab: stay in step with the others.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === LOG_KEY) setLog(load(LOG_KEY, []));
      if (e.key === SESSION_KEY) setSession(readSession());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const s = useMemo(() => labStats(log), [log]);
  const [filter, setFilter] = useState<'all' | 'todo' | 'solved'>('all');
  const open = (id: string) => go(`/lab/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-3 p-3 md:gap-4 md:p-6">
      {/* Continue + progress */}
      <div className="grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {session ? (
          <SessionCard
            session={session}
            onResume={() => open(session.ex)}
            onDiscard={() => {
              clear(SESSION_KEY);
              setSession(null);
            }}
          />
        ) : (
          <ContinueCard s={s} onOpen={open} />
        )}
        <SolvedCard s={s} />
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <Stat label="Attempts" value={String(s.attempts)} sub={`${s.activeDays} active day${s.activeDays === 1 ? '' : 's'}`} />
        <Stat
          label="Objective pass rate"
          value={pct(s.passRate)}
          sub="Trade exercises · process, not profit"
        />
        <Stat
          label="Calibration"
          value={s.hitRate === null ? '—' : `${pct(s.hitRate)} / ${pct(s.avgConfidence)}`}
          sub={
            s.calls < 5
              ? `Right vs sure · ${s.calls}/5 calls for a reading`
              : (s.avgConfidence ?? 0) - (s.hitRate ?? 0) > 0.1
                ? 'Right vs sure · overconfident'
                : 'Right vs sure · well calibrated'
          }
        />
        <Stat label="Streak" value={`${s.streak} day${s.streak === 1 ? '' : 's'}`} sub="Days in a row with an attempt" />
      </div>

      <div className="grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3 md:gap-4">
          {/* Problem set */}
          <Panel
            label="Exercises"
            right={
              <div className="flex gap-0.5 font-mono text-[10px] uppercase tracking-wider">
                {(['all', 'todo', 'solved'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      'rounded-sm px-2 py-1',
                      filter === f ? 'bg-[#f5a524] text-black' : 'text-[#5c5c5c] hover:text-[#c4c4c4]',
                    )}
                  >
                    {f === 'todo' ? 'To do' : f}
                  </button>
                ))}
              </div>
            }
          >
            <ProblemTable s={s} filter={filter} live={session?.ex} onOpen={open} />
          </Panel>
          <Panel label="Activity" right={<span className="font-mono text-[10px] text-[#5c5c5c]">last {WEEKS} weeks</span>}>
            <Heatmap perDay={s.perDay} />
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-3 md:gap-4">
          <Panel label="Process vs outcome" right={<span className="font-mono text-[10px] text-[#5c5c5c]">trade runs</span>}>
            <Quadrants s={s} />
          </Panel>
          <Panel label="Skills">
            <Skills s={s} />
          </Panel>
          <Panel label="Recent attempts">
            <Recent log={log} onOpen={open} />
          </Panel>
        </div>
      </div>

      <p className="pb-4 text-center font-mono text-[10px] text-[#4a4a4a]">
        Model markets, never real prices · Paper ₹1,00,000 · Not investment advice · Results are saved in this browser
        <br />© 2026 Kunal Chaturvedi · Stonk Up. All rights reserved.
      </p>
    </main>
  );
}

function readSession(): Session | null {
  const v = load<Session | null>(SESSION_KEY, null);
  return v && EXERCISES.some((e) => e.id === v.ex) && (v.phase === 'plan' || v.phase === 'run') ? v : null;
}

function SessionCard({ session, onResume, onDiscard }: { session: Session; onResume: () => void; onDiscard: () => void }) {
  const ex = EXERCISES.find((e) => e.id === session.ex)!;
  const day = Math.max(0, session.sim.revealed - HISTORY);
  const running = session.phase === 'run';
  const progress = running ? Math.min(1, day / session.days) : 0;
  const p = session.plan;
  return (
    <section className="relative overflow-hidden rounded-sm border border-[#f5a524]/40 bg-[#070707] p-5 md:p-6">
      <div className="relative flex h-full flex-col gap-4">
        <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: A }}>
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60" style={{ background: A }} />
            <span className="relative inline-flex size-2 rounded-full" style={{ background: A }} />
          </span>
          Session in progress
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px]" style={{ color: A }}>
              {ex.id}
            </span>
            <h1 className="text-[22px] font-semibold tracking-tight text-white md:text-[26px]">{ex.title}</h1>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Tag>Level {ex.level} · {ex.levelName}</Tag>
            <Tag>{ex.type}</Tag>
            <Tag>{DIFFICULTY[ex.id]}</Tag>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[#1c1c1c] py-3 xl:grid-cols-4">
          <SessionFact k="Step" v={running ? '3/4 · Run' : '2/4 · Plan'} />
          <SessionFact
            k="Where you are"
            v={running ? (session.sim.paused !== null ? `Checkpoint · day +${day}` : `Day +${day} of ${session.days}`) : 'Setting the trade'}
          />
          <SessionFact
            k={ex.mode === 'predict' ? 'Your call' : 'Position'}
            v={
              ex.mode === 'predict'
                ? `${p.direction === 'up' ? 'Higher' : 'Lower'} · ${p.confidence}%`
                : `${running ? session.sim.qty : p.qty} sh · stop ${session.sim.stop.toFixed(1)}`
            }
          />
          <SessionFact k="Last active" v={ago(session.updated) === 'now' ? 'just now' : `${ago(session.updated)} ago`} />
        </dl>
        {running && <Bar value={progress} />}

        <div className="mt-auto flex flex-wrap items-center gap-3">
          <button
            onClick={onResume}
            className="inline-flex h-10 items-center gap-2 rounded-sm px-5 font-mono text-[12.5px] font-semibold text-black hover:brightness-110"
            style={{ background: A }}
          >
            <Play className="size-4" /> Resume session
          </button>
          <button
            onClick={onDiscard}
            className="inline-flex h-10 items-center rounded-sm border border-[#262626] px-4 font-mono text-[12px] text-[#8a8a8a] hover:border-[#5c5c5c] hover:text-white"
          >
            Discard
          </button>
          <span className="font-mono text-[11px] text-[#5c5c5c]">Picks up on the same market, where you left it</span>
        </div>
      </div>
    </section>
  );
}

function SessionFact({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5c5c5c]">{k}</dt>
      <dd className="mt-0.5 truncate font-mono text-[13px] tabular-nums text-white">{v}</dd>
    </div>
  );
}

function ContinueCard({ s, onOpen }: { s: LabStats; onOpen: (id: string) => void }) {
  const ex = s.next;
  return (
    <section className="relative overflow-hidden rounded-sm border border-[#1c1c1c] bg-[#070707] p-5 md:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'linear-gradient(to left, black, transparent 70%)',
        }}
      />
      <div className="relative flex h-full flex-col gap-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: A }}>
          {s.attempts === 0 ? 'Start here' : ex ? 'Continue' : 'All exercises mastered'}
        </span>
        {ex ? (
          <>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[13px]" style={{ color: A }}>
                  {ex.id}
                </span>
                <h1 className="text-[22px] font-semibold tracking-tight text-white md:text-[26px]">{ex.title}</h1>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Tag>Level {ex.level} · {ex.levelName}</Tag>
                <Tag>{ex.type}</Tag>
                <Tag>{DIFFICULTY[ex.id]}</Tag>
              </div>
              <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-[#a1a1a1]">{ex.objective}</p>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-3">
              <button
                onClick={() => onOpen(ex.id)}
                className="inline-flex h-10 items-center gap-2 rounded-sm px-5 font-mono text-[12.5px] font-semibold text-black hover:brightness-110"
                style={{ background: A }}
              >
                <Play className="size-4" /> {s.byEx[ex.id].attempts ? 'Resume' : 'Start'} {ex.id}
              </button>
              <span className="font-mono text-[11px] text-[#5c5c5c]">Brief → Plan → Run → Review · about 3 minutes</span>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-[22px] font-semibold tracking-tight text-white">Every objective passed.</h1>
            <p className="max-w-xl text-[13.5px] text-[#a1a1a1]">
              Retry any exercise on a new market to see whether the habit holds. One pass can be luck; five in a row is a habit.
            </p>
            <button
              onClick={() => onOpen(EXERCISES[0].id)}
              className="mt-auto inline-flex h-10 w-fit items-center gap-2 rounded-sm px-5 font-mono text-[12.5px] font-semibold text-black"
              style={{ background: A }}
            >
              <Play className="size-4" /> Run 1.1 again
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function SolvedCard({ s }: { s: LabStats }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <section className="flex items-center gap-6 rounded-sm border border-[#1c1c1c] bg-[#070707] p-5 md:p-6">
      <div className="relative size-[120px] shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="#1c1c1c" strokeWidth="6" />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={A}
            strokeWidth="6"
            strokeLinecap="butt"
            strokeDasharray={`${(c * s.mastered) / s.total} ${c}`}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="font-mono text-[26px] font-semibold tabular-nums text-white">
              {s.mastered}
              <span className="text-[15px] text-[#5c5c5c]">/{s.total}</span>
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#5c5c5c]">Mastered</div>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="font-mono text-[10.5px] text-[#5c5c5c]">
          {s.solved} passed once · {s.mastered} mastered on a fresh market
        </div>
        {s.byDifficulty.map((d) => (
          <div key={d.d}>
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-[#a1a1a1]">{d.d}</span>
              <span className="tabular-nums text-white">
                {d.mastered}
                <span className="text-[#5c5c5c]">/{d.total}</span>
              </span>
            </div>
            <Bar value={d.total ? d.mastered / d.total : 0} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Bar({ value }: { value: number }) {
  return (
    <div className="mt-1 h-1 w-full bg-[#1c1c1c]">
      <div className="h-full" style={{ width: `${Math.round(value * 100)}%`, background: A }} />
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm border border-[#262626] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#8a8a8a]">
      {children}
    </span>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-sm border border-[#1c1c1c] bg-[#070707] px-4 py-3">
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5c5c5c]">{label}</div>
      <div className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-white">{value}</div>
      <div className="mt-0.5 text-[11.5px] leading-snug text-[#6b6b6b] lg:truncate">{sub}</div>
    </div>
  );
}

function ProblemTable({
  s,
  filter,
  live,
  onOpen,
}: {
  s: LabStats;
  filter: 'all' | 'todo' | 'solved';
  live?: string;
  onOpen: (id: string) => void;
}) {
  const rows = EXERCISES.filter((e) => (filter === 'all' ? true : filter === 'solved' ? s.byEx[e.id].solved : !s.byEx[e.id].solved));
  if (!rows.length)
    return <div className="p-6 text-center font-mono text-[11px] text-[#5c5c5c]">Nothing here yet.</div>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c5c]">
            <th className="w-8 py-2 pl-4 font-normal" />
            <th className="py-2 font-normal">Exercise</th>
            <th className="hidden py-2 font-normal sm:table-cell">Type</th>
            <th className="hidden py-2 font-normal md:table-cell">Difficulty</th>
            <th className="hidden py-2 text-right font-normal sm:table-cell">Passed</th>
            <th className="py-2 text-right font-normal">Best</th>
            <th className="py-2 pr-4" />
          </tr>
        </thead>
        <tbody>
          {rows.map((e, i) => (
            <ProblemRow key={e.id} e={e} r={s.byEx[e.id]} live={live === e.id} striped={i % 2 === 0} onOpen={onOpen} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProblemRow({
  e,
  r,
  striped,
  live,
  onOpen,
}: {
  e: Exercise;
  r: LabStats['byEx'][string];
  striped: boolean;
  live: boolean;
  onOpen: (id: string) => void;
}) {
  const Icon = r.mastered ? BadgeCheck : r.solved ? Check : r.attempts ? CircleDot : Circle;
  const d = DIFFICULTY[e.id];
  return (
    <tr
      onClick={() => onOpen(e.id)}
      className={cn('group cursor-pointer border-t border-[#141414] hover:bg-[#f5a524]/[0.05]', striped && 'bg-white/[0.012]')}
    >
      <td className="py-2.5 pl-4">
        <Icon className="size-4" style={{ color: r.mastered ? A : r.solved ? '#c4c4c4' : r.attempts ? '#8a8a8a' : '#333' }} />
      </td>
      <td className="py-2.5 pr-3">
        <div className="text-[13.5px] text-white group-hover:text-[#f5a524]">
          <span className="mr-1.5 font-mono text-[#5c5c5c]">{e.id}</span>
          {e.title}
        </div>
        <div className="font-mono text-[10.5px] text-[#5c5c5c]">
          <span className="md:hidden">{d} · </span>
          {e.pain}
        </div>
      </td>
      <td className="hidden py-2.5 pr-3 font-mono text-[11.5px] text-[#a1a1a1] sm:table-cell" title={TYPE_HINT[e.type]}>
        {e.type}
      </td>
      <td className="hidden py-2.5 pr-3 md:table-cell">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#a1a1a1]">
          <span className="flex gap-0.5">
            {[0, 1, 2].map((k) => (
              <span
                key={k}
                className="h-2.5 w-1"
                style={{ background: k < (d === 'Easy' ? 1 : d === 'Medium' ? 2 : 3) ? A : '#262626' }}
              />
            ))}
          </span>
          {d}
        </span>
      </td>
      <td className="hidden py-2.5 pr-3 text-right font-mono text-[11.5px] tabular-nums text-[#a1a1a1] sm:table-cell">
        {r.attempts ? `${r.passes}/${r.attempts}` : '—'}
      </td>
      <td className="py-2.5 pr-3 text-right font-mono text-[11.5px] tabular-nums text-[#a1a1a1]">
        {r.bestR === null ? '—' : `${r.bestR >= 0 ? '+' : ''}${r.bestR.toFixed(2)}R`}
      </td>
      <td className="py-2.5 pr-4 text-right">
        <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-[11px] text-[#5c5c5c] group-hover:text-[#f5a524]">
          {live ? (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ color: A }}>
              <span className="size-1.5 animate-pulse rounded-full" style={{ background: A }} /> In progress
            </span>
          ) : r.mastered ? (
            'Mastered'
          ) : r.solved ? (
            'Re-practise'
          ) : r.attempts ? (
            'Try again'
          ) : (
            'Solve'
          )}{' '}
          <ArrowRight className="size-3.5" />
        </span>
      </td>
    </tr>
  );
}

const QUAD_NOTE: Record<(typeof QUADRANTS)[number], string> = {
  'Earned win': 'Good process, good result',
  'Bad beat': 'Good process, bad luck',
  'Dumb luck': 'Weak process, got away with it',
  'Deserved loss': 'Weak process, bad result',
};

function Quadrants({ s }: { s: LabStats }) {
  const total = QUADRANTS.reduce((n, q) => n + s.quadrants[q], 0);
  return (
    <div className="p-4">
      <div className="grid grid-cols-[auto_1fr_1fr] gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#5c5c5c]">
        <span />
        <span className="text-center">Result +</span>
        <span className="text-center">Result −</span>
        {(['Process ✓', 'Process ✗'] as const).map((row, ri) => (
          <Fragment key={row}>
            <span className="flex items-center pr-1 [writing-mode:vertical-rl] rotate-180 text-center">{row}</span>
            {QUADRANTS.slice(ri * 2, ri * 2 + 2).map((q) => {
              const n = s.quadrants[q];
              const good = q === 'Earned win' || q === 'Bad beat';
              return (
                <div
                  key={q}
                  className="rounded-sm border p-2.5"
                  style={{ borderColor: good && n ? 'rgba(245,165,36,0.45)' : '#1c1c1c', background: good && n ? 'rgba(245,165,36,0.06)' : 'transparent' }}
                >
                  <div className="font-mono text-[20px] font-semibold normal-case tabular-nums tracking-normal text-white">{n}</div>
                  <div className="normal-case tracking-normal" style={{ color: good ? A : '#a1a1a1' }}>
                    {q}
                  </div>
                  <div className="mt-0.5 font-sans text-[10.5px] normal-case tracking-normal text-[#5c5c5c]">{QUAD_NOTE[q]}</div>
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-[#6b6b6b]">
        {total === 0
          ? 'Finish a trade exercise to start this grid. The top row is what you control.'
          : `${Math.round(((s.quadrants['Earned win'] + s.quadrants['Bad beat']) / total) * 100)}% of your trade runs followed the process, whatever the result.`}
      </p>
    </div>
  );
}

function Skills({ s }: { s: LabStats }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      {s.byType.map((t) => (
        <div key={t.t}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12.5px] text-white">{t.t}</span>
            <span className="font-mono text-[10.5px] tabular-nums text-[#5c5c5c]">
              {t.solved}/{t.total} solved · {t.passRate === null ? 'no runs' : `${pct(t.passRate)} pass`}
            </span>
          </div>
          <div className="text-[11px] text-[#5c5c5c]">{TYPE_HINT[t.t]}</div>
          <Bar value={t.total ? t.solved / t.total : 0} />
        </div>
      ))}
    </div>
  );
}

function Heatmap({ perDay }: { perDay: Record<string, number> }) {
  const weeks = WEEKS;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  // Columns are weeks ending this week; rows are Monday to Sunday.
  const end = today.getTime() + ((7 - ((today.getDay() + 6) % 7) - 1) * DAY);
  const start = end - (weeks * 7 - 1) * DAY;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => start + i * DAY);
  const max = Math.max(1, ...Object.values(perDay));
  const total = Object.values(perDay).reduce((a, b) => a + b, 0);
  return (
    <div className="p-4">
      {/* Narrow screens scroll this sideways; start at the latest week. */}
      <div className="overflow-x-auto" ref={(el) => {
          if (el) el.scrollLeft = el.scrollWidth;
        }}>
        <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
          {cells.map((t) => {
            const n = perDay[dayKey(t)] ?? 0;
            const future = t > today.getTime();
            return (
              <div
                key={t}
                title={`${new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${n} attempt${n === 1 ? '' : 's'}`}
                className="size-[13px] rounded-[2px]"
                style={{
                  background: future ? 'transparent' : n ? `rgba(245,165,36,${0.25 + (0.75 * n) / max})` : '#141414',
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between font-mono text-[10.5px] text-[#5c5c5c]">
        <span>
          {total} attempt{total === 1 ? '' : 's'} in {WEEKS} weeks
        </span>
        <span className="flex items-center gap-1">
          Less
          {[0, 0.35, 0.6, 1].map((o) => (
            <span key={o} className="size-[10px] rounded-[2px]" style={{ background: o ? `rgba(245,165,36,${o})` : '#141414' }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

function Recent({ log, onOpen }: { log: Attempt[]; onOpen: (id: string) => void }) {
  if (!log.length)
    return <div className="p-6 text-center font-mono text-[11px] text-[#5c5c5c]">No attempts yet. Your first run will show here.</div>;
  return (
    <ul className="max-h-[236px] overflow-y-auto">
      {log.slice(0, 12).map((a) => (
        <li key={a.at}>
          <button
            onClick={() => onOpen(a.ex)}
            className="flex w-full items-center gap-3 border-t border-[#141414] px-4 py-2 text-left first:border-0 hover:bg-white/[0.02]"
          >
            <span className="w-7 font-mono text-[11px]" style={{ color: A }}>
              {a.ex}
            </span>
            <span className={cn('w-10 font-mono text-[10.5px] font-semibold', a.pass ? '' : 'text-[#6b6b6b]')} style={a.pass ? { color: A } : undefined}>
              {a.confidence !== undefined ? (a.correct ? 'RIGHT' : 'WRONG') : a.pass ? 'PASS' : 'FAIL'}
            </span>
            <span className="flex-1 truncate text-[12px] text-[#c4c4c4]">
              {a.confidence !== undefined ? `Called at ${a.confidence}%` : `${a.label} · ${inr(a.pnl)}`}
            </span>
            <span className="font-mono text-[10.5px] text-[#4a4a4a]">{ago(a.at)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}
