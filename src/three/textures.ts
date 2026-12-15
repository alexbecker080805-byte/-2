import * as THREE from 'three';

export interface TreeSpriteTextureEntry {
  texture: THREE.Texture;
  baseWidth: number;
  baseHeight: number;
  shadowScale: number;
}

export interface GameTexturePack {
  grassMap: THREE.Texture;
  obsidianGroundMap: THREE.CanvasTexture;
  roadMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  treeSprites: TreeSpriteTextureEntry[];
  frostRuneMap: THREE.CanvasTexture;
  overlordArmorMap: THREE.CanvasTexture;
  plasterStoneMap: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  padDecal: THREE.CanvasTexture;
  toonGradient: THREE.DataTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Deterministic pseudo-random helper for crisp tileable hand-drawn details
function hash01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const TREE_SPRITE_SPECS: ReadonlyArray<{
  url: string;
  baseWidth: number;
  baseHeight: number;
  shadowScale: number;
}> = [
  { url: '/assets/aistudio/tree_01_716e1bfc.png', baseWidth: 2.53, baseHeight: 3.15, shadowScale: 1.55 },
  { url: '/assets/aistudio/tree_02_2f3786ff.png', baseWidth: 1.97, baseHeight: 3.65, shadowScale: 1.25 },
  { url: '/assets/aistudio/tree_03_c8c9b53f.png', baseWidth: 2.81, baseHeight: 3.35, shadowScale: 1.7 },
  { url: '/assets/aistudio/tree_04_54f71533.png', baseWidth: 2.79, baseHeight: 3.2, shadowScale: 1.7 },
  { url: '/assets/aistudio/tree_05_c04148f0.png', baseWidth: 2.61, baseHeight: 3.1, shadowScale: 1.6 },
  { url: '/assets/aistudio/tree_06_6b9a4fc2.png', baseWidth: 2.13, baseHeight: 3.45, shadowScale: 1.4 },
  { url: '/assets/aistudio/tree_07_10b3befc.png', baseWidth: 2.06, baseHeight: 3.05, shadowScale: 1.3 },
  { url: '/assets/aistudio/tree_08_b225728f.png', baseWidth: 2.95, baseHeight: 3.2, shadowScale: 1.75 },
  { url: '/assets/aistudio/tree_09_a310b611.png', baseWidth: 2.03, baseHeight: 2.55, shadowScale: 1.3 },
  { url: '/assets/aistudio/tree_10_2d3bf42b.png', baseWidth: 1.55, baseHeight: 2.5, shadowScale: 1.1 },
  { url: '/assets/aistudio/tree_11_6512c84d.png', baseWidth: 1.28, baseHeight: 2.0, shadowScale: 0.9 },
  { url: '/assets/aistudio/tree_12_dbd26f5d.png', baseWidth: 2.01, baseHeight: 1.25, shadowScale: 1.35 },
  { url: '/assets/aistudio/tree_13_1491cc56.png', baseWidth: 2.57, baseHeight: 1.32, shadowScale: 1.6 },
];

/**
 * Loads the hand-drawn grass terrain texture supplied by the user.
 */
function createCustomGrassTexture(
  loader: THREE.TextureLoader,
  maxAniso: number,
  onLoaded?: () => void,
): THREE.Texture {
  const tex = loader.load('/assets/aistudio/image_f01f90f8.png', () => {
    tex.needsUpdate = true;
    onLoaded?.();
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(25.6, 25.6);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Warm cream-parchment watercolor dirt road with subtle hand-inked edge shading & pebbles.
 * Outer crisp ink outline is rendered seamlessly by the dark ink trim geometry beneath.
 */
function createCartoonRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);

  // Soft warm cream-sand watercolor wash
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#dfc793');
  grad.addColorStop(0.14, '#efe0b8');
  grad.addColorStop(0.5, '#f5ead0');
  grad.addColorStop(0.86, '#efe0b8');
  grad.addColorStop(1, '#dfc793');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Translucent watercolor dabs along the path
  for (let i = 0; i < 24; i++) {
    const x = 18 + hash01(i * 6.7 + 1) * (size - 36);
    const y = hash01(i * 11.3 + 2) * size;
    const r = 14 + hash01(i * 15.1) * 22;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 228, 0.38)' : 'rgba(218, 190, 134, 0.3)';
    for (const oy of [-size, 0, size]) {
      ctx.beginPath();
      ctx.arc(x, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Delicate pen-ink hatch ticks near left and right edges
  ctx.strokeStyle = 'rgba(64, 48, 30, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const y = (i / 28) * size;
    const jitter = hash01(i * 3.9) * 6;
    ctx.beginPath();
    ctx.moveTo(6, y);
    ctx.lineTo(14 + jitter, y + 3);
    ctx.moveTo(size - 6, y + 4);
    ctx.lineTo(size - 14 - jitter, y + 7);
    ctx.stroke();
  }

  // Small sketchy inked pebbles
  for (let i = 0; i < 22; i++) {
    const x = 28 + hash01(i * 4.3 + 3) * (size - 56);
    const y = hash01(i * 8.9 + 5) * size;
    const rx = 2.5 + hash01(i * 13.1) * 4;
    const ry = 1.8 + hash01(i * 17.7) * 2.4;
    const rot = hash01(i * 2.1) * Math.PI;
    ctx.fillStyle = i % 2 === 0 ? '#e3cea0' : '#faf2dc';
    ctx.strokeStyle = 'rgba(66, 52, 34, 0.38)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Hand-inked sketchbook ashlar stone blocks (pale parchment-slate with crisp pen mortar & hatching).
 */
function createCartoonStoneTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);

  ctx.fillStyle = '#dce1e8';
  ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 218 + Math.round(hash01(r * 19 + c * 31) * 24);
      const bx = c * cellW + offset;
      const by = r * cellH;
      ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 7})`;
      ctx.strokeStyle = '#24211e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 2, cellW - 4, cellH - 4, 4);
      ctx.fill();
      ctx.stroke();

      // Subtle pen corner hatching inside some blocks
      if ((r + c) % 2 === 0) {
        ctx.strokeStyle = 'rgba(36, 33, 30, 0.34)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let h = 0; h < 3; h++) {
          ctx.moveTo(bx + 6 + h * 5, by + cellH - 6);
          ctx.lineTo(bx + 12 + h * 5, by + cellH - 13);
        }
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Delicate watercolor & pen-hatched foliage texture for tree canopies.
 */
function createFoliageWatercolorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);

  ctx.fillStyle = '#f2f7ea';
  ctx.fillRect(0, 0, size, size);

  // Soft watercolor light/shade blobs
  for (let i = 0; i < 24; i++) {
    const x = hash01(i * 9.7 + 1) * size;
    const y = hash01(i * 13.1 + 3) * size;
    const r = 18 + hash01(i * 17.3) * 28;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.38)' : 'rgba(182, 214, 152, 0.32)';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Sketchy curved ink leaf/hatch strokes
  ctx.strokeStyle = 'rgba(38, 48, 22, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const x = hash01(i * 7.3 + 2) * size;
    const y = hash01(i * 15.7 + 4) * size;
    const radius = 8 + hash01(i * 21.1) * 14;
    const start = hash01(i * 3.1) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x, y, radius, start, start + 1.15);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Hand-inked volcanic sketchbook ground for Obsidian levels (charcoal wash + pen cracks).
 */
function createObsidianGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = '#625866';
  ctx.fillRect(0, 0, size, size);

  const washes = ['rgba(114, 102, 118, 0.45)', 'rgba(74, 65, 79, 0.45)', 'rgba(130, 116, 132, 0.35)'];
  for (let i = 0; i < 42; i++) {
    const x = hash01(i * 11.3 + 2) * size;
    const y = hash01(i * 17.9 + 4) * size;
    const r = 22 + hash01(i * 29.1) * 38;
    ctx.fillStyle = washes[i % washes.length];
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Hand-inked stone hatch cracks & subtle ember veins
  ctx.lineCap = 'round';
  for (let c = 0; c < 14; c++) {
    ctx.strokeStyle = c % 2 === 0 ? 'rgba(30, 24, 28, 0.5)' : 'rgba(251, 146, 60, 0.42)';
    ctx.lineWidth = c % 2 === 0 ? 1.8 : 2.6;
    ctx.beginPath();
    let x = hash01(c * 7.1 + 1) * size;
    let y = hash01(c * 13.7 + 3) * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (hash01(c * 20 + s * 3) - 0.5) * 65;
      y += (hash01(c * 25 + s * 7) - 0.5) * 65;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(25.6, 25.6);
  tex.anisotropy = maxAniso;
  return tex;
}

function createStoneBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 300; i++) {
    const x = hash01(i * 11.7) * 256;
    const y = hash01(i * 53.9) * 256;
    const shade = 115 + (i % 35);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#bf8c58';
  ctx.fillRect(0, 0, 256, 256);

  const planks = 4;
  const plankH = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? '#ca9661' : '#b4804c';
    ctx.fillRect(0, y + 2, 256, plankH - 4);
    ctx.fillStyle = '#2b2017';
    ctx.fillRect(0, y, 256, 3.2);

    // Subtle hand-drawn wood grain ink lines
    ctx.strokeStyle = 'rgba(43, 32, 23, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(16 + p * 22, y + plankH * 0.36);
    ctx.lineTo(106 + p * 18, y + plankH * 0.38);
    ctx.moveTo(134, y + plankH * 0.68);
    ctx.lineTo(232, y + plankH * 0.66);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBrushedMetalRoughness(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  ctx.fillStyle = '#7c7c7c';
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(30, 34, 22, 0.42)');
  grad.addColorStop(0.65, 'rgba(30, 34, 22, 0.16)');
  grad.addColorStop(1, 'rgba(30, 34, 22, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Hand-inked cream watercolor build pad clearing with double sketchy pen rim & grass ticks.
 */
function createPadDecalTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);

  // Subtle sage shadow halo
  ctx.fillStyle = 'rgba(92, 136, 40, 0.28)';
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  // Warm cream watercolor clearing disc
  const grad = ctx.createRadialGradient(128, 122, 18, 128, 128, 108);
  grad.addColorStop(0, '#f6e9c6');
  grad.addColorStop(0.76, '#ebd7a5');
  grad.addColorStop(1, '#dec386');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.fill();

  // Primary crisp charcoal ink circle
  ctx.strokeStyle = '#28221b';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(128, 128, 105, 0, Math.PI * 2);
  ctx.stroke();

  // Secondary slight sketchy ink arc
  ctx.strokeStyle = 'rgba(40, 34, 27, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(129, 129, 101, 0.25, Math.PI * 1.82);
  ctx.stroke();

  // Radial pen hatch shading around lower half of pad rim
  ctx.strokeStyle = 'rgba(40, 34, 27, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const a = 0.2 + (i / 19) * (Math.PI - 0.4);
    const x1 = 128 + Math.cos(a) * 104;
    const y1 = 128 + Math.sin(a) * 104;
    const x2 = 128 + Math.cos(a) * 93;
    const y2 = 128 + Math.sin(a) * 93;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Tiny inked grass ticks around outer edge
  ctx.strokeStyle = '#2d3b1b';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.15;
    const gx = 128 + Math.cos(a) * 112;
    const gy = 128 + Math.sin(a) * 112;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 2.5, gy - 7);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 3, gy - 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Glowing cyan Norse-style runes carved into light inked slate stone for Frost Crystal.
 */
function createFrostRuneTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#738299';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#8595ad';
  ctx.fillRect(18, 18, 220, 220);
  ctx.strokeStyle = '#262b33';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 220, 220);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const drawRunes = (stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(76, 56);
    ctx.lineTo(76, 200);
    ctx.moveTo(76, 76);
    ctx.lineTo(106, 108);
    ctx.lineTo(76, 138);
    ctx.moveTo(76, 156);
    ctx.lineTo(54, 182);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(180, 56);
    ctx.lineTo(180, 200);
    ctx.moveTo(154, 82);
    ctx.lineTo(180, 62);
    ctx.lineTo(204, 90);
    ctx.moveTo(154, 140);
    ctx.lineTo(202, 168);
    ctx.stroke();
  };

  drawRunes('rgba(56, 210, 255, 0.45)', 16);
  drawRunes('#5ee7ff', 8);
  drawRunes('#dffbff', 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Dark charcoal volcanic armor plates with blazing magma fissures for the Ash Lord.
 */
function createOverlordArmorTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#383036';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#1b1619';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 236);

  const drawCracks = (stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 30);
    ctx.lineTo(116, 86);
    ctx.lineTo(128, 128);
    ctx.lineTo(142, 182);
    ctx.lineTo(126, 230);
    ctx.moveTo(116, 86);
    ctx.lineTo(56, 62);
    ctx.moveTo(128, 128);
    ctx.lineTo(198, 92);
    ctx.moveTo(128, 128);
    ctx.lineTo(64, 164);
    ctx.moveTo(142, 182);
    ctx.lineTo(204, 204);
    ctx.stroke();
  };

  drawCracks('rgba(255, 72, 10, 0.55)', 15);
  drawCracks('#ff6a1a', 7);
  drawCracks('#ffe066', 2.8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Cream sketchbook plaster & sandstone texture with delicate pen markings.
 */
function createPlasterStoneTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#efe5ce';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#f6eedc';
  for (let i = 0; i < 16; i++) {
    const x = hash01(i * 11.3) * 200;
    const y = hash01(i * 23.7) * 200;
    ctx.fillRect(x, y, 42, 26);
  }
  ctx.strokeStyle = 'rgba(54, 42, 30, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createToonGradientTexture(): THREE.DataTexture {
  // Bright, airy 4-step watercolor value ramp (keeps shadows luminous)
  const colors = new Uint8Array([
    180, 180, 180, 255,
    212, 212, 212, 255,
    238, 238, 238, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createGameTexturePack(
  renderer: THREE.WebGLRenderer,
  onAsyncTextureLoaded?: () => void,
): GameTexturePack {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();

  const grassMap = createCustomGrassTexture(loader, maxAniso, onAsyncTextureLoaded);
  const treeSprites: TreeSpriteTextureEntry[] = TREE_SPRITE_SPECS.map((spec) => {
    const texture = loader.load(spec.url, () => {
      texture.needsUpdate = true;
      onAsyncTextureLoaded?.();
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAniso;
    return {
      texture,
      baseWidth: spec.baseWidth,
      baseHeight: spec.baseHeight,
      shadowScale: spec.shadowScale,
    };
  });

  const roadMap = createCartoonRoadTexture(maxAniso);
  const stoneMap = createCartoonStoneTexture(maxAniso);
  const obsidianGroundMap = createObsidianGroundTexture(maxAniso);
  const stoneBump = createStoneBumpTexture(maxAniso);
  const woodMap = createWoodTexture(maxAniso);
  const foliageMap = createFoliageWatercolorTexture(maxAniso);
  const frostRuneMap = createFrostRuneTexture(maxAniso);
  const overlordArmorMap = createOverlordArmorTexture(maxAniso);
  const plasterStoneMap = createPlasterStoneTexture(maxAniso);
  const metalRoughness = createBrushedMetalRoughness(maxAniso);
  const contactShadow = createContactShadowTexture();
  const padDecal = createPadDecalTexture(maxAniso);
  const toonGradient = createToonGradientTexture();

  return {
    grassMap,
    obsidianGroundMap,
    roadMap,
    stoneMap,
    stoneBump,
    woodMap,
    foliageMap,
    treeSprites,
    frostRuneMap,
    overlordArmorMap,
    plasterStoneMap,
    metalRoughness,
    contactShadow,
    padDecal,
    toonGradient,
    dispose: () => {
      grassMap.dispose();
      for (const entry of treeSprites) entry.texture.dispose();
      obsidianGroundMap.dispose();
      roadMap.dispose();
      stoneMap.dispose();
      stoneBump.dispose();
      woodMap.dispose();
      foliageMap.dispose();
      frostRuneMap.dispose();
      overlordArmorMap.dispose();
      plasterStoneMap.dispose();
      metalRoughness.dispose();
      contactShadow.dispose();
      padDecal.dispose();
      toonGradient.dispose();
    },
  };
}
