import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/great-vibes/400.css';

import './styles/base.css';
import './styles/drapes.css';

import { initDrapes } from './js/drapes.js';

const stage = document.getElementById('stage');
initDrapes(stage);
