import { defineConfig } from 'vite';
import { gift } from './src/config.js';
import { icsFileName, toIcs } from './src/js/calendar.js';
import { isValidIban } from './src/js/iban.js';
import { translations } from './src/js/i18n.js';

/** Writes one calendar file per language, and serves them in development. */
function calendarFiles() {
  const files = new Map(Object.keys(translations).map((lang) => [icsFileName(lang), lang]));
  return {
    name: 'calendar-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const lang = files.get(req.url.split('?')[0].slice(1));
        if (!lang) return next();
        res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
        res.end(toIcs(lang));
      });
    },
    generateBundle() {
      for (const [fileName, lang] of files) {
        this.emitFile({ type: 'asset', fileName, source: toIcs(lang) });
      }
    },
  };
}

/** Stops the build if the gift page's IBAN was mistyped. */
function checkIban() {
  return {
    name: 'check-iban',
    apply: 'build',
    buildStart() {
      if (gift.iban && !isValidIban(gift.iban)) this.error('The IBAN in src/config.js is not valid: check for a typo.');
    },
  };
}

export default defineConfig({
  // Relative asset paths so the build works on GitHub Pages
  // (served from /partecipazione/) and on any other static host.
  base: './',
  plugins: [calendarFiles(), checkIban()],
});
