// Builds a single-file demo (dist-demo/index.html) where the backend runs inside the browser
// using localStorage — handy for quick testing / sharing without a server.
import fs from "node:fs";
const rd = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const strip = (s) => s.replace(/^import [\s\S]*?from\s+["'][^"']+["'];?[ \t]*$/gm, "").replace(/^export \{[^}]*\};?[ \t]*$/gm, "").replace(/^export /gm, "");
const backend = [rd("lib/foods.js"), rd("lib/diet.js"), rd("lib/api.js")].map(strip).join("\n");
const shim = `
const _get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const _put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const _db = {
  get: async (k) => _get("mmm_db_" + k),
  set: async (k, v) => _put("mmm_db_" + k, v),
  del: async (k) => { try { localStorage.removeItem("mmm_db_" + k); } catch {} },
  listUsers: async () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("mmm_db_user:")) { const u = _get(k); delete u.passwordHash; out.push(u); } } } catch {} return out; },
  logEvent: async (e) => _put("mmm_events", [e, ...(_get("mmm_events") || [])].slice(0, 2000)),
  listEvents: async ({ email, type, limit = 200 } = {}) => (_get("mmm_events") || []).filter((e) => (!email || e.email === email) && (!type || e.type === type)).slice(0, limit),
};
const _enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const _hash = async (pw) => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("mmm:" + pw)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); };
const _deps = { store: _db, hashPassword: _hash, verifyPassword: async (pw, h) => (await _hash(pw)) === h, adminSetupKey: "demo-setup-key",
  signToken: async (p, ttl = 30 * 864e5) => _enc({ ...p, exp: Date.now() + ttl }),
  verifyToken: async (t) => { try { const p = JSON.parse(decodeURIComponent(escape(atob(t)))); return p.exp > Date.now() ? p : null; } catch { return null; } } };
window.MMM_LOCAL_API = (m, p, b, h) => { const u = new URL(p, "https://demo.local"); return handle(m, u.pathname, b ? JSON.parse(JSON.stringify(b)) : {}, { ...h, "user-agent": navigator.userAgent }, _deps, Object.fromEntries(u.searchParams)); };`;
let html = rd("public/index.html")
  .replace('<link rel="stylesheet" href="/styles.css" />', `<style>${rd("public/styles.css")}</style>`)
  .replace('<link rel="icon" href="/favicon.svg" type="image/svg+xml" />', `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(rd("public/favicon.svg"))}" />`)
  .replace('<script type="module" src="/app.js"></script>', `<script type="module">\n{ // in-browser backend\n${backend}\n${shim}\n}\n${rd("public/app.js")}\n{ // admin panel\n${rd("public/admin.js")}\n}\n</script>`)
  .replace('<script type="module" src="/admin.js"></script>', "")
  .replace('<script src="/i18n.js" defer></script>', `<script>\n${rd("public/i18n.js")}\n</script>`)
  .replace('<a href="/#/" class="brand"', '<a href="#/" class="brand"')
  .replace('<main id="app"', '<div style="background:#ffc94a;text-align:center;font-size:.85rem;padding:6px 12px;font-weight:600">Test build — accounts are saved only in this browser</div>\n  <main id="app"');
fs.mkdirSync(new URL("../dist-demo/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../dist-demo/index.html", import.meta.url), html);
console.log("Built dist-demo/index.html", (html.length / 1024).toFixed(0) + " KB");
