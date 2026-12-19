# YDS 2027 — Interactive 3D Parliament Registration Page

A standalone, full-bleed **`100vw × 100dvh`** React + Three.js registration experience extracted from **Youth Democratic Summit 2027 (YDS 2027)** (`28, 29 and 30 January 2027`).

This repository contains **only** the registration page, its interactive 3D Parliament chamber, its 2D fallback map, its configurable form schema, and its replaceable in-memory mock service layer. All other YDS website pages, navigation chrome, team photos, and backend services are intentionally excluded.

> **Frontend UI only.** There is **no backend server, database, authentication, API integration, `localStorage`, `sessionStorage`, cookie, or IndexedDB persistence** in this repo. All availability statuses and simulated submissions live purely in ephemeral browser memory and reset on refresh.

---

## Table of Contents
1. [Quick Start](#1-quick-start)
2. [Tech Stack & Dependencies](#2-tech-stack--dependencies)
3. [Visual Identity, Palette & Typography](#3-visual-identity-palette--typography)
4. [Creative Concept & Animation Architecture](#4-creative-concept--animation-architecture)
5. [3D Parliament Geometry & Rendering Techniques](#5-3d-parliament-geometry--rendering-techniques)
6. [Procedural Canvas PBR Textures (Zero External 3D Assets)](#6-procedural-canvas-pbr-textures-zero-external-3d-assets)
7. [Interactive Controls, Themes & Dynamic Scaling](#7-interactive-controls-themes--dynamic-scaling)
8. [Registration Drawer & 2D Fallback](#8-registration-drawer--2d-fallback)
9. [Project Structure & Data Flow](#9-project-structure--data-flow)
10. [Backend Integration Guide (`IRegistrationService`)](#10-backend-integration-guide-iregistrationservice)
11. [Confirmed vs. Pending Requirements](#11-confirmed-vs-pending-requirements)
12. [Accessibility, Performance & Browser Support](#12-accessibility-performance--browser-support)
13. [Known Prototype Limitations](#13-known-prototype-limitations)
14. [Companion Documentation Branch](#14-companion-documentation-branch)

---

## 1. Quick Start

### Prerequisites
- Node.js `18+` and `npm`
- Any modern browser with WebGL enabled (falls back cleanly to the interactive 2D chamber map if WebGL is unavailable)

### Commands
```bash
npm install
npm run dev        # Local Vite dev server at http://localhost:5173
npm run typecheck  # Strict TypeScript check (tsc -b --noEmit)
npm run build      # TypeScript compile + Vite production bundle into dist/
npm run preview    # Serve production dist/ locally
```

---

## 2. Tech Stack & Dependencies

### Runtime Packages
| Package | Version | Exact Role in This Page |
|---|---|---|
| `react` / `react-dom` | `^18.3.1` | UI component tree, refs, ephemeral in-memory state, `React.lazy` / `Suspense` code-splitting of the 3D viewport |
| `react-router-dom` | `^6.28.0` | Standalone routing (`/` and `/register`), `?table=T-XX` deep-link query parsing, and top-left `←` `<Link to="/">` |
| `three` | `^0.187.0` | Entire procedural 3D Parliament scene graph, `ExtrudeGeometry` curved benches, `OrbitControls`, `RoomEnvironment` PMREM reflections, `PCFSoftShadowMap`, `Raycaster` bench picking, and `vector.project(camera)` screen projection |
| `framer-motion` | `^11.15.0` | Ceremonial welcome veil fade/draw animations, sliding dark-glass registration drawer transition, and `<MotionConfig reducedMotion="user">` |
| `lucide-react` | `^0.475.0` | Crisp minimal UI icons inside corner glass pills, 2D blueprint toolbar, and drawer stages |
| `clsx` + `tailwind-merge` | `^2.1.1` / `^2.6.0` | Class composition helper (`src/lib/cn.ts`) aware of custom YDS Tailwind tokens |

### Dev & Build Tooling
| Tool | Version | Purpose |
|---|---|---|
| `vite` + `@vitejs/plugin-react` | `^6.1.0` / `^4.3.4` | Fast dev server with HMR and ES2020 production bundling |
| `typescript` | `^5.7.3` | Strict mode (`strict: true`, `noUnusedLocals`, `noUnusedParameters`, `isolatedModules`) |
| `tailwindcss` + `postcss` + `autoprefixer` | `^3.4.17` / `^8.4.49` / `^10.4.20` | Utility styling mapped to RGB CSS custom properties in `src/styles/tokens.css` |
| `@types/three`, `@types/react`, `@types/react-dom` | `^0.187.0` / `^18.3.x` | Complete static typing across Three.js and React |

### External Resources Loaded at Runtime
- **Google Fonts** (`index.html`): `Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`.
- **No external 3D models (`.glb`/`.gltf`), no external HDRIs, no CDN textures, and no video files.** Only one local emblem (`public/assets/yds-crest.png`) and `public/favicon.svg` are bundled.

---

## 3. Visual Identity, Palette & Typography

The design follows the **Sovereign Editorial & Living Bicameral Chamber** heritage identity — **strictly zero neon, zero sci-fi glow, zero generic dark-tech gradients**.

### Palette Tokens (`src/styles/tokens.css`)
| Token | Hex | Where It Appears |
|---|---|---|
| Parchment Ivory | `#F7F2E7` | Primary UI text on dark glass, crisp document accents, 2D map backdrop |
| Deep Chamber Navy | `#0E1A2B` | Translucent floating `T01`..`TXX` pills, sliding registration drawer, 2D Dais |
| Lok Sabha Emerald | `#0F5132` | Lok Sabha carpet weave, 3 LS chairs per bench, `Available` dot, `LS` theme |
| Rajya Sabha Crimson | `#7A1C24` | Rajya Sabha carpet weave, 2 RS oxblood chairs per bench, `RS` theme |
| Burnished Sengol Gold | `#C69B4B` | Brass stair-nosing, central aisle strips, ceremonial Sengol, selected table inlay, primary CTAs |

### 3D Interior Material Palette
- **Varnished honey mahogany** (`#7e4319` / `#b26a30`) for curved desktops, raised-panel wainscoting, Clerks' Table, and carved throne alcove.
- **Warm ashlar sandstone** (`#dfd0b3` tinted warm `0xc1a47b`) for the fluted Corinthian columns and upper rotunda walls.
- **Deep hunter emerald & royal crimson floral damask carpets** (`[15, 53, 35]` and `[88, 22, 30]`) woven with antique gold medallions.
- **Green veined marble** plinth under the Speaker's Desk.

### Typography
- **Display headings (`font-display`):** `Cormorant Garamond` — welcome veil headline, `YDS PARLIAMENT` pill title, drawer table header.
- **UI & body (`font-sans`):** `Plus Jakarta Sans` — drawer fields, instructions, helper text.
- **Parliamentary codes & numbers (`font-mono`):** `JetBrains Mono` — `T01`..`TXX` pills, `R01 · 3 LS / 2 RS`, legend, camera controls, seat badges (`LS-01..03`, `RS-01..02`), mock receipt IDs.

---

## 4. Creative Concept & Animation Architecture

The UX adapts the spatial clarity of **IMAX cinema and stadium 3D seat-booking apps** into a realistic Indian Parliament chamber:

1. **No Header, No Footer, No Boxed Card:** The registration screen uses `fixed inset-0 h-[100dvh] w-screen overflow-hidden` so the chamber fills the entire viewport edge to edge, keeping 95%+ of the screen focused on the Parliament itself.
2. **Ceremonial Welcome Veil (`RegisterPage.tsx`):**
   - Renders immediately over the live loading 3D scene on a dark umber radial gradient.
   - Animates in sequence via Framer Motion: **YDS Crest** (`0.55s` fade + scale `0.9 → 1.0`) → **antique gold hairline** (`scaleX: 0 → 1`) → **Cormorant Garamond title** (*"Welcome to the registration system of YDS 2027"*) → **skip hint**.
   - Auto-fades cleanly after `2100ms` (`0.7s`, cubic-bezier `[0.22, 1, 0.36, 1]`). Click/tap anywhere or press `Enter`, `Space`, or `Escape` to skip instantly. Completely skipped on load when `prefers-reduced-motion: reduce` is enabled.
3. **Smooth Camera Fly-Ins & Delegate Eye-Level POV (`Parliament3DViewport.tsx`):**
   - Clicking any curved mahogany bench (via Three.js `Raycaster`) or any floating `TXX` pill smoothly interpolates the camera behind that bench (`camera.position.lerp(pos, 0.085)`, `controls.target.lerp(target, 0.095)`) looking straight over the desk papers, microphone, and **Table Officers' Table** toward the **Speaker's Dais**.
   - Any manual drag/wheel (`OrbitControls` `start` event) cancels auto-flight immediately so the user always controls the camera.
   - Reduced-motion users snap straight to the destination with zero lerp.
4. **Zero-Re-Render Floating `T01`..`TXX` Pills:**
   - Calling React `setState` on 40–80 projected coordinates every animation frame causes jank.
   - Instead, each bench stores a world-space `labelAnchor: THREE.Vector3` floating `1.18m` above its curved desktop. Inside the `requestAnimationFrame` loop, a single pre-allocated `THREE.Vector3` runs `.project(camera)` and updates each DOM button's `style.transform = translate3d(x, y, 0) translate(-50%, -50%) scale(s)` and `opacity` directly.
   - Pills behind the camera, near viewport edges, or closer than `3.4m` to the lens (unless selected) automatically hide so POV sightlines remain unobstructed.
5. **Sliding Dark-Glass Registration Drawer:**
   - Remains closed on entry and slides in from the right (`x: '100%' → 0`, `0.32s`) only when clicking **`Register T-XX →`**. On desktop, your chosen 3D bench view stays visible live right beside the drawer.

---

## 5. 3D Parliament Geometry & Rendering Techniques

### Polar Coordinate Convention (`src/components/chamber3d/parliament3DLayout.ts`)
- Origin `(0, 0, 0)` sits at the floor center of the circular rotunda.
- Polar angle `phi` is measured from **South (`+Z` = `0`)**:
  - `x = r * sin(phi)`
  - `z = r * cos(phi)`
  - `phi < 0` → **West Wing** (`-X`), `phi > 0` → **East Wing** (`+X`).
- Benches wrap from `|phi| = 0.11 rad` (~`6°`, leaving the central South carpeted aisle) to `|phi| = 1.98 rad` (~`113°`, sweeping around the Clerks' Table to flank the Dais).

### True Curved Horseshoe Benches (`src/components/chamber3d/buildParliamentScene.ts`)
- Each bench is extruded as a true curved circular arc (not a flat rotated rectangle):
  1. Build a 2D `THREE.Shape` in XY with `sx = r * sin(phi)`, `sy = r * cos(phi)`.
  2. Extrude along `+Z` by `height` (with optional beveled overhangs for tabletops).
  3. Rotate `+Math.PI / 2` around `X`, mapping `(sx, sy, sz) → (sx, -sz, sy)` = exact world `(x, y, z)`.
  4. Translate up by `yBottom + height` so every bench and stepped terrace sits flush with zero gaps or z-fighting.
- Bench craft details:
  - Raised-panel modesty front, overhanging beveled honey-mahogany desktop, scrolled end-cheeks, antique brass inner inlay rail (brightens warm gold on hover/select), subtle floor rim highlight, dossier paper stacks, slender gooseneck microphones, and radial baked-AO floor contact shadows.
  - **5 sculpted wingback armchairs per curved bench**: first **3** upholstered in deep hunter emerald leather (**Lok Sabha**), remaining **2** in muted oxblood-burgundy leather (**Rajya Sabha**), each rotated strictly toward `(0, daisCenterZ)`.
- **Central Table Officers' / Clerks' Table**: square carved mahogany pedestal table with green leather blotter, gold border trim, stacks of papers, twin glowing brass banker's lamps, and 5 officers' chairs (2 West, 2 East, 1 North).
- **North Apex Speaker's Dais**: 3 curved stepped damask risers with brass nosing, green marble plinth, Speaker's mahogany desk with twin glowing banker's lamps, high-backed emerald throne, standing ceremonial **gold Sengol**, **YDS Crest gold-framed medallion**, twin flanking Deputy/Clerk desks, tricolor flags, and double-tier potted ornamental parlour palms.
- **Rotunda Enclosure**: lower raised-panel mahogany wainscoting, upper fluted sandstone wall, double-tier cantilevered mezzanine balconies wrapping to the Dais pilasters with miniature curved emerald gallery seating bands, 16 fluted Corinthian columns with brass capitals, glowing twin-globe wall sconces, coffered dome ribs, and soft ivory oculus skylight.

### Seamless World-XZ Carpet UVs
Because `ExtrudeGeometry` outputs raw meter UVs while `CircleGeometry` outputs `[0..1]`, all flat horizontal floors, stepped horseshoe risers, and Dais steps normalize top UVs to world XZ:
```ts
u = x / (2 * wallRadius) + 0.5;
v = z / (2 * wallRadius) + 0.5;
```
with `repeat.set(17, 17)` so the gold floral damask pattern runs continuously across every tier without seam jumps.

### Lighting & Tone Mapping Grade
- `THREE.ACESFilmicToneMapping` with **`toneMappingExposure = 1.04`** (prevents white specular blowout on varnished mahogany tops).
- `PMREMGenerator` environment built from Three.js `RoomEnvironment` (`environmentIntensity = 0.52`).
- Warm hemisphere bounce (`#ffedd0` sky / `#2c1a0c` ground, `0.72`).
- Angled warm directional key light (`#ffe0ad`, `1.48`) casting `2048 × 2048` `PCFSoftShadowMap` shadows.
- North counter-fill directional light (`#ffd79e`, `0.72`), focused Speaker's Dais `SpotLight`, and alternating warm perimeter `PointLight` + additive `sconceGlowMap` halos along the columns.

---

## 6. Procedural Canvas PBR Textures (Zero External 3D Assets)

Every material is generated deterministically at runtime in `src/components/chamber3d/parliamentTextures.ts` using offscreen HTML5 `<canvas>` (`512×512` / `256×256` / `128×128`), `anisotropy = 8`, and proper `SRGBColorSpace` vs. `NoColorSpace` tagging for bump/alpha maps:

- **Honey mahogany & raised-panel wainscoting** (albedo + bump: wood grain waves, dark pores, amber lacquer streaks, carved recessed molding frames).
- **Royal emerald & royal crimson floral damask carpets** (albedo + bump: 16,000 woven wool micro-specks + staggered 8-petal gold lotus rosettes + diamond filigree trellis).
- **Ashlar sandstone masonry** (albedo + bump: staggered ochre/ivory blocks + recessed mortar joints).
- **Green veined marble** (for the Speaker's Desk plinth).
- **Classical arched jali/baluster alpha map**, **printed dossier paper sheet**, **heritage tricolor flag**, **radial warm sconce/lamp halo sprite**, and **soft radial AO ground decal**.

All geometries, materials, textures, PMREM targets, and renderers are explicitly `.dispose()`d on unmount or capacity rebuild.

---

## 7. Interactive Controls, Themes & Dynamic Scaling

### Floating Glass Chrome (`Parliament3DViewport.tsx`)
- **Top-left pill:** `←` back link · YDS Crest · `YDS PARLIAMENT` (`YDS 2027` on narrow mobile so nothing overlaps) · live open-count preview indicator.
- **Top-right pill:** Status legend (`Available` emerald · `Selected` gold · `Demo` slate · `Hold` amber) + instant interior theme switcher:
  - **`LS` — Lok Sabha Floor:** Full royal emerald floral damask chamber.
  - **`JS` — Joint Sitting Split:** West half emerald damask / East half crimson damask cleanly split straight down the central brass aisle using `DoubleSide` floor overlays (zero scene rebuild).
  - **`RS` — Rajya Sabha Floor:** Full royal crimson floral damask chamber.
- **Bottom-left pill:** `[+]` / `[−]` zoom · `Wide` · `Top View` · `Seat POV` · `Reset` · `40T / 60T / 80T` scale presets · `2D` map toggle.
- **Bottom-right pill (when a table is selected):** `T-XX · R0X · 3 LS / 2 RS` + **`Register T-XX →`** button that opens the sliding drawer.

### Adaptive Portrait Mobile FOV
`PerspectiveCamera.fov` adjusts dynamically on mount and `ResizeObserver`:
- `aspect < 0.9` (portrait phones like `375×812`): **`74°`** (keeps benches, Clerks' Table, and Speaker's Dais visible together).
- `0.9 <= aspect < 1.25` (tablet/square): **`64°`**.
- `aspect >= 1.25` (desktop): **`58°`**.

### Dynamic Non-Hardcoded Capacity Expansion
`40` tables is an initial planning baseline — **not a fixed maximum**. Both `wallRadius`, `wallHeight`, and camera presets scale automatically with `maxOuterRadius / 16.0`:

| Preset | Wedges (`West + East`) | Stepped Rings | Tables | Total Seats (`×5`) | LS (`×3`) | RS (`×2`) |
|---|---|---|---|---|---|---|
| `40T` (baseline) | `4 + 4 = 8` | `5` | `40` | `200` | `120` | `80` |
| `60T` (expanded) | `5 + 5 = 10` | `6` | `60` | `300` | `180` | `120` |
| `80T` (assembly) | `5 + 5 = 10` | `8` | `80` | `400` | `240` | `160` |
| Any `N > 84` | `6 + 6 = 12` | `ceil(N / 12)` | `N` | `5N` | `3N` | `2N` |

The 3D scene rebuilds cleanly on `[tables.length]` **after** the async `registrationService.listTables(configuredTables)` resolves, guaranteeing 3D geometry always matches loaded table records.

---

## 8. Registration Drawer & 2D Fallback

### 3-Stage Glass Drawer (`src/pages/RegisterPage.tsx`)
Generated entirely from declarative config (`src/data/registrationSchema.ts`) in full-width single-column inputs (`grid-cols-1`) for readable labels and placeholders:
1. **`01 Team`** — Delegation name, proposed party/bloc (optional), ideology, primary lead name, policy agenda brief.
2. **`02 Chairs (0/5)`** — Seat pills `LS-01`, `LS-02`, `LS-03`, `RS-01`, `RS-02` with house color coding and completion checkmarks; full name, college, email, phone, academic year, branch per delegate.
3. **`03 Review`** — Delegation summary, seat roster, and **`Simulate Submission →` / `Preview Draft Receipt →`** returning an in-memory mock receipt (`YDS27-SIM-*`).

### Accessible 2D Floor Fallback (`src/components/chamber/`)
Automatically shown if WebGL context creation fails, or manually via the **`2D`** pill:
- Desktop/Tablet: zoom/pan concentric semi-elliptical SVG floor with `SengolPresidingDais`, `TableDeskNode` (visualizing 3 emerald LS + 2 crimson RS chairs per bench), wing filters, ring navigation, and keyboard list view.
- Mobile: dedicated tactile ring-and-wing card stacks.

---

## 9. Project Structure & Data Flow

```text
RegistrationPageYDS/
├── index.html                                    # Fonts & standalone metadata
├── package.json                                  # Minimal registration-only deps
├── tailwind.config.ts                            # YDS RGB token & font bindings
├── postcss.config.js / vite.config.ts / tsconfig*.json
├── public/
│   ├── favicon.svg
│   └── assets/yds-crest.png                      # Only raster asset used
└── src/
    ├── main.tsx                                  # React root mount
    ├── App.tsx                                   # Standalone router (<RegisterPage /> only)
    ├── index.css                                 # Tailwind base + token import
    ├── styles/tokens.css                         # Color, radius, shadow & motion CSS tokens
    ├── data/
    │   ├── index.ts
    │   ├── summitConfig.ts                       # Confirmed YDS 2027 dates & 3 LS + 2 RS baseline
    │   └── registrationSchema.ts                 # Configurable team/member form fields & scale presets
    ├── lib/
    │   ├── cn.ts                                 # clsx + tailwind-merge utility
    │   └── chamberLayout.ts                      # 2D concentric floor geometry math
    ├── services/
    │   ├── index.ts                              # Active service singleton (swap real API adapter here)
    │   ├── registrationService.ts                # Backend-agnostic IRegistrationService contract
    │   └── mockRegistrationService.ts            # Ephemeral in-memory preview adapter
    ├── components/
    │   ├── ui/StatusBadge.tsx                    # Status pill primitive used by 2D map
    │   ├── chamber/                              # 2D fallback floor components
    │   │   ├── BicameralChamberFloor.tsx
    │   │   ├── SengolPresidingDais.tsx
    │   │   └── TableDeskNode.tsx
    │   └── chamber3d/                            # Signature 3D Parliament engine
    │       ├── parliamentTextures.ts             # Procedural canvas PBR textures
    │       ├── parliament3DLayout.ts             # Curved wedge math, camera presets & label anchors
    │       ├── buildParliamentScene.ts           # Three.js scene graph, theme switcher & highlight state
    │       └── Parliament3DViewport.tsx          # Canvas lifecycle, OrbitControls, raycasting, floating pills
    └── pages/
        └── RegisterPage.tsx                      # Full-bleed page orchestrator (veil + 3D/2D + drawer)
```

```mermaid
flowchart TD
    Cfg["summitConfig.ts & registrationSchema.ts"] --> Svc["registrationService (MockRegistrationService)"]
    Svc --> Page["RegisterPage.tsx"]
    Page --> Veil["Welcome Veil (2.1s / tap / Escape)"]
    Page --> View3D["Parliament3DViewport.tsx (fullScreen)"]
    Page --> View2D["BicameralChamberFloor.tsx (2D fallback)"]
    View3D --> Layout3D["parliament3DLayout.ts"]
    View3D --> Scene3D["buildParliamentScene.ts"]
    Scene3D --> Tex["parliamentTextures.ts"]
    View3D -- "Click bench / Register T-XX" --> Drawer["Sliding 3-Step Glass Drawer"]
    Drawer -- "submitRegistrationPreview(draft)" --> Svc
```

---

## 10. Backend Integration Guide (`IRegistrationService`)

UI components never import `MockRegistrationService` directly — they call the singleton exported from `src/services/index.ts`. To connect a real backend (Supabase, Firebase, PostgreSQL/Express, Next.js API, etc.), implement:

```ts
export interface IRegistrationService {
  getCapacitySnapshot(overrideTables?: number): Promise<ChamberCapacitySnapshot>;
  listTables(overrideTables?: number): Promise<TableAllocationSnapshot[]>;
  submitRegistrationPreview(
    draft: DelegationRegistrationDraft,
  ): Promise<MockSubmissionReceipt>;
}
```

Key production considerations when swapping in the real adapter:
1. **Atomic seat locking:** Wrap table reservations in a DB transaction (`UNIQUE` active `table_code`) so two teams cannot book the same table simultaneously; surface `HTTP 409` cleanly in the drawer.
2. **Server-side validation:** Verify exact `3 LOK_SABHA + 2 RAJYA_SABHA = 5` seat counts, required fields, and duplicate emails/phones on the server.
3. **Public privacy:** `listTables()` used by the 3D map should expose only `tableCode`, `status`, and optionally an approved public label — never participant names, emails, or phone numbers.
4. **Update disclosures:** Once persistence is real, update the drawer footer notice in `src/pages/RegisterPage.tsx`, the `"Open · Preview"` label in `Parliament3DViewport.tsx`, and `features.registrationDisclosure` in `src/data/summitConfig.ts`.
5. **Re-mounting into the full YDS portal:** Keep `<Route path="/register" element={<RegisterPage />} />` **outside** `MainLayout` so no navbar or footer overlays the 3D chamber.

---

## 11. Confirmed vs. Pending Requirements

- **Confirmed:** Event dates (`28, 29 and 30 January 2027`), 5 members/table (`3 Lok Sabha + 2 Rajya Sabha`), `40` tables initial baseline (not a hard cap), dynamic scaling, full-bleed heritage 3D Parliament with zero neon, frontend-only handoff.
- **Pending (intentionally not hardcoded):** Final mandatory form fields, official 2027 political party roster, registration fee / payment gateway / deadline, backend URL & auth, and whether reserved tables display team/party names publicly.

---

## 12. Accessibility, Performance & Browser Support

- **Reduced motion:** `<MotionConfig reducedMotion="user">` disables Framer Motion transitions; the welcome veil skips automatically; camera presets snap immediately without lerp.
- **Keyboard access:** All floating `T01`..`TXX` pills and glass controls are semantic `<button>` elements with gold `:focus-visible` outlines. `Escape` dismisses the welcome veil or closes the open drawer; `Enter`/`Space` skips the veil.
- **Zero-GC render loop:** Projection reuses a single `THREE.Vector3` and writes DOM transforms directly (no per-frame React re-renders).
- **Clean GPU disposal:** Geometries, materials, canvas textures, `PMREMGenerator` render targets, `OrbitControls`, and `WebGLRenderer` are disposed on unmount or preset rebuild.
- **Verified in headless Chromium QA:** `hasHeader: false`, `hasFooter: false`, `horizontalOverflow: false` (desktop `1440×900` & mobile `375×812`), `localStorageLen: 0`, `sessionStorageLen: 0`, `0` console/page/network errors.

---

## 13. Known Prototype Limitations

- Sample reserved/hold tables (`[2, 5, 11, 18, 27]` and `[8, 22]`) are deterministic mock data in `src/services/mockRegistrationService.ts`.
- Draft preview intentionally lets reviewers proceed without filling every required field or on `'simulated-reserved'` tables; enforce strict blocking and validation once final API rules are connected.
- The `40T / 60T / 80T` scale toggle is exposed for QA review; in production, load capacity from the backend config and hide the toggle from public registrants.
- `Parliament3DViewport` is lazy-loaded (`~646 kB` / `~166 kB` gzipped) because it bundles Three.js — consider adding a `manualChunks` vendor split in `vite.config.ts` if desired.
- Under very slow software WebGL (e.g., headless SwiftShader), synchronous scene construction (~`2s`) can consume most of the `2.1s` welcome veil timer; on hardware GPUs the scene builds in ~`80ms` so the veil displays cleanly.
- In standalone mode, the top-left `←` link routes back to `/`. Once mounted under `/register` inside the main YDS site, it returns to the homepage.

---

## 14. Companion Documentation Branch

Switch to the **`docs/agent-handoff-and-animation`** branch for dedicated AI-agent & lead-developer handoff docs plus visual preview screenshots:

- `docs/00_START_HERE_AGENT_GUIDE.md` — Onboarding guide, guardrails, and copy/paste prompt for vibe-coding agents
- `docs/01_ANIMATION_AND_3D_DESIGN.md` — Deep dive on creative inspiration, animation timing, geometry math & lighting
- `docs/02_ARCHITECTURE_AND_FILE_MAP.md` — File map, Mermaid data flow & dynamic ring scaling table
- `docs/03_BACKEND_INTEGRATION_CONTRACT.md` — `IRegistrationService` contract, suggested DB schema, concurrency & PII rules
- `docs/04_CONFIRMED_VS_PENDING.md` — Confirmed YDS 2027 requirements vs. pending decisions
- `docs/05_KNOWN_GAPS_AND_NEXT_STEPS.md` — Prototype caveats & recommended polish checklist
- `docs/screenshots/` — 8 JPEG snapshots (wide 40T, Joint Sitting split, Rajya Sabha crimson, 80T expansion, Delegate POV, Dais view, open drawer, and `375×812` mobile)
