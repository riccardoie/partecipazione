/**
 * Fills in the date, venue and reply-by date from config, formatted for the
 * page language.
 */

import { wedding } from '../config.js';

const pad = (n) => String(n).padStart(2, '0');

/**
 * @param {string} lang page language (it / no / en)
 * @param {(key: string) => string} t
 */
export function renderDetails(lang, t) {
  const { year, month, day } = wedding.date;
  const date = new Date(year, month - 1, day);

  const parts = { day: pad(day), month: pad(month), year: String(year) };
  for (const el of document.querySelectorAll('[data-date-part]')) {
    el.textContent = parts[el.dataset.datePart];
  }

  // Full date in the visitor's language, e.g. "domenica 29 agosto 2027".
  const locale = { it: 'it-IT', no: 'nb-NO', en: 'en-GB' }[lang] ?? 'en-GB';
  const long = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  const longEl = document.getElementById('date-long');
  if (longEl) longEl.textContent = long;
  document.getElementById('date-numbers')?.setAttribute('aria-label', long);
  const timeEl = document.getElementById('date-time');
  if (timeEl) timeEl.textContent = t('date.time').replace('{time}', wedding.time);

  const { replyBy } = wedding;
  const replyDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(replyBy.year, replyBy.month - 1, replyBy.day),
  );
  const deadlineEl = document.getElementById('rsvp-deadline');
  if (deadlineEl) deadlineEl.textContent = t('rsvp.deadline').replace('{date}', replyDate);

  const { name, address, town } = wedding.venue;
  const nameEl = document.getElementById('venue-name');
  if (nameEl) {
    nameEl.textContent = name;
    nameEl.hidden = !name;
  }
  const addressEl = document.getElementById('venue-address');
  if (addressEl) {
    // One line each for the street and the town.
    addressEl.replaceChildren(
      ...[address, town].filter(Boolean).map((line) => {
        const span = document.createElement('span');
        span.textContent = line;
        return span;
      }),
    );
  }
  // Google Maps search link: opens the app or the website on any device.
  const query = encodeURIComponent([name, address, town].filter(Boolean).join(', '));
  document.getElementById('venue-map')?.setAttribute('href', `https://www.google.com/maps/search/?api=1&query=${query}`);
}
