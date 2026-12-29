/**
 * Our story as a constellation: every photo in config is a star, joined by
 * lines that lead to the wedding date. Tapping a photo opens a full-screen
 * viewer (<dialog>) with previous/next, swipe and keyboard.
 */

import { story, wedding } from '../config.js';

// Relative to the page, so it works under the GitHub Pages sub-path.
const src = (name, size) => `photos/${name}-${size}.webp`;
const pad = (n) => String(n).padStart(2, '0');

// Four-pointed star.
const STAR = 'M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z';

const create = (tag, className, text = '') => {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
};

/**
 * @param {{ sky: HTMLElement, dialog: HTMLDialogElement, lang: string, t: (key: string) => string }} opts
 */
export function initGallery({ sky, dialog, lang, t }) {
  if (!sky) return;

  const photos = story.filter((stop) => stop.name);
  const inLang = (texts) => texts[lang] ?? texts.en ?? '';
  const altOf = (photo) => inLang(photo.alt);
  const list = sky.querySelector('.constellation__stars');
  sky.style.setProperty('--n', story.length);

  /** Adds a star, alternating left and right, with its words beside it. */
  function addStar(star, title, text) {
    const li = create('li', 'constellation__stop');
    li.style.setProperty('--i', list.children.length);
    const caption = create('p', 'constellation__caption');
    caption.append(create('span', 'constellation__year', title), create('span', 'constellation__text', text));
    li.append(star, caption);
    list.append(li);
    return li;
  }

  for (const stop of story) {
    const star = create(stop.name ? 'button' : 'span', 'constellation__star');
    if (stop.name) {
      star.type = 'button';
      star.setAttribute('aria-label', `${t('gallery.open')}: ${altOf(stop)}`);
      star.addEventListener('click', () => open(photos.indexOf(stop)));
      star.append(createImage(stop, altOf(stop)));
    }
    addStar(star, stop.year, inLang(stop.text));
  }

  const { day, month, year } = wedding.date;
  const last = create('span', 'constellation__star');
  last.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}" /></svg>`;
  addStar(last, `${pad(day)} · ${pad(month)} · ${year}`, t('gallery.next-chapter')).classList.add('is-last');

  drawLines(sky);
  lightUp(sky);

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

function createImage({ name, width, height, focus, zoom }, alt) {
  const img = document.createElement('img');
  img.src = src(name, 700);
  img.srcset = `${src(name, 700)} ${width / 2}w, ${src(name, 1400)} ${width}w`;
  // About the frame's size, times how much wider than the frame the photo is.
  img.sizes = `${Math.round(150 * zoom * Math.max(1, width / height))}px`;
  img.width = width;
  img.height = height;
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.style.objectPosition = focus;
  img.style.transformOrigin = focus;
  img.style.transform = `scale(${zoom})`;
  return img;
}

/** Joins each star to the next, and keeps up when the layout changes. */
function drawLines(sky) {
  const stars = [...sky.querySelectorAll('.constellation__star')];
  const lines = stars.slice(1).map((_, i) => {
    const line = create('span', 'constellation__line');
    line.style.setProperty('--i', i);
    return line;
  });
  sky.querySelector('.constellation__lines').append(...lines);

  const centre = (el) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 });
  function place() {
    const points = stars.map(centre);
    lines.forEach((line, i) => {
      const [a, b] = [points[i], points[i + 1]];
      line.style.left = `${a.x}px`;
      line.style.top = `${a.y}px`;
      line.style.width = `${Math.hypot(b.x - a.x, b.y - a.y)}px`;
      line.style.setProperty('--angle', `${Math.atan2(b.y - a.y, b.x - a.x)}rad`);
    });
  }
  place();
  if ('ResizeObserver' in window) new ResizeObserver(place).observe(sky);
}

/** The stars light up one after the other once they scroll into view. */
function lightUp(sky) {
  if (!('IntersectionObserver' in window)) {
    sky.classList.add('is-lit');
    return;
  }
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      sky.classList.add('is-lit');
    },
    { threshold: 0.4 },
  );
  io.observe(sky);
}
