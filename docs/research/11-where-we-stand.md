# Where we stand: competitor analysis, December 2026

Compiled 8 December 2026, after the terminal Lab shipped (note 10). This updates [note 02](02-competitors.md), the October teardown, with what has changed in the market and an honest scorecard of Stonk Up as it is live today.

Most sources are vendor pages, app-store listings or affiliate roundups. Funding, user and price figures conflict between sources and are marked as unconfirmed where they do.

## What changed since October

| Change | What it means for us |
| --- | --- |
| **SEBI's 30-day rule is final.** The 8 May 2026 circular sets one 30-day lag for sharing and using price data for education, in force from 1 July 2026, replacing the 1-day (2024) and 3-month (2025) rules. Educators also may not use the last 30 days of data to give advice or price indications. The only exception is NISM's own simulation lab, which may use a 1-day lag. ([Outlook Business](https://www.outlookbusiness.com/economy-and-policy/sebi-revises-norms-to-allow-30-day-lag-for-market-data-use-for-educational-purposes), [Kotak Neo](https://www.kotakneo.com/news/market-news/sebi-30-day-lag-market-data-educational-content-2026/), [Finshots](https://finshots.in/archive/why-sebi-wants-trading-academies-to-step-back-from-live-data/)) | Live-price practice is now the hardest thing for an Indian ed-tech to offer. Our synthetic market is unaffected; historical replays stay possible with licensed data older than 30 days. Note 02's open question on the circular's "no monetary incentive" clause is still unconfirmed: the summaries don't mention it. |
| **StockGro moved from game to advisory.** Its site now calls it India's largest advisory and research platform: 150+ SEBI-registered analysts posting trade calls, plus AI research ("Stoxo") and AI breaking-news alerts. Virtual trading remains. 2026 funding reports conflict (a Series B1 of about $13M in January; other reports name different leads and amounts). ([StockGro](https://www.stockgro.club/about-us/), [App Store](https://apps.apple.com/in/app/stockgro/id1533672206), [CB Insights](https://www.cbinsights.com/company/stockgro)) | The biggest Indian practice app is now selling tips. That widens the gap for a product that trains the user's own judgement instead of handing them calls. |
| **Free broker tools got freer.** Sensibull is reported free for Zerodha, Angel One and Upstox users; Streak (with virtual deployments) is reported free for Zerodha users. No major broker launched a true paper-trading account in 2026; Upstox and Dhan "sandboxes" are API test environments. ([AlgoTest](https://algotest.in/blog/paper-trading-websites-india.md), [Pocketful](https://www.pocketful.in/blog/best-paper-trading-apps-in-india)) | Tools for practising *execution* are free and good. We should never compete on execution realism. |
| **Varsity Live is Zerodha's practice answer.** Free live classes (built with LearnApp) where learners solve case studies with instant feedback, draw levels and place mock orders. Reported at 150,000+ registrations; mutual-fund sessions added in September 2026. ([Zerodha](https://zerodha.com/z-connect/varsity/introducing-varsity-live), [Zerodha updates](https://zerodha.com/z-connect/business-updates/zerodha-monthly-update-september-2026)) | The trust leader now has a learn-by-doing format. It is scheduled, class-based and instructor-led; ours is self-paced and always on. Still a likely partner more than a rival. |
| **AI trading coaches arrived.** Trade Journal AI, TradingPal, TradeMind AI, Trading Fenix and TradeZella's AI all review a journal of past trades, typically $20–30 a month. ([TradeZella](https://www.tradezella.com/blog/ai-trading-coach), [TradingPal](https://apps.apple.com/app/tradingpal/id6754358076), [Trade Journal AI](https://apps.apple.com/app/id6792303471)) | They need real trades to coach on: the user has to lose money first. We coach before the first real trade. An AI debrief on Lab attempts is a natural later feature. |
| **"Decision quality" is becoming a pitch.** Finelo's 28-day challenge (virtual money, daily lessons) says decision quality matters more than any one outcome, and has tens of thousands of Trustpilot reviews. Some prop-style challenges (PointParabolic) score rule-keeping, not profit. ([Finelo](https://finelo.com/challenges/trading-challenge), [Trustpilot](https://uk.trustpilot.com/review/finelo.com)) | Our core message is no longer unique in words. It is still unusual in mechanics: none of these publish a scoring rubric that separates process from outcome. |
| **NISM runs a real simulation lab.** The SMART lab has 96 workstations across two campuses, 5-minute-delayed prices and exchange-grade matching, and is used for study tours and SEBI officer training. ([NISM Finance Lab](https://www.nism.ac.in/life_campus/finance-lab), [NISM news](https://www.nism.ac.in/news/simulated-trading-session/)) | The regulator's own institute believes in simulation training, which helps our case. It is campus-only, so it doesn't reach retail users. |

## The field today

| Category | Main products | What they do well | What they leave open |
| --- | --- | --- | --- |
| Broker paper trading | Sensibull, Streak, Kite drafts; Webull, moomoo, TradingView Paper | Real instruments, order types, free | No curriculum, no feedback on the decision |
| Simulator apps (India) | StockGro, Neostox, Frontpage | Social features, contests, F&O depth (Neostox) | Rank by returns; StockGro now sells calls; Neostox is paid after a 3-day trial ([AlgoTest](https://algotest.in/blog/neostox-review-and-alternatives.md)) |
| Replay and backtesting | TradingView Bar Replay, FX Replay, TradeZella, Forex Tester | Real history, prop-firm practice, auto-journaling (TradeZella) | Built for traders who already have a strategy; about $18–60 a month; scores P&L |
| Journals and AI coaches | Edgewonk, Tradervue, TradeZella, TradingPal, Trade Journal AI | Find patterns in your own behaviour | Work only on real trades you have already made |
| Courses and live classes | Zerodha Varsity and Varsity Live, NSE Paathshala, Finelo | Trust, depth, structure | Varsity: passive reading or scheduled classes. Finelo: lessons plus a generic simulator |
| Blind chart games | ChartGame, Ticker League, Bulliq | Hide hindsight, fast | Only "up or down", no plan, size or debrief |

## Feature comparison with the closest rivals

✓ = has it, ◐ = partial, ✗ = no. Based on public descriptions; not tested hands-on.

| | **Stonk Up** | StockGro | Varsity + Live | Sensibull / Streak | TradingView / FX Replay | TradeZella | Finelo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Free to use | ✓ | ◐ | ✓ | ✓ (via broker) | ◐ | ✗ | ✗ |
| Structured path for beginners | ✓ | ◐ | ✓ | ✗ | ✗ | ✗ | ✓ |
| Practice on a chart with hidden future | ✓ | ✗ | ✗ | ✗ | ✓ | ✓ | ✗ |
| Plan required before entry (stop, target, size) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Scores process separately from outcome | ✓ | ✗ | ✗ | ✗ | ✗ | ◐ | ◐ |
| Confidence and calibration | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Pressure scenarios (crash, hype feed) | ✓ | ✗ | ✗ | ✗ | ◐ (real history) | ◐ | ✗ |
| Risk of ruin shown live | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Real Indian instruments | ✗ | ✓ | ✓ (examples) | ✓ | ✓ | ✓ | ✗ |
| Real historical replays | ✗ | ✗ | ✗ | ✗ | ✓ | ✓ | ✗ |
| Journal of your attempts | ◐ (this browser only) | ◐ | ✗ | ◐ | ◐ | ✓ | ◐ |
| Community or social | ✗ | ✓ | ◐ | ✗ | ✓ | ◐ | ✗ |
| Mobile app | ✗ (responsive web) | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ |
| Cash prizes or paid tips | ✗ (by design) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |

## Scorecard: where Stonk Up stands

**Ahead**
- **The decision loop.** Brief → plan → run → review, with a plan required before entry and a review that splits luck from skill (earned win, bad beat, dumb luck, deserved loss). Nobody else in the table does all four steps, and nobody publishes a process-versus-outcome rubric.
- **Pain-point drills.** Each exercise targets a documented failure (overconfidence, sizing, the disposition effect, panic, herding) rather than "practise trading" in general.
- **Regulation-proof by design.** Synthetic, seeded markets need no data licence and sit outside SEBI's 30-day rule. No money in the reward loop, which is now the clearest contrast with StockGro.
- **Free and instant.** No broker account, no trial clock, no download.

**Level**
- **Terminal look and feel.** The Lab now looks like Kite, TradingView or a broker terminal. That's parity, not an edge.
- **Study content.** Good, but Varsity's depth and brand trust are far ahead.

**Behind**
- **Distribution and trust.** No users at scale, no brand, no partnerships. StockGro reports millions of users; Varsity Live alone reports 150,000+ registrations.
- **Depth of content.** Six exercises across five levels, all on a synthetic model market. Competitors offer years of real history and every NSE instrument.
- **Real-market bridge.** No historical replays of Indian events yet (note 03 plan), so users can't see the lesson on a crash they remember.
- **Persistence.** Lab results are stored in the browser only. A signed-in user who switches devices loses their history; every journal competitor syncs.
- **Mobile.** Responsive web only, while every Indian rival has an app.
- **AI.** No AI debrief, while AI journal coaches are now a common feature.

## What to do next, in priority order

1. **Save Lab attempts to the account.** Cheapest fix for a visible gap; also needed for any calibration-over-time view.
2. **Add Indian event replays as Lab levels.** Covid crash 2020, Adani 2023, election day 2024, using licensed end-of-day data at least 30 days old. This closes the "not real" gap without touching live data.
3. **A calibration report across attempts.** "When you said 70%, you were right 52% of the time." No competitor shows this; it's the clearest proof of our angle.
4. **An AI debrief on Lab attempts.** Same idea as the AI coaches, but before real money is at risk.
5. **A distribution partner.** Varsity Live, a broker's learning section or a college programme (note 02's Zogo model). Our "money-free, process-first" position is what makes us safe for a broker or regulator-linked partner to recommend.

## One-line position

Everyone else lets you practise *trading*; Stonk Up trains the *decision*: plan first, size from the stop, hold to the rule, and learn whether a result was skill or luck, before any real money is at risk.
