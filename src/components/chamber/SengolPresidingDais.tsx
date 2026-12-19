import React from 'react';

interface SengolPresidingDaisProps {
  daisX: number;
  daisY: number;
  configuredTables: number;
  openCount: number;
}

/**
 * Architectural Presiding Officer Dais placed at the north apex of the Bicameral Chamber.
 * Establishes the ceremonial Sengol center axis separating West and East Parliamentary Wings.
 */
export const SengolPresidingDais: React.FC<SengolPresidingDaisProps> = ({
  daisX,
  daisY,
  configuredTables,
  openCount,
}) => {
  return (
    <div
      style={{
        left: `${daisX}px`,
        top: `${daisY}px`,
        transform: 'translate(-50%, -50%)',
      }}
      className="pointer-events-none absolute z-10 flex flex-col items-center select-none"
    >
      {/* Dais Architectural Plinth */}
      <div className="relative flex flex-col items-center rounded-b-[48px] rounded-t-2xl border border-sengol/50 bg-chamber-navy/95 px-8 py-4 shadow-chamber backdrop-blur-md">
        <div className="flex items-center gap-3">
          <img
            src="/assets/yds-crest.png"
            alt=""
            aria-hidden="true"
            width={34}
            height={34}
            className="h-8 w-8 rounded-full bg-ivory-soft p-0.5 object-contain ring-1 ring-sengol/70"
          />
          <div className="text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-sengol-light">
              Sengol Presiding Dais
            </p>
            <p className="font-display text-lg font-semibold leading-tight text-ivory">
              Chair of Parliament
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-3 border-t border-sengol/25 pt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ivory/75">
          <span>{configuredTables} Tables Configured</span>
          <span className="text-sengol" aria-hidden="true">
            •
          </span>
          <span className="text-emerald-300">{openCount} Open Slots</span>
        </div>
      </div>

      {/* Subtle gold ceremonial stem projecting downward into the aisle */}
      <div
        aria-hidden="true"
        className="h-10 w-[2px] bg-gradient-to-b from-sengol via-sengol/40 to-transparent"
      />
    </div>
  );
};
