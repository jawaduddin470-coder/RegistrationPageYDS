# Architecture & Complete File Map

Every file in this repository exists solely to run the YDS 2027 Registration Page.

## 1. File Tree
```text
RegistrationPageYDS/
├── index.html                                    # Fonts (Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono)
├── package.json                                  # Minimal deps (react, three, framer-motion, lucide-react, router, tailwind)
├── tailwind.config.ts                            # YDS RGB design tokens & fluid typography utilities
├── postcss.config.js / vite.config.ts / tsconfig*.json
├── public/
│   ├── favicon.svg
│   └── assets/yds-crest.png                      # Only image asset used (welcome veil, Dais medallion, top-left pill, 2D Dais)
└── src/
    ├── main.tsx                                  # React root mount
    ├── App.tsx                                   # Standalone router mounting ONLY <RegisterPage /> inside MotionConfig
    ├── index.css                                 # Tailwind base + design token import
    ├── styles/tokens.css                         # CSS RGB variables, shadows, radii, motion timing curves
    ├── data/
    │   ├── index.ts
    │   ├── summitConfig.ts                       # Confirmed YDS 2027 dates, 3 LS + 2 RS rule, expandable baseline=40
    │   └── registrationSchema.ts                 # Declarative teamFields, memberFields, capacityScalePresets [40, 60, 80]
    ├── lib/
    │   ├── cn.ts                                 # clsx + custom tailwind-merge helper
    │   └── chamberLayout.ts                      # 2D concentric semi-elliptical coordinates (used by service + 2D fallback)
    ├── services/
    │   ├── index.ts                              # Exports active registrationService singleton (swap adapter here!)
    │   ├── registrationService.ts                # Backend-agnostic TypeScript contract (IRegistrationService)
    │   └── mockRegistrationService.ts            # Ephemeral in-memory preview adapter (zero persistent storage)
    ├── components/
    │   ├── ui/
    │   │   ├── index.ts
    │   │   └── StatusBadge.tsx                   # Used inside 2D fallback map
    │   ├── chamber/                              # 2D fallback SVG/DOM chamber
    │   │   ├── index.ts
    │   │   ├── BicameralChamberFloor.tsx         # Interactive 2D concentric zoom/pan floor + mobile cards
    │   │   ├── SengolPresidingDais.tsx           # 2D north apex Dais
    │   │   └── TableDeskNode.tsx                 # 2D 5-chair desk node
    │   └── chamber3d/                            # Signature full-screen 3D Parliament
    │       ├── index.ts
    │       ├── parliamentTextures.ts             # Procedural Canvas PBR textures (zero external image downloads)
    │       ├── parliament3DLayout.ts             # Curved wedge arc math, ring expansion, camera presets & label anchors
    │       ├── buildParliamentScene.ts           # Full Three.js scene graph, theme switcher & highlight handles
    │       └── Parliament3DViewport.tsx          # Canvas lifecycle, OrbitControls, raycasting, live floating T-XX pills, glass chrome
    └── pages/
        └── RegisterPage.tsx                      # Full-bleed orchestrator: welcome veil + 3D/2D toggle + sliding registration drawer
```

## 2. Data & Control Flow
```mermaid
flowchart TD
    Cfg["summitConfig.ts & registrationSchema.ts"] --> Svc["registrationService (MockRegistrationService)"]
    Svc --> Page["RegisterPage.tsx"]
    Page --> Veil["Welcome Veil (2.1s / tap / Escape / reduced-motion)"]
    Page --> View3D["Parliament3DViewport.tsx (fullScreen)"]
    Page --> View2D["BicameralChamberFloor.tsx (2D fallback)"]
    View3D --> Layout3D["parliament3DLayout.ts"]
    View3D --> Scene3D["buildParliamentScene.ts"]
    Scene3D --> Tex["parliamentTextures.ts"]
    View3D -- "onSelectTable + Register T-XX" --> Drawer["Sliding 3-Step Glass Drawer"]
    Drawer -- "submitRegistrationPreview(draft)" --> Svc
```

## 3. Dynamic Capacity Scaling Math
`40` tables is **never hardcoded** into the UI or scene builder:

| Preset | Wedges (`West + East`) | Stepped Rings | Total Tables | Seats (`×5`) | LS (`×3`) | RS (`×2`) |
|---|---|---|---|---|---|---|
| `40T` (baseline) | `4 + 4 = 8` | `5` | `40` | `200` | `120` | `80` |
| `60T` (expanded) | `5 + 5 = 10` | `6` | `60` | `300` | `180` | `120` |
| `80T` (assembly) | `5 + 5 = 10` | `8` | `80` | `400` | `240` | `160` |
| Arbitrary `N > 84` | `6 + 6 = 12` | `ceil(N / 12)` | `N` | `5N` | `3N` | `2N` |

Both `wallRadius`, `wallHeight`, and all wide/overhead/side camera positions scale proportionally from `maxOuterRadius / 16.0`, so the rotunda expands automatically without clipping desks or ceiling beams.

Note on rebuild trigger: `Parliament3DViewport` rebuilds its Three.js scene strictly on `[tables.length]` (after the async `listTables()` promise resolves), avoiding stale-count renders when switching presets.
