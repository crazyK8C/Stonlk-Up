import { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { EXERCISES } from './exercises';
import { LOG_KEY, SESSION_KEY, load, type Attempt, type Session } from './store';
import { labStats } from './stats';

const A = '#f5a524';

/** The Lab's front door inside the app. The Lab itself opens on its own page at /lab. */
export function LabEntry() {
  const s = useMemo(() => labStats(load<Attempt[]>(LOG_KEY, [])), []);
  const session = useMemo(() => load<Session | null>(SESSION_KEY, null), []);
  const levels = [...new Map(EXERCISES.map((e) => [e.level, e])).values()];
  return (
    <section className="relative overflow-hidden rounded-md border border-[#1c1c1c] bg-black text-[#e4e4e4]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          maskImage: 'radial-gradient(ellipse at 80% 20%, black, transparent 65%)',
        }}
      />
      <div className="relative grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12">
        <div className="flex flex-col gap-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.24em]" style={{ color: A }}>
            Strategy Lab
          </span>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-white md:text-[36px]">
            Practise the decision, not the trade.
          </h1>
          <p className="max-w-lg text-[14.5px] leading-relaxed text-[#a1a1a1]">
            Six exercises on model markets. Each one trains a habit new traders get wrong: sizing, exits, holding through a
            drop, ignoring the crowd. You are graded on your process, and your record builds as you go.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/lab"
              target="_blank"
              rel="noopener"
              className="inline-flex h-11 items-center gap-2 rounded-sm px-6 font-mono text-[13px] font-semibold text-black hover:brightness-110"
              style={{ background: A }}
            >
              {session ? 'Resume your session' : s.attempts ? 'Open the Lab' : 'Enter the Lab'} <ArrowUpRight className="size-4" />
            </a>
            <span className="font-mono text-[11px] text-[#5c5c5c]">{session ? `${session.ex} is waiting where you left it · opens in a new tab` : 'Opens in a new tab · no real money'}</span>
          </div>
          <dl className="mt-2 grid max-w-md grid-cols-3 border-t border-[#1c1c1c] pt-4">
            {[
              ['Solved', `${s.solved}/${s.total}`],
              ['Attempts', String(s.attempts)],
              ['Streak', `${s.streak}d`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5c5c5c]">{k}</dt>
                <dd className="mt-0.5 font-mono text-[20px] font-semibold tabular-nums text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ol className="flex flex-col self-center border-l border-[#1c1c1c]">
          {levels.map((e) => {
            const done = EXERCISES.filter((x) => x.level === e.level).every((x) => s.byEx[x.id].solved);
            return (
              <li key={e.level} className="relative py-2.5 pl-6">
                <span
                  className="absolute -left-[5px] top-[15px] size-[9px] rounded-full border"
                  style={{ borderColor: done ? A : '#333', background: done ? A : '#000' }}
                />
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#5c5c5c]">Level {e.level}</div>
                <div className="text-[14px] text-white">{e.levelName}</div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
