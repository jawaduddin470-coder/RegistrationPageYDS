import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Filter,
  List,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { REGISTRATION_FORM_SCHEMA } from '../../data';
import { computeChamberGeometry } from '../../lib/chamberLayout';
import type { TableAllocationSnapshot, WingSide } from '../../services';
import { StatusBadge } from '../ui';
import { SengolPresidingDais } from './SengolPresidingDais';
import { TableDeskNode } from './TableDeskNode';

interface BicameralChamberFloorProps {
  tables: TableAllocationSnapshot[];
  configuredTables: number;
  selectedTableCode: string | null;
  onSelectTable: (table: TableAllocationSnapshot) => void;
  onChangeCapacityPreset: (tableCount: number) => void;
}

/**
 * Interactive Concentric Semi-Elliptical Bicameral Chamber Floor.
 * - Desktop & Tablet (`md+`): Geometric SVG + Desk nodes in a zoom/pan stage with ring/wing controls & keyboard list toggle.
 * - Mobile (`< md`): Dedicated tactile floor cards grouped cleanly by Ring & Wing with large chair buttons.
 */
export const BicameralChamberFloor: React.FC<BicameralChamberFloorProps> = ({
  tables,
  configuredTables,
  selectedTableCode,
  onSelectTable,
  onChangeCapacityPreset,
}) => {
  const geometry = useMemo(
    () => computeChamberGeometry(configuredTables),
    [configuredTables],
  );

  const tableMap = useMemo(() => {
    const map = new Map<string, TableAllocationSnapshot>();
    tables.forEach((t) => map.set(t.tableCode, t));
    return map;
  }, [tables]);

  // Filter state
  const [wingFilter, setWingFilter] = useState<'all' | WingSide>('all');
  const [ringFilter, setRingFilter] = useState<number | 'all'>('all');
  const [openOnly, setOpenOnly] = useState(false);
  const [showAccessibleIndex, setShowAccessibleIndex] = useState(false);

  // Pan & Zoom state for Desktop/Tablet floor viewport
  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.74);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  // Auto-fit floor when capacity preset changes or on first mount
  const fitFloorToViewport = () => {
    const container = viewportRef.current;
    if (!container) return;
    const cw = container.clientWidth || 1000;
    const ch = container.clientHeight || 620;
    const scaleX = (cw - 32) / geometry.canvasWidth;
    const scaleY = (ch - 24) / geometry.canvasHeight;
    const computedFit = Math.max(0.42, Math.min(0.95, Math.min(scaleX, scaleY)));
    setZoom(Math.round(computedFit * 100) / 100);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    fitFloorToViewport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configuredTables, geometry.canvasWidth, geometry.canvasHeight]);

  // Reset ringFilter if preset shrinks below current selection
  useEffect(() => {
    if (ringFilter !== 'all' && ringFilter > geometry.rings.length) {
      setRingFilter('all');
    }
  }, [geometry.rings.length, ringFilter]);

  const openTablesCount = tables.filter((t) => t.status === 'open').length;
  const demoOccupiedCount = tables.length - openTablesCount;

  const matchesFilter = (t: TableAllocationSnapshot) => {
    if (wingFilter !== 'all' && t.wing !== wingFilter) return false;
    if (ringFilter !== 'all' && t.ringNumber !== ringFilter) return false;
    if (openOnly && t.status !== 'open') return false;
    return true;
  };

  const filteredTables = tables.filter(matchesFilter);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not intercept clicks directly on interactive desk buttons
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    setPan({
      x: dragOriginRef.current.panX + dx,
      y: dragOriginRef.current.panY + dy,
    });
  };

  const stopDragging = () => {
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  return (
    <div className="space-y-5">
      {/* Unified Chamber Control Bar */}
      <div className="rounded-panel border border-sengol/35 bg-chamber-navy p-4 text-ivory shadow-chamber sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Live Telemetry & Mock Notice */}
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone="provisional" onDark showDot>
              Simulated Mock Floor
            </StatusBadge>
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-ivory/80">
              <span>
                Capacity:{' '}
                <strong className="text-sengol-light">{configuredTables} Tables</strong> (
                {configuredTables * 5} Seats)
              </span>
              <span className="text-ivory/30">|</span>
              <span className="text-emerald-300">{openTablesCount} Open</span>
              <span className="text-ivory/30">·</span>
              <span className="text-amber-300">{demoOccupiedCount} Demo Occupied/Hold</span>
            </div>
          </div>

          {/* Configurable Scale Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ivory/60">
              Capacity Preview:
            </span>
            {REGISTRATION_FORM_SCHEMA.capacityScalePresets.map((preset) => {
              const active = preset.tables === configuredTables;
              return (
                <button
                  key={preset.tables}
                  type="button"
                  onClick={() => onChangeCapacityPreset(preset.tables)}
                  className={`rounded-editorial border px-3 py-1.5 font-mono text-xs transition ${
                    active
                      ? 'border-sengol bg-sengol text-chamber-midnight font-semibold'
                      : 'border-ivory/20 bg-chamber-midnight/70 text-ivory/80 hover:border-sengol/60'
                  }`}
                >
                  {preset.tables} Tables
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters + Zoom & Index Row */}
        <div className="mt-4 flex flex-col gap-3 border-t border-ivory/10 pt-4 md:flex-row md:items-center md:justify-between">
          {/* Wing, Ring & Availability Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ivory/60 mr-1">
              <Filter className="h-3.5 w-3.5 text-sengol-light" aria-hidden="true" />
              Floor:
            </span>

            {(['all', 'west', 'east'] as const).map((wing) => (
              <button
                key={wing}
                type="button"
                onClick={() => setWingFilter(wing)}
                className={`rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                  wingFilter === wing
                    ? wing === 'west'
                      ? 'bg-loksabha text-ivory ring-1 ring-emerald-300/50'
                      : wing === 'east'
                        ? 'bg-rajyasabha text-ivory ring-1 ring-rose-300/50'
                        : 'bg-ivory text-chamber-navy font-semibold'
                    : 'border border-ivory/15 bg-chamber-midnight/60 text-ivory/75 hover:border-sengol/50'
                }`}
              >
                {wing === 'all' ? 'Both Wings' : wing === 'west' ? 'West Wing' : 'East Wing'}
              </button>
            ))}

            <label htmlFor="ring-select" className="sr-only">
              Filter by Chamber Ring
            </label>
            <select
              id="ring-select"
              value={ringFilter}
              onChange={(e) =>
                setRingFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="rounded-editorial border border-ivory/20 bg-chamber-midnight px-2.5 py-1 font-mono text-[11px] text-ivory"
            >
              <option value="all">All Rings ({geometry.rings.length})</option>
              {geometry.rings.map((ring) => (
                <option key={ring.ringNumber} value={ring.ringNumber}>
                  Ring 0{ring.ringNumber} ({ring.westCount + ring.eastCount} Tables)
                </option>
              ))}
            </select>

            <button
              type="button"
              aria-pressed={openOnly}
              onClick={() => setOpenOnly((prev) => !prev)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider transition ${
                openOnly
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-ivory/15 bg-chamber-midnight/60 text-ivory/70 hover:border-sengol/50'
              }`}
            >
              Open Only
            </button>
          </div>

          {/* Desktop Zoom / Pan / Accessible Index Toggle */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Math.round((z - 0.14) * 100) / 100))}
              aria-label="Zoom out chamber floor"
              className="inline-flex h-8 w-8 items-center justify-center rounded-editorial border border-ivory/20 bg-chamber-midnight text-ivory hover:border-sengol"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[3.2rem] text-center font-mono text-xs text-sengol-light tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.55, Math.round((z + 0.14) * 100) / 100))}
              aria-label="Zoom in chamber floor"
              className="inline-flex h-8 w-8 items-center justify-center rounded-editorial border border-ivory/20 bg-chamber-midnight text-ivory hover:border-sengol"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={fitFloorToViewport}
              className="inline-flex h-8 items-center gap-1.5 rounded-editorial border border-ivory/20 bg-chamber-midnight px-2.5 font-mono text-[11px] text-ivory hover:border-sengol"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>Fit</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAccessibleIndex((v) => !v)}
              aria-pressed={showAccessibleIndex}
              className={`inline-flex h-8 items-center gap-1.5 rounded-editorial border px-2.5 font-mono text-[11px] transition ${
                showAccessibleIndex
                  ? 'border-sengol bg-sengol/20 text-sengol-light'
                  : 'border-ivory/20 bg-chamber-midnight text-ivory/80 hover:border-sengol'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Index</span>
            </button>
          </div>
        </div>
      </div>

      {/* DESKTOP & TABLET INTERACTIVE PAN/ZOOM CONCENTRIC CHAMBER (md+) */}
      <div className="hidden md:block">
        <div className="relative overflow-hidden rounded-monument border border-sengol/40 bg-chamber-midnight shadow-chamber">
          {/* Top Floor Wing Legend Strip */}
          <div className="relative z-20 flex items-center justify-between border-b border-ivory/10 bg-chamber-navy/90 px-5 py-2.5 text-xs text-ivory/80 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-loksabha ring-1 ring-emerald-300/60" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-200">
                West Parliamentary Wing
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-ivory/60">
              <Compass className="h-3.5 w-3.5 text-sengol" aria-hidden="true" />
              <span>Drag to pan · Select any bench to assign 5 chairs (3 LS + 2 RS)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-rose-200">
                East Parliamentary Wing
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-rajyasabha ring-1 ring-rose-300/60" />
            </div>
          </div>

          {/* Pan / Zoom Viewport Canvas */}
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDragging}
            onPointerLeave={stopDragging}
            className={`relative h-[560px] w-full overflow-hidden select-none lg:h-[640px] ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              background:
                'radial-gradient(ellipse 68% 60% at 22% 55%, rgba(15,81,50,0.22), transparent 62%), radial-gradient(ellipse 68% 60% at 78% 55%, rgba(122,28,36,0.22), transparent 62%), radial-gradient(circle at 50% 18%, rgba(198,155,75,0.12), transparent 55%)',
            }}
          >
            {/* Transformed Chamber Assembly Centered Inside Viewport */}
            <div
              className="absolute left-1/2 top-1/2 origin-center transition-transform duration-150 ease-out"
              style={{
                width: `${geometry.canvasWidth}px`,
                height: `${geometry.canvasHeight}px`,
                transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`,
              }}
            >
              {/* SVG Architectural Semi-Elliptical Guide Rings & Central Aisle */}
              <svg
                aria-hidden="true"
                width={geometry.canvasWidth}
                height={geometry.canvasHeight}
                viewBox={`0 0 ${geometry.canvasWidth} ${geometry.canvasHeight}`}
                className="pointer-events-none absolute inset-0"
              >
                {/* Central Vertical Sengol Aisle Divider */}
                <line
                  x1={geometry.daisX}
                  y1={geometry.daisY + 40}
                  x2={geometry.daisX}
                  y2={geometry.canvasHeight - 36}
                  stroke="rgba(198, 155, 75, 0.3)"
                  strokeWidth="2"
                  strokeDasharray="6 8"
                />

                {/* Concentric Ring Semi-Elliptical Guide Curves */}
                {geometry.rings.map((ring) => (
                  <g key={ring.ringNumber}>
                    {/* West semi-ellipse matching 105deg aisle clearance */}
                    <path
                      d={`M ${geometry.daisX - ring.rx} ${geometry.daisY} A ${ring.rx} ${ring.ry} 0 0 0 ${
                        geometry.daisX - ring.rx * 0.258
                      } ${geometry.daisY + ring.ry * 0.966}`}
                      fill="none"
                      stroke="rgba(247, 242, 231, 0.14)"
                      strokeWidth="1.5"
                    />
                    {/* East semi-ellipse matching 75deg aisle clearance */}
                    <path
                      d={`M ${geometry.daisX + ring.rx * 0.258} ${geometry.daisY + ring.ry * 0.966} A ${ring.rx} ${ring.ry} 0 0 0 ${
                        geometry.daisX + ring.rx
                      } ${geometry.daisY}`}
                      fill="none"
                      stroke="rgba(247, 242, 231, 0.14)"
                      strokeWidth="1.5"
                    />
                    {/* Ring Number Marker along Central Aisle */}
                    <text
                      x={geometry.daisX}
                      y={geometry.daisY + ring.ry + 4}
                      textAnchor="middle"
                      fill="rgba(198, 155, 75, 0.72)"
                      fontSize="12"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      R0{ring.ringNumber}
                    </text>
                  </g>
                ))}
              </svg>

              {/* North Apex Sengol Presiding Dais */}
              <SengolPresidingDais
                daisX={geometry.daisX}
                daisY={geometry.daisY}
                configuredTables={configuredTables}
                openCount={openTablesCount}
              />

              {/* Central Parliamentary Aisle Tag */}
              <div
                aria-hidden="true"
                style={{
                  left: `${geometry.daisX}px`,
                  top: `${geometry.daisY + 130}px`,
                  transform: 'translate(-50%, 0)',
                }}
                className="pointer-events-none absolute rounded-full border border-sengol/30 bg-chamber-navy/90 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-sengol-light"
              >
                Central Aisle
              </div>

              {/* Interactive Positioned Desk Nodes */}
              {geometry.nodes.map((pos) => {
                const allocation = tableMap.get(pos.tableCode);
                if (!allocation) return null;
                return (
                  <TableDeskNode
                    key={pos.tableCode}
                    position={pos}
                    allocation={allocation}
                    isSelected={selectedTableCode === allocation.tableCode}
                    isDimmed={!matchesFilter(allocation)}
                    onSelect={onSelectTable}
                  />
                );
              })}
            </div>

            {/* Bottom Floating Reset Button when panned/zoomed */}
            {(pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={fitFloorToViewport}
                className="absolute bottom-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-sengol/50 bg-chamber-navy/95 px-3.5 py-1.5 font-mono text-xs text-sengol-light shadow-chamber hover:bg-sengol hover:text-chamber-midnight"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset View</span>
              </button>
            )}
          </div>

          {/* Bottom Floor Color Key */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ivory/10 bg-chamber-navy/90 px-5 py-3 text-xs text-ivory/75">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span>Open Table</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full bg-sengol-light" />
                <span>Active Selection</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span>Simulated Hold</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                <span className="h-2.5 w-2.5 rounded-full bg-ivory/40" />
                <span>Demo Occupied</span>
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="text-emerald-300">Green Dots = Lok Sabha Chairs (3)</span>
              <span className="text-ivory/30">·</span>
              <span className="text-rose-300">Red Dots = Rajya Sabha Chairs (2)</span>
            </div>
          </div>

          {/* Optional Keyboard-Friendly Direct Table Index Grid Drawer */}
          {showAccessibleIndex && (
            <div className="border-t border-sengol/30 bg-chamber-navy p-5">
              <p className="mb-3 font-mono text-xs uppercase tracking-wider text-sengol-light">
                Direct Table Index ({filteredTables.length} Showing)
              </p>
              <div className="grid max-h-60 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 lg:grid-cols-8">
                {filteredTables.map((t) => {
                  const active = selectedTableCode === t.tableCode;
                  return (
                    <button
                      key={t.tableCode}
                      type="button"
                      onClick={() => onSelectTable(t)}
                      className={`rounded-editorial border px-2.5 py-2 text-left font-mono text-xs transition ${
                        active
                          ? 'border-sengol bg-sengol text-chamber-midnight font-bold'
                          : 'border-ivory/20 bg-chamber-midnight text-ivory hover:border-sengol'
                      }`}
                    >
                      {t.tableCode}
                      <span className="block text-[9px] opacity-75">R0{t.ringNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MOBILE REDESIGNED TACTILE CHAMBER EXPLORER (< md, 375px) */}
      <div className="space-y-4 md:hidden">
        {/* Compact Ceremonial Dais + Mini Arc Telemetry */}
        <div className="rounded-panel border border-sengol/40 bg-chamber-midnight p-4 text-ivory shadow-chamber">
          <div className="flex items-center gap-3">
            <img
              src="/assets/yds-crest.png"
              alt=""
              aria-hidden="true"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full bg-ivory-soft p-0.5 object-contain ring-1 ring-sengol/60"
            />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sengol-light">
                Sengol Chamber · Mobile Explorer
              </p>
              <p className="font-display text-xl font-semibold text-ivory">
                Select a Parliamentary Table
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-ivory/10 pt-3 font-mono text-[11px]">
            <div className="rounded-editorial bg-loksabha/25 px-3 py-2 text-emerald-200">
              West &amp; East Rings: {geometry.rings.length}
            </div>
            <div className="rounded-editorial bg-chamber-navy px-3 py-2 text-sengol-light">
              Showing {filteredTables.length} / {tables.length}
            </div>
          </div>
        </div>

        {/* Tactile Mobile Table Card List */}
        <div className="grid grid-cols-1 gap-3">
          {filteredTables.map((t) => {
            const active = selectedTableCode === t.tableCode;
            const isReserved = t.status === 'simulated-reserved';
            const isHold = t.status === 'simulated-hold';

            return (
              <button
                key={t.tableCode}
                type="button"
                onClick={() => onSelectTable(t)}
                aria-pressed={active}
                className={`flex w-full flex-col gap-3 rounded-panel border p-4 text-left transition ${
                  active
                    ? 'border-sengol bg-chamber-navy text-ivory shadow-chamber ring-2 ring-sengol/60'
                    : 'border-chamber-navy/20 bg-ivory-soft text-chamber-navy hover:border-sengol'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        active ? 'text-sengol-light' : 'text-chamber-navy'
                      }`}
                    >
                      {t.tableCode}
                    </span>
                    <span
                      className={`font-mono text-[11px] uppercase tracking-wider ${
                        active ? 'text-ivory/75' : 'text-chamber-muted'
                      }`}
                    >
                      Ring 0{t.ringNumber} · {t.wing === 'west' ? 'West Wing' : 'East Wing'}
                    </span>
                  </div>

                  <StatusBadge
                    tone={
                      active
                        ? 'sengol'
                        : isReserved
                          ? 'neutral'
                          : isHold
                            ? 'provisional'
                            : 'confirmed'
                    }
                    onDark={active}
                  >
                    {active ? 'Selected' : isReserved ? 'Demo Taken' : isHold ? 'Hold' : 'Open'}
                  </StatusBadge>
                </div>

                {/* 5 Visual House Chairs */}
                <div className="flex items-center justify-between gap-2 rounded-editorial bg-black/5 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    {t.seats.map((seat, idx) => (
                      <React.Fragment key={seat.seatCode}>
                        {idx > 0 && t.seats[idx - 1].house !== seat.house && (
                          <span
                            className={`mx-1 h-3 w-px ${
                              active ? 'bg-ivory/25' : 'bg-chamber-navy/20'
                            }`}
                          />
                        )}
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-semibold ${
                            seat.house === 'LOK_SABHA'
                              ? 'bg-loksabha text-ivory'
                              : 'bg-rajyasabha text-ivory'
                          }`}
                        >
                          {seat.house === 'LOK_SABHA' ? 'L' : 'R'}
                        </span>
                      </React.Fragment>
                    ))}
                  </div>
                  <span
                    className={`font-mono text-[11px] ${
                      active ? 'text-sengol-light' : 'text-chamber-muted'
                    }`}
                  >
                    3 LS · 2 RS Chairs
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
