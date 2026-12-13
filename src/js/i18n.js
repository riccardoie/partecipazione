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
    'rsvp.eyebrow': 'Rispondi',
    'rsvp.intro': 'Facci sapere se ci sarai.',
    'rsvp.name': 'Nome e cognome',
    'rsvp.attending': 'Ci sarai?',
    'rsvp.yes': 'Ci sarò',
    'rsvp.no': 'Non potrò esserci',
    'rsvp.guests': 'Quante persone (te compreso)?',
    'rsvp.allergies': 'Allergie o intolleranze alimentari',
    'rsvp.allergiesHint': 'Es. glutine, lattosio, frutta a guscio, vegetariano…',
    'rsvp.optional': 'facoltativo',
    'rsvp.submit': 'Invia risposta',
    'rsvp.sending': 'Invio in corso…',
    'rsvp.thanksYes': 'Grazie! Non vediamo l’ora di festeggiare con te.',
    'rsvp.thanksNo': 'Grazie per averci avvisato. Ci mancherai!',
    'rsvp.again': 'Invia un’altra risposta',
    'rsvp.error': 'Qualcosa è andato storto. Riprova tra poco.',
    'rsvp.required': 'Compila i campi richiesti.',
  },
  no: {
    'meta.title': 'Bryllupsinvitasjon',
    'hint.scroll': 'Bla ned',
    'hero.eyebrow': 'Vi gifter oss',
    'date.eyebrow': 'Vi håper du vil feire med oss',
    'venue.eyebrow': 'Hvor',
    'venue.map': 'Åpne i kart',
    'rsvp.eyebrow': 'Svar',
    'rsvp.intro': 'Gi oss beskjed om du kommer.',
    'rsvp.name': 'Fullt navn',
    'rsvp.attending': 'Kommer du?',
    'rsvp.yes': 'Jeg kommer',
    'rsvp.no': 'Jeg kan dessverre ikke',
    'rsvp.guests': 'Hvor mange blir dere (inkludert deg)?',
    'rsvp.allergies': 'Allergier eller matintoleranser',
    'rsvp.allergiesHint': 'F.eks. gluten, laktose, nøtter, vegetar…',
    'rsvp.optional': 'valgfritt',
    'rsvp.submit': 'Send svar',
    'rsvp.sending': 'Sender…',
    'rsvp.thanksYes': 'Tusen takk! Vi gleder oss til å feire med deg.',
    'rsvp.thanksNo': 'Takk for at du ga beskjed. Vi kommer til å savne deg!',
    'rsvp.again': 'Send et nytt svar',
    'rsvp.error': 'Noe gikk galt. Prøv igjen om litt.',
    'rsvp.required': 'Fyll ut de påkrevde feltene.',
  },
  en: {
    'meta.title': 'Wedding invitation',
    'hint.scroll': 'Scroll',
    'hero.eyebrow': "We're getting married",
    'date.eyebrow': 'Join us on',
    'venue.eyebrow': 'Where',
    'venue.map': 'Open in Maps',
    'rsvp.eyebrow': 'RSVP',
    'rsvp.intro': 'Let us know if you can make it.',
    'rsvp.name': 'Full name',
    'rsvp.attending': 'Will you be there?',
    'rsvp.yes': 'I’ll be there',
    'rsvp.no': 'Sadly I can’t make it',
    'rsvp.guests': 'How many of you (including you)?',
    'rsvp.allergies': 'Allergies or dietary requirements',
    'rsvp.allergiesHint': 'E.g. gluten, lactose, nuts, vegetarian…',
    'rsvp.optional': 'optional',
    'rsvp.submit': 'Send reply',
    'rsvp.sending': 'Sending…',
    'rsvp.thanksYes': 'Thank you! We can’t wait to celebrate with you.',
    'rsvp.thanksNo': 'Thank you for letting us know. We’ll miss you!',
    'rsvp.again': 'Send another reply',
    'rsvp.error': 'Something went wrong. Please try again in a moment.',
    'rsvp.required': 'Please fill in the required fields.',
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
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  return t;
}
