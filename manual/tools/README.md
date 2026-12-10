# Rebuilding the manual

1. Screenshots (Playwright, no tokens needed): the scripts serve the app from a local `live-app` checkout and the evening
   files from a local `nse-engine` checkout (`APP` / `ENG` paths in `lib.js`), answer Upstox price calls with the last
   evening close, and seed a few clearly-sample trades/funds (`sample.js`). The clock is set to 9 PM IST after the
   evening data date, so screens show "Market closed".
   ```
   node cap.js mac ; node cap.js phone          # every tab, list and My money screen  -> out/
   node extra.js mac ; node extra.js phone      # settings, detail view, hidden lists, Risk drawers
   node drawer.js mac SONACOMS ; node drawer.js phone SONACOMS   # the stock card
   SHOW_NAV=1 node vp.js                        # phone first screen with the bottom bar
   node render_email.js                         # email previews from the project files
   ```
2. Build: `python3 manual/tools/build.py <shots>/out /mnt/project-files` writes `manual/img/`, `manual/index.html`
   and `manual/Stock_System_Manual.pdf`. Text lives in `manual/MANUAL.md` (tokens explained at the top of build.py).
