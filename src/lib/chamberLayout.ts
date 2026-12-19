import type { WingSide } from '../services/registrationService';

export interface PositionedTableNode {
  tableNumber: number;
  tableCode: string;
  label: string;
  ringNumber: number;
  wing: WingSide;
  wingSlotIndex: number;
  x: number;
  y: number;
  rotationDeg: number;
}

export interface ChamberRingGeometry {
  ringNumber: number;
  rx: number;
  ry: number;
  westCount: number;
  eastCount: number;
}

export interface ComputedChamberGeometry {
  canvasWidth: number;
  canvasHeight: number;
  daisX: number;
  daisY: number;
  rings: ChamberRingGeometry[];
  nodes: PositionedTableNode[];
}

const MIN_DESK_ARC_PITCH = 140;
const BASE_RX = 420;
const BASE_RY = 300;
const STEP_RX = 152;
const STEP_RY = 128;

/**
 * Estimates elliptical arc length (pixels) between two angles (radians).
 */
function sampleWingArcLength(rx: number, ry: number, startRad: number, endRad: number): number {
  const steps = 40;
  let total = 0;
  let prevX = rx * Math.cos(startRad);
  let prevY = ry * Math.sin(startRad);
  for (let i = 1; i <= steps; i++) {
    const t = startRad + ((endRad - startRad) * i) / steps;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    total += Math.hypot(x - prevX, y - prevY);
    prevX = x;
    prevY = y;
  }
  return total;
}

/**
 * Generates non-overlapping concentric semi-elliptical parliamentary coordinates
 * for any configurable `totalTables` count, expanding smoothly into outer rings
 * split symmetrically across West & East parliamentary wings.
 */
export function computeChamberGeometry(totalTables: number): ComputedChamberGeometry {
  const safeTotal = Math.max(2, totalTables);
  const ringsPlan: {
    ringNumber: number;
    rx: number;
    ry: number;
    westCount: number;
    eastCount: number;
  }[] = [];

  const degToRad = (d: number) => (d * Math.PI) / 180;
  // West Wing sweeps outer horizontal left (173deg) down toward central aisle (105deg)
  const westStart = degToRad(173);
  const westEnd = degToRad(105);
  // East Wing sweeps central aisle (75deg) outward to horizontal right (7deg)
  const eastStart = degToRad(75);
  const eastEnd = degToRad(7);

  let remaining = safeTotal;
  let ringIdx = 0;

  while (remaining > 0) {
    const rx = BASE_RX + ringIdx * STEP_RX;
    const ry = BASE_RY + ringIdx * STEP_RY;
    const wingArc = sampleWingArcLength(rx, ry, westEnd, westStart);
    const maxPerWing = Math.max(3, Math.floor(wingArc / MIN_DESK_ARC_PITCH));
    const maxInRing = maxPerWing * 2;
    const assignedInRing = Math.min(remaining, maxInRing);

    const westCount = Math.ceil(assignedInRing / 2);
    const eastCount = Math.floor(assignedInRing / 2);

    ringsPlan.push({
      ringNumber: ringIdx + 1,
      rx,
      ry,
      westCount,
      eastCount,
    });

    remaining -= assignedInRing;
    ringIdx += 1;
  }

  const maxRx = ringsPlan[ringsPlan.length - 1]?.rx ?? BASE_RX;
  const maxRy = ringsPlan[ringsPlan.length - 1]?.ry ?? BASE_RY;

  const canvasWidth = Math.max(1080, (maxRx + 150) * 2);
  const daisX = canvasWidth / 2;
  const daisY = 128;
  const canvasHeight = daisY + maxRy + 165;

  const nodes: PositionedTableNode[] = [];
  let runningTableNum = 1;

  for (const ring of ringsPlan) {
    // West Wing positions evenly spaced along arc
    for (let i = 0; i < ring.westCount; i++) {
      const ratio = ring.westCount === 1 ? 0.5 : i / (ring.westCount - 1);
      // Sweep from central aisle outward OR outer edge inward; keeping low numbers near aisle-center inner crescent
      const theta = westEnd + (westStart - westEnd) * ratio;
      const x = daisX + ring.rx * Math.cos(theta);
      const y = daisY + ring.ry * Math.sin(theta);
      const rotationDeg = Math.round(((Math.atan2(y - daisY, x - daisX) * 180) / Math.PI - 90) * 10) / 10;

      const padded = String(runningTableNum).padStart(2, '0');
      nodes.push({
        tableNumber: runningTableNum,
        tableCode: `T-${padded}`,
        label: `Table ${padded}`,
        ringNumber: ring.ringNumber,
        wing: 'west',
        wingSlotIndex: i + 1,
        x,
        y,
        rotationDeg,
      });
      runningTableNum += 1;
    }

    // East Wing positions mirrored symmetrically from aisle outward
    for (let i = 0; i < ring.eastCount; i++) {
      const ratio = ring.eastCount === 1 ? 0.5 : i / (ring.eastCount - 1);
      const theta = eastStart - (eastStart - eastEnd) * ratio;
      const x = daisX + ring.rx * Math.cos(theta);
      const y = daisY + ring.ry * Math.sin(theta);
      const rotationDeg = Math.round(((Math.atan2(y - daisY, x - daisX) * 180) / Math.PI - 90) * 10) / 10;

      const padded = String(runningTableNum).padStart(2, '0');
      nodes.push({
        tableNumber: runningTableNum,
        tableCode: `T-${padded}`,
        label: `Table ${padded}`,
        ringNumber: ring.ringNumber,
        wing: 'east',
        wingSlotIndex: i + 1,
        x,
        y,
        rotationDeg,
      });
      runningTableNum += 1;
    }
  }

  return {
    canvasWidth,
    canvasHeight,
    daisX,
    daisY,
    rings: ringsPlan,
    nodes,
  };
}
