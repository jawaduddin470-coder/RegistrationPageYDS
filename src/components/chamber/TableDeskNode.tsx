import React from 'react';
import type { PositionedTableNode } from '../../lib/chamberLayout';
import type { TableAllocationSnapshot } from '../../services';

interface TableDeskNodeProps {
  position: PositionedTableNode;
  allocation: TableAllocationSnapshot;
  isSelected: boolean;
  isDimmed: boolean;
  onSelect: (allocation: TableAllocationSnapshot) => void;
}

/**
 * Interactive Parliamentary Desk node seated along a concentric chamber ring.
 * Displays 3 Lok Sabha (Emerald) + 2 Rajya Sabha (Crimson) chairs wrapping each desk.
 */
export const TableDeskNode: React.FC<TableDeskNodeProps> = ({
  position,
  allocation,
  isSelected,
  isDimmed,
  onSelect,
}) => {
  const isReserved = allocation.status === 'simulated-reserved';
  const isHold = allocation.status === 'simulated-hold';

  // Clamp subtle bench rotation so every curved ring feels organic while typography stays effortless to read
  const subtleBenchTilt = Math.max(-28, Math.min(28, position.rotationDeg * 0.45));

  const frameClasses = isSelected
    ? 'border-sengol bg-sengol/20 shadow-[0_0_24px_rgba(198,155,75,0.45)] ring-2 ring-sengol-light scale-110 z-30'
    : isReserved
      ? 'border-ivory/20 bg-chamber-slate/65 opacity-60 hover:opacity-85 hover:border-ivory/40'
      : isHold
        ? 'border-amber-400/55 bg-amber-950/35 hover:border-amber-300'
        : position.wing === 'west'
          ? 'border-loksabha/65 bg-chamber-navy/92 hover:border-sengol hover:bg-loksabha/20'
          : 'border-rajyasabha/65 bg-chamber-navy/92 hover:border-sengol hover:bg-rajyasabha/20';

  const statusText = isSelected
    ? 'Selected'
    : isReserved
      ? 'Simulated Occupied'
      : isHold
        ? 'Simulated Hold'
        : 'Open';

  return (
    <button
      type="button"
      onClick={() => onSelect(allocation)}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: `translate(-50%, -50%) rotate(${subtleBenchTilt}deg)`,
      }}
      aria-pressed={isSelected}
      aria-label={`${allocation.label}, Ring ${allocation.ringNumber}, ${
        allocation.wing === 'west' ? 'West Wing' : 'East Wing'
      }, ${statusText}, ${allocation.seats.length} chairs`}
      className={`group absolute flex w-[94px] flex-col items-center rounded-xl border px-2 py-2 text-center transition-all duration-200 focus-visible:z-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sengol-light ${frameClasses} ${
        isDimmed ? 'opacity-20 pointer-events-none' : ''
      }`}
    >
      {/* Top Bar: Table Code + Availability Dot */}
      <div className="flex w-full items-center justify-between gap-1">
        <span
          className={`font-mono text-[11px] font-bold tracking-wider tabular-nums ${
            isSelected ? 'text-sengol-light' : 'text-ivory'
          }`}
        >
          {allocation.tableCode}
        </span>
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${
            isSelected
              ? 'bg-sengol-light shadow-[0_0_8px_#e4c887]'
              : isReserved
                ? 'bg-ivory/40'
                : isHold
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
          }`}
        />
      </div>

      {/* Chair Dots Row: Lok Sabha Emerald + Divider + Rajya Sabha Crimson */}
      <div className="mt-2 flex items-center justify-center gap-1" aria-hidden="true">
        {allocation.seats.map((seat, idx) => {
          const isLs = seat.house === 'LOK_SABHA';
          return (
            <React.Fragment key={seat.seatCode}>
              {idx > 0 && allocation.seats[idx - 1].house !== seat.house && (
                <span className="mx-0.5 h-2.5 w-px bg-ivory/25" />
              )}
              <span
                className={`h-2.5 w-2.5 rounded-full ring-1 ${
                  isLs
                    ? isReserved
                      ? 'bg-loksabha/50 ring-loksabha/40'
                      : 'bg-emerald-500 ring-emerald-200/50'
                    : isReserved
                      ? 'bg-rajyasabha/50 ring-rajyasabha/40'
                      : 'bg-rose-500 ring-rose-200/50'
                }`}
              />
            </React.Fragment>
          );
        })}
      </div>

      {/* Tiny Footer Indicator */}
      <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ivory/65">
        {isSelected ? 'Selected' : isReserved ? 'Demo' : isHold ? 'Hold' : '3L · 2R'}
      </span>
    </button>
  );
};
