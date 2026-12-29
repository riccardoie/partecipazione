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

## Event details

Date, time, venue and reply-by date live in `src/config.js`. The calendar
files behind "Add to calendar" (`wedding-it.ics` etc.) are generated from it on
every build. The link preview is not: update the `og:` tags in `index.html` and
`public/photos/link-preview.jpg` by hand if the date or place changes.

## Gift page

The bank details, the number of flights and the two cities the plane flies between live in `gift` in
`src/config.js`. While `iban` is empty the published site leaves the page out;
`npm run dev` shows it with a sample IBAN. The build stops if the IBAN's control
digits don't add up.

## RSVP (EmailJS)

Replies are emailed through [EmailJS](https://www.emailjs.com); there is no
backend. To set it up:

1. Create an EmailJS account and add an **Email Service** (e.g. Gmail) for
   the address that should receive the replies.
2. Create an **Email Template** that uses these variables:

   | Variable        | Value                                         |
   | --------------- | --------------------------------------------- |
   | `{{name}}`      | Guest's full name                             |
   | `{{attending}}` | `yes` or `no`                                 |
   | `{{guests}}`    | Number of people (0 when not attending)       |
   | `{{allergies}}` | Allergies / dietary requirements, or `-`      |
   | `{{language}}`  | Page language the guest used (`it`/`no`/`en`) |

   Example subject: `RSVP: {{name}} ({{attending}}, {{guests}})`

3. Copy the service ID, template ID and public key into `rsvp` in
   `src/config.js`. The public key is meant to be public, so it is fine in
   the repository. In the EmailJS dashboard, restrict sending to the site's
   domain under **Account → Security**.

Until the IDs are filled in, `npm run dev` only simulates sending (the reply
is logged to the browser console) and the built site shows an error message.
