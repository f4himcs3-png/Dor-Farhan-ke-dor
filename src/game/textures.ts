import * as THREE from 'three';

export interface MaterialLibrary {
  textures: THREE.Texture[];
  materials: THREE.Material[];

  // Floor PBR materials (MeshStandard/Physical with bump & roughness maps)
  floorMosaic: THREE.MeshPhysicalMaterial;
  floorDining: THREE.MeshPhysicalMaterial;
  floorKitchen: THREE.MeshPhysicalMaterial;
  floorBedroom: THREE.MeshStandardMaterial;
  floorVeranda: THREE.MeshPhysicalMaterial;
  floorCourtyard: THREE.MeshStandardMaterial;

  // Wall & ceiling materials
  wallLiving: THREE.MeshStandardMaterial;
  wallDining: THREE.MeshStandardMaterial;
  wallKitchen: THREE.MeshStandardMaterial;
  wallBedroom: THREE.MeshStandardMaterial;
  wallVeranda: THREE.MeshStandardMaterial;
  wallCourtyard: THREE.MeshStandardMaterial;
  wallTrimTeak: THREE.MeshStandardMaterial;
  wallBaseboard: THREE.MeshStandardMaterial;
  ceilingWhite: THREE.MeshStandardMaterial;
  aoFloorEdge: THREE.MeshBasicMaterial;
  aoCeilingEdge: THREE.MeshBasicMaterial;

  // Wood, metal & decor PBR
  woodTeak: THREE.MeshStandardMaterial;
  woodDarkBeam: THREE.MeshStandardMaterial;
  woodAlmirah: THREE.MeshPhysicalMaterial;
  steelMirror: THREE.MeshPhysicalMaterial;
  brass: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  ceramicWhite: THREE.MeshPhysicalMaterial;
  fridgeBody: THREE.MeshPhysicalMaterial;
  fridgeHandle: THREE.MeshStandardMaterial;
  sofaFabric: THREE.MeshStandardMaterial;
  sofaCushion: THREE.MeshStandardMaterial;
  sofaCushionAlt: THREE.MeshStandardMaterial;
  carpetMat: THREE.MeshStandardMaterial;
  bedsheetMat: THREE.MeshStandardMaterial;
  tableClothMat: THREE.MeshStandardMaterial;
  curtainMat: THREE.MeshStandardMaterial;
  curtainMatAlt: THREE.MeshStandardMaterial;
  clothesMats: THREE.MeshStandardMaterial[];
  rope: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  bambooBright: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  windowSkyDay: THREE.MeshBasicMaterial;
  sunShaftMat: THREE.MeshBasicMaterial;
  bulbGlowWarm: THREE.MeshStandardMaterial;
  bulbGlowCool: THREE.MeshStandardMaterial;
  plantLeaf: THREE.MeshStandardMaterial;
  spillWater: THREE.MeshPhysicalMaterial;
  spillFoam: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  parcelPaper: THREE.MeshStandardMaterial;
  parcelTwine: THREE.MeshStandardMaterial;
  coinGold: THREE.MeshStandardMaterial;
  coinRim: THREE.MeshStandardMaterial;
  guideChevron: THREE.MeshBasicMaterial;
  umbrellaFabric: THREE.MeshStandardMaterial;
  magnetRed: THREE.MeshStandardMaterial;
  shieldAura: THREE.MeshStandardMaterial;
  magnetAura: THREE.MeshBasicMaterial;
  cushionFabric: THREE.MeshStandardMaterial;
  pickleJar: THREE.MeshPhysicalMaterial;
  pickleLid: THREE.MeshStandardMaterial;
  pickleAura: THREE.MeshBasicMaterial;
  sandalWarningMat: THREE.MeshBasicMaterial;
  potClay: THREE.MeshStandardMaterial;
  potSteel: THREE.MeshStandardMaterial;
  chickenWhite: THREE.MeshStandardMaterial;
  chickenComb: THREE.MeshStandardMaterial;
  chickenBeak: THREE.MeshStandardMaterial;
  kitchenBacksplash: THREE.MeshStandardMaterial;
  frameArtA: THREE.MeshStandardMaterial;
  frameArtB: THREE.MeshStandardMaterial;
  grateIron: THREE.MeshStandardMaterial;

  // Built-in procedural character materials (Farhan & Ammu)
  skin: THREE.MeshStandardMaterial;
  ammuSkin: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  eyeDark: THREE.MeshStandardMaterial;
  eyeWhite: THREE.MeshStandardMaterial;
  cheekRosy: THREE.MeshStandardMaterial;
  mouthDark: THREE.MeshStandardMaterial;
  mouthInner: THREE.MeshStandardMaterial;
  tupiMat: THREE.MeshStandardMaterial;
  tasselMat: THREE.MeshStandardMaterial;
  kurtaSaffron: THREE.MeshStandardMaterial;
  scarfTeal: THREE.MeshStandardMaterial;
  trousersIndigo: THREE.MeshStandardMaterial;
  satchelMat: THREE.MeshStandardMaterial;
  sandalLeather: THREE.MeshStandardMaterial;
  sandalSole: THREE.MeshStandardMaterial;
  sareeBody: THREE.MeshStandardMaterial;
  ammuBodice: THREE.MeshStandardMaterial;
  ammuSleeve: THREE.MeshStandardMaterial;
  ammuPlacket: THREE.MeshStandardMaterial;
  sareePallu: THREE.MeshStandardMaterial;
  sareeBlouse: THREE.MeshStandardMaterial;
  ammuTrousers: THREE.MeshStandardMaterial;
  hijabFabric: THREE.MeshStandardMaterial;
  bindiRed: THREE.MeshStandardMaterial;
  marigold: THREE.MeshStandardMaterial;
  chappalSole: THREE.MeshStandardMaterial;
  chappalStrap: THREE.MeshStandardMaterial;

  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createMosaicTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const [r, rctx] = makeCanvas(512, 512);

  // Classic Bangladeshi terrazzo mosaic base
  ctx.fillStyle = '#e7dfd0';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#d8d8d8';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#5c5c5c';
  rctx.fillRect(0, 0, 512, 512);

  // Subtle marble chips
  const chips = ['#6f8c7a', '#b96d54', '#d8c5a2', '#52656e', '#fff7e8', '#989082'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 680; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const s = 3 + rand() * 8;
    ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s, y + (rand() - 0.5) * s);
    ctx.lineTo(x + (rand() - 0.5) * s, y + s);
    ctx.closePath();
    ctx.fill();

    rctx.fillStyle = rand() > 0.5 ? '#484848' : '#787878';
    rctx.fillRect(x, y, s * 0.7, s * 0.7);
  }

  // Tile grout grid with subtle bevel bump
  const step = 128;
  ctx.strokeStyle = '#b4a997';
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#505050';
  bctx.lineWidth = 6;
  rctx.strokeStyle = '#d0d0d0';
  rctx.lineWidth = 6;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(i, 0);
    bctx.lineTo(i, 512);
    bctx.moveTo(0, i);
    bctx.lineTo(512, i);
    bctx.stroke();

    rctx.beginPath();
    rctx.moveTo(i, 0);
    rctx.lineTo(i, 512);
    rctx.moveTo(0, i);
    rctx.lineTo(512, i);
    rctx.stroke();
  }

  return {
    map: configTex(c, anisotropy, true, 3, 5.2),
    bump: configTex(b, anisotropy, false, 3, 5.2),
    rough: configTex(r, anisotropy, false, 3, 5.2),
  };
}

function createKitchenTileTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const [r, rctx] = makeCanvas(512, 512);

  const size = 128;
  for (let y = 0; y < 512; y += size) {
    for (let x = 0; x < 512; x += size) {
      const dark = ((x + y) / size) % 2 === 0;
      ctx.fillStyle = dark ? '#367576' : '#f1ebe0';
      ctx.fillRect(x, y, size, size);
      rctx.fillStyle = dark ? '#3c3c3c' : '#4a4a4a';
      rctx.fillRect(x, y, size, size);
      bctx.fillStyle = '#e0e0e0';
      bctx.fillRect(x + 3, y + 3, size - 6, size - 6);
    }
  }
  ctx.strokeStyle = '#9aa19c';
  ctx.lineWidth = 5;
  bctx.strokeStyle = '#404040';
  bctx.lineWidth = 7;
  rctx.strokeStyle = '#dedede';
  rctx.lineWidth = 7;
  for (let i = 0; i <= 512; i += size) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(i, 0);
    bctx.lineTo(i, 512);
    bctx.moveTo(0, i);
    bctx.lineTo(512, i);
    bctx.stroke();

    rctx.beginPath();
    rctx.moveTo(i, 0);
    rctx.lineTo(i, 512);
    rctx.moveTo(0, i);
    rctx.lineTo(512, i);
    rctx.stroke();
  }

  return {
    map: configTex(c, anisotropy, true, 3, 5.2),
    bump: configTex(b, anisotropy, false, 3, 5.2),
    rough: configTex(r, anisotropy, false, 3, 5.2),
  };
}

function createRedOxideTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const [r, rctx] = makeCanvas(512, 512);

  // Iconic Bangladeshi polished red-oxide ("lal cement") veranda floor!
  ctx.fillStyle = '#9f3d32';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, 512, 512);
  rctx.fillStyle = '#4f4f4f';
  rctx.fillRect(0, 0, 512, 512);

  // Soft trowel variation
  for (let i = 0; i < 120; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    const rad = 28 + (i % 5) * 14;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(195,88,66,0.16)' : 'rgba(92,28,22,0.18)');
    grad.addColorStop(1, 'rgba(159,61,50,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    rctx.fillStyle = i % 2 === 0 ? 'rgba(55,55,55,0.2)' : 'rgba(115,115,115,0.2)';
    rctx.beginPath();
    rctx.arc(x, y, rad * 0.65, 0, Math.PI * 2);
    rctx.fill();
  }

  // Subtle brass divider strips creating large squares
  ctx.strokeStyle = '#d3b26a';
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#707070';
  bctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 256) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(i, 0);
    bctx.lineTo(i, 512);
    bctx.moveTo(0, i);
    bctx.lineTo(512, i);
    bctx.stroke();
  }

  return {
    map: configTex(c, anisotropy, true, 2.2, 4.2),
    bump: configTex(b, anisotropy, false, 2.2, 4.2),
    rough: configTex(r, anisotropy, false, 2.2, 4.2),
  };
}

function createCourtyardTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);

  // Sunlit packed earth base with warm sandy tones
  ctx.fillStyle = '#c89b6b';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);

  // Herringbone-inspired rustic terracotta brick rows
  const brickW = 84;
  const brickH = 42;
  let seed = 707;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let row = 0; row * brickH < 512; row++) {
    const y = row * brickH;
    const xOff = (row % 2) * (brickW / 2);
    for (let x = -brickW; x < 512 + brickW; x += brickW) {
      const shade = rand();
      ctx.fillStyle =
        shade < 0.35 ? '#b96945' : shade < 0.7 ? '#c97a52' : '#a85a3a';
      ctx.fillRect(x + xOff + 3, y + 3, brickW - 6, brickH - 6);
      bctx.fillStyle = '#dcdcdc';
      bctx.fillRect(x + xOff + 3, y + 3, brickW - 6, brickH - 6);
      // Subtle sunlit dust flecks
      if (rand() > 0.55) {
        ctx.fillStyle = 'rgba(240, 210, 165, 0.25)';
        ctx.fillRect(x + xOff + 8 + rand() * 30, y + 8 + rand() * 14, 14, 8);
      }
      // Tiny green moss/grass tuft peeking in seams
      if (rand() > 0.78) {
        ctx.fillStyle = 'rgba(84, 128, 56, 0.65)';
        ctx.beginPath();
        ctx.arc(x + xOff + 3, y + 3 + rand() * 20, 4 + rand() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return {
    map: configTex(c, anisotropy, true, 2.8, 4.6),
    bump: configTex(b, anisotropy, false, 2.8, 4.6),
  };
}

function createWoodPlankTextures(
  baseHex: string,
  grainHex: string,
  gapHex: string,
  plankCount: number,
  anisotropy: number,
  rx: number,
  ry: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#cfcfcf';
  bctx.fillRect(0, 0, 512, 512);

  const plankH = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    const toneShift = (Math.sin(i * 12.7) * 0.5 + 0.5) * 18 - 9;
    ctx.fillStyle = `rgba(${toneShift > 0 ? 255 : 0}, ${toneShift > 0 ? 220 : 12}, 0, ${Math.abs(toneShift) / 220})`;
    ctx.fillRect(0, y, 512, plankH);

    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.28;
    bctx.strokeStyle = '#999999';
    for (let g = 0; g < 9; g++) {
      const gy = y + 5 + ((g + i * 0.37) % plankCount) * (plankH / 9);
      ctx.lineWidth = 1.4 + (g % 2);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + Math.sin(i + g) * 4, 340, gy - Math.cos(i + g) * 4, 512, gy);
      ctx.stroke();

      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(512, gy + Math.sin(i + g) * 2);
      bctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = gapHex;
    ctx.fillRect(0, y, 512, 4);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, y, 512, 5);
  }

  return {
    map: configTex(c, anisotropy, true, rx, ry),
    bump: configTex(b, anisotropy, false, rx, ry),
  };
}

function createPlasterWallTexture(
  topColor: string,
  dadoColor: string,
  stripeColor: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Upper matte plaster
  ctx.fillStyle = topColor;
  ctx.fillRect(0, 0, 512, 348);
  // Subtle plaster grain
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(40,25,10,0.04)';
    ctx.fillRect((i * 89) % 512, (i * 53) % 348, 8 + (i % 9), 4 + (i % 5));
  }
  // Chair rail trim
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 340, 512, 18);
  ctx.fillStyle = 'rgba(255,248,225,0.45)';
  ctx.fillRect(0, 336, 512, 4);
  // Lower painted dado wall
  ctx.fillStyle = dadoColor;
  ctx.fillRect(0, 358, 512, 154);

  return configTex(c, anisotropy, true, 3, 1);
}

function createShotoronjiCarpetTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#8b2432';
  ctx.fillRect(0, 0, 512, 256);
  // Woven stripes
  const bands = ['#f2d6a2', '#1d6f70', '#d88c27', '#611924'];
  let y = 18;
  for (const col of bands) {
    ctx.fillStyle = col;
    ctx.fillRect(0, y, 512, 12);
    ctx.fillRect(0, 256 - y - 12, 512, 12);
    y += 18;
  }
  // Diamond motif in center
  ctx.fillStyle = '#f5dc9d';
  for (let x = 64; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 86);
    ctx.lineTo(x + 36, 128);
    ctx.lineTo(x, 170);
    ctx.lineTo(x - 36, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e6e70';
    ctx.beginPath();
    ctx.moveTo(x, 102);
    ctx.lineTo(x + 20, 128);
    ctx.lineTo(x, 154);
    ctx.lineTo(x - 20, 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5dc9d';
  }
  return configTex(c, anisotropy, true, 1, 1);
}

function createFabricPatternTexture(
  base: string,
  accent: string,
  dot: string,
  anisotropy: number,
  rx = 2,
  ry = 2,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = accent;
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 8, 256);
  }
  ctx.fillStyle = dot;
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configTex(c, anisotropy, true, rx, ry);
}

function createKitchenBacksplashTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#eef4f2';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#9bb2ad';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  return configTex(c, anisotropy, true, 4, 2);
}

function createWallArtTexture(variant: number, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  if (variant === 0) {
    // Sunset river folk painting inside a framed picture
    const g = ctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#f29e4c');
    g.addColorStop(0.55, '#f9d28a');
    g.addColorStop(0.56, '#27777e');
    g.addColorStop(1, '#15474e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#fff5c4';
    ctx.beginPath();
    ctx.arc(128, 86, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241b15';
    ctx.beginPath();
    ctx.moveTo(52, 128);
    ctx.quadraticCurveTo(100, 146, 148, 126);
    ctx.lineTo(132, 118);
    ctx.lineTo(68, 118);
    ctx.closePath();
    ctx.fill();
  } else {
    // Stylized botanical floral frame
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = '#36684f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 170);
    ctx.quadraticCurveTo(116, 100, 128, 44);
    ctx.stroke();
    for (const [fx, fy, col] of [
      [128, 46, '#d95b43'],
      [96, 86, '#eba027'],
      [162, 92, '#1f8a88'],
      [104, 128, '#cf3e68'],
      [152, 126, '#eba027'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, fy, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configTex(c, anisotropy, true, 1, 1);
}

function createAoGradientTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(20, 12, 6, 0.42)');
  g.addColorStop(0.5, 'rgba(20, 12, 6, 0.14)');
  g.addColorStop(1, 'rgba(20, 12, 6, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunShaftTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 240, 196, 0.34)');
  g.addColorStop(0.55, 'rgba(255, 224, 152, 0.14)');
  g.addColorStop(1, 'rgba(255, 214, 128, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  // Soft vertical ray edges
  ctx.globalCompositeOperation = 'destination-in';
  const gx = ctx.createLinearGradient(0, 0, 128, 0);
  gx.addColorStop(0, 'rgba(255,255,255,0)');
  gx.addColorStop(0.28, 'rgba(255,255,255,1)');
  gx.addColorStop(0.72, 'rgba(255,255,255,1)');
  gx.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpillTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
  grad.addColorStop(0, 'rgba(54, 168, 206, 0.88)');
  grad.addColorStop(0.68, 'rgba(92, 198, 228, 0.72)');
  grad.addColorStop(0.9, 'rgba(225, 248, 255, 0.55)');
  grad.addColorStop(1, 'rgba(225, 248, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(128, 16);
  ctx.bezierCurveTo(214, 12, 244, 92, 226, 152);
  ctx.bezierCurveTo(210, 212, 148, 244, 88, 224);
  ctx.bezierCurveTo(26, 204, 12, 128, 36, 76);
  ctx.bezierCurveTo(58, 28, 90, 20, 128, 16);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  // Multi-stop grounded AO core + soft penumbra so characters & furniture feel planted
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
  grad.addColorStop(0.0, 'rgba(14, 8, 3, 0.78)');
  grad.addColorStop(0.32, 'rgba(16, 9, 4, 0.56)');
  grad.addColorStop(0.62, 'rgba(20, 11, 5, 0.24)');
  grad.addColorStop(0.84, 'rgba(20, 11, 5, 0.06)');
  grad.addColorStop(1.0, 'rgba(20, 11, 5, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGuideChevronTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255, 206, 86, 0.72)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 86);
  ctx.lineTo(64, 34);
  ctx.lineTo(106, 86);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 245, 204, 0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(30, 82);
  ctx.lineTo(64, 40);
  ctx.lineTo(98, 82);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParcelTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#dfb179';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#fff3de';
  ctx.fillRect(160, 28, 66, 48);
  ctx.strokeStyle = '#c9432c';
  ctx.lineWidth = 4;
  ctx.strokeRect(162, 30, 62, 44);
  ctx.fillStyle = '#c9432c';
  ctx.fillRect(172, 40, 24, 24);
  ctx.fillStyle = '#b93224';
  ctx.beginPath();
  ctx.arc(128, 128, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2be4a';
  ctx.beginPath();
  ctx.arc(128, 128, 11, 0, Math.PI * 2);
  ctx.fill();
  return configTex(canvas, anisotropy, true, 1, 1);
}

function createUmbrellaTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const colors = ['#df542b', '#f4b63f', '#1c8384', '#fdf1d7'];
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.arc(128, 128, 130, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
  }
  return configTex(canvas, anisotropy, true, 1, 1);
}

function createTupiTexture(anisotropy: number): THREE.CanvasTexture {
  // High-res 512x256 white embroidered diamond-lattice crochet knit matching Farhan's tupi
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#f2f4f8';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle knit stitch horizontal ridges
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(180,192,208,0.18)' : 'rgba(255,255,255,0.45)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Crisp geometric diamond crochet lattice
  ctx.strokeStyle = '#aeb8c6';
  ctx.lineWidth = 4;
  for (let i = -256; i < 768; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 206, 206);
    ctx.moveTo(i + 206, 0);
    ctx.lineTo(i, 206);
    ctx.stroke();
  }
  ctx.strokeStyle = '#d3dae5';
  ctx.lineWidth = 2;
  for (let i = -256; i < 768; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 206, 206);
    ctx.moveTo(i + 206, 0);
    ctx.lineTo(i, 206);
    ctx.stroke();
  }
  // Embroidered eyelet dots inside diamonds
  ctx.fillStyle = '#8e99aa';
  for (let x = 24; x < 512; x += 48) {
    for (let y = 40; y < 192; y += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Clean ribbed lower border rim
  ctx.fillStyle = '#e4e9f0';
  ctx.fillRect(0, 206, 512, 50);
  ctx.strokeStyle = '#9aa5b5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 206);
  ctx.lineTo(512, 206);
  ctx.stroke();
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = '#c8d0dc';
    ctx.fillRect(x, 212, 4, 38);
  }
  return configTex(canvas, anisotropy, true, 2, 1);
}

function createGamchaTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#fbf5ec';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(206, 52, 52, 0.88)';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 12, 256);
    ctx.fillRect(x + 17, 0, 4, 256);
  }
  ctx.fillStyle = 'rgba(196, 42, 46, 0.62)';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 256, 12);
    ctx.fillRect(0, y + 17, 256, 4);
  }
  return configTex(canvas, anisotropy, true, 1, 2.4);
}

function createCottonWeaveTexture(anisotropy: number): THREE.CanvasTexture {
  // Subtle mottled slub cotton weave matching Farhan's kurta & trousers
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ebebeb';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.075)';
    ctx.fillRect(0, y, 512, 2);
  }
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 10 + rand() * 26;
    const h = 4 + rand() * 8;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.038)' : 'rgba(255,255,255,0.045)';
    ctx.fillRect(x, y, w, h);
  }
  return configTex(canvas, anisotropy, true, 2, 2);
}

function createSareeTexture(
  baseHex: string,
  borderHex: string,
  dotHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  // High-res 512x512 silk weave with subtle golden floral buti & zari hem border (used for Ammu's hijab tail)
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven silk vertical slub lines
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 512; x += 24) ctx.fillRect(x, 0, 3, 512);

  // Delicate small golden motifs spaced lightly for modest elegance
  ctx.fillStyle = dotHex;
  for (let y = 52; y < 405; y += 84) {
    const rowShift = ((y / 84) % 2) * 42;
    for (let x = rowShift + 38; x < 512; x += 84) {
      for (const [ox, oy] of [
        [0, -5.5],
        [5.5, 0],
        [0, 5.5],
        [-5.5, 0],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.arc(x, y, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dotHex;
    }
  }

  // Ornate woven gold zari border strip along the trailing edge
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 424, 512, 88);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 434, 512, 7);
  ctx.fillRect(0, 492, 512, 7);
  ctx.fillStyle = '#fff2d0';
  for (let x = 24; x < 512; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 449);
    ctx.lineTo(x + 12, 464);
    ctx.lineTo(x, 479);
    ctx.lineTo(x - 12, 464);
    ctx.closePath();
    ctx.fill();
  }
  return configTex(canvas, anisotropy, true, 1, 1);
}

/**
 * Exact procedural reproduction of Ammu's teal floral embroidered kameez
 * from Colorful_Teal_Kurta_Character_in_T-Pose_d7cd7a82.png:
 * mottled peacock-teal cotton base, staggered golden-orange floral motifs with
 * sage leaves, and wide ornate gold rosette hem border.
 */
function createAmmuKameezTexture(
  anisotropy: number,
  borderMode: 'hem' | 'cuff' | 'plain' = 'hem',
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#0d8387';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mottled cotton slub variation matching the T-pose fabric
  let seed = 2026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 820; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 10 + rand() * 28;
    const h = 4 + rand() * 10;
    ctx.fillStyle = rand() > 0.48 ? 'rgba(32, 166, 168, 0.16)' : 'rgba(6, 78, 84, 0.18)';
    ctx.fillRect(x, y, w, h);
  }

  const drawSmallFloral = (cx: number, cy: number, s = 1) => {
    // Tiny sage-gold leaves underneath
    ctx.fillStyle = '#9aa834';
    ctx.beginPath();
    ctx.ellipse(cx - 8 * s, cy + 7 * s, 5.5 * s, 2.8 * s, -0.55, 0, Math.PI * 2);
    ctx.ellipse(cx + 8 * s, cy + 7 * s, 5.5 * s, 2.8 * s, 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Little stem
    ctx.strokeStyle = '#d89b28';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12 * s);
    ctx.lineTo(cx, cy - 2 * s);
    ctx.stroke();
    // 5 marigold-orange petals
    ctx.fillStyle = '#eaa126';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 6.4 * s, cy - 3 * s + Math.sin(a) * 6.4 * s, 4.1 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Warm amber inner core
    ctx.fillStyle = '#c86618';
    ctx.beginPath();
    ctx.arc(cx, cy - 3 * s, 3.0 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe79c';
    ctx.beginPath();
    ctx.arc(cx, cy - 3 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
  };

  const maxY = borderMode === 'hem' ? 388 : borderMode === 'cuff' ? 416 : 512;
  for (let row = 0, y = 34; y < maxY; row++, y += 64) {
    const xOff = (row % 2) * 32;
    for (let x = xOff + 32; x < 512; x += 64) {
      drawSmallFloral(x, y, 1.0);
    }
  }

  if (borderMode !== 'plain') {
    // Ornate wide gold rosette hem border band (or matching sleeve cuff band)
    const borderTop = borderMode === 'hem' ? 398 : 426;
    const borderH = 512 - borderTop;
    ctx.fillStyle = '#e5a428';
    ctx.fillRect(0, borderTop, 512, 8);
    ctx.fillStyle = '#09676b';
    ctx.fillRect(0, borderTop + 8, 512, borderH - 18);
    ctx.fillStyle = '#e5a428';
    ctx.fillRect(0, 496, 512, 10);

    // Inner cream-gold beaded line
    ctx.fillStyle = '#f8d36e';
    for (let x = 16; x < 512; x += 24) {
      ctx.beginPath();
      ctx.arc(x, borderTop + 17, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, 488, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Row of bold golden marigold rosettes along the border
    const rosetteY = borderTop + borderH * 0.54;
    const rosetteStep = borderMode === 'hem' ? 64 : 48;
    const rosetteR = borderMode === 'hem' ? 13 : 9.5;
    for (let x = rosetteStep / 2; x < 512; x += rosetteStep) {
      ctx.fillStyle = '#9aa834';
      ctx.beginPath();
      ctx.ellipse(x - rosetteR * 1.4, rosetteY, rosetteR * 0.55, rosetteR * 0.25, -0.35, 0, Math.PI * 2);
      ctx.ellipse(x + rosetteR * 1.4, rosetteY, rosetteR * 0.55, rosetteR * 0.25, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0b030';
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(
          x + Math.cos(a) * rosetteR,
          rosetteY + Math.sin(a) * rosetteR,
          rosetteR * 0.44,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = '#c86014';
      ctx.beginPath();
      ctx.arc(x, rosetteY, rosetteR * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeaa4';
      ctx.beginPath();
      ctx.arc(x, rosetteY, rosetteR * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configTex(canvas, anisotropy, true, borderMode === 'hem' ? 1.8 : borderMode === 'plain' ? 1.6 : 1.0, 1);
}

/** Vertical embroidered chest placket strip matching Ammu's T-pose reference image */
function createAmmuPlacketTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#096d71';
  ctx.fillRect(0, 0, 128, 256);
  // Crisp outer gold embroidered borders
  ctx.strokeStyle = '#e8a82b';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 6, 112, 244);
  ctx.strokeStyle = '#f5d273';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 18, 88, 220);

  // Inner teal center strip with tiny gold floral dots & diamonds
  for (let y = 34; y < 228; y += 26) {
    // Left & right side dots
    ctx.fillStyle = '#efae2e';
    ctx.beginPath();
    ctx.arc(34, y, 4.5, 0, Math.PI * 2);
    ctx.arc(94, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Center diamond rosette
    ctx.fillStyle = '#f7d16a';
    ctx.beginPath();
    ctx.moveTo(64, y - 8);
    ctx.lineTo(73, y);
    ctx.lineTo(64, y + 8);
    ctx.lineTo(55, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c86014';
    ctx.beginPath();
    ctx.arc(64, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return configTex(canvas, anisotropy, true, 1, 1);
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const maxAniso = renderer.capabilities.getMaxAnisotropy() || 1;
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const mosaic = createMosaicTextures(maxAniso);
  trackTex(mosaic.map);
  trackTex(mosaic.bump);
  trackTex(mosaic.rough);

  const kitchen = createKitchenTileTextures(maxAniso);
  trackTex(kitchen.map);
  trackTex(kitchen.bump);
  trackTex(kitchen.rough);

  const redOxide = createRedOxideTextures(maxAniso);
  trackTex(redOxide.map);
  trackTex(redOxide.bump);
  trackTex(redOxide.rough);

  const courtyard = createCourtyardTextures(maxAniso);
  trackTex(courtyard.map);
  trackTex(courtyard.bump);

  const teak = createWoodPlankTextures('#8f5932', '#472812', '#2c1709', 8, maxAniso, 2, 3);
  trackTex(teak.map);
  trackTex(teak.bump);

  const bedWood = createWoodPlankTextures('#b37c4d', '#633c1c', '#452710', 8, maxAniso, 2.5, 4.2);
  trackTex(bedWood.map);
  trackTex(bedWood.bump);

  const aoTex = trackTex(createAoGradientTexture());
  const shaftTex = trackTex(createSunShaftTexture());
  const spillTex = trackTex(createSpillTexture());
  const shadowTex = trackTex(createContactShadowTexture());
  const carpetTex = trackTex(createShotoronjiCarpetTexture(maxAniso));
  const bedTex = trackTex(createFabricPatternTexture('#f5e8d4', '#1f7f82', '#d85f42', maxAniso, 2, 2));
  const curtainTexA = trackTex(createFabricPatternTexture('#fff0d9', '#dc6a48', '#f2bd52', maxAniso, 1.5, 2));
  const curtainTexB = trackTex(createFabricPatternTexture('#e6f2ef', '#207c7d', '#eab444', maxAniso, 1.5, 2));
  const tableTex = trackTex(createFabricPatternTexture('#f9f2e4', '#cc433b', '#f2bc4f', maxAniso, 2, 2));
  const backsplashTex = trackTex(createKitchenBacksplashTexture(maxAniso));
  const artTexA = trackTex(createWallArtTexture(0, maxAniso));
  const artTexB = trackTex(createWallArtTexture(1, maxAniso));
  const parcelTex = trackTex(createParcelTexture(maxAniso));
  const umbrellaTex = trackTex(createUmbrellaTexture(maxAniso));
  const tupiTex = trackTex(createTupiTexture(maxAniso));
  const gamchaTex = trackTex(createGamchaTexture(maxAniso));
  const cottonTex = trackTex(createCottonWeaveTexture(maxAniso));
  // Ammu matched to Colorful_Teal_Kurta_Character_in_T-Pose_d7cd7a82.png + modest maroon silk hijab
  const ammuKameezTex = trackTex(createAmmuKameezTexture(maxAniso, 'hem'));
  const ammuBodiceTex = trackTex(createAmmuKameezTexture(maxAniso, 'plain'));
  const ammuSleeveTex = trackTex(createAmmuKameezTexture(maxAniso, 'cuff'));
  const ammuPlacketTex = trackTex(createAmmuPlacketTexture(maxAniso));

  // Floor PBR materials
  const floorMosaic = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: mosaic.map,
      bumpMap: mosaic.bump,
      bumpScale: 0.02,
      roughnessMap: mosaic.rough,
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    }),
  );
  const floorDining = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: teak.map,
      bumpMap: teak.bump,
      bumpScale: 0.024,
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
    }),
  );
  const floorKitchen = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: kitchen.map,
      bumpMap: kitchen.bump,
      bumpScale: 0.022,
      roughnessMap: kitchen.rough,
      roughness: 0.32,
      metalness: 0.03,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
    }),
  );
  const floorBedroom = trackMat(
    new THREE.MeshStandardMaterial({
      map: bedWood.map,
      bumpMap: bedWood.bump,
      bumpScale: 0.02,
      roughness: 0.62,
      metalness: 0.02,
    }),
  );
  const floorVeranda = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: redOxide.map,
      bumpMap: redOxide.bump,
      bumpScale: 0.015,
      roughnessMap: redOxide.rough,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
    }),
  );
  const floorCourtyard = trackMat(
    new THREE.MeshStandardMaterial({
      map: courtyard.map,
      bumpMap: courtyard.bump,
      bumpScale: 0.028,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  // Wall materials tailored to each Bangladeshi home room
  const wallLiving = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlasterWallTexture('#f4e8d2', '#cbe0d4', '#8b5e3c', maxAniso)),
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const wallDining = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlasterWallTexture('#f5e0cc', '#d49d79', '#6f4226', maxAniso)),
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const wallKitchen = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlasterWallTexture('#e9f2ee', '#b2cfc7', '#4f7a73', maxAniso)),
      roughness: 0.78,
      metalness: 0.0,
    }),
  );
  const wallBedroom = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlasterWallTexture('#eee8f2', '#c8bedb', '#7b6187', maxAniso)),
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const wallVeranda = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlasterWallTexture('#f4dfc2', '#c76c4e', '#753927', maxAniso)),
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const wallCourtyard = trackMat(
    new THREE.MeshStandardMaterial({
      map: trackTex(createPlasterWallTexture('#f2e3c8', '#b86c48', '#8c4c2f', maxAniso)),
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const wallTrimTeak = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.65, metalness: 0.03 }),
  );
  const wallBaseboard = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x422514, roughness: 0.72, metalness: 0.02 }),
  );
  const ceilingWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.95, metalness: 0.0 }),
  );
  const aoFloorEdge = trackMat(
    new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const aoCeilingEdge = trackMat(
    new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  );

  // Furniture & prop PBR materials
  const woodTeak = trackMat(
    new THREE.MeshStandardMaterial({
      map: teak.map,
      bumpMap: teak.bump,
      bumpScale: 0.02,
      roughness: 0.56,
      metalness: 0.03,
    }),
  );
  const woodDarkBeam = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x452817, roughness: 0.78, metalness: 0.02 }),
  );
  const woodAlmirah = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6b3a22,
      roughness: 0.38,
      metalness: 0.05,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    }),
  );
  const steelMirror = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdce6ee,
      roughness: 0.08,
      metalness: 0.94,
      envMapIntensity: 1.4,
    }),
  );
  const brass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6b44a, roughness: 0.22, metalness: 0.88 }),
  );
  const terracotta = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb85838, roughness: 0.84, metalness: 0.02 }),
  );
  const ceramicWhite = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9f5ed,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.6,
    }),
  );
  const fridgeBody = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9ece9,
      roughness: 0.18,
      metalness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
  );
  const fridgeHandle = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2ccd1, roughness: 0.22, metalness: 0.88 }),
  );
  const sofaFabric = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a6c6f, roughness: 0.88, metalness: 0.0 }),
  );
  const sofaCushion = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc763c, roughness: 0.84, metalness: 0.0 }),
  );
  const sofaCushionAlt = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab442, roughness: 0.84, metalness: 0.0 }),
  );
  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.94, metalness: 0.0 }),
  );
  const bedsheetMat = trackMat(
    new THREE.MeshStandardMaterial({ map: bedTex, roughness: 0.86, metalness: 0.0 }),
  );
  const tableClothMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.85, metalness: 0.0 }),
  );
  const curtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: curtainTexA,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  const curtainMatAlt = trackMat(
    new THREE.MeshStandardMaterial({
      map: curtainTexB,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  const clothesMats = [0xd94e5a, 0xf2b53c, 0x289296, 0x677ec2, 0xf4f0e8].map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.86,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
  );
  const rope = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcba874, roughness: 0.94, metalness: 0.0 }),
  );
  const bamboo = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb78e46, roughness: 0.62, metalness: 0.04 }),
  );
  const bambooBright = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x76b85a,
      roughness: 0.45,
      metalness: 0.05,
      emissive: 0x1b4712,
      emissiveIntensity: 0.35,
    }),
  );
  const windowGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcf2ff,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.35,
    }),
  );
  const windowSkyDay = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfff0c8 }),
  );
  const sunShaftMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shaftTex,
      color: 0xffe8b4,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const bulbGlowWarm = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffba52,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
  );
  const bulbGlowCool = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4fbff,
      emissive: 0xc8e8ff,
      emissiveIntensity: 0.8,
      roughness: 0.28,
    }),
  );
  const plantLeaf = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b7a3c,
      roughness: 0.66,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const spillWater = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: spillTex,
      color: 0x67d1ef,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const spillFoam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fbff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const contactShadow = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const parcelPaper = trackMat(
    new THREE.MeshStandardMaterial({
      map: parcelTex,
      roughness: 0.56,
      metalness: 0.08,
      emissive: 0x452608,
      emissiveIntensity: 0.3,
    }),
  );
  const parcelTwine = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd43d26, roughness: 0.72, metalness: 0.05 }),
  );
  const coinGold = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc83b,
      roughness: 0.2,
      metalness: 0.88,
      emissive: 0x6b3e04,
      emissiveIntensity: 0.32,
      envMapIntensity: 1.5,
    }),
  );
  const coinRim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe488,
      roughness: 0.16,
      metalness: 0.92,
      emissive: 0x704606,
      emissiveIntensity: 0.26,
      envMapIntensity: 1.6,
    }),
  );
  const guideChevronTex = trackTex(createGuideChevronTexture());
  const guideChevron = trackMat(
    new THREE.MeshBasicMaterial({
      map: guideChevronTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const umbrellaFabric = trackMat(
    new THREE.MeshStandardMaterial({
      map: umbrellaTex,
      roughness: 0.55,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const magnetRed = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6392c,
      roughness: 0.35,
      metalness: 0.45,
      emissive: 0x52120c,
      emissiveIntensity: 0.35,
    }),
  );
  const shieldAura = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8be067,
      roughness: 0.25,
      metalness: 0.15,
      emissive: 0x3ea832,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.68,
    }),
  );
  const magnetAura = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd15c,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  const cushionFabric = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9485a,
      roughness: 0.82,
      metalness: 0.04,
      emissive: 0x45121a,
      emissiveIntensity: 0.25,
    }),
  );
  const pickleJar = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd98a1c,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.9,
      emissive: 0x6b3a04,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const pickleLid = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc92838,
      roughness: 0.42,
      metalness: 0.18,
    }),
  );
  const pickleAura = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff8c2b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const sandalWarningMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4936,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  const potClay = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa64b2e,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const potSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8d2da,
      roughness: 0.24,
      metalness: 0.84,
      envMapIntensity: 1.3,
    }),
  );
  const chickenWhite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e0,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const chickenComb = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd92c2c,
      roughness: 0.52,
    }),
  );
  const chickenBeak = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf2a826,
      roughness: 0.45,
    }),
  );
  const kitchenBacksplash = trackMat(
    new THREE.MeshStandardMaterial({ map: backsplashTex, roughness: 0.35, metalness: 0.04 }),
  );
  const frameArtA = trackMat(
    new THREE.MeshStandardMaterial({ map: artTexA, roughness: 0.6, metalness: 0.0 }),
  );
  const frameArtB = trackMat(
    new THREE.MeshStandardMaterial({ map: artTexB, roughness: 0.6, metalness: 0.0 }),
  );
  const grateIron = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d3135, roughness: 0.45, metalness: 0.72 }),
  );

  // Built-in procedural character materials:
  // Farhan matched to T-pose PNG (teal kurta, charcoal trousers, white crochet tupi, warm skin)
  // Ammu redesigned (crimson-gold embroidered kurti, cream palazzo salwar, golden-mustard dupatta)
  const skin = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfa27e, roughness: 0.56, metalness: 0.0 }));
  const ammuSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6a882, roughness: 0.54, metalness: 0.0 }));
  const hair = trackMat(new THREE.MeshStandardMaterial({ color: 0x181416, roughness: 0.58, metalness: 0.05 }));
  const eyeDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: 0.1, metalness: 0.08 }));
  const eyeWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.0 }));
  const cheekRosy = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc826e, roughness: 0.72, transparent: true, opacity: 0.34 }),
  );
  const mouthDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f2f28, roughness: 0.56 }));
  const mouthInner = trackMat(new THREE.MeshStandardMaterial({ color: 0xc95a50, roughness: 0.62 }));
  const tupiMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tupiTex, color: 0xffffff, roughness: 0.85, metalness: 0.0 }),
  );
  const tasselMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7eee3, roughness: 0.9 }));
  const kurtaSaffron = trackMat(
    new THREE.MeshStandardMaterial({
      map: cottonTex,
      color: 0x0f828a,
      roughness: 0.82,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const scarfTeal = trackMat(
    new THREE.MeshStandardMaterial({
      map: gamchaTex,
      color: 0xffffff,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
  );
  const trousersIndigo = trackMat(
    new THREE.MeshStandardMaterial({ map: cottonTex, color: 0x36383b, roughness: 0.88 }),
  );
  const satchelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5436, roughness: 0.7, metalness: 0.04 }));
  const sandalLeather = trackMat(new THREE.MeshStandardMaterial({ color: 0x524844, roughness: 0.65, metalness: 0.04 }));
  const sandalSole = trackMat(new THREE.MeshStandardMaterial({ color: 0x38322f, roughness: 0.88 }));

  // Modest Bangladeshi Ammu matched strictly to T-pose PNG:
  // Teal floral embroidered kameez, mustard-yellow cotton trousers, dark brown leather sandals,
  // and deep maroon silk hijab with subtle gold zari border (stands out clearly from Farhan's teal kurta!).
  const hijabTex = trackTex(createSareeTexture('#7d1d34', '#e5b34b', '#f2cf78', maxAniso));
  const sareeBody = trackMat(
    new THREE.MeshStandardMaterial({ map: ammuKameezTex, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide }),
  );
  const ammuBodice = trackMat(
    new THREE.MeshStandardMaterial({ map: ammuBodiceTex, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide }),
  );
  const ammuSleeve = trackMat(
    new THREE.MeshStandardMaterial({ map: ammuSleeveTex, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide }),
  );
  const ammuPlacket = trackMat(
    new THREE.MeshStandardMaterial({ map: ammuPlacketTex, roughness: 0.56, metalness: 0.14 }),
  );
  const hijabFabric = trackMat(
    new THREE.MeshStandardMaterial({ map: cottonTex, color: 0x821e36, roughness: 0.66, metalness: 0.04, side: THREE.DoubleSide }),
  );
  const sareePallu = trackMat(
    new THREE.MeshStandardMaterial({ map: hijabTex, roughness: 0.58, metalness: 0.08, side: THREE.DoubleSide }),
  );
  const sareeBlouse = trackMat(
    new THREE.MeshStandardMaterial({ map: cottonTex, color: 0xf4ead6, roughness: 0.84, metalness: 0.02 }),
  );
  const ammuTrousers = trackMat(
    new THREE.MeshStandardMaterial({ map: cottonTex, color: 0xe6a622, roughness: 0.82, metalness: 0.02 }),
  );
  const bindiRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xd92232, roughness: 0.35 }));
  const marigold = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b03c, roughness: 0.36, metalness: 0.58 }));
  const chappalSole = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f3a2a, roughness: 0.78 }));
  const chappalStrap = trackMat(new THREE.MeshStandardMaterial({ color: 0x76543e, roughness: 0.6 }));

  return {
    textures,
    materials,
    floorMosaic,
    floorDining,
    floorKitchen,
    floorBedroom,
    floorVeranda,
    floorCourtyard,
    wallLiving,
    wallDining,
    wallKitchen,
    wallBedroom,
    wallVeranda,
    wallCourtyard,
    wallTrimTeak,
    wallBaseboard,
    ceilingWhite,
    aoFloorEdge,
    aoCeilingEdge,
    woodTeak,
    woodDarkBeam,
    woodAlmirah,
    steelMirror,
    brass,
    terracotta,
    ceramicWhite,
    fridgeBody,
    fridgeHandle,
    sofaFabric,
    sofaCushion,
    sofaCushionAlt,
    carpetMat,
    bedsheetMat,
    tableClothMat,
    curtainMat,
    curtainMatAlt,
    clothesMats,
    rope,
    bamboo,
    bambooBright,
    windowGlass,
    windowSkyDay,
    sunShaftMat,
    bulbGlowWarm,
    bulbGlowCool,
    plantLeaf,
    spillWater,
    spillFoam,
    contactShadow,
    parcelPaper,
    parcelTwine,
    coinGold,
    coinRim,
    guideChevron,
    umbrellaFabric,
    magnetRed,
    shieldAura,
    magnetAura,
    cushionFabric,
    pickleJar,
    pickleLid,
    pickleAura,
    sandalWarningMat,
    potClay,
    potSteel,
    chickenWhite,
    chickenComb,
    chickenBeak,
    kitchenBacksplash,
    frameArtA,
    frameArtB,
    grateIron,
    skin,
    ammuSkin,
    hair,
    eyeDark,
    eyeWhite,
    cheekRosy,
    mouthDark,
    mouthInner,
    tupiMat,
    tasselMat,
    kurtaSaffron,
    scarfTeal,
    trousersIndigo,
    satchelMat,
    sandalLeather,
    sandalSole,
    sareeBody,
    ammuBodice,
    ammuSleeve,
    ammuPlacket,
    sareePallu,
    sareeBlouse,
    ammuTrousers,
    hijabFabric,
    bindiRed,
    marigold,
    chappalSole,
    chappalStrap,
    dispose() {
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
