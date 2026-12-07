// Lab attempts live in this browser. Shared by the terminal and the Lab dashboard.

export const CURRENT_KEY = 'stonkup.terminal.current';
export const LOG_KEY = 'stonkup.terminal.log';
export const TOUR_KEY = 'stonkup.terminal.toured';

export type Attempt = {
  ex: string;
  at: number;
  pass: boolean;
  pnl: number;
  r: number;
  label: string;
  confidence?: number;
  correct?: boolean;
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
