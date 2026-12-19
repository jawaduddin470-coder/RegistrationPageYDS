# YDS 2027 — Interactive 3D Parliament Registration Page

Standalone frontend extract of **only** the `/register` experience for **Youth Democratic Summit 2027** (28, 29 and 30 January 2027).

> **Frontend UI only.** No backend server, database, authentication, API keys, `localStorage`, or `sessionStorage` are included. All table states and submissions run through a replaceable in-memory mock adapter (`src/services/mockRegistrationService.ts`).

## What Is Included
- Full-bleed `100vw × 100dvh` **interactive 3D Indian Parliament rotunda** (Three.js + OrbitControls + procedural PBR canvas textures) — no site header, no footer, no neon theme.
- Brief ceremonial welcome veil (`"Welcome to the registration system of YDS 2027"`) that fades into the live chamber and respects `prefers-reduced-motion`.
- Live 3D-projected floating `T01`..`TXX` selector pills anchored above every curved mahogany horseshoe bench (click any bench or pill to glide to **Delegate Eye-Level POV** looking toward the Speaker's Dais).
- Three heritage interior themes: **Lok Sabha (`LS`)** emerald damask, **Joint Sitting (`JS`)** bicameral emerald/crimson split down the central brass aisle, and **Rajya Sabha (`RS`)** crimson damask.
- Dynamic non-hardcoded capacity expansion (`40T` baseline → `60T` → `80T`+, keeping `3 Lok Sabha + 2 Rajya Sabha` seats per team).
- Sliding dark-glass 3-step registration drawer (`01 Team` → `02 Chairs (0/5)` → `03 Review` → mock receipt) powered by `REGISTRATION_FORM_SCHEMA`.
- Accessible 2D concentric floor fallback (`BicameralChamberFloor`) if WebGL is unavailable or toggled.

## What Is Intentionally Excluded
- All other YDS 2027 website pages (homepage, structure, tables, agenda, committee, archive, design system).
- Site navbar, footer, homepage `CinematicIntro`, team photos, and discovery/reference files.
- Backend APIs, authentication, database schema/migrations, or persistent browser storage.

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:5173/`.

## Typecheck & Production Build
```bash
npm run typecheck
npm run build
```

## Full Animation Concept & Vibe-Coding Agent Handoff
Switch to the companion documentation branch **`docs/agent-handoff-and-animation`** for:
- Complete vibe-coding AI agent onboarding guide (`docs/00_START_HERE_AGENT_GUIDE.md`)
- 3D architecture, animation idea, polar math & lighting blueprint (`docs/01_ANIMATION_AND_3D_DESIGN.md`)
- File map, data-flow diagram & capacity scaling math (`docs/02_ARCHITECTURE_AND_FILE_MAP.md`)
- Backend integration contract & `IRegistrationService` replacement guide (`docs/03_BACKEND_INTEGRATION_CONTRACT.md`)
- Confirmed vs. pending YDS 2027 requirements (`docs/04_CONFIRMED_VS_PENDING.md`)
- Known prototype limitations & next polish items (`docs/05_KNOWN_GAPS_AND_NEXT_STEPS.md`)
- Visual preview screenshots (`docs/screenshots/`)
