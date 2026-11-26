// Make My Meal — API handlers shared by the local server, Netlify Functions and the demo build.
//
// deps = {
//   store: { get(key), set(key, value), listUsers(), logEvent(event), listEvents({ email, type, limit }) },
//   hashPassword, verifyPassword, signToken(payload, ttlMs), verifyToken, adminSetupKey
// }
//
// Security notes
// - Every input is coerced to a plain string/number before use, so query-operator injection
//   (e.g. {"email": {"$ne": ""}}) is impossible: the database only ever receives string ids.
// - Enum fields are checked with Object.hasOwn against allow-lists (no prototype tricks).
// - Passwords: scrypt hashes, length-capped; accounts lock for 15 min after 5 failed logins.
// - Tokens are HMAC-signed; admin tokens carry role + version and expire after 8 h.
// - Password hashes are never returned to the browser.
import { validateBasics, buildPlan, GOALS, ACTIVITY, DIET_TYPES, CONDITIONS, ALLERGIES, CUISINES } from "./diet.js";

const ok = (body, status = 200) => ({ status, body });
const fail = (status, error) => ({ status, body: { error } });

export const ADMIN_USERNAME = "administrator";
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const ADMIN_TTL = 8 * 60 * 60 * 1000;

const has = (obj, k) => typeof k === "string" && Object.hasOwn(obj, k);
const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : typeof v === "number" ? String(v) : "");
const num = (v) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : undefined);
const normEmail = (v) => str(v, 254).toLowerCase();
const isEmail = (e) => /^[^\s@<>"'`]+@[^\s@<>"'`]+\.[^\s@<>"'`]+$/.test(e);
const keyFor = (email) => `user:${normEmail(email)}`;
const ADMIN_KEY = `admin:${ADMIN_USERNAME}`;

// constant-time string compare (pure JS so it also runs in the browser demo)
function safeEqual(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function passwordProblem(pw, strong) {
  if (typeof pw !== "string") return "Please enter a password.";
  if (pw.length > 128) return "Password is too long (max 128 characters).";
  if (!strong) return pw.length < 6 ? "Password must be at least 6 characters." : null;
  if (pw.length < 10) return "Admin password must be at least 10 characters.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw) || !/[^a-z0-9]/i.test(pw)) return "Use letters, numbers and at least one symbol (e.g. ! @ #).";
  return null;
}

const BASIC = ["name", "gender", "age", "height", "weight", "goal", "activity", "dietType"];
const EXTRA = ["bodyFat", "pregnancy", "trimester", "conditions", "allergies", "cuisine", "mealsPerDay"];
const ENUMS = { gender: { male: 1, female: 1 }, goal: GOALS, activity: ACTIVITY, dietType: DIET_TYPES, cuisine: CUISINES, pregnancy: { no: 1, pregnant: 1, breastfeeding: 1 } };
const NUMS = ["age", "height", "weight", "bodyFat", "trimester", "mealsPerDay"];

function clean(input, fields) {
  const out = {};
  for (const f of fields) {
    const v = input[f];
    if (v === undefined) continue;
    if (NUMS.includes(f)) { const n = num(v); if (n !== undefined && Number.isFinite(n)) out[f] = n; else if (f === "bodyFat" && (v === "" || v === null)) out[f] = null; }
    else if (f === "name") out.name = str(v, 60).replace(/[<>]/g, "");
    else if (f === "conditions" || f === "allergies") {
      const list = f === "conditions" ? CONDITIONS : ALLERGIES;
      out[f] = [...new Set([].concat(v).filter((c) => has(list, c)))];
    } else if (ENUMS[f]) { if (has(ENUMS[f], v)) out[f] = v; }
  }
  if (out.bodyFat !== undefined && out.bodyFat !== null && !(out.bodyFat >= 3 && out.bodyFat <= 60)) out.bodyFat = null;
  if (out.mealsPerDay !== undefined && ![3, 4, 5, 6].includes(out.mealsPerDay)) out.mealsPerDay = 5;
  return out;
}

const publicUser = (u) => { const { passwordHash, failedLogins, lockUntil, ...rest } = u; return rest; };

function clientInfo(headers) {
  const ip = str(headers["x-nf-client-connection-ip"] || String(headers["x-forwarded-for"] || "").split(",")[0] || headers["x-real-ip"] || "", 64);
  return { ip: ip || undefined, ua: str(headers["user-agent"], 160) || undefined };
}

async function log(deps, headers, type, email, extra = {}) {
  try { await deps.store.logEvent?.({ type, email: email || undefined, at: new Date().toISOString(), ...clientInfo(headers), ...extra }); }
  catch (e) { console.error("log failed", e); }
}

function bearer(headers) {
  const h = String(headers.authorization || headers.Authorization || "");
  return h.startsWith("Bearer ") ? h.slice(7, 2048) : "";
}

async function auth(headers, deps) {
  const p = await deps.verifyToken(bearer(headers));
  if (!p || p.role || typeof p.email !== "string") return null; // admin tokens can't act as users
  return deps.store.get(keyFor(p.email));
}

async function adminAuth(headers, deps) {
  const p = await deps.verifyToken(bearer(headers));
  if (!p || p.role !== "admin") return null;
  const admin = await deps.store.get(ADMIN_KEY);
  if (!admin || p.v !== admin.tokenVersion) return null; // logged out everywhere after password change
  return admin;
}

// login with lockout — shared by users and admin
async function checkLogin(record, password, key, deps) {
  if (!record) { await deps.verifyPassword("x", "00:00"); return { ok: false }; } // similar timing for unknown accounts
  if (record.lockUntil && Date.parse(record.lockUntil) > Date.now()) {
    const mins = Math.ceil((Date.parse(record.lockUntil) - Date.now()) / 60000);
    return { ok: false, locked: true, msg: `Too many wrong attempts. Try again in ${mins} minute${mins > 1 ? "s" : ""}.` };
  }
  const good = typeof password === "string" && password.length <= 128 && (await deps.verifyPassword(password, record.passwordHash));
  if (good) {
    record.failedLogins = 0; delete record.lockUntil;
    record.lastLoginAt = new Date().toISOString();
    record.loginCount = (record.loginCount || 0) + 1;
  } else {
    record.failedLogins = (record.failedLogins || 0) + 1;
    if (record.failedLogins >= MAX_FAILS) { record.lockUntil = new Date(Date.now() + LOCK_MS).toISOString(); record.failedLogins = 0; }
  }
  await deps.store.set(key, record);
  return { ok: good, lockedNow: !good && !!record.lockUntil };
}

// ---------- admin reports ----------
function summarize(u) {
  const T = u.plan?.targets || {};
  return {
    email: u.email, name: u.name, gender: u.gender, age: u.age, height: u.height, weight: u.weight,
    bmi: T.bmi, bmiCategory: T.bmiCategory, calories: T.calories, goal: u.goal, dietType: u.dietType,
    pregnancy: u.pregnancy, conditions: u.conditions || [], allergies: u.allergies || [], cuisine: u.cuisine,
    detailsCompleted: !!u.detailsCompleted, createdAt: u.createdAt, updatedAt: u.updatedAt,
    lastLoginAt: u.lastLoginAt, loginCount: u.loginCount || 0, locked: !!(u.lockUntil && Date.parse(u.lockUntil) > Date.now()),
  };
}

function buildStats(users, events) {
  const now = Date.now(), day = 864e5;
  const count = (fn) => users.reduce((m, u) => { const k = fn(u); if (k) m[k] = (m[k] || 0) + 1; return m; }, {});
  const signups = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * day); const key = d.toISOString().slice(0, 10);
    return { date: key, count: users.filter((u) => String(u.createdAt).slice(0, 10) === key).length };
  });
  const within = (iso, days) => iso && now - Date.parse(iso) <= days * day;
  const bmis = users.map((u) => u.bmi).filter(Number.isFinite);
  const conditions = {};
  users.forEach((u) => u.conditions.forEach((c) => (conditions[c] = (conditions[c] || 0) + 1)));
  return {
    totals: {
      users: users.length,
      new7: users.filter((u) => within(u.createdAt, 7)).length,
      new30: users.filter((u) => within(u.createdAt, 30)).length,
      active7: users.filter((u) => within(u.lastLoginAt || u.createdAt, 7)).length,
      detailsCompleted: users.filter((u) => u.detailsCompleted).length,
      pregnant: users.filter((u) => u.pregnancy === "pregnant").length,
      breastfeeding: users.filter((u) => u.pregnancy === "breastfeeding").length,
      avgBmi: bmis.length ? Math.round((bmis.reduce((a, b) => a + b, 0) / bmis.length) * 10) / 10 : null,
      failedLogins7: events.filter((e) => e.type === "login_failed" && within(e.at, 7)).length,
    },
    signups,
    byDiet: count((u) => u.dietType), byGoal: count((u) => u.goal), byGender: count((u) => u.gender),
    byBmi: count((u) => u.bmiCategory), byCuisine: count((u) => u.cuisine || "any"), byConditions: conditions,
    labels: { diet: DIET_TYPES, goal: GOALS, conditions: CONDITIONS, cuisine: CUISINES },
  };
}

// ---------- router ----------
export async function handle(method, path, body, headers, deps, query = {}) {
  try {
    path = String(path).split("?")[0].replace(/^\/(\.netlify\/functions\/api|api)/, "") || "/";
    if (body === null || typeof body !== "object" || Array.isArray(body)) body = {};
    headers = headers || {};

    if (method === "GET" && path === "/health") return ok({ ok: true });
    if (method === "GET" && path === "/options") return ok({ GOALS, ACTIVITY, DIET_TYPES, CONDITIONS, ALLERGIES, CUISINES });

    if (path.startsWith("/admin")) return await handleAdmin(method, path.slice(6) || "/", body, headers, deps, query);

    if (method === "POST" && path === "/register") {
      const email = normEmail(body.email);
      if (!isEmail(email)) return fail(400, "Please enter a valid email.");
      const pwErr = passwordProblem(body.password, false);
      if (pwErr) return fail(400, pwErr);
      const basics = clean(body, BASIC);
      const errs = validateBasics(basics);
      if (errs.length) return fail(400, errs[0]);
      if (await deps.store.get(keyFor(email))) return fail(409, "An account with this email already exists. Please log in.");
      const now = new Date().toISOString();
      const user = {
        email, ...basics,
        pregnancy: "no", conditions: [], allergies: [], cuisine: "any", mealsPerDay: 5,
        detailsCompleted: false, seed: 1,
        passwordHash: await deps.hashPassword(body.password),
        createdAt: now, lastLoginAt: now, loginCount: 1,
      };
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(email), user);
      await log(deps, headers, "register", email);
      return ok({ token: await deps.signToken({ email }), user: publicUser(user) }, 201);
    }

    if (method === "POST" && path === "/login") {
      const email = normEmail(body.email);
      const user = isEmail(email) ? await deps.store.get(keyFor(email)) : null;
      const r = await checkLogin(user, body.password, keyFor(email), deps);
      if (!r.ok) {
        await log(deps, headers, r.locked ? "login_blocked" : "login_failed", user ? email : undefined, user ? {} : { note: "unknown email" });
        if (r.lockedNow) await log(deps, headers, "account_locked", email);
        return fail(r.locked ? 429 : 401, r.msg || "Wrong email or password.");
      }
      await log(deps, headers, "login", email);
      return ok({ token: await deps.signToken({ email: user.email }), user: publicUser(user) });
    }

    const user = await auth(headers, deps);
    if (!user) return fail(401, "Please log in again.");

    if (method === "GET" && path === "/me") return ok({ user: publicUser(user) });

    if (method === "PUT" && path === "/profile") {
      const changes = clean(body, [...BASIC, ...EXTRA]);
      const next = { ...user, ...changes };
      if (next.bodyFat === null) delete next.bodyFat;
      if (next.gender !== "female") { next.pregnancy = "no"; delete next.trimester; }
      if (next.pregnancy !== "pregnant") delete next.trimester;
      else if (![1, 2, 3].includes(next.trimester)) next.trimester = 1;
      const errs = validateBasics(next);
      if (errs.length) return fail(400, errs[0]);
      if (body.detailsCompleted === true) next.detailsCompleted = true;
      next.updatedAt = new Date().toISOString();
      next.plan = buildPlan(next, next.seed);
      await deps.store.set(keyFor(user.email), next);
      await log(deps, headers, "profile_update", user.email, { fields: Object.keys(changes).join(", ") });
      return ok({ user: publicUser(next) });
    }

    if (method === "POST" && path === "/plan/regenerate") {
      user.seed = (Number(user.seed) || 1) + 1;
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(user.email), user);
      await log(deps, headers, "plan_regenerate", user.email);
      return ok({ user: publicUser(user) });
    }

    return fail(404, "Not found");
  } catch (e) {
    console.error(e);
    return fail(500, "Something went wrong. Please try again.");
  }
}

async function handleAdmin(method, path, body, headers, deps, query) {
  if (method === "GET" && path === "/status") return ok({ configured: !!(await deps.store.get(ADMIN_KEY)), username: ADMIN_USERNAME });

  // one-time setup: needs the ADMIN_SETUP_KEY from the server's environment
  if (method === "POST" && path === "/setup") {
    if (await deps.store.get(ADMIN_KEY)) return fail(409, "Admin is already set up. Please log in.");
    if (!deps.adminSetupKey || !safeEqual(str(body.setupKey, 200), deps.adminSetupKey)) {
      await log(deps, headers, "admin_setup_failed");
      return fail(403, "Setup key is not correct.");
    }
    const pwErr = passwordProblem(body.password, true);
    if (pwErr) return fail(400, pwErr);
    const admin = { username: ADMIN_USERNAME, passwordHash: await deps.hashPassword(body.password), tokenVersion: 1, createdAt: new Date().toISOString(), lastLoginAt: new Date().toISOString() };
    await deps.store.set(ADMIN_KEY, admin);
    await log(deps, headers, "admin_setup");
    return ok({ token: await deps.signToken({ role: "admin", v: 1 }, ADMIN_TTL) }, 201);
  }

  if (method === "POST" && path === "/login") {
    const username = str(body.username, 64).toLowerCase();
    const admin = username === ADMIN_USERNAME ? await deps.store.get(ADMIN_KEY) : null;
    const r = await checkLogin(admin, body.password, ADMIN_KEY, deps);
    if (!r.ok) {
      await log(deps, headers, r.locked ? "admin_login_blocked" : "admin_login_failed", undefined, { note: username === ADMIN_USERNAME ? "" : "wrong username" });
      return fail(r.locked ? 429 : 401, r.msg || "Wrong username or password.");
    }
    await log(deps, headers, "admin_login");
    return ok({ token: await deps.signToken({ role: "admin", v: admin.tokenVersion }, ADMIN_TTL) });
  }

  const admin = await adminAuth(headers, deps);
  if (!admin) return fail(401, "Admin session expired. Please log in again.");

  if (method === "POST" && path === "/password") {
    if (!(await deps.verifyPassword(typeof body.current === "string" ? body.current : "", admin.passwordHash))) return fail(400, "Current password is wrong.");
    const pwErr = passwordProblem(body.password, true);
    if (pwErr) return fail(400, pwErr);
    if (body.password === body.current) return fail(400, "New password must be different.");
    admin.passwordHash = await deps.hashPassword(body.password);
    admin.tokenVersion = (admin.tokenVersion || 1) + 1; // signs out all other admin sessions
    admin.passwordChangedAt = new Date().toISOString();
    await deps.store.set(ADMIN_KEY, admin);
    await log(deps, headers, "admin_password_changed");
    return ok({ token: await deps.signToken({ role: "admin", v: admin.tokenVersion }, ADMIN_TTL) });
  }

  if (method === "GET" && path === "/me") return ok({ username: ADMIN_USERNAME, lastLoginAt: admin.lastLoginAt, passwordChangedAt: admin.passwordChangedAt });

  if (method === "GET" && path === "/stats") {
    const users = (await deps.store.listUsers()).map(summarize);
    const events = await deps.store.listEvents({ limit: 2000 });
    return ok(buildStats(users, events));
  }

  if (method === "GET" && path === "/users") {
    const q = str(query.search, 100).toLowerCase();
    let users = (await deps.store.listUsers()).map(summarize);
    if (q) users = users.filter((u) => String(u.email).includes(q) || String(u.name || "").toLowerCase().includes(q));
    users.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return ok({ users, total: users.length });
  }

  const m = path.match(/^\/users\/([^/]+)$/);
  if (method === "GET" && m) {
    let email; try { email = normEmail(decodeURIComponent(m[1])); } catch { return fail(400, "Bad email."); }
    const user = isEmail(email) ? await deps.store.get(keyFor(email)) : null;
    if (!user) return fail(404, "User not found.");
    const events = await deps.store.listEvents({ email, limit: 100 });
    return ok({ user: { ...publicUser(user), ...summarize(user) }, events });
  }

  if (method === "GET" && path === "/activity") {
    const type = str(query.type, 40);
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));
    return ok({ events: await deps.store.listEvents({ type: /^[a-z_]+$/.test(type) ? type : undefined, limit }) });
  }

  return fail(404, "Not found");
}

