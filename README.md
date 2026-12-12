# Partecipazione

Space-themed wedding invitation. Static site, no backend.

## Development

```sh
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build locally
```

## Deployment

Pushing to `main` builds the site and deploys it to GitHub Pages via
`.github/workflows/deploy.yml`. One-time setup in the GitHub repo:
**Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Languages

Text is picked from the browser's preferred languages: Italian, Norwegian
(Bokmål/Nynorsk) or English, with English as the fallback. Add `?lang=it`,
`?lang=no` or `?lang=en` to the URL to force a language. Translations live
in `src/js/i18n.js`; mark an element with `data-i18n="key"` to translate it.
