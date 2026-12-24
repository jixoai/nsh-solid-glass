# Tasks

- [x] Corner-shape audit: core style model, macOS `setCornerCurve`, web encode, Windows geometry (file:line evidence).
- [x] Corner-shape probe: circular vs continuous vs SVG superellipse reference, macOS + web screenshots.
- [x] Corner-shape fork prototype (`feat/corner-shape` branch), diff stat, cost table, upstream-PR sketch.
- [x] Progressive-blur page with layer-count / blur-max / direction controls and three scenarios.
- [x] Progressive-blur verification on web and macOS, frame cost at 5 and 12 layers.
- [x] Runtime pin + platform scope recorded in README/AGENTS; release check script and weekly follow-up.
- [x] HTML report with screenshots and plain-language commentary, served on a local private host, browser-verified. — Built at `.agents/reports/2026-12-24-native-gap-report/index.html` (with `img/`, `serve.sh`, `VERIFY.md`; evidence dir is gitignored). Served on `http://127.0.0.1:43241/` (`python3 -m http.server 43241 --bind 127.0.0.1`) and browser-verified with headless Chrome: HTTP 200 for the page and all 21 images, all `<img>` loaded (`naturalWidth > 0`), six sections present, full-page screenshot captured (`verify/report-full.png`). Server stopped after verification (port free); `serve.sh` reopens it. The old `a87da62` pre-0.10 findings were used as historical context alongside the current 0.11.0 truth.
