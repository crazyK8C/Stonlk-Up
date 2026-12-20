// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
// The after-run debrief: what you missed, how to be better, and whether the skill is mastered.
// Pure functions of the run, so they can be tested without a browser.
import { ACCOUNT, plannedLoss, riskPct, rewardRisk, type Exercise, type Outcome, type Plan } from './exercises';
import { HISTORY, ruinOdds, type Candle } from './market';
import type { Attempt } from './store';

export type Moment = {
  /** Bar index on the chart, for "show on chart". */
  bar: number;
  /** Day after the decision, as the chart labels it. */
  day: number;
  title: string;
  detail: string;
  /** Rupee effect of this choice against the plan (positive helped), when it can be measured. */
  effect?: number;
  kind: 'mistake' | 'good' | 'info';
};

export type MistakeId = 'oversize' | 'undersize' | 'ruin' | 'widen' | 'earlyExit' | 'panic' | 'chase' | 'overconfident' | 'underconfident' | 'shortRR';

/** Replays the run with the plan alone: initial size, stop and target, no hand-made moves. */
export function planOnly(candles: Candle[], plan: Plan, entry: number) {
  for (let i = HISTORY; i < candles.length; i++) {
    const k = candles[i];
    if (k.l <= plan.stop) return { pnl: (Math.min(k.o, plan.stop) - entry) * plan.qty, bar: i, by: 'stop' as const };
    if (k.h >= plan.target) return { pnl: (Math.max(k.o, plan.target) - entry) * plan.qty, bar: i, by: 'target' as const };
  }
  const last = candles.length - 1;
  return { pnl: (candles[last].c - entry) * plan.qty, bar: last, by: 'end' as const };
}

const dayOf = (bar: number) => bar + 1 - HISTORY;
const pct = (a: number, b: number) => ((a - b) / b) * 100;
const rs = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');

/** Quantities that put the planned loss inside a band of the account. */
export function sizeBand(plan: Plan, entry: number, lo = 0.005, hi = 0.01) {
  const perShare = entry - plan.stop;
  if (perShare <= 0) return null;
  return { min: Math.ceil((ACCOUNT * lo) / perShare), max: Math.floor((ACCOUNT * hi) / perShare) };
}

export function debrief(ex: Exercise, o: Outcome, candles: Candle[], log: Attempt[]) {
  const moments: Moment[] = [];
  const mistakes: MistakeId[] = [];
  const close = candles[candles.length - 1].c;

  if (ex.mode === 'predict') {
    const move = pct(close, o.entry);
    const right = o.plan.direction === 'up' ? close > o.entry : close < o.entry;
    moments.push({
      bar: candles.length - 1,
      day: dayOf(candles.length - 1),
      title: `You called ${o.plan.direction === 'up' ? 'higher' : 'lower'} at ${o.plan.confidence}%`,
      detail: `Price moved ${move >= 0 ? '+' : ''}${move.toFixed(1)}% over the hidden days, so the call was ${right ? 'right' : 'wrong'}. One call says little; the pattern across calls is what counts.`,
      kind: right ? 'good' : 'info',
    });
    const calls = log.filter((a) => a.ex === ex.id && a.confidence !== undefined);
    if (calls.length >= 3) {
      const hit = calls.filter((a) => a.correct).length / calls.length;
      const conf = calls.reduce((s, a) => s + (a.confidence ?? 0), 0) / calls.length / 100;
      if (conf - hit > 0.15) mistakes.push('overconfident');
      else if (hit - conf > 0.15) mistakes.push('underconfident');
      moments.push({
        bar: candles.length - 1,
        day: dayOf(candles.length - 1),
        title: `Across ${calls.length} calls: ${Math.round(hit * 100)}% right at ${Math.round(conf * 100)}% average confidence`,
        detail:
          conf - hit > 0.15
            ? 'Your confidence is ahead of your results. That gap is overconfidence, and it is what drives overtrading.'
            : hit - conf > 0.15
              ? 'You are right more often than you claim. Under-confidence costs less, but still misprices your edge.'
              : 'Confidence and results roughly match. That is calibration.',
        kind: Math.abs(conf - hit) > 0.15 ? 'mistake' : 'good',
      });
    }
    return { moments, mistakes, plan: null };
  }

  const base = planOnly(candles, o.plan, o.entry);
  const risk = riskPct(o.plan, o.entry);
  const decision = HISTORY - 1;

  // Sizing, judged at the moment of entry.
  if (ex.type === 'Size') {
    if (ex.id === '2.2') {
      const odds = ruinOdds(risk, 1.5);
      if (odds >= 0.05) mistakes.push('ruin');
      if (risk < 0.5) mistakes.push('undersize');
      moments.push({
        bar: decision,
        day: 0,
        title: `Entry: ${risk.toFixed(2)}% of the account at risk`,
        detail: `At this size a −30% drawdown over 100 trades has a ${(odds * 100).toFixed(1)}% chance. The limit was 5%.`,
        kind: odds >= 0.05 || risk < 0.5 ? 'mistake' : 'good',
      });
    } else {
      const band = sizeBand(o.plan, o.entry);
      if (risk > 1) mistakes.push('oversize');
      if (risk < 0.5) mistakes.push('undersize');
      moments.push({
        bar: decision,
        day: 0,
        title: `Entry: ${o.plan.qty} shares, ${rs(plannedLoss(o.plan, o.entry))} at risk (${risk.toFixed(2)}%)`,
        detail: band
          ? `With your stop ${(o.entry - o.plan.stop).toFixed(1)} below entry, ${band.min}–${band.max} shares keeps the loss at 0.5–1%. Size comes from the stop, not from how much you like the chart.`
          : 'The stop must sit below the entry for the size to mean anything.',
        kind: risk > 1 || risk < 0.5 ? 'mistake' : 'good',
      });
    }
  }
  if (ex.type === 'Plan' && rewardRisk(o.plan, o.entry) < 1.5) mistakes.push('shortRR');

  // Every hand-made move during the run, measured against what the plan alone would have done.
  for (const f of o.fills) {
    const day = dayOf(f.bar);
    if (f.action === 'exit' || f.action === 'trim') {
      const aboveStop = pct(f.price, o.plan.stop);
      // What those shares did afterwards under the plan's own exit.
      const later = (base.bar >= f.bar ? (base.pnl / o.plan.qty + o.entry) : f.price) - f.price;
      const cost = later * f.qty;
      mistakes.push(ex.type === 'Hold' ? 'panic' : 'earlyExit');
      moments.push({
        bar: f.bar,
        day,
        title: `Day +${day}: you ${f.action === 'exit' ? 'closed' : 'cut half'} at ${f.price.toFixed(1)}`,
        detail: `Price was still ${aboveStop.toFixed(1)}% above your stop, so the rule had not fired. Left to the plan, ${f.qty === 1 ? 'that share' : `those ${f.qty} shares`} would have ${base.by === 'stop' ? 'hit the stop' : base.by === 'target' ? 'reached the target' : 'run to the end'} for ${cost >= 0 ? rs(cost) + ' more' : rs(-cost) + ' less'}.`,
        effect: -cost,
        kind: 'mistake',
      });
    } else if (f.action === 'add') {
      const closedAt = [...o.fills].reverse().find((x) => x.action !== 'add')?.price ?? close;
      const after = (closedAt - f.price) * f.qty;
      mistakes.push('chase');
      moments.push({
        bar: f.bar,
        day,
        title: `Day +${day}: you added ${f.qty} share${f.qty === 1 ? '' : 's'} at ${f.price.toFixed(1)}`,
        detail: `That took you past your planned size after the feed got louder. ${f.qty === 1 ? 'That share' : 'Those shares'} ${after >= 0 ? 'made' : 'lost'} ${rs(Math.abs(after))} by the time the trade closed, and with more shares the same stop costs more.`,
        effect: after,
        kind: 'mistake',
      });
    } else if (f.action === 'stop' || f.action === 'target') {
      moments.push({
        bar: f.bar,
        day,
        title: `Day +${day}: your ${f.action} closed the trade at ${f.price.toFixed(1)}`,
        detail: f.action === 'stop' ? 'The rule you set before entry decided the exit. A planned loss is a cost of business, not a mistake.' : 'The plan paid out as designed.',
        kind: 'good',
      });
    }
  }
  if (o.widened) {
    mistakes.push('widen');
    moments.push({
      bar: o.fills.find((f) => f.action === 'stop')?.bar ?? decision + 1,
      day: dayOf(o.fills.find((f) => f.action === 'stop')?.bar ?? decision + 1),
      title: 'You moved the stop further away',
      detail: `The original stop was ${o.plan.stop.toFixed(1)}. Moving it as price came near raised the loss you were exposed to above the ${risk.toFixed(2)}% you planned.`,
      kind: 'mistake',
    });
  }

  moments.sort((a, b) => a.bar - b.bar);
  return {
    moments,
    mistakes: [...new Set(mistakes)],
    plan: { pnl: base.pnl, by: base.by, diff: o.pnl - base.pnl },
  };
}

export type Debrief = ReturnType<typeof debrief>;

/** Mastered: the skill held on at least two different markets and the latest attempt passed. */
export function mastery(ex: Exercise, log: Attempt[]) {
  const mine = log.filter((a) => a.ex === ex.id).sort((a, b) => b.at - a.at);
  if (ex.mode === 'predict') {
    const need = 5;
    const hit = mine.filter((a) => a.correct).length / (mine.length || 1);
    const conf = mine.reduce((s, a) => s + (a.confidence ?? 0), 0) / (mine.length || 1) / 100;
    const calibrated = mine.length >= need && Math.abs(conf - hit) <= 0.15;
    return {
      mastered: calibrated,
      progress: Math.min(mine.length, need) / need,
      text: mine.length < need
        ? `${mine.length} of ${need} calls made. Calibration needs a few calls before it means anything.`
        : calibrated
          ? 'Your confidence matches your hit rate within 15 points.'
          : `Confidence ${Math.round(conf * 100)}% against ${Math.round(hit * 100)}% right: bring them within 15 points.`,
    };
  }
  const passes = mine.filter((a) => a.pass).length;
  const lastPass = mine[0]?.pass ?? false;
  const mastered = passes >= 2 && lastPass;
  return {
    mastered,
    progress: mastered ? 1 : Math.min(passes, 1) / 2,
    text: mastered
      ? `Passed ${passes} times, including your latest run.`
      : passes === 0
        ? 'Pass once, then prove it on a fresh market.'
        : lastPass
          ? 'One pass. Do it again on a new market to show it was the habit, not the chart.'
          : 'Your latest run missed the objective. Pass on a fresh market to get back on track.',
  };
}
