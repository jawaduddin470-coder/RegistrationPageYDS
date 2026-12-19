# Start Here — AI Coding Agent & Lead Developer Handoff Guide

Welcome! This repository (`RegistrationPageYDS`) contains **only** the standalone interactive **3D Parliament Registration Page** extracted from the **Youth Democratic Summit 2027 (YDS 2027)** frontend portal.

If you are an AI coding agent working in a vibe-coding platform for the main developer, read this file first before modifying code or wiring the backend.

## 1. Mission & Scope
- **What this repo IS:** The complete, working, responsive **frontend UI & 3D interaction layer** for YDS 2027 table registration (`React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Three.js`).
- **What this repo IS NOT:** It does **not** include the rest of the YDS website (homepage, committees, bills, archive, header, footer) and it does **not** include any backend, database, authentication, or persistent browser storage (`localStorage` / `sessionStorage` / cookies / IndexedDB are intentionally unused).
- **Division of responsibility:**
  - Frontend UI/UX (this repo): 3D chamber visuals, curved bench geometry, camera choreography, responsive floating glass chrome, 2D fallback map, and multi-step registration drawer.
  - Main developer / backend (next step): Replace `MockRegistrationService` with real API/database persistence, real seat-locking / conflict prevention, auth/admin dashboard, and final required registration fields.

## 2. Hard Design & Product Guardrails
Preserve these constraints unless the project owner explicitly overrides them:
1. **Full-bleed canvas experience:** The registration route renders `100vw × 100dvh` with **no site navbar, no footer, no boxed card container, and no marketing paragraphs**.
2. **Heritage Indian Parliament aesthetic — ZERO neon:** Keep the warm realistic palette (sandstone, honey mahogany, antique brass/Sengol gold `#C69B4B`, deep hunter emerald `#0F5132`, heritage crimson `#7A1C24`, parchment ivory `#F7F2E7`, deep navy `#0E1A2B` for dark glass pills).
3. **40 tables is NOT a hard limit:** `40` tables (`200` seats) is the initial planning baseline. Both the 3D wedge layout and 2D floor layout dynamically expand to `60`, `80`, or arbitrary counts.
4. **Confirmed per-table composition:** `5` seats per table = **`3 Lok Sabha MPs` + `2 Rajya Sabha MPs`** (unless the organising committee formally changes it).
5. **Honest submission messaging:** Never claim a registration is saved or permanently reserved until a real backend transaction succeeds. Update the drawer's disclosure banner only after real API persistence is wired.
6. **Accessibility:** Keep `prefers-reduced-motion` instant snaps, `Escape` handling, keyboard-focusable table pills, and the 2D `BicameralChamberFloor` fallback.

## 3. Reading Order for Agents
1. `docs/01_ANIMATION_AND_3D_DESIGN.md` — Creative inspiration, welcome veil, Three.js geometry, textures, lighting, floating `T01`..`TXX` projection math, and Delegate POV camera choreography.
2. `docs/02_ARCHITECTURE_AND_FILE_MAP.md` — Complete file-by-file dependency map, data flow diagram, and scaling formulas.
3. `docs/03_BACKEND_INTEGRATION_CONTRACT.md` — Exact `IRegistrationService` contract, recommended database fields, concurrency considerations, and how to mount `/register` back inside the main YDS site.
4. `docs/04_CONFIRMED_VS_PENDING.md` — Confirmed YDS 2027 facts vs. pending items (do not invent missing data).
5. `docs/05_KNOWN_GAPS_AND_NEXT_STEPS.md` — Known prototype limitations and recommended polish tasks.
6. `docs/screenshots/` — Visual snapshots across desktop, Joint Sitting, Rajya Sabha, 80-table expansion, Delegate POV, open registration drawer, and 375px mobile.

## 4. Quick Commands
```bash
npm install
npm run dev        # Starts Vite dev server at http://localhost:5173
npm run typecheck  # tsc -b --noEmit
npm run build      # Production build into dist/
```

## 5. First Integration Prompt (Copy/Paste Ready)
> "Read `docs/00_START_HERE_AGENT_GUIDE.md` through `docs/05_KNOWN_GAPS_AND_NEXT_STEPS.md`. Keep the full-bleed 3D Parliament UI, zero-neon heritage palette, welcome veil, floating `T-XX` pills, and `3 LS + 2 RS` structure intact. Implement a real adapter satisfying `IRegistrationService` in `src/services/registrationService.ts` and swap it in `src/services/index.ts`, adding real error/conflict states inside `src/pages/RegisterPage.tsx` without breaking the 2D fallback."
