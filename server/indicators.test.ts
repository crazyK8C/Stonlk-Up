// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bollinger, ema, macd, rsi, sma } from '../src/components/terminal/indicators.js';

const up = Array.from({ length: 40 }, (_, i) => 100 + i);

test('moving averages fill after their lookback and track a straight line', () => {
  const s = sma(up, 5);
  assert.equal(s[3], null);
  assert.equal(s[4], 102);
  const e = ema(up, 5);
  assert.equal(e[4], 102);
  assert.ok(e[39]! > s[39]! - 0.01 && e[39]! <= 139);
});

test('RSI is 100 when price only rises and near 0 when it only falls', () => {
  assert.equal(rsi(up)[20], 100);
  const down = [...up].reverse();
  assert.ok(rsi(down)[20]! < 1);
  assert.equal(rsi(up).length, up.length);
});

test('Bollinger bands collapse on a flat series', () => {
  const b = bollinger(Array(25).fill(50));
  assert.equal(b.up[24], 50);
  assert.equal(b.lo[24], 50);
});

test('MACD is positive in a steady uptrend and only uses past values', () => {
  const m = macd(up);
  assert.ok(m.line[39]! > 0);
  // Adding future bars must not change earlier values.
  const longer = macd([...up, 10, 10, 10]);
  assert.equal(longer.line[39], m.line[39]);
});
