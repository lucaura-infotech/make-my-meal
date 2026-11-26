# Make My Meal 🥗

Personalised 7-day diet charts — by [Lucaura Infotech](https://lucaurainfotech.netlify.app/).

Register with your basics (gender, age, height, weight, goal, activity, diet type), then unlock more options: pregnancy / breastfeeding (by trimester), body-fat %, health conditions (diabetes, BP, thyroid, PCOS, cholesterol), allergies, cuisine and meals per day.

## Features
- BMI, BMR (Mifflin-St Jeor / Katch-McArdle), maintenance calories, daily target, macros, fibre and water
- Diet types: Vegetarian, Eggetarian, Non-veg, Vegan, Jain
- Safety guardrails: no deficit in pregnancy/breastfeeding, for under-18s or underweight users; calorie floors
- 7-day chart with portions & macros, "new meal ideas" shuffle, print / save as PDF
- Secure accounts: scrypt password hashing, signed tokens

## v1.2 additions
- **Step 3 questions:** target weight & date (safe pace + finish date), workout time & type (pre/post-workout meals), wake/sleep time & night shift (meal times follow your day), foods you dislike, budget, where you eat, tea/coffee (calories counted), fasting (Navratri, Ekadashi, Jain, Ramzan, 16:8), more conditions (acidity, fatty liver, uric acid, anaemia, kidney, menopause), medicines, water, sleep, smoking, alcohol
- **Dashboard:** swap any meal, recipe for every meal, weekly weigh-in with progress chart, grocery list (tick off, WhatsApp share), daily check-in with water tracker and streak, fasting-day menu, tiffin / hostel / eating-out guide, WhatsApp share of a day's plan, reminder preferences (sending to be connected)
- **Languages:** English, Hindi, Gujarati (dish names, recipes and coach tips stay in English)
- `npm test` also runs `scripts/test-features.mjs`

## Calorie pace chart
While signing up (and on the dashboard), users see a calculator-style table of daily calories and choose a pace:
maintain · mild loss 0.25 kg/wk · loss 0.5 kg/wk · extreme loss 1 kg/wk · mild gain · gain · fast gain.
Extreme loss is only offered to adults with BMI ≥ 25 (never during pregnancy/breastfeeding or with kidney issues), and calories never go below 1,200 (women) / 1,500 (men).
Optional **zigzag calorie cycling** keeps the weekly total but eats at maintenance on Saturday and Sunday.

## Admin panel
Open `/admin` (e.g. `makemymeal.netlify.app/admin`) — it isn't linked anywhere on the public site and is hidden from search engines. Username: `administrator`.
- **First visit:** enter the `ADMIN_SETUP_KEY` (from the server environment) and choose a strong password (10+ chars, letters, numbers, a symbol).
- **Overview:** total/new/active users, sign-ups chart, diet/goal/BMI/gender/condition/cuisine breakdowns, latest activity
- **Users:** search, full profile, health details, current plan, 7-day meals, login history, CSV export
- **Activity:** registrations, logins, failed/blocked logins, profile changes, admin actions (kept 180 days)
- **Settings:** change admin password (signs out every other admin session)

## Security
- Inputs are type-checked and enum values matched against allow-lists, so NoSQL operator injection and prototype tricks are rejected; MongoDB only ever receives string ids
- scrypt password hashes; hashes never leave the server
- 5 wrong passwords: 15-minute lock (users and admin); every attempt logged with IP and device
- HMAC-signed tokens; admin tokens expire after 8 h, live in sessionStorage, and are revoked on password change
- One-time admin setup protected by `ADMIN_SETUP_KEY`
- Output escaped everywhere (no XSS); CSV export guards against formula injection
- Content-Security-Policy, HSTS, no framing, nosniff, request size limit
- `npm test` runs the functional and security test suites

## Stack
- Frontend: vanilla HTML/CSS/JS (`public/`)
- Backend: Node — shared logic in `lib/`, served by `server.js` locally and by a Netlify Function (`netlify/functions/api.mjs`) in production
- Database: MongoDB (`users` collection, one document per user, `_id` = email). Falls back to `data/users.json` locally when `MONGODB_URI` isn't set.

## Run locally
```bash
npm install
MONGODB_URI="mongodb+srv://..." npm start   # http://localhost:8888 with MongoDB
npm start                                   # or without MongoDB (uses data/users.json)
npm test             # end-to-end API tests (server must be running)
npm run build:demo   # single-file test build in dist-demo/
```

## Deploy to Netlify
1. Connect this repo in Netlify (build settings come from `netlify.toml`).
2. Add environment variables: `MONGODB_URI` (Atlas connection string), `APP_SECRET` (long random string), `ADMIN_SETUP_KEY` (a private key you choose, used once to create the admin password), optional `MONGODB_DB`.
3. Deploy.

> General nutrition guidance only — not medical advice.
