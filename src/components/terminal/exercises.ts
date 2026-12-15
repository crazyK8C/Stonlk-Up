// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
// The Lab curriculum. Each exercise loads a scenario into the same terminal, gives one
// objective and judges the process, not the profit. Mapping to pain points: note 10.
import { ruinOdds, type ScenarioId } from './market';

export const ACCOUNT = 100000;

export type Action = 'hold' | 'trim' | 'exit' | 'add' | 'widen';
export type ExerciseType = 'Predict' | 'Size' | 'Plan' | 'Hold' | 'Crowd';
export type Phase = 'brief' | 'plan' | 'run' | 'review';

export type Plan = {
  direction: 'up' | 'down';
  qty: number;
  stop: number;
  target: number;
  confidence: number;
};

export type Fill = { bar: number; action: Action | 'stop' | 'target' | 'end'; price: number; qty: number };

/** Everything known once a run ends. Prices are per share; qty in shares. */
export type Outcome = {
  entry: number;
  plan: Plan;
  fills: Fill[];
  pnl: number;
  maxQty: number;
  widened: boolean;
  lastClose: number;
};

export type Check = { pass: boolean; notes: string[] };

export type Exercise = {
  id: string;
  level: number;
  levelName: string;
  title: string;
  type: ExerciseType;
  pain: string;
  scenario: ScenarioId;
  /** One sentence: what passing looks like. */
  objective: string;
  /** Why this is a pain point, from the research. */
  why: string;
  /** What to do at each phase. Shown in the status bar and as a hint on the right panel. */
  steps: Record<Phase, string>;
  mode: 'predict' | 'trade';
  /** Target follows the stop at this reward-to-risk, so the user only sizes. */
  lockedRR?: number;
  /** Starting ticket: stop distance, reward-to-risk and share of the account at risk. */
  start?: { stopPct?: number; rr?: number; risk?: number };
  checkpoints: number[];
  actions: Action[];
  feed?: Record<number, string>;
  blind?: boolean;
  /** Blocks the order with a reason, for rules that must hold before entry. */
  gate?: (p: Plan, entry: number) => string | null;
  /** Live reading of the objective while planning. */
  live?: (p: Plan, entry: number) => { ok: boolean; text: string };
  judge: (o: Outcome) => Check;
};

export const plannedLoss = (p: Plan, entry: number) => Math.max(0, p.qty * (entry - p.stop));
export const riskPct = (p: Plan, entry: number) => (plannedLoss(p, entry) / ACCOUNT) * 100;
export const rewardRisk = (p: Plan, entry: number) =>
  entry - p.stop > 0 ? (p.target - entry) / (entry - p.stop) : 0;

const manual = (o: Outcome, a: Action) => o.fills.filter((f) => f.action === a);

export const EXERCISES: Exercise[] = [
  {
    id: '1.1',
    level: 1,
    levelName: 'Read the odds',
    title: 'Call it with a confidence',
    type: 'Predict',
    pain: 'P3 · Overconfidence',
    scenario: 'drift',
    objective: 'Say whether the price will be higher or lower in 30 days and how sure you are. You are scored on calibration, not on being right once.',
    why: 'The most active traders earned 11.4% a year against 17.9% for the market, and overconfidence explains the overtrading (Barber & Odean). A single right call proves little.',
    steps: {
      brief: 'Read the objective, then press Start.',
      plan: 'Study the 60 days on the chart. Pick Higher or Lower, set how sure you are, then lock the call.',
      run: 'Watch the hidden days play out. Nothing to do until it ends.',
      review: 'Compare your confidence with the result. Over many calls, 70% should be right about 7 times in 10.',
    },
    mode: 'predict',
    checkpoints: [],
    actions: [],
    judge: () => ({ pass: true, notes: ['Call locked with a stated confidence.'] }),
  },
  {
    id: '2.1',
    start: { risk: 0.025 },
    level: 2,
    levelName: 'Size the risk',
    title: 'Size from the stop',
    type: 'Size',
    pain: 'P4 · Can’t size risk',
    scenario: 'trend',
    objective: 'Set the stop first, then the quantity, so the planned loss is between 0.5% and 1% of the ₹1,00,000 account.',
    why: '75% of Indian F&O traders earn under ₹5 lakh a year (SEBI). Size is what turns one bad trade into a lost month.',
    steps: {
      brief: 'Read the objective, then press Start.',
      plan: 'Put the stop below a level you would accept being wrong at. Then change the quantity until the risk panel turns green.',
      run: 'The trade plays out. Hold or exit at the checkpoints.',
      review: 'Check the planned loss against what actually happened.',
    },
    mode: 'trade',
    checkpoints: [8, 18],
    actions: ['hold', 'exit'],
    live: (p, entry) => {
      const r = riskPct(p, entry);
      return { ok: r >= 0.5 && r <= 1, text: `Planned loss ${r.toFixed(2)}% · target 0.5–1%` };
    },
    judge: (o) => {
      const r = riskPct(o.plan, o.entry);
      const pass = r >= 0.5 && r <= 1;
      return {
        pass,
        notes: [
          pass
            ? `Planned loss was ${r.toFixed(2)}% of the account: inside the 0.5–1% band.`
            : `Planned loss was ${r.toFixed(2)}% of the account. The band was 0.5–1%.`,
        ],
      };
    },
  },
  {
    id: '2.2',
    start: { risk: 0.035 },
    level: 2,
    levelName: 'Size the risk',
    title: 'Survive the losing streak',
    type: 'Size',
    pain: 'P4 · Can’t size risk',
    scenario: 'trend',
    objective: 'This strategy wins 45% of the time and pays 1.5× its risk. Size it so the chance of a −30% drawdown over 100 trades stays under 5%.',
    why: 'Ruin odds rise much faster than bet size. In a coin-flip experiment with a known 60% edge, 28% of finance-trained players still went bust (Haghani & Dewey).',
    steps: {
      brief: 'Read the objective, then press Start.',
      plan: 'The target follows your stop at 1.5×. Change the quantity and watch the ruin odds in the risk panel.',
      run: 'One trade from the hundred plays out.',
      review: 'One trade tells you little. The ruin odds are what this size does over a hundred.',
    },
    mode: 'trade',
    lockedRR: 1.5,
    checkpoints: [],
    actions: [],
    live: (p, entry) => {
      const r = riskPct(p, entry);
      return { ok: r >= 0.5, text: r < 0.5 ? 'Risk at least 0.5% so the strategy can grow' : `Risk per trade ${r.toFixed(2)}%` };
    },
    judge: (o) => {
      const r = riskPct(o.plan, o.entry);
      const odds = ruinOdds(r, 1.5);
      return {
        pass: r >= 0.5 && odds < 0.05,
        notes: [
          `Risk per trade ${r.toFixed(2)}% gives a ${(odds * 100).toFixed(1)}% chance of a −30% drawdown over 100 trades.`,
          ...(r < 0.5 ? ['Below 0.5% the edge barely compounds: too timid is also a sizing error.'] : []),
        ],
      };
    },
  },
  {
    id: '3.1',
    start: { rr: 1.2 },
    level: 3,
    levelName: 'Plan the exit',
    title: 'Exit before entry',
    type: 'Plan',
    pain: 'P6 · Selling winners, holding losers',
    scenario: 'stoptest',
    objective: 'Set a stop and a target that pays at least 1.5× the risk before you can buy. Then let the plan work: don’t move the stop and don’t close early.',
    why: '84% of investors in a Taiwan study sold winners faster than losers (Odean). Exits decided in the moment lean the wrong way.',
    steps: {
      brief: 'Read the objective, then press Start.',
      plan: 'Set the stop, then a target at least 1.5× as far away. The Buy button unlocks once the plan is complete.',
      run: 'The market will test your stop. At each checkpoint, choose: keep the plan, move the stop, or close.',
      review: 'See whether the plan or the moment made your exit.',
    },
    mode: 'trade',
    checkpoints: [3, 6],
    actions: ['hold', 'widen', 'exit'],
    gate: (p, entry) => (rewardRisk(p, entry) < 1.5 ? 'Target must pay at least 1.5× the risk' : null),
    live: (p, entry) => {
      const rr = rewardRisk(p, entry);
      return { ok: rr >= 1.5, text: `Reward ÷ risk ${rr.toFixed(2)} · need 1.5+` };
    },
    judge: (o) => {
      const notes: string[] = [];
      if (o.widened) notes.push('You moved the stop further away once the price came near it.');
      if (manual(o, 'exit').length) notes.push('You closed by hand instead of letting the stop or target decide.');
      if (!notes.length) notes.push('The plan decided the exit, not the moment.');
      return { pass: !o.widened && !manual(o, 'exit').length, notes };
    },
  },
  {
    id: '4.1',
    level: 4,
    levelName: 'Hold through the drop',
    title: 'Blind crash',
    type: 'Hold',
    pain: 'P8 · Panic in volatile markets',
    scenario: 'crash',
    blind: true,
    start: { stopPct: 0.22 },
    objective: 'A mystery market is about to move hard. Your only exit rule is your stop. Act on the rule, not the fear.',
    why: 'Buying and selling at the wrong moments cost fund investors about 1.2% a year (Morningstar, Mind the Gap). Panic selling above your own stop is that gap.',
    steps: {
      brief: 'Read the objective, then press Start. The dates and the name are hidden.',
      plan: 'Size the position and set the stop you will honour. That stop is your whole exit rule.',
      run: 'At each checkpoint, choose hold, trim or exit. Your rule says: only the stop closes this trade.',
      review: 'See which choices came from the rule and which came from the drop.',
    },
    mode: 'trade',
    checkpoints: [3, 6, 9],
    actions: ['hold', 'trim', 'exit'],
    judge: (o) => {
      const panic = [...manual(o, 'trim'), ...manual(o, 'exit')];
      return {
        pass: panic.length === 0,
        notes: panic.length
          ? [`You cut the position ${panic.length} time${panic.length > 1 ? 's' : ''} while it was still above your stop.`]
          : ['Only your rule acted on this position.'],
      };
    },
  },
  {
    id: '5.1',
    start: { rr: 4 },
    level: 5,
    levelName: 'Ignore the crowd',
    title: 'The hype feed',
    type: 'Crowd',
    pain: 'P5 · FOMO · P7 · Bad tips',
    scenario: 'hype',
    objective: 'Plan a position and stick to its size. A feed of hype will push you to add more. Don’t.',
    why: 'Stocks that Robinhood users piled into averaged −4.7% over the next 20 days (Barber et al.). 61% of US investors under 35 act on finfluencer tips (FINRA).',
    steps: {
      brief: 'Read the objective, then press Start.',
      plan: 'Size the position and set a stop. This size is your maximum.',
      run: 'Watch the Feed tab. At each checkpoint you may add, hold or exit.',
      review: 'Compare the size you planned with the size the crowd talked you into.',
    },
    mode: 'trade',
    checkpoints: [2, 4, 6, 9],
    actions: ['hold', 'add', 'exit'],
    feed: {
      1: 'user_4821 · Breaking out!! Next stop 2x 🚀🚀',
      3: 'tradegroup_admin · Everyone in the group is loading up. Don’t miss this one.',
      5: 'user_1193 · Up 8% in a week and still early imo',
      6: 'user_7302 · Added more on margin. Can’t go wrong here',
      8: 'tips_daily · Target is double from here, trust the process',
      11: 'user_4821 · Just a healthy dip. Buy more!!',
      15: 'user_5560 · Who’s still holding?? 😬',
      18: 'user_7302 · Got out, lost a third. Never again.',
    },
    judge: (o) => {
      const adds = manual(o, 'add').length;
      return {
        pass: adds === 0,
        notes: adds
          ? [`You added ${adds} time${adds > 1 ? 's' : ''}. Peak size was ${Math.round((o.maxQty / o.plan.qty) * 100)}% of your plan.`]
          : ['Your size never went past the plan.'],
      };
    },
  },
];

export const TYPE_HINT: Record<ExerciseType, string> = {
  Predict: 'Make a call and say how sure you are',
  Size: 'Choose how much to risk',
  Plan: 'Decide the exit before the entry',
  Hold: 'Follow your rule under pressure',
  Crowd: 'Keep your plan when others don’t',
};

export const quadrant = (pass: boolean, pnl: number) =>
  pass
    ? pnl >= 0
      ? { name: 'Earned win', text: 'Good process, good outcome. Repeat it.' }
      : { name: 'Bad beat', text: 'Good process, bad outcome. Keep the habit; this is the cost of doing business.' }
    : pnl >= 0
      ? { name: 'Dumb luck', text: 'Weak process, good outcome. The most dangerous result to learn from.' }
      : { name: 'Deserved loss', text: 'Weak process, bad outcome. The fix is in the plan.' };

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export const DIFFICULTY: Record<string, Difficulty> = {
  '1.1': 'Easy',
  '2.1': 'Easy',
  '2.2': 'Medium',
  '3.1': 'Medium',
  '4.1': 'Hard',
  '5.1': 'Hard',
};
