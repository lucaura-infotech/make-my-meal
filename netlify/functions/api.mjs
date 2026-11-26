// Netlify Function: the backend in production. Users are stored in Netlify Blobs.
// Set APP_SECRET in Netlify → Site configuration → Environment variables.
import { getStore } from "@netlify/blobs";
import { handle } from "../../lib/api.js";
import { makeAuth } from "../../lib/node-auth.js";

export default async (req) => {
  const blobs = getStore({ name: "mmm-users", consistency: "strong" });
  const store = {
    get: async (k) => (await blobs.get(encodeURIComponent(k), { type: "json" })) || null,
    set: async (k, v) => blobs.setJSON(encodeURIComponent(k), v),
  };
  const deps = { store, ...makeAuth(process.env.APP_SECRET || "please-set-APP_SECRET") };
  let body = {};
  if (req.method !== "GET") { try { body = await req.json(); } catch { /* empty */ } }
  const headers = Object.fromEntries(req.headers);
  const out = await handle(req.method, new URL(req.url).pathname, body, headers, deps);
  return Response.json(out.body, { status: out.status });
};

export const config = { path: "/api/*" };
