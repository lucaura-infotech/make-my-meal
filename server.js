// Local development server: serves /public and the /api routes.
// Storage: MongoDB when MONGODB_URI is set (run `npm install` first), otherwise data/*.json files.
// Run: npm start      Admin panel: http://localhost:8888/admin
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handle } from "./lib/api.js";
import { makeAuth } from "./lib/node-auth.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const PORT = Number(process.env.PORT) || 8888;
const MAX_BODY = 100 * 1024;

function fileStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), "utf8")); } catch { return d; } };
  const save = (f, v) => fs.writeFileSync(path.join(DATA_DIR, f), JSON.stringify(v, null, 2));
  const db = load("users.json", {});
  let events = load("events.json", []);
  return {
    get: async (k) => (Object.hasOwn(db, k) ? structuredClone(db[k]) : null),
    set: async (k, v) => { db[k] = structuredClone(v); save("users.json", db); },
    del: async (k) => { delete db[k]; save("users.json", db); },
    listUsers: async () => Object.entries(db).filter(([k]) => k.startsWith("user:")).map(([, u]) => {
      const { passwordHash, ...rest } = u; return { ...rest, plan: { targets: u.plan?.targets } };
    }),
    logEvent: async (e) => { events.unshift(e); events = events.slice(0, 5000); save("events.json", events); },
    listEvents: async ({ email, type, limit = 200 } = {}) =>
      events.filter((e) => (!email || e.email === email) && (!type || e.type === type)).slice(0, limit),
  };
}

let store;
if (process.env.MONGODB_URI) {
  const { mongoStore } = await import("./lib/store-mongo.js");
  store = mongoStore(process.env.MONGODB_URI, process.env.MONGODB_DB);
  console.log("Storage: MongoDB");
} else {
  store = fileStore();
  console.log("Storage: data/*.json (set MONGODB_URI to use MongoDB)");
}
const deps = {
  store,
  ...makeAuth(process.env.APP_SECRET || "local-dev-secret-change-me"),
  adminSetupKey: process.env.ADMIN_SETUP_KEY || "local-setup-key",
};

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const SECURITY = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) {
    let raw = "", size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) {
        res.writeHead(413, { "Content-Type": "application/json", Connection: "close", ...SECURITY });
        res.end('{"error":"Request too large."}');
        return req.destroy();
      }
      raw += chunk;
    }
    let body = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { /* treated as empty */ }
    const headers = { ...req.headers, "x-nf-client-connection-ip": req.socket.remoteAddress }; // don't trust client-sent IP headers
    delete headers["x-forwarded-for"];
    const out = await handle(req.method, url.pathname, body, headers, deps, Object.fromEntries(url.searchParams));
    res.writeHead(out.status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...SECURITY });
    return res.end(JSON.stringify(out.body));
  }
  let file = path.join(PUBLIC, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
  if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, "index.html");
  const extra = /^\/admin(\/|$)/.test(url.pathname) ? { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" } : {};
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || (file.endsWith(".txt") ? "text/plain" : "application/octet-stream"), ...SECURITY, ...extra });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Make My Meal running → http://localhost:${PORT}  (admin: /admin)`));
