// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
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
      <div className="relative grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10 xl:gap-16">
        <div className="flex flex-col gap-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.24em]" style={{ color: A }}>
            Strategy Lab
          </span>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-white sm:text-[32px] xl:text-[38px]">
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
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm px-6 sm:w-auto font-mono text-[13px] font-semibold text-black hover:brightness-110"
              style={{ background: A }}
            >
              {session ? 'Resume your session' : s.attempts ? 'Open the Lab' : 'Enter the Lab'} <ArrowUpRight className="size-4" />
            </a>
            <span className="font-mono text-[11px] text-[#5c5c5c]">{session ? `${session.ex} is waiting where you left it · opens in a new tab` : 'Opens in a new tab · no real money'}</span>
          </div>
          <dl className="mt-2 grid grid-cols-3 border-t border-[#1c1c1c] pt-4">
            {[
              ['Mastered', `${s.mastered}/${s.total}`],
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
        <div className="flex min-w-0 flex-col">
          <div className="mb-3 flex items-baseline justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#5c5c5c]">
            <span>Five levels · six exercises</span>
            <span>
              {s.mastered}/{s.total} mastered
            </span>
          </div>
          <ol className="flex flex-col divide-y divide-[#1c1c1c] rounded-sm border border-[#1c1c1c]">
            {levels.map((e) => {
              const items = EXERCISES.filter((x) => x.level === e.level);
              const solved = items.filter((x) => s.byEx[x.id].mastered).length;
              const live = items.some((x) => x.id === session?.ex);
              return (
                <li key={e.level} className="flex items-center gap-4 px-4 py-3">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-sm border font-mono text-[12px] tabular-nums"
                    style={
                      solved === items.length
                        ? { background: A, borderColor: A, color: '#000' }
                        : { borderColor: live ? A : '#262626', color: live ? A : '#8a8a8a' }
                    }
                  >
                    {e.level}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] text-white">{e.levelName}</div>
                    <div className="truncate font-mono text-[11px] text-[#5c5c5c]">
                      {items.map((x) => `${x.id} ${x.title}`).join(' · ')}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-wider" style={{ color: live || solved === items.length ? A : '#5c5c5c' }}>
                    {live ? 'In progress' : solved === items.length ? 'Mastered' : `${solved}/${items.length}`}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
