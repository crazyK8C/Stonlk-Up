// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { debrief, mastery, planOnly, sizeBand } from '../src/components/terminal/debrief.js';
import { EXERCISES, type Outcome } from '../src/components/terminal/exercises.js';
import { HISTORY, type Candle } from '../src/components/terminal/market.js';
import type { Attempt } from '../src/components/terminal/store.js';

const ex = (id: string) => EXERCISES.find((e) => e.id === id)!;
// Flat history at 100, then a dip to 95 and a climb to 120.
const bar = (c: number): Candle => ({ o: c, h: c + 0.5, l: c - 0.5, c, v: 1000 });
const candles: Candle[] = [
  ...Array.from({ length: HISTORY }, () => bar(100)),
  ...[97, 95, 96, 100, 105, 110, 115, 120, 121, 122].map(bar),
];
const plan = { direction: 'up' as const, qty: 50, stop: 90, target: 115, confidence: 60 };

test('the plan alone exits at the target when the stop is never touched', () => {
  const r = planOnly(candles, plan, 100);
  assert.equal(r.by, 'target');
  assert.equal(r.pnl, (115 - 100) * 50);
});

test('size band comes from the stop distance', () => {
  assert.deepEqual(sizeBand(plan, 100), { min: 50, max: 100 });
});

test('a panic exit above the stop is flagged and costed against the plan', () => {
  const exitBar = HISTORY + 1; // day +2, price 95
  const o: Outcome = {
    entry: 100,
    plan,
    fills: [{ bar: exitBar, action: 'exit', price: 95, qty: 50 }],
    pnl: (95 - 100) * 50,
    maxQty: 50,
    widened: false,
    lastClose: 122,
  };
  const d = debrief(ex('4.1'), o, candles, []);
  assert.deepEqual(d.mistakes, ['panic']);
  const m = d.moments.find((x) => x.kind === 'mistake')!;
  assert.equal(m.day, 2);
  assert.equal(m.effect, (95 - 115) * 50);
  assert.equal(d.plan!.diff, o.pnl - 750);
});

test('a clean run has no mistakes', () => {
  const o: Outcome = {
    entry: 100,
    plan,
    fills: [{ bar: HISTORY + 6, action: 'target', price: 115, qty: 50 }],
    pnl: 750,
    maxQty: 50,
    widened: false,
    lastClose: 122,
  };
  assert.deepEqual(debrief(ex('3.1'), o, candles, []).mistakes, []);
});

test('mastery needs two passes with the latest one passing', () => {
  const a = (pass: boolean, at: number): Attempt => ({ ex: '2.1', at, pass, pnl: 0, r: 0, label: '' });
  assert.equal(mastery(ex('2.1'), [a(true, 1)]).mastered, false);
  assert.equal(mastery(ex('2.1'), [a(true, 1), a(true, 2)]).mastered, true);
  assert.equal(mastery(ex('2.1'), [a(true, 1), a(true, 2), a(false, 3)]).mastered, false);
});
