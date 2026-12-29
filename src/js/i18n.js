/**
 * Picks the page language from the browser and fills in translated text.
 *
 * Elements opt in with data-i18n="key". A ?lang=xx URL parameter overrides
 * detection (handy for testing or for sending a link in a given language).
 */

export const translations = {
  it: {
    'meta.title': 'Partecipazione di matrimonio',
    'stage.open': 'Apri l’invito',
    'hint.scroll': 'Scorri',
    'hero.eyebrow': 'Ci sposiamo',
    'date.eyebrow': 'Vi aspettiamo',
    'date.time': 'alle ore {time}',
    'venue.eyebrow': 'Dove',
    'venue.map': 'Apri in Maps',
    'calendar.add': 'Aggiungi al calendario',
    'calendar.title': 'Matrimonio di {first} e {second}',
    'gallery.eyebrow': 'Noi due',
    'gallery.story': 'Compagni\u00a0di\u00a0scuola, compagni\u00a0di\u00a0viaggio, compagni\u00a0di\u00a0vita.',
    'gallery.next-chapter': 'Continua…',
    'gallery.close': 'Chiudi',
    'gallery.prev': 'Foto precedente',
    'gallery.next': 'Foto successiva',
    'gallery.open': 'Apri la foto a schermo intero',
    'gift.eyebrow': 'Un pensiero per noi',
    'gift.story': 'Ora inizia il nostro viaggio più bello.',
    'gift.flights': 'voli',
    'gift.intro': 'Il regalo più grande è avervi con noi.',
    'gift.ask': 'Se desiderate farci un pensiero, può atterrare qui.',
    'gift.pass': 'Carta d’imbarco',
    'gift.destination': 'Destinazione',
    'gift.forever': 'Per sempre',
    'gift.holder': 'Intestatario',
    'gift.soon': 'Disponibile a breve',
    'gift.copy': 'Copia IBAN',
    'gift.copied': 'Copiato ✓',
    'rsvp.eyebrow': 'RSVP',
    'rsvp.intro': 'Facci sapere se ci sarai.',
    'rsvp.deadline': 'Rispondi entro il {date}.',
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
    'rsvp.thanks': 'Grazie!',
    'rsvp.thanksYes': 'Non vediamo l’ora di festeggiare con te.',
    'rsvp.thanksNo': 'Peccato che non ci sarai, ci mancherai!',
    'rsvp.error': 'Qualcosa è andato storto. Riprova tra poco.',
    'rsvp.required': 'Compila i campi richiesti.',
  },
  no: {
    'meta.title': 'Bryllupsinvitasjon',
    'stage.open': 'Åpne invitasjonen',
    'hint.scroll': 'Bla ned',
    'hero.eyebrow': 'Vi gifter oss',
    'date.eyebrow': 'Vi håper du vil feire med oss',
    'date.time': 'kl. {time}',
    'venue.eyebrow': 'Hvor',
    'venue.map': 'Åpne i kart',
    'calendar.add': 'Legg til i kalender',
    'calendar.title': 'Bryllupet til {first} og {second}',
    'gallery.eyebrow': 'Oss to',
    'gallery.story': 'Først\u00a0skolevenner, så\u00a0reisefølge, nå\u00a0livet\u00a0ut.',
    'gallery.next-chapter': 'Fortsettelse følger…',
    'gallery.close': 'Lukk',
    'gallery.prev': 'Forrige bilde',
    'gallery.next': 'Neste bilde',
    'gallery.open': 'Åpne bildet i fullskjerm',
    'gift.eyebrow': 'Gaver',
    'gift.story': 'Nå begynner vår fineste reise.',
    'gift.flights': 'flyturer',
    'gift.intro': 'Den største gaven er å ha dere med oss.',
    'gift.ask': 'Ønsker dere likevel å gi noe, kan det lande her.',
    'gift.pass': 'Boardingkort',
    'gift.destination': 'Destinasjon',
    'gift.forever': 'For alltid',
    'gift.holder': 'Kontoinnehaver',
    'gift.soon': 'Kommer snart',
    'gift.copy': 'Kopier IBAN',
    'gift.copied': 'Kopiert ✓',
    'rsvp.eyebrow': 'RSVP',
    'rsvp.intro': 'Gi oss beskjed om du kommer.',
    'rsvp.deadline': 'Svar gjerne innen {date}.',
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
    'rsvp.thanks': 'Tusen takk!',
    'rsvp.thanksYes': 'Vi gleder oss til å feire med deg.',
    'rsvp.thanksNo': 'Så synd at du ikke kan komme, vi kommer til å savne deg!',
    'rsvp.error': 'Noe gikk galt. Prøv igjen om litt.',
    'rsvp.required': 'Fyll ut de påkrevde feltene.',
  },
  en: {
    'meta.title': 'Wedding invitation',
    'stage.open': 'Open the invitation',
    'hint.scroll': 'Scroll',
    'hero.eyebrow': "We're getting married",
    'date.eyebrow': 'Join us on',
    'date.time': 'at {time}',
    'venue.eyebrow': 'Where',
    'venue.map': 'Open in Maps',
    'calendar.add': 'Add to calendar',
    'calendar.title': '{first} & {second}’s wedding',
    'gallery.eyebrow': 'The two of us',
    'gallery.story': 'Classmates, travel\u00a0mates, soulmates.',
    'gallery.next-chapter': 'To be continued…',
    'gallery.close': 'Close',
    'gallery.prev': 'Previous photo',
    'gallery.next': 'Next photo',
    'gallery.open': 'Open the photo full screen',
    'gift.eyebrow': 'Gifts',
    'gift.story': 'Now our best journey begins.',
    'gift.flights': 'flights',
    'gift.intro': 'Having you with us is the real gift.',
    'gift.ask': 'If you’d like to give more, it can land here.',
    'gift.pass': 'Boarding pass',
    'gift.destination': 'Destination',
    'gift.forever': 'Forever',
    'gift.holder': 'Account holder',
    'gift.soon': 'Coming soon',
    'gift.copy': 'Copy IBAN',
    'gift.copied': 'Copied ✓',
    'rsvp.eyebrow': 'RSVP',
    'rsvp.intro': 'Let us know if you can make it.',
    'rsvp.deadline': 'Please reply by {date}.',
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
    'rsvp.thanks': 'Thank you!',
    'rsvp.thanksYes': 'We can’t wait to celebrate with you.',
    'rsvp.thanksNo': 'We’re sorry you can’t make it, we’ll miss you!',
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
  root.querySelectorAll('[data-i18n-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  });
  return t;
}
