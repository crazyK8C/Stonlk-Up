// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
import type { Fill, Phase, Plan } from './exercises';

// Lab attempts live in this browser. Shared by the terminal and the Lab dashboard.

export const CURRENT_KEY = 'stonkup.terminal.current';
export const LOG_KEY = 'stonkup.terminal.log';
export const TOUR_KEY = 'stonkup.terminal.toured';
export const SESSION_KEY = 'stonkup.terminal.session';

export type Attempt = {
  ex: string;
  at: number;
  pass: boolean;
  pnl: number;
  r: number;
  label: string;
  confidence?: number;
  correct?: boolean;
  /** The market the attempt ran on, so a re-practice can be told apart. */
  seed?: number;
};

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the Lab still works, it just forgets */
  }
}

export const inr = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');

export function clear(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* nothing to clear */
  }
}

export type Sim = {
  revealed: number;
  qty: number;
  stop: number;
  open: boolean;
  fills: Fill[];
  widened: boolean;
  maxQty: number;
  paused: number | null;
  done: boolean;
};

/** An exercise run that has started but not reached its review. */
export type Session = {
  ex: string;
  seed: number;
  phase: Phase;
  plan: Plan;
  sim: Sim;
  /** Bars in the run after the decision point. */
  days: number;
  started: number;
  updated: number;
};
