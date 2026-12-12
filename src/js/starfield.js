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
    this.lift = 0; // 0 = curtain down, 1 = fully raised
    this.cords = []; // lift-cord x positions in viewport px, shared by both drapes
    this.isRight = canvas.parentElement.classList.contains('drape--right');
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
    this.makeGatherBands();
    this.renderStatic();
  }

  /** Random spacing, depth and strength for each gather crease. */
  makeGatherBands() {
    this.bands = Array.from({ length: 8 }, (_, k) => ({
      gap: (9 + k * 3) * rand(0.6, 1.5),
      scale: (1 - (k + 1) / 10) * rand(0.75, 1.1),
      strength: rand(0.5, 1),
      width: rand(5, 12),
    }));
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
      mirror: this.isRight,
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

  /**
   * Hem height (canvas px) at canvas x. Between lift cords the cloth hangs
   * lower, forming swags that deepen as the curtain rises.
   */
  hemAt(x, base, depth) {
    const gx = x + this.offsetX;
    const cords = this.cords;
    let i = 1;
    while (i < cords.length - 1 && cords[i] < gx) i++;
    const a = cords[i - 1];
    const b = cords[i];
    const f = Math.min(1, Math.max(0, (gx - a) / (b - a)));
    return base + depth * Math.pow(Math.sin(f * Math.PI), 0.85);
  }

  hemPath(ctx, base, depth, offsetY = 0, depthScale = 1) {
    const step = 6;
    ctx.moveTo(-step, this.hemAt(-step, base, depth * depthScale) - offsetY);
    for (let x = 0; x <= this.width + step; x += step) {
      ctx.lineTo(x, this.hemAt(x, base, depth * depthScale) - offsetY);
    }
  }

  draw(now) {
    const { ctx, width: W, height: H } = this;
    const lift = this.lift;

    // The hem travels from just below the bottom edge to above the top.
    const smooth = (e0, e1, v) => {
      const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const maxDepth = Math.min(Math.max(H * 0.07, 28), 70);
    const depth = maxDepth * smooth(0, 0.25, lift);
    const base = H + 4 - lift * (H + 40 + maxDepth);
    const gather = smooth(0, 0.3, lift);

    ctx.clearRect(0, 0, W, H);

    // Soft shadow the hem casts on the page below.
    if (lift > 0) {
      ctx.save();
      ctx.lineJoin = 'round';
      for (const [width, alpha, dy] of [[34, 0.12, 12], [18, 0.16, 6]]) {
        ctx.beginPath();
        this.hemPath(ctx, base, depth, -dy);
        ctx.lineWidth = width;
        ctx.strokeStyle = `rgba(2, 5, 16, ${alpha * gather})`;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Everything above the hem is cloth.
    ctx.save();
    ctx.beginPath();
    this.hemPath(ctx, base, depth);
    ctx.lineTo(W + 10, -10);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.clip();

    // The cloth itself rises a little as it gathers up.
    ctx.save();
    ctx.translate(0, -lift * H * 0.25);
    this.drawCloth(now);
    ctx.restore();

    this.drawSeamTrim();
    if (lift > 0) this.drawGathers(base, depth, gather);
    ctx.restore();

    if (lift > 0) this.drawHem(base, depth, gather);
  }

  /** Horizontal creases bunching up just above the rising hem. */
  drawGathers(base, depth, gather) {
    const { ctx } = this;
    const bands = this.bands;
    ctx.save();
    ctx.lineJoin = 'round';
    let offset = 0;
    bands.forEach((band, k) => {
      offset += band.gap * gather;
      const fade = gather * band.strength * (1 - k / (bands.length + 1));

      // Soft shadow under the crease, a darker core, then a thin highlight on its crest.
      ctx.beginPath();
      this.hemPath(ctx, base, depth, offset, band.scale);
      ctx.lineWidth = band.width;
      ctx.strokeStyle = `rgba(3, 7, 22, ${0.32 * fade})`;
      ctx.stroke();
      ctx.lineWidth = band.width * 0.3;
      ctx.strokeStyle = `rgba(3, 7, 22, ${0.35 * fade})`;
      ctx.stroke();

      ctx.beginPath();
      this.hemPath(ctx, base, depth, offset + band.width * 0.6, band.scale);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(150, 172, 235, ${0.16 * fade})`;
      ctx.stroke();
    });
    ctx.restore();
  }

  /** Gold fringe along the hem with small tassels at the lift cords. */
  drawHem(base, depth, gather) {
    const { ctx } = this;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(212, 175, 55, 0.6)';
    ctx.shadowBlur = 8;

    ctx.beginPath();
    this.hemPath(ctx, base, depth);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4af37';
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    this.hemPath(ctx, base, depth, -2.5);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(243, 220, 155, 0.8)';
    ctx.stroke();

    // Tassels hang where the cords lift the cloth.
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#d4af37';
    ctx.strokeStyle = '#e6c46a';
    ctx.lineWidth = 1.2;
    const len = 14 * gather;
    for (const gx of this.cords) {
      const x = gx - this.offsetX;
      if (x < -10 || x > this.width + 10) continue;
      const y = this.hemAt(x, base, depth);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + len);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y + len + 3, 2.6, 4.2 * gather + 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Gold trim along the inner edge where the two drapes meet. */
  drawSeamTrim() {
    const { ctx } = this;
    const inset = this.vw * 0.01;
    const x = this.isRight ? inset : this.width - inset - 4;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#f3dc9b');
    grad.addColorStop(0.25, '#d4af37');
    grad.addColorStop(0.5, '#a8862a');
    grad.addColorStop(0.75, '#d4af37');
    grad.addColorStop(1, '#f3dc9b');
    ctx.save();
    ctx.shadowColor = 'rgba(212, 175, 55, 0.65)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 4, this.height);
    ctx.restore();
  }

  drawCloth(now) {
    const { ctx, sprites } = this;
    const t = now / 1000;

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
 * @returns {{ setProgress(progress: number): void }}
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
  let progress = 0;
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

  /** Irregularly spaced lift cords, with one at each edge and one at the centre seam. */
  function makeCords(vw) {
    const cords = [0];
    const half = vw / 2;
    const minGap = Math.max(80, vw * 0.11);
    const maxGap = Math.max(140, vw * 0.2);
    for (const [start, end] of [[0, half], [half, vw]]) {
      let x = start + rand(minGap, maxGap);
      while (end - x > minGap * 0.8) {
        cords.push(x);
        x += rand(minGap, maxGap);
      }
      cords.push(end);
    }
    return cords;
  }

  function resizeAll() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const cords = makeCords(vw);
    for (const sky of skies) {
      sky.cords = cords;
      sky.resize(vw, vh);
    }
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
    setProgress(value) {
      progress = value;
      for (const sky of skies) sky.lift = progress;
      const nowActive = progress < 1;
      if (nowActive !== active) {
        active = nowActive;
        sync();
      } else if (active && !rafId) {
        // Not animating (reduced motion / hidden tab): redraw the new position.
        for (const sky of skies) sky.draw(performance.now());
      }
    },
  };
}
