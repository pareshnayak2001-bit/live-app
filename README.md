# Live market (app)

A small installable web app: live NSE prices straight from Upstox, live market breadth, and the MID 10 holdings
against their exit levels. It has no server. Your Upstox token and GitHub token are typed into the app's ⚙︎
settings and stay only on that device. This repository holds only the app's code (no data, no tokens).

Source of truth: `live/app/` in the private nse-engine repository; the data file is `state/live_app.json` there.


## MarketDesk V2 preview

The redesigned V2 workspace is published separately from the original V1 app:

- [Open MarketDesk V2](https://pareshnayak2001-bit.github.io/live-app/v2/)
- V2 source and development foundation: [nse-engine-v2](https://github.com/pareshnayak2001-bit/nse-engine-v2)

## Charts

`charts/` is a separate charting app (PARESH's replacement for TradingView): https://pareshnayak2001-bit.github.io/live-app/charts/

- Candles and prices come straight from Upstox, with the token already saved by the Live market app in the same browser. No server.
- `ta.js` indicator maths, `smartedge.js` Smart Edge PRO v2 (from the Pine script), `studies.js` indicators (with the volume pane) and drawing tools, `lists.js` the ready-made lists (same rules as the Live market app; change both together), `info.js` the Key info and Checklist tabs (evening engine files plus the live price; missing data shows as "no data", never as a pass), `app.js` the app.
- The status table (`statHtml` in `app.js`) shows the Smart Edge PRO readings beside the candles; RELIANCE on 30 Dec 2026 matched PARESH's TradingView table on every shared number.
- The Live market app's "Full chart" button opens it in its own window on a computer (✕ closes only the chart) and in the same window on a phone (‹ goes back to the same stock).
- Chart library: KLineChart 10.1.2 (Apache-2.0, `charts/vendor/`). After changing any file, bump the cache name in `charts/sw.js`.
