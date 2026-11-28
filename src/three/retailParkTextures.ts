import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createTerrazzoTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#ede8df';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural tile joints (2x2)
  ctx.strokeStyle = 'rgba(130, 120, 105, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size / 2 - 2, size / 2 - 2);
  ctx.strokeRect(size / 2 + 1, 1, size / 2 - 2, size / 2 - 2);
  ctx.strokeRect(1, size / 2 + 1, size / 2 - 2, size / 2 - 2);
  ctx.strokeRect(size / 2 + 1, size / 2 + 1, size / 2 - 2, size / 2 - 2);

  // Deterministic terrazzo mineral flecks
  const flecks = ['#c8beae', '#d8d0c4', '#a89f91', '#f7f4ee', '#b59b78'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = flecks[Math.floor(rand() * flecks.length)];
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 5;
    const h = 2 + rand() * 4;
    ctx.fillRect(x, y, w, h);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, size, size);
  bctx.strokeStyle = '#606060';
  bctx.lineWidth = 3;
  bctx.strokeRect(1, 1, size / 2 - 2, size / 2 - 2);
  bctx.strokeRect(size / 2 + 1, 1, size / 2 - 2, size / 2 - 2);
  bctx.strokeRect(1, size / 2 + 1, size / 2 - 2, size / 2 - 2);
  bctx.strokeRect(size / 2 + 1, size / 2 + 1, size / 2 - 2, size / 2 - 2);

  const map = finalizeColorTexture(colorCanvas, maxAnisotropy, 10, 26);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 26);
  bumpMap.anisotropy = Math.min(4, maxAnisotropy);
  return { map, bumpMap };
}

export function createStoneCladdingTexture(maxAnisotropy: number, baseHex = '#e6dfd3'): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Horizontal limestone ashlar bands
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(40,35,28,0.04)';
    ctx.fillRect(0, y, w, 64);
    ctx.strokeStyle = 'rgba(95, 86, 74, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    const offset = (row % 2) * 128;
    for (let x = offset; x < w; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  return finalizeColorTexture(canvas, maxAnisotropy, 3, 2);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 17, 15, 0.45)');
  grad.addColorStop(0.6, 'rgba(18, 17, 15, 0.16)');
  grad.addColorStop(1, 'rgba(18, 17, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createMallFacadeSignTexture(
  mallName: string,
  tagline: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1536;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep architectural bronze-charcoal signboard
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#1d2129');
  grad.addColorStop(1, '#12151b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Brass architectural inner frame
  ctx.strokeStyle = '#c8a464';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Primary Mall Name
  ctx.fillStyle = '#f8f5ef';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(mallName.toUpperCase(), w / 2, h * 0.42);

  // Architectural divider line
  ctx.strokeStyle = 'rgba(200, 164, 100, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.64);
  ctx.lineTo(w * 0.76, h * 0.64);
  ctx.stroke();

  // Tagline
  ctx.fillStyle = '#e6c88f';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(tagline.toUpperCase(), w / 2, h * 0.79);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createAtriumScreenTexture(
  value: string,
  label: string,
  sublabel: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#151921';
  ctx.fillRect(0, 0, w, h);

  // Top accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 14);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 64; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#faf7f2';
  ctx.font = '700 108px "IBM Plex Mono", monospace';
  ctx.fillText(value, w / 2, h * 0.42);

  ctx.fillStyle = '#e5c68b';
  ctx.font = '600 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(label, w / 2, h * 0.68);

  ctx.fillStyle = '#a8b0be';
  ctx.font = '400 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(sublabel, w / 2, h * 0.84);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createStoreFasciaTexture(
  brandName: string,
  designCaption: string,
  primaryHex: string,
  accentHex: string,
  isFlagship: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle bottom accent trim
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, h - 18, w, 18);

  // Crisp frame line
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 42);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Brand name in clean typographic style (no official trademark logos)
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 84px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    isFlagship ? `${brandName.toUpperCase()}  ·  FLAGSHIP CASE` : brandName.toUpperCase(),
    w / 2,
    h * 0.42,
  );

  // Mandatory "Inspired by [brand] store design" disclaimer
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(designCaption, w / 2, h * 0.74);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createExhibitBoardTexture(
  kicker: string,
  heading: string,
  lines: string[],
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8f5ef';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 24);

  ctx.strokeStyle = '#d6cfc4';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 40, w - 32, h - 56);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText(kicker.toUpperCase(), 56, 68);

  ctx.fillStyle = '#181715';
  ctx.font = '700 56px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(heading, 56, 114);

  ctx.strokeStyle = '#d6cfc4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 194);
  ctx.lineTo(w - 56, 194);
  ctx.stroke();

  ctx.fillStyle = '#2d2b28';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  let y = 224;
  for (const line of lines.slice(0, 7)) {
    ctx.fillText(`•  ${line}`, 56, y);
    y += 54;
  }

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createDirectoryTotemTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 860;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181c24';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#b85d2a';
  ctx.fillRect(0, 0, w, 18);

  ctx.fillStyle = '#f8f5ef';
  ctx.font = '700 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('MALL DIRECTORY', 38, 78);

  ctx.fillStyle = '#d8bc84';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText('TAP TO TELEPORT', 38, 118);

  const sections = [
    ['GROUND FLOOR · WEST', 'KFC (Flagship) · Reliance · Pizza Hut · Mr.DIY'],
    ['GROUND FLOOR · EAST', 'OWND · Zudio · V-Mart · Fabletics (RBL)'],
    ['EXPERIENCE WING', 'Sparrow Shopfit · B.K. Designs'],
    ['FIRST FLOOR (1F)', 'Academy & Certs · Community Zone'],
    ['X-RAY OVERLAY', 'Behind the Walls · Trade Routes'],
  ];

  let y = 190;
  for (const [title, desc] of sections) {
    ctx.fillStyle = '#e5c68b';
    ctx.font = '600 20px "IBM Plex Mono", monospace';
    ctx.fillText(title, 38, y);
    ctx.fillStyle = '#f3f1ec';
    ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(desc, 38, y + 34);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(38, y + 76);
    ctx.lineTo(w - 38, y + 76);
    ctx.stroke();
    y += 116;
  }

  return finalizeColorTexture(canvas, maxAnisotropy);
}
