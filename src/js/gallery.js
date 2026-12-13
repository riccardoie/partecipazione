/**
 * Photo gallery: a swipeable row of photos built from config, and a
 * full-screen viewer (<dialog>) with previous/next, swipe and keyboard.
 */

import { photos } from '../config.js';

// Relative to the page, so it works under the GitHub Pages sub-path.
const src = (name, width) => `photos/${name}-${width}.webp`;

/**
 * @param {{ row: HTMLElement, dialog: HTMLDialogElement, lang: string, t: (key: string) => string }} opts
 */
export function initGallery({ row, dialog, lang, t }) {
  if (!row || !photos.length) return;

  const altOf = (photo) => photo.alt[lang] ?? photo.alt.en ?? '';

  // Lets the CSS size the row so every photo fits side by side on desktop.
  const sumAr = photos.reduce((sum, p) => sum + p.width / p.height, 0);
  row.style.setProperty('--sum-ar', sumAr.toFixed(4));
  row.style.setProperty('--gaps', String(photos.length - 1));

  photos.forEach((photo, index) => {
    const li = document.createElement('li');
    li.className = 'gallery__item';
    li.style.setProperty('--ar', `${photo.width} / ${photo.height}`);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery__open';
    button.setAttribute('aria-label', `${t('gallery.open')}: ${altOf(photo)}`);
    button.addEventListener('click', () => open(index));

    const img = document.createElement('img');
    img.src = src(photo.name, 700);
    img.srcset = `${src(photo.name, 700)} 700w, ${src(photo.name, 1400)} 1400w`;
    img.sizes = '(min-width: 900px) 30vw, 86vw';
    img.width = photo.width;
    img.height = photo.height;
    img.alt = altOf(photo);
    img.loading = 'lazy';
    img.decoding = 'async';

    button.append(img);
    li.append(button);
    row.append(li);
  });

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
