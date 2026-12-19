import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Compass,
  Eye,
  LayoutGrid,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { REGISTRATION_FORM_SCHEMA } from '../../data';
import type { TableAllocationSnapshot } from '../../services';
import {
  buildParliamentScene,
  type BuiltParliamentScene,
} from './buildParliamentScene';
import type { ChamberVisualTheme } from './parliamentTextures';

export type CameraPresetKey = 'wide' | 'pov' | 'dais' | 'overhead' | 'side';

export interface Parliament3DViewportProps {
  tables: TableAllocationSnapshot[];
  configuredTables: number;
  selectedTableCode: string | null;
  onSelectTable: (table: TableAllocationSnapshot) => void;
  onOpenRegistration: (table: TableAllocationSnapshot) => void;
  onChangeCapacityPreset: (tableCount: number) => void;
  onSwitchTo2D: () => void;
  /** Render edge-to-edge full-screen with minimal corner glass chrome (no boxed wrapper). */
  fullScreen?: boolean;
}

const THEME_OPTIONS: { id: ChamberVisualTheme; short: string; label: string; dot: string }[] = [
  { id: 'lok-sabha', short: 'LS', label: 'Lok Sabha Emerald', dot: 'bg-emerald-500' },
  { id: 'joint-sitting', short: 'JS', label: 'Joint Sitting Split', dot: 'bg-[#d9b25a]' },
  { id: 'rajya-sabha', short: 'RS', label: 'Rajya Sabha Crimson', dot: 'bg-[#a63440]' },
];

export const Parliament3DViewport: React.FC<Parliament3DViewportProps> = ({
  tables,
  configuredTables,
  selectedTableCode,
  onSelectTable,
  onOpenRegistration,
  onChangeCapacityPreset,
  onSwitchTo2D,
  fullScreen = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelLayerRef = useRef<HTMLDivElement>(null);
  const labelNodeMapRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const builtRef = useRef<BuiltParliamentScene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const tablesRef = useRef<TableAllocationSnapshot[]>(tables);
  const selectedRef = useRef<string | null>(selectedTableCode);
  const hoveredCodeRef = useRef<string | null>(null);
  const flyTargetRef = useRef<{
    pos: THREE.Vector3;
    lookAt: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
    active: false,
  });

  const [theme, setTheme] = useState<ChamberVisualTheme>('lok-sabha');
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('wide');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  tablesRef.current = tables;
  selectedRef.current = selectedTableCode;

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const flyCameraTo = (pos: [number, number, number], target: [number, number, number]) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    if (prefersReducedMotion()) {
      cam.position.set(pos[0], pos[1], pos[2]);
      ctrl.target.set(target[0], target[1], target[2]);
      ctrl.update();
      flyTargetRef.current.active = false;
      return;
    }

    flyTargetRef.current.pos.set(pos[0], pos[1], pos[2]);
    flyTargetRef.current.lookAt.set(target[0], target[1], target[2]);
    flyTargetRef.current.active = true;
  };

  const applyCameraPreset = (preset: CameraPresetKey, overrideTableCode?: string | null) => {
    const built = builtRef.current;
    if (!built) return;
    const g = built.geometry;
    setActivePreset(preset);

    if (preset === 'wide') {
      flyCameraTo(g.wideCameraPos, g.wideCameraTarget);
    } else if (preset === 'overhead') {
      flyCameraTo(g.overheadCameraPos, [0, 0, -1.2]);
    } else if (preset === 'dais') {
      flyCameraTo(g.daisCameraPos, [0, 1.3, 6.2]);
    } else if (preset === 'side') {
      flyCameraTo(g.sideCameraPos, [0.5, 1.4, -3.6]);
    } else if (preset === 'pov') {
      const code = overrideTableCode ?? selectedRef.current ?? 'T-01';
      const bench = g.benches.find((b) => b.tableCode === code) ?? g.benches[0];
      if (bench) {
        flyCameraTo(bench.povCameraPos, bench.povLookAt);
      }
    }
  };

  const handleZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    flyTargetRef.current.active = false;
    const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
    const nextLen = THREE.MathUtils.clamp(
      dir.length() * factor,
      ctrl.minDistance,
      ctrl.maxDistance,
    );
    dir.normalize().multiplyScalar(nextLen);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  // Expose lightweight diagnostic handle for WebGL QA verification
  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    win.__ydsChamber3D = {
      setPreset: (p: CameraPresetKey, code?: string) => applyCameraPreset(p, code),
      setTheme: (t: ChamberVisualTheme) => setTheme(t),
      selectAndFly: (code: string) => {
        const found = tablesRef.current.find((t) => t.tableCode === code);
        if (found) {
          onSelectTable(found);
          applyCameraPreset('pov', found.tableCode);
        }
      },
      getCamera: () => {
        const c = cameraRef.current;
        return c ? [c.position.x, c.position.y, c.position.z] : null;
      },
    };
    return () => {
      delete win.__ydsChamber3D;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Build / rebuild 3D Parliament scene when container mounts or loaded tables count changes
  useEffect(() => {
    const container = containerRef.current;
    if (!container || tables.length === 0) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglError('WebGL is unavailable on this browser or device.');
      return;
    }

    setWebglError(null);
    setSceneReady(false);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);

    const built = buildParliamentScene(tablesRef.current, theme);
    built.scene.environment = envRT.texture;
    built.scene.environmentIntensity = 0.52;
    builtRef.current = built;

    // Adaptive FOV: wider vertical lens on narrow portrait mobile so horseshoe benches frame beautifully!
    const aspect = width / height;
    const baseFov = aspect < 0.9 ? 74 : aspect < 1.25 ? 64 : 58;
    const camera = new THREE.PerspectiveCamera(baseFov, aspect, 0.25, 120);
    camera.position.set(...built.geometry.wideCameraPos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...built.geometry.wideCameraTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 2.4;
    controls.maxDistance = built.geometry.wallRadius * 1.15;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      flyTargetRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    built.updateTableStates(tablesRef.current, selectedRef.current, null);
    setSceneReady(true);

    // Raycasting for bench hover & click selection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const hitTest = (clientX: number, clientY: number): TableAllocationSnapshot | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(built.interactiveTargets, false);
      if (hits.length === 0) return null;
      const code = hits[0].object.userData?.tableCode as string | undefined;
      if (!code) return null;
      return tablesRef.current.find((t) => t.tableCode === code) ?? null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const table = hitTest(e.clientX, e.clientY);
      const nextCode = table?.tableCode ?? null;
      renderer.domElement.style.cursor = nextCode ? 'pointer' : 'grab';

      if (hoveredCodeRef.current !== nextCode) {
        hoveredCodeRef.current = nextCode;
        built.updateTableStates(tablesRef.current, selectedRef.current, nextCode);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const table = hitTest(e.clientX, e.clientY);
      if (!table) return;

      onSelectTable(table);
      const bench = built.geometry.benches.find((b) => b.tableCode === table.tableCode);
      if (bench) {
        setActivePreset('pov');
        flyCameraTo(bench.povCameraPos, bench.povLookAt);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Responsive ResizeObserver (updates portrait FOV dynamically too)
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const h = Math.max(300, Math.floor(entry.contentRect.height));
        const a = w / h;
        camera.fov = a < 0.9 ? 74 : a < 1.25 ? 64 : 58;
        camera.aspect = a;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Pre-allocated vector for zero-GC 3D-to-2D floating T-XX pill projection
    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (flyTargetRef.current.active) {
        camera.position.lerp(flyTargetRef.current.pos, 0.085);
        controls.target.lerp(flyTargetRef.current.lookAt, 0.095);
        if (
          camera.position.distanceTo(flyTargetRef.current.pos) < 0.04 &&
          controls.target.distanceTo(flyTargetRef.current.lookAt) < 0.04
        ) {
          camera.position.copy(flyTargetRef.current.pos);
          controls.target.copy(flyTargetRef.current.lookAt);
          flyTargetRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(built.scene, camera);

      // Update floating T-XX HTML pill transforms directly (zero React re-renders per frame)
      const layer = labelLayerRef.current;
      if (layer) {
        const w = container.clientWidth || 1;
        const h = container.clientHeight || 1;
        const compact = w < 640;

        built.benchHandles.forEach((handle, code) => {
          const el = labelNodeMapRef.current.get(code);
          if (!el) return;

          const dist = camera.position.distanceTo(handle.labelAnchor);
          projVec.copy(handle.labelAnchor).project(camera);

          // Hide pills behind camera, too close to lens (inside POV desk), or well off-screen
          const isSelected = code === selectedRef.current;
          const offScreen =
            projVec.z < -1 ||
            projVec.z > 1 ||
            projVec.x < -0.98 ||
            projVec.x > 0.98 ||
            projVec.y < -0.95 ||
            projVec.y > 0.96;

          const tooClose = !isSelected && dist < 3.4;

          if (offScreen || tooClose) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            return;
          }

          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;

          // Subtle scale attenuation for clean depth readability
          const scale = compact
            ? THREE.MathUtils.clamp(0.84, 0.72, 0.92)
            : THREE.MathUtils.clamp(1.02 - Math.max(0, dist - 14) * 0.008, 0.78, 1.08);

          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
          el.style.opacity = isSelected ? '1' : dist > 36 ? '0.68' : '0.94';
          el.style.pointerEvents = 'auto';
        });
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      built.dispose();
      renderer.dispose();
      builtRef.current = null;
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.length]);

  useEffect(() => {
    builtRef.current?.applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    builtRef.current?.updateTableStates(
      tables,
      selectedTableCode,
      hoveredCodeRef.current,
    );
  }, [tables, selectedTableCode]);

  const selectedTable = tables.find((t) => t.tableCode === selectedTableCode) ?? null;
  const openCount = tables.filter((t) => t.status === 'open').length;

  const handleLabelClick = (table: TableAllocationSnapshot) => {
    onSelectTable(table);
    const bench = builtRef.current?.geometry.benches.find(
      (b) => b.tableCode === table.tableCode,
    );
    if (bench) {
      setActivePreset('pov');
      flyCameraTo(bench.povCameraPos, bench.povLookAt);
    }
  };

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-chamber-navy p-8 text-center text-ivory">
        <p className="font-display text-3xl text-sengol-light">
          3D Parliament Unavailable
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-ivory/75">{webglError}</p>
        <button
          type="button"
          onClick={onSwitchTo2D}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-sengol px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-chamber-midnight hover:bg-sengol-light"
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          <span>Open 2D Interactive Chamber</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={
        fullScreen
          ? 'relative h-full w-full overflow-hidden bg-[#281c12]'
          : 'relative h-[620px] w-full overflow-hidden rounded-monument border border-sengol/50 bg-[#281c12] shadow-chamber'
      }
    >
      {/* Full-Bleed Three.js Canvas */}
      <div
        ref={containerRef}
        className="h-full w-full touch-none"
        aria-label="Interactive 3D Youth Democratic Summit Parliament Chamber. Drag to orbit, scroll to zoom, or click any table label to glide to Delegate Eye-Level View."
      />

      {/* Live 3D-Projected Floating T-XX Dark Glass Pills (zero React re-renders per frame!) */}
      <div
        ref={labelLayerRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        aria-label="Parliamentary table selectors"
      >
        {tables.map((t) => {
          const isSelected = t.tableCode === selectedTableCode;
          const dotColor =
            t.status === 'open'
              ? isSelected
                ? 'bg-[#f4c96b]'
                : 'bg-emerald-400'
              : t.status === 'simulated-hold'
                ? 'bg-amber-400'
                : 'bg-slate-400';

          return (
            <button
              key={t.tableCode}
              ref={(el) => {
                if (el) labelNodeMapRef.current.set(t.tableCode, el);
                else labelNodeMapRef.current.delete(t.tableCode);
              }}
              type="button"
              onClick={() => handleLabelClick(t)}
              onMouseEnter={() => {
                hoveredCodeRef.current = t.tableCode;
                builtRef.current?.updateTableStates(tablesRef.current, selectedRef.current, t.tableCode);
              }}
              onMouseLeave={() => {
                hoveredCodeRef.current = null;
                builtRef.current?.updateTableStates(tablesRef.current, selectedRef.current, null);
              }}
              title={`${t.label} · Ring 0${t.ringNumber} · ${t.wing === 'west' ? 'West' : 'East'} Wing`}
              style={{ opacity: 0, willChange: 'transform, opacity' }}
              className={`absolute left-0 top-0 inline-flex items-center gap-1 rounded-md border px-1.5 py-[2px] font-mono text-[9px] font-semibold tracking-wide transition-colors sm:px-2 sm:py-[3px] sm:text-[10px] ${
                isSelected
                  ? 'z-20 border-[#e9bf5e] bg-[#142235] text-[#f7dca0] shadow-[0_0_16px_rgba(233,191,94,0.45)]'
                  : 'border-ivory/25 bg-[#0e1928]/85 text-ivory/95 hover:border-[#d9b25a] hover:bg-[#1a293d]/95 hover:text-[#f5d896]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
              <span>{t.tableCode.replace('-', '')}</span>
            </button>
          );
        })}
      </div>

      {/* Loading Overlay */}
      {!sceneReady && (
        <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#18120c]/95 text-ivory">
          <Sparkles className="h-6 w-6 animate-pulse text-sengol" aria-hidden="true" />
          <p className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-ivory/75">
            Entering Chamber...
          </p>
        </div>
      )}

      {/* ---------------- MINIMAL FLOATING GLASS CHROME (1:1 WITH TARGET IMAGE) ---------------- */}

      {/* Top-Left Pill: ← Back | YDS Crest | YDS PARLIAMENT | Status Dot */}
      <div className="absolute left-2.5 top-2.5 z-20 flex items-center gap-1.5 rounded-full border border-ivory/25 bg-[#120e0a]/85 px-2 py-1 text-ivory shadow-xl backdrop-blur-md sm:left-4 sm:top-4 sm:gap-3 sm:px-3.5 sm:py-2">
        <Link
          to="/"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-ivory/20 bg-white/10 text-ivory/90 transition hover:border-sengol hover:text-sengol-light sm:h-7 sm:w-7"
          aria-label="Return to YDS 2027 Home"
          title="Back to Home"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <img
          src="/assets/yds-crest.png"
          alt="YDS Crest"
          className="h-5 w-5 rounded-full object-contain sm:h-7 sm:w-7"
        />
        <span className="font-display text-xs font-semibold tracking-[0.12em] text-ivory sm:text-base sm:tracking-[0.14em]">
          <span className="sm:hidden">YDS 2027</span>
          <span className="hidden sm:inline">YDS PARLIAMENT</span>
        </span>
        <span className="hidden h-3.5 w-px bg-ivory/25 sm:inline-block" aria-hidden="true" />
        <span className="hidden items-center gap-1.5 font-mono text-[10px] text-ivory/85 md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>{openCount}/{configuredTables} Open · Preview</span>
        </span>
      </div>

      {/* Top-Right Pill: Legend + Compact LS / JS / RS Theme Switcher */}
      <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5 rounded-full border border-ivory/25 bg-[#120e0a]/85 px-1.5 py-1 text-ivory shadow-xl backdrop-blur-md sm:right-4 sm:top-4 sm:gap-3 sm:px-3.5 sm:py-2">
        <div className="hidden items-center gap-3 font-mono text-[10px] text-ivory/85 lg:flex">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Available
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#e9bf5e]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            Demo
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Hold
          </span>
        </div>

        <span className="hidden h-3.5 w-px bg-ivory/25 lg:inline-block" aria-hidden="true" />

        <div className="flex items-center gap-1" role="group" aria-label="Chamber interior theme">
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                title={opt.label}
                aria-label={opt.label}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px] font-semibold transition ${
                  active
                    ? 'bg-sengol text-[#16120c]'
                    : 'text-ivory/80 hover:bg-white/10 hover:text-ivory'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-[#16120c]' : opt.dot}`} />
                <span>{opt.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Left Pill: Zoom [+] [−] | Wide | Top | Seat POV | Reset | 40T/60T/80T | 2D */}
      <div className="absolute bottom-3 left-2.5 z-20 flex max-w-[calc(100vw-20px)] items-center gap-1 overflow-x-auto rounded-full border border-ivory/25 bg-[#120e0a]/85 p-1.5 text-ivory shadow-xl backdrop-blur-md sm:bottom-4 sm:left-4 sm:gap-1.5">
        <button
          type="button"
          onClick={() => handleZoom(0.78)}
          aria-label="Zoom in"
          title="Zoom in"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ivory/15 bg-white/5 text-ivory/90 transition hover:border-sengol hover:text-sengol-light"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(1.26)}
          aria-label="Zoom out"
          title="Zoom out"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ivory/15 bg-white/5 text-ivory/90 transition hover:border-sengol hover:text-sengol-light"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <span className="mx-0.5 h-4 w-px shrink-0 bg-ivory/20" aria-hidden="true" />

        <button
          type="button"
          onClick={() => applyCameraPreset('wide')}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition ${
            activePreset === 'wide'
              ? 'bg-sengol text-[#16120c] font-semibold'
              : 'text-ivory/85 hover:bg-white/10'
          }`}
        >
          <span>Wide</span>
        </button>
        <button
          type="button"
          onClick={() => applyCameraPreset('overhead')}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition ${
            activePreset === 'overhead'
              ? 'bg-sengol text-[#16120c] font-semibold'
              : 'text-ivory/85 hover:bg-white/10'
          }`}
        >
          <Compass className="h-3 w-3" aria-hidden="true" />
          <span className="hidden sm:inline">Top View</span>
          <span className="sm:hidden">Top</span>
        </button>
        <button
          type="button"
          onClick={() => applyCameraPreset('pov')}
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium transition ${
            activePreset === 'pov'
              ? 'bg-sengol text-[#16120c] font-semibold'
              : 'text-ivory/85 hover:bg-white/10'
          }`}
        >
          <Eye className="h-3 w-3" aria-hidden="true" />
          <span className="hidden sm:inline">Seat POV</span>
          <span className="sm:hidden">POV</span>
        </button>
        <button
          type="button"
          onClick={() => applyCameraPreset('wide')}
          title="Reset View"
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px] text-ivory/80 transition hover:bg-white/10 hover:text-ivory"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span className="hidden md:inline">Reset</span>
        </button>

        <span className="mx-0.5 h-4 w-px shrink-0 bg-ivory/20" aria-hidden="true" />

        {/* Dynamic Capacity Expansion Switcher */}
        <div className="flex shrink-0 items-center gap-1">
          {REGISTRATION_FORM_SCHEMA.capacityScalePresets.map((preset) => (
            <button
              key={preset.tables}
              type="button"
              onClick={() => onChangeCapacityPreset(preset.tables)}
              className={`rounded-full px-2 py-1 font-mono text-[10px] transition ${
                preset.tables === configuredTables
                  ? 'bg-ivory/20 font-semibold text-sengol-light'
                  : 'text-ivory/65 hover:text-ivory'
              }`}
            >
              {preset.tables}T
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onSwitchTo2D}
          title="Switch to 2D Interactive Seat Map"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ivory/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-ivory/85 transition hover:border-sengol hover:text-sengol-light"
        >
          <LayoutGrid className="h-3 w-3" aria-hidden="true" />
          <span>2D</span>
        </button>
      </div>

      {/* Bottom-Right Floating Selection Action Pill (cleanly positioned above bottom-left bar on mobile) */}
      {selectedTable && (
        <div className="absolute bottom-16 right-2.5 z-20 flex items-center gap-2 rounded-full border border-[#e3b85d]/70 bg-[#101925]/90 py-1.5 pl-3.5 pr-1.5 text-ivory shadow-[0_8px_28px_rgba(0,0,0,0.5)] backdrop-blur-md sm:bottom-4 sm:right-4 sm:gap-2.5">
          <div className="min-w-0 leading-tight">
            <p className="font-mono text-xs font-bold text-[#f4d483]">
              {selectedTable.tableCode}
              <span className="ml-1.5 font-normal text-ivory/70">
                R0{selectedTable.ringNumber} · 3 LS / 2 RS
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenRegistration(selectedTable)}
            className="shrink-0 rounded-full bg-sengol px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#16120c] transition hover:bg-sengol-light sm:px-4 sm:text-[11px]"
          >
            Register {selectedTable.tableCode} →
          </button>
        </div>
      )}
    </div>
  );
};
