# Process Audit

**Production: [process-audit.vercel.app](https://process-audit.vercel.app)** (not deployed yet)

A free web tool by [Olena Tudos](https://olena-tudos-site.vercel.app), AI Automation Specialist.

A small or medium-sized business owner describes a process that takes the team's time, answers a few quick questions and gets a report: the steps of the process, which of them can be automated, which need AI assistance and which should stay with a person, an estimate of hours saved per month and a first quick win.

## Status

**Stage 1: skeleton.** The steps work in the browser, but there is no AI and no serverless function yet; the report step is a placeholder. Nothing the visitor types leaves the page.

| Step | Stage 1 |
|---|---|
| 1. Start | Headline, what the visitor gets, "Start" button |
| 2. Describe | Process description (50–3000 characters), industry, team size |
| 3. Questions | How often, minutes per run, people involved, tools used now |
| 4. Report | Placeholder and the "automated estimate, not an offer" note |

## Features

- Four languages: English (default), Polish, Ukrainian and Russian; the choice is remembered
- Light and dark themes; the first visit follows the system setting
- Mobile-first single page; works from 320 px wide
- Accessible: labels for every field, keyboard support, visible focus, the current step announced for screen readers, animations off with reduced motion
- Works without JavaScript in English (all steps shown one after another, read-only)
- No cookies, no analytics, no third-party requests: fonts are served from the site
- Visual style shared with [olena-tudos-site](https://github.com/helentudos/olena-tudos-site)

## Tech stack

- Plain HTML, CSS and JavaScript: no frameworks, no libraries, no bundler
- Translations: one file per language in `i18n/`, loaded at runtime; script files rather than JSON, so the page also opens straight from disk
- Prerendered English: `scripts/prerender.js` writes the English texts into `index.html`
- Font: [Manrope](https://github.com/sharanda/manrope) (SIL Open Font License), self-hosted
- Hosting: Vercel

## Project structure

```
index.html            the page (English text generated from i18n/en.js)
css/styles.css        all styles, light and dark theme variables
js/i18n.js            translation loader and language switcher
js/theme.js           theme toggle
js/steps.js           step navigation, field checks, progress
i18n/                 en.js, pl.js, uk.js, ru.js
assets/               favicon and fonts
scripts/              translation check and English prerender
```

## Run locally

Open `index.html` in a browser. No build step is needed. To see the Manrope font too, serve the folder over HTTP (browsers block fonts on `file://`), for example:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Changing texts

All texts live in `i18n/*.js`. Never edit text in `index.html` by hand. After changing texts, update the English text in the HTML:

```bash
node scripts/prerender.js
```

Then check that all four languages have the same keys and that the HTML is up to date:

```bash
npm run check
```

## Project rules

See [CLAUDE.md](CLAUDE.md).
