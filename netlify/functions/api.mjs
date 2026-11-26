// Netlify Function: the backend in production. Users are stored in MongoDB.
// Netlify → Site configuration → Environment variables:
//   MONGODB_URI  = your MongoDB Atlas connection string
//   APP_SECRET   = any long random string (signs login tokens)
//   MONGODB_DB   = optional database name (default "makemymeal")
import { handle } from "../../lib/api.js";
import { makeAuth } from "../../lib/node-auth.js";
import { mongoStore } from "../../lib/store-mongo.js";

export default async (req) => {
  if (!process.env.MONGODB_URI || !process.env.APP_SECRET) {
    return Response.json({ error: "Server is not configured yet (MONGODB_URI / APP_SECRET missing)." }, { status: 500 });
  }
  const deps = { store: mongoStore(process.env.MONGODB_URI, process.env.MONGODB_DB), ...makeAuth(process.env.APP_SECRET) };
  let body = {};
  if (req.method !== "GET") { try { body = await req.json(); } catch { /* empty */ } }
  const out = await handle(req.method, new URL(req.url).pathname, body, Object.fromEntries(req.headers), deps);
  return Response.json(out.body, { status: out.status });
};

export const config = { path: "/api/*" };
