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
    this.nextMeteorAt = performance.now() + rand(1500, 4000);
    // Opening progress at the top (rod) and bottom (hem) of the cloth.
    // The hem trails the rod, so the leading edge curves while moving.
    this.qTop = 0;
    this.qBot = 0;
    this.host = canvas.parentElement;
    this.isRight = this.host.classList.contains('drape--right');
    this.slices = [];
    this.gathering = false;
  }

  resize(viewportWidth, viewportHeight) {
    // Phones get 1.5x: the cloth is soft, and it cuts the pixels to fill by ~45%.
    const maxDpr = viewportWidth < 700 ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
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
    const starCount = Math.round(area / 700);
    const glitterCount = Math.round(area / 6000);

    const starColor = () =>
      pick([
        [COLORS.white, 0.5],
        [COLORS.ice, 0.25],
        [COLORS.gold, 0.2],
        [COLORS.deepGold, 0.05],
      ]);

    const makeStar = (x, y, size) => ({
      x,
      y,
      r: 0.4 + size * 1.9,
      base: rand(0.4, 0.9),
      amp: rand(0.15, 0.5),
      speed: rand(0.6, 2.4),
      phase: rand(0, Math.PI * 2),
      color: starColor(),
      glow: size > 0.3,
      // The brightest stars carry a small permanent four-point sparkle.
      flare: size > 0.75,
    });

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

      this.stars.push(makeStar(x, y, Math.pow(Math.random(), 3))); // mostly small, a few big
    }

    // A few tight clusters, like the Pleiades scattered across the cloth.
    const clusters = Math.max(1, Math.round(area / 120000));
    for (let c = 0; c < clusters; c++) {
      const cx = Math.random() * this.width;
      const cy = Math.random() * this.height;
      const spread = rand(18, 40);
      const n = Math.round(rand(7, 14));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = spread * Math.sqrt(Math.random());
        this.stars.push(makeStar(cx + Math.cos(a) * d, cy + Math.sin(a) * d, Math.pow(Math.random(), 2) * 0.7));
      }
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
    const creaseAt = (x, y) => {
      const cx = Math.min(fabric.width - 1, Math.max(0, Math.round(x)));
      const cy = Math.min(fabric.height - 1, Math.max(0, Math.round(y)));
      return fabric.crease[cy * fabric.width + cx];
    };
    for (const s of this.stars) s.crease = creaseAt(s.x, s.y);
    this.foldCuts = fabric.cuts;

    const layer = document.createElement('canvas');
    layer.width = this.canvas.width;
    layer.height = this.canvas.height;
    const g = layer.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.drawImage(fabric.base, 0, 0, this.width, this.height);
    g.globalCompositeOperation = 'lighter';

    // Milky Way glow: soft blobs along the band, shared by both drapes
    // (viewport coordinates) so the glow continues across the centre seam.
    const glowAlpha = 0.08 * Math.min(1, Math.max(0.5, this.vw / 1000));
    for (const { gx, gy, r, tint } of this.milkyWay) {
      const x = gx - this.offsetX;
      if (x + r < 0 || x - r > this.width) continue;
      const grad = g.createRadialGradient(x, gy, 0, x, gy, r);
      grad.addColorStop(0, rgba(tint, glowAlpha));
      grad.addColorStop(1, rgba(tint, 0));
      g.fillStyle = grad;
      g.fillRect(x - r, gy - r, r * 2, r * 2);
    }

    // A couple of faint nebula clouds per panel.
    for (let i = 0; i < 2; i++) {
      const r = rand(0.35, 0.6) * this.width;
      // Keep each cloud clear of the inner edge so it isn't cut off at the centre seam.
      const edge = this.isRight ? this.vw * 0.01 : this.width - this.vw * 0.01;
      const x = this.isRight ? rand(edge + r, this.width) : rand(0, edge - r);
      const y = rand(0, this.height);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const tint = i === 0 ? [90, 110, 200] : COLORS.deepGold;
      grad.addColorStop(0, rgba(tint, 0.05));
      grad.addColorStop(1, rgba(tint, 0));
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Fine dust, denser along the band.
    const dust = Math.round((this.width * this.height) / 150);
    for (let i = 0; i < dust; i++) {
      const x = Math.random() * this.width;
      const y = Math.random() * this.height;
      const w = this.bandWeight(x + this.offsetX, y);
      if (Math.random() > 0.25 + w * 0.75) continue;
      g.fillStyle = rgba(Math.random() < 0.2 ? COLORS.gold : COLORS.white, rand(0.1, 0.45) * (0.5 + w));
      const s = rand(0.3, 0.8);
      g.fillRect(x, y, s, s);
    }

    this.staticLayer = layer;
    this.renderDistantStars();

    this.buildSlices();
  }

  /**
   * Far-away stars: thousands of faint pinpoints, denser along the Milky Way,
   * split over three pre-rendered layers. Cross-fading the layers at different
   * rates makes the background shimmer without per-star work each frame.
   */
  renderDistantStars() {
    const LAYERS = 3;
    const count = Math.round((this.width * this.height) / 80);
    this.distantLayers = [];
    for (let l = 0; l < LAYERS; l++) {
      const c = document.createElement('canvas');
      c.width = this.canvas.width;
      c.height = this.canvas.height;
      const g = c.getContext('2d');
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      for (let i = 0; i < count / LAYERS; i++) {
        const x = Math.random() * this.width;
        const y = Math.random() * this.height;
        const w = this.bandWeight(x + this.offsetX, y);
        if (Math.random() > 0.35 + w * 0.65) continue;
        const color = pick([
          [COLORS.white, 0.55],
          [COLORS.ice, 0.3],
          [COLORS.gold, 0.15],
        ]);
        g.fillStyle = rgba(color, rand(0.25, 0.7) * (0.75 + w * 0.5));
        g.beginPath();
        g.arc(x, y, rand(0.3, 0.75), 0, Math.PI * 2);
        g.fill();
      }
      this.distantLayers.push({
        canvas: c,
        speed: rand(0.25, 0.6),
        phase: (l / LAYERS) * Math.PI * 2,
      });
    }
  }

  /**
   * Cut the drape into vertical slices along its fold creases. While the
   * drape opens, the slices are only moved with CSS transforms (slide,
   * skew, overlap), which the browser composites on the GPU: nothing is
   * redrawn during the scroll.
   */
  buildSlices() {
    this.host.querySelector('.drape__slices')?.remove();
    const W = this.width;
    this.edgeSrc = this.isRight ? this.vw * 0.01 : W - this.vw * 0.01;
    const start = this.isRight ? this.edgeSrc : 0;
    const end = this.isRight ? W : this.edgeSrc;
    this.clothWidth = end - start;

    // Boundaries at creases, keeping slices between MIN and MAX wide.
    const MIN = Math.max(24, this.clothWidth * 0.05);
    const MAX = Math.max(70, this.clothWidth * 0.14);
    const bounds = [start];
    for (const c of this.foldCuts) {
      if (c - bounds[bounds.length - 1] >= MIN && end - c >= MIN) bounds.push(c);
    }
    bounds.push(end);
    const split = [bounds[0]];
    for (let i = 1; i < bounds.length; i++) {
      const a = split[split.length - 1];
      const n = Math.ceil((bounds[i] - a) / MAX);
      for (let k = 1; k <= n; k++) split.push(a + ((bounds[i] - a) * k) / n);
    }

    const wrap = document.createElement('div');
    wrap.className = 'drape__slices';
    this.slices = [];
    this.maxSliceWidth = 0;
    // Inner slices stack on top of outer ones, so they go later in the DOM.
    const order = [...Array(split.length - 1).keys()];
    if (this.isRight) order.reverse();
    for (const i of order) {
      const a = split[i];
      const b = split[i + 1];
      const el = document.createElement('div');
      el.className = 'drape__slice';
      el.style.left = `${a - 1}px`;
      el.style.width = `${b - a + 2}px`; // 1px overlap each side hides seams
      el.style.transformOrigin = this.isRight ? '100% 0' : '0 0';
      const canvas = document.createElement('canvas');
      canvas.width = Math.round((b - a + 2) * this.dpr);
      canvas.height = this.canvas.height;
      const fold = document.createElement('div');
      fold.className = 'drape__fold';
      el.append(canvas, fold);
      wrap.append(el);
      this.slices.push({ el, canvas, ctx: canvas.getContext('2d'), fold, a, b, last: '' });
      this.maxSliceWidth = Math.max(this.maxSliceWidth, b - a);
    }

    // Gold trim and its cast shadow ride on the innermost slice.
    const inner = this.slices[this.slices.length - 1];
    this.trim = document.createElement('div');
    this.trim.className = 'drape__trim';
    this.edgeShadow = document.createElement('div');
    this.edgeShadow.className = 'drape__edge-shadow';
    inner.el.append(this.edgeShadow, this.trim);

    this.host.append(wrap);
    this.gathering = false;
    this.host.classList.remove('is-gathering');
  }

  /** Copy the current flat frame into the slice canvases. */
  copyToSlices() {
    const dpr = this.dpr;
    for (const s of this.slices) {
      s.ctx.clearRect(0, 0, s.canvas.width, s.canvas.height);
      s.ctx.drawImage(this.canvas, Math.round((s.a - 1) * dpr), 0, s.canvas.width, s.canvas.height, 0, 0, s.canvas.width, s.canvas.height);
    }
  }

  /** Switch between the single flat canvas (closed) and the slices (opening). */
  setGathering(on) {
    if (on === this.gathering) return;
    this.gathering = on;
    if (on) this.copyToSlices();
    this.host.classList.toggle('is-gathering', on);
  }

  /**
   * Position the slices for the current opening progress. The rod (top)
   * follows qTop and the hem (bottom) qBot, so each slice is skewed and the
   * leading edge trails while moving. Folds keep a minimum width and overlap
   * as they bunch toward the outer edge, then the stack slides off-screen.
   */
  layout() {
    const GATHER_END = 0.8;
    const STACK = 0.17;
    const MIN_SX = 0.45;
    const { width: W, height: H } = this;

    const at = (q) => {
      const g = Math.min(1, Math.max(0, q / GATHER_END));
      const gathered = g * g * (3 - 2 * g);
      const scale = 1 - (1 - STACK) * gathered + Math.min(0, q) * 0.5;
      const slideT = Math.min(1, Math.max(0, (q - GATHER_END) / (1 - GATHER_END)));
      const shift = slideT * slideT * (this.clothWidth * scale + this.maxSliceWidth * MIN_SX + 40);
      return { scale, shift, gathered };
    };
    const top = at(this.qTop);
    const bot = at(this.qBot);
    const X = (x, m) => (this.isRight ? W - (W - x) * m.scale + m.shift : x * m.scale - m.shift);
    const sx = Math.max(MIN_SX, top.scale);
    const foldOpacity = (top.gathered * 0.85).toFixed(3);

    for (const s of this.slices) {
      const anchor = this.isRight ? s.b + 1 : s.a - 1;
      const xt = X(anchor, top);
      const xb = X(anchor, bot);
      const skew = Math.atan2(xb - xt, H);
      const t = `translate3d(${(xt - anchor).toFixed(2)}px,0,0) skewX(${skew.toFixed(4)}rad) scaleX(${sx.toFixed(4)})`;
      if (t !== s.last) {
        s.el.style.transform = t;
        s.last = t;
      }
      s.fold.style.opacity = foldOpacity;
    }

    const lead = Math.max(this.qTop, this.qBot);
    this.trim.style.opacity = Math.min(1, Math.max(0, lead * 12)).toFixed(3);
    this.edgeShadow.style.opacity = Math.min(1, Math.max(0, lead * 4)).toFixed(3);
  }

  /** Render one flat (un-gathered) frame of the cloth and sky. */
  draw(now) {
    const { ctx, sprites } = this;
    const t = now / 1000;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawClothLayers(ctx, t);
    ctx.globalCompositeOperation = 'lighter';

    // Twinkling stars, dimmed inside the folds as if the crease shadow lay over them.
    for (const s of this.stars) {
      const twinkle = Math.max(0, Math.min(1, s.base + Math.sin(t * s.speed + s.phase) * s.amp));
      const a = twinkle * (1 - s.crease);
      if (a < 0.02) continue;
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
      if (s.flare) {
        const f = s.r * 9;
        ctx.globalAlpha = a * 0.55;
        const flare = s.color === COLORS.gold || s.color === COLORS.deepGold ? sprites.flareGold : sprites.flareWhite;
        ctx.drawImage(flare, s.x - f / 2, s.y - f / 2, f, f);
      }
    }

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

    // Shooting stars only while the drapes are closed.
    if (!this.gathering || this.meteor) this.drawMeteor(now);

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Fabric, distant stars and crease shadows, drawn flat at canvas size. */
  drawClothLayers(c, t) {
    const W = this.width;
    const H = this.height;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.drawImage(this.staticLayer, 0, 0, W, H);

    // Distant star layers, slowly fading in and out of step with each other.
    c.globalCompositeOperation = 'lighter';
    for (const d of this.distantLayers) {
      c.globalAlpha = 0.55 + 0.45 * Math.sin(t * d.speed + d.phase);
      c.drawImage(d.canvas, 0, 0, W, H);
    }

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.drawImage(this.shadowLayer, 0, 0, W, H);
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
      this.nextMeteorAt = now + rand(2500, 7000);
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

/** Glow blobs along a diagonal band across the whole viewport. */
function makeMilkyWay(vw, vh) {
  const blobs = 40;
  return Array.from({ length: blobs }, (_, i) => {
    const t = i / (blobs - 1);
    return {
      gx: t * vw + rand(-40, 40),
      gy: vh * (0.95 - 0.9 * t) + rand(-60, 60),
      // Scaled to the screen so narrow phones don't wash out with overlapping glow.
      r: rand(0.1, 0.22) * Math.min(vw, vh) + 20,
      tint: Math.random() < 0.3 ? COLORS.gold : COLORS.ice,
    };
  });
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

  // Springs give the cloth weight: the rod follows the scroll closely,
  // the hem follows the rod loosely and swings a little when it stops.
  const motion = { target: 0, top: 0, topV: 0, bot: 0, botV: 0 };
  let rafId = 0;
  let lastTime = 0;
  let lastDraw = 0;

  function stepSprings(dt) {
    const m = motion;
    const aTop = 110 * (m.target - m.top) - 21 * m.topV;
    m.topV += aTop * dt;
    m.top += m.topV * dt;
    const aBot = 38 * (m.top - m.bot) - 4.5 * m.botV;
    m.botV += aBot * dt;
    m.bot += m.botV * dt;
  }

  const settled = () =>
    Math.abs(motion.target - motion.top) < 5e-4 &&
    Math.abs(motion.top - motion.bot) < 5e-4 &&
    Math.abs(motion.topV) < 5e-3 &&
    Math.abs(motion.botV) < 5e-3;

  function snap() {
    motion.top = motion.bot = motion.target;
    motion.topV = motion.botV = 0;
  }

  const isClosed = () => motion.top <= 0 && motion.bot <= 0 && settled();
  const fullyOpen = () => motion.target >= 1 && settled();

  /**
   * Apply the current motion. Closed: twinkle on the single flat canvas.
   * Moving: only slice transforms change (no canvas drawing). Hanging
   * still part-open: twinkle, copied into the slices at a gentler rate.
   */
  function render(now, { still, force = false }) {
    const closed = isClosed();
    for (const sky of skies) {
      sky.qTop = motion.top;
      sky.qBot = motion.bot;
      sky.setGathering(!closed);
      if (!closed) sky.layout();
    }
    const interval = closed ? 30 : 50;
    if (force || (still && now - lastDraw > interval)) {
      for (const sky of skies) {
        sky.draw(now);
        if (!closed) sky.copyToSlices();
      }
      lastDraw = now;
    }
  }

  const frame = (now) => {
    const dt = Math.min(0.05, (now - (lastTime || now)) / 1000);
    lastTime = now;
    // Sub-step for stable springs on slow frames.
    for (let i = 0; i < 4; i++) stepSprings(dt / 4);
    const still = settled();
    if (still) snap();
    render(now, { still });
    if (fullyOpen()) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(frame);
  };

  function sync() {
    const animate = !document.hidden && !reduceMotion.matches && !fullyOpen();
    if (animate && !rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(frame);
    } else if (!animate) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (reduceMotion.matches) snap();
      render(performance.now(), { still: true, force: true });
    }
  }

  function resizeAll() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const milkyWay = makeMilkyWay(vw, vh);
    for (const sky of skies) {
      sky.milkyWay = milkyWay;
      sky.resize(vw, vh);
    }
    render(performance.now(), { still: true, force: true });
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
      motion.target = value;
      sync();
    },
  };
}
