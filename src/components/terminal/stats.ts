// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import { DIFFICULTY, EXERCISES, type Difficulty, type ExerciseType } from './exercises';
import type { Attempt } from './store';
import { mastery } from './debrief';

export const QUADRANTS = ['Earned win', 'Bad beat', 'Dumb luck', 'Deserved loss'] as const;
const DAY = 86400000;
const dayKey = (t: number) => new Date(t).toLocaleDateString('en-CA');

export type ExerciseRecord = {
  attempts: number;
  passes: number;
  solved: boolean;
  /** Passed on at least two markets with the latest attempt passing (see debrief.ts). */
  mastered: boolean;
  bestR: number | null;
  last: number | null;
};

export function labStats(log: Attempt[], now = Date.now()) {
  const byEx: Record<string, ExerciseRecord> = {};
  for (const e of EXERCISES) {
    const mine = log.filter((a) => a.ex === e.id);
    const trades = mine.filter((a) => a.confidence === undefined);
    byEx[e.id] = {
      attempts: mine.length,
      passes: mine.filter((a) => a.pass).length,
      solved: mine.some((a) => a.pass),
      mastered: mastery(e, log).mastered,
      bestR: trades.length ? Math.max(...trades.map((a) => a.r)) : null,
      last: mine.length ? Math.max(...mine.map((a) => a.at)) : null,
    };
  }

  const solved = EXERCISES.filter((e) => byEx[e.id].solved);
  const byDifficulty = (['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => {
    const all = EXERCISES.filter((e) => DIFFICULTY[e.id] === d);
    return {
      d,
      total: all.length,
      solved: all.filter((e) => byEx[e.id].solved).length,
      mastered: all.filter((e) => byEx[e.id].mastered).length,
    };
  });
  const types = [...new Set(EXERCISES.map((e) => e.type))] as ExerciseType[];
  const byType = types.map((t) => {
    const all = EXERCISES.filter((e) => e.type === t);
    const tries = log.filter((a) => all.some((e) => e.id === a.ex));
    return {
      t,
      total: all.length,
      solved: all.filter((e) => byEx[e.id].solved).length,
      passRate: tries.length ? tries.filter((a) => a.pass).length / tries.length : null,
    };
  });

  // Process versus outcome, for trade exercises only.
  const quadrants = Object.fromEntries(QUADRANTS.map((q) => [q, 0])) as Record<(typeof QUADRANTS)[number], number>;
  for (const a of log) if (a.label in quadrants) quadrants[a.label as (typeof QUADRANTS)[number]]++;
  const trades = log.filter((a) => a.confidence === undefined);

  const calls = log.filter((a) => a.confidence !== undefined);
  const hitRate = calls.length ? calls.filter((a) => a.correct).length / calls.length : null;
  const avgConfidence = calls.length ? calls.reduce((s, a) => s + (a.confidence ?? 0), 0) / calls.length / 100 : null;

  // Activity: attempts per calendar day, and the run of days ending today or yesterday.
  const perDay: Record<string, number> = {};
  for (const a of log) perDay[dayKey(a.at)] = (perDay[dayKey(a.at)] ?? 0) + 1;
  let streak = 0;
  let cursor = perDay[dayKey(now)] ? now : now - DAY;
  while (perDay[dayKey(cursor)]) {
    streak++;
    cursor -= DAY;
  }

  return {
    byEx,
    solved: solved.length,
    mastered: EXERCISES.filter((e) => byEx[e.id].mastered).length,
    total: EXERCISES.length,
    byDifficulty,
    byType,
    attempts: log.length,
    passRate: trades.length ? trades.filter((a) => a.pass).length / trades.length : null,
    quadrants,
    calls: calls.length,
    hitRate,
    avgConfidence,
    perDay,
    activeDays: Object.keys(perDay).length,
    streak,
    next: EXERCISES.find((e) => !byEx[e.id].mastered) ?? null,
  };
}

export type LabStats = ReturnType<typeof labStats>;
export { dayKey, DAY };
