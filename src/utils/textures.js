import * as THREE from 'three';

/**
 * Generates procedural studio + sunset environment map for metallic gold PBR reflections.
 */
export function createGoldEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#120a24');

  // Rich softbox spheres creating dazzling gold & violet specular sweeps
  const lights = [
    { pos: [0, 14, 12], scale: 8, color: '#fff3cf', intensity: 4.0 },
    { pos: [16, 6, 6], scale: 6, color: '#ffca6b', intensity: 3.4 },
    { pos: [-16, 8, -4], scale: 7, color: '#9c6dff', intensity: 2.8 },
    { pos: [0, -10, 4], scale: 12, color: '#58308a', intensity: 1.6 },
    { pos: [10, 12, -16], scale: 9, color: '#ffdf9e', intensity: 3.0 },
    { pos: [-12, 3, 14], scale: 5, color: '#5d92ff', intensity: 2.0 },
    { pos: [0, 3, 18], scale: 4, color: '#ffffff', intensity: 4.5 },
  ];

  const sphereGeo = new THREE.SphereGeometry(1, 16, 16);
  lights.forEach((l) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(l.color).multiplyScalar(l.intensity),
    });
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.position.set(...l.pos);
    mesh.scale.setScalar(l.scale);
    envScene.add(mesh);
  });

  const envRT = pmrem.fromScene(envScene, 0.04);
  sphereGeo.dispose();
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Generates brushed metallic gold bump/roughness map.
 */
export function createBrushedGoldMap() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#999999';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const y = Math.random() * size;
    const shade = 115 + Math.floor(Math.random() * 85);
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.28)`;
    ctx.lineWidth = Math.random() * 1.6 + 0.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Draws arcane geometric symbols onto a door panel canvas.
 */
function drawArcaneSymbol(ctx, cx, cy, r, variant, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.4;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;

  // Outer circle
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  const type = variant % 6;
  if (type === 0) {
    // Celestial Starburst
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r * 0.88 : r * 0.32;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (type === 1) {
    // Crescent Moon & Sun Dot
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0.4, Math.PI * 2 - 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.22, 0, r * 0.45, 0.6, Math.PI * 2 - 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.08, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 2) {
    // Sacred Diamond & Cross
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.88);
    ctx.lineTo(r * 0.62, 0);
    ctx.lineTo(0, r * 0.88);
    ctx.lineTo(-r * 0.62, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, 0);
    ctx.lineTo(r * 0.9, 0);
    ctx.moveTo(0, -r * 0.9);
    ctx.lineTo(0, r * 0.9);
    ctx.stroke();
  } else if (type === 3) {
    // Hourglass of Time
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.65);
    ctx.lineTo(r * 0.55, -r * 0.65);
    ctx.lineTo(-r * 0.55, r * 0.65);
    ctx.lineTo(r * 0.55, r * 0.65);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 4) {
    // Nested Hexagram
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (k * Math.PI) / 3 - Math.PI / 2;
        const x = Math.cos(a) * r * 0.78;
        const y = Math.sin(a) * r * 0.78;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    // All-seeing portal eye / diamond
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, 0);
    ctx.quadraticCurveTo(0, -r * 0.65, r * 0.85, 0);
    ctx.quadraticCurveTo(0, r * 0.65, -r * 0.85, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Generates an ornate painted door panel texture with gold filigree & glowing symbol.
 */
export function createDoorPanelTexture({ baseColor, accentColor, glowColor, variant = 0, dayLabel = '' }) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rich lacquered vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, baseColor);
  grad.addColorStop(0.5, accentColor);
  grad.addColorStop(1, '#090612');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle wood/lacquer grain
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    const x = Math.random() * w;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 6, h);
    ctx.stroke();
  }

  // Ornate gold double border
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 16, w - 28, h - 32);
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.72;
  ctx.strokeRect(26, 28, w - 52, h - 56);
  ctx.globalAlpha = 1;

  // Recessed upper & lower carved panels
  const panelStyle = (x, y, pw, ph) => {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, pw, ph);
    ctx.strokeStyle = 'rgba(255,244,200,0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 6, y + 6, pw - 12, ph - 12);
  };

  panelStyle(40, 48, w - 80, 210);
  panelStyle(40, 290, w - 80, 170);

  // Glowing arcane emblem in top panel
  drawArcaneSymbol(ctx, w / 2, 152, 52, variant, glowColor);

  // Delicate geometric chevron in lower panel
  ctx.save();
  ctx.strokeStyle = glowColor;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2, 316);
  ctx.lineTo(w - 64, 376);
  ctx.lineTo(w / 2, 434);
  ctx.lineTo(64, 376);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  if (dayLabel) {
    ctx.save();
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3cf';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;
    ctx.fillText(dayLabel, w / 2, 279);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an elaborate glowing rune texture for the Chosen Door leaves.
 */
export function createChosenDoorLeafTexture(side = 'left') {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep regal obsidian-bronze with rich golden sheen
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1a1126');
  bg.addColorStop(0.45, '#2b1b14');
  bg.addColorStop(1, '#120a18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine hammered gold filigree background rings
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 194, 88, 0.22)';
  ctx.lineWidth = 2;
  const cx = side === 'left' ? w : 0;
  for (let r = 80; r < 680; r += 48) {
    ctx.beginPath();
    ctx.arc(cx, h * 0.48, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Heavy gilded outer frame
  ctx.strokeStyle = '#e5b85c';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#fff0be';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Inner carved relief panels
  const drawRelief = (y, ph) => {
    ctx.fillStyle = 'rgba(8, 5, 16, 0.48)';
    ctx.fillRect(62, y, w - 124, ph);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.strokeRect(62, y, w - 124, ph);
  };
  drawRelief(76, 260);
  drawRelief(368, 300);
  drawRelief(700, 240);

  // Diagonal Art Deco sun-rays emerging from the meeting seam
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 214, 118, 0.42)';
  ctx.lineWidth = 2;
  const ox = side === 'left' ? w : 0;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(ox, h * 0.5);
    const angle = (side === 'left' ? Math.PI : 0) + i * 0.14;
    ctx.lineTo(ox + Math.cos(angle) * 580, h * 0.5 + Math.sin(angle) * 580);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates emissive ancient rune overlay for the Chosen Door.
 */
export function createChosenDoorRuneTexture(side = 'left') {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#ffdf85';
  ctx.fillStyle = '#fff3cf';
  ctx.shadowColor = '#ffb838';
  ctx.shadowBlur = 22;

  const seamX = side === 'left' ? w - 6 : 6;
  // Half of the giant central celestial seal
  ctx.save();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(seamX, h * 0.5, 195, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(seamX, h * 0.5, 152, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(seamX, h * 0.5, 88, 0, Math.PI * 2);
  ctx.stroke();

  // Radial rune rays
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(seamX + Math.cos(a) * 155, h * 0.5 + Math.sin(a) * 155);
    ctx.lineTo(seamX + Math.cos(a) * 192, h * 0.5 + Math.sin(a) * 192);
    ctx.stroke();
  }
  ctx.restore();

  // Upper & lower glowing sacred symbols
  drawArcaneSymbol(ctx, w * 0.5, 206, 78, side === 'left' ? 0 : 4, '#ffe191');
  drawArcaneSymbol(ctx, w * 0.5, 820, 74, side === 'left' ? 2 : 1, '#ffe191');

  // Vertical glowing border rune line near center seam
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(side === 'left' ? w - 28 : 28, 70);
  ctx.lineTo(side === 'left' ? w - 28 : 28, h - 70);
  ctx.stroke();

  // Decorative Roman / celestial dot glyphs
  for (let y = 110; y < h - 100; y += 52) {
    ctx.beginPath();
    ctx.arc(side === 'left' ? 88 : w - 88, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates reflective obsidian-marble floor texture with golden corridor compass lines.
 */
export function createCorridorFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep dark obsidian base
  ctx.fillStyle = '#090613';
  ctx.fillRect(0, 0, size, size);

  // Subtle marble veining
  for (let i = 0; i < 45; i++) {
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(130, 88, 220, 0.08)' : 'rgba(255, 228, 160, 0.05)';
    ctx.lineWidth = Math.random() * 2 + 0.5;
    ctx.beginPath();
    let x = Math.random() * size;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      x += (Math.random() - 0.5) * 42;
      y += Math.random() * 48 + 20;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Tile seams
  ctx.strokeStyle = 'rgba(229, 184, 92, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.strokeStyle = 'rgba(229, 184, 92, 0.12)';
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Golden center runner line inlays
  const drawGoldLine = (x, w, alpha) => {
    ctx.fillStyle = `rgba(245, 200, 102, ${alpha})`;
    ctx.fillRect(x, 0, w, size);
  };
  drawGoldLine(size * 0.5 - 12, 3, 0.55);
  drawGoldLine(size * 0.5 + 9, 3, 0.55);
  drawGoldLine(30, 2, 0.35);
  drawGoldLine(size - 32, 2, 0.35);

  // Subtle center diamond inlay
  ctx.strokeStyle = 'rgba(255, 224, 138, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size / 2, size / 2 - 46);
  ctx.lineTo(size / 2 + 46, size / 2);
  ctx.lineTo(size / 2, size / 2 + 46);
  ctx.lineTo(size / 2 - 46, size / 2);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 28);
  return tex;
}

/**
 * Generates soft volumetric cloud puff radial texture.
 */
export function createCloudTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const puffs = [
    [128, 128, 92, 0.65],
    [88, 136, 68, 0.45],
    [170, 134, 72, 0.45],
    [116, 100, 62, 0.42],
    [152, 106, 56, 0.38],
  ];
  puffs.forEach(([x, y, r, a]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 248, 232, ${a})`);
    g.addColorStop(0.55, `rgba(255, 220, 178, ${a * 0.45})`);
    g.addColorStop(1, 'rgba(255, 200, 150, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
