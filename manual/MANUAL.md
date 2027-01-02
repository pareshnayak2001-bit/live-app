# Stock system user manual

**For PARESH. App v12.20, written 10 Dec 2026.**
Everything you have, what each screen shows, what to do with it, and the logic behind every list, score and flag.
Plain English. Pictures are from the real app (Mac and iPhone size) with the evening data of 9 Dec 2026 (💪 Daily, the stock card: 10 Dec, app v12.24; Today, Explore, You vs system and ↗ Improving: 1 Jan 2027, app v14.0).

> **About the pictures.** Your own portfolio, funds and diary live only on your device, so the "My money" pictures
> use a few **sample** entries (SBC, SONACOMS, ACUTAAS, RPEL, SHILPAMED, a few index funds). They are not your real holdings.
> Live chart panels need your Upstox token, so most pictures were taken "after market close", where prices are the last close.

---

## Contents

1. [The whole system on one page](#1-the-whole-system-on-one-page)
2. [The rules you trade with (real money)](#2-the-rules-you-trade-with-real-money)
3. [Your monthly and weekly routine](#3-your-monthly-and-weekly-routine)
4. [The app: getting started](#4-the-app-getting-started)
5. [Today](#5-today)
6. [Heatmap](#6-heatmap)
7. [Paper (portfolios)](#7-paper-portfolios)
8. [Lists: 📌 Mine & daily](#8-lists-mine-daily)
9. [Lists: 💎 Quality & growth](#9-lists-quality-growth)
10. [Lists: 💡 Ideas & setups](#10-lists-ideas-setups)
11. [Risk](#11-risk)
12. [My money](#12-my-money)
13. [Market data](#13-market-data)
14. [The stock card (tap any stock)](#14-the-stock-card-tap-any-stock)
15. [Little marks next to a stock name](#15-little-marks-next-to-a-stock-name)
16. [The evening engine (what runs by itself)](#16-the-evening-engine-what-runs-by-itself)
17. [Emails](#17-emails)
18. [Telegram and WhatsApp](#18-telegram-and-whatsapp)
19. [Google Sheets](#19-google-sheets)
20. [Every score explained (the logic)](#20-every-score-explained-the-logic)
21. [The formulas, step by step, and why they work](#21-the-formulas-step-by-step-and-why-they-work)
22. [What was tested, what won, what lost](#22-what-was-tested-what-won-what-lost)
23. [When something looks wrong](#23-when-something-looks-wrong)
24. [Keeping this manual up to date](#24-keeping-this-manual-up-to-date)

---

## 1. The whole system on one page

{{diagram}}

**One sentence:** every weekday evening a free robot on GitHub downloads NSE's official end-of-day files, runs the rules,
saves the results as small files, and then sends you an email and Telegram messages. The app on your phone and Mac reads
those files and adds live prices from Upstox during market hours.

| Part | What it is | Where |
|---|---|---|
| **Engine** | Python programs that make every decision and every list | GitHub repo `nse-engine` (runs on GitHub Actions, free) |
| **Live app** | The web app you install on the phone and Mac | https://pareshnayak2001-bit.github.io/live-app/ |
| **Email** | One market email each weekday evening + news brief morning and evening | Your second Gmail |
| **Telegram** | PORTFOLIO bot (your stocks, rules, risk) and NEWS bot (news, filings, deals) | Telegram |
| **Google Sheets** | The 🚀 portfolio tabs and market tabs, copied into your 3 sheets | Google Drive |

**What costs money:** nothing. GitHub Actions (public repo), Upstox Analytics Token, Gemini free key, Groq free key,
Telegram, Gmail and Google Sheets are all free.

**What is real money and what is not.** Only two things are your real-money system: **MID 10** and **GROWTH 10**, 50/50.
Everything else in the app (other paper portfolios, lists, setups, verdicts, flags) is **information only**: it was either tested and lost,
or cannot be tested. The app marks the real ones with ✅.

---

## 2. The rules you trade with (real money)

Your stock money is split **50% MID 10 and 50% GROWTH 10**. MID 10 itself is held as two halves (A and B), each a quarter of the stock money.

| | **MID 10 (half A)** | **MID 10 B (half B)** | **GROWTH 10** |
|---|---|---|---|
| Share of stock money | 25% | 25% | 50% |
| Stocks | 10 | 10 | 10 |
| Universe | Mid caps: size rank 101–250 by traded value, at least ₹5 Cr a day | same | Mid + small caps: size rank 101–500, at least ₹5 Cr a day |
| How picked | Top 10 by risk-adjusted momentum among calm uptrending stocks | same | The top 50 by momentum, then **strong growers first** (TTM EPS +50% and sales +30%, latest 4 quarters' EPS also up) |
| New list | First trading day of the month (evening) | 11th trading day of the month (evening) | First trading day of the month (evening) |
| Buy | At the **next trading day's close** (3:20–3:29 PM) | same | same |
| A held stock stays while | It ranks in the top 20 | same | It ranks in the top 20 |
| Exit during the month | Weekly SuperTrend(10,3) turns down at a **Friday close** | same | same, **plus** sell on a 5%+ one-day fall within 3 trading days of a results filing |

### 2.1 Which stocks can be picked (the "Calm Trend" filters)

A stock must pass all of these to be ranked:

1. **Liquid enough:** price at least ₹50 and 20-day median traded value at least ₹5 Cr.
2. **In an uptrend:** price above the 200-day average, the 50-day average above the 200-day average, and price at least 75% of the 52-week high.
3. **Not the wildest:** the 10% most volatile stocks (1-year volatility) are dropped.
4. **Listed at least ~6 months:** new IPOs can enter after about 126 trading days (tested: helped).
5. **Promoter filter:** a NEW buy is skipped if promoter holding fell 1 point or more last quarter, or promoters net sold 1% or more in the last 90 days. The next-ranked stock comes in instead.
   For GROWTH 10 only, a flagged stock gets a second look: first the share count is checked (new shares issued = dilution, not selling, so keep);
   if promoters really sold, Gemini scores 8 conditions 0–10 and the stock is kept only at a total of 6.5+ with the "why they sold" score 5+.

### 2.2 How they are ranked (momentum)

**Risk-adjusted momentum, NSE style:** for each stock take the 6-month return and the 12-month return, each divided by the stock's volatility,
turn each into a z-score (how far above average it is among all candidates) and average the two. Highest = rank 1.
In plain words: *the stocks that went up the most, the most smoothly, over the last 6 and 12 months.*

### 2.3 How much of each

Equal amounts (10% of that half each). On a rebalance day a stock that **stays** on the list is only trimmed or topped up
if it has drifted **more than 25%** away from its equal share (the "re-weight band"). This saves costs and tested better.

### 2.4 The exit: weekly SuperTrend(10,3)

SuperTrend is a line under the price on the weekly chart (10 weeks of average true range × 3). While the weekly close is above it, the trend is up.

- **HOLD**: price above the line.
- **WATCH**: within 2% of the line, or below it before Friday.
- **SELL at close**: it is Friday after 2:45 PM and the price is below the line. Sell at the close.

The money from an exit waits until the next rebalance. The engine records the paper trade the same evening.
The app shows "fall to exit %" and the exit line for every holding.

*Why SuperTrend and not a stop-loss?* It replaced the 20% trailing stop on 29 Nov after testing: 25.8%/yr against 24.2%, with the same worst fall.
Tight stops (5–10%), partial profit taking and Minervini-style exits all lost (see section 22).

### 2.5 The market rule: breadth with gold

Every evening the engine counts how many of the 500 most-traded NSE stocks close above their own 200-day average.

| Breadth | What MID 10 / GROWTH 10 hold |
|---|---|
| 40% or more | 100% stocks |
| under 40% | 50% stocks, 50% **GOLDBEES** |
| under 25% | 100% GOLDBEES |

The engine re-ranks on the evening the reading crosses a line (and on rebalance days), and Telegram tells you.
*Why:* in the 2015–2026 test this cut the worst fall from about −36% to −29% for almost no loss of return. It beat the "NIFTY below 200-day" rule everywhere.

### 2.6 Emergencies (not automatic sells)

Twice a day (about 11:33 AM and 2:27 PM) and every evening the engine checks your real-money stocks for:
a fall of 12%+ in one day or 20%+ in 3 days, or a red-flag filing (fraud, forensic audit, SEBI/ED/CBI action, auditor resigns, default, insolvency, suspension, rating cut).
You get a 🚨 Telegram. **It does not sell.** Read the news and decide; the weekly SuperTrend stays the rule because daily stops tested worse.

### 2.7 Tested results (after tax, with delisted stocks)

| | Per year | Worst fall |
|---|---|---|
| MID 10 (two halves + band), 2015–now | about 26.6% | about −27% |
| GROWTH 10, 2018–now | about 32–33% | about −28% to −29% |
| NIFTY 500 | about 10–11% | about −38% |

Stress test (9 Dec): the system beat 200 out of 200 random portfolios, still made about 25–27% a year with double costs, and lost only a little when buying 1–2 days late.
Weak spots: rebound months right after big falls, and years like 2018 and 2022. **Expect live returns lower than the backtest** (a common rule of thumb is 5–8 points lower).
GROWTH 10 was weaker in 2018–2020 in the fairest test, so keep sizes sensible.

### 2.8 The whole-wealth plan (around the stocks)

| Part | Target | Band |
|---|---|---|
| Stocks (MID 10 + GROWTH 10) | 40% | 35–45% (never above 45%) |
| Indian equity mutual funds | 35% | 30–40% |
| US funds | 10% | 5–15% |
| Gold | 15% | 10–20% |

- Until March 2028 the split is fixed **with new money only** (SIPs never stop, nothing is sold). After that, a yearly March check moves anything outside its ±5 band back to target.
- **Gold:** a fixed weekly GOLDBEES buy every **Monday**. Waiting for a dip was tested and gave nothing.
- **Gold crash rule:** if a month ends 20%+ below NIFTY 50's all-time high, half the gold moves into stocks and funds; when a month ends at a new high, it moves back. Telegram tells you.
- In March, Telegram also reminds you to book the ₹1.25 lakh tax-free long-term gains for each person.

---

## 3. Your monthly and weekly routine

**First trading day of the month (evening, about 8:40 PM):** the email and Telegram show the new MID 10 (half A) and GROWTH 10 lists.
Open the app: the **Do this now** card on Today lists the orders (the full list is in **My money → 🔁 Rebalance**): sells first, then buys, already netted for stocks that are in both portfolios.
**Next trading day, 3:20–3:29 PM:** place the orders near the close in Kite. Tick each one, then **Save ticked as trades** (adds them to your real portfolio and the 📓 Diary).

**11th trading day of the month:** the same for MID 10 B (half B).

**Every Friday from 2:45 PM:** open **Paper → ✅ My real portfolio** (or Telegram). Any stock marked **SELL at close** is below its weekly SuperTrend: sell it before 3:30 PM.

**Every Monday:** the weekly GOLDBEES buy (or let the SIP in Kite do it) and log it in **💰 Wealth**.

**Every evening (optional, 2 minutes):** read the market email, glance at the PORTFOLIO Telegram for anything 🛑 or 🚨.

**Every 2–3 months:** download a fresh CAS and import it in **📊 Funds** so the fund numbers are exact.

**March:** the yearly band check and tax harvest (Telegram reminds you).

---

## 4. The app: getting started

### 4.1 Install it

Open https://pareshnayak2001-bit.github.io/live-app/ in Safari (iPhone) or Chrome (Mac).
iPhone: Share → **Add to Home Screen**. Mac Chrome: the install icon in the address bar. It then opens like a normal app.
Everything you type (trades, funds, diary, keys) is kept **only on that device**. Use **Back up everything** (in 💰 Wealth) to move it to another device.

### 4.2 Settings ⚙︎

{{shot:settings|Settings: four keys, kept only on this device}}

| Key | Needed for | Where to get it |
|---|---|---|
| Upstox Analytics Token | Live prices, live charts, market depth | Upstox developer apps page (Analytics Token, valid 1 year, read-only) |
| GitHub read-only token | The evening data (portfolios, lists, levels) | GitHub → Settings → Developer settings → Fine-grained token, read-only on `nse-engine` |
| Google Gemini key | 🔍 Analyse, 🔍 Fund check | aistudio.google.com/apikey (free) |
| Groq key (optional) | Backup for Analyse when Gemini's free daily limit is used up | console.groq.com/keys (free) |
| Sync repo + sync token (optional) | ☁︎ Same trades, watchlist, alerts, wealth and diary on every device | Your own PRIVATE repo (e.g. `my-app-data`) + a fine-grained token for only that repo, Contents: Read and write |

Never paste these anywhere else and never send them in chat. **Allow notifications** lets the app ping you for your own price alerts while it is open.

**☁︎ Sync across devices.** With the sync repo and token typed on each device, the app merges your own data (real and paper trades, watchlist, price alerts, wealth, diary, rebalance ticks) through one file, `appdata.json`, in that private repo. It syncs when the app opens, when you come back to it, a few seconds after any change, and every 5 minutes. Anything added on any device is kept. A delete or edit reaches the other devices. If one device is missing 3 or more trades or notes that the others still have, the app asks before deleting them everywhere. If two devices edited the same item differently, the device that syncs last wins and the other version is kept in the Backup file. The freshness bar shows **☁︎ Synced HH:MM**, and the repo's history keeps every old version. Backup / Restore still work as before.

### 4.3 The top bar (same on every screen)

{{phone:today_vp|The phone as it opens: top bar, ticker, freshness bar and the bottom tab bar}}

- **Tabs:** Today · My money · Paper · Explore, on the Mac and in the phone's bottom bar. **Explore** holds everything for looking things up: Heatmap, Risk, Market data, Charts and every idea list.
  (In the other phone pictures the bottom bar is hidden so the whole page shows.)
- **Search stock ( / ):** type any NSE or BSE symbol or company name; it opens the stock card. On the Mac press `/`.
- **Status dot:** 🟢 LIVE (market open, ticking), ⚪ Market closed (prices are the last close), 🟢 Every 15 s (the live feed is down, so prices are read every 15 seconds), 🔴 Not connected (no prices coming: no internet, or the token is missing or wrong).
- **⋯** shows more columns (detail view). **⟳** refreshes prices, evening data and the app version. **◐** light/dark. **⚙︎** settings.
- **Ticker strip:** NIFTY 50, BANK NIFTY, NIFTY 500, MIDCAP 150, SMALLCAP 250, INDIA VIX, GOLD.
- **Freshness bar:** whether prices are live, the date of the evening data (should be today after about 9 PM, else yesterday), and the app version. Tap it to refresh.

---

## 5. Today

{{shot:today|Today: the "Do this now" card, countdowns and My 20}}

**What it shows, top to bottom**

1. **Do this now:** the only place that tells you to trade. On an order day it lists what to sell first, then what to buy, how many and by when (3:20 to 3:29 PM). Tick each order, **Send to Kite**, then **Save ticked trades**. On other days it says "Nothing to do today" and names the next order day.
   On Fridays it also shows any share below its exit line. An order you missed stays for 3 trading days. The sizes are the same as in My money → 🔁 Rebalance.
2. **Countdowns:** market opens/closes in, the Friday exit check, the next month's lists, and your real portfolio's move today.
3. **📌 My 20 + next 10:** the MID 10 and GROWTH 10 shares, then the strongest paper shares as spares ("Optional" and "Spare" are not orders).
4. **Market and news:** bad news on a stock you hold or watch, what the market rule says, and the crash check. Tap a line to jump to the detail.
5. **Market regime gauge:** % of stocks above their 200-day average and what MID 10's rule is right now (100% stocks / 50% gold / all gold).
6. **NIFTY 50 today** (intraday chart, during market hours) and **FII / DII cash** in ₹ Cr, from NSE.
7. **Show more:** ideas most lists agree on, what changed since yesterday, one card per portfolio, needs attention, breadth and top movers. Nothing here is an order.

{{mac:today_full|Detail view (⋯): extra columns and numbers on the same screen}}

---

## 6. Heatmap

{{shot:heat|Heatmap: improving themes, sector rotation map, NSE sector indices and the tile map}}

1. **🔥 Improving themes:** industry groups whose strength rank is rising (see 🔥 Themes in section 10), with their top stocks. "Holding" = the move is keeping its steam.
2. **Sector rotation:** each sector is a dot. Right = beat the market over 30 days; up = beating it in the last 10 days.
   The four corners are **Leading** (strong and still pulling ahead), **Weakening** (strong but slowing), **Lagging** (weak and still slipping), **Improving** (weak but turning up).
   Sectors usually move clockwise: Improving → Leading → Weakening → Lagging. Below it: where today's new 52-week highs cluster.
3. **NSE sector indices:** the same idea for NSE's official sector indices (RRG chart), or small charts.
4. **Heatmap tiles:** every stock as a tile, grouped by sector, coloured by today's move (or by distance from the 50-day / 200-day average).
   Buttons at the top switch the universe: all 500, one portfolio, candidates, watchlist or your stocks. Tap a tile for the stock card.

**Logic:** sector strength uses all ~900 stocks the engine tracks. Info only: a sector-leadership filter was tested on MID 10 on 28 Nov and did not help.

---

## 7. Paper (portfolios)

The Paper tab has one button per portfolio. ✅ = part of the real-money system.

### 7.1 ✅ My real portfolio (MID 10 + GROWTH 10 together)

{{shot:paper_real|✅ My real portfolio: the one combined list you should own, with weights}}

This is **the list you actually hold**: 50% MID 10 and 50% GROWTH 10, with MID 10 split into halves A and B.
Type your **Stock money ₹** once and it shows the rupees and shares per stock.
**BOTH** = in both portfolios, so the weights are added. Flags show which portfolio each stock comes from.
Weights follow the paper portfolios' current values; a portfolio still waiting for its first buy is shown at equal weight.
Sell rules stay per portfolio (weekly SuperTrend; GROWTH also the results-day fall).

### 7.2 MID 10, MID 10 B, GROWTH 10 (real-money rules, run as paper)

{{shot:paper_mid10|MID 10: value, P&L vs NIFTY 500, holdings with distance to the exit line, and a chart vs NIFTY 500}}

- **Value now / Total P&L / Today / Winners / Status:** the paper portfolio started with ₹10 lakh on its start date.
- **Holdings table:** price and today's move, P&L since entry, **Fall to exit** (how far the price has to fall to reach the weekly SuperTrend line, and the line itself), status HOLD / WATCH / SELL. Tap a header to sort, tap a row for the stock card.
- **Paper vs NIFTY 500 chart:** % since start, evening closes.
- **Risk analytics:** volatility, beta, worst fall, value-at-risk, diversification, and a back-test of today's weights against NIFTY 500 (needs Upstox for one year of prices).

MID 10 B shows "Not bought yet" until its first list (made 15 Dec, bought at the 16 Dec close).

{{shot:paper_growth10|GROWTH 10: same layout; the promoter review and the results-day rule apply here}}

### 7.3 The other paper portfolios (information only)

| Portfolio | What it is | Why it is only paper |
|---|---|---|
| GROWTH 20 | GROWTH 10 with 20 stocks (kept while in the top 40) | You chose 50/50 MID 10 / GROWTH 10 |
| MID+SMALL 20 | Calm Trend, size rank 101–500, 20 stocks | The earlier candidate; MID 10 tested better |
| VOTE 10 | Average rank of momentum, holders in profit and a ranking model, size rank 101–500, 10 stocks | PARESH asked, 1 Jan 2027. 29.3% a year against 26.1% for MID 10 (2006–2026), but slightly behind it before mid-2016 |
| VOTE 20 / VOTE 30 | VOTE 10 with 20 stocks (keep while top 40) or 30 stocks (keep while top 60) | PARESH asked, 1 Jan 2027. Same test: 26.2% and 23.6% a year, smaller worst falls (-30% and -28%, against -31% for VOTE 10) |
| NEW LISTINGS 10 / 30 | Only stocks listed 1–12 months ago, all sizes, best return since listing for the risk taken. 10 stocks (≥ ₹10 Cr/day) or up to 30 (≥ ₹3 Cr/day; fewer when fewer pass, never above 10% in one). New list every Friday, bought at the next close; weekly SuperTrend exit | PARESH asked, 17 Dec 2026 and 1 Jan 2027. Tested 2015–2026 after tax: 17.3% and 19.2% a year, worst falls about −21% and −29%. A monthly list did better (19.8% and 20.2%), but is slower to pick up new shares |
| QUALITY 10 | Mid + small caps (size rank 101–500, ≥ ₹10 Cr/day), top 10 ranked 60% by momentum + 40% by business quality (ROCE, or ROE for banks; low debt; 3-year profit and sales growth). Kept while in the top 20, re-ranked on the 1st of each month, half cash when NIFTY is below its 200-day average. No daily exit line. Started 26 Nov with ₹10 lakh | Tested 21.5%/yr (worst fall −25%) vs MID 10's ~26%: it mostly lowers risk, not raises returns |
| MOMENTUM 20 | The original Calm Trend rule, all stocks ≥ ₹10 Cr/day, NIFTY-below-200-day = half cash | The first system (Nov); kept as a reference |
| 📣 RESULTS JUMP 10 | Strong shares that beat the market by 5%+ over the two days around their results, 10 places, sold after 63 trading days or on the weekly SuperTrend | PARESH started it on paper, 2 Jan 2027. Test 2010-2026: about 26% a year with smaller falls than MID 10 (-25% against -33%), but behind MID 10 since 2018 |
| MID 10 WIDE | MID 10 reaching smaller companies (size rank 101–400, price from ₹20), 10 stocks. Smaller shares (rank 251+ when bought, marked "smaller") are also sold after a 10% one-day fall, at the next day's close | PARESH asked for a different exit for smaller companies, 2 Jan 2027. Test 2000–2026: about 26–27% a year against 24% for MID 10, worst fall about the same. The extra exit itself made almost no difference |
| NITIN 9 | A swing-trading book in Nitin R's style (max 9 stocks) | Lost money in its final 2024–now test |
| ⭐ My list | Your own paper trades (from My money → My paper list) | Yours |

{{shot:paper_q10|QUALITY 10: momentum + quality blend, held until the monthly review (no exit line), vs NIFTY 500}}

{{shot:paper_nitin9|NITIN 9: the swing paper book}}

---

## 8. Lists: 📌 Mine & daily

{{shot:explore|Explore: every list and market page in one place}}

All lists are in **Explore**, in three groups. Tap a tile to open a list, and **‹ Explore** at the top to come back. Nothing in Explore tells you to buy: that is only on Today.


### 8.1 💪 Daily

{{shot:list_daily|💪 Daily: every stock you see on the daily lists, once, strongest first}}

**What:** every stock from your daily lists in one table: real and paper holdings, the next 10 in line for MID 10, your portfolio/paper/watch,
💎 Strong / 🏛 Leaders, the top 5 of each improving theme, Top 150 🟢/🔵, BUY verdicts, tight setups that are ready or triggered, and Nitin setups.
Each appears once, with coloured tags saying where it came from.

**Logic, the Strength score 0–100:**
RS rating × 50/99 (up to 50) + trend 20 (5 points each for price above the 50-, 150- and 200-day averages and a rising 200-day)
+ near the 52-week high 20 (20 at the high, 0 at 30% below) + 1-month move 10 (0 at −20%, 10 at +30%).

The filter buttons at the top (Strength 90+, Real money, Mine, Next for MID 10, Top 150, BUY verdicts, On 3+ lists) narrow it down. Info only.

### 8.2 ↗ Improving

{{improving}}

**What:** stocks that are **turning up**, from all ~940 stocks the engine tracks, each with a one-word verdict.

**Logic, four signs** (checked every evening):

1. **Momentum rising:** RS rating up 8+ points in 5 sessions or 15+ in 20 sessions, or the Strength score up 8+ in 5 or 12+ in 20 (these two count as one sign).
2. **Back above the 50-day average** in the last 5 sessions.
3. **Back above the 200-day average** in the last 10 sessions.
4. **Weekly SuperTrend turned up** in the last 2 completed weeks.

**↗** = 2 signs, **↗↗** = 3 or more. A flag also needs today's close above the 50-day average, and with fewer than 3 signs it is held back while RS is still falling (down 5+ in 5 sessions).
One sign = "early", shown only on the stock card.

**Verdict next to it:** BUY ZONE (verdict BUY at a buy point), BUY ON PIVOT (BUY, not at a buy point yet), WATCH (uptrend but misses something), EARLY (still under the 200-day), AVOID (a bounce in a weak stock).
For a stock you already own it says **HOLD**, or **HOLD, CHECK EXIT** where the verdict would be AVOID.
The app also pings you when one of your own stocks turns up. Not backtested: info only.

### 8.3 🧭 All my stocks

{{mac:list_stocks|🧭 All my stocks: everything you own, hold on paper or watch, with all the numbers in one place}}

Every stock you own (real), hold on paper, or watch, in one long table with price, trend, RS, fundamentals and tags. Includes the 💤 "strong business, but underperforming" mark.

### 8.4 ★ Watch

{{shot:list_watch|★ Watch: your watchlist and price alerts}}

Add a symbol to watch, or set a price alert (above / below). Alerts fire while the app is open (with notifications allowed). The ★ on any stock card adds it here too.

### 8.5 🌐 All ~900

{{mac:list_all|🌐 All ~900: the all-stocks board (NIFTY Total Market + recent IPOs)}}

The engine's all-stocks board: every stock in NIFTY Total Market (NIFTY 500 + Microcap 250) plus recent IPOs and the engine's own lists.
Sort by any column: returns (5 days, 1 month, 100 days), RS rating, distance from the 52-week high, trend, volume.

**RS rating (1–99):** IBD style: 40% of the 3-month return + 20% each of the 6-, 9- and 12-month returns, ranked against all stocks: 99 = stronger than nearly all stocks.

### 8.6 📊 Ratings

{{mac:list_rate|📊 Ratings: fundamentals + technicals, best first, with Screener-style colours}}

**Rating 0–100 = 50% fundamentals + 50% technicals**, each a percentile within this list (higher = better).
- Fundamentals: ROCE 20, 3-year profit growth 15, EPS growth (TTM vs a year ago) 15, low PEG 10, low P/E 5, low debt/equity 10, promoter holding 10, FII+DII buying last quarter 10, price vs Graham value 5.
- Technicals: the all-stocks board score (100/30/10-day returns, 200-day average, 52-week high, volume).
Name colour: **green** strong on both, **amber** mixed, **red** weak. Cells: greener = better than most of the list.
The **Screens** buttons (Earnings Momentum, VCP Trend Template, Darvas, Quality Compounder, Hidden Gem, Fast growers, Strong business + bullish) are ready-made filters on the same table.
Data: Screener's public company pages, refreshed every 14 days.

---

## 9. Lists: 💎 Quality & growth

### 9.1 🚀 Multibagger ideas

{{shot:list_multi|🚀 Multibagger ideas: small and mid companies passing most of the 10 classic tests}}

**10 tests** (●=passed, ○=missed):

| # | Test | Rule |
|---|---|---|
| 1 | Small/mid | Market value ₹300–25,000 Cr (room to grow many times) |
| 2 | Sales growing | Sales up 15%+/yr over 3 years, or the latest quarter up 20%+ |
| 3 | Profit jumping | TTM EPS up 25%+ and the latest quarter's profit higher than a year ago |
| 4 | 3-yr profit | Profit up 20%+/yr over 3 years |
| 5 | High ROCE | 18%+ (latest or 3-year average) |
| 6 | Low debt | Debt/equity 0.5 or less |
| 7 | Real cash | Operating cash flow at least 60% of profit |
| 8 | Promoter in | Promoter holds 35%+ and did not cut 1+ point last quarter |
| 9 | Fair price | PEG ≤ 2 (P/E no more than 2× the EPS growth) |
| 10 | Uptrend | Price above the 200-day average |

**Candidate** = passes size, sales, profit and uptrend, and 8 of 10 overall. "Nearly there" = one short. Ranked by Strength. Only stocks trading ₹1 Cr+ a day. **Untested idea list.**

### 9.2 💎 Strong

{{shot:list_strong|💎 Strong shares, 🏛 Leaders, near misses and 💤 underperformers}}

**💎 STRONG** only if **all 8** pass (no data = fail):
1. ROCE ≥ 20% and 3-year average ≥ 18% (banks/finance: ROE ≥ 15%)
2. Debt/equity ≤ 0.5 (finance skipped)
3. Profit growth ≥ 20%/yr over 3 and 5 years
4. TTM EPS +20% on a year and the latest quarter's profit not below the same quarter last year
5. Operating cash flow ≥ 70% of profit over 3 years (finance skipped)
6. Promoter holding not cut by more than 1 point last quarter
7. Price above the 200-day average
8. P/E positive and at most 2× its own 5-year median (else PEG ≤ 2.5)

**🏛 LEADER** (L&T-type big steady companies): market value ≥ ₹50,000 Cr, ROCE or ROE ≥ 15%, profit growth ≥ 10%/yr over 3 years, EPS not falling, cash flow ≥ 60% of profit, debt/equity ≤ 1.5, promoter not cutting, above the 200-day average.
**Near miss** = 7 of 8. **💤 Underperformer** = the business tests pass but growth, EPS, trend, valuation or RS lags: a watch list for a turn.
**Order "best first"** = 50% business percentile + 50% RS. Gemini writes a short "why strong / main risk" note for the top 15. 🏆 = excellent business (below).

### 9.3 🌱 Growth

{{shot:list_growth|🌱 Growth: fast growers from all NSE stocks trading ₹1 Cr+ a day}}

Listed when TTM EPS is up 30%+ on a year, sales grow fast (3-year sales growth 20%+ or the latest quarter 25%+ above last year's) and TTM profit is positive.
Each row says what the company does, growth numbers, valuation, whether the chart is bullish (above the 200-day), and **good business** (ROCE 15%+, debt/equity ≤ 0.5, cash flow ≥ half of profit).
🏆 **Excellent business** = the strict RPEL-like bar (high ROCE, very low debt, long profit growth). 🎙 = management guidance from the latest earnings call. Info only.

### 9.4 🛒 Everyday brands

{{shot:list_brands|🛒 Everyday brands: listed companies behind brands you see every day, strongest first}}

Listed companies behind household brands (FMCG, autos, retail, telecom, apps, banks...). Same Strength score as 💪 Daily, with brand names and daily-list tags.
**Updates itself:** a hand-made seed list plus, every evening, Gemini checks new listings and consumer-sector stocks ("is this an everyday consumer brand in India?"). 🆕 auto = added by that check. Info only.

### 9.5 🧠 Superstars

{{shot:list_smart|🧠 Superstars: what famous investors and big funds hold and change}}

What 18 well-known Indian investors and 22 big foreign funds (Norway, GIC, ADIA, Vanguard, BlackRock, Fidelity...) hold above 1% in each company, from NSE's quarterly shareholding filings, plus bulk/block deals and SAST disclosures.
Limits: holdings below 1% are not disclosed, so "NEW" can mean "crossed 1%". Tested as a filter: no gain. Info only.

### 9.6 ⭐ Quality (shown in detail view ⋯)

{{mac:list_qual|⭐ Quality list: good companies by strict and broad rules}}

**STRICT:** profit positive every year and fell in at most 1 of 5 years, 3-year average ROCE ≥ 15% (ROE for banks), debt/equity ≤ 0.5, 3-year profit growth ≥ 8%/yr, sales growth ≥ 5%/yr, cash flow ≥ 70% of profit.
**BROAD:** profit positive every year, ROCE ≥ 12%, debt/equity ≤ 1, profit and sales growing, cash flow ≥ 50% of profit.
Tested: momentum on this list made 17.9%/yr vs MID 10's 22.9% (same test). Info only.

---

## 10. Lists: 💡 Ideas & setups

### 10.1 🔥 Themes

{{shot:list_themes|🔥 Strong themes: industry groups ranked, and their strongest stocks}}

About 50 NSE industry groups (e.g. Auto Components, Capital Markets, Pharma).
**Score 0–100** = 40% median RS rating of the group + 30% share of its stocks above their 50-day average + 30% share within 10% of their 52-week high. Rank 1 = strongest.
**Improving** = rank up 3+ places in 5 sessions or score +4; **Weakening** = the reverse; else Steady.
**Holding / Fading** = whether the move still has steam (the median stock not down more than 1% in 2 sessions and the 50-day share not down more than 5 points).
Under each group: its stocks by RS with tags. Info only (sector tilt did not improve MID 10).

### 10.2 🎯 Tight (Manas Arora style)

{{shot:list_tight|🎯 Tight setups: READY, TRIGGERED, FORMING, plus the paper book}}

A leader that ran hard and is now resting in a tight, quiet range just under its highs. **All must hold** (end of day):
liquid (₹5 Cr+/day, price ≥ 50) · RS ≥ 80 · price > 50-day > 200-day, 200-day rising · within 15% of the 52-week high ·
the 60-day high was 8+ sessions ago and the pullback is 6–30% · last 5 sessions' range ≤ 7% and recent daily ranges shrinking ·
volume quieter than its 50-day average · pivot (5-day high) to stop (5-day low) is 1.5–7%.
🎯 **READY** = set up tonight, buy-stop above the pivot tomorrow. ✅ **TRIGGERED** = crossed the pivot today. 🔁 **FORMING** = all but the tightness.
**Paper book:** ₹10 lakh, 1% risk per trade, max 10 open, exit on a close below the 50-day average.
Tested: 19.5%/yr, −35% worst fall, only 28% of trades win; loses to MID 10 and GROWTH 10, so **paper only**.

### 10.3 🏹 Nitin 9

{{shot:list_nitin|🏹 Nitin 9 setups: tight bases and post-results gap holds}}

Two set-ups: **🎯 TIGHT** (the tight base above) and **📣 GAP+** (a big up day on very heavy volume 3–15 sessions ago, every low since then above that day's low, price above the 50-day, RS 70+, close within 5% of the high since the jump).
Buy-stop at the pivot next day (skipped if it opens 4%+ above it), stop at the 5-day low, stop to breakeven quickly, one add to winners, exit below a trailing average, time stop.
Tested: plain Nitin style about 0%/yr; the tuned version made 19.3%/yr but **lost 8.1%/yr in the final 2024–now test**. Paper only.

### 10.4 ⚖️ Verdicts

{{shot:list_verdict|⚖️ Verdicts: BUY / WATCH / AVOID for ~940 stocks, with the reasons}}

- **AVOID** if any red flag: below a falling 200-day average · RS under 30 · a serious bad filing in the last 30 days · TTM EPS down 25%+ while below the 50-day average.
- **BUY** if all: uptrend template (price > 50 > 150 > 200-day, 200-day rising) · RS 80+ · within 15% of the 52-week high · not stretched (under 25% above the 50-day) · earnings not shrinking · promoters did not cut 2+ points · no red flag.
  **"at a buy point"** = a 🎯 tight setup is ready/triggered, or a base pivot is within 3%.
- **WATCH**: everything else, with what is missing.
When the Breadth Ledger reads weak, BUY says "small size: weak market".
Tested (2015–now, monthly): BUY-type charts made +6.2% on average over the next 3 months vs AVOID +3.0%. A mild edge; info only.

### 10.5 📈 EPS↑ P/E↓

{{shot:list_epspe|📈 EPS up, P/E down: earnings rising faster than the price}}

Passes when TTM EPS rose in each of the last 2 quarters, is up 15%+ on a year, and the P/E is 10%+ lower than a year ago ("near" = 2 of 3).
Skipped: any loss-making quarter in the last 5, P/E above 100 now or 150 a year ago. Tested: no edge. Info only.

### 10.6 📐 Setups (chart patterns)

{{mac:list_setups|📐 Setups: chart patterns found every evening, with a scorecard}}

Liquid stocks only (₹5 Cr+/day, price ≥ 50). Patterns: **VCP setup** (shrinking pullbacks in a base, volume drying up) · **Volume breakout** (above the 60-day high on 1.5× volume) ·
**Cup & handle** · **Flat base** (25 days within 15% after an advance) · **3 weeks tight** (3 weekly closes within 1.5%) · **NR7 / inside day** · **Squeeze** (range < 55% of normal near the high) ·
**Near resistance · Shakeout 200 EMA · Gap filling · IPO setup · Accumulation · Highest volume (year / quarter) · Flag / pennant · Weekly inside bar.**
**Screen scorecard** (2015–now, 3-month return vs NIFTY 500): only momentum-type screens show a small edge (near 52-week high +2.8%, weekly & monthly RSI > 60 +2.8%, near resistance +2.4%, accumulation +2.0%).
Inside bar, NR7, volume surge, gap-up, gap filling, shakeout, biggest volume day and 3 weeks tight showed none. VCP breakouts as a system made 8.6%/yr. Look at charts, not signals.

### 10.7 🎯 Top 150 and 🆕 IPOs (shown in detail view ⋯)

{{mac:list_top|🎯 Top 150: the email's momentum watch list (mid + small caps)}}

**Top 150** = the 150 highest-momentum mid and small caps (the same list as the email's WATCH section). 🟢 = passes the MID 10 filters, 🔵 = strong momentum.

{{mac:list_ipo|🆕 IPOs: every mainboard IPO of the last 12 months}}

**IPOs:** issue price, listing gain, gain since listing, high, and an IPO-base breakout flag. New listings can enter MID 10 / GROWTH 10 only after ~6 months.

---

## 11. Risk

{{shot:risk|Risk: one card with the crash check, then four drawers}}

**The crash check card**, one line per input, each marked by whether the system acts on it:

| Line | What it is | Acts? |
|---|---|---|
| Market breadth (MID 10 rule) | % of the 500 most-traded stocks above their 200-day average | ✅ Yes: the gold rule (section 2.5) |
| Stress score | 0–100, see below | ℹ️ Info only |
| Early warning (narrow rally) | NIFTY within 5% of its high while under 50% of stocks are above their 200-day, 3 days in a row | ℹ️ Early, often wrong |
| India VIX jump | A sudden jump in VIX | ℹ️ Info only |
| Money running to safety | Gold, dollar and bond yields all jumping | ℹ️ Info only |
| Old crash sheet BUY/SELL | Your old CRASH ENGINE sheet's signal | ❌ Unreliable: ignore (worse than chance since 2017, 83% false alarms) |

**🚪 Escape plan card** (also in My money → 🛡 Where to be): the market signals MID 10 and GROWTH 10 already follow, read for any other shares you picked. Under 40% breadth: half to GOLDBEES; under 25%: all; NIFTY 50 down 7% in 5 trading days: all, for 20 trading days; a share whose weekly SuperTrend turns down on Friday is sold. It shows each signal's reading, the NIFTY close that would turn the crash signal on, and when to go back. When a signal is on, a card also shows at the top of Today. It warns before that too: breadth under 45% (or 30% for the second step), NIFTY 50 down 5% in 5 trading days, and during the day when NIFTY is at or below the crash level. The same warnings come on Telegram (evening, and about 11:33 AM and 2:27 PM). **Market price** (Cheap / Normal / Expensive) compares the NIFTY 50 P/E with its own days since April 2021; no rule uses it. Mutual funds stay. Info only: it places no orders.

**☑️ Does it pass my rules?** (open any stock): a yes or no for MID 10 and GROWTH 10, with every check and the stock's own number. **🔁 What changed** (Today, from the second evening on): the market reading, stocks the books bought or sold, shares that closed below their exit line, and who entered or left the MID 10 top 10. **🧪 Strategy Lab** can also keep a fixed share in gold, make the past less kind, and show how often each rule lost money over 1, 3, 5 and 10 years.

**Stress score 0–100** = the average of 5 percentiles, each against its own history since 2005, smoothed over 5 days:
NIFTY vs its 200-day average, NIFTY's 20-day swings, the US VIX, the rupee's 3-month move, and emerging markets vs their 200-day.
LOW under 50, NORMAL 50–65, ELEVATED 65–80, HIGH 80+. It describes stress now; it does not predict a fall.

{{mac:risk_open|The drawers open: stress score in detail and the Breadth Ledger}}

**Drawers:** 📈 stress score in detail (5 inputs and the 1-year line) · 🧮 NIFTY P/E (today's NIFTY 50 P/E against its own range since 31 March 2021, when NSE moved to consolidated profits; older readings are drawn in grey and not compared; info only) · 📊 market breadth (📒 Breadth Ledger, % above 10/20/50/200-day averages, up/down 4% days, new highs/lows, Stockbee monitor) · 🗂 old crash sheet (last 20 days, reference only) · 📉 1-year charts (NIFTY 500 vs its 200/500-day, VIX, gold, crude).

**📒 Breadth Ledger** labels the market each day (Broad strength / Healthy / Soft / Broad weakness) from breadth readings. The label tested with no edge; it only tints BUY verdicts.

---

## 12. My money

🛡️ Where to be, 🌅 My plan and 🧭 Decide come first, then Real (Zerodha) · 📅 You vs system · My paper list · 💰 Wealth · 📊 Funds · 🔁 Rebalance · 📓 Diary. All of it is stored **only on this device**.

### 12.1 Real (Zerodha)

{{shot:my_real|Real (Zerodha): your own trades, holdings, P&L, and "match a paper portfolio" (sample entries)}}

- **Add a trade:** symbol, buy/sell, date, quantity, price (empty = live price), and an optional "why" (saved to 📓 Diary).
- **Holdings:** quantity and average, price, P&L, value. Tap a header to sort. **Trades** lists every trade with ✕ to delete.
- **Back up to a file / Restore from a file:** do this now and then.
- **Match a paper portfolio:** type the money you follow it with and it shows target shares vs what you have, with BUY n / SELL n.
- **Risk analytics:** the same fund-style risk numbers as on the paper portfolios.

### 📅 You vs system

{{shot:my_score|You vs the system: one month, in rupees and share by share (sample entries)}}

- **Every month:** what your shares earned, beside the same money in 50% MID 10 + 50% GROWTH 10 and in NIFTY 500. Today shows a line when the new report is ready.
- **Where the difference came from:** your own picks, and the listed shares you bought late, in another size or not at all. The shares add up exactly to the whole difference.
- **Left out:** gold, funds, idle cash, charges, tax and dividends. One month is mostly luck, so judge it at the April and October reviews.
- **Rule score** (same page): every signal you followed on time, late or not at all, and what each one cost or saved.

### 12.2 My paper list

Your own pretend trades, same layout. Good for trying an idea without money.

### 12.3 💰 Wealth

{{shot:my_wealth|💰 Wealth: the 40/35/10/15 plan, gold this week, where new money goes, and what you hold (sample entries)}}

- **Whole wealth bars:** stocks / Indian funds / US / gold vs target and band. Red = outside the ±5 band ("fix it with new money below, don't sell").
- **Gold this week:** the Monday GOLDBEES buy, whether it is logged, and the gap to 15%. The gold crash rule status.
- **Where this month's new money goes:** type your monthly amount and weekly gold; it fills the biggest gaps first.
- **What you hold:** each fund (units × NAV from AMFI's free daily file), each stock and ETF from Real (Zerodha).
- **Add a fund or holding:** search AMFI by name, pick the part of the plan, value or units, SIP amount and day.
- **Total over time:** one point each day you open the page. **Refresh NAVs · Back up everything · Restore / import.**

### 12.4 📊 Funds

{{shot:my_funds|📊 Funds: your mutual funds from the CAS, fund check, monthly money, by person and fund house (sample entries)}}

- **Update from a new CAS:** download the free CAMS + KFintech Consolidated Account Statement (Detailed) from camsonline.com, pick the PDF and type its password. It is read **on your phone or Mac only**; the password is used once and not saved.
  A CAMS statement only lists folios registered with the email you asked with: ask once per email, or get one statement per PAN from MF Central.
- **Your mutual funds:** value, money put in, your return (XIRR) and what the same money would be in a NIFTY 50 index fund.
- **🔍 Fund check:** Gemini (or Groq) judges each fund: returns vs its category and NIFTY, expense ratio, manager, overlap, and says keep / watch / switch. Only fund names and % weights are sent, never ₹ amounts or folios.
- **Monthly money:** the SIP calendar, missed SIPs and how the month splits across the plan.
- **By person and fund house, Returns fund by fund, Tax:** FIFO gains and the ₹1.25 lakh yearly tax-free harvest per person.

### 12.5 🔁 Rebalance

{{shot:my_rebal|🔁 Rebalance: the exact orders for rebalance day (sample entries)}}

Type your stock money once. It shows the next rebalance dates (MID 10 B and MID 10 A + GROWTH 10), then **Orders to place**: sells first (frees the cash), then buys,
each with "have → target" shares and a Kite link. Holdings within 25% of their target are left alone. Tick each order you placed and press **Save ticked as trades**.
Place orders near the close (3:20–3:29 PM) on the buy day, like the paper portfolio.

### 12.6 📓 Diary

{{shot:my_diary|📓 Diary: why you bought or sold, review dates, and a score of your calls (sample entries)}}

Write why you bought, sold, watched or skipped a stock, how sure you were (1–5 ★), a review date, and an optional target and stop.
**Your score:** after 30 days a buy or "watching" note counts as right if the stock beat NIFTY 500 since; a sell or "not buying" note is right if it did worse.
Over time this shows whether your own ideas beat the system.

---

## 13. Market data

{{shot:more|Market data: top candidates, alerts today, FII/DII and the evening email's tables}}

Explore → **☰ Market data**.

- **Top candidates:** last evening's ranking (★ = a paper holding; 20D HIGH tag; above the 50-day ✓). Buys happen only on rebalance day, by the rules.
- **Alerts today:** the same alerts as Telegram, while the app is open.
- **FII / DII cash** history.
- **From the evening email:** paper portfolios vs NIFTY 500 and the MID 10 / GROWTH 10 checks (distance to exit, deals, promoter changes, notes).

---

## 14. The stock card (tap any stock)

{{drawer}}

Tap any stock anywhere (or search for it). Top to bottom:

1. **Header:** sector, which portfolios hold it, "you hold N", ★ watch, price and today's move.
2. **Chart:** 1D (5-minute candles with VWAP), 3M, 6M, 1Y, 2Y daily candles with volume, 50/200-day averages and the weekly SuperTrend line; RSI. Day range, VWAP, 52-week high, vs 200-day average. Live market depth when the market is open.
3. **🔍 Analysis (Gemini):** tap **Analyse**. A verdict (BUY / WATCH / AVOID, or HOLD / ADD / SELL if you own it), the business, results, valuation, chart, levels, news and deals, fit with MID 10 / GROWTH 10 / 💎 / 🏆, risks, a plan, and a **peers table** with 2–4 industry numbers taken only from earnings calls. Cached per stock per day.
4. **Your position** (if you own it) and **paper positions** with the exit line.
5. **Marks:** industry rank this week / 1 month / 3 months, ASM, price-band changes, results date, deals.
6. **⚖️ Verdict** with every check ✓ / ✗, the ↗ Improving signs, and the EPS↑P/E↓ numbers.
7. **🎙 Management guidance:** tone, outlook, guidance numbers and one thing to watch, from the latest earnings-call transcript (AI summary, link to read it).
8. **🧠 Superstar investors** holding it.
9. **Position size:** capital, risk per trade %, stop → how many shares, and what you lose if the stop hits. (MID 10 itself uses equal weights.)
10. **Price alerts**, and links to TradingView, Screener, NSE and the Kite chart.

{{img:gemini-analyse/mac_shilpamed.png|🔍 Analyse on the Mac (from 9 Dec, with a Gemini key)}}

---

## 15. Little marks next to a stock name

| Mark | Meaning |
|---|---|
| TV · SC | Open in TradingView · Screener |
| 🔴 | Serious bad news: a red-flag filing or headline (fraud, default, auditor quits...), or the AI filings check rated it badly (severity 3). Hover or tap to read it |
| 🟠 | Milder warning news: a bad filing of lower severity, a pledge, an insolvency case, or a negative headline |
| ⚠️ | Under exchange surveillance (ASM): higher margins, often 100% |
| ⛔ / 🔓 | Price band (circuit limit) cut / raised in the last 7 days |
| 📅 | Results board meeting in the next 14 days |
| 🔑 | Promoter buy/sale disclosure (last 30 days) or insider-trading filing (last 14 days) |
| 📦 | Bulk or block deal in the last 10 trading days |
| ↗ / ↗↗ | Improving (2 / 3+ signs) |
| 🏆 | Excellent business (strict bar) |
| 💎 / 🏛 / 💤 | Strong / Leader / strong business but underperforming |
| 🆕 | New listing, or added automatically to a list |
| ★ | On your watchlist, or a paper holding (in Market data) |

All marks come from free NSE public files. Info only; nothing trades on them.

---

## 16. The evening engine (what runs by itself)

Everything runs on GitHub Actions in the repo `nse-engine` (public, so Actions minutes are unlimited). Times are IST. GitHub sometimes starts a few minutes late; backups cover it.

| When | Job | What it makes |
|---|---|---|
| Weekdays 6:53 PM | **NSE engine** (main run) | Downloads NSE's end-of-day bhavcopy and index closes, fills yesterday's paper orders, values every portfolio, makes new lists on rebalance days, market monitor, alerts, all app files |
| Weekdays 8:37 PM | NSE engine (second run) | Same, then sends the **market email** |
| Weekdays 9:11 PM | NSE engine (backup) | Only if the earlier runs were skipped or NSE was late |
| Saturday 10:07 AM | Fundamentals refresh | Screener pages for the top momentum stocks and holdings |
| Every 3 hours + market hours | **Collector** | NSE announcements, corporate actions, board meetings, bulk/block deals; AI check of new filings (Gemini) |
| 11:33 AM, 2:27 PM | **Intraday emergency check** | 🚨 if a real-money stock falls 12%+ today or 20%+ in 3 days, or files a red flag |
| 8:45 AM, 6:45 PM (with backups) | **News brief email** | Financial + general news, FII/DII |
| 10:47 PM | **Management guidance** | Earnings-call summaries for the top ~150 strong stocks |
| Sunday 9:17 AM | **Smart money** | Big investors' and funds' quarterly holdings, SAST, deals |

**Inside one evening run (order):** update data → paper portfolios (MID 10, MID 10 B, GROWTH 10/20, MID+SMALL 20, MOMENTUM 20, QUALITY 10) → market monitor →
alerts → wealth plan → watch lists (IPOs, VCP, Top 150) → quality list → fund ratings → growth list → strong list → themes → patterns → badges →
tight setups → Nitin 9 → verdicts → improving → everyday brands → crash risk → app file (`state/live_app.json`) → sheets → email → Telegram.

**Start a run yourself:** GitHub → `nse-engine` → **Actions** → "NSE engine" (or "News brief email") → **Run workflow** (leave "force" unticked).

---

## 17. Emails

### 17.1 The market email (weekdays about 8:40 PM)

One email a day, under Gmail's 102 KB clip limit, with simple charts and colour on every table:
the market signal and breadth chart, the 🚀 MID 10 / GROWTH 10 holdings with exit distances, today's exit hits or rebalance orders, the stock check table
(results dates, deals, promoter changes), a scoreboard of all paper portfolios, 🐋 big deals, the weekly sector map and monthly scorecard, and the wealth section.

{{mac:email_daily|The market email (preview from 29 Nov; sections added since then use the same style)}}

{{mac:email_wealth|The wealth section of the email}}

### 17.2 News brief (8:45 AM and 6:45 PM)

**Part 1 – Markets:** Zee Business, CNBC, ET, Business Standard, Mint, filtered to what matters to you (your portfolios and watch list, NSE Ltd and new IPOs, your mutual funds, macro), overnight global cues and NSE filings for your stocks, plus FII/DII.
**Part 2 – General news:** India and world top stories. English only.

{{mac:email_news|News brief (preview from 1 Dec)}}

---

## 18. Telegram and WhatsApp

You have **two bots**:

**PORTFOLIO bot** (your money): MID 10 / GROWTH 10 rebalance lists and fills · 🛑 a holding within 5%, then 2%, of its exit line · SELL at Friday close ·
📅 results dates and the evening-before reminder · 🟢 promoter/big-investor buying and ⚠️ promoter selling or pledges · 💰 bulk/block deals in your stocks ·
🚨 mid-week emergencies · the market rule switching (breadth / gold) · crash and risk changes · wealth plan (gold crash rule, March check) · a message if a run fails.

**NEWS bot:** 🔴 bad company filings (AI check) on your stocks, and severe ones anywhere · 🧠 smart-money events · 🐋 big bulk/block deals of the day (₹100 Cr+, with how much of the FII figure they explain) ·
a digest after each news email · new 🎙 management guidance summaries · Nitin R and Manas Arora X posts · RedboxGlobal posts.

**Ask bot:** a separate Telegram bot you can ask "why is X in MID 10?" or "market mood?" (answers from the engine's files with Gemini).

**WhatsApp:** a copy of the key portfolio alerts and the news digest to your own WhatsApp through the free CallMeBot service (once its two secrets are set).

---

## 19. Google Sheets

The engine writes its 🚀 portfolio tabs (MID 10, MID 10 B, GROWTH 10, GROWTH 20, MID+SMALL 20, MOMENTUM 20, QUALITY 10), 🚨 MARKET MONITOR,
💰 WEALTH INPUT / PLAN, 🧠 SMART MONEY, ⭐ QUALITY LIST, 🌱 GROWTH LIST and others into the main NIFTY ML PRO sheet, and copies the portfolio tabs into your other two sheets every day.
It also writes NSE close/high/low/volume history into your ALL NSE STOCKS, HIGH, low and Volume tabs, and fills the CRASH ENGINE sheet's '🤖 VIX+Variance (auto)' tab.
Your own tabs are never touched. The app has replaced the sheets for daily use; the sheets stay as a record.

---

## 20. Every score explained (the logic)

| Score / flag | Range | Formula in short | Tested? |
|---|---|---|---|
| **Momentum rank** (MID 10 / GROWTH 10) | rank | avg z-score of (6-month return ÷ volatility) and (12-month return ÷ volatility) | ✅ the live rule |
| **RS rating** | 1–99 | 40% 3-month + 20% each 6-, 9-, 12-month return, ranked vs all stocks | Top 20 by RS lost to MID 10 (19.3 vs 26.6%/yr) |
| **Strength** | 0–100 | RS 50 + trend 20 + near 52-week high 20 + 1-month move 10 | Not tested (info) |
| **Rating** | 0–100 | 50% fundamentals + 50% technicals percentiles | Not tested (info) |
| **Verdict** | BUY / WATCH / AVOID | see 10.4 | Mild edge (+6.2% vs +3.0% over 3 months) |
| **↗ Improving** | ↗ / ↗↗ | 2 / 3+ of four turning-up signs | Not tested (info) |
| **💎 Strong** | pass/fail | all 8 business + trend tests | Business filters lost to momentum |
| **🏆 Excellent business** | pass/fail | strict ROCE, low debt, long profit growth (RPEL-like) | Lost (10.7%/yr strict) |
| **🚀 Multibagger** | 0–10 tests | see 9.1 | Not tested (info) |
| **🔥 Theme score** | 0–100 | 40% median RS + 30% above 50-day + 30% near high | Sector filter did not help |
| **📈 EPS↑P/E↓** | pass/near | 3 tests | No edge |
| **🎯 Tight / 🏹 Nitin** | setups | see 10.2–10.3 | Lost (paper only) |
| **Stress score** | 0–100 | 5 percentiles vs history | Describes, does not predict |
| **Breadth** | % | stocks above 200-day | ✅ the gold rule |
| **Breadth Ledger** | label | breadth readings | No edge |
| **Weekly SuperTrend** | line | ATR(10) × 3 on weekly bars | ✅ the exit |

**Words used everywhere:**
**TTM** = the last 12 months (four quarters). **EPS** = profit per share. **P/E** = price ÷ EPS. **PEG** = P/E ÷ growth. **ROCE** = profit before interest and tax ÷ money used in the business.
**Debt/equity** = borrowings ÷ shareholders' money. **50-/200-day average** = average close of the last 50/200 days. **52-week high** = the highest price in a year.
**Size rank** = rank by traded value (1 = most traded); 101–250 ≈ mid caps, 251–500 ≈ small caps. **Breadth** = how many stocks are going up together.
**Pivot** = the price that, if crossed, starts a breakout trade. **Backtest** = replaying a rule on past prices; "after tax" includes 20% short-term / 12.5% long-term tax and 0.3% costs per side.

---

## 21. The formulas, step by step, and why they work

This chapter gives the exact maths the engine uses (taken from its code), what each formula is meant to achieve, and **why** it is built that way.
Each "why" has two parts: the **idea** (published research or a well-known method) and **our proof** (the backtest on Indian stocks, after costs and tax).

### 21.1 The outcome you want, and the formula that aims at it

**What we want:** beat NIFTY 500 by a wide margin over years, without a fall much worse than the index's own falls.

**The whole system in one line:**

> **Return ≈ (stock picks that keep rising) − (costs and tax) − (damage from big falls)**
> Momentum ranking raises the first part. Monthly rebalancing, the 25% band and holding while in the top 20 keep the second part small. The breadth/gold rule and the SuperTrend exit limit the third part.

| Lever | Formula part | Basis (idea) | Our proof |
|---|---|---|---|
| Pick what is rising | Risk-adjusted momentum (21.2) | Jegadeesh & Titman (1993): winners of the last 3–12 months keep winning for months; NSE uses the same method for its NIFTY 200 Momentum 30 index | Calm Trend 21%/yr pre-tax vs NIFTY 500 11% (2015–2026) |
| Only healthy trends | Uptrend filter (21.3) | Trend-following (Weinstein Stage 2, Minervini trend template): buy stocks above rising averages | Without it the worst falls are much deeper |
| Avoid wild stocks | Volatility cut (21.3) | Low-volatility effect: the wildest stocks have the worst risk-adjusted returns | Smaller falls, same return |
| Middle-sized companies | Size rank 101–250 (21.4) | Mid caps are less researched (more room for momentum) but liquid enough to trade | Large 9.5%, mid 18.6%, small 20.2%, micro avoid; MID 10 best balance |
| Protect in bad markets | Breadth rule (21.6) | Market breadth (how many stocks rise together) weakens before and during bear markets | Worst fall −36% → −29% |
| Let winners run, cut losers | Weekly SuperTrend (21.5) | Volatility-based trailing exit (ATR): wide enough for normal swings, tight enough for trend breaks | 25.8%/yr vs 24.2% with a 20% trailing stop |
| Keep costs low | Hold while in top 20, 25% band (21.7) | Turnover costs and short-term tax eat momentum profits | +0.6 pt/yr, smaller fall |

### 21.2 Momentum score (how MID 10 and GROWTH 10 rank stocks)

For each eligible stock on the signal day:

1. **6-month return** R6 = price today ÷ price 126 trading days ago − 1
2. **12-month return** R12 = price today ÷ price 252 trading days ago − 1
3. **Volatility** σ = standard deviation of daily returns over 252 days × √252 (yearly)
4. **Risk-adjusted returns** A6 = R6 ÷ σ and A12 = R12 ÷ σ
5. **z-scores** among all eligible stocks: z(A) = (A − average of A) ÷ standard deviation of A
6. **Score** = ( z(A6) + z(A12) ) ÷ 2. Highest score = rank 1.

*Example:* stock X rose 40% in 6 months and 90% in 12 months with 35% volatility: A6 = 1.14, A12 = 2.57. If the averages are 0.40 and 0.80 with spreads 0.50 and 1.00, then z6 = 1.48, z12 = 1.77 and the score is 1.63, near the top.

**Why divide by volatility:** a stock that rose 50% smoothly is a better bet than one that rose 50% in wild jumps; dividing by σ rewards the smooth climber. **Why 6 and 12 months:** shorter windows (1 month) tend to reverse; longer ones (2+ years) fade. This is exactly NSE's own NIFTY Momentum index method.

**New IPOs** (6–12 months listed) have no 12-month history, so their score = (return since listing day 5, max 6 months) ÷ volatility since listing, put on the same scale as the regular 6-month z-score.

**GROWTH 10 twist:** take the top 50 by this score, move to the front those with TTM EPS +50% and TTM sales +30% on a year (and the latest 4 quarters' EPS also up), keeping momentum order inside each group, then pick the first 10. *Basis:* earnings growth is what usually drives the strongest momentum winners (O'Neil's "C and A" in CAN SLIM). *Proof:* 32–33%/yr vs 28.8% for MID 10 on the same 2018–now test.

### 21.3 The filters (which stocks can be ranked)

A stock is ranked only if **all** are true:

- price ≥ ₹50, at least 250 days of prices
- 20-day **median** traded value ≥ ₹5 Cr (median, so one huge day cannot fake liquidity)
- price > 200-day average **and** 50-day average > 200-day average (a healthy uptrend)
- price ≥ 0.75 × 52-week high (not broken down)
- σ ≤ the 90th percentile of σ among eligible stocks (drop the 10% wildest)
- promoter filter for new buys (holding down ≥ 1 point last quarter, or promoters net sold ≥ 1% in 90 days → skip)

**Basis:** the uptrend and near-high tests are the core of every trend-following screen; momentum works best on stocks already in an uptrend. *Proof:* removing the wildest 10% kept returns and cut the worst fall; promoter selling is a known warning sign in Indian small and mid caps.

### 21.4 Size rank

Size rank = rank of the 20-day median traded value among eligible stocks (1 = most traded). MID 10 uses ranks 101–250, GROWTH 10 uses 101–500.
*Basis:* traded value tracks company size and is what matters for buying and selling without moving the price. *Proof:* section 22 (large caps 9.5%/yr, mid 18.6%, mid+small 22.2% on the first test).

### 21.5 Weekly SuperTrend(10, 3), the exit

On **weekly** bars (Friday closes):

1. **True range** TR = the largest of (week high − week low), |week high − last week's close|, |week low − last week's close|
2. **ATR** = smoothed average of TR over 10 weeks (Wilder smoothing: ATR = ATR_prev + (TR − ATR_prev) ÷ 10)
3. **Middle** = (week high + week low) ÷ 2
4. **Upper band** = middle + 3 × ATR, **lower band** = middle − 3 × ATR. The lower band only moves up while the trend is up (it never loosens); the upper band only moves down while the trend is down.
5. The trend is **up** while the weekly close stays above the lower band. It turns **down** when a Friday close ends below it → SELL at that close.

*Example:* ATR = ₹40 and the week's middle = ₹1,000 → lower band = 1,000 − 120 = ₹880. If later weeks push the band to ₹950, it stays at ₹950 even if the next band works out lower. A Friday close at ₹940 = exit.

**Basis:** an ATR-based trailing stop adapts to each stock: a calm stock gets a tight line, a lively one a wider line, so normal wiggles do not shake you out. Weekly bars ignore daily noise. **Proof:** beat fixed stops of 5–10% (which won only 26–34% of trades) and the 15%/20% trailing stops.

### 21.6 Breadth and the gold rule

**Breadth** = 100 × (number of the 500 most-traded stocks closing above their own 200-day average) ÷ 500.
(Most-traded = rank by 20-day median traded value among stocks with 200+ days of prices and price ≥ ₹20.)

**Share in stocks** = 100% if breadth ≥ 40 · 50% if 25 ≤ breadth < 40 · 0% if breadth < 25. The rest is held in GOLDBEES.

**Basis:** when fewer than 40% of stocks are in long-term uptrends, the market is in a broad decline and momentum stocks often fall hardest; gold tends to hold up in those periods. **Proof:** with gold instead of cash 22.9%/yr vs 21.1%, same −29% worst fall, better in both halves; it beat "NIFTY below its 200-day average" everywhere.

### 21.7 How much of each stock (and the 25% band)

**Target per stock** = (money in that portfolio × share in stocks) ÷ 10.
On rebalance day, a stock that stays on the list is changed only if |current value − target| > 25% of the target.
*Example:* target ₹40,000. Holding worth ₹48,000 (20% over) → leave it. Holding worth ₹52,000 (30% over) → sell ₹12,000.
**Shares to buy** = target ÷ price, rounded down.
**Basis:** equal weights avoid betting too much on one name; the band avoids paying costs and short-term tax for small drifts. **Proof:** 26.5%/yr vs 25.9% with full re-weighting.

### 21.8 Two halves

Half A rebalances on trading day 1 and half B on trading day 11 of each month. Your stock money in MID 10 = ½ in A, ½ in B.
**Basis:** "timing luck": results depend on which day you rebalance; two dates average that luck out. **Proof:** worst fall −27% vs −32%, worst starting date 26.4% vs 23.6%/yr.

### 21.9 The scores in the app (info only)

| Score | Exact formula |
|---|---|
| **RS rating 1–99** | Raw = 0.4 × 3-month return + 0.2 × 6-month + 0.2 × 9-month + 0.2 × 12-month return (the IBD method: the latest quarter counts twice); RS = 1 + 98 × percentile rank among all stocks (new IPOs use the return since listing) |
| **Strength 0–100** | 50 × RS/99 + 5 × (number of: above 50-day, above 150-day, above 200-day, 200-day rising) + 20 × max(0, 1 + min(0, % from 52w high) ÷ 30) + 10 × (clamp(1-month %, −20, +30) + 20) ÷ 50 |
| **Rating 0–100** | 0.5 × fundamentals percentile + 0.5 × technicals percentile (weights in section 8.6) |
| **Theme score 0–100** | 0.4 × median RS of the group + 0.3 × % of its stocks above the 50-day + 0.3 × % within 10% of the 52-week high |
| **Stress score 0–100** | average of 5 percentiles (each vs its own history since 2005): NIFTY below its 200-day, NIFTY 20-day swings, US VIX, rupee 3-month move, emerging markets below their 200-day; then a 5-day average |
| **Graham value** | √(22.5 × EPS × book value per share) |
| **PEG** | P/E ÷ profit growth % (3-year, or TTM EPS growth in the multibagger test) |
| **Position size** | shares = (capital × risk %) ÷ (price − stop) |
| **XIRR (funds)** | the yearly rate r that makes Σ cash flow ÷ (1 + r)^(years since that flow) = 0, counting today's value as the last flow |

### 21.10 Planning an outcome: how much to invest

**Future value of a monthly SIP:** FV = P × [ (1 + i)ⁿ − 1 ] ÷ i × (1 + i)
where P = monthly amount, i = yearly return ÷ 12, n = number of months.

**Monthly amount needed for a goal:** P = Goal × i ÷ [ ((1 + i)ⁿ − 1) × (1 + i) ]

**Lump sum growth:** FV = amount × (1 + yearly return)^years.

*Example (round numbers):* ₹10,000 a month for 20 years at 12% a year (i = 1%, n = 240) ≈ ₹99.9 lakh. At 15% ≈ ₹1.52 crore. At 10% ≈ ₹76.6 lakh.

**Which return to assume:** use something well below the backtests. The backtests say 26–33%/yr for the stock systems and about 20%/yr for the whole-wealth plan, but real life adds slippage, missed days and periods that differ from the past. For planning, 12% for the whole plan and 15% for the stock part are cautious, sensible numbers; anything above is a bonus.

**Rule of 72:** money doubles in about 72 ÷ yearly return years (12% → 6 years, 18% → 4 years).

### 21.11 Why "after tax, both halves, with delisted stocks"

A rule is kept only if it wins in **2015–2020 and in 2021–now separately** (so one lucky period cannot carry it), **after** 0.3% costs per side and Indian capital-gains tax, and on a stock list that **includes companies later delisted** (leaving them out makes every rule look about 1 point a year better). Many attractive ideas pass on the full period but fail one half; those are the "lost" rows in section 22.

---

## 22. What was tested, what won, what lost

Every idea was tested on 2015 (or 2018) to now, after costs and tax, with delisted stocks, and had to win in **both halves** of the period without a deeper worst fall. Most lost.

### Kept (they won)

| Idea | Result |
|---|---|
| Momentum + uptrend + skip the wildest 10% (Calm Trend) | The base of everything |
| Mid caps only (size rank 101–250), 10 stocks | Best balance of return and fall (vs 5/8/12/15/20/30 stocks, vs small/large) |
| Breadth rule with gold (40% / 25%) | Worst fall −36% → −29%, same return |
| Weekly SuperTrend exit | 25.8%/yr vs 24.2% with the 20% trailing stop |
| IPOs allowed after 6 months | Small gain |
| Promoter filter | Small gain, avoids trouble |
| Two halves (day 1 and day 11) + 25% re-weight band | 26.6%/yr vs 25.9%, worst fall −27% vs −32% |
| GROWTH 10 (growers first inside the top 50) | 32–33%/yr since 2018 (weaker 2018–20) |
| Results-day 5% fall exit (GROWTH) | 33.6% vs 32.5%, both halves better |

### Lost (kept only as information, or dropped)

| Idea | Result |
|---|---|
| Large caps (any mix) | 11–12%/yr alone, 19–22% mixed; no lower fall |
| Fixed stop-losses 5–10%, trailing 15%, breakeven stops, partial profits, Minervini/Manas exits | 12–22%/yr vs 26.6% |
| Anti-chase (skip stocks far above the 20-week average) | 13–19% vs 21% |
| Quality / fundamentals filters (ROCE, Piotroski, EPS up 4 quarters, cheap P/E) | All lowered returns |
| Excellent business (RPEL-like), quality watchlist, strong-business-first | 10.7–29%, survivorship-flattered |
| VCP / early breakouts | Best 8.6%/yr |
| Sector leadership tilt | 19.6% vs 21.1% |
| Rising-rank (rank climbers) | 25.3% vs 25.5% |
| RS rating top 20 | 19.3% vs 26.6% |
| Order flow (F&O OI build-up, FII futures, PCR) | No gain |
| Big-investor / smart-money filter, index-list filter | No gain |
| ChartsMaze entry filters (accumulation, highest-volume day, results-soon delay) | 25–29% vs 29.2% (MID 10), 29.5–32% vs 32.6% (GROWTH 10) |
| Earnings recovery (low-quality turnarounds) | 20%/yr, 4% in 2018–20 |
| BTST, intraday gap trades, RSI(2), Manas-style intraday | Nothing after costs (best 0.7%/yr) |
| Tight setups book | 19.5%/yr, −35% |
| Nitin 9 swing book | Lost 8.1%/yr in the final test |
| Gold dip-timing | No gain: fixed Monday buy |
| Whole-wealth switching (trend, rotation, dry powder) | All lost to the fixed 40/35/10/15 split |
| Old CRASH ENGINE sheet signal | Worse than chance since 2017 |
| Volume expansion, delivery %, split/bonus first, buffer/vol-sizing/refill | None adopted |

**Advice that stands:** stop adding tests; review after 3–6 months of live results. Re-test earnings/news ideas when 3–6 months of the collector's data exist.

---

## 23. When something looks wrong

| You see | Why | Fix |
|---|---|---|
| 🔴 Not connected | No internet, or the Upstox token is missing or expired (it lasts 1 year) | Check the internet; else make a new Analytics Token, paste in ⚙︎ |
| Every 15 s | Upstox did not open the live feed (often too many screens open) | Nothing: prices still update, and the app keeps trying the live feed |
| "GitHub said 401" | GitHub token wrong or expired | New fine-grained read-only token on `nse-engine` |
| Evening data shows yesterday after 9:30 PM | The evening run was late or skipped | Wait for the 9:11 PM backup, or Actions → NSE engine → Run workflow |
| Charts empty | Outside market hours (1D), or no Upstox token | Pick 3M/1Y, or add the token |
| Analyse says limit reached | Gemini free tier is about 20 requests a day | Add the free Groq key as backup, or try tomorrow |
| No email | Run skipped, or the email went to the second Gmail | Check Actions, then Gmail's spam |
| A stock is on the list but you think it should not be | Promoter, IPO, liquidity or volatility filter | Telegram Ask bot: "why is X in MID 10?" |
| Data moved to a new phone | Device-only storage | 💰 Wealth → Back up everything, then Restore on the new device |

---

## 24. Keeping this manual up to date

This manual lives in the `live-app` repository as `manual/MANUAL.md`, with the pictures in `manual/img/`.
The web version is at https://pareshnayak2001-bit.github.io/live-app/manual/ and the PDF is `manual/Stock_System_Manual.pdf`.
When the app changes, ask Claude to "update the manual": it re-takes the screenshots and rebuilds the web page and the PDF.

*Info only, not investment advice. The rules are the mechanical result of backtests; past results do not promise future returns.*
