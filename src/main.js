import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/great-vibes/400.css';

import './styles/base.css';
import './styles/drapes.css';
import './styles/reveal.css';
import './styles/heroPhoto.css';
import './styles/sections.css';
import './styles/gallery.css';
import './styles/gift.css';

import { couple } from './config.js';
import { applyTranslations, detectLanguage } from './js/i18n.js';
import { renderDetails } from './js/details.js';
import { initDrapes } from './js/drapes.js';
import { initCalendar } from './js/calendar.js';
import { initGallery } from './js/gallery.js';
import { initGift } from './js/gift.js';
import { initRsvp } from './js/rsvp.js';
import { initRevealOnScroll } from './js/revealOnScroll.js';
import { fitToWidth } from './js/fitText.js';
import { initReveal } from './js/shootingStar.js';
import { initStarfield } from './js/starfield.js';

const lang = detectLanguage();
const t = applyTranslations(lang);
renderDetails(lang, t);
initCalendar({ link: document.getElementById('add-to-calendar'), lang });
initGallery({ sky: document.getElementById('constellation'), dialog: document.getElementById('lightbox'), lang, t });
initGift({ section: document.getElementById('gift'), lang, t });
initRsvp({ form: document.getElementById('rsvp-form'), lang, t });
initRevealOnScroll();

for (const el of document.querySelectorAll('[data-couple]')) {
  el.textContent = couple[el.dataset.couple];
}
// One line, so the shooting star writes the names in a single stroke.
fitToWidth(document.getElementById('names'));

const stage = document.getElementById('stage');
const starfield = initStarfield([...stage.querySelectorAll('.drape__stars')]);

const reveal = initReveal({
  canvas: document.getElementById('reveal-canvas'),
  names: document.getElementById('names'),
  hero: document.getElementById('hero'),
});

// The button draws the drapes aside; near the end a shooting star writes the names.
initDrapes({
  stage,
  button: document.getElementById('open-drapes'),
  main: document.getElementById('app'),
  onProgress(p) {
    starfield.setProgress(p);
    reveal.setProgress(p);
  },
});
