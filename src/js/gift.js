/**
 * Gift page: a small plane flies from one city to the other and back, drawing
 * a heart each way, above a boarding pass with the bank details from config.
 */

import { couple, gift } from '../config.js';
import { compactIban, formatIban } from './iban.js';

const OUT = 3800; // ms for the flight out (small heart)
const TURN = 600; // ms on the ground, turning round
const BACK = 4800; // ms for the flight back (big heart, around the title)
const COPIED_FOR = 2500; // ms the button says "copied"

// The drawing's coordinates (its viewBox in index.html).
const VIEW = { x: 30, y: -118, width: 340, height: 348 };
const HEART_TIP = 150; // where both hearts meet the legs to the cities
const STEP = 3; // distance between measured points; a dot on every other one
const DOT_RADIUS = 0.95;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * @param {{ section: HTMLElement, lang: string, t: (key: string) => string }} opts
 */
export function initGift({ section, lang, t }) {
  if (!section) return;
  const { iban, bic } = gift;

  const fill = (name, text) => {
    for (const el of section.querySelectorAll(`[data-gift="${name}"]`)) el.textContent = text;
  };
  const cityName = (city) => city[lang] ?? city.en;
  fill('from', cityName(gift.from));
  fill('to', cityName(gift.to));
  fill('initials', `${couple.first[0]} & ${couple.second[0]}`);
  fill('flight-number', gift.flightNumber);
  fill('holder', gift.holder || `${couple.first} & ${couple.second}`);
  fill('iban', iban ? formatIban(iban) : t('gift.soon'));
  fill('bic', bic);
  section.querySelector('#gift-bic-row').hidden = !bic;
  section.querySelector('.pass').classList.toggle('is-pending', !iban);
  section.querySelector('.pass__copy').hidden = !iban;
  if (iban) initCopy(section, compactIban(iban), t);

  initFlight(section.querySelector('#gift-flight'), gift.flights);
}

function initCopy(section, iban, t) {
  const button = section.querySelector('#gift-copy');
  const label = button.querySelector('.gift__copy-label');
  let timer = 0;

  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(iban);
    } catch {
      // Not allowed (some in-app browsers): select it, ready to copy by hand.
      getSelection().selectAllChildren(section.querySelector('[data-gift="iban"]'));
      return;
    }
    label.textContent = t('gift.copied');
    button.classList.add('is-copied');
    clearTimeout(timer);
    timer = setTimeout(() => {
      label.textContent = t('gift.copy');
      button.classList.remove('is-copied');
    }, COPIED_FOR);
  });
}

/**
 * Plays once, when the drawing scrolls into view, counting up to `total`
 * flights. data-plane on the drawing says where the plane is: at the `from` or
 * `to` city, or in the `air`.
 *
 * The plane's whole flight is handed to the browser as one transform animation,
 * which the GPU plays without repainting. Only the new dots are drawn per frame.
 */
function initFlight(drawing, total) {
  const plane = drawing.querySelector('#gift-plane');
  const number = drawing.querySelector('#gift-number');
  const out = tracePath(drawing.querySelector('#gift-out-route'));
  const back = tracePath(drawing.querySelector('#gift-back-route'));
  const dots = createDots(drawing.querySelector('#gift-dots'), [
    ...out.dots,
    // The way back shares the legs to the cities, so only its heart is dotted.
    ...back.dots.filter((dot) => dot.y <= HEART_TIP).map((dot) => ({ ...dot, at: dot.at + 1 })),
  ]);
  const keyframes = flightKeyframes(out, back);

  /** Everything but the plane, for progress 0..1 on the way out, 1..2 back. */
  function show(progress) {
    dots.drawUpTo(progress);
    const count = String(Math.round((progress / 2) * total));
    if (number.textContent !== count) number.textContent = count;
  }

  function setPlace(place) {
    if (drawing.dataset.plane !== place) drawing.dataset.plane = place;
  }

  function finish() {
    show(2);
    setPlace('from');
    drawing.classList.add('has-heart', 'is-landed');
    plane.style.transform = keyframes.at(-1).transform;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || !('IntersectionObserver' in window) || !plane.animate) {
    finish();
    return;
  }

  show(0);
  setPlace('from');
  plane.style.transform = keyframes[0].transform;

  function play() {
    const flight = plane.animate(keyframes, { duration: OUT + TURN + BACK, fill: 'forwards' });
    flight.onfinish = () => {
      finish();
      flight.cancel(); // the plane's own style takes over
    };
    requestAnimationFrame(function frame() {
      if (flight.playState !== 'running') return;
      const ms = flight.currentTime ?? 0;
      if (ms < OUT) {
        setPlace('air');
        show(easeInOut(ms / OUT));
      } else {
        drawing.classList.add('has-heart');
        setPlace(ms < OUT + TURN ? 'to' : 'air');
        show(1 + easeInOut(Math.min(1, Math.max(0, (ms - OUT - TURN) / BACK))));
      }
      requestAnimationFrame(frame);
    });
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      play();
    },
    { threshold: 0.7 },
  );
  io.observe(drawing);
}

/** Measures a route once, so that playing it needs no path calculations. */
function tracePath(path) {
  const length = path.getTotalLength();
  const steps = Math.round(length / STEP);
  const points = Array.from({ length: steps + 1 }, (_, i) => path.getPointAtLength((i / steps) * length));

  const pointAt = (u) => {
    const at = Math.min(1, Math.max(0, u)) * steps;
    const i = Math.min(steps - 1, Math.floor(at));
    const a = points[i];
    const b = points[i + 1];
    return { x: a.x + (b.x - a.x) * (at - i), y: a.y + (b.y - a.y) * (at - i) };
  };

  return {
    pointAt,
    /** Measured over a short stretch, so the plane banks through the dip of
        the heart instead of snapping round. */
    angleAt(u) {
      const a = pointAt(u - 7 / length);
      const b = pointAt(u + 7 / length);
      return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    },
    // Every other point carries a dot; `at` is when the plane passes it.
    dots: points.map(({ x, y }, i) => ({ x, y, at: i / steps })).filter((_, i) => i % 2 === 0),
  };
}

/** The plane's transform over the whole flight: out, turning round, and back. */
function flightKeyframes(out, back) {
  const duration = OUT + TURN + BACK;
  const frames = [];
  let angle = out.angleAt(0);

  const add = (ms, { x, y }) => {
    // In percent of the picture, so it holds at any size.
    const dx = ((x - VIEW.x) / VIEW.width - 0.5) * 100;
    const dy = ((y - VIEW.y) / VIEW.height - 0.5) * 100;
    frames.push({
      offset: ms / duration,
      transform: `translate(${dx.toFixed(3)}%, ${dy.toFixed(3)}%) rotate(${angle.toFixed(2)}deg)`,
    });
  };
  const addLeg = (leg, start, length) => {
    const count = Math.round(length / 40);
    for (let i = 0; i <= count; i++) {
      const u = easeInOut(i / count);
      // The nearest equivalent angle, so it never spins the long way round.
      const next = leg.angleAt(u);
      angle = next + 360 * Math.round((angle - next) / 360);
      add(start + (i / count) * length, leg.pointAt(u));
    }
  };

  addLeg(out, 0, OUT);
  // Turned over the top, from facing one way to facing the other.
  const arrived = angle;
  const turn = (back.angleAt(0) - arrived - 360) % 360;
  for (let i = 1; i < 10; i++) {
    angle = arrived + turn * easeInOut(i / 10);
    add(OUT + (i / 10) * TURN, out.pointAt(1));
  }
  angle = arrived + turn;
  addLeg(back, OUT + TURN, BACK);
  return frames;
}

/** Dotted trail on a canvas. Each dot is drawn once, when the plane passes. */
function createDots(canvas, dots) {
  const ctx = canvas.getContext('2d');
  const color = getComputedStyle(canvas).color;
  let drawn = 0;
  let progress = 0;

  function drawUpTo(p) {
    progress = p;
    if (drawn >= dots.length || dots[drawn].at > p) return;
    ctx.beginPath();
    for (; drawn < dots.length && dots[drawn].at <= p; drawn++) {
      const { x, y } = dots[drawn];
      ctx.moveTo(x + DOT_RADIUS, y);
      ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // Setting the size clears the canvas, so the dots so far are drawn again.
  function resize() {
    const scale = (canvas.clientWidth * (window.devicePixelRatio || 1)) / VIEW.width;
    const width = Math.round(VIEW.width * scale);
    if (!width || width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round(VIEW.height * scale);
    ctx.setTransform(scale, 0, 0, scale, -VIEW.x * scale, -VIEW.y * scale);
    ctx.fillStyle = color;
    drawn = 0;
    drawUpTo(progress);
  }

  resize();
  window.addEventListener('resize', resize);
  return { drawUpTo };
}
