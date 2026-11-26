// Netlify Function: the backend in production. Data is stored in MongoDB.
// Netlify → Project configuration → Environment variables:
//   MONGODB_URI      = MongoDB Atlas connection string
//   APP_SECRET       = long random string (signs login tokens)
//   ADMIN_SETUP_KEY  = one-time key used to create the administrator password at /#/admin
//   MONGODB_DB       = optional database name (default "makemymeal")
import { handle } from "../../lib/api.js";
import { makeAuth } from "../../lib/node-auth.js";
import { mongoStore } from "../../lib/store-mongo.js";

const MAX_BODY = 100 * 1024;
const json = (body, status) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export default async (req) => {
  if (!process.env.MONGODB_URI || !process.env.APP_SECRET) {
    return json({ error: "Server is not configured yet (MONGODB_URI / APP_SECRET missing)." }, 500);
  }
  const deps = {
    store: mongoStore(process.env.MONGODB_URI, process.env.MONGODB_DB),
    ...makeAuth(process.env.APP_SECRET),
    adminSetupKey: process.env.ADMIN_SETUP_KEY,
  };
  let body = {};
  if (req.method !== "GET") {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "Request too large." }, 413);
    try { body = raw ? JSON.parse(raw) : {}; } catch { /* treated as empty */ }
  }
  const url = new URL(req.url);
  const out = await handle(req.method, url.pathname, body, Object.fromEntries(req.headers), deps, Object.fromEntries(url.searchParams));
  return json(out.body, out.status);
};

export const config = { path: "/api/*" };
