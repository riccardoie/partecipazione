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

// Shown only by `npm run dev` while no IBAN is filled in (a textbook example).
const SAMPLE = { iban: 'IT60X0542811101000000123456', bic: 'XXXXITXX' };

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * @param {{ section: HTMLElement, lang: string, t: (key: string) => string }} opts
 */
export function initGift({ section, lang, t }) {
  if (!section) return;
  let { iban, bic } = gift;
  if (!iban) {
    // Never publish a page that asks for gifts without saying where to.
    if (!import.meta.env.DEV) {
      section.remove();
      return;
    }
    console.info('[gift] No IBAN in src/config.js; showing a sample one.');
    ({ iban, bic } = SAMPLE);
  }

  const fill = (name, text) => {
    for (const el of section.querySelectorAll(`[data-gift="${name}"]`)) el.textContent = text;
  };
  const cityName = (city) => city[lang] ?? city.en;
  fill('from', cityName(gift.from));
  fill('to', cityName(gift.to));
  fill('initials', `${couple.first[0]} & ${couple.second[0]}`);
  fill('flight-number', gift.flightNumber);
  fill('holder', gift.holder || `${couple.first} & ${couple.second}`);
  fill('iban', formatIban(iban));
  fill('bic', bic);
  section.querySelector('#gift-bic-row').hidden = !bic;

  initCopy(section, compactIban(iban), t);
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
 */
function initFlight(svg, total) {
  const plane = svg.querySelector('#gift-plane');
  const number = svg.querySelector('#gift-number');
  const out = createLeg(svg, 'out');
  const back = createLeg(svg, 'back');

  const put = ({ x, y }, angle) =>
    plane.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)})`);

  /** Moves the plane to u (0..1) along a leg, uncovering the dots behind it. */
  function fly(leg, u) {
    put(leg.pointAt(u), leg.angleAt(u));
    leg.uncover(u);
    number.textContent = String(Math.round(((leg === out ? u : 1 + u) / 2) * total));
  }

  function landOut() {
    fly(out, 1);
    svg.dataset.plane = 'to';
    svg.classList.add('has-heart');
  }

  function landBack() {
    fly(back, 1);
    svg.dataset.plane = 'from';
    svg.classList.add('is-landed');
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    landOut();
    landBack();
    return;
  }

  fly(out, 0);
  svg.dataset.plane = 'from';

  // Turned over the top, from facing one way to facing the other.
  const arrived = out.angleAt(1);
  const turn = (back.angleAt(0) - arrived - 360) % 360;

  function frame(ms) {
    if (ms < OUT) {
      svg.dataset.plane = 'air';
      fly(out, easeInOut(ms / OUT));
    } else if (ms < OUT + TURN) {
      if (svg.dataset.plane !== 'to') landOut();
      put(out.pointAt(1), arrived + turn * easeInOut((ms - OUT) / TURN));
    } else if (ms < OUT + TURN + BACK) {
      if (!svg.classList.contains('has-heart')) landOut();
      svg.dataset.plane = 'air';
      fly(back, easeInOut((ms - OUT - TURN) / BACK));
    } else {
      landOut();
      landBack();
      return false;
    }
    return true;
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      requestAnimationFrame(function tick(now) {
        if (frame(Math.max(0, now - start))) requestAnimationFrame(tick);
      });
    },
    { threshold: 0.7 },
  );
  io.observe(svg);
}

/** One flight: its route, and the mask that uncovers its dots. */
function createLeg(svg, name) {
  const route = svg.querySelector(`#gift-${name}-route`);
  const trail = svg.querySelector(`#gift-${name}-trail`);
  const length = route.getTotalLength();
  const pointAt = (u) => route.getPointAtLength(u * length);
  return {
    pointAt,
    /** Measured over a short stretch, so the plane banks through the dip of
        the heart instead of snapping round. */
    angleAt(u) {
      const a = pointAt(Math.max(0, u - 7 / length));
      const b = pointAt(Math.min(1, u + 7 / length));
      return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    },
    uncover(u) {
      trail.style.strokeDashoffset = String(1 - u);
    },
  };
}
