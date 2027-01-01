// ============================================================
// texture-utils.js
// Procedural texture helpers (canvas-based, no image files needed) plus
// a couple of small material/sprite factories that are reused by several
// scene modules (environment.js, house.js, cottage.js, trees.js, weather.js).
// ============================================================

import * as THREE from 'three';

export function makeCanvasTexture(draw, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function woodPlankTexture(base, dark) {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = dark;
      ctx.fillRect(0, i * (s / 8), s, 2);
    }
  });
}

export function roofTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#7a2e2e';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#5c2020';
    ctx.lineWidth = 2;
    for (let r = 0; r < 10; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * (s / 10));
      ctx.lineTo(s, r * (s / 10));
      ctx.stroke();
    }
  });
}

export function grassTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#4a6b3a';
    ctx.fillRect(0, 0, s, s);

    // Soft irregular patches (clumps of grass, slightly darker/lighter/yellowish)
    for (let i = 0; i < 60; i++) {
      const r = 12 + Math.random() * 26;
      const shade = ['#3f5c32', '#557a45', '#63855033'][Math.floor(Math.random() * 3)];
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine blade strokes on top for texture detail
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#42603355' : '#54754055';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 6);
    }
  }, 512);
}

export function pathTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#b3a892';
    ctx.fillRect(0, 0, s, s);

    // Paving slabs with grout lines, like a proper walkway
    const slabRows = 6, slabCols = 3;
    for (let r = 0; r < slabRows; r++) {
      for (let c = 0; c < slabCols; c++) {
        const shade = 6 + Math.floor(Math.random() * 14) - 7;
        ctx.fillStyle = `rgb(${168 + shade},${158 + shade},${140 + shade})`;
        ctx.fillRect(
          c * (s / slabCols) + 3, r * (s / slabRows) + 3,
          s / slabCols - 6, s / slabRows - 6
        );
      }
    }
    ctx.strokeStyle = 'rgba(90,82,68,0.6)';
    ctx.lineWidth = 3;
    for (let r = 0; r <= slabRows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * (s / slabRows));
      ctx.lineTo(s, r * (s / slabRows));
      ctx.stroke();
    }
    for (let c = 0; c <= slabCols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * (s / slabCols), 0);
      ctx.lineTo(c * (s / slabCols), s);
      ctx.stroke();
    }

    // Light wear/weathering speckle on top
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(120,110,95,${0.15 + Math.random() * 0.2})`;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 3 + Math.random() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function pondBankTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#6b5636';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i++) {
      const g = 60 + Math.random() * 40;
      ctx.fillStyle = `rgba(${g + 40},${g + 20},${g},0.5)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 6 + Math.random() * 10, 3 + Math.random() * 6);
    }
    // a few tufts of grass creeping onto the bank from the lawn side
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(74,107,58,0.45)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 5);
    }
  }, 256);
}

export function roadTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#3a3a3d';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 200; i++) {
      const g = 50 + Math.random() * 20;
      ctx.fillStyle = `rgba(${g},${g},${g},0.25)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
    }
    // dashed centre line running along the road's length (v axis)
    ctx.fillStyle = '#e8d86a';
    const dashLen = s / 10;
    for (let i = 0; i < 10; i += 2) {
      ctx.fillRect(s / 2 - 4, i * dashLen, 8, dashLen * 0.6);
    }
    // white edge lines
    ctx.fillStyle = 'rgba(230,230,230,0.8)';
    ctx.fillRect(10, 0, 5, s);
    ctx.fillRect(s - 15, 0, 5, s);
  });
}

// Sky gradient generator (top -> mid -> bottom colors)
export function skyGradientTexture(top, mid, bottom) {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 256);
  return new THREE.CanvasTexture(canvas);
}

// Thin vertical streak used for raindrop point-sprites.
// IMPORTANT: a THREE.Points sprite is always rendered as a SQUARE quad, and
// whatever texture is mapped onto it gets stretched to fill that whole
// square - so a non-square canvas (e.g. the old 4x64 one) doesn't stay thin,
// it just stretches sideways into a fat blob. To get an actual slender
// streak we draw on a SQUARE canvas but only paint a narrow vertical sliver
// in the middle of it, leaving the rest fully transparent; that sliver is
// what keeps its thin proportions once mapped onto the square sprite.
export function rainStreakTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    const stripeW = s * 0.14; // slender sliver, not the full sprite width
    const x0 = (s - stripeW) / 2;
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, 'rgba(190,215,255,0)');
    grad.addColorStop(0.18, 'rgba(190,215,255,0.9)');
    grad.addColorStop(0.82, 'rgba(190,215,255,0.9)');
    grad.addColorStop(1, 'rgba(190,215,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, stripeW, s);
  }, 64);
}

// Dark, faintly glossy wet-asphalt/wet-ground overlay with soft puddle
// sheens, used to make the road and lawn look rain-soaked while it's Rain
// (see weather.js's wetGroundOverlay).
export function wetGroundTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = 'rgba(25,32,40,0.4)';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) {
      const r = 10 + Math.random() * 32;
      const x = Math.random() * s;
      const y = Math.random() * s;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(215,228,238,0.55)');
      g.addColorStop(0.5, 'rgba(150,168,182,0.22)');
      g.addColorStop(1, 'rgba(60,70,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 512);
}

// Tileable canvas texture of several thin vertical rain streaks, used on the
// cottage window overlay panes so the "rain on glass" look actually animates
// (scrolled via offset.y in updateWeather) instead of being a flat static tint.
export function rainWindowStreakTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * s;
      const w = 1 + Math.random() * 2;
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, 'rgba(180,205,235,0)');
      grad.addColorStop(0.45, 'rgba(180,205,235,0.55)');
      grad.addColorStop(1, 'rgba(180,205,235,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, w, s);
    }
  }, 128);
}

// Soft round sprite used for snowflake point-sprites
export function snowflakeTexture() {
  const canvas = document.createElement('canvas');
  const res = 32;
  canvas.width = canvas.height = res;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(res / 2, res / 2, 0, res / 2, res / 2, res / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(res / 2, res / 2, res / 2, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

// Pale bluish-white dusting texture for the ground snow overlay
export function snowGroundTexture() {
  return makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#f4f8ff';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const g = 220 + Math.random() * 30;
      ctx.fillStyle = `rgba(${g},${g},255,0.35)`;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 512);
}

// Plain white transparent material used for every "snow accumulation" mesh
// (pond ice, roof caps, tree caps) - kept as a factory so each mesh gets its
// own material instance (each fades in/out independently).
export function makeSnowCapMaterial(extra = {}) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    ...extra
  });
}

// Soft glow / starburst sprite used behind the sun and moon (and, reused
// smaller/plain, for the sun/moon glint on the water)
export function makeGlowSprite(colorHex, size, starburst) {
  const canvas = document.createElement('canvas');
  const res = 256;
  canvas.width = canvas.height = res;
  const ctx = canvas.getContext('2d');
  const cx = res / 2, cy = res / 2;

  if (starburst) {
    ctx.save();
    ctx.translate(cx, cy);
    // Convert the hex color to an "r,g,b" string so rays match the glow's own color
    const rC = parseInt(colorHex.slice(1, 3), 16);
    const gC = parseInt(colorHex.slice(3, 5), 16);
    const bC = parseInt(colorHex.slice(5, 7), 16);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      const grad = ctx.createLinearGradient(0, 0, res * 0.5, 0);
      grad.addColorStop(0, `rgba(${rC},${gC},${bC},0.55)`);
      grad.addColorStop(1, `rgba(${rC},${gC},${bC},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, -3, res * 0.5, 6);
    }
    ctx.restore();
  }

  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, res / 2);
  glow.addColorStop(0, colorHex + 'ff');
  glow.addColorStop(0.12, colorHex + 'cc');
  glow.addColorStop(0.32, colorHex + '55');
  glow.addColorStop(0.6, colorHex + '18');
  glow.addColorStop(1, colorHex + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, res / 2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  return sprite;
}