/**
 * Glittering night-sky starfield painted on the drape canvases.
 *
 * Each canvas gets:
 *  - a static layer (Milky Way band, nebula haze, fine star dust) rendered once;
 *  - twinkling stars, white and gold, with soft glow;
 *  - glitter specks that flash briefly with a four-point flare;
 *  - an occasional shooting star.
 *
 * The sky is generated in viewport coordinates so it lines up across
 * both drapes when they are closed.
 */

import { renderFabric } from './fabric.js';

const COLORS = {
  white: [255, 255, 255],
  ice: [214, 226, 255],
  gold: [243, 214, 130],
  deepGold: [212, 175, 55],
};

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (weighted) => {
  let r = Math.random();
  for (const [value, weight] of weighted) {
    if ((r -= weight) <= 0) return value;
  }
  return weighted[weighted.length - 1][0];
};
const rgba = ([r, g, b], a) => `rgba(${r}, ${g}, ${b}, ${a})`;

/** Pre-rendered glow sprite for a given colour (cheaper than per-frame gradients). */
function makeGlowSprite(color, size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, rgba(color, 1));
  grad.addColorStop(0.15, rgba(color, 0.8));
  grad.addColorStop(0.4, rgba(color, 0.18));
  grad.addColorStop(1, rgba(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Pre-rendered four-point flare used for glitter flashes. */
function makeFlareSprite(color, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const mid = size / 2;

  const ray = (horizontal) => {
    const grad = horizontal
      ? g.createLinearGradient(0, mid, size, mid)
      : g.createLinearGradient(mid, 0, mid, size);
    grad.addColorStop(0, rgba(color, 0));
    grad.addColorStop(0.5, rgba(color, 1));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    if (horizontal) g.fillRect(0, mid - 1, size, 2);
    else g.fillRect(mid - 1, 0, 2, size);
  };
  ray(true);
  ray(false);

  // Shorter diagonal rays for a jewel-like sparkle.
  g.save();
  g.translate(mid, mid);
  g.rotate(Math.PI / 4);
  g.scale(0.45, 0.45);
  g.translate(-mid, -mid);
  ray(true);
  ray(false);
  g.restore();

  g.drawImage(makeGlowSprite(color, size / 2), size / 4, size / 4);
  return c;
}

class SkyCanvas {
  constructor(canvas, sprites) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = sprites;
    this.stars = [];
    this.glitter = [];
    this.meteor = null;
    this.nextMeteorAt = performance.now() + rand(2500, 7000);
  }

  resize(viewportWidth, viewportHeight) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // offsetLeft/offsetWidth ignore CSS transforms, so this works mid-animation.
    const host = this.canvas.parentElement;
    this.offsetX = host.offsetLeft;
    this.width = host.offsetWidth;
    this.height = host.offsetHeight;
    this.vw = viewportWidth;
    this.vh = viewportHeight;

    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dpr = dpr;

    this.generate();
    this.renderStatic();
  }

  /** Milky Way band: a diagonal line across the viewport. Returns 0..1 closeness. */
  bandWeight(gx, gy) {
    // Line from bottom-left to top-right of the viewport.
    const x1 = 0, y1 = this.vh * 0.95;
    const x2 = this.vw, y2 = this.vh * 0.05;
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.abs(dy * gx - dx * gy + x2 * y1 - y2 * x1) / Math.hypot(dx, dy);
    const spread = Math.max(this.vw, this.vh) * 0.16;
    return Math.exp(-(dist * dist) / (2 * spread * spread));
  }

  generate() {
    const area = this.width * this.height;
    const starCount = Math.round(area / 1500);
    const glitterCount = Math.round(area / 14000);

    const starColor = () =>
      pick([
        [COLORS.white, 0.5],
        [COLORS.ice, 0.25],
        [COLORS.gold, 0.2],
        [COLORS.deepGold, 0.05],
      ]);

    this.stars = [];
    for (let i = 0; i < starCount; i++) {
      // Bias some stars toward the Milky Way band.
      let x, y;
      let tries = 0;
      do {
        x = Math.random() * this.width;
        y = Math.random() * this.height;
        tries++;
      } while (tries < 3 && Math.random() > 0.35 + this.bandWeight(x + this.offsetX, y) * 0.65);

      const size = Math.pow(Math.random(), 3); // mostly small, a few big
      this.stars.push({
        x,
        y,
        r: 0.4 + size * 1.8,
        base: rand(0.35, 0.85),
        amp: rand(0.15, 0.5),
        speed: rand(0.6, 2.4),
        phase: rand(0, Math.PI * 2),
        color: starColor(),
        glow: size > 0.35,
      });
    }

    this.glitter = [];
    for (let i = 0; i < glitterCount; i++) {
      this.glitter.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: rand(10, 26),
        speed: rand(0.5, 1.4),
        phase: rand(0, Math.PI * 2),
        // Sharpness of the flash: higher = shorter, crisper sparkle.
        sharp: Math.round(rand(14, 40)),
        gold: Math.random() < 0.55,
      });
    }
  }

  /** Static layer: fabric, nebula haze, Milky Way glow and fine dust, rendered once. */
  renderStatic() {
    const fabric = renderFabric({
      width: this.width,
      height: this.height,
      offsetX: this.offsetX,
      vw: this.vw,
      mirror: this.canvas.parentElement.classList.contains('drape--right'),
    });
    this.shadowLayer = fabric.shadow;

    const layer = document.createElement('canvas');
    layer.width = this.canvas.width;
    layer.height = this.canvas.height;
    const g = layer.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.drawImage(fabric.base, 0, 0, this.width, this.height);
    g.globalCompositeOperation = 'lighter';

    // Milky Way glow: soft blobs along the band.
    const blobs = 26;
    for (let i = 0; i < blobs; i++) {
      const t = i / (blobs - 1);
      const gx = t * this.vw + rand(-40, 40);
      const gy = this.vh * (0.95 - 0.9 * t) + rand(-60, 60);
      const x = gx - this.offsetX;
      if (x < -300 || x > this.width + 300) continue;
      const r = rand(90, 200);
      const grad = g.createRadialGradient(x, gy, 0, x, gy, r);
      const tint = Math.random() < 0.3 ? COLORS.gold : COLORS.ice;
      grad.addColorStop(0, rgba(tint, 0.05));
      grad.addColorStop(1, rgba(tint, 0));
      g.fillStyle = grad;
      g.fillRect(x - r, gy - r, r * 2, r * 2);
    }

    // A couple of faint nebula clouds per panel.
    for (let i = 0; i < 2; i++) {
      const x = rand(0, this.width);
      const y = rand(0, this.height);
      const r = rand(160, 320);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const tint = i === 0 ? [90, 110, 200] : COLORS.deepGold;
      grad.addColorStop(0, rgba(tint, 0.05));
      grad.addColorStop(1, rgba(tint, 0));
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Fine dust, denser along the band.
    const dust = Math.round((this.width * this.height) / 450);
    for (let i = 0; i < dust; i++) {
      const x = Math.random() * this.width;
      const y = Math.random() * this.height;
      const w = this.bandWeight(x + this.offsetX, y);
      if (Math.random() > 0.25 + w * 0.75) continue;
      g.fillStyle = rgba(Math.random() < 0.2 ? COLORS.gold : COLORS.white, rand(0.08, 0.35) * (0.5 + w));
      const s = rand(0.3, 0.8);
      g.fillRect(x, y, s, s);
    }

    this.staticLayer = layer;
  }

  draw(now) {
    const { ctx, sprites } = this;
    const t = now / 1000;

    ctx.clearRect(0, 0, this.width, this.height);
    ctx.drawImage(this.staticLayer, 0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'lighter';

    // Twinkling stars.
    for (const s of this.stars) {
      const a = Math.max(0, Math.min(1, s.base + Math.sin(t * s.speed + s.phase) * s.amp));
      if (s.glow) {
        const sprite = s.color === COLORS.gold || s.color === COLORS.deepGold ? sprites.glowGold : sprites.glowWhite;
        const d = s.r * 7;
        ctx.globalAlpha = a * 0.9;
        ctx.drawImage(sprite, s.x - d / 2, s.y - d / 2, d, d);
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = rgba(s.color, 1);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crease shadows over the stars, so they read as part of the cloth.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.shadowLayer, 0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'lighter';

    // Glitter flashes: a sharp peak of a slow sine gives brief sparkles.
    for (const g of this.glitter) {
      const wave = Math.sin(t * g.speed + g.phase);
      if (wave <= 0.7) continue;
      const flash = Math.pow(wave, g.sharp);
      if (flash < 0.02) continue;
      const size = g.size * (0.5 + flash * 0.8);
      ctx.globalAlpha = flash;
      ctx.drawImage(g.gold ? sprites.flareGold : sprites.flareWhite, g.x - size / 2, g.y - size / 2, size, size);
    }

    this.drawMeteor(now);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawMeteor(now) {
    if (!this.meteor && now >= this.nextMeteorAt) {
      const angle = rand(Math.PI * 0.15, Math.PI * 0.3) * (Math.random() < 0.5 ? 1 : -1);
      const dir = Math.sign(angle) || 1;
      this.meteor = {
        x: dir > 0 ? rand(-50, this.width * 0.5) : rand(this.width * 0.5, this.width + 50),
        y: rand(-20, this.height * 0.4),
        vx: Math.cos(Math.abs(angle)) * 900 * dir,
        vy: Math.sin(Math.abs(angle)) * 900,
        start: now,
        life: rand(700, 1100),
        gold: Math.random() < 0.5,
      };
    }

    const m = this.meteor;
    if (!m) return;

    const age = now - m.start;
    if (age > m.life) {
      this.meteor = null;
      this.nextMeteorAt = now + rand(4000, 11000);
      return;
    }

    const k = age / 1000;
    const x = m.x + m.vx * k;
    const y = m.y + m.vy * k;
    const tail = 0.12;
    const tx = x - m.vx * tail;
    const ty = y - m.vy * tail;
    const fade = Math.sin((age / m.life) * Math.PI);
    const color = m.gold ? COLORS.gold : COLORS.white;

    const grad = this.ctx.createLinearGradient(tx, ty, x, y);
    grad.addColorStop(0, rgba(color, 0));
    grad.addColorStop(1, rgba(color, 0.9 * fade));
    this.ctx.globalAlpha = 1;
    this.ctx.strokeStyle = grad;
    this.ctx.lineWidth = 1.6;
    this.ctx.lineCap = 'round';
    this.ctx.beginPath();
    this.ctx.moveTo(tx, ty);
    this.ctx.lineTo(x, y);
    this.ctx.stroke();

    this.ctx.globalAlpha = fade;
    const d = 14;
    this.ctx.drawImage(m.gold ? this.sprites.glowGold : this.sprites.glowWhite, x - d / 2, y - d / 2, d, d);
  }
}

/**
 * @param {HTMLCanvasElement[]} canvases
 * @returns {{ setActive(active: boolean): void }}
 */
export function initStarfield(canvases) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const sprites = {
    glowWhite: makeGlowSprite(COLORS.white),
    glowGold: makeGlowSprite(COLORS.gold),
    flareWhite: makeFlareSprite(COLORS.white),
    flareGold: makeFlareSprite(COLORS.gold),
  };

  const skies = canvases.map((c) => new SkyCanvas(c, sprites));
  let active = true;
  let rafId = 0;

  const frame = (now) => {
    for (const sky of skies) sky.draw(now);
    rafId = requestAnimationFrame(frame);
  };

  const shouldRun = () => active && !document.hidden && !reduceMotion.matches;

  function sync() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (shouldRun()) {
      rafId = requestAnimationFrame(frame);
    } else if (active) {
      // Reduced motion: one still frame of the sky, no twinkling.
      for (const sky of skies) sky.draw(performance.now());
    }
  }

  function resizeAll() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    for (const sky of skies) sky.resize(vw, vh);
    sync();
  }

  let resizeTimer = 0;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    // Mobile browsers fire resize when the URL bar hides; only rebuild on width changes
    // or large height changes to avoid the sky reshuffling while scrolling.
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const widthChanged = window.innerWidth !== lastWidth;
      const tallerThanCanvas = skies.some((s) => s.canvas.parentElement.offsetHeight > s.height + 120);
      if (widthChanged || tallerThanCanvas) {
        lastWidth = window.innerWidth;
        resizeAll();
      }
    }, 150);
  });
  document.addEventListener('visibilitychange', sync);
  reduceMotion.addEventListener?.('change', sync);

  resizeAll();

  return {
    setActive(value) {
      if (value === active) return;
      active = value;
      sync();
    },
  };
}
