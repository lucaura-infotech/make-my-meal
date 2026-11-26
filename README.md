# Make My Meal 🥗

Personalised 7-day diet charts — by [Lucaura Infotech](https://lucaurainfotech.netlify.app/).

Register with your basics (gender, age, height, weight, goal, activity, diet type), then unlock more options: pregnancy / breastfeeding (by trimester), body-fat %, health conditions (diabetes, BP, thyroid, PCOS, cholesterol), allergies, cuisine and meals per day.

## Features
- BMI, BMR (Mifflin-St Jeor / Katch-McArdle), maintenance calories, daily target, macros, fibre and water
- Diet types: Vegetarian, Eggetarian, Non-veg, Vegan, Jain
- Safety guardrails: no deficit in pregnancy/breastfeeding, for under-18s or underweight users; calorie floors
- 7-day chart with portions & macros, "new meal ideas" shuffle, print / save as PDF
- Secure accounts: scrypt password hashing, signed tokens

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
2. Add environment variables: `MONGODB_URI` (Atlas connection string), `APP_SECRET` (any long random string), optional `MONGODB_DB`.
3. Deploy.

> General nutrition guidance only — not medical advice.
