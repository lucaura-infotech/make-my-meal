// Security + admin tests against a running local server started with a fresh data dir.
// Usage: node scripts/test-security.mjs [baseUrl]   (server's ADMIN_SETUP_KEY must be "local-setup-key")
const BASE = process.argv[2] || "http://localhost:8888";
const call = async (method, path, body, token, rawBody) => {
  const r = await fetch(BASE + path, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: rawBody ?? (body && JSON.stringify(body)) });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, body: json, text, headers: r.headers };
};
let fails = 0;
const check = (cond, msg) => { console.log(cond ? "✓" : "✗", msg); if (!cond) fails++; };

const email = `sec${Date.now()}@example.com`;
const base = { email, password: "secret1", name: "Sec Tester", gender: "male", age: 30, height: 175, weight: 75, goal: "maintain", activity: "light", dietType: "veg" };
let r = await call("POST", "/api/register", base);
check(r.status === 201, "register normal user");
const userToken = r.body.token;

console.log("\n— Injection —");
r = await call("POST", "/api/login", { email: { $ne: "" }, password: { $ne: "" } });
check(r.status === 401, `NoSQL operator injection in login rejected (${r.status})`);
r = await call("POST", "/api/login", { email, password: { $gt: "" } });
check(r.status === 401, "operator object as password rejected");
r = await call("POST", "/api/register", { ...base, email: "p1@x.com", goal: "constructor" });
check(r.status === 400, "prototype key 'constructor' as goal rejected");
r = await call("POST", "/api/register", { ...base, email: "p2@x.com", dietType: "__proto__" });
check(r.status === 400, "'__proto__' as diet type rejected");
r = await call("POST", "/api/register", { ...base, email: "x@x.com", name: '<img src=x onerror=alert(1)>Hacker' });
check(r.status === 201 && !/[<>]/.test(r.body.user.name), `HTML tags stripped from name → "${r.body?.user?.name}"`);
r = await call("POST", "/api/register", { ...base, email: "<script>@x.com" });
check(r.status === 400, "HTML in email rejected");
r = await call("POST", "/api/register", { ...base, email: ["a@b.com"] });
check(r.status === 400, "array as email rejected");
r = await call("POST", "/api/login", null, null, "{not json");
check(r.status === 401, "malformed JSON handled safely");
r = await call("POST", "/api/login", null, null, JSON.stringify({ email, password: "x".repeat(200 * 1024) }));
check(r.status === 413, "oversized request rejected (413)");
r = await call("PUT", "/api/profile", { conditions: ["diabetes", "hacked", { $set: 1 }], mealsPerDay: 99, bodyFat: 500 }, userToken);
check(r.status === 200 && JSON.stringify(r.body.user.conditions) === '["diabetes"]' && r.body.user.mealsPerDay === 5 && r.body.user.bodyFat === undefined, "junk profile values filtered out");

console.log("\n— Tokens & roles —");
r = await call("GET", "/api/admin/users", null, userToken);
check(r.status === 401, "normal user token cannot open admin API");
const [data, sig] = userToken.split(".");
const forged = Buffer.from(JSON.stringify({ role: "admin", v: 1, exp: Date.now() + 1e9 })).toString("base64url") + "." + sig;
r = await call("GET", "/api/admin/stats", null, forged);
check(r.status === 401, "forged admin token rejected");
r = await call("GET", "/api/me", null, data + ".AAAA");
check(r.status === 401, "tampered signature rejected");
r = await call("GET", "/api/admin/stats");
check(r.status === 401, "admin API without token rejected");

console.log("\n— Brute force lockout —");
for (let i = 0; i < 5; i++) await call("POST", "/api/login", { email, password: "wrong" + i });
r = await call("POST", "/api/login", { email, password: "secret1" });
check(r.status === 429 && /Try again in/.test(r.body.error), "account locked after 5 wrong passwords, even correct one refused");

console.log("\n— Admin setup —");
r = await call("GET", "/api/admin/status");
check(r.status === 200 && r.body.configured === false, "admin not configured yet");
r = await call("POST", "/api/admin/setup", { setupKey: "guess", password: "Strong#Pass123" });
check(r.status === 403, "setup with wrong key refused");
r = await call("POST", "/api/admin/setup", { setupKey: "local-setup-key", password: "weakpass" });
check(r.status === 400, `weak admin password refused ("${r.body.error}")`);
r = await call("POST", "/api/admin/setup", { setupKey: "local-setup-key", password: "Strong#Pass123" });
check(r.status === 201 && r.body.token, "admin created with setup key + strong password");
r = await call("POST", "/api/admin/setup", { setupKey: "local-setup-key", password: "Another#Pass999" });
check(r.status === 409, "setup can't be run twice (no admin takeover)");

console.log("\n— Admin login & data —");
r = await call("POST", "/api/admin/login", { username: "admin", password: "Strong#Pass123" });
check(r.status === 401, "wrong username refused");
r = await call("POST", "/api/admin/login", { username: "Administrator", password: "Strong#Pass123" });
check(r.status === 200, "admin login works");
let adminToken = r.body.token;
r = await call("GET", "/api/me", null, adminToken);
check(r.status === 401, "admin token cannot impersonate a user");
r = await call("GET", "/api/admin/stats", null, adminToken);
check(r.status === 200 && r.body.totals.users >= 2 && r.body.signups.length === 30, `stats: ${r.body.totals.users} users, ${r.body.totals.failedLogins7} failed logins this week`);
r = await call("GET", "/api/admin/users?search=sec", null, adminToken);
check(r.status === 200 && r.body.users.some((u) => u.email === email), "user search works");
r = await call("GET", "/api/admin/users", null, adminToken);
check(!r.text.includes("passwordHash") && !/[0-9a-f]{32}:[0-9a-f]{64}/.test(r.text), "no password hashes in admin user list");
r = await call("GET", "/api/admin/users?search[$ne]=x", null, adminToken);
check(r.status === 200, "operator in search query is harmless");
r = await call("GET", `/api/admin/users/${encodeURIComponent(email)}`, null, adminToken);
check(r.status === 200 && r.body.user.locked && r.body.events.some((e) => e.type === "account_locked") && !r.text.includes("passwordHash"), "user detail shows lock status + activity, no hash");
r = await call("GET", "/api/admin/activity?type=login_failed", null, adminToken);
check(r.status === 200 && r.body.events.length >= 5 && r.body.events.every((e) => e.type === "login_failed"), `activity filter: ${r.body.events.length} failed logins logged`);

console.log("\n— Admin password change —");
r = await call("POST", "/api/admin/password", { current: "nope", password: "Newer#Pass456" }, adminToken);
check(r.status === 400, "wrong current password refused");
r = await call("POST", "/api/admin/password", { current: "Strong#Pass123", password: "Newer#Pass456" }, adminToken);
check(r.status === 200 && r.body.token, "password changed");
const newToken = r.body.token;
r = await call("GET", "/api/admin/stats", null, adminToken);
check(r.status === 401, "old admin sessions are signed out");
r = await call("GET", "/api/admin/stats", null, newToken);
check(r.status === 200, "new session works");
r = await call("POST", "/api/admin/login", { username: "administrator", password: "Strong#Pass123" });
check(r.status === 401, "old password no longer works");

console.log("\n— Admin lockout —");
for (let i = 0; i < 5; i++) await call("POST", "/api/admin/login", { username: "administrator", password: "bad" + i });
r = await call("POST", "/api/admin/login", { username: "administrator", password: "Newer#Pass456" });
check(r.status === 429, "admin locked after 5 wrong passwords");

console.log("\n— Admin password reset —");
r = await call("POST", "/api/admin/reset", { setupKey: "wrong", password: "Reset#Pass789" });
check(r.status === 403, "reset with wrong setup key refused");
r = await call("POST", "/api/admin/reset", { setupKey: "local-setup-key", password: "weak" });
check(r.status === 400, "reset still needs a strong password");
r = await call("POST", "/api/admin/reset", { setupKey: "local-setup-key", password: "Reset#Pass789" });
check(r.status === 200 && r.body.token, "reset with correct key works (and clears the admin lock)");
r = await call("GET", "/api/admin/stats", null, newToken);
check(r.status === 401, "sessions from before the reset are signed out");
r = await call("POST", "/api/admin/login", { username: "administrator", password: "Reset#Pass789" });
check(r.status === 200, "can log in with the new password");
for (let i = 0; i < 5; i++) await call("POST", "/api/admin/reset", { setupKey: "guess" + i, password: "Reset#Pass000" });
r = await call("POST", "/api/admin/reset", { setupKey: "local-setup-key", password: "Reset#Pass000" });
check(r.status === 429, "5 wrong setup keys lock the reset for 15 minutes");

console.log("\n— Web server —");
for (const p of ["/..%2fdata/users.json", "/%2e%2e/data/users.json", "/../server.js", "/lib/api.js"]) {
  r = await call("GET", p);
  check(!r.text.includes("passwordHash") && !r.text.includes("import ") && r.text.includes("<!DOCTYPE html>"), `path ${p} can't read server files`);
}
r = await call("GET", "/");
check(/default-src 'self'/.test(r.headers.get("content-security-policy") || "") && r.headers.get("x-frame-options") === "DENY", "security headers sent (CSP, no framing)");

console.log(fails ? `\n${fails} SECURITY TEST(S) FAILED` : "\nAll security tests passed");
process.exitCode = fails ? 1 : 0;
