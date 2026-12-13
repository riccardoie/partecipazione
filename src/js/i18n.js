/**
 * Picks the page language from the browser and fills in translated text.
 *
 * Elements opt in with data-i18n="key". A ?lang=xx URL parameter overrides
 * detection (handy for testing or for sending a link in a given language).
 */

export const translations = {
  it: {
    'meta.title': 'Partecipazione di matrimonio',
    'hint.scroll': 'Scorri',
    'hero.eyebrow': 'Ci sposiamo',
    'date.eyebrow': 'Vi aspettiamo',
    'venue.eyebrow': 'Dove',
    'venue.map': 'Apri in Maps',
  },
  no: {
    'meta.title': 'Bryllupsinvitasjon',
    'hint.scroll': 'Bla ned',
    'hero.eyebrow': 'Vi gifter oss',
    'date.eyebrow': 'Vi håper du vil feire med oss',
    'venue.eyebrow': 'Hvor',
    'venue.map': 'Åpne i kart',
  },
  en: {
    'meta.title': 'Wedding invitation',
    'hint.scroll': 'Scroll',
    'hero.eyebrow': "We're getting married",
    'date.eyebrow': 'Join us on',
    'venue.eyebrow': 'Where',
    'venue.map': 'Open in Maps',
  },
};

const FALLBACK = 'en';

// Browser language codes that map onto one of our translations.
const ALIASES = { nb: 'no', nn: 'no' };

/** Map a BCP 47 tag like "nb-NO" or "it-CH" to a supported language, or null. */
function normalize(tag) {
  if (!tag) return null;
  const base = tag.toLowerCase().split('-')[0];
  const lang = ALIASES[base] ?? base;
  return lang in translations ? lang : null;
}

export function detectLanguage() {
  const fromUrl = normalize(new URLSearchParams(window.location.search).get('lang'));
  if (fromUrl) return fromUrl;

  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of preferred) {
    const lang = normalize(tag);
    if (lang) return lang;
  }
  return FALLBACK;
}

export function applyTranslations(lang, root = document) {
  const dict = translations[lang] ?? translations[FALLBACK];
  const t = (key) => dict[key] ?? translations[FALLBACK][key] ?? key;

  document.documentElement.lang = lang;
  document.title = t('meta.title');
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  return t;
}
