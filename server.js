// Local development server: serves /public and the /api routes.
// Storage: MongoDB when MONGODB_URI is set (run `npm install` first), otherwise data/users.json.
// Run: npm start
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handle } from "./lib/api.js";
import { makeAuth } from "./lib/node-auth.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, "public");
const DATA = path.join(ROOT, "data", "users.json");
const PORT = Number(process.env.PORT) || 8888;

let store;
if (process.env.MONGODB_URI) {
  const { mongoStore } = await import("./lib/store-mongo.js");
  store = mongoStore(process.env.MONGODB_URI, process.env.MONGODB_DB);
  console.log("Storage: MongoDB");
} else {
  fs.mkdirSync(path.dirname(DATA), { recursive: true });
  const db = fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, "utf8")) : {};
  store = {
    get: async (k) => db[k] || null,
    set: async (k, v) => { db[k] = v; fs.writeFileSync(DATA, JSON.stringify(db, null, 2)); },
  };
  console.log("Storage: data/users.json (set MONGODB_URI to use MongoDB)");
}
const deps = { store, ...makeAuth(process.env.APP_SECRET || "local-dev-secret-change-me") };

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/api/")) {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    let body = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { /* ignore */ }
    const out = await handle(req.method, url.pathname, body, req.headers, deps);
    res.writeHead(out.status, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(out.body));
  }
  // lib/ is shared with the browser (diet engine) — serve it read-only
  let file = url.pathname.startsWith("/lib/") ? path.join(ROOT, url.pathname) : path.join(PUBLIC, url.pathname === "/" ? "index.html" : url.pathname);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, "index.html");
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Make My Meal running → http://localhost:${PORT}`));
