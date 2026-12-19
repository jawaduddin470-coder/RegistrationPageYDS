import type { WingSide } from '../../services';

export interface Bench3DTransform {
  tableNumber: number;
  tableCode: string;
  label: string;
  ringNumber: number;
  wing: WingSide;
  /** Which wedge block (0 = nearest South central aisle, higher = closer to Dais) */
  wedgeIndex: number;
  /** Arc center point on the bench desk line (for fallback positioning / hit tests) */
  x: number;
  z: number;
  floorY: number;
  /** Y rotation at arc midpoint so local +Z faces inward toward (0, daisFocusZ) */
  rotationY: number;
  /** True curved concentric bench parameters around (0, 0) */
  deskInnerR: number;
  deskOuterR: number;
  chairRadius: number;
  /** Polar angle from +Z (South = 0, East = +, West = -) */
  startPhi: number;
  endPhi: number;
  midPhi: number;
  /** Approximate arc length in meters along desk centerline */
  deskWidth: number;
  /** World-space anchor floating slightly above the curved bench for the crisp HTML T-XX pill */
  labelAnchor: [number, number, number];
  /** World-space position of the eye-level Delegate POV looking straight at the Speaker's Dais */
  povCameraPos: [number, number, number];
  /** World-space target on the Speaker's Dais / crest */
  povLookAt: [number, number, number];
}

export interface Ring3DSpec {
  ringNumber: number;
  innerRadius: number;
  outerRadius: number;
  deskInnerR: number;
  deskOuterR: number;
  chairRadius: number;
  riserHeight: number;
  westCount: number;
  eastCount: number;
}

export interface Parliament3DGeometry {
  daisWallZ: number;
  daisCenterZ: number;
  daisFocusY: number;
  clerksTableZ: number;
  wallRadius: number;
  wallHeight: number;
  wedgesPerSide: number;
  southAisleHalfRad: number;
  wingOuterPhi: number;
  rings: Ring3DSpec[];
  benches: Bench3DTransform[];
  wideCameraPos: [number, number, number];
  wideCameraTarget: [number, number, number];
  overheadCameraPos: [number, number, number];
  daisCameraPos: [number, number, number];
  sideCameraPos: [number, number, number];
}

const FIRST_RING_INNER = 6.4;
const RING_RADIAL_STEP = 1.92;
const DESK_DEPTH = 0.56;
const RISER_STEP_HEIGHT = 0.25;
const SOUTH_AISLE_WIDTH = 1.38;
const RADIAL_AISLE_WIDTH = 0.72;

/**
 * Computes true concentric curved horseshoe wedge blocks (matching the YDS target Parliament image):
 * - 40 tables: 8 radial wedge blocks (4 West + 4 East) × 5 stepped concentric rings.
 * - 60 tables: 10 radial wedge blocks (5 West + 5 East) × 6 stepped concentric rings.
 * - 80 tables: 10 radial wedge blocks (5 West + 5 East) × 8 stepped concentric rings.
 * - Arbitrary counts expand rings cleanly without ever overlapping desks or clipping aisles.
 */
export function computeParliament3DGeometry(totalTables: number): Parliament3DGeometry {
  const safeTotal = Math.max(4, totalTables);

  // Balanced symmetrical wedge architecture per capacity tier
  const wedgesPerSide = safeTotal <= 44 ? 4 : safeTotal <= 84 ? 5 : 6;
  const totalWedges = wedgesPerSide * 2;
  const ringCount = Math.max(1, Math.ceil(safeTotal / totalWedges));

  // Horseshoe angular span from +Z (South = 0) sweeping toward North Dais:
  // ~10.5°..114° gives a majestic amphitheater embracing the Clerks' Table & Dais
  const southAisleHalfRad = 0.11;
  const wingOuterPhi = safeTotal <= 44 ? 1.98 : 2.04;
  const wingTotalSweep = wingOuterPhi - southAisleHalfRad;
  const wedgePitchRad = wingTotalSweep / wedgesPerSide;

  const rings: Ring3DSpec[] = [];
  let remaining = safeTotal;

  for (let ringIdx = 0; ringIdx < ringCount; ringIdx++) {
    const innerRadius = FIRST_RING_INNER + ringIdx * RING_RADIAL_STEP;
    const outerRadius = innerRadius + RING_RADIAL_STEP;
    // Desk sits near inner lip of each stepped terrace; 5 armchairs sit slightly behind it
    const deskInnerR = innerRadius + 0.18;
    const deskOuterR = deskInnerR + DESK_DEPTH;
    const chairRadius = deskOuterR + 0.56;
    const riserHeight = ringIdx * RISER_STEP_HEIGHT;

    const assigned = Math.min(remaining, totalWedges);
    const westCount = Math.ceil(assigned / 2);
    const eastCount = Math.floor(assigned / 2);

    rings.push({
      ringNumber: ringIdx + 1,
      innerRadius,
      outerRadius,
      deskInnerR,
      deskOuterR,
      chairRadius,
      riserHeight,
      westCount,
      eastCount,
    });
    remaining -= assigned;
  }

  const maxOuterRadius = rings[rings.length - 1]?.outerRadius ?? 16.0;
  const wallRadius = maxOuterRadius + 1.85;
  const wallHeight = 19.2 + Math.max(0, ringCount - 5) * 1.1;

  // Monumental North Dais tucked cleanly against the curved northern wall bay
  const daisWallZ = -(wallRadius - 2.35);
  const daisCenterZ = daisWallZ + 2.75;
  const daisFocusY = 2.65;
  const clerksTableZ = -2.25;

  const benches: Bench3DTransform[] = [];
  let tableNum = 1;

  for (const ring of rings) {
    const deskMidR = (ring.deskInnerR + ring.deskOuterR) * 0.5;
    // Keep crisp carpeted radial aisles of roughly constant physical width
    const aisleGapRad = Math.min(wedgePitchRad * 0.28, RADIAL_AISLE_WIDTH / deskMidR);
    const southGapRad = Math.max(southAisleHalfRad, SOUTH_AISLE_WIDTH / (2 * deskMidR));

    const buildBench = (wing: WingSide, wedgeIdx: number) => {
      const sign = wing === 'east' ? 1 : -1;
      const baseStart = southAisleHalfRad + wedgeIdx * wedgePitchRad;
      const baseEnd = baseStart + wedgePitchRad;

      // Apply exact aisle margin on south-facing and adjacent radial edges
      const innerEdge = wedgeIdx === 0 ? Math.max(baseStart, southGapRad) : baseStart + aisleGapRad * 0.5;
      const outerEdge = baseEnd - aisleGapRad * 0.5;

      // Keep polar angle strictly sorted (startPhi < endPhi)
      const phiA = sign * innerEdge;
      const phiB = sign * outerEdge;
      const startPhi = Math.min(phiA, phiB);
      const endPhi = Math.max(phiA, phiB);
      const midPhi = (startPhi + endPhi) * 0.5;

      // Desk midpoint world coords (remember: phi = 0 is +Z South, +phi sweeps toward +X East)
      const x = deskMidR * Math.sin(midPhi);
      const z = deskMidR * Math.cos(midPhi);

      // Face directly inward toward the Speaker's Dais
      const dx = 0 - x;
      const dz = daisCenterZ - z;
      const rotationY = Math.atan2(dx, dz);

      const deskWidth = deskMidR * (endPhi - startPhi);

      // Crisp floating pill anchor positioned right over center of the curved mahogany desktop
      const labelAnchor: [number, number, number] = [
        (deskMidR + 0.05) * Math.sin(midPhi),
        ring.riserHeight + 1.18,
        (deskMidR + 0.05) * Math.cos(midPhi),
      ];

      // Delegate Eye-Level POV seated directly behind the bench looking across desk & Clerks' Table at Dais
      const eyeR = ring.chairRadius + 0.95;
      const eyeX = eyeR * Math.sin(midPhi);
      const eyeZ = eyeR * Math.cos(midPhi);
      const eyeY = ring.riserHeight + 1.54;

      const padded = String(tableNum).padStart(2, '0');
      benches.push({
        tableNumber: tableNum,
        tableCode: `T-${padded}`,
        label: `Table ${padded}`,
        ringNumber: ring.ringNumber,
        wing,
        wedgeIndex: wedgeIdx,
        x,
        z,
        floorY: ring.riserHeight,
        rotationY,
        deskInnerR: ring.deskInnerR,
        deskOuterR: ring.deskOuterR,
        chairRadius: ring.chairRadius,
        startPhi,
        endPhi,
        midPhi,
        deskWidth,
        labelAnchor,
        povCameraPos: [eyeX, eyeY, eyeZ],
        povLookAt: [0, daisFocusY - 0.95, daisCenterZ],
      });
      tableNum += 1;
    };

    // Place inner-to-dais West wedges, then East wedges cleanly per ring so ring numbering matches expectations
    // (T-01.. sits front-row center closest to the Clerks' Table & Dais!)
    for (let w = 0; w < ring.westCount; w++) {
      buildBench('west', w);
    }
    for (let e = 0; e < ring.eastCount; e++) {
      buildBench('east', e);
    }
  }

  // Elevated wide horseshoe establishing camera — frames ALL curved rings (T01..T40+),
  // Clerks' Table, Speaker's Dais, banker's lamps, parlour palms & sweeping mezzanine balconies!
  const scaleFactor = Math.max(1, maxOuterRadius / 16.0);
  const wideCameraPos: [number, number, number] = [
    0,
    Math.min(wallHeight - 2.2, 15.6 * scaleFactor),
    Math.min(wallRadius - 1.2, 17.6 * scaleFactor),
  ];
  const wideCameraTarget: [number, number, number] = [0, 0.25, -2.0 * scaleFactor];

  return {
    daisWallZ,
    daisCenterZ,
    daisFocusY,
    clerksTableZ,
    wallRadius,
    wallHeight,
    wedgesPerSide,
    southAisleHalfRad,
    wingOuterPhi,
    rings,
    benches,
    wideCameraPos,
    wideCameraTarget,
    // Strictly centered below ceiling dome beams
    overheadCameraPos: [0, wallHeight - 1.8, 0.8 * scaleFactor],
    daisCameraPos: [0, 3.6, daisCenterZ + 2.4],
    sideCameraPos: [-Math.min(wallRadius - 2.4, 14.2 * scaleFactor), 8.2 * scaleFactor, 7.8 * scaleFactor],
  };
}
