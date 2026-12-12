/**
 * The reveal: in the final stage of the drapes opening, a bright shooting
 * star crosses from left to right and the couple's names are written in
 * its path, with glitter streaming from its tail and settling on the letters.
 *
 * It plays as a timed animation (not scrubbed by scroll) once the drapes
 * pass TRIGGER, and resets when they close again so it can replay.
 */

import { COLORS, makeFlareSprite, makeGlowSprite, rand } from './sprites.js';

const TRIGGER = 0.7; // drape progress at which the star sets off
const RESET_BELOW = 0.02; // drapes (almost) closed again: allow a replay
const DURATION = 2600; // ms for the star to cross the screen
const MAX_PARTICLES = 420;

/**
 * @param {object} o
 * @param {HTMLCanvasElement} o.canvas   full-viewport overlay canvas
 * @param {HTMLElement} o.names          element holding the names (gets clipped)
 * @param {HTMLElement} o.hero           container that gets state classes
 */
export function initReveal({ canvas, names, hero }) {
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = {
    glowWhite: makeGlowSprite(COLORS.white),
    glowGold: makeGlowSprite(COLORS.gold),
    flareWhite: makeFlareSprite(COLORS.white),
    flareGold: makeFlareSprite(COLORS.gold),
  };

  let state = 'idle'; // idle | playing | done
  let rafId = 0;
  let t0 = 0;
  let lastNow = 0;
  let width = 0;
  let height = 0;
  let particles = [];
  let trail = [];

  const setClip = (fraction) => {
    // Negative insets leave room for the script's swashes above, below and left.
    const value = fraction >= 1 ? 'none' : `inset(-40% ${((1 - fraction) * 100).toFixed(2)}% -40% -15%)`;
    names.style.clipPath = value;
    names.style.webkitClipPath = value;
  };

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function reset() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    state = 'idle';
    particles = [];
    trail = [];
    ctx.clearRect(0, 0, width, height);
    hero.classList.remove('is-writing', 'is-written');
    removeSparkles();
    setClip(0);
  }

  function finishWriting() {
    setClip(1);
    if (!hero.classList.contains('is-written')) {
      hero.classList.add('is-written');
      addSparkles();
    }
  }

  function play() {
    state = 'playing';
    hero.classList.add('is-writing');
    if (reduceMotion.matches) {
      // No star: the names simply fade in.
      finishWriting();
      state = 'done';
      return;
    }
    sizeCanvas();
    t0 = lastNow = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  /** Star position for progress u in [0, 1], in canvas coordinates. */
  function starAt(u, box) {
    // Fast at the edges, slowing over the names as if writing them.
    const s = u + (0.65 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI);
    const x0 = -0.12 * width;
    const x1 = 1.12 * width;
    const x = x0 + (x1 - x0) * s;
    // Rises from the lower left, runs along the names, then leaves through the
    // right edge with only a gentle dip.
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height * 0.55;
    const d = (x - cx) / (0.55 * width);
    const y = d < 0 ? cy + 0.25 * height * d * d * d * d : cy + 0.05 * height * d * d;
    return { x, y };
  }

  function spawn(x, y, box, overNames) {
    const n = overNames ? 9 : 5;
    for (let i = 0; i < n && particles.length < MAX_PARTICLES; i++) {
      particles.push({
        x: x + rand(-3, 3),
        y: y + rand(-3, 3),
        vx: -rand(20, 140),
        vy: rand(-35, 35),
        life: 0,
        maxLife: rand(0.7, 1.8),
        size: rand(1.5, 4.5),
        flare: Math.random() < 0.22,
        gold: Math.random() < 0.6,
        phase: rand(0, Math.PI * 2),
        gravity: rand(20, 60),
      });
    }
    // Dust that settles on the letters just written, behind the star.
    if (overNames) {
      for (let i = 0; i < 4 && particles.length < MAX_PARTICLES; i++) {
        particles.push({
          x: x - rand(0, 24),
          y: rand(box.top + box.height * 0.2, box.bottom - box.height * 0.2),
          vx: rand(-6, 6),
          vy: rand(-4, 8),
          life: 0,
          maxLife: rand(1, 2.2),
          size: rand(1.2, 3.2),
          flare: Math.random() < 0.3,
          gold: Math.random() < 0.7,
          phase: rand(0, Math.PI * 2),
          gravity: 4,
        });
      }
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const u = (now - t0) / DURATION;

    // Names box relative to the canvas.
    const c = canvas.getBoundingClientRect();
    const r = names.getBoundingClientRect();
    const box = { left: r.left - c.left, top: r.top - c.top, width: r.width, height: r.height };
    box.right = box.left + box.width;
    box.bottom = box.top + box.height;

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';

    // Star head, trail, and the writing.
    if (u <= 1) {
      const head = starAt(u, box);
      trail.push(head);
      if (trail.length > 26) trail.shift();
      const overNames = head.x > box.left && head.x < box.right;
      spawn(head.x, head.y, box, overNames);
      setClip(Math.min(1, Math.max(0, (head.x - box.left) / box.width)));
      if (head.x >= box.right) finishWriting();
      drawTrail();
      drawHead(head, now);
    } else {
      finishWriting();
      // Let the tail fade out after the head leaves the screen.
      if (trail.length) trail.shift();
      drawTrail();
    }

    drawParticles(dt, now);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (u > 1 && particles.length === 0 && trail.length === 0) {
      ctx.clearRect(0, 0, width, height);
      state = 'done';
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(frame);
  }

  function drawTrail() {
    // Glow dots along recent head positions: thin and faint at the tail,
    // bright at the head.
    const n = trail.length;
    for (let i = 1; i < n; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      const k = i / n;
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
      for (let s = 0; s < steps; s++) {
        const f = s / steps;
        const x = a.x + (b.x - a.x) * f;
        const y = a.y + (b.y - a.y) * f;
        const size = 4 + 22 * k * k;
        ctx.globalAlpha = 0.08 + 0.5 * k * k;
        ctx.drawImage(k > 0.6 ? sprites.glowWhite : sprites.glowGold, x - size / 2, y - size / 2, size, size);
      }
    }
  }

  function drawHead(head, now) {
    const flicker = 0.85 + 0.15 * Math.sin(now / 45);
    ctx.globalAlpha = 0.9;
    let d = 110 * flicker;
    ctx.drawImage(sprites.glowGold, head.x - d / 2, head.y - d / 2, d, d);
    d = 46;
    ctx.globalAlpha = 1;
    ctx.drawImage(sprites.glowWhite, head.x - d / 2, head.y - d / 2, d, d);
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(now / 900);
    d = 90 * flicker;
    ctx.drawImage(sprites.flareWhite, -d / 2, -d / 2, d, d);
    ctx.restore();
  }

  function drawParticles(dt, now) {
    const t = now / 1000;
    let w = 0;
    for (const p of particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vx *= 1 - 1.6 * dt;
      p.vy = p.vy * (1 - 1.6 * dt) + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const fade = 1 - p.life / p.maxLife;
      const twinkle = 0.55 + 0.45 * Math.sin(t * 18 + p.phase);
      ctx.globalAlpha = fade * twinkle;
      const size = p.flare ? p.size * 6 : p.size * 3;
      const sprite = p.flare ? (p.gold ? sprites.flareGold : sprites.flareWhite) : p.gold ? sprites.glowGold : sprites.glowWhite;
      ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
      particles[w++] = p;
    }
    particles.length = w;
  }

  /** A few soft four-point sparkles that keep twinkling on the names (CSS only). */
  function addSparkles() {
    if (reduceMotion.matches) return;
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      s.className = 'hero__sparkle';
      s.style.left = `${rand(8, 92)}%`;
      s.style.top = `${rand(20, 80)}%`;
      s.style.setProperty('--size', `${rand(12, 24).toFixed(0)}px`);
      s.style.animationDelay = `${rand(0, 4).toFixed(2)}s`;
      s.style.animationDuration = `${rand(2.8, 4.5).toFixed(2)}s`;
      names.append(s);
    }
  }

  function removeSparkles() {
    names.querySelectorAll('.hero__sparkle').forEach((s) => s.remove());
  }

  window.addEventListener('resize', () => {
    if (state === 'playing') sizeCanvas();
  });

  setClip(0);

  return {
    setProgress(p) {
      if (state === 'idle' && p >= TRIGGER) play();
      else if (state !== 'idle' && p <= RESET_BELOW) reset();
    },
  };
}
