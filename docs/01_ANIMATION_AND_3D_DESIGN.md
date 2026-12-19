# Animation Concept & 3D Parliament Design Blueprint

This document explains the **creative idea, motion choreography, geometry math, procedural materials, and rendering techniques** used to build the YDS 2027 interactive 3D Parliament registration experience.

---

## 1. Core Creative Idea & Reference Inspiration
The interaction borrows its spatial intuition from **IMAX cinema and stadium 3D seat-booking apps**, translated faithfully into an **Indian Parliament bicameral rotunda**:
- Instead of showing a flat spreadsheet or boxed booking widget, the visitor enters directly into a **living architectural room** occupying `100vw × 100dvh`.
- Clicking any table (`T01`..`TXX`) or curved mahogany bench smoothly flies the camera into **Delegate Eye-Level POV** right behind that bench — looking over your dossier papers, microphone, and neighboring chairs straight across the **Table Officers' / Clerks' Table** at the **Speaker's Dais**.
- Zero sci-fi glows or neon rings: status highlights use **warm burnished antique gold brass inlays**, subtle **carpet rim halos**, and crisp **dark translucent slate-navy pills**.

### Visual Target Hierarchy
1. **Royal floral damask carpet** seamless across the circular floor and every stepped concentric ring (`LS` hunter emerald, `RS` deep crimson, `JS` bicameral emerald/crimson split straight down the central brass runner).
2. **Continuous curved honey-mahogany horseshoe benches** arranged in symmetrical **radial wedge blocks** separated by carpeted aisles (never flat floating rectangles).
3. **5 tufted wingback armchairs per curved bench** (`3` hunter-emerald Lok Sabha + `2` heritage burgundy Rajya Sabha leather).
4. **Central square Table Officers' / Clerks' Table** with green leather blotter, legislative papers, glowing brass banker's lamps, and 5 officers' chairs.
5. **North Apex Speaker's Dais**: 3-step curved damask semicircle riser, carved mahogany throne alcove, **YDS Crest gold medallion**, standing ceremonial **Sengol**, twin flanking Deputy/Clerk desks with glowing banker's lamps, heritage flags, and double-tier potted parlour palms.
6. **Two-tier curved rotunda**: lower carved mahogany wainscoting, double-tier mezzanine balconies with miniature emerald gallery seating bands, fluted Corinthian sandstone columns, glowing wall sconces, coffered dome ribs, and warm ivory oculus skylight.

---

## 2. Animation & Interaction Choreography

### A. Ceremonial Welcome Veil (`RegisterPage.tsx`)
- Renders immediately over the mounting Three.js chamber using a dark umber radial gradient (`#1c140c` → `#0c0906`).
- Sequence:
  1. YDS crest fades in & scales `0.9 → 1.0` (`0.55s`).
  2. Antique gold hairline rule draws outward from center (`scaleX: 0 → 1`, delay `0.15s`).
  3. Display headline enters (`y: 12 → 0`, Cormorant Garamond): *"Welcome to the registration system of **YDS 2027**"*.
  4. Subtle `"Tap anywhere to enter chamber"` cue fades in (`0.35s`).
- Auto-dismisses after **`2100ms`** with a `0.7s` ceremonial cubic-bezier fade (`[0.22, 1, 0.36, 1]`).
- **Accessibility & control:** Clicking/tapping anywhere, pressing `Enter`/`Space`/`Escape` dismisses immediately. Under `prefers-reduced-motion: reduce`, the veil is skipped on initial render.

### B. Smooth Camera Preset Lerping (`Parliament3DViewport.tsx`)
- Camera transitions (`Wide`, `Top View`, `Seat POV`, `Dais`, `Side`, `Reset`, or clicking any bench/pill) do **not** teleport abruptly.
- Instead, `flyCameraTo(pos, target)` sets `flyTargetRef.current` and the `requestAnimationFrame` loop interpolates smoothly:
  - `camera.position.lerp(pos, 0.085)`
  - `controls.target.lerp(target, 0.095)`
  - Snaps cleanly and stops when within `0.04m`.
- **User always wins:** `OrbitControls` `start` event immediately cancels `flyTargetRef.current.active = false` so dragging or scrolling never fights the camera.
- **Reduced motion:** `prefers-reduced-motion: reduce` snaps camera position & target immediately with zero lerp.

### C. Zero-Re-Render 3D-to-2D Floating `T-XX` Pills
- Rendering 40–80 React state updates per frame would cause jank.
- Instead, each bench owns a precomputed `THREE.Vector3` `labelAnchor` floating `1.18m` above the curved desktop midpoint.
- Inside the `requestAnimationFrame` loop, each anchor is projected via `projVec.copy(anchor).project(camera)` and written **directly** to the pill button's DOM `style.transform = translate3d(x, y, 0) translate(-50%, -50%) scale(s)` and `style.opacity`.
- Pills behind the camera (`z < -1 || z > 1`), off-screen, or too close to the lens (`dist < 3.4m` unless selected) fade out gracefully so close Delegate POV views stay unobstructed.

### D. Adaptive Portrait FOV for Mobile (`375px`)
- A fixed `58°` vertical FOV crops horizontally on narrow portrait phones (showing only the Speaker's Dais).
- `PerspectiveCamera.fov` adjusts dynamically on mount & `ResizeObserver`:
  - `aspect < 0.9` (portrait mobile): **`74°`**
  - `0.9 <= aspect < 1.25` (tablet/square): **`64°`**
  - `aspect >= 1.25` (desktop wide): **`58°`**

### E. Sliding Glass Registration Drawer
- Slides in from the right edge (`x: '100%' → 0`, `0.32s`, `[0.22, 1, 0.36, 1]`) only after clicking **Register T-XX →**.
- Leaves the live 3D bench view visible beside it on desktop so delegates see the exact table they are drafting.
- `Escape` closes the drawer cleanly.

---

## 3. Procedural 3D Geometry & Coordinate System (`parliament3DLayout.ts` + `buildParliamentScene.ts`)

### Polar Convention
Everything orbits around `(0, 0, 0)` using **polar angle `phi` measured from South (`+Z`)**:
- `x = r * sin(phi)`
- `z = r * cos(phi)`
- `phi = 0` → straight South central aisle (`+Z`)
- `phi < 0` → West Wing (`-X`)
- `phi > 0` → East Wing (`+X`)
- Horseshoe sweeps from `|phi| = 0.11 rad` (~`6°`) to `|phi| = 1.98 rad` (~`113°`, wrapping gracefully around the Clerks' Table toward the North Dais).

### Curved Bench `ExtrudeGeometry` Trick
To avoid winding errors on curved arcs:
1. Build a 2D `THREE.Shape` in XY using `sx = r * Math.sin(phi)`, `sy = r * Math.cos(phi)`.
2. Extrude along `+Z` by `height`.
3. Rotate **`+Math.PI / 2` around X**, mapping `(sx, sy, sz)` → `(sx, -sz, sy)` = exact world `(x, -height..0, z)`!
4. Translate `y` up by `yBottom + height` so every bench and stepped terrace sits flush on its exact riser height.

### Seamless Royal Damask UVs Across Stepped Rings
- `ExtrudeGeometry` emits raw meter UVs whereas `CircleGeometry` emits `[0..1]`.
- Re-normalizing all horizontal floor, riser, and Dais-step top UVs to world-XZ: `u = x / (2 * wallRadius) + 0.5`, `v = z / (2 * wallRadius) + 0.5` with `repeat.set(17, 17)` makes the intricate gold floral damask weave align **seamlessly** across the main floor, all stepped horseshoe rings, and the Dais steps.

### Joint Sitting Bicameral Split Fix
- `westFloorOverlay` (`phi ∈ [-π, 0]`) and `eastFloorOverlay` (`phi ∈ [0, +π]`) sit at `y = 0.016` with `side: THREE.DoubleSide` to prevent backface culling when switching to `JS` mode.
- Switching themes swaps `map` and `bumpMap` references directly on existing materials — **zero scene rebuild required**.

---

## 4. Procedural PBR Canvas Texture Pipeline (`parliamentTextures.ts`)
Zero external texture downloads are required (only `/assets/yds-crest.png` is fetched locally):
- **Honey mahogany & raised-panel wainscoting** (albedo + bump maps with grain waves, amber lacquer streaks, carved recessed frames).
- **Royal emerald & royal crimson floral damask carpets** (16,000 wool micro-specks + staggered 8-petal gold lotus rosettes + diamond filigree trellis + matching woven bump).
- **Ashlar sandstone masonry** (ochre/ivory block variation + mortar bump).
- **Green veined marble** (beneath the Speaker's Desk).
- **Jali/baluster alpha texture**, **folded dossier paper sheet**, **heritage tricolor flag**, **radial soft glow sprite** (banker's lamps, Sengol orb, wall sconces), and **radial soft AO floor decal** (grounds desks & Clerks' Table heavily onto the carpet).

---

## 5. Lighting & Tone Mapping Grade
- `ACESFilmicToneMapping` at **`exposure = 1.04`** (balanced so honey-mahogany desktops show satin luster without blowing out pure white).
- `PMREMGenerator` with `RoomEnvironment` at `environmentIntensity = 0.52`.
- Warm hemisphere sky/ground bounce (`#ffedd0` / `#2c1a0c`, `0.72`).
- Angled warm directional key light (`#ffe0ad`, `1.48`) with `2048×2048` `PCFSoftShadowMap`.
- Cool-warm north fill (`#ffd79e`, `0.72`) illuminating raised modesty panels.
- Focused `SpotLight` illuminating the Speaker's Dais throne bay and YDS crest.
- Alternating perimeter `PointLight` + additive `sconceGlowMap` halos along the fluted sandstone columns.
