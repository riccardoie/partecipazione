/**
 * Fills in the date section from config, formatted for the page language.
 */

import { wedding } from '../config.js';

const pad = (n) => String(n).padStart(2, '0');

/** @param {string} lang page language (it / no / en) */
export function renderDetails(lang) {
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
}
