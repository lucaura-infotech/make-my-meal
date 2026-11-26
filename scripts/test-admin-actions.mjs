// Admin per-user actions: deactivate / reactivate, reset password to date of birth, delete.
// Run against a server with fresh data (admin not set up yet) and ADMIN_SETUP_KEY = "local-setup-key".
const BASE = process.argv[2] || "http://localhost:8888";
const call = async (method, path, body, token) => {
  const r = await fetch(BASE + "/api" + path, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
let fails = 0;
const check = (c, m) => { console.log(c ? "✓" : "✗", m); if (!c) fails++; };
const base = { password: "secret1", name: "Asha Mehta", gender: "female", height: 160, weight: 70, goal: "lose", activity: "light", dietType: "veg" };

let r = await call("POST", "/admin/setup", { setupKey: "local-setup-key", password: "Admin#Pass123" });
const adm = r.body.token;
check(r.status === 201, "admin ready");

const email = `asha${Date.now()}@example.com`;
r = await call("POST", "/register", { ...base, email, dob: "1999-08-15" });
let tok = r.body.token;
check(r.status === 201 && r.body.user.dob === "1999-08-15" && r.body.user.age >= 26, `register with date of birth → age ${r.body.user?.age}`);
check((await call("POST", "/register", { ...base, email: "y@x.com", dob: "2020-01-01" })).status === 400, "under-13 date of birth refused");
check((await call("POST", "/register", { ...base, email: "z@x.com", dob: "1999-02-31" })).status === 400, "impossible date (31 Feb) refused");
r = await call("POST", "/register", { ...base, email: `old${Date.now()}@example.com`, age: 40 });
const noDobEmail = r.body.user.email;

console.log("\n— Deactivate —");
r = await call("POST", `/admin/users/${encodeURIComponent(email)}/deactivate`, {}, tok);
check(r.status === 401, "a normal user can't use admin actions");
r = await call("POST", `/admin/users/${encodeURIComponent(email)}/deactivate`, {}, adm);
check(r.status === 200 && r.body.user.deactivated, "admin deactivates user");
check((await call("GET", "/me", null, tok)).status === 401, "their open session stops working");
r = await call("POST", "/login", { email, password: "secret1" });
check(r.status === 403 && /deactivated/.test(r.body.error), "deactivated user can't log in (clear message)");
r = await call("POST", "/login", { email, password: "wrong" });
check(r.status === 401, "wrong password doesn't reveal the account is deactivated");
r = await call("GET", "/admin/users", null, adm);
check(r.body.users.find((u) => u.email === email)?.deactivated === true, "user list shows deactivated");
r = await call("POST", `/admin/users/${encodeURIComponent(email)}/activate`, {}, adm);
check(r.status === 200 && !r.body.user.deactivated, "admin reactivates user");
r = await call("POST", "/login", { email, password: "secret1" });
check(r.status === 200, "reactivated user can log in");
tok = r.body.token;

console.log("\n— Reset password to date of birth —");
for (let i = 0; i < 5; i++) await call("POST", "/login", { email, password: "nope" + i });
check((await call("POST", "/login", { email, password: "secret1" })).status === 429, "(user locked out first)");
r = await call("POST", `/admin/users/${encodeURIComponent(email)}/reset-password`, {}, adm);
check(r.status === 200 && r.body.format === "DDMMYYYY" && r.body.user.mustChangePassword, "admin resets password");
check((await call("GET", "/me", null, tok)).status === 401, "old session signed out");
check((await call("POST", "/login", { email, password: "secret1" })).status === 401, "old password no longer works");
r = await call("POST", "/login", { email, password: "15081999" });
check(r.status === 200 && r.body.user.mustChangePassword, "logs in with DOB 15081999 (lock cleared) and must change it");
tok = r.body.token;
check((await call("POST", "/password", { current: "15081999", password: "15081999x".slice(0, 8) }, tok)).status === 400, "new password can't be the date of birth");
check((await call("POST", "/password", { current: "wrong", password: "newpass1" }, tok)).status === 400, "current password must be right");
r = await call("POST", "/password", { current: "15081999", password: "newpass1" }, tok);
check(r.status === 200 && !r.body.user.mustChangePassword && r.body.token, "user sets a new password");
check((await call("GET", "/me", null, r.body.token)).status === 200, "new session works");
check((await call("POST", "/login", { email, password: "newpass1" })).status === 200, "new password works");
r = await call("POST", `/admin/users/${encodeURIComponent(noDobEmail)}/reset-password`, {}, adm);
check(r.status === 400 && /date of birth/.test(r.body.error), "can't reset a user with no date of birth on file");

console.log("\n— Delete —");
r = await call("DELETE", `/admin/users/${encodeURIComponent(email)}`, null, tok);
check(r.status === 401, "a normal user can't delete");
r = await call("DELETE", `/admin/users/${encodeURIComponent(email)}`, null, adm);
check(r.status === 200 && r.body.deleted, "admin deletes user");
check((await call("GET", `/admin/users/${encodeURIComponent(email)}`, null, adm)).status === 404, "user is gone");
check((await call("POST", "/login", { email, password: "newpass1" })).status === 401, "deleted user can't log in");
r = await call("GET", "/admin/activity", null, adm);
const types = r.body.events.map((e) => e.type);
check(["admin_user_deactivated", "admin_user_activated", "admin_user_password_reset", "admin_user_deleted", "login_deactivated", "password_changed"].every((t) => types.includes(t)), "every action is in the activity log");
check((await call("DELETE", `/admin/users/${encodeURIComponent("../admin:administrator")}`, null, adm)).status >= 400, "can't delete the admin account through the users route");
check((await call("POST", "/admin/login", { username: "administrator", password: "Admin#Pass123" })).status === 200, "admin account untouched");

console.log(fails ? `\n${fails} ADMIN ACTION TEST(S) FAILED` : "\nAll admin action tests passed");
process.exitCode = fails ? 1 : 0;
