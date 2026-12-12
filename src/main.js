import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/great-vibes/400.css';

import './styles/base.css';
import './styles/drapes.css';

import { applyTranslations, detectLanguage } from './js/i18n.js';
import { initDrapes } from './js/drapes.js';
import { initStarfield } from './js/starfield.js';

applyTranslations(detectLanguage());

const stage = document.getElementById('stage');
const starfield = initStarfield([...stage.querySelectorAll('.drape__stars')]);

// Scroll draws the drapes aside; the sky stops animating once they are fully open.
initDrapes(stage, (p) => starfield.setProgress(p));
