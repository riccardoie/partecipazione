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
 * Our story: the pile of Polaroids, oldest on top. The last card is the wedding
 * date, added by itself. Files live in public/photos as <name>-700.webp
 * and <name>-1400.webp; width/height are the 1400 version's.
 *
 * `focus` is the part of the photo to centre in the frame (as in CSS
 * object-position). `year` is shown under the words (leave '' to hide).
 */
export const story = [
  {
    name: 'kids',
    width: 1162,
    height: 1400,
    focus: '50% 50%',
    year: '',
    text: { it: 'La recita di scuola', no: 'Skoleforestillingen', en: 'The school play' },
    alt: {
      it: 'Elisa e Riccardo da bambini, in costume alla recita di scuola',
      no: 'Elisa og Riccardo som barn, i kostyme på skoleforestillingen',
      en: 'Elisa and Riccardo as children, in costume at the school play',
    },
  },
  {
    name: 'together',
    width: 1400,
    height: 1050,
    focus: '10% 50%',
    year: '',
    text: { it: 'L’inizio di noi', no: 'Da vi ble oss', en: 'The start of us' },
    alt: {
      it: 'Selfie di Elisa e Riccardo sopra il lago',
      no: 'Selfie av Elisa og Riccardo over innsjøen',
      en: 'Selfie of Elisa and Riccardo above the lake',
    },
  },
  {
    name: 'first-trip',
    width: 1050,
    height: 1400,
    focus: '50% 60%',
    year: '',
    text: { it: 'Il primo viaggio', no: 'Den første turen', en: 'Our first trip' },
    alt: {
      it: 'Elisa e Riccardo camminano mano nella mano in montagna',
      no: 'Elisa og Riccardo går hånd i hånd på fjellet',
      en: 'Elisa and Riccardo walking hand in hand in the mountains',
    },
  },
  {
    name: 'seaside',
    width: 788,
    height: 1400,
    focus: '50% 92%',
    year: '',
    text: { it: 'Vacanze al mare', no: 'Ferie ved havet', en: 'Days by the sea' },
    alt: {
      it: 'Elisa e Riccardo sul lungomare',
      no: 'Elisa og Riccardo på strandpromenaden',
      en: 'Elisa and Riccardo on the seafront',
    },
  },
  {
    name: 'beach-sunset',
    width: 787,
    height: 1400,
    focus: '50% 95%',
    year: '',
    text: { it: 'Al tramonto', no: 'I solnedgang', en: 'At sunset' },
    alt: {
      it: 'Elisa e Riccardo sulla spiaggia al tramonto',
      no: 'Elisa og Riccardo på stranden i solnedgang',
      en: 'Elisa and Riccardo on the beach at sunset',
    },
  },
  {
    name: 'worlds-end',
    width: 1400,
    height: 787,
    focus: '63% 50%',
    year: '',
    text: { it: 'Alla fine del mondo', no: 'Verdens Ende', en: 'The end of the world' },
    alt: {
      it: 'Selfie di Elisa e Riccardo sugli scogli di Verdens Ende, in Norvegia',
      no: 'Selfie av Elisa og Riccardo på svabergene ved Verdens Ende',
      en: 'Selfie of Elisa and Riccardo on the rocks at Verdens Ende, Norway',
    },
  },
  {
    name: 'graduation-elisa',
    width: 1050,
    height: 1400,
    focus: '50% 80%',
    year: '',
    text: { it: 'La laurea di Elisa', no: 'Elisa er ferdig!', en: 'Elisa graduates' },
    alt: {
      it: 'Elisa con la corona d’alloro e i fiori, accanto a Riccardo',
      no: 'Elisa med laurbærkrans og blomster, ved siden av Riccardo',
      en: 'Elisa with a laurel wreath and flowers, next to Riccardo',
    },
  },
  {
    name: 'oslo-snow',
    width: 1400,
    height: 787,
    focus: '38% 50%',
    year: '',
    text: { it: 'Oslo sotto la neve', no: 'Oslo i snø', en: 'Oslo in the snow' },
    alt: {
      it: 'Selfie di Elisa e Riccardo sulla neve a Oslo',
      no: 'Selfie av Elisa og Riccardo i snøen i Oslo',
      en: 'Selfie of Elisa and Riccardo in the snow in Oslo',
    },
  },
  {
    name: 'paris',
    width: 934,
    height: 1400,
    focus: '50% 40%',
    year: '',
    text: { it: 'Parigi', no: 'Paris', en: 'Paris' },
    alt: {
      it: 'Elisa e Riccardo davanti alla Torre Eiffel',
      no: 'Elisa og Riccardo foran Eiffeltårnet',
      en: 'Elisa and Riccardo in front of the Eiffel Tower',
    },
  },
  {
    name: 'graduation-riccardo',
    width: 931,
    height: 1400,
    focus: '50% 10%',
    year: '',
    text: { it: 'La laurea di Riccardo', no: 'Riccardo er ferdig!', en: 'Riccardo graduates' },
    alt: {
      it: 'Riccardo con la tesi, accanto a Elisa',
      no: 'Riccardo med masteroppgaven, ved siden av Elisa',
      en: 'Riccardo holding the thesis, next to Elisa',
    },
  },
  {
    name: 'wedding-guests',
    width: 1400,
    height: 932,
    focus: '62% 50%',
    year: '',
    text: { it: 'Invitati a nozze', no: 'Bryllupsgjester', en: 'Wedding guests' },
    alt: {
      it: 'Elisa e Riccardo si guardano sorridendo davanti alle ortensie',
      no: 'Elisa og Riccardo smiler til hverandre foran hortensiaene',
      en: 'Elisa and Riccardo smiling at each other in front of hydrangeas',
    },
  },
  {
    name: 'proposal',
    width: 1400,
    height: 933,
    focus: '65% 50%',
    year: '',
    text: { it: 'Il grande sì', no: 'Det store ja-et', en: 'The big yes' },
    alt: {
      it: 'Riccardo bacia Elisa sulla guancia in barca',
      no: 'Riccardo kysser Elisa på kinnet om bord i en båt',
      en: 'Riccardo kissing Elisa on the cheek on a boat',
    },
  },
  {
    name: 'pearl-sky',
    width: 787,
    height: 1400,
    focus: '50% 100%',
    year: '',
    text: { it: 'Un cielo di madreperla', no: 'Perlemorskyer', en: 'A mother-of-pearl sky' },
    alt: {
      it: 'Elisa e Riccardo su una terrazza sotto un cielo di nuvole madreperlacee',
      no: 'Elisa og Riccardo på en takterrasse under perlemorskyer',
      en: 'Elisa and Riccardo on a rooftop under mother-of-pearl clouds',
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
