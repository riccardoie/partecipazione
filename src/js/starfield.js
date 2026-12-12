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
    this.isRight = canvas.parentElement.classList.contains('drape--right');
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

    // Off-screen canvas where the cloth layers are combined before being gathered.
    this.composite = document.createElement('canvas');
    this.composite.width = this.canvas.width;
    this.composite.height = this.canvas.height;
    this.compositeCtx = this.composite.getContext('2d');
    this.compositeAt = -Infinity;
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
   * Per-row layout of the gathered cloth. Each strip of cloth is squeezed
   * toward the outer edge (folds bunch up), then the gathered stack slides
   * off-screen at the very end.
   */
  layoutRows() {
    const { width: W, height: H } = this;
    const strip = 4;
    const rows = Math.ceil(H / strip);
    if (!this.rowScale || this.rowScale.length !== rows) {
      this.rowScale = new Float32Array(rows);
      this.rowShift = new Float32Array(rows);
    }
    // Source x of the inner edge: the cloth ends where its gold trim is.
    this.edgeSrc = this.isRight ? this.vw * 0.01 : W - this.vw * 0.01;
    const clothWidth = this.isRight ? W - this.edgeSrc : this.edgeSrc;

    const GATHER_END = 0.8; // portion of progress spent gathering
    const STACK = 0.17; // gathered stack width as a fraction of the cloth
    let flat = true;
    for (let i = 0; i < rows; i++) {
      const yn = Math.min(1, (i + 0.5) / rows);
      const q = Math.min(1, Math.max(-0.04, this.qTop + (this.qBot - this.qTop) * Math.pow(yn, 1.4)));
      const g = Math.min(1, Math.max(0, q / GATHER_END));
      const gathered = g * g * (3 - 2 * g);
      const scale = 1 - (1 - STACK) * gathered + Math.min(0, q) * 0.5;
      const slideT = Math.min(1, Math.max(0, (q - GATHER_END) / (1 - GATHER_END)));
      this.rowScale[i] = scale;
      this.rowShift[i] = slideT * slideT * (clothWidth * scale + 30);
      if (scale !== 1 || this.rowShift[i] !== 0) flat = false;
    }
    this.flat = flat; // drapes fully closed: layers can be drawn in one call
    this.strip = strip;
    this.rows = rows;
  }

  /** Map an x in flat (un-gathered) cloth to the canvas, for row at y. */
  mapX(x, y) {
    const i = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.strip)));
    const sc = this.rowScale[i];
    const sh = this.rowShift[i];
    return this.isRight ? this.width - (this.width - x) * sc + sh : x * sc - sh;
  }

  /** Path along the leading (inner) edge of the cloth, top to bottom. */
  edgePath(ctx, dx = 0, connect = false) {
    for (let i = 0; i <= this.rows; i++) {
      const y = Math.min(this.height, i * this.strip);
      const x = this.mapX(this.edgeSrc, y) + dx;
      if (i === 0 && !connect) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }

  draw(now) {
    const { ctx, width: W, height: H } = this;
    this.layoutRows();
    ctx.clearRect(0, 0, W, H);

    const motion = Math.min(1, Math.max(this.qTop, this.qBot) * 4);
    const out = this.isRight ? -1 : 1; // direction from cloth toward the opening

    // Soft shadow the leading edge casts on the page.
    if (motion > 0) {
      ctx.save();
      ctx.beginPath();
      this.edgePath(ctx, out * 6);
      ctx.lineWidth = 16;
      ctx.strokeStyle = `rgba(2, 5, 16, ${0.35 * motion})`;
      ctx.stroke();
      ctx.restore();
    }

    // Clip to the cloth: from the outer edge to the curved leading edge.
    ctx.save();
    ctx.beginPath();
    const outerX = this.isRight ? W + 2 : -2;
    ctx.moveTo(outerX, -2);
    this.edgePath(ctx, 0, true);
    ctx.lineTo(this.mapX(this.edgeSrc, H), H + 2);
    ctx.lineTo(outerX, H + 2);
    ctx.closePath();
    ctx.clip();

    this.drawCloth(now);
    ctx.restore();

    this.drawEdgeTrim();
  }

  /** Draw a full-height layer squeezed row by row into the gathered shape. */
  drawGathered(layer, layerScale, overlap = 0) {
    const { ctx, width: W, strip } = this;
    const srcStart = this.isRight ? this.edgeSrc : 0;
    const srcWidth = this.isRight ? W - this.edgeSrc : this.edgeSrc;
    if (this.flat) {
      ctx.drawImage(layer, srcStart * layerScale, 0, srcWidth * layerScale, layer.height, srcStart, 0, srcWidth, this.height);
      return;
    }
    for (let i = 0; i < this.rows; i++) {
      const y = i * strip;
      const destW = srcWidth * this.rowScale[i];
      if (destW < 0.5) continue;
      const destX = this.isRight ? W - destW + this.rowShift[i] : -this.rowShift[i];
      if (destX > W || destX + destW < 0) continue;
      ctx.drawImage(
        layer,
        srcStart * layerScale,
        y * layerScale,
        srcWidth * layerScale,
        strip * layerScale,
        destX,
        y,
        destW,
        strip + overlap,
      );
    }
  }

  /** Thin gold trim along the leading edge, shown only once the drapes part. */
  drawEdgeTrim() {
    const { ctx } = this;
    // Fades in over the first few percent of opening; invisible when closed.
    const reveal = Math.min(1, Math.max(0, Math.max(this.qTop, this.qBot) * 12));
    if (reveal <= 0) return;
    const inward = this.isRight ? 0.75 : -0.75;
    ctx.save();
    ctx.globalAlpha = reveal;
    ctx.lineJoin = 'round';

    // Soft glow as a wide faint stroke (shadowBlur is very slow in Safari).
    ctx.beginPath();
    this.edgePath(ctx, inward);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.18)';
    ctx.stroke();

    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#f3dc9b');
    grad.addColorStop(0.25, '#d4af37');
    grad.addColorStop(0.5, '#a8862a');
    grad.addColorStop(0.75, '#d4af37');
    grad.addColorStop(1, '#f3dc9b');
    ctx.beginPath();
    this.edgePath(ctx, inward);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = grad;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Fabric, distant stars and crease shadows, drawn flat (un-gathered) into
   * the given context at canvas size.
   */
  drawClothLayers(c, t, bunch) {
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

    // Crease shadows; they deepen as the cloth bunches up.
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.drawImage(this.shadowLayer, 0, 0, W, H);
    if (bunch > 0.01) {
      c.globalAlpha = bunch * 0.8;
      c.drawImage(this.shadowLayer, 0, 0, W, H);
    }
    c.globalAlpha = 1;
  }

  drawCloth(now) {
    const { ctx, sprites } = this;
    const t = now / 1000;
    const bunch = Math.min(1, Math.max(0, (this.qTop + this.qBot) / 2 / 0.8));

    if (this.flat) {
      // Closed: draw the layers straight onto the canvas.
      this.drawClothLayers(ctx, t, bunch);
    } else {
      // Moving: combine the layers once, then gather the result in a single
      // row-by-row pass. The combined image is refreshed only every ~120ms or
      // when the bunching changes noticeably; the distant shimmer is slow.
      if (now - this.compositeAt > 120 || Math.abs(bunch - this.compositeBunch) > 0.03) {
        const c = this.compositeCtx;
        c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.drawClothLayers(c, t, bunch);
        this.compositeAt = now;
        this.compositeBunch = bunch;
      }
      this.drawGathered(this.composite, this.dpr, 0.75);
    }
    ctx.globalCompositeOperation = 'lighter';

    // Twinkling stars, carried along by the cloth but keeping their shape.
    for (const s of this.stars) {
      const sx = this.mapX(s.x, s.y);
      if (sx < -10 || sx > this.width + 10) continue;
      const twinkle = Math.max(0, Math.min(1, s.base + Math.sin(t * s.speed + s.phase) * s.amp));
      // Dimmed inside the folds, as if the crease shadow lay over the star.
      const a = twinkle * (1 - s.crease) * (1 - bunch * 0.8 * s.crease);
      if (a < 0.02) continue;
      if (s.glow) {
        const sprite = s.color === COLORS.gold || s.color === COLORS.deepGold ? sprites.glowGold : sprites.glowWhite;
        const d = s.r * 7;
        ctx.globalAlpha = a * 0.9;
        ctx.drawImage(sprite, sx - d / 2, s.y - d / 2, d, d);
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = rgba(s.color, 1);
      ctx.beginPath();
      ctx.arc(sx, s.y, s.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      if (s.flare) {
        const f = s.r * 9;
        ctx.globalAlpha = a * 0.55;
        const flare = s.color === COLORS.gold || s.color === COLORS.deepGold ? sprites.flareGold : sprites.flareWhite;
        ctx.drawImage(flare, sx - f / 2, s.y - f / 2, f, f);
      }
    }

    // Glitter flashes: a sharp peak of a slow sine gives brief sparkles.
    for (const g of this.glitter) {
      const wave = Math.sin(t * g.speed + g.phase);
      if (wave <= 0.7) continue;
      const flash = Math.pow(wave, g.sharp);
      if (flash < 0.02) continue;
      const gx = this.mapX(g.x, g.y);
      const size = g.size * (0.5 + flash * 0.8);
      ctx.globalAlpha = flash;
      ctx.drawImage(g.gold ? sprites.flareGold : sprites.flareWhite, gx - size / 2, g.y - size / 2, size, size);
    }

    // Shooting stars only while the drapes are closed.
    if (this.qTop < 0.02 || this.meteor) this.drawMeteor(now);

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

  function drawAll(now) {
    for (const sky of skies) {
      sky.qTop = motion.top;
      sky.qBot = motion.bot;
      sky.draw(now);
    }
  }

  const fullyOpen = () => motion.target >= 1 && settled();

  let lastDraw = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - (lastTime || now)) / 1000);
    lastTime = now;
    // Sub-step for stable springs on slow frames.
    for (let i = 0; i < 4; i++) stepSprings(dt / 4);
    const still = settled();
    if (still) snap();
    // While the drapes hang still only the twinkle changes: 30fps is plenty
    // and halves the work (and battery) on phones.
    if (!still || now - lastDraw > 30) {
      drawAll(now);
      lastDraw = now;
    }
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
      drawAll(performance.now());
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
    drawAll(performance.now());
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
