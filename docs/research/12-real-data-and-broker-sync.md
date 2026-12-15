# Real market data and broker sync

Compiled 16 December 2026. Decision for now: the Lab keeps its model markets. This note keeps the licensed-data and broker options ready for when we switch.

## Rules that apply to any real Indian price data

- **SEBI 30-day lag.** The 8 May 2026 circular sets one rule for education: price data shared or used must be at least 30 days old, in force from 1 July 2026. Educators may not use the last 30 days to give advice or price indications. Only NISM's own simulation lab gets a 1-day lag. ([Outlook Business](https://www.outlookbusiness.com/economy-and-policy/sebi-revises-norms-to-allow-30-day-lag-for-market-data-use-for-educational-purposes), [Kotak Neo](https://www.kotakneo.com/news/market-news/sebi-30-day-lag-market-data-educational-content-2026/))
- **NSE licence to display.** Showing NSE end-of-day data to our users is redistribution. NSE requires written consent and a licence from NSE Data & Analytics for data given to a vendor's clients, and counts a website and a mobile app as two separate media. ([NSE data policy](https://www.nseindia.com/market-data/nse-data-policy), [NSE data sharing and usage policy](https://nsearchives.nseindia.com/web/sites/default/files/inline-files/NSE_Data_Sharing%26Usage_Policy.pdf))
- **A broker API is not a data licence.** Candles pulled through a personal broker API (for example Kite Connect) are for the account holder; showing them to other users needs NSE's licence.

## EOD data options

Prices are as published; confirm current figures and terms in writing before paying.

| Option | What you get | Cost seen | Display to users? |
| --- | --- | --- | --- |
| **NSE Data & Analytics, EOD subscription** | Official Capital Market (and separately F&O) end-of-day data | Domestic tariff from April 2026: ₹1,00,000 a year per segment ([NSE pricing, domestic](https://nsearchives.nseindia.com//web/mediaattachment/2026-03/NSE_Pricing_file_-_Domestic_clients_20260309171343.pdf), [EOD tariff](https://nsearchives.nseindia.com//web/mediaattachment/2026-04/Download_End_of_the_Day_Data_Tariff_20260424120810.pdf)) | Yes, under the licence; per medium (web and app counted separately) |
| **NSE historical bhavcopy** | Daily OHLCV history for every listed stock | Older schedule: ₹30,000 a year per segment ([2025 tariff](https://nsearchives.nseindia.com/web/sites/default/files/inline-files/Other_Products_Tariff_01042025_.pdf)) | Needs NSE's written consent for display |
| **TrueData** (authorised NSE/BSE/MCX vendor) | EOD API with daily OHLC and volume | On request; exchange fees separate ([TrueData](https://truedata.in/market-data-apis)) | Not without prior written permission, which in turn needs NSE's consent |
| **Global Datafeeds** (authorised vendor) | Historical and EOD APIs | On request | Same as above |
| **EODHD and similar global resellers** | NSE EOD via a cheap API, free tier of 20 calls a day | From about $20 a month (vendor-reported, [Tapetide comparison](https://tapetide.com/compare/best-api-indian-stock-market-data)) | Their NSE redistribution rights are unconfirmed; get written terms |

**Practical route when we switch:** email NSE Data & Analytics (marketdata@nse.co.in) describing the use, education, delayed by at least 30 days, web first. Then either license directly or through an authorised vendor that will put NSE's consent in writing. Budget roughly ₹1–1.3 lakh a year for web display of one segment.

**Build so the switch is cheap:** store candles in our own table from any source, serve them only through the server, and enforce the 30-day lag on the server, never in the browser.

## Broker sync for learning from your own trades

| Route | Covers | Cost and access | Notes |
| --- | --- | --- | --- |
| **Zerodha Kite Connect** | Holdings, positions, orders and trades | Multi-user apps need Connect, ₹500 a month per app; a late-2026 forum post mentions a fee waiver, unconfirmed ([Zerodha](https://support.zerodha.com/category/trading-and-markets/kite-api/articles/what-are-the-charges-for-kite-apis)) | Login flow returns a token that expires daily |
| **Upstox** | Holdings, positions, trades | OAuth 2.0; pricing conflicts between sources | Daily re-consent reported |
| **Angel One SmartAPI** | Holdings, positions, trades, history | Reported free ([overview](https://onetradejournal.com/trading-apis/choosing-a-broker-api)) | Confirm third-party app terms |
| **Dhan** | Trading and data APIs | Trading APIs free; data APIs need 25 trades a month or ₹499 | OAuth consent route documented |
| **CAS statement upload (NSDL/CDSL)** | Every demat holding and mutual fund across brokers | Free to the user | Best fit for long-term and SIP investors; no broker integration |
| **Account Aggregator** | Demat and, from end-2026, bank deposits in one consent flow | Needs registration as a financial information user | RBI interoperability due 31 December 2026 ([Business Today](https://www.businesstoday.in/markets/story/one-financial-dashboard-rbi-to-make-bank-demat-data-viewable-in-one-place-560149-2026-10-07)) |

**Rules to build in:** read-only access, never place orders; encrypt tokens; explicit consent under DPDP; one-click disconnect; nothing that reads as advice. SEBI's 2026 static-IP rule targets order placement through APIs ([NSE FAQ](https://nsearchives.nseindia.com/web/sites/default/files/inline-files/FAQ_Retail_Algo_03112025_NSE.pdf)); confirm with each broker that read-only access is outside it.

**Suggested order:** Zerodha first, with CAS upload alongside so SIP investors are covered from day one.
