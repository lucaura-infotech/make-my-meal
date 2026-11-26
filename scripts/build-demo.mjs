// Builds a single-file demo (dist-demo/index.html) where the backend runs inside the browser
// using localStorage — handy for quick testing / sharing without a server.
import fs from "node:fs";
const rd = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const strip = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
const backend = [rd("lib/foods.js"), rd("lib/diet.js"), rd("lib/api.js")].map(strip).join("\n");
const shim = `
const _db = { get: async (k) => { try { return JSON.parse(localStorage.getItem("mmm_db_" + k)); } catch { return null; } },
              set: async (k, v) => { try { localStorage.setItem("mmm_db_" + k, JSON.stringify(v)); } catch {} } };
const _enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const _hash = async (pw) => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("mmm:" + pw)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); };
const _deps = { store: _db, hashPassword: _hash, verifyPassword: async (pw, h) => (await _hash(pw)) === h,
  signToken: async (p) => _enc(p), verifyToken: async (t) => { try { return JSON.parse(decodeURIComponent(escape(atob(t)))); } catch { return null; } } };
window.MMM_LOCAL_API = (m, p, b, h) => handle(m, p, b ? JSON.parse(JSON.stringify(b)) : {}, h, _deps);`;
let html = rd("public/index.html")
  .replace('<link rel="stylesheet" href="styles.css" />', `<style>${rd("public/styles.css")}</style>`)
  .replace('<link rel="icon" href="favicon.svg" type="image/svg+xml" />', `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(rd("public/favicon.svg"))}" />`)
  .replace('<script type="module" src="app.js"></script>', `<script type="module">\n{ // in-browser backend\n${backend}\n${shim}\n}\n${rd("public/app.js")}\n</script>`)
  .replace('<main id="app"', '<div style="background:#ffc94a;text-align:center;font-size:.85rem;padding:6px 12px;font-weight:600">Test build — accounts are saved only in this browser</div>\n  <main id="app"');
fs.mkdirSync(new URL("../dist-demo/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../dist-demo/index.html", import.meta.url), html);
console.log("Built dist-demo/index.html", (html.length / 1024).toFixed(0) + " KB");
