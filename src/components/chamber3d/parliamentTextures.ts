import * as THREE from 'three';

export type ChamberVisualTheme = 'lok-sabha' | 'joint-sitting' | 'rajya-sabha';

export interface ParliamentTextureSet {
  mahoganyMap: THREE.CanvasTexture;
  mahoganyBump: THREE.CanvasTexture;
  mahoganyPanelMap: THREE.CanvasTexture;
  mahoganyPanelBump: THREE.CanvasTexture;
  sandstoneMap: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  damaskEmeraldMap: THREE.CanvasTexture;
  damaskEmeraldBump: THREE.CanvasTexture;
  damaskCrimsonMap: THREE.CanvasTexture;
  damaskCrimsonBump: THREE.CanvasTexture;
  greenMarbleMap: THREE.CanvasTexture;
  jaliAlphaMap: THREE.CanvasTexture;
  paperMap: THREE.CanvasTexture;
  flagIndiaMap: THREE.CanvasTexture;
  sconceGlowMap: THREE.CanvasTexture;
  aoFloorMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich varnished honey-mahogany / walnut wood grain matching the reference parliament image.
 */
function createMahoganyTextures(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  panelMap: THREE.CanvasTexture;
  panelBump: THREE.CanvasTexture;
} {
  const size = 512;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const ctx = col.getContext('2d')!;

  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bctx = bmp.getContext('2d')!;

  const rand = makeSeededRand(52);
  ctx.fillStyle = '#7e4319';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave =
      Math.sin(y * 0.05) * 0.45 +
      Math.sin(y * 0.19) * 0.28 +
      (rand() - 0.5) * 0.35;
    const t = Math.round(wave * 22);
    ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, 128 + t))}, ${Math.min(
      255,
      Math.max(0, 68 + Math.round(t * 0.65)),
    )}, ${Math.min(255, Math.max(0, 26 + Math.round(t * 0.38)))})`;
    ctx.fillRect(0, y, size, 1);

    const bt = Math.min(255, Math.max(0, 128 + t * 2));
    bctx.fillStyle = `rgb(${bt},${bt},${bt})`;
    bctx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 120; i++) {
    const y = rand() * size;
    const h = 1 + rand() * 3.5;
    ctx.fillStyle = `rgba(48, 20, 6, ${0.14 + rand() * 0.22})`;
    ctx.fillRect(0, y, size, h);
    bctx.fillStyle = `rgba(60, 60, 60, ${0.22 + rand() * 0.25})`;
    bctx.fillRect(0, y, size, h);
  }

  // Glossy amber lacquer streaks
  for (let i = 0; i < 42; i++) {
    const y = rand() * size;
    ctx.fillStyle = `rgba(212, 128, 54, ${0.09 + rand() * 0.14})`;
    ctx.fillRect(0, y, size, 2 + rand() * 4);
  }

  // Carved Raised-Panel Wainscoting variant
  const pCol = document.createElement('canvas');
  pCol.width = size;
  pCol.height = size;
  const pCtx = pCol.getContext('2d')!;
  pCtx.drawImage(col, 0, 0);

  const pBmp = document.createElement('canvas');
  pBmp.width = size;
  pBmp.height = size;
  const pbCtx = pBmp.getContext('2d')!;
  pbCtx.drawImage(bmp, 0, 0);

  const pCols = 4;
  const pRows = 2;
  const pw = size / pCols;
  const ph = size / pRows;
  for (let r = 0; r < pRows; r++) {
    for (let c = 0; c < pCols; c++) {
      const x = c * pw;
      const y = r * ph;
      // Outer dark recessed groove
      pCtx.strokeStyle = 'rgba(34, 14, 4, 0.72)';
      pCtx.lineWidth = 8;
      pCtx.strokeRect(x + 14, y + 18, pw - 28, ph - 36);
      // Warm beveled highlight inside raised molding
      pCtx.strokeStyle = 'rgba(218, 146, 72, 0.42)';
      pCtx.lineWidth = 3;
      pCtx.strokeRect(x + 22, y + 26, pw - 44, ph - 52);
      // Inner fielded panel shadow
      pCtx.strokeStyle = 'rgba(42, 18, 6, 0.5)';
      pCtx.lineWidth = 2;
      pCtx.strokeRect(x + 30, y + 34, pw - 60, ph - 68);

      pbCtx.strokeStyle = '#181818';
      pbCtx.lineWidth = 10;
      pbCtx.strokeRect(x + 14, y + 18, pw - 28, ph - 36);
      pbCtx.strokeStyle = '#e5e5e5';
      pbCtx.lineWidth = 6;
      pbCtx.strokeRect(x + 24, y + 28, pw - 48, ph - 56);
    }
  }

  return {
    map: configureTex(col, 2, 1, true),
    bump: configureTex(bmp, 2, 1, false),
    panelMap: configureTex(pCol, 6, 1, true),
    panelBump: configureTex(pBmp, 6, 1, false),
  };
}

/**
 * Sumptuous woven Royal Carpet with intricate antique-gold floral damask medallions
 * (matches the iconic Indian Parliament / YDS reference photograph 1:1!).
 */
function createDamaskCarpetTextures(
  baseHex: [number, number, number],
  goldHex: [number, number, number],
  seed: number,
  repeat = 10,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const ctx = col.getContext('2d')!;

  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bctx = bmp.getContext('2d')!;

  const rand = makeSeededRand(seed);
  ctx.fillStyle = `rgb(${baseHex[0]}, ${baseHex[1]}, ${baseHex[2]})`;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  // Deep woven wool micro-variation
  for (let i = 0; i < 16000; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const d = Math.round((rand() - 0.5) * 22);
    ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, baseHex[0] + d))}, ${Math.max(
      0,
      Math.min(255, baseHex[1] + d),
    )}, ${Math.max(0, Math.min(255, baseHex[2] + d))})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const drawDamaskMotif = (cx: number, cy: number, scale: number) => {
    const drawOn = (c: CanvasRenderingContext2D, fill: string, stroke: string) => {
      c.save();
      c.translate(cx, cy);
      c.scale(scale, scale);
      c.fillStyle = fill;
      c.strokeStyle = stroke;
      c.lineWidth = 3;

      // Delicate diamond filigree trellis frame
      c.beginPath();
      c.moveTo(0, -110);
      c.quadraticCurveTo(36, -65, 110, 0);
      c.quadraticCurveTo(36, 65, 0, 110);
      c.quadraticCurveTo(-36, 65, -110, 0);
      c.quadraticCurveTo(-36, -65, 0, -110);
      c.stroke();

      // 8-petal heritage lotus rosette medallion in center
      for (let i = 0; i < 8; i++) {
        c.save();
        c.rotate((i * Math.PI) / 4);
        c.beginPath();
        c.moveTo(0, -10);
        c.bezierCurveTo(18, -28, 22, -58, 0, -76);
        c.bezierCurveTo(-22, -58, -18, -28, 0, -10);
        c.closePath();
        c.fill();
        // Outer fleur-de-lis scrolling tendril
        if (i % 2 === 0) {
          c.beginPath();
          c.arc(0, -90, 9, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }

      // Inner jewel core
      c.beginPath();
      c.arc(0, 0, 15, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    drawOn(
      ctx,
      `rgba(${goldHex[0]}, ${goldHex[1]}, ${goldHex[2]}, 0.42)`,
      `rgba(${goldHex[0]}, ${goldHex[1]}, ${goldHex[2]}, 0.34)`,
    );
    drawOn(bctx, 'rgba(215,215,215,0.65)', 'rgba(180,180,180,0.5)');
  };

  // Seamless staggered damask grid
  drawDamaskMotif(256, 256, 1.0);
  drawDamaskMotif(0, 0, 1.0);
  drawDamaskMotif(512, 0, 1.0);
  drawDamaskMotif(0, 512, 1.0);
  drawDamaskMotif(512, 512, 1.0);
  drawDamaskMotif(256, 0, 0.56);
  drawDamaskMotif(256, 512, 0.56);
  drawDamaskMotif(0, 256, 0.56);
  drawDamaskMotif(512, 256, 0.56);

  return {
    map: configureTex(col, repeat, repeat, true),
    bump: configureTex(bmp, repeat, repeat, false),
  };
}

function createSandstoneTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const ctx = col.getContext('2d')!;

  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bctx = bmp.getContext('2d')!;

  const rand = makeSeededRand(108);
  ctx.fillStyle = '#dfd0b3';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  const cols = 4;
  const blockW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : blockW / 2;
    for (let c = -1; c <= cols; c++) {
      const bx = c * blockW + offset;
      const by = r * rowH;
      const shift = Math.round((rand() - 0.5) * 20);
      const ochre = Math.round((rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${216 + shift}, ${196 + shift + Math.round(ochre * 0.35)}, ${162 + shift})`;
      ctx.fillRect(bx + 1.5, by + 1.5, blockW - 3, rowH - 3);

      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = `rgba(165, 134, 92, ${0.08 + rand() * 0.1})`;
        ctx.fillRect(bx + 2, by + rand() * rowH, blockW - 4, 1 + rand() * 2.5);
      }

      ctx.strokeStyle = 'rgba(130, 108, 76, 0.48)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 0.5, by + 0.5, blockW - 1, rowH - 1);

      bctx.fillStyle = `rgb(${195 + Math.round(shift * 0.8)}, ${195 + Math.round(shift * 0.8)}, ${195 + Math.round(shift * 0.8)})`;
      bctx.fillRect(bx + 2, by + 2, blockW - 4, rowH - 4);
      bctx.strokeStyle = '#4a4a4a';
      bctx.lineWidth = 2.5;
      bctx.strokeRect(bx + 0.5, by + 0.5, blockW - 1, rowH - 1);
    }
  }

  return {
    map: configureTex(col, 8, 3, true),
    bump: configureTex(bmp, 8, 3, false),
  };
}

function createGreenMarbleTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(777);

  ctx.fillStyle = '#143528';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle =
      i % 3 === 0
        ? `rgba(218, 224, 200, ${0.14 + rand() * 0.16})`
        : `rgba(52, 114, 86, ${0.18 + rand() * 0.25})`;
    ctx.lineWidth = 1 + rand() * 3.5;
    ctx.beginPath();
    let x = rand() * size;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      x += (rand() - 0.5) * 44;
      y += 22 + rand() * 26;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return configureTex(canvas, 3, 2, true);
}

function createJaliAlphaTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000000';
  const cells = 5;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const cx = (c + 0.5) * step;
      const cy = (r + 0.5) * step;
      // Arched classical baluster cutout
      ctx.beginPath();
      ctx.arc(cx, cy - step * 0.14, step * 0.22, Math.PI, 0);
      ctx.lineTo(cx + step * 0.22, cy + step * 0.28);
      ctx.lineTo(cx - step * 0.22, cy + step * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, 18);
  ctx.fillRect(0, size - 18, size, 18);

  return configureTex(canvas, 3, 1, false);
}

function createPaperDossierTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#b99246';
  ctx.fillRect(28, 30, w - 56, 3);
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(28, 46, 130, 7);
  ctx.fillStyle = '#8b8378';
  for (let y = 74; y < h - 36; y += 16) {
    ctx.fillRect(28, y, y % 64 === 0 ? w - 98 : w - 58, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeritageFlagTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c96825';
  ctx.fillRect(0, 0, w, h / 3);
  ctx.fillStyle = '#f5efe1';
  ctx.fillRect(0, h / 3, w, h / 3);
  ctx.fillStyle = '#145a36';
  ctx.fillRect(0, (h * 2) / 3, w, h / 3);
  ctx.strokeStyle = '#13285c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 19, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 224, 152, 0.9)');
  grad.addColorStop(0.35, 'rgba(255, 196, 108, 0.42)');
  grad.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftAOTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(8, 12, 8, 0.52)');
  grad.addColorStop(0.65, 'rgba(8, 12, 8, 0.2)');
  grad.addColorStop(1, 'rgba(8, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function createParliamentTextures(): ParliamentTextureSet {
  const mahog = createMahoganyTextures();
  const sandstone = createSandstoneTextures();
  // Richer deep royal hunter emerald & royal crimson damask tapestry matching target image
  const damaskEmerald = createDamaskCarpetTextures([15, 53, 35], [198, 162, 74], 19, 10);
  const damaskCrimson = createDamaskCarpetTextures([88, 22, 30], [206, 168, 84], 31, 10);
  const greenMarbleMap = createGreenMarbleTexture();
  const jaliAlphaMap = createJaliAlphaTexture();
  const paperMap = createPaperDossierTexture();
  const flagIndiaMap = createHeritageFlagTexture();
  const sconceGlowMap = createSoftGlowTexture();
  const aoFloorMap = createSoftAOTexture();

  return {
    mahoganyMap: mahog.map,
    mahoganyBump: mahog.bump,
    mahoganyPanelMap: mahog.panelMap,
    mahoganyPanelBump: mahog.panelBump,
    sandstoneMap: sandstone.map,
    sandstoneBump: sandstone.bump,
    damaskEmeraldMap: damaskEmerald.map,
    damaskEmeraldBump: damaskEmerald.bump,
    damaskCrimsonMap: damaskCrimson.map,
    damaskCrimsonBump: damaskCrimson.bump,
    greenMarbleMap,
    jaliAlphaMap,
    paperMap,
    flagIndiaMap,
    sconceGlowMap,
    aoFloorMap,
    dispose: () => {
      mahog.map.dispose();
      mahog.bump.dispose();
      mahog.panelMap.dispose();
      mahog.panelBump.dispose();
      sandstone.map.dispose();
      sandstone.bump.dispose();
      damaskEmerald.map.dispose();
      damaskEmerald.bump.dispose();
      damaskCrimson.map.dispose();
      damaskCrimson.bump.dispose();
      greenMarbleMap.dispose();
      jaliAlphaMap.dispose();
      paperMap.dispose();
      flagIndiaMap.dispose();
      sconceGlowMap.dispose();
      aoFloorMap.dispose();
    },
  };
}
