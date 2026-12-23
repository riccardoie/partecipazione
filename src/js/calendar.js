/**
 * "Add to calendar": the event as an .ics file (iPhone, Mac, Outlook) and as
 * a Google Calendar link (Android, which often doesn't open .ics files).
 *
 * The .ics files are written at build time from the same config as the page
 * (see vite.config.js), one per language. A real file is used rather than one
 * generated in the browser because iOS only offers "Add to Calendar" for those.
 */

import { couple, siteUrl, wedding } from '../config.js';
import { translations } from './i18n.js';

const pad = (n) => String(n).padStart(2, '0');

/** 2027-08-29T15:30:00.000Z -> 20270829T153000Z */
const stamp = (date) => date.toISOString().replace(/[-:]|\.\d+/g, '');

export const icsFileName = (lang) => `wedding-${lang}.ics`;

function eventFor(lang) {
  const { date, time, utcOffset, durationHours, venue } = wedding;
  const start = new Date(`${date.year}-${pad(date.month)}-${pad(date.day)}T${time}:00${utcOffset}`);
  return {
    title: translations[lang]['calendar.title'].replace('{first}', couple.first).replace('{second}', couple.second),
    start: stamp(start),
    end: stamp(new Date(start.getTime() + durationHours * 3600 * 1000)),
    location: [venue.name, venue.address, venue.town].filter(Boolean).join(', '),
    url: siteUrl,
  };
}

/** Lines over 75 bytes must be split, continuing after a space (RFC 5545). */
function fold(line) {
  const encoder = new TextEncoder();
  const lines = [''];
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 74) {
      lines.push(' ');
      bytes = 1;
    }
    lines[lines.length - 1] += char;
    bytes += size;
  }
  return lines.join('\r\n');
}

export function toIcs(lang) {
  const event = eventFor(lang);
  const text = (value) => value.replace(/[\\;,]/g, '\\$&');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Partecipazione//Wedding//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // The same in every language, so adding it twice doesn't duplicate it.
    `UID:wedding-${wedding.date.year}@partecipazione`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${event.start}`,
    `DTEND:${event.end}`,
    `SUMMARY:${text(event.title)}`,
    `LOCATION:${text(event.location)}`,
    `DESCRIPTION:${text(event.url)}`,
    `URL:${event.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}

export function toGoogleUrl(lang) {
  const event = eventFor(lang);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${event.start}/${event.end}`,
    location: event.location,
    details: event.url,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** @param {{ link: HTMLAnchorElement | null, lang: string }} opts */
export function initCalendar({ link, lang }) {
  if (!link) return;
  if (/Android/i.test(navigator.userAgent)) {
    link.href = toGoogleUrl(lang);
    link.target = '_blank';
    link.rel = 'noopener';
  } else {
    link.href = `${import.meta.env.BASE_URL}${icsFileName(lang)}`;
  }
}
