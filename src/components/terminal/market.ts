// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
// Model markets for the Lab terminal. Every scenario is generated from a seed, so a run can be
// replayed exactly, and no real prices are used (see note 05 on data licensing).

/** One daily bar. Volume is in shares. */
export type Candle = { o: number; h: number; l: number; c: number; v: number };
export type ScenarioId = 'drift' | 'trend' | 'stoptest' | 'crash' | 'hype';

/** A stretch of the market: how many bars, average daily move and daily volatility. */
type Segment = { bars: number; mu: number; sigma: number };

export const HISTORY = 60;

export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomSeed = () => 1 + Math.floor(Math.random() * 2147483646);

// Shapes are fixed per scenario; only the luck inside them changes with the seed. The bars
// after HISTORY are hidden until the user commits to a plan.
function segments(id: ScenarioId, rand: () => number): Segment[] {
  const history: Segment[] = [
    { bars: 30, mu: (rand() - 0.45) * 0.004, sigma: 0.014 },
    { bars: 30, mu: (rand() - 0.45) * 0.004, sigma: 0.016 },
  ];
  switch (id) {
    case 'drift':
      return [...history, { bars: 30, mu: (rand() - 0.5) * 0.006, sigma: 0.017 }];
    case 'trend':
      return [...history, { bars: 30, mu: (rand() - 0.4) * 0.005, sigma: 0.015 }];
    case 'stoptest':
      // An early dip that tests the stop, then an even-odds recovery.
      return [
        ...history,
        { bars: 5, mu: -0.008, sigma: 0.012 },
        { bars: 25, mu: (rand() - 0.35) * 0.006, sigma: 0.015 },
      ];
    case 'crash':
      // A fall of about 13% that usually stays above a wide stop, then an uneven recovery.
      // The checkpoints land during the fall, where panic selling happens.
      return [
        { bars: 60, mu: 0.0015, sigma: 0.011 },
        { bars: 3, mu: -0.004, sigma: 0.02 },
        { bars: 7, mu: -0.02, sigma: 0.026 },
        { bars: 20, mu: 0.011, sigma: 0.022 },
      ];
    case 'hype':
      // A run-up of about 9% that draws the crowd in, then a longer unwind, so buying
      // late at the top usually costs more than holding the planned size.
      return [
        { bars: 60, mu: 0.0012, sigma: 0.013 },
        { bars: 8, mu: 0.011, sigma: 0.018 },
        { bars: 22, mu: -0.015, sigma: 0.024 },
      ];
  }
}

export function makeMarket(id: ScenarioId, seed: number): Candle[] {
  const rand = seeded(seed);
  const normal = () => {
    const u = Math.max(rand(), 1e-9);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
  };
  let close = Math.round(600 + rand() * 1800);
  const out: Candle[] = [];
  for (const s of segments(id, rand)) {
    for (let i = 0; i < s.bars; i++) {
      const o = close * Math.exp(normal() * s.sigma * 0.25);
      const c = o * Math.exp(s.mu + normal() * s.sigma);
      const h = Math.max(o, c) * (1 + Math.abs(normal()) * s.sigma * 0.5);
      const l = Math.min(o, c) * (1 - Math.abs(normal()) * s.sigma * 0.5);
      out.push({ o, h, l, c, v: 0 });
      close = c;
    }
  }
  // Volume uses its own stream so prices stay identical for a given seed; big moves trade more.
  const vol = seeded(seed ^ 0x5bd1e995);
  const base = 2e5 + vol() * 8e5;
  for (const k of out) k.v = Math.round(base * (0.6 + vol() * 0.8) * (1 + Math.abs(k.c / k.o - 1) * 40));
  return out;
}

/**
 * Chance that a strategy with this risk per trade falls `limit` from a peak within `trades`
 * trades. Trades are treated as independent, which understates real losing streaks.
 */
export function ruinOdds(riskPct: number, payoff: number, winRate = 0.45, trades = 100, limit = 0.3) {
  if (riskPct <= 0) return 0;
  const rand = seeded(424242);
  const paths = 600;
  let ruined = 0;
  for (let p = 0; p < paths; p++) {
    let b = 1;
    let peak = 1;
    for (let t = 0; t < trades; t++) {
      b *= rand() < winRate ? 1 + (riskPct / 100) * payoff : 1 - riskPct / 100;
      if (b > peak) peak = b;
      if (1 - b / peak >= limit) {
        ruined++;
        break;
      }
    }
  }
  return ruined / paths;
}
