import * as THREE from 'three';
import type { TableAllocationSnapshot } from '../../services';
import {
  computeParliament3DGeometry,
  type Bench3DTransform,
  type Parliament3DGeometry,
} from './parliament3DLayout';
import {
  createParliamentTextures,
  type ChamberVisualTheme,
  type ParliamentTextureSet,
} from './parliamentTextures';

export interface BenchVisualHandles {
  tableCode: string;
  group: THREE.Group;
  hitBox: THREE.Mesh;
  trimMat: THREE.MeshStandardMaterial;
  rimMesh: THREE.Mesh;
  rimMat: THREE.MeshBasicMaterial;
  labelAnchor: THREE.Vector3;
  baseStatus: TableAllocationSnapshot['status'];
  lastVisualState?: string;
}

export interface BuiltParliamentScene {
  scene: THREE.Scene;
  geometry: Parliament3DGeometry;
  benchHandles: Map<string, BenchVisualHandles>;
  interactiveTargets: THREE.Object3D[];
  applyTheme: (theme: ChamberVisualTheme) => void;
  updateTableStates: (
    tables: TableAllocationSnapshot[],
    selectedCode: string | null,
    hoveredCode: string | null,
  ) => void;
  dispose: () => void;
}

/**
 * Generates an exact world-aligned curved arc segment (yBottom..yBottom+height)
 * matching polar convention: x = r * sin(phi), z = r * cos(phi).
 * Optionally normalizes top UVs to world-XZ [0..1] for seamless royal damask carpet across rings.
 */
function makeCurvedArcExtrusion(
  innerR: number,
  outerR: number,
  startPhi: number,
  endPhi: number,
  height: number,
  yBottom: number,
  segments = 24,
  options?: {
    bevelEnabled?: boolean;
    bevelSize?: number;
    bevelThickness?: number;
    worldUvSpan?: number;
  },
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const minPhi = Math.min(startPhi, endPhi);
  const maxPhi = Math.max(startPhi, endPhi);

  for (let i = 0; i <= segments; i++) {
    const phi = minPhi + (i / segments) * (maxPhi - minPhi);
    const sx = innerR * Math.sin(phi);
    const sy = innerR * Math.cos(phi);
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  for (let i = segments; i >= 0; i--) {
    const phi = minPhi + (i / segments) * (maxPhi - minPhi);
    shape.lineTo(outerR * Math.sin(phi), outerR * Math.cos(phi));
  }
  shape.closePath();

  const bevelEnabled = options?.bevelEnabled ?? false;
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height),
    bevelEnabled,
    bevelSegments: bevelEnabled ? 2 : 1,
    steps: 1,
    bevelSize: options?.bevelSize ?? 0.02,
    bevelThickness: options?.bevelThickness ?? 0.02,
    curveSegments: segments,
  });

  // Rotate +PI/2 around X: (sx, sy, sz) -> (sx, -sz, sy), then translate top cleanly to yBottom+height
  geom.rotateX(Math.PI / 2);
  geom.translate(0, yBottom + height, 0);

  if (options?.worldUvSpan) {
    const span = options.worldUvSpan;
    const pos = geom.attributes.position;
    const uv = geom.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / span + 0.5, pos.getZ(i) / span + 0.5);
    }
    uv.needsUpdate = true;
  } else {
    // Convert raw meter UVs to pleasing wood/brass scale
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.35, uv.getY(i) * 0.35);
    }
    uv.needsUpdate = true;
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates flat curved horizontal annular surface with seamless world-XZ UVs.
 */
function makeFlatAnnularShape(
  innerR: number,
  outerR: number,
  startPhi: number,
  endPhi: number,
  y: number,
  worldUvSpan: number,
  segments = 48,
): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const minPhi = Math.min(startPhi, endPhi);
  const maxPhi = Math.max(startPhi, endPhi);

  for (let i = 0; i <= segments; i++) {
    const phi = minPhi + (i / segments) * (maxPhi - minPhi);
    const sx = innerR * Math.sin(phi);
    const sy = innerR * Math.cos(phi);
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  for (let i = segments; i >= 0; i--) {
    const phi = minPhi + (i / segments) * (maxPhi - minPhi);
    shape.lineTo(outerR * Math.sin(phi), outerR * Math.cos(phi));
  }
  shape.closePath();

  const geom = new THREE.ShapeGeometry(shape, segments);
  geom.rotateX(Math.PI / 2);
  geom.translate(0, y, 0);

  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / worldUvSpan + 0.5, pos.getZ(i) / worldUvSpan + 0.5);
  }
  uv.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an authentic tufted leather wingback parliamentary armchair (local +Z faces Speaker's Dais).
 */
function createWingbackChair(
  leatherMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial,
  brassMat: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(item: T) => T,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  // Base frame + 4 tapered mahogany legs
  const legGeom = track(new THREE.CylinderGeometry(0.028, 0.02, 0.34, 8));
  const legOffsets: [number, number][] = [
    [-0.19, -0.17],
    [0.19, -0.17],
    [-0.19, 0.17],
    [0.19, 0.17],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeom, woodMat);
    leg.position.set(lx, 0.17, lz);
    g.add(leg);
  }

  // Carved apron rail
  const apron = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.06, 0.42)), woodMat);
  apron.position.set(0, 0.35, 0);
  g.add(apron);

  // Tufted leather seat cushion
  const cushion = new THREE.Mesh(track(new THREE.BoxGeometry(0.43, 0.09, 0.41)), leatherMat);
  cushion.position.set(0, 0.425, 0.01);
  cushion.castShadow = true;
  g.add(cushion);

  // High contoured backrest (at local -Z, facing +Z!)
  const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.56, 0.1)), leatherMat);
  back.position.set(0, 0.72, -0.18);
  back.rotation.x = -0.11;
  back.castShadow = true;
  g.add(back);

  // Rounded mahogany crest rail & subtle brass stud trim across upper edge
  const crest = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.045, 0.47, 10)), woodMat);
  crest.rotation.z = Math.PI / 2;
  crest.position.set(0, 1.0, -0.215);
  g.add(crest);

  const brassStud = new THREE.Mesh(track(new THREE.BoxGeometry(0.40, 0.016, 0.018)), brassMat);
  brassStud.position.set(0, 0.94, -0.13);
  g.add(brassStud);

  // Twin curved wooden & padded armrests
  for (const side of [-1, 1]) {
    const armPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.24, 0.05)), woodMat);
    armPost.position.set(side * 0.215, 0.52, 0.14);
    g.add(armPost);
    const armRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.048, 0.36)), woodMat);
    armRail.position.set(side * 0.215, 0.64, -0.01);
    g.add(armRail);
    const armPad = new THREE.Mesh(track(new THREE.BoxGeometry(0.052, 0.025, 0.22)), leatherMat);
    armPad.position.set(side * 0.215, 0.672, -0.02);
    g.add(armPad);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds an iconic warm glowing antique brass & emerald glass Banker's Desk Lamp.
 */
function createBankersLamp(
  brassMat: THREE.MeshStandardMaterial,
  glowTex: THREE.CanvasTexture,
  track: <T extends { dispose: () => void }>(item: T) => T,
  shadeColor = 0x1b6d43,
): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.11, 0.035, 16)), brassMat);
  base.position.y = 0.018;
  g.add(base);

  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.022, 0.32, 10)), brassMat);
  stem.position.y = 0.18;
  g.add(stem);

  const shadeMat = track(
    new THREE.MeshStandardMaterial({
      color: shadeColor,
      emissive: new THREE.Color(0xd29c46),
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.15,
    }),
  );
  const shade = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 14, 1, false, 0, Math.PI)),
    shadeMat,
  );
  shade.rotation.z = Math.PI / 2;
  shade.rotation.x = -Math.PI * 0.5;
  shade.position.set(0, 0.34, 0.02);
  g.add(shade);

  // Soft golden glass bulb halo (restrained museum warmth)
  const bulbGlowMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd584,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const halo = new THREE.Sprite(bulbGlowMat);
  halo.position.set(0, 0.31, 0.03);
  halo.scale.set(0.75, 0.56, 1);
  g.add(halo);

  return g;
}

/**
 * Builds a lush ornamental potted Parlour Palm flanking the Speaker's Dais alcove.
 */
function createPottedPalm(
  brassMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial,
  track: <T extends { dispose: () => void }>(item: T) => T,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  // Carved dark urn + antique brass rim ring
  const urn = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.21, 0.58, 16)), woodMat);
  urn.position.y = 0.29;
  urn.castShadow = true;
  g.add(urn);

  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.028, 10, 20)), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.58;
  g.add(rim);

  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x2a1d13, roughness: 0.95 }));
  const soil = new THREE.Mesh(track(new THREE.CircleGeometry(0.3, 14)), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.57;
  g.add(soil);

  const leafMatA = track(
    new THREE.MeshStandardMaterial({ color: 0x2f5f28, roughness: 0.62, side: THREE.DoubleSide }),
  );
  const leafMatB = track(
    new THREE.MeshStandardMaterial({ color: 0x417433, roughness: 0.58, side: THREE.DoubleSide }),
  );

  // Lush double-tier arching palm fronds radiating outward from urn core
  const frondCount = 18;
  for (let i = 0; i < frondCount; i++) {
    const outerTier = i < 10;
    const angle = (i / (outerTier ? 10 : 8)) * Math.PI * 2 + (outerTier ? 0 : 0.32);
    const tilt = outerTier ? 0.92 + (i % 3) * 0.14 : 0.44 + (i % 2) * 0.18;
    const len = outerTier ? 1.25 + (i % 3) * 0.18 : 0.96 + (i % 3) * 0.16;

    const stemPivot = new THREE.Group();
    stemPivot.position.y = 0.56;
    stemPivot.rotation.y = angle;
    stemPivot.rotation.x = tilt;

    const blade = new THREE.Mesh(
      track(new THREE.ConeGeometry(outerTier ? 0.24 : 0.19, len, 5, 1)),
      i % 2 === 0 ? leafMatA : leafMatB,
    );
    blade.position.y = len * 0.52;
    blade.scale.set(1.0, 1.0, 0.14);
    stemPivot.add(blade);

    g.add(stemPivot);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Constructs the full-scale photorealistic heritage 3D Indian Parliament Rotunda
 * matching the user's supplied target setup image (media_1797705816714_7089e15e.jpg):
 * - Royal emerald / crimson antique-gold floral damask carpet seamless across all rings
 * - Continuous curved honey-mahogany horseshoe benches in radial wedge blocks
 * - Tufted hunter-green (LS) & heritage burgundy (RS) wingback armchairs
 * - Central square Table Officers' / Clerks' Table with glowing banker's lamps
 * - Grand north Speaker's Dais alcove, twin flanking Deputy desks, Sengol, & parlour palms
 * - Double-tier curved mezzanine galleries with miniature upper gallery seating rows
 * - Fluted sandstone Corinthian columns, warm brass wall sconces & soft oculus dome lighting
 */
export function buildParliamentScene(
  tables: TableAllocationSnapshot[],
  initialTheme: ChamberVisualTheme = 'lok-sabha',
): BuiltParliamentScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#281c12');
  scene.fog = new THREE.Fog('#2f2115', 40, 88);

  const geometry = computeParliament3DGeometry(tables.length);
  const textures: ParliamentTextureSet = createParliamentTextures();
  const extraDisposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    extraDisposables.push(item);
    return item;
  };

  // Load official YDS crest for Speaker's Dais medallion
  const textureLoader = new THREE.TextureLoader();
  const crestTex = track(
    textureLoader.load('/assets/yds-crest.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
    }),
  );

  // ---------------- HERITAGE PBR MATERIALS (ZERO NEON) ----------------
  const matMahoganyTop = track(
    new THREE.MeshStandardMaterial({
      map: textures.mahoganyMap,
      bumpMap: textures.mahoganyBump,
      bumpScale: 0.018,
      color: 0xb26a30,
      roughness: 0.42,
      metalness: 0.05,
    }),
  );

  const matMahoganyPanel = track(
    new THREE.MeshStandardMaterial({
      map: textures.mahoganyPanelMap,
      bumpMap: textures.mahoganyPanelBump,
      bumpScale: 0.045,
      color: 0x8e4f23,
      roughness: 0.4,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }),
  );

  const matMahoganyDark = track(
    new THREE.MeshStandardMaterial({
      map: textures.mahoganyMap,
      color: 0x4b2912,
      roughness: 0.46,
      metalness: 0.04,
    }),
  );

  const matBrass = track(
    new THREE.MeshStandardMaterial({
      color: 0xc99c45,
      roughness: 0.28,
      metalness: 0.84,
    }),
  );

  const matSandstone = track(
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneMap,
      bumpMap: textures.sandstoneBump,
      bumpScale: 0.055,
      color: 0xc1a47b,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const matSandstoneTrim = track(
    new THREE.MeshStandardMaterial({
      color: 0xaa8d63,
      roughness: 0.76,
      metalness: 0.04,
    }),
  );

  const matGreenMarble = track(
    new THREE.MeshStandardMaterial({
      map: textures.greenMarbleMap,
      roughness: 0.26,
      metalness: 0.08,
    }),
  );

  const matEmeraldLeather = track(
    new THREE.MeshStandardMaterial({
      color: 0x154b32,
      roughness: 0.42,
      metalness: 0.08,
    }),
  );

  const matOxbloodLeather = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c2028,
      roughness: 0.46,
      metalness: 0.06,
    }),
  );

  const matPaper = track(
    new THREE.MeshStandardMaterial({
      map: textures.paperMap,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const matMic = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.35, metalness: 0.75 }),
  );

  const matAoDecal = track(
    new THREE.MeshBasicMaterial({
      map: textures.aoFloorMap,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );

  // Seamless dense royal floral damask carpet — fine tapestry scale matching reference photo!
  const worldSpan = geometry.wallRadius * 2;
  const emeraldRiserTex = track(textures.damaskEmeraldMap.clone());
  emeraldRiserTex.needsUpdate = true;
  emeraldRiserTex.repeat.set(17, 17);
  const crimsonRiserTex = track(textures.damaskCrimsonMap.clone());
  crimsonRiserTex.needsUpdate = true;
  crimsonRiserTex.repeat.set(17, 17);
  const emeraldBump = track(textures.damaskEmeraldBump.clone());
  emeraldBump.needsUpdate = true;
  emeraldBump.repeat.set(17, 17);
  const crimsonBump = track(textures.damaskCrimsonBump.clone());
  crimsonBump.needsUpdate = true;
  crimsonBump.repeat.set(17, 17);

  const matCarpetMain = track(
    new THREE.MeshStandardMaterial({
      map: emeraldRiserTex,
      bumpMap: emeraldBump,
      bumpScale: 0.032,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const matWestCarpet = track(
    new THREE.MeshStandardMaterial({
      map: emeraldRiserTex,
      bumpMap: emeraldBump,
      bumpScale: 0.032,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const matEastCarpet = track(
    new THREE.MeshStandardMaterial({
      map: emeraldRiserTex,
      bumpMap: emeraldBump,
      bumpScale: 0.032,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  // ---------------- LIGHTING RIG (WARM COZY MUSEUM ARCHITECTURAL BALANCE) ----------------
  const hemiLight = new THREE.HemisphereLight(0xffedd0, 0x2c1a0c, 0.72);
  scene.add(hemiLight);

  // Warm angled overhead key light casting crisp bench shadows without flat specular blowout
  const keyLight = new THREE.DirectionalLight(0xffe0ad, 1.48);
  keyLight.position.set(11, geometry.wallHeight + 5, 13);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  const sBound = geometry.wallRadius * 1.15;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = geometry.wallHeight + 28;
  keyLight.shadow.camera.left = -sBound;
  keyLight.shadow.camera.right = sBound;
  keyLight.shadow.camera.top = sBound;
  keyLight.shadow.camera.bottom = -sBound;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // Counter-fill from north Dais side so front raised panels glow cleanly
  const fillLight = new THREE.DirectionalLight(0xffd79e, 0.72);
  fillLight.position.set(-7, 9, -geometry.wallRadius * 0.6);
  scene.add(fillLight);

  // Warm focused spotlight illuminating the Speaker's Dais throne alcove
  const daisSpot = new THREE.SpotLight(0xffe4ae, 42, 32, Math.PI * 0.34, 0.55, 1.15);
  daisSpot.position.set(0, 11.2, geometry.daisCenterZ + 6.5);
  daisSpot.target.position.set(0, 2.0, geometry.daisCenterZ);
  scene.add(daisSpot);
  scene.add(daisSpot.target);

  // ---------------- MAIN SEAMLESS ROYAL DAMASK FLOOR ----------------
  const floorGeom = track(new THREE.CircleGeometry(geometry.wallRadius + 0.4, 96));
  floorGeom.rotateX(-Math.PI / 2);
  // Normalize UVs directly to worldSpan so carpet matches stepped risers seamlessly!
  {
    const pos = floorGeom.attributes.position;
    const uv = floorGeom.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / worldSpan + 0.5, pos.getZ(i) / worldSpan + 0.5);
    }
    uv.needsUpdate = true;
  }
  const floorMesh = new THREE.Mesh(floorGeom, matCarpetMain);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Split floor wing overlays (DoubleSide fixes winding so Joint Sitting splits cleanly down center!)
  const westFloorOverlay = new THREE.Mesh(
    track(
      makeFlatAnnularShape(0.02, geometry.wallRadius - 0.1, -Math.PI, 0, 0.016, worldSpan, 64),
    ),
    matWestCarpet,
  );
  westFloorOverlay.receiveShadow = true;
  westFloorOverlay.visible = false;
  scene.add(westFloorOverlay);

  const eastFloorOverlay = new THREE.Mesh(
    track(
      makeFlatAnnularShape(0.02, geometry.wallRadius - 0.1, 0, Math.PI, 0.016, worldSpan, 64),
    ),
    matEastCarpet,
  );
  eastFloorOverlay.receiveShadow = true;
  eastFloorOverlay.visible = false;
  scene.add(eastFloorOverlay);

  // Continuous antique gold brass border strips running cleanly from South wall straight to Clerks' Table
  const runnerLen = geometry.wallRadius - (geometry.clerksTableZ + 1.25);
  const runnerCenterZ = (geometry.wallRadius + geometry.clerksTableZ + 1.25) * 0.5;
  for (const side of [-1, 1]) {
    const runnerEdge = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.045, 0.012, runnerLen)),
      matBrass,
    );
    runnerEdge.position.set(side * 0.68, 0.02, runnerCenterZ);
    scene.add(runnerEdge);
  }

  // ---------------- STEPPED CONCENTRIC HORSESHOE RISERS ----------------
  for (const ring of geometry.rings) {
    if (ring.riserHeight <= 0.01) continue;

    // West stepped terrace (negative phi -> left wing)
    const westTerrace = new THREE.Mesh(
      track(
        makeCurvedArcExtrusion(
          ring.innerRadius,
          ring.outerRadius,
          -geometry.wingOuterPhi - 0.04,
          -geometry.southAisleHalfRad + 0.01,
          ring.riserHeight,
          0,
          44,
          { worldUvSpan: worldSpan },
        ),
      ),
      matWestCarpet,
    );
    westTerrace.receiveShadow = true;
    westTerrace.castShadow = true;
    scene.add(westTerrace);

    // East stepped terrace (positive phi -> right wing)
    const eastTerrace = new THREE.Mesh(
      track(
        makeCurvedArcExtrusion(
          ring.innerRadius,
          ring.outerRadius,
          geometry.southAisleHalfRad - 0.01,
          geometry.wingOuterPhi + 0.04,
          ring.riserHeight,
          0,
          44,
          { worldUvSpan: worldSpan },
        ),
      ),
      matEastCarpet,
    );
    eastTerrace.receiveShadow = true;
    eastTerrace.castShadow = true;
    scene.add(eastTerrace);

    // Gleaming antique brass stair-nosing along inner riser lip
    for (const [sPhi, ePhi] of [
      [-geometry.wingOuterPhi - 0.04, -geometry.southAisleHalfRad + 0.01],
      [geometry.southAisleHalfRad - 0.01, geometry.wingOuterPhi + 0.04],
    ]) {
      const nosing = new THREE.Mesh(
        track(
          makeCurvedArcExtrusion(
            ring.innerRadius - 0.015,
            ring.innerRadius + 0.045,
            sPhi,
            ePhi,
            0.032,
            ring.riserHeight - 0.012,
            40,
          ),
        ),
        matBrass,
      );
      scene.add(nosing);
    }
  }

  // ---------------- CENTRAL SQUARE TABLE OFFICERS' / CLERKS' TABLE ----------------
  const clerksGroup = new THREE.Group();
  clerksGroup.position.set(0, 0, geometry.clerksTableZ);
  scene.add(clerksGroup);

  const clerksAO = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 4.6)), matAoDecal);
  clerksAO.rotation.x = -Math.PI / 2;
  clerksAO.position.y = 0.018;
  clerksGroup.add(clerksAO);

  // Carved pedestal base & apron
  const clerksBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.92, 0.72, 2.2)), matMahoganyPanel);
  clerksBase.position.y = 0.36;
  clerksBase.castShadow = true;
  clerksBase.receiveShadow = true;
  clerksGroup.add(clerksBase);

  // Thick polished honey-mahogany beveled top
  const clerksTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.26, 0.09, 2.5)), matMahoganyTop);
  clerksTop.position.y = 0.765;
  clerksTop.castShadow = true;
  clerksTop.receiveShadow = true;
  clerksGroup.add(clerksTop);

  // Antique brass corner trim inlaid around tabletop
  const clerksTrim = new THREE.Mesh(track(new THREE.BoxGeometry(3.16, 0.018, 2.4)), matBrass);
  clerksTrim.position.y = 0.812;
  clerksGroup.add(clerksTrim);

  // Center green damask desk blotter inset
  const clerksBlotter = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.04, 0.02, 2.28)),
    matEmeraldLeather,
  );
  clerksBlotter.position.y = 0.815;
  clerksGroup.add(clerksBlotter);

  // Stacks of legislative bills + twin gold banker's lamps
  for (const px of [-0.72, 0.72]) {
    const lamp = createBankersLamp(matBrass, textures.sconceGlowMap, track, 0x17633e);
    lamp.position.set(px, 0.825, -0.58);
    clerksGroup.add(lamp);
  }
  for (const [px, pz, rot] of [
    [-0.95, 0.42, 0.14],
    [0.92, 0.35, -0.18],
    [0.05, 0.15, 0.04],
  ]) {
    const paper = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.024, 0.48)), matPaper);
    paper.position.set(px, 0.838, pz);
    paper.rotation.y = rot;
    clerksGroup.add(paper);
  }

  // Surrounding tufted emerald leather Table Officers' chairs (2 West, 2 East, 1 North)
  const clerksChairPlacements: [number, number, number][] = [
    [-1.92, -0.45, Math.PI / 2],
    [-1.92, 0.45, Math.PI / 2],
    [1.92, -0.45, -Math.PI / 2],
    [1.92, 0.45, -Math.PI / 2],
    [0, -1.55, 0],
  ];
  for (const [cx, cz, crot] of clerksChairPlacements) {
    const c = createWingbackChair(matEmeraldLeather, matMahoganyDark, matBrass, track, 1.04);
    c.position.set(cx, 0, cz);
    c.rotation.y = crot;
    clerksGroup.add(c);
  }

  // ---------------- GRAND NORTH APEX SPEAKER'S DAIS & THRONE ALCOVE ----------------
  const daisGroup = new THREE.Group();
  daisGroup.position.set(0, 0, geometry.daisCenterZ);
  scene.add(daisGroup);

  // Curved 3-step semicircular emerald-damask & green-marble Dais platform
  const stepSpecs = [
    { r: 5.4, h: 0.22 },
    { r: 4.5, h: 0.44 },
    { r: 3.5, h: 0.66 },
  ];
  for (const s of stepSpecs) {
    const platGeom = track(
      new THREE.CylinderGeometry(s.r, s.r + 0.06, s.h, 48, 1, false, -Math.PI * 0.55, Math.PI * 1.1),
    );
    // Normalize Dais step UVs to world XZ so floral damask density matches the floor!
    {
      const pAttr = platGeom.attributes.position;
      const uvAttr = platGeom.attributes.uv;
      for (let i = 0; i < pAttr.count; i++) {
        uvAttr.setXY(
          i,
          pAttr.getX(i) / worldSpan + 0.5,
          (pAttr.getZ(i) + geometry.daisCenterZ - 0.6) / worldSpan + 0.5,
        );
      }
      uvAttr.needsUpdate = true;
    }
    const plat = new THREE.Mesh(platGeom, matCarpetMain);
    plat.position.set(0, s.h * 0.5, -0.6);
    plat.receiveShadow = true;
    plat.castShadow = true;
    daisGroup.add(plat);

    const lip = new THREE.Mesh(
      track(new THREE.TorusGeometry(s.r, 0.025, 8, 44, Math.PI * 1.1)),
      matBrass,
    );
    lip.rotation.x = Math.PI / 2;
    lip.rotation.z = -Math.PI * 0.05;
    lip.position.set(0, s.h, -0.6);
    daisGroup.add(lip);
  }

  // Green marble plinth beneath Speaker's Desk
  const daisMarble = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.14, 1.85)), matGreenMarble);
  daisMarble.position.set(0, 0.73, 0.15);
  daisGroup.add(daisMarble);

  // Speaker's Monumental Carved Mahogany Desk
  const speakerDeskBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.45, 0.92, 1.25)),
    matMahoganyPanel,
  );
  speakerDeskBase.position.set(0, 1.26, 0.35);
  speakerDeskBase.castShadow = true;
  daisGroup.add(speakerDeskBase);

  const speakerDeskTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.72, 0.1, 1.48)),
    matMahoganyTop,
  );
  speakerDeskTop.position.set(0, 1.76, 0.35);
  speakerDeskTop.castShadow = true;
  daisGroup.add(speakerDeskTop);

  // Twin glowing antique banker's lamps on Speaker's Desk!
  for (const lx of [-1.25, 1.25]) {
    const lamp = createBankersLamp(matBrass, textures.sconceGlowMap, track, 0x165e3a);
    lamp.position.set(lx, 1.81, 0.38);
    daisGroup.add(lamp);
  }
  const speakerPaper = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.028, 0.56)), matPaper);
  speakerPaper.position.set(0, 1.82, 0.36);
  daisGroup.add(speakerPaper);

  // Speaker's High-Backed Emerald Leather Throne
  const throne = createWingbackChair(matEmeraldLeather, matMahoganyDark, matBrass, track, 1.38);
  throne.position.set(0, 0.66, -0.82);
  throne.rotation.y = 0;
  daisGroup.add(throne);

  // Standing Ceremonial Gold Sengol beside Speaker's Desk
  const sengolGroup = new THREE.Group();
  sengolGroup.position.set(2.25, 0.66, 0.15);
  const sengolBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.30, 0.18, 16)), matMahoganyDark);
  sengolBase.position.y = 0.09;
  sengolGroup.add(sengolBase);
  const sengolShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.044, 2.2, 16)), matBrass);
  sengolShaft.position.y = 1.25;
  sengolGroup.add(sengolShaft);
  const sengolOrb = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 18, 14)), matBrass);
  sengolOrb.position.y = 2.42;
  sengolGroup.add(sengolOrb);
  const sengolHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: textures.sconceGlowMap,
        color: 0xf4c86a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  sengolHalo.position.set(0, 2.42, 0);
  sengolHalo.scale.set(1.3, 1.3, 1);
  sengolGroup.add(sengolHalo);
  daisGroup.add(sengolGroup);

  // Twin Flanking Deputy / Clerk Desks with glowing banker's lamps & chairs
  for (const side of [-1, 1]) {
    const depGroup = new THREE.Group();
    depGroup.position.set(side * 4.25, 0.22, 0.72);
    depGroup.rotation.y = side * -0.18;

    const depBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, 0.85, 0.96)), matMahoganyPanel);
    depBase.position.y = 0.425;
    depBase.castShadow = true;
    depGroup.add(depBase);

    const depTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.68, 0.08, 1.12)), matMahoganyTop);
    depTop.position.y = 0.89;
    depGroup.add(depTop);

    const depLamp = createBankersLamp(matBrass, textures.sconceGlowMap, track, 0x165e3a);
    depLamp.position.set(side * 0.28, 0.93, 0.04);
    depGroup.add(depLamp);

    const depPaper = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.022, 0.44)), matPaper);
    depPaper.position.set(-side * 0.25, 0.94, 0.14);
    depGroup.add(depPaper);

    const depChair = createWingbackChair(matEmeraldLeather, matMahoganyDark, matBrass, track, 1.0);
    depChair.position.set(0, 0, -0.78);
    depGroup.add(depChair);

    daisGroup.add(depGroup);
  }

  // Grand Carved Mahogany Throne Back Wall & YDS Crest Relief Medallion
  const alcoveBackZ = -2.35;
  const wallBack = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 5.4, 0.48)), matMahoganyPanel);
  wallBack.position.set(0, 2.7, alcoveBackZ);
  wallBack.receiveShadow = true;
  daisGroup.add(wallBack);

  const wallCornice = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 0.42, 0.72)), matMahoganyDark);
  wallCornice.position.set(0, 5.48, alcoveBackZ + 0.08);
  daisGroup.add(wallCornice);

  // Carved pediment & flanked pilasters framing Speaker's Throne
  for (const px of [-2.05, 2.05, -4.4, 4.4]) {
    const pil = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 5.2, 0.65)), matMahoganyDark);
    pil.position.set(px, 2.6, alcoveBackZ + 0.18);
    daisGroup.add(pil);
  }

  // Official YDS Crest Gold-Framed Medallion above Speaker's Throne
  const crestFrame = new THREE.Mesh(track(new THREE.TorusGeometry(0.95, 0.09, 14, 36)), matBrass);
  crestFrame.position.set(0, 3.65, alcoveBackZ + 0.30);
  daisGroup.add(crestFrame);

  const crestDiscMat = track(
    new THREE.MeshStandardMaterial({
      map: crestTex,
      roughness: 0.45,
      metalness: 0.15,
    }),
  );
  const crestDisc = new THREE.Mesh(track(new THREE.CircleGeometry(0.88, 36)), crestDiscMat);
  crestDisc.position.set(0, 3.65, alcoveBackZ + 0.28);
  daisGroup.add(crestDisc);

  // Lush Potted Ornamental Parlour Palms flanking Speaker's Dais alcove!
  for (const side of [-1, 1]) {
    const palm = createPottedPalm(matBrass, matMahoganyDark, track, 1.38);
    palm.position.set(side * 6.55, 0, -0.75);
    daisGroup.add(palm);
  }

  // Heritage Flags flanking the throne pilasters
  const flagMat = track(
    new THREE.MeshStandardMaterial({ map: textures.flagIndiaMap, roughness: 0.65, side: THREE.DoubleSide }),
  );
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.04, 4.0, 10)), matBrass);
    pole.position.set(side * 3.15, 2.0, alcoveBackZ + 0.55);
    daisGroup.add(pole);

    const cloth = new THREE.Mesh(track(new THREE.PlaneGeometry(1.15, 0.72)), flagMat);
    cloth.position.set(side * 3.15 + side * -0.52, 3.55, alcoveBackZ + 0.65);
    cloth.rotation.y = side * 0.25;
    daisGroup.add(cloth);
  }

  // ---------------- TWO-TIER CURVED ROTUNDA, MEZZANINE GALLERIES & SCONCES ----------------
  const wallR = geometry.wallRadius;
  const wallH = geometry.wallHeight;

  // Lower carved mahogany wainscoting wrapping full perimeter
  const lowerWall = new THREE.Mesh(
    track(new THREE.CylinderGeometry(wallR, wallR, 4.8, 72, 1, true)),
    matMahoganyPanel,
  );
  lowerWall.position.y = 2.4;
  scene.add(lowerWall);

  // Upper warm fluted sandstone rotunda wall
  const upperWall = new THREE.Mesh(
    track(new THREE.CylinderGeometry(wallR + 0.08, wallR + 0.08, wallH - 4.4, 72, 1, true)),
    matSandstone,
  );
  upperWall.position.y = 4.6 + (wallH - 4.4) * 0.5;
  scene.add(upperWall);

  // Cornice band ring separating wainscoting from upper gallery tier
  const corniceLower = new THREE.Mesh(
    track(new THREE.TorusGeometry(wallR - 0.12, 0.22, 10, 72)),
    matSandstoneTrim,
  );
  corniceLower.rotation.x = Math.PI / 2;
  corniceLower.position.y = 4.85;
  scene.add(corniceLower);

  // Double-Tier Mezzanine Galleries with Carved Balustrades & Miniature Curved Upper Gallery Seats!
  const balconyLevels = [
    { y: 5.15, depth: 2.35 },
    { y: 9.25, depth: 2.15 },
  ];
  for (const level of balconyLevels) {
    if (level.y > wallH - 3.6) continue;
    const innerBalcR = wallR - level.depth;
    // Wrap balconies continuously sweeping right up to the Speaker's Dais carved mahogany pilasters
    const balcDeck = new THREE.Mesh(
      track(makeCurvedArcExtrusion(innerBalcR, wallR + 0.05, -2.66, 2.66, 0.36, level.y - 0.36, 72)),
      matSandstoneTrim,
    );
    balcDeck.castShadow = true;
    balcDeck.receiveShadow = true;
    scene.add(balcDeck);

    // Carved mahogany balustrade parapet
    const parapet = new THREE.Mesh(
      track(makeCurvedArcExtrusion(innerBalcR, innerBalcR + 0.16, -2.66, 2.66, 0.92, level.y, 72)),
      matMahoganyPanel,
    );
    scene.add(parapet);

    // Polished mahogany handrail capping balustrade
    const railCap = new THREE.Mesh(
      track(makeCurvedArcExtrusion(innerBalcR - 0.04, innerBalcR + 0.22, -2.66, 2.66, 0.08, level.y + 0.92, 72)),
      matMahoganyTop,
    );
    scene.add(railCap);

    // Curved rows of miniature hunter-green leather gallery seats peeking over balustrade!
    const seatRowCount = 2;
    for (let r = 0; r < seatRowCount; r++) {
      const sr = innerBalcR + 0.58 + r * 0.72;
      const seatBand = new THREE.Mesh(
        track(makeCurvedArcExtrusion(sr, sr + 0.42, -2.58, 2.58, 0.42, level.y + 0.05 + r * 0.34, 72)),
        matEmeraldLeather,
      );
      scene.add(seatBand);
    }
  }

  // Fluted Sandstone Corinthian Columns & Glowing Brass Twin-Globe Wall Sconces
  const columnCount = 16;
  for (let i = 0; i < columnCount; i++) {
    const phi = -2.4 + (i / (columnCount - 1)) * 4.8;
    const cx = (wallR - 0.48) * Math.sin(phi);
    const cz = (wallR - 0.48) * Math.cos(phi);

    const colShaft = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.36, 0.42, wallH - 0.8, 16)),
      matSandstone,
    );
    colShaft.position.set(cx, (wallH - 0.8) * 0.5, cz);
    colShaft.castShadow = true;
    scene.add(colShaft);

    // Gilded bronze capital & base rings
    const colBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.5, 0.54, 0.55, 16)),
      matSandstoneTrim,
    );
    colBase.position.set(cx, 0.275, cz);
    scene.add(colBase);

    const colCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.38, 0.6, 16)), matBrass);
    colCap.position.set(cx, wallH - 1.1, cz);
    scene.add(colCap);

    // Warm Glowing Twin-Globe Wall Sconce mounted toward chamber center
    const sconceR = wallR - 1.02;
    const sx = sconceR * Math.sin(phi);
    const sz = sconceR * Math.cos(phi);
    const sconceHalo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: textures.sconceGlowMap,
          color: 0xffd27a,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    sconceHalo.position.set(sx, 7.6, sz);
    sconceHalo.scale.set(2.4, 2.4, 1);
    scene.add(sconceHalo);

    // Pair subtle real point lights on alternating sides for warm sandstone bounce
    if (i % 4 === 1) {
      const sLight = new THREE.PointLight(0xffcb78, 12, 22, 1.5);
      sLight.position.set(sx, 7.6, sz);
      scene.add(sLight);
    }
  }

  // Warm Coffered Ceiling Dome & Soft Ivory Oculus Skylight
  const ceilingRing = new THREE.Mesh(
    track(new THREE.RingGeometry(wallR * 0.44, wallR + 0.6, 64)),
    matSandstoneTrim,
  );
  ceilingRing.rotation.x = Math.PI / 2;
  ceilingRing.position.y = wallH;
  scene.add(ceilingRing);

  const oculusMat = track(
    new THREE.MeshBasicMaterial({ color: 0xf7e8c4, side: THREE.DoubleSide }),
  );
  const oculus = new THREE.Mesh(track(new THREE.CircleGeometry(wallR * 0.445, 48)), oculusMat);
  oculus.rotation.x = Math.PI / 2;
  oculus.position.y = wallH + 0.15;
  scene.add(oculus);

  // Brass radial dome ribs
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.22, wallR * 1.15)), matBrass);
    rib.position.set(Math.sin(a) * wallR * 0.42, wallH - 0.08, Math.cos(a) * wallR * 0.42);
    rib.rotation.y = a;
    scene.add(rib);
  }

  // ---------------- INTERACTIVE CURVED HORSESHOE BENCHES ----------------
  const benchHandles = new Map<string, BenchVisualHandles>();
  const interactiveTargets: THREE.Object3D[] = [];
  const tableByCode = new Map(tables.map((t) => [t.tableCode, t]));

  const buildCurvedBench = (b: Bench3DTransform, status: TableAllocationSnapshot['status']) => {
    const group = new THREE.Group();
    scene.add(group);

    // 1. Soft radial AO shadow grounding the bench on damask carpet
    const aoMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(b.deskWidth + 1.0, 2.35)),
      matAoDecal,
    );
    aoMesh.rotation.x = -Math.PI / 2;
    aoMesh.rotation.y = b.midPhi;
    const aoR = (b.deskInnerR + b.chairRadius) * 0.5;
    aoMesh.position.set(aoR * Math.sin(b.midPhi), b.floorY + 0.015, aoR * Math.cos(b.midPhi));
    group.add(aoMesh);

    // 2. Curved raised-panel modesty front & desk core
    const deskBase = new THREE.Mesh(
      track(
        makeCurvedArcExtrusion(
          b.deskInnerR + 0.04,
          b.deskOuterR - 0.04,
          b.startPhi,
          b.endPhi,
          0.72,
          b.floorY,
          16,
        ),
      ),
      matMahoganyPanel,
    );
    deskBase.castShadow = true;
    deskBase.receiveShadow = true;
    group.add(deskBase);

    // 3. Glossy beveled honey-mahogany curved desktop overhanging modesty panel
    const deskTop = new THREE.Mesh(
      track(
        makeCurvedArcExtrusion(
          b.deskInnerR - 0.05,
          b.deskOuterR + 0.06,
          b.startPhi - 0.008,
          b.endPhi + 0.008,
          0.075,
          b.floorY + 0.72,
          18,
          { bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018 },
        ),
      ),
      matMahoganyTop,
    );
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    group.add(deskTop);

    // 4. Brass inlay trim strip along inner crest of curved bench (lights up golden on hover/select!)
    const trimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xc99c47,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
        roughness: 0.25,
        metalness: 0.9,
      }),
    );
    const trimRail = new THREE.Mesh(
      track(
        makeCurvedArcExtrusion(
          b.deskInnerR - 0.058,
          b.deskInnerR - 0.018,
          b.startPhi,
          b.endPhi,
          0.036,
          b.floorY + 0.72,
          16,
        ),
      ),
      trimMat,
    );
    group.add(trimRail);

    // 5. Subtle floor rim accent for hovered / selected curved bench (heritage gold, zero neon)
    const rimMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xe3b85d,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const rimMesh = new THREE.Mesh(
      track(
        makeFlatAnnularShape(
          b.deskInnerR - 0.16,
          b.chairRadius + 0.42,
          b.startPhi - 0.016,
          b.endPhi + 0.016,
          b.floorY + 0.025,
          worldSpan,
          18,
        ),
      ),
      rimMat,
    );
    group.add(rimMesh);

    // 6. Scroll end-cheeks enclosing left & right ends of curved mahogany bench
    for (const endPhi of [b.startPhi, b.endPhi]) {
      const cheekMidR = (b.deskInnerR + b.deskOuterR) * 0.5;
      const cheek = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.085, 0.80, b.deskOuterR - b.deskInnerR + 0.12)),
        matMahoganyDark,
      );
      cheek.position.set(
        cheekMidR * Math.sin(endPhi),
        b.floorY + 0.40,
        cheekMidR * Math.cos(endPhi),
      );
      cheek.rotation.y = endPhi;
      group.add(cheek);
    }

    // 7. 5 Sculpted Tufted Wingback Armchairs + Dossier Papers + Slender Gooseneck Mics
    const seatCount = 5;
    const span = b.endPhi - b.startPhi;
    const deskMidR = (b.deskInnerR + b.deskOuterR) * 0.5;

    for (let s = 0; s < seatCount; s++) {
      // Spread 5 seats evenly along the curved arc with slight end margin
      const t = (s + 0.5) / seatCount;
      const phi = b.startPhi + t * span;
      const isLokSabha = s < 3; // 3 LS emerald leather + 2 RS heritage burgundy leather

      const cx = b.chairRadius * Math.sin(phi);
      const cz = b.chairRadius * Math.cos(phi);
      const chair = createWingbackChair(
        isLokSabha ? matEmeraldLeather : matOxbloodLeather,
        matMahoganyDark,
        matBrass,
        track,
        0.92,
      );
      chair.position.set(cx, b.floorY, cz);
      // Orient directly toward the Speaker's Dais!
      chair.rotation.y = Math.atan2(0 - cx, geometry.daisCenterZ - cz);
      group.add(chair);

      // Subtle desk leather blotter inset + crisp white dossier sheet (every seat has realistic presence)
      const px = deskMidR * Math.sin(phi);
      const pz = deskMidR * Math.cos(phi);
      const deskRot = Math.atan2(0 - px, geometry.daisCenterZ - pz);

      const paper = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.012, 0.28)), matPaper);
      paper.position.set(px, b.floorY + 0.806, pz);
      paper.rotation.y = deskRot + (s % 2 === 0 ? 0.06 : -0.05);
      group.add(paper);

      // Slender gooseneck microphone at desk inner lip
      if (s === 0 || s === 2 || s === 4) {
        const mx = (b.deskInnerR + 0.08) * Math.sin(phi);
        const mz = (b.deskInnerR + 0.08) * Math.cos(phi);
        const mic = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.012, 0.24, 6)), matMic);
        mic.position.set(mx, b.floorY + 0.91, mz);
        mic.rotation.x = 0.22;
        group.add(mic);
      }
    }

    // 8. Invisible generous raycast hitbox wrapping curved desk & chairs for crisp click selection
    const hitMesh = new THREE.Mesh(
      track(
        makeCurvedArcExtrusion(
          b.deskInnerR - 0.14,
          b.chairRadius + 0.4,
          b.startPhi - 0.014,
          b.endPhi + 0.014,
          1.35,
          b.floorY,
          10,
        ),
      ),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitMesh.userData = { tableCode: b.tableCode };
    group.add(hitMesh);
    interactiveTargets.push(hitMesh);

    benchHandles.set(b.tableCode, {
      tableCode: b.tableCode,
      group,
      hitBox: hitMesh,
      trimMat,
      rimMesh,
      rimMat,
      labelAnchor: new THREE.Vector3(...b.labelAnchor),
      baseStatus: status,
    });
  };

  for (const bench of geometry.benches) {
    const snap = tableByCode.get(bench.tableCode);
    buildCurvedBench(bench, snap?.status ?? 'open');
  }

  // ---------------- THEME & STATE SWITCHERS ----------------
  const applyTheme = (theme: ChamberVisualTheme) => {
    if (theme === 'lok-sabha') {
      matCarpetMain.map = emeraldRiserTex;
      matCarpetMain.bumpMap = emeraldBump;
      matWestCarpet.map = emeraldRiserTex;
      matWestCarpet.bumpMap = emeraldBump;
      matEastCarpet.map = emeraldRiserTex;
      matEastCarpet.bumpMap = emeraldBump;
      westFloorOverlay.visible = false;
      eastFloorOverlay.visible = false;
      daisSpot.color.setHex(0xffe4ae);
    } else if (theme === 'rajya-sabha') {
      matCarpetMain.map = crimsonRiserTex;
      matCarpetMain.bumpMap = crimsonBump;
      matWestCarpet.map = crimsonRiserTex;
      matWestCarpet.bumpMap = crimsonBump;
      matEastCarpet.map = crimsonRiserTex;
      matEastCarpet.bumpMap = crimsonBump;
      westFloorOverlay.visible = false;
      eastFloorOverlay.visible = false;
      daisSpot.color.setHex(0xffd7b5);
    } else {
      // Joint Sitting: Clean bicameral split down central aisle — West Emerald, East Crimson!
      matCarpetMain.map = emeraldRiserTex;
      matCarpetMain.bumpMap = emeraldBump;
      matWestCarpet.map = emeraldRiserTex;
      matWestCarpet.bumpMap = emeraldBump;
      matEastCarpet.map = crimsonRiserTex;
      matEastCarpet.bumpMap = crimsonBump;
      westFloorOverlay.visible = true;
      eastFloorOverlay.visible = true;
      daisSpot.color.setHex(0xffe9c2);
    }
    matCarpetMain.needsUpdate = true;
    matWestCarpet.needsUpdate = true;
    matEastCarpet.needsUpdate = true;
  };

  applyTheme(initialTheme);

  const updateTableStates = (
    currentTables: TableAllocationSnapshot[],
    selectedCode: string | null,
    hoveredCode: string | null,
  ) => {
    const map = new Map(currentTables.map((t) => [t.tableCode, t]));
    benchHandles.forEach((handle, code) => {
      const snap = map.get(code);
      const status = snap?.status ?? handle.baseStatus;
      const isSelected = code === selectedCode;
      const isHovered = code === hoveredCode;
      const nextKey = `${status}-${isSelected}-${isHovered}`;
      if (handle.lastVisualState === nextKey) return;
      handle.lastVisualState = nextKey;

      if (isSelected) {
        handle.trimMat.color.setHex(0xf3c967);
        handle.trimMat.emissive.setHex(0x7c5718);
        handle.trimMat.emissiveIntensity = 0.85;
        handle.rimMat.color.setHex(0xe8bd5d);
        handle.rimMat.opacity = 0.48;
      } else if (isHovered) {
        handle.trimMat.color.setHex(0xe6be63);
        handle.trimMat.emissive.setHex(0x523710);
        handle.trimMat.emissiveIntensity = 0.45;
        handle.rimMat.color.setHex(0xdcb158);
        handle.rimMat.opacity = 0.28;
      } else if (status === 'simulated-hold') {
        handle.trimMat.color.setHex(0xd19c42);
        handle.trimMat.emissive.setHex(0x3a2407);
        handle.trimMat.emissiveIntensity = 0.22;
        handle.rimMat.opacity = 0.14;
        handle.rimMat.color.setHex(0xd99b38);
      } else if (status === 'simulated-reserved') {
        handle.trimMat.color.setHex(0x7c8ea4);
        handle.trimMat.emissive.setHex(0x000000);
        handle.trimMat.emissiveIntensity = 0;
        handle.rimMat.opacity = 0.08;
        handle.rimMat.color.setHex(0x647a96);
      } else {
        handle.trimMat.color.setHex(0xc99c47);
        handle.trimMat.emissive.setHex(0x000000);
        handle.trimMat.emissiveIntensity = 0;
        handle.rimMat.opacity = 0;
      }
    });
  };

  const dispose = () => {
    textures.dispose();
    extraDisposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already-disposed resources
      }
    });
  };

  return {
    scene,
    geometry,
    benchHandles,
    interactiveTargets,
    applyTheme,
    updateTableStates,
    dispose,
  };
}
