/**
 * Our story as a pile of Polaroids, built from config. Swiping the top one
 * aside (or the arrows) puts it at the bottom and shows the next. Tapping it
 * opens a full-screen viewer (<dialog>) with previous/next, swipe and keyboard.
 */

import { story, wedding } from '../config.js';

// Relative to the page, so it works under the GitHub Pages sub-path.
const src = (name, size) => `photos/${name}-${size}.webp`;
const pad = (n) => String(n).padStart(2, '0');

// Four-pointed star.
const STAR = 'M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z';

// How each card lies on the pile: turned (degrees) and shifted (% of its size).
const REST = [
  [-3, 0, 0],
  [4, 1.5, -1],
  [-5.5, -1.5, 1],
  [2.5, 1, 1.5],
  [-2, -1, -1.5],
  [5.5, 0.5, 0.5],
];
const VISIBLE = REST.length; // cards further down would add nothing but work for the phone
const DEAL_GAP = 200; // ms between two cards dropping onto the pile
const SWIPE = 60; // px a card must be dragged to leave the pile

const create = (tag, className, text = '') => {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
};

/**
 * @param {{ section: HTMLElement, dialog: HTMLDialogElement, lang: string, t: (key: string) => string }} opts
 */
export function initGallery({ section, dialog, lang, t }) {
  if (!section) return;

  const photos = story;
  const inLang = (texts) => texts[lang] ?? texts.en ?? '';
  const altOf = (photo) => inLang(photo.alt);
  const list = section.querySelector('.pile__cards');

  function addCard(picture, text, year) {
    const li = create('li', 'polaroid');
    const caption = create('p', 'polaroid__caption');
    caption.append(create('span', 'polaroid__text', text));
    if (year) caption.append(create('span', 'polaroid__year', year));
    picture.classList.add('polaroid__picture');
    li.append(picture, caption);
    list.append(li);
  }

  for (const stop of story) {
    const picture = create('button', '');
    picture.type = 'button';
    picture.setAttribute('aria-label', `${t('gallery.open')}: ${altOf(stop)}`);
    picture.addEventListener('click', () => open(photos.indexOf(stop)));
    picture.append(createImage(stop, altOf(stop)));
    addCard(picture, inLang(stop.text), stop.year);
  }

  // The last card: the wedding day, on a night sky.
  const { day, month, year } = wedding.date;
  const sky = create('span', 'is-sky');
  sky.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}" /></svg>`;
  sky.append(create('span', 'polaroid__date', `${pad(day)} · ${pad(month)} · ${year}`));
  addCard(sky, t('gallery.next-chapter'));

  initPile(section, [...list.children]);

  if (!dialog || typeof dialog.showModal !== 'function') return;

  const big = dialog.querySelector('.lightbox__img');
  let current = 0;

  function show(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    big.src = src(photo.name, 1400);
    big.alt = altOf(photo);
    big.width = photo.width;
    big.height = photo.height;
  }

  function open(index) {
    show(index);
    document.documentElement.classList.add('is-lightbox-open');
    dialog.showModal();
  }

  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('is-lightbox-open');
  });

  dialog.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'close') dialog.close();
    else if (action === 'prev') show(current - 1);
    else if (action === 'next') show(current + 1);
    else if (e.target === dialog) dialog.close(); // tap on the dark backdrop
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  // Horizontal swipe on the photo moves to the previous/next one.
  let startX = null;
  let startY = 0;
  dialog.addEventListener(
    'touchstart',
    (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true },
  );
  dialog.addEventListener(
    'touchend',
    (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
}

function createImage({ name, width, height, focus }, alt) {
  const img = document.createElement('img');
  img.src = src(name, 700);
  const longest = Math.max(width, height);
  img.srcset = [700, 1400].map((size) => `${src(name, size)} ${Math.round((width * size) / longest)}w`).join(', ');
  // About the frame's width; more when a wide photo is cropped at the sides.
  img.sizes = `${Math.round(280 * Math.max(1, (width / height) * 1.2))}px`;
  img.width = width;
  img.height = height;
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.draggable = false;
  img.style.objectPosition = focus;
  return img;
}

/** @param {HTMLElement[]} cards from top to bottom */
function initPile(section, cards) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const order = [...cards];
  const dots = cards.map(() => create('span', 'pile__dot'));
  section.querySelector('#pile-dots').append(...dots);
  let moving = false;
  let touched = false;

  const rests = new Map(
    cards.map((card, i) => {
      const [turn, x, y] = REST[i % REST.length];
      return [card, { turn, css: `translate(${x}%, ${y}%) rotate(${turn}deg)` }];
    }),
  );
  const aside = (card, side) => `translate(${side * 125}%, 4%) rotate(${rests.get(card).turn + side * 14}deg)`;

  function arrange() {
    order.forEach((card, depth) => {
      card.style.zIndex = String(cards.length - depth);
      card.style.transform = rests.get(card).css;
      card.inert = depth > 0;
      card.classList.toggle('is-buried', depth >= VISIBLE);
    });
    cards.forEach((card, i) => dots[i].classList.toggle('is-current', card === order[0]));
  }

  /** Out to one side, then back in at its new place in the pile. */
  async function move(card, side, reorder, from = rests.get(card).css) {
    if (moving) return;
    touched = true;
    if (reducedMotion.matches || !card.animate) {
      reorder();
      arrange();
      return;
    }
    moving = true;
    card.classList.remove('is-buried');
    const out = aside(card, side);
    const leaving = card.animate([{ transform: from }, { transform: out }], {
      duration: 260,
      easing: 'ease-in',
      fill: 'forwards',
    });
    await leaving.finished;
    reorder();
    arrange();
    // Seen until it has slid in underneath.
    card.classList.remove('is-buried');
    const arriving = card.animate([{ transform: out }, { transform: rests.get(card).css }], {
      duration: 380,
      easing: 'ease-out',
    });
    arriving.onfinish = () => card.classList.toggle('is-buried', order.indexOf(card) >= VISIBLE);
    leaving.cancel();
    moving = false;
  }

  const next = (side = -1, from) => move(order[0], side, () => order.push(order.shift()), from);
  const previous = () => move(order.at(-1), -1, () => order.unshift(order.pop()));
  section.querySelector('#pile-next').addEventListener('click', () => next());
  section.querySelector('#pile-prev').addEventListener('click', previous);

  for (const card of cards) {
    // Vertical drags are left to the browser (touch-action), to scroll the page.
    let start = null;
    let dx = 0;
    const dragged = () => `translate(${dx}px, 0) rotate(${rests.get(card).turn + dx * 0.04}deg)`;

    card.addEventListener('pointerdown', (e) => {
      if (moving || e.button !== 0 || card !== order[0]) return;
      start = e.clientX;
      dx = 0;
    });
    card.addEventListener('pointermove', (e) => {
      if (start === null) return;
      const x = e.clientX - start;
      if (dx === 0 && Math.abs(x) < 8) return;
      if (dx === 0) card.setPointerCapture(e.pointerId);
      touched = true;
      dx = x || 1;
      card.style.transform = dragged();
    });
    const release = (e) => {
      if (start === null) return;
      start = null;
      if (dx === 0) return;
      if (e.type === 'pointerup' && Math.abs(dx) > SWIPE) {
        next(Math.sign(dx), dragged());
      } else {
        const from = dragged();
        arrange();
        card.animate?.([{ transform: from }, { transform: rests.get(card).css }], { duration: 250, easing: 'ease-out' });
      }
    };
    card.addEventListener('pointerup', release);
    card.addEventListener('pointercancel', release);
    // A drag that ends on the photo is not a tap.
    card.addEventListener(
      'click',
      (e) => {
        if (dx !== 0) e.stopPropagation();
        dx = 0;
      },
      true,
    );
  }

  arrange();

  /** The cards drop onto the pile, then the top one shows it can be swiped. */
  function deal() {
    section.classList.add('is-dealt');
    if (reducedMotion.matches || !cards[0].animate) return;
    const dealt = order.slice(0, VISIBLE).reverse();
    dealt.forEach((card, i) => {
      const { turn, css } = rests.get(card);
      card.animate(
        [
          { opacity: 0, transform: `translate(0, -45%) rotate(${turn * 4}deg) scale(1.15)` },
          { opacity: 1, offset: 0.4 },
          { opacity: 1, transform: css },
        ],
        { duration: 650, delay: i * DEAL_GAP, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'backwards' },
      );
    });
    setTimeout(
      () => {
        if (touched) return;
        const { turn, css } = rests.get(order[0]);
        order[0].animate([{ transform: css }, { transform: `translate(-13%, 0) rotate(${turn - 5}deg)` }, { transform: css }], {
          duration: 900,
          easing: 'ease-in-out',
        });
      },
      dealt.length * DEAL_GAP + 1200,
    );
  }

  if (!('IntersectionObserver' in window)) {
    deal();
    return;
  }
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      deal();
    },
    { threshold: 0.4 },
  );
  io.observe(section.querySelector('#pile'));
}
