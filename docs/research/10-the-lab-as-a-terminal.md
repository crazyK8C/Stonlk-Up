# The Lab as one terminal

Compiled 7 December 2026, after user testing of the workbench Lab (note 09).

## Why the workbench didn't work

Feedback on the deployed workbench: it felt choppy, it was not clear what to do first, and it read as a set of mini-games rather than a professional tool. The root cause was structural. Six separate instruments, each with its own layout and inputs, meant six things to learn and no single place where a trade happens. Note 09's Photoshop analogy was right about one shared canvas, but the build still swapped the canvas for a different tool each time.

## How traders actually use a terminal

| Source | What it shows |
| --- | --- |
| Bloomberg Terminal guides ([Yale](https://guides.library.yale.edu/Bloomberg_Basics), [NYU](https://guides.nyu.edu/bloombergguide/getting-started)) | A command line at the top drives everything and doubles as search. The screen is split into typically four panels, each an independent workspace. You load one security, then run functions on it. |
| Zerodha Kite terminal mode ([Zerodha](https://support.zerodha.com/category/trading-and-markets/trading-faqs/terminal-mode/articles/what-is-kite-terminal-mode)) | Presets (Trade, Invest, Scalper) with widgets: chart, order window, positions and orders, all acting on the same instrument without leaving the view. |
| thinkorswim, IBKR TWS, TradeStation, Fidelity ATP ([thinkorswim](https://toslc.thinkorswim.com/center/howToTos/thinkManual/Getting-Started/Workspaces), [IBKR](https://investors.interactivebrokers.com/en/trading/tws-workspace-layout-library.php), [TradeStation](https://help.tradestation.com/10_00/eng/tswebtrading/topics/layout_manager.htm)) | The same pattern everywhere: a left sidebar or watchlist, a main chart, an order ticket, and positions/orders below, all linked. |
| Daily routines ([Topstep](https://www.topstep.com/blog/daily-trading-routine-checklist), [NinjaTrader](https://ninjatrader.com/futures/blogs/how-to-create-a-daily-trading-plan-and-routine/), [TradeZero](https://tradezero.com/blog/standard-operating-procedures-for-active-traders-designing-a-repeatable-process)) | Three phases: pre-market (news, watchlist, levels), the plan (entry, size, stop, target, daily risk), execution and management (stick to the plan, adjust stops, take partials), then post-market review into a journal. Go/no-go on a few names, not reading everything. |

**Implication:** the Lab should be one terminal with fixed, linked panels: exercise list on the left, chart in the centre, order ticket and risk on the right, blotter/journal/debrief below. Each exercise loads a scenario into the same panels and gives one objective. The panels follow the trader's day: brief → plan → execute → review.

## How to teach a first-time user

From onboarding practice (vendor research, so treat as practitioner guidance: [Appcues](https://www.appcues.com/blog/user-onboarding), [Pendo](https://www.pendo.io/pendo-blog/onboarding-progressive-disclosure/)):
- Show only what is needed for the first meaningful result. Onboarding is complete when the user finishes a first exercise, not when they finish a tour.
- Keep any tour short and point at real panels; then switch to contextual hints that appear when the user reaches the step that needs them.
- Never re-show a dismissed tip in the same session; always offer "replay the tour".

So the Lab gets a five-stop tour on first visit (exercises → objective → chart → ticket → debrief), then a single hint anchored to whichever panel the current step needs.

## Exercises: from pain point to drill

Every exercise is a model-market scenario with one objective and a pass rule. Each one targets a pain point from [note 01](01-pain-points.md).

| Level | Exercise | Pain point | Why it is a pain point | What the drill makes you do | Pass rule |
| --- | --- | --- | --- | --- | --- |
| 1 · Read the odds | 1.1 Call it with a confidence | P3 overconfidence, P2 noisy feedback | The most active traders earned 11.4% vs 17.9% for the market, and overconfidence explains the overtrading (Barber & Odean). Single outcomes don't reveal skill (Brazil study: no learning). | Look at the chart, pick a direction and how sure you are, then see the outcome scored as calibration, not profit | A call is placed with a confidence; calibration tracked across attempts |
| 2 · Size the risk | 2.1 Size from the stop | P4 can't size risk | 75% of Indian F&O traders earn under ₹5 lakh a year; one oversized loss is a large share of savings (SEBI) | Set your stop first, then choose a quantity so the planned loss is 0.5–1% of the account | Planned loss between 0.5% and 1% |
| 2 · Size the risk | 2.2 Survive the losing streak | P4 | Ruin odds rise much faster than bet size; 28% of finance-trained players went bust with a known 60% edge (Haghani & Dewey) | Choose risk per trade for a 45% / 1.5R strategy so the chance of a −30% drawdown in 100 trades stays under 5% | Ruin odds < 5% with risk ≥ 0.5% |
| 3 · Plan the exit | 3.1 Exit before entry | P6 selling winners, holding losers | 84% of Taiwanese investors show the disposition effect (Odean); exits decided in the moment are biased | The order button stays locked until stop and target are set with reward ≥ 1.5× risk; the market then tests your stop | Plan set with R:R ≥ 1.5 and the stop never widened |
| 4 · Hold through the drop | 4.1 Blind crash | P8 panic in volatile markets | Poor timing cost investors ~1.2% a year (Morningstar Mind the Gap) | A mystery market falls hard; at each checkpoint choose hold, trim or exit, and act only on your written rule | No exit above your stop unless the plan said so |
| 5 · Ignore the crowd | 5.1 The hype feed | P5 FOMO and herding, P7 bad information | Stocks Robinhood users herded into averaged −4.7% over 20 days; 61% of under-35s act on finfluencers (FINRA) | A run-up comes with a feed of hype posts; an "Add" button is always available | Final size never exceeds the planned size |

Review is built in rather than a separate level: every exercise ends in a debrief that splits process from outcome (earned win, bad beat, dumb luck, deserved loss), and the blotter keeps every attempt.

## What changes from the workbench

- One page, one set of panels. The six separate instruments are retired from the Lab. Risk of ruin becomes a live reading in the risk panel; the position sizer becomes the order ticket.
- The visual language is a trading terminal: hairline panels, monospace figures, amber labels, green and red only for profit and loss. No hero copy and no cards.
- Exercises are listed on the left as levels, each tagged with its type (Predict, Size, Plan, Hold, Crowd) and the pain point it trains.
- Event replays with historical shapes (note 03) are the next scenarios to load into the same terminal, rather than a separate screen.
