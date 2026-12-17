import * as THREE from 'three';

export interface MaterialBank {
  woodFloor: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodPlank: THREE.MeshStandardMaterial;
  wallpaper: THREE.MeshStandardMaterial;
  basementWall: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  rustMetal: THREE.MeshStandardMaterial;
  cleanMetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  fabricBed: THREE.MeshStandardMaterial;
  bloodSpot: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  dirt: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  carPaint: THREE.MeshStandardMaterial;
  grannySkin: THREE.MeshStandardMaterial;
  grannyDress: THREE.MeshStandardMaterial;
  grannyHair: THREE.MeshStandardMaterial;
  spiderChitin: THREE.MeshStandardMaterial;
  spiderEye: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  disposables: { dispose: () => void }[];
}

function makeCanvas(w = 256, h = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function addBloodSplatter(ctx: CanvasRenderingContext2D, w: number, h: number, count: number, seed: number) {
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const r = 6 + rand() * 24;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, 'rgba(95, 6, 6, 0.85)');
    g.addColorStop(0.6, 'rgba(65, 4, 4, 0.45)');
    g.addColorStop(1, 'rgba(40, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createWoodTexture(
  baseHex: string,
  grainHex: string,
  nightmare: boolean,
  maxAniso: number,
  repeatX = 2,
  repeatY = 2
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = nightmare ? '#1e1614' : baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const plankCount = 4;
  const pw = 256 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const x = p * pw;
    ctx.fillStyle = nightmare ? (p % 2 ? '#231715' : '#181110') : (p % 2 ? baseHex : grainHex);
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x, 0, pw, 256);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#0e0a08';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();

    // Wood grain lines
    ctx.strokeStyle = nightmare ? 'rgba(15, 6, 6, 0.45)' : 'rgba(22, 12, 6, 0.35)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 16; g++) {
      const gx = x + 4 + ((g * 13 + p * 7) % (pw - 8));
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 3, 85, gx - 3, 170, gx, 256);
      ctx.stroke();
    }
  }
  if (nightmare) addBloodSplatter(ctx, 256, 256, 6, 1337);
  return finalizeTexture(c, repeatX, repeatY, maxAniso);
}

function createWallpaperTexture(nightmare: boolean, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = nightmare ? '#261414' : '#4f4a3c';
  ctx.fillRect(0, 0, 256, 256);

  // Faded Victorian stripes & grime
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = nightmare ? 'rgba(18, 5, 5, 0.35)' : 'rgba(40, 36, 26, 0.28)';
    ctx.fillRect(x, 0, 14, 256);
  }
  // Mold / damp stains
  for (let i = 0; i < 20; i++) {
    const cx = (i * 73) % 256;
    const cy = (i * 137) % 256;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
    g.addColorStop(0, nightmare ? 'rgba(15,0,0,0.45)' : 'rgba(24,26,16,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 34, cy - 34, 68, 68);
  }
  if (nightmare) addBloodSplatter(ctx, 256, 256, 9, 4242);
  return finalizeTexture(c, 2, 1, maxAniso);
}

function createConcreteTexture(
  baseHex: string,
  nightmare: boolean,
  maxAniso: number,
  repeat = 2
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = nightmare ? '#1e1414' : baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = (i * 97) % 256;
    const y = (i * 53) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, 3, 3);
  }
  if (nightmare) addBloodSplatter(ctx, 256, 256, 7, 991);
  return finalizeTexture(c, repeat, repeat, maxAniso);
}

function createBrickTexture(nightmare: boolean, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = nightmare ? '#1c1111' : '#3a2c26';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = nightmare
        ? (col + r) % 2 === 0 ? '#321414' : '#261010'
        : (col + r) % 2 === 0 ? '#5c3428' : '#4f2c22';
      ctx.fillRect(col * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }
  if (nightmare) addBloodSplatter(ctx, 256, 256, 5, 71);
  return finalizeTexture(c, 2, 2, maxAniso);
}

function createRustTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#3c3b3a';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) {
    const cx = (i * 41) % 128;
    const cy = (i * 83) % 128;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 18);
    g.addColorStop(0, 'rgba(110, 48, 22, 0.75)');
    g.addColorStop(1, 'rgba(110, 48, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 18, cy - 18, 36, 36);
  }
  return finalizeTexture(c, 1, 1, maxAniso);
}

export function createMaterialBank(
  renderer: THREE.WebGLRenderer,
  nightmare: boolean,
  isSoftwareGl: boolean
): MaterialBank {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  const disposables: { dispose: () => void }[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const texFloor = track(createWoodTexture('#553a24', '#442c19', nightmare, maxAniso, 3, 3));
  const texDarkWood = track(createWoodTexture('#332014', '#26170d', nightmare, maxAniso, 1, 1));
  const texPlank = track(createWoodTexture('#6b4d31', '#543a23', nightmare, maxAniso, 1, 1));
  const texWallpaper = track(createWallpaperTexture(nightmare, maxAniso));
  const texConcrete = track(createConcreteTexture('#4b4d4a', nightmare, maxAniso, 2));
  const texBasement = track(createConcreteTexture('#323432', nightmare, maxAniso, 3));
  const texBrick = track(createBrickTexture(nightmare, maxAniso));
  const texRust = track(createRustTexture(maxAniso));
  const texGrass = track(createConcreteTexture(nightmare ? '#1a1111' : '#1f2c19', nightmare, maxAniso, 6));
  const texDirt = track(createConcreteTexture(nightmare ? '#1f1210' : '#3a2c20', nightmare, maxAniso, 3));

  const woodFloor = track(new THREE.MeshStandardMaterial({ map: texFloor, roughness: 0.85, metalness: 0.04 }));
  const woodDark = track(new THREE.MeshStandardMaterial({ map: texDarkWood, roughness: 0.78, metalness: 0.05 }));
  const woodPlank = track(new THREE.MeshStandardMaterial({ map: texPlank, roughness: 0.9, metalness: 0.02 }));
  const wallpaper = track(new THREE.MeshStandardMaterial({ map: texWallpaper, roughness: 0.92, metalness: 0.0 }));
  const basementWall = track(new THREE.MeshStandardMaterial({ map: texBasement, roughness: 0.95, metalness: 0.02 }));
  const concrete = track(new THREE.MeshStandardMaterial({ map: texConcrete, roughness: 0.92, metalness: 0.05 }));
  const brick = track(new THREE.MeshStandardMaterial({ map: texBrick, roughness: 0.9, metalness: 0.03 }));
  const rustMetal = track(new THREE.MeshStandardMaterial({ map: texRust, roughness: 0.62, metalness: 0.72 }));
  const cleanMetal = track(new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.28, metalness: 0.88 }));
  const brass = track(new THREE.MeshStandardMaterial({ color: 0xc29b45, roughness: 0.34, metalness: 0.85 }));
  const fabricBed = track(new THREE.MeshStandardMaterial({ color: nightmare ? 0x3b1818 : 0x5d574a, roughness: 0.95, metalness: 0 }));
  const bloodSpot = track(new THREE.MeshStandardMaterial({
    color: 0x5a0606,
    roughness: 0.4,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const grass = track(new THREE.MeshStandardMaterial({ map: texGrass, roughness: 0.96, metalness: 0 }));
  const dirt = track(new THREE.MeshStandardMaterial({ map: texDirt, roughness: 0.96, metalness: 0 }));
  const water = track(new THREE.MeshStandardMaterial({
    color: 0x1a2a24,
    roughness: 0.18,
    metalness: 0.35,
    transparent: true,
    opacity: 0.84,
  }));
  const carPaint = track(new THREE.MeshPhysicalMaterial({
    color: nightmare ? 0x3c1111 : 0x3d4c41,
    roughness: 0.42,
    metalness: 0.55,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  }));
  const grannySkin = track(new THREE.MeshStandardMaterial({ color: 0xb9b09f, roughness: 0.82, metalness: 0.02 }));
  const grannyDress = track(new THREE.MeshStandardMaterial({ color: nightmare ? 0x261212 : 0x383633, roughness: 0.92, metalness: 0 }));
  const grannyHair = track(new THREE.MeshStandardMaterial({ color: 0x8b8a87, roughness: 0.9, metalness: 0 }));
  const spiderChitin = track(new THREE.MeshStandardMaterial({ color: 0x1c1718, roughness: 0.45, metalness: 0.18 }));
  const spiderEye = track(new THREE.MeshStandardMaterial({ color: 0xb81010, emissive: 0x600000, emissiveIntensity: 1.2, roughness: 0.2 }));
  const glass = track(new THREE.MeshPhysicalMaterial({
    color: 0xcfe4e8,
    roughness: 0.1,
    metalness: 0,
    transmission: isSoftwareGl ? 0 : 0.85,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 0.9,
    ior: 1.5,
    thickness: 0.2,
  }));

  return {
    woodFloor,
    woodDark,
    woodPlank,
    wallpaper,
    basementWall,
    concrete,
    brick,
    rustMetal,
    cleanMetal,
    brass,
    fabricBed,
    bloodSpot,
    grass,
    dirt,
    water,
    carPaint,
    grannySkin,
    grannyDress,
    grannyHair,
    spiderChitin,
    spiderEye,
    glass,
    disposables,
  };
}
