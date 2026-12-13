/**
 * Invitation details. Edit these to personalise the page.
 */
export const couple = {
  first: 'Elisa',
  second: 'Riccardo',
};

export const wedding = {
  // Year, month (1-12), day.
  date: { year: 2027, month: 8, day: 29 },
  venue: {
    // Optional venue name shown above the address (leave '' to hide).
    name: '',
    address: 'Via Selva Ferentina 2',
  },
};

/**
 * RSVP replies are sent by email through EmailJS (https://www.emailjs.com).
 * Fill these in from the EmailJS dashboard. While they are empty, replies
 * are only simulated during local development (see js/rsvp.js).
 */
export const rsvp = {
  serviceId: '',
  templateId: '',
  publicKey: '',
  // Most guests one reply can cover (the guest-count dropdown goes up to this).
  maxGuests: 6,
};
