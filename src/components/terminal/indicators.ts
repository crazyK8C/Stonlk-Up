// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
// Technical indicators for the Lab chart. Each takes only the bars already revealed, so an
// indicator can never peek at the hidden future. Values before the lookback fills are null.

export type Series = (number | null)[];

export function sma(values: number[], n: number): Series {
  const out: Series = [];
  let sum = 0;
  values.forEach((v, i) => {
    sum += v;
    if (i >= n) sum -= values[i - n];
    out.push(i >= n - 1 ? sum / n : null);
  });
  return out;
}

export function ema(values: number[], n: number): Series {
  const k = 2 / (n + 1);
  const out: Series = [];
  let prev: number | null = null;
  values.forEach((v, i) => {
    if (i < n - 1) return out.push(null);
    // Seed with the simple average of the first n values.
    prev = prev === null ? values.slice(0, n).reduce((a, b) => a + b, 0) / n : v * k + prev * (1 - k);
    out.push(prev);
  });
  return out;
}

export function bollinger(values: number[], n = 20, width = 2) {
  const mid = sma(values, n);
  const up: Series = [];
  const lo: Series = [];
  values.forEach((_, i) => {
    const m = mid[i];
    if (m === null) {
      up.push(null);
      lo.push(null);
      return;
    }
    const win = values.slice(i - n + 1, i + 1);
    const sd = Math.sqrt(win.reduce((s, v) => s + (v - m) ** 2, 0) / n);
    up.push(m + width * sd);
    lo.push(m - width * sd);
  });
  return { mid, up, lo };
}

/** Wilder's RSI. */
export function rsi(values: number[], n = 14): Series {
  const out: Series = [null];
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    const g = Math.max(d, 0);
    const l = Math.max(-d, 0);
    if (i <= n) {
      gain += g / n;
      loss += l / n;
      out.push(i === n ? (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)) : null);
    } else {
      gain = (gain * (n - 1) + g) / n;
      loss = (loss * (n - 1) + l) / n;
      out.push(loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
    }
  }
  return out.slice(0, values.length);
}

export function macd(values: number[], fast = 12, slow = 26, signal = 9) {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const line: Series = values.map((_, i) => (f[i] !== null && s[i] !== null ? f[i]! - s[i]! : null));
  const start = line.findIndex((v) => v !== null);
  const sig: Series = values.map(() => null);
  if (start >= 0) {
    const tail = ema(line.slice(start) as number[], signal);
    tail.forEach((v, i) => (sig[start + i] = v));
  }
  const hist: Series = line.map((v, i) => (v !== null && sig[i] !== null ? v - sig[i]! : null));
  return { line, signal: sig, hist };
}

export type IndicatorId = 'vol' | 'sma20' | 'sma50' | 'ema20' | 'bb' | 'rsi' | 'macd';

export const INDICATORS: { id: IndicatorId; label: string; short: string; pane: boolean; what: string }[] = [
  { id: 'vol', label: 'Volume', short: 'VOL', pane: false, what: 'Shares traded each day. Big moves on high volume carry more conviction.' },
  { id: 'sma20', label: 'Moving average 20', short: 'SMA 20', pane: false, what: 'Average close of the last 20 days. Price above it means the short trend is up.' },
  { id: 'sma50', label: 'Moving average 50', short: 'SMA 50', pane: false, what: 'Average close of the last 50 days: the medium trend.' },
  { id: 'ema20', label: 'Exponential average 20', short: 'EMA 20', pane: false, what: 'Like the 20-day average but weights recent days more, so it turns sooner.' },
  { id: 'bb', label: 'Bollinger bands 20, 2', short: 'BB', pane: false, what: 'Two standard deviations around the 20-day average. Wide bands mean high volatility.' },
  { id: 'rsi', label: 'RSI 14', short: 'RSI', pane: true, what: 'Momentum from 0 to 100. Above 70 is stretched up, below 30 stretched down; neither is a signal on its own.' },
  { id: 'macd', label: 'MACD 12, 26, 9', short: 'MACD', pane: true, what: 'Gap between a fast and slow average, with a signal line. Crossings show momentum turning.' },
];
