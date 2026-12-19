# Known Prototype Limitations & Recommended Next Steps

Honest inventory of current prototype quirks verified during Playwright QA:

1. **Simulated occupancy is deterministic dummy data:**
   - In `src/services/mockRegistrationService.ts`, tables `[2, 5, 11, 18, 27]` are hardcoded `'simulated-reserved'` and `[8, 22]` are `'simulated-hold'`. Replace with live backend records.
2. **Drawer does not yet block submission of missing required fields or `'reserved'` tables:**
   - Because this is a preview prototype, clicking **Preview Draft Receipt →** works even when some fields are empty, and `'simulated-reserved'` tables still show the **Register T-XX →** button. Enforce strict validation + disabled/conflict UX once real API rules are finalized.
3. **Drawer single-column polish not yet re-screenshotted:**
   - In the screenshot `docs/screenshots/08_drawer_open.jpg`, drawer inputs were 2-column and slightly clipped long placeholders. The code in `src/pages/RegisterPage.tsx` was immediately updated to full-width `grid-cols-1` and rebuilt cleanly, so live rendering has full-width inputs.
4. **Welcome veil timing on very slow software WebGL:**
   - On hardware GPUs, Three.js builds in ~80ms so the welcome veil shows cleanly for ~2.1s. On slow headless software WebGL (SwiftShader), initial scene build blocked the main thread for ~2s, consuming the timeout early. Consider starting the `2100ms` timer inside a callback triggered once `sceneReady` becomes `true`.
5. **Production-only `40T / 60T / 80T` toggle:**
   - The bottom-left capacity preset toggle is currently visible so reviewers can test dynamic ring expansion. In production, read capacity from the backend API and hide the manual toggle (or restrict it to admin preview mode).
6. **Bundle chunk size warning (`~646 kB` gzipped `~166 kB`):**
   - `Parliament3DViewport` is already lazy-loaded via `React.lazy` so initial page shell loads fast, though Vite logs a >500kB chunk warning because `three` sits in that lazy chunk. Optional: split `three` into a `manualChunks` vendor chunk in `vite.config.ts`.
7. **Live seat updates (optional enhancement):**
   - Add WebSocket / SSE / polling (e.g., every 10–15s) to refresh `tables` statuses live as other teams register.
8. **Standalone `←` Back button:**
   - Inside this standalone repo, the top-left `←` button navigates to `/` (the registration page itself). Once mounted back inside the main YDS site under `<Route path="/register" />`, it returns visitors to the homepage.

## Visual QA Screenshots Included in This Branch
- `docs/screenshots/01_wide_loksabha_40.jpg` — Wide establishing 40T Lok Sabha emerald chamber
- `docs/screenshots/05_joint_sitting.jpg` — Bicameral emerald/crimson Joint Sitting floor split
- `docs/screenshots/06_rajya_sabha.jpg` — Full crimson Rajya Sabha damask chamber
- `docs/screenshots/07_wide_80_tables.jpg` — Dynamic 80T expansion (10 wedges × 8 rings)
- `docs/screenshots/02_delegate_pov_T12.jpg` — Delegate Eye-Level POV from `T-12`
- `docs/screenshots/04_dais_closeup.jpg` — Dais view looking south across curved benches
- `docs/screenshots/08_drawer_open.jpg` — Open dark-glass registration drawer beside live 3D bench
- `docs/screenshots/09_mobile_375.jpg` — Mobile `375×812` portrait layout (zero pill overlap, zero overflow)
