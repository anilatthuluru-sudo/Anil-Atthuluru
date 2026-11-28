import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createTerrazzoFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#e7e1d6';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle honed limestone tile grid (4x4 slabs)
  const tile = 128;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const tint = ((gx * 7 + gy * 13) % 5) * 2 - 4;
      const baseR = 231 + tint;
      const baseG = 225 + tint;
      const baseB = 214 + tint;
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(gx * tile + 2, gy * tile + 2, tile - 4, tile - 4);
    }
  }

  // Fine architectural terrazzo mineral flecks (deterministic pseudo-random)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const fleckColors = ['#c9bfb0', '#b5a896', '#dfd7c9', '#998975', '#f2ede4', '#bfa374'];
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = fleckColors[Math.floor(rand() * fleckColors.length)];
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.1 + rand() * 2.6;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.55 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp brass-tinted grout lines
  ctx.strokeStyle = 'rgba(155, 138, 114, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tile, 0);
    ctx.lineTo(i * tile, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * tile);
    ctx.lineTo(512, i * tile);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 16);
  map.anisotropy = maxAnisotropy;

  // Linear grayscale bump map for subtle joint micro-relief
  const [bumpCanvas, bCtx] = makeCanvas(512, 512);
  bCtx.fillStyle = '#dcdcdc';
  bCtx.fillRect(0, 0, 512, 512);
  bCtx.strokeStyle = '#606060';
  bCtx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    bCtx.beginPath();
    bCtx.moveTo(i * tile, 0);
    bCtx.lineTo(i * tile, 512);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i * tile);
    bCtx.lineTo(512, i * tile);
    bCtx.stroke();
  }
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 16);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createStoneVeiningTexture(
  baseHex: string,
  veinHex: string,
  maxAnisotropy: number,
  fluted = false,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (fluted) {
    const flutes = 24;
    const w = 512 / flutes;
    for (let i = 0; i < flutes; i++) {
      const grad = ctx.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0.16)');
      grad.addColorStop(0.28, 'rgba(255,255,255,0.08)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.14)');
      grad.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(i * w, 0, w, 512);
    }
  } else {
    ctx.strokeStyle = veinHex;
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 28; i++) {
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      let y = (i / 28) * 512;
      ctx.moveTo(0, y);
      for (let x = 32; x <= 512; x += 32) {
        y += Math.sin(x * 0.02 + i * 1.7) * 5;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMallArchTexture(
  mallName: string,
  subtitle: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);

  // Dark brushed bronze / obsidian architectural fascia plate
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#1d1b18');
  grad.addColorStop(0.5, '#27231e');
  grad.addColorStop(1, '#1a1815');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Fine recessed champagne brass hairline border
  ctx.strokeStyle = '#c5a167';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 988, 220);

  ctx.strokeStyle = 'rgba(197, 161, 103, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 30, 964, 196);

  // Mall Name (= Resume Name) in architectural display lettering
  const displayTitle = mallName.trim().toUpperCase() || 'ATTHULURU GALLERIA';
  ctx.fillStyle = '#f4ecdc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 66;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  while (ctx.measureText(displayTitle).width > 900 && fontSize > 34) {
    fontSize -= 3;
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  }
  ctx.fillText(displayTitle, 512, 108);

  // Subtitle
  ctx.fillStyle = '#c9aa72';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle.trim().slice(0, 68), 512, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStoreFasciaTexture(
  storeName: string,
  category: string,
  accentHex: string,
  bayLabel: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 224);

  ctx.fillStyle = '#1b1917';
  ctx.fillRect(0, 0, 1024, 224);

  // Subtle architectural metallic top/bottom trim line
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 1024, 8);
  ctx.fillRect(0, 216, 1024, 8);

  // Unit bay reference marker on left
  ctx.fillStyle = 'rgba(244, 236, 220, 0.55)';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(bayLabel.toUpperCase(), 38, 112);

  // Store brand title centered
  const title = storeName.trim().toUpperCase();
  ctx.fillStyle = '#f8f3ea';
  ctx.textAlign = 'center';
  let fontSize = 58;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  while (ctx.measureText(title).width > 680 && fontSize > 30) {
    fontSize -= 3;
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  }
  ctx.fillText(title, 535, 92);

  // Category subtitle
  ctx.fillStyle = accentHex;
  ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(category.trim().slice(0, 44), 535, 156);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 15, 12, 0.52)');
  grad.addColorStop(0.55, 'rgba(18, 15, 12, 0.22)');
  grad.addColorStop(1, 'rgba(18, 15, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
