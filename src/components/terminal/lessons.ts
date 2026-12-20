// Copyright (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary and confidential; see LICENSE.
// Coaching for the session loop: one rule per exercise, a fix for each mistake, and a short
// refresher with a check question before the re-practice run.
import type { MistakeId } from './debrief';

export type Lesson = {
  /** The habit in one line. */
  rule: string;
  /** What good looks like, as steps. */
  how: string[];
  relearn: {
    idea: string;
    points: string[];
    check: { q: string; options: string[]; answer: number; why: string };
  };
};

export const FIX: Record<MistakeId, { title: string; text: string }> = {
  oversize: {
    title: 'Size down from the stop',
    text: 'Decide the stop first, then divide the rupees you accept losing by the distance to the stop. That gives the quantity. Never start from the quantity.',
  },
  undersize: {
    title: 'Too small is also a sizing error',
    text: 'Below about 0.5% of the account, a real edge barely compounds. Size to the band, not to your fear.',
  },
  ruin: {
    title: 'Respect the losing streak',
    text: 'Even a winning system strings together losses. Size so that ten losses in a row is a bad month, not the end of the account.',
  },
  widen: {
    title: 'A stop only moves towards profit',
    text: 'Moving the stop away when price comes near turns a planned loss into an unplanned one. If the reason for the trade is gone, the stop is right.',
  },
  earlyExit: {
    title: 'Let the plan decide the exit',
    text: 'You set the stop and target when you were calm. Closing by hand mid-run swaps that plan for the mood of the moment. Write down a new reason before you override it.',
  },
  panic: {
    title: 'Above the stop, the rule has not fired',
    text: 'A drop that has not reached your stop is inside the risk you already accepted. Trimming there is fear paying for itself.',
  },
  chase: {
    title: 'The plan sets the maximum size',
    text: 'Hype raises the price you pay and the size you hold at the same time. If you want more exposure, it belongs in the next plan, not this run.',
  },
  shortRR: {
    title: 'Make the target pay for the risk',
    text: 'If the target is not at least 1.5 times the distance to the stop, you need to be right most of the time just to break even.',
  },
  overconfident: {
    title: 'Lower your confidence',
    text: 'Your stated confidence is ahead of your hit rate. Next calls, start from 55% and only go higher when you can name a reason the chart does not already show.',
  },
  underconfident: {
    title: 'Trust your read a little more',
    text: 'You are right more often than you claim. Raise confidence in small steps and keep checking the match.',
  },
};

export const LESSONS: Record<string, Lesson> = {
  '1.1': {
    rule: 'Say how sure you are, and let your record check it.',
    how: ['Look at trend and volatility before you decide.', 'Pick a confidence you would bet on repeatedly.', 'Judge yourself over many calls, not one.'],
    relearn: {
      idea: 'Calibration means your 70% calls come true about 7 times in 10.',
      points: [
        'One right call proves little; markets give plenty of lucky streaks.',
        'Overconfident traders trade more and earn less.',
        'A good call at 55% is honest. A coin flip at 90% is not.',
      ],
      check: {
        q: 'Over 20 calls you said 80% each time and were right 11 times. What does that tell you?',
        options: ['You are well calibrated', 'You are overconfident', 'You need a better indicator'],
        answer: 1,
        why: '11 of 20 is 55%, far below the 80% you claimed. The fix is lower confidence, not a new tool.',
      },
    },
  },
  '2.1': {
    rule: 'Stop first, size second.',
    how: ['Place the stop where the idea is proven wrong.', 'Decide the rupee loss you accept: 0.5–1% of the account.', 'Quantity = accepted loss ÷ distance to the stop.'],
    relearn: {
      idea: 'Position size is the output of the stop, not the input.',
      points: [
        'A wider stop means fewer shares for the same rupee risk.',
        'Risking 0.5–1% per trade keeps one loss from wrecking a month.',
        'The account size, not the conviction, sets the limit.',
      ],
      check: {
        q: 'Account ₹1,00,000. Entry ₹500, stop ₹480. How many shares keeps the loss at 1%?',
        options: ['20 shares', '50 shares', '200 shares'],
        answer: 1,
        why: '1% is ₹1,000. The stop is ₹20 away, so ₹1,000 ÷ ₹20 = 50 shares.',
      },
    },
  },
  '2.2': {
    rule: 'Size for the losing streak you will eventually get.',
    how: ['Assume streaks of 6–10 losses will happen.', 'Keep risk per trade small enough to survive them.', 'Check ruin odds before you trade a system.'],
    relearn: {
      idea: 'Ruin odds grow much faster than bet size.',
      points: [
        'At 45% win rate, a run of 8 losses in 100 trades is common.',
        'Doubling risk per trade can multiply the chance of a deep drawdown many times.',
        'The goal is to stay in the game long enough for the edge to show.',
      ],
      check: {
        q: 'Your system is profitable on paper. Why not risk 5% a trade to grow faster?',
        options: ['A normal losing streak could cut the account by a third or more', 'Brokers do not allow it', 'Profits are taxed more'],
        answer: 0,
        why: 'Eight straight losses at 5% each takes about a third of the account. Recovering needs a 50% gain.',
      },
    },
  },
  '3.1': {
    rule: 'Decide the exit before the entry, then leave it alone.',
    how: ['Set the stop where the idea fails.', 'Set a target at least 1.5× the risk.', 'During the run, only the stop or target closes the trade.'],
    relearn: {
      idea: 'Exits made in the moment lean the wrong way: winners sold early, losers held.',
      points: [
        'The disposition effect: most investors sell winners faster than losers.',
        'A stop that moves away is no longer a stop.',
        'A pre-set target stops you from grabbing small wins out of nerves.',
      ],
      check: {
        q: 'Price dips to just above your stop. What does the plan say?',
        options: ['Move the stop lower to give it room', 'Close now before it gets worse', 'Do nothing: the stop decides'],
        answer: 2,
        why: 'The dip is inside the risk you accepted. Only the stop, if reached, closes the trade.',
      },
    },
  },
  '4.1': {
    rule: 'In a fall, act on the rule, not the fear.',
    how: ['Know your stop before the drop starts.', 'At each checkpoint, ask only: has the stop been hit?', 'If not, hold. Fear is not new information.'],
    relearn: {
      idea: 'Selling in a panic above your own stop is how investors lose to their own funds.',
      points: [
        'Investors earn less than the funds they hold because of badly timed buying and selling.',
        'Sharp drops feel like new information; usually they are just volatility.',
        'A wide, honest stop lets you sit through noise.',
      ],
      check: {
        q: 'The market falls 9% in three days. Your stop is 20% below entry. What do you do?',
        options: ['Trim half to feel safer', 'Hold: the rule has not fired', 'Exit and buy back lower'],
        answer: 1,
        why: 'A 9% fall is inside the 20% you planned for. Trimming here is fear, not a rule.',
      },
    },
  },
  '5.1': {
    rule: 'The plan sets the maximum size. The crowd does not get a vote.',
    how: ['Size the trade before you read any chatter.', 'Treat "everyone is buying" as a warning about price, not a reason to add.', 'If you want more, write a new plan for the next trade.'],
    relearn: {
      idea: 'Stocks that retail crowds pile into tend to do worse in the weeks after.',
      points: [
        'Hype brings buyers in late, near the top.',
        'Adding raises both your size and your average price.',
        'Tips with rocket emojis carry no information about risk.',
      ],
      check: {
        q: 'Your trade is up 8% and a group says "load up, next stop 2x". What does the plan say?',
        options: ['Add a little, it is working', 'Hold the planned size', 'Double the position'],
        answer: 1,
        why: 'The planned size was the maximum. Adding after a run-up buys more risk at a worse price.',
      },
    },
  },
};
