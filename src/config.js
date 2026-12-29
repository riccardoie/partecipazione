/**
 * Invitation details. Edit these to personalise the page.
 */
export const couple = {
  first: 'Elisa',
  second: 'Riccardo',
};

// Public address of the page, added to calendar events.
export const siteUrl = 'https://riccardoie.github.io/partecipazione/';

export const wedding = {
  // Year, month (1-12), day.
  date: { year: 2027, month: 8, day: 29 },
  // Start time, 24-hour clock.
  time: '17:30',
  // Italy's summer time on that date, and how long the calendar event lasts
  // (6.5 hours: until midnight).
  utcOffset: '+02:00',
  durationHours: 6.5,
  // Last day to reply, shown above the RSVP form.
  replyBy: { year: 2027, month: 7, day: 15 },
  venue: {
    // Optional venue name shown above the address (leave '' to hide).
    name: 'Villa Petrolini',
    address: 'Via Selva Ferentina 2',
    town: 'Castel Gandolfo',
  },
};

/**
 * Our story: the photos of the constellation, oldest first. It ends with the
 * wedding date, added by itself. Files live in public/photos as <name>-700.webp
 * and <name>-1400.webp; width/height are the 1400 version's.
 *
 * `focus` is the part of the photo to centre in the round frame (as in CSS
 * object-position) and `zoom` enlarges it. Without a `name` the frame is empty.
 */
export const story = [
  {
    name: '',
    year: '20??',
    text: { it: 'Tra i banchi di scuola', no: 'På skolebenken', en: 'Back in our school days' },
  },
  {
    name: 'paris',
    width: 934,
    height: 1400,
    focus: '50% 62%',
    zoom: 1.35,
    year: '20??',
    text: { it: 'Parigi', no: 'Paris', en: 'Paris' },
    alt: {
      it: 'Elisa e Riccardo davanti alla Torre Eiffel',
      no: 'Elisa og Riccardo foran Eiffeltårnet',
      en: 'Elisa and Riccardo in front of the Eiffel Tower',
    },
  },
  {
    name: 'sunset-terrace',
    width: 1050,
    height: 1400,
    focus: '50% 25%',
    zoom: 1.35,
    year: '20??',
    text: { it: 'Un tramonto sul mare', no: 'Solnedgang ved havet', en: 'Sunset by the sea' },
    alt: {
      it: 'Elisa e Riccardo su una terrazza sul porto al tramonto',
      no: 'Elisa og Riccardo på en terrasse over havnen i solnedgang',
      en: 'Elisa and Riccardo on a terrace above the harbour at sunset',
    },
  },
  {
    name: 'sunset-selfie',
    width: 1400,
    height: 1050,
    focus: '58% 50%',
    zoom: 1,
    year: '20??',
    text: { it: 'Il grande sì', no: 'Det store ja-et', en: 'The big yes' },
    alt: {
      it: 'Selfie al tramonto con l’anello di fidanzamento',
      no: 'Selfie i solnedgang med forlovelsesringen',
      en: 'Sunset selfie showing the engagement ring',
    },
  },
];

/**
 * Gift page. While `iban` is empty the card says "Coming soon" in its place,
 * without the copy button. The build stops if the IBAN has a typo.
 */
export const gift = {
  iban: '',
  // Needed for transfers from some banks abroad (leave '' to hide).
  bic: '',
  // Name on the account (leave '' for both first names).
  holder: '',
  // Flights taken to see each other, every single leg counted.
  flights: 48,
  // Shown at the top of the boarding pass.
  flightNumber: 'ER1703',
  // The two cities the plane flies between.
  from: { it: 'Roma', no: 'Roma', en: 'Rome' },
  to: { it: 'Oslo', no: 'Oslo', en: 'Oslo' },
};

/**
 * RSVP replies are sent by email through EmailJS (https://www.emailjs.com).
 * Fill these in from the EmailJS dashboard. While they are empty, replies
 * are only simulated during local development (see js/rsvp.js).
 */
export const rsvp = {
  serviceId: 'service_pcc3hme',
  templateId: 'template_25bvpft',
  publicKey: 'G0enm4Qj3WFaqaf9u',
  // Most guests one reply can cover (the guest-count dropdown goes up to this).
  maxGuests: 6,
};
