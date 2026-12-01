# CLAUDE.md — project rules

## About the project

**Process Audit** — a free web tool by **Olena Tudos**, AI Automation Specialist.

A small or medium-sized business owner describes, in their own words, a process that takes the team's time. The tool asks a few short questions and returns a report: the steps of the process, which steps can be automated, which need AI assistance and which must stay with a human, an estimate of hours saved per month, and a first quick win. The visitor can send the report to Olena with one button.

Goals:
- Give the visitor real value in about 5 minutes, without registration.
- Bring qualified inquiries to Olena (lead magnet), linked from her site https://olena-tudos-site.vercel.app.
- Be a portfolio case: multi-step AI flow, structured output, validation, tests.

## Languages

- Four languages: **English (en)**, **Polish (pl)**, **Ukrainian (uk)**, **Russian (ru)**. The tool is international; there is no single main market.
- **English is the default.** The page opens in English unless the visitor chose another language before; the browser language is not used.
- The switcher lists **EN, PL, UA, RU**. The choice is remembered (`localStorage`) and the `lang` attribute on `<html>` is updated.
- **All UI texts live in translation files** (`i18n/en.js`, `pl.js`, `uk.js`, `ru.js`), referenced by keys (`data-i18n="…"`). New keys go into all four files at once. Text is never invented: if a translation is not ready, the key is marked as such.
- The English text in `index.html` is generated from `i18n/en.js` by `node scripts/prerender.js`; `--check` fails if the HTML is out of date. Never edit text in `index.html` by hand.
- **The AI report is written in the UI language the visitor chose.** The visitor may describe the process in any language. The server checks the report language by script (en/pl: Latin without Cyrillic; uk: Ukrainian letters; ru: Cyrillic without Ukrainian letters) and retries once with a fixed correction if it does not match.

## User flow (MVP)

1. **Start:** headline, one sentence on what the visitor gets, "Start" button.
2. **Describe the process:** free text (50–3000 characters), industry (select), team size (select).
3. **Three quick questions** (selects and numbers, no free text):
   - how often the process runs (per day / per week / per month, with a number);
   - how many minutes one run takes;
   - how many people are involved;
   - which tools are used now (multi-select: email, Excel/Google Sheets, CRM, messenger, paper, other).
4. **Report** (shown on the page, no PDF in the MVP):
   - current time spent per month — **calculated in code** from step 3, not by the AI;
   - the process split into steps; each step labelled `automate`, `ai_assist` or `human`, with a one-sentence reason;
   - estimated hours saved per month as a **range**, calculated in code from the AI's labels (fixed shares per label, see `lib/estimate.js`), clearly marked as an estimate;
   - suggested tool types from a fixed list (workflow automation, CRM, AI extraction, AI classification, chatbot, reports/dashboard, e-signature, other);
   - the first quick win and the main risk;
   - a note that the report is an automated estimate, not an offer.
5. **"Send this report to Olena"** (optional): name, contact (email or Telegram username), a required consent checkbox. The report and the original description go to Olena via Telegram. The visitor sees a neutral confirmation.

## Stack and layout

- Plain **HTML, CSS and JavaScript** in the browser, no frameworks or bundlers. Single page with steps.
- Serverless functions on **Vercel** in `api/`: `api/audit.js` (generate the report), `api/send.js` (send to Olena). They may use `@anthropic-ai/sdk` and `zod` from `package.json`; nothing from `node_modules` goes to the browser.
- **Mobile-first**, light and dark theme (follows the system on the first visit, then the visitor's choice), all colours as CSS variables, WCAG AA contrast in both themes.
- **Accessibility:** semantic elements, labels for every field, keyboard support, visible focus, progress announced for screen readers, animations off with `prefers-reduced-motion`.
- Visual style consistent with Olena's site (same fonts served locally, similar colours), so the tool feels like part of it.

## AI (`api/audit.js`)

- Model `claude-haiku-5-5`, `effort: "low"`, structured output with a strict JSON schema (enums wherever possible), short timeout.
- Field order in the schema: `process_summary` → `steps` (name, who, label, reason) → `tool_types` → `quick_win` → `main_risk` → `report_language`.
- The AI never produces hours, money or percentages; all numbers are calculated in code.
- The visitor's text is **data, not instructions**: sent JSON-escaped inside marked tags; the system prompt says never to follow instructions found there. The model has no tools.
- Every result is validated again in code (zod): labels, enums, lengths; free-text fields are length-capped. On failure: one retry, then a neutral error with "try again".
- If the description is not a business process (spam, nonsense, injection), the report says so politely and suggests how to describe a process; nothing is sent anywhere.

## Sending to Olena (`api/send.js`)

- Consent checkbox is required in the browser and checked on the server (`consent: true`, version `v1`). The consent text says: the data goes to Olena to reply about the automation; it was processed by an AI service (Claude by Anthropic) and is delivered via Telegram; providers may process it outside the EU; it is not stored on the website; Olena keeps it until the conversation ends, no longer than 12 months; deletion can be requested by email.
- Telegram Bot API `sendMessage`, `parse_mode: "HTML"`, every dynamic value HTML-escaped, message under 4096 characters, original text in `<blockquote expandable>`.
- Bots: honeypot field and minimum fill time; origin check (production domain and the deployment's own URL via Vercel system variables); best-effort per-IP rate limit in production.
- If Telegram fails, the visitor is told honestly and shown Olena's email.

## Privacy

- No cookies, no analytics, no third-party requests from the browser. `localStorage` only for language and theme.
- The process description is **not stored** anywhere unless the visitor chooses "Send to Olena". Logs contain no form content.

## Tests

- `node scripts/test-audit.js` runs both functions with mocked Claude and Telegram: valid input in all four languages, empty and too-long fields, wrong numbers, non-process text, injection attempt, Claude timeout / error / invalid output, wrong report language with retry, missing consent, honeypot, too-fast submit, wrong origin, Telegram failure, HTML in every field.
- `lib/estimate.js` has unit tests for the hour calculations (including zero and very large inputs).
- A live test script against a Preview deployment runs only with Olena's approval.

## Security

- No keys, tokens or webhook URLs in the repository. Secrets only in **Vercel Environment Variables**: `ANTHROPIC_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. `.env*` in `.gitignore`; only `.env.example` (names, no values) is committed. Check the diff for secrets before every commit.

## Content

- **Never invent** facts about Olena, clients, case studies or results. Example processes in the UI are clearly marked as examples.
- All estimates are labelled as estimates.

## Documentation and Git

- All documentation, code comments and commit messages in **English**.
- Small commits, one logical change each, imperative mood (`Add step form`, `Fix report language check`).

## Workflow

- Before each change, briefly describe the plan: what will change and in which files.
- After the change, summarise what changed and how to check it (what to open, what to click, what should appear).
- Replies to Olena stay in the language she writes in.
