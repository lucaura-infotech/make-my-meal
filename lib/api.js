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
import {
  validateBasics, buildPlan, swapOptions, isSwapAllowed, calorieOptions, eatingPlacesOf, cuisinesOf, PACES,
  GOALS, ACTIVITY, DIET_TYPES, CONDITIONS, ALLERGIES, CUISINES, WORKOUT_TIMES, WORKOUT_TYPES, BUDGETS, EATING_PLACES, FASTING, SMOKING, ALCOHOL, DISLIKES,
} from "./diet.js";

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

const BASIC = ["name", "gender", "age", "dob", "height", "weight", "goal", "activity", "dietType"];
const EXTRA = [
  "bodyFat", "pregnancy", "trimester", "conditions", "allergies", "cuisine", "cuisines", "mealsPerDay",
  "targetWeight", "targetDate", "workoutTime", "workoutType", "wakeTime", "sleepTime", "nightShift", "dislikes", "dislikeOther",
  "budget", "eatingPlace", "eatingPlaces", "teaCups", "teaSugar", "fasting", "medicines", "waterNow", "sleepHours", "smoking", "alcohol",
  "pace", "zigzag",
];
const ENUMS = {
  gender: { male: 1, female: 1 }, goal: GOALS, activity: ACTIVITY, dietType: DIET_TYPES, cuisine: CUISINES, pregnancy: { no: 1, pregnant: 1, breastfeeding: 1 },
  workoutTime: WORKOUT_TIMES, workoutType: WORKOUT_TYPES, pace: PACES, budget: BUDGETS, eatingPlace: EATING_PLACES, fasting: FASTING, smoking: SMOKING, alcohol: ALCOHOL,
};
// numeric fields: [min, max, integer?]; values outside the range are dropped (null = "clear it")
const NUMS = {
  age: [13, 100], height: [120, 230], weight: [30, 250], bodyFat: [3, 60], trimester: [1, 3, true], mealsPerDay: [3, 6, true],
  targetWeight: [30, 250], teaCups: [0, 8, true], teaSugar: [0, 4], waterNow: [0, 20, true], sleepHours: [3, 12],
};
const NULLABLE = ["bodyFat", "targetWeight", "targetDate"];
const LISTS = { conditions: CONDITIONS, allergies: ALLERGIES, dislikes: DISLIKES, eatingPlaces: EATING_PLACES, cuisines: CUISINES };
const BOOLS = ["nightShift", "medicines", "zigzag"];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const today = () => new Date().toISOString().slice(0, 10);
// date of birth (YYYY-MM-DD) → age in years; valid for ages 13–100
function ageFromDob(dob) {
  if (typeof dob !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const d = new Date(dob + "T00:00:00Z");
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== dob) return null;
  const n = new Date();
  let a = n.getUTCFullYear() - d.getUTCFullYear();
  if (n.getUTCMonth() < d.getUTCMonth() || (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) a--;
  return a >= 13 && a <= 100 ? a : null;
}
const dobPassword = (dob) => `${dob.slice(8, 10)}${dob.slice(5, 7)}${dob.slice(0, 4)}`; // DDMMYYYY

function validDate(v, minDays, maxDays) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(v + "T00:00:00Z");
  if (!Number.isFinite(t)) return null;
  const days = (t - Date.parse(today() + "T00:00:00Z")) / 864e5;
  return days >= minDays && days <= maxDays ? v : null;
}

function clean(input, fields) {
  const out = {};
  for (const f of fields) {
    const v = input[f];
    if (v === undefined) continue;
    if (NUMS[f]) {
      const [lo, hi, int] = NUMS[f];
      const n = num(v);
      if (n !== undefined && Number.isFinite(n) && ((n >= lo && n <= hi) || BASIC.includes(f))) out[f] = int ? Math.round(n) : Math.round(n * 10) / 10; // basics out of range → clear error from validateBasics
      else if (NULLABLE.includes(f) && (v === "" || v === null)) out[f] = null;
      else if (["teaCups", "teaSugar", "waterNow"].includes(f) && (v === "" || v === null)) out[f] = 0;
    } else if (f === "name") out.name = str(v, 60).replace(/[<>]/g, "");
    else if (LISTS[f]) out[f] = [...new Set([].concat(v).filter((c) => has(LISTS[f], c)))].slice(0, 30);
    else if (BOOLS.includes(f)) out[f] = v === true || v === "true" || v === "on" || v === "yes";
    else if (f === "wakeTime" || f === "sleepTime") { if (typeof v === "string" && TIME_RE.test(v)) out[f] = v; }
    else if (f === "targetDate") out[f] = v === "" || v === null ? null : validDate(v, 7, 3 * 366);
    else if (f === "dislikeOther") out[f] = str(v, 80).replace(/[<>"'`]/g, "");
    else if (f === "dob") { const a = ageFromDob(v); if (a !== null) { out.dob = v; out.age = a; } else if (v !== undefined && v !== "") out.badDob = true; }
    else if (ENUMS[f]) { if (has(ENUMS[f], v)) out[f] = v; }
  }
  if (out.cuisines) { if (!out.cuisines.length || out.cuisines.includes("any")) out.cuisines = ["any"]; out.cuisine = out.cuisines[0]; } // "Mix it up" means every cuisine
  else if (out.cuisine) out.cuisines = [out.cuisine];
  if (out.eatingPlaces) { if (!out.eatingPlaces.length) out.eatingPlaces = ["home"]; out.eatingPlace = out.eatingPlaces[0]; } // keep the old single field in step
  else if (out.eatingPlace) out.eatingPlaces = [out.eatingPlace];
  if (out.pace) out.goal = PACES[out.pace].kg < 0 ? "lose" : PACES[out.pace].kg > 0 ? "gain" : "maintain"; // the chosen pace decides the goal
  return out;
}

const publicUser = (u) => { const { passwordHash, failedLogins, lockUntil, tokenVersion, ...rest } = u; return rest; };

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
  const user = await deps.store.get(keyFor(p.email));
  if (!user || user.deactivated) return null;
  if ((p.v || 0) !== (user.tokenVersion || 0)) return null; // signed out after reset / deactivation
  return user;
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
    pregnancy: u.pregnancy, conditions: u.conditions || [], allergies: u.allergies || [], cuisines: cuisinesOf(u),
    detailsCompleted: !!u.detailsCompleted, createdAt: u.createdAt, updatedAt: u.updatedAt,
    lastLoginAt: u.lastLoginAt, loginCount: u.loginCount || 0, locked: !!(u.lockUntil && Date.parse(u.lockUntil) > Date.now()),
    targetWeight: u.targetWeight, startWeight: Array.isArray(u.weights) && u.weights.length ? u.weights[0].kg : u.weight,
    pace: u.plan?.targets?.pace || u.pace, zigzag: !!u.plan?.targets?.zigzag,
    workoutTime: u.workoutTime || "none", workoutType: u.workoutType, fasting: u.fasting || "none", budget: u.budget, eatingPlaces: eatingPlacesOf(u),
    reminders: u.reminders?.channel && u.reminders.channel !== "none" ? u.reminders.channel : null,
    deactivated: !!u.deactivated, dob: u.dob || null, phone: u.reminders?.phone || null, mustChangePassword: !!u.mustChangePassword,
    checkinDays: u.checkins && typeof u.checkins === "object" ? Object.values(u.checkins).filter((c) => c.f).length : 0,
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
      deactivated: users.filter((u) => u.deactivated).length,
      detailsCompleted: users.filter((u) => u.detailsCompleted).length,
      pregnant: users.filter((u) => u.pregnancy === "pregnant").length,
      breastfeeding: users.filter((u) => u.pregnancy === "breastfeeding").length,
      avgBmi: bmis.length ? Math.round((bmis.reduce((a, b) => a + b, 0) / bmis.length) * 10) / 10 : null,
      failedLogins7: events.filter((e) => e.type === "login_failed" && within(e.at, 7)).length,
      reminders: users.filter((u) => u.reminders).length,
      checkins7: events.filter((e) => e.type === "checkin" && within(e.at, 7)).length,
      weighIns7: events.filter((e) => e.type === "weigh_in" && within(e.at, 7)).length,
      withTarget: users.filter((u) => u.targetWeight).length,
    },
    signups,
    byDiet: count((u) => u.dietType), byGoal: count((u) => u.goal), byGender: count((u) => u.gender),
    byBmi: count((u) => u.bmiCategory), byCuisine: users.reduce((m, u) => { (u.cuisines || ["any"]).forEach((x) => (m[x] = (m[x] || 0) + 1)); return m; }, {}), byConditions: conditions,
    byPace: count((u) => u.pace), byWorkout: count((u) => u.workoutTime), byFasting: count((u) => u.fasting), byBudget: count((u) => u.budget || "medium"), byPlace: users.reduce((m, u) => { (u.eatingPlaces || ["home"]).forEach((x) => (m[x] = (m[x] || 0) + 1)); return m; }, {}),
    labels: { pace: Object.fromEntries(Object.entries(PACES).map(([k, v]) => [k, v.label])), diet: DIET_TYPES, goal: GOALS, conditions: CONDITIONS, cuisine: CUISINES, workout: WORKOUT_TIMES, fasting: FASTING, budget: BUDGETS, place: EATING_PLACES },
  };
}

// ---------- router ----------
export async function handle(method, path, body, headers, deps, query = {}) {
  try {
    path = String(path).split("?")[0].replace(/^\/(\.netlify\/functions\/api|api)/, "") || "/";
    if (body === null || typeof body !== "object" || Array.isArray(body)) body = {};
    headers = headers || {};

    if (method === "GET" && path === "/health") return ok({ ok: true });
    if (method === "GET" && path === "/options") return ok({ GOALS, ACTIVITY, DIET_TYPES, CONDITIONS, ALLERGIES, CUISINES, WORKOUT_TIMES, WORKOUT_TYPES, BUDGETS, EATING_PLACES, FASTING, DISLIKES });

    // live calorie table for the signup form — computes only, stores nothing
    if (method === "POST" && path === "/estimate") {
      const b = clean(body, ["gender", "age", "height", "weight", "activity", "bodyFat", "pregnancy", "conditions"]);
      if (!b.gender || !b.activity || !(b.age >= 13 && b.age <= 100) || !(b.height >= 120 && b.height <= 230) || !(b.weight >= 30 && b.weight <= 250)) return fail(400, "Fill in gender, age, height, weight and activity.");
      const options = calorieOptions(b);
      const hm = b.height / 100;
      return ok({ tdee: options[0].tdee, bmi: Math.round((b.weight / (hm * hm)) * 10) / 10, options });
    }

    if (path.startsWith("/admin")) return await handleAdmin(method, path.slice(6) || "/", body, headers, deps, query);

    if (method === "POST" && path === "/register") {
      const email = normEmail(body.email);
      if (!isEmail(email)) return fail(400, "Please enter a valid email.");
      const pwErr = passwordProblem(body.password, false);
      if (pwErr) return fail(400, pwErr);
      const basics = clean(body, [...BASIC, "pace", "zigzag"]);
      if (basics.badDob) return fail(400, "Date of birth must be a real date and you must be 13–100 years old.");
      const errs = validateBasics(basics);
      if (errs.length) return fail(400, errs[0]);
      if (await deps.store.get(keyFor(email))) return fail(409, "An account with this email already exists. Please log in.");
      const now = new Date().toISOString();
      const user = {
        email, ...basics,
        pregnancy: "no", conditions: [], allergies: [], cuisine: "any", cuisines: ["any"], mealsPerDay: 5,
        detailsCompleted: false, seed: 1,
        passwordHash: await deps.hashPassword(body.password),
        createdAt: now, lastLoginAt: now, loginCount: 1,
        weights: [{ date: today(), kg: basics.weight }],
      };
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(email), user);
      await log(deps, headers, "register", email);
      return ok({ token: await deps.signToken({ email, v: 0 }), user: publicUser(user) }, 201);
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
      if (user.deactivated) {
        await log(deps, headers, "login_deactivated", email);
        return fail(403, "Your account has been deactivated. Please contact Make My Meal support.");
      }
      await log(deps, headers, "login", email);
      return ok({ token: await deps.signToken({ email: user.email, v: user.tokenVersion || 0 }), user: publicUser(user) });
    }

    const user = await auth(headers, deps);
    if (!user) return fail(401, "Please log in again.");

    if (method === "GET" && path === "/me") return ok({ user: publicUser(user) });

    if (method === "POST" && path === "/password") {
      if (!(typeof body.current === "string" && (await deps.verifyPassword(body.current, user.passwordHash)))) return fail(400, "Current password is wrong.");
      const pwErr = passwordProblem(body.password, false);
      if (pwErr) return fail(400, pwErr);
      if (body.password === body.current) return fail(400, "New password must be different.");
      if (user.dob && body.password === dobPassword(user.dob)) return fail(400, "Don't use your date of birth as your password.");
      user.passwordHash = await deps.hashPassword(body.password);
      user.mustChangePassword = false;
      user.tokenVersion = (user.tokenVersion || 0) + 1; // sign out other devices
      user.passwordChangedAt = new Date().toISOString();
      await deps.store.set(keyFor(user.email), user);
      await log(deps, headers, "password_changed", user.email);
      return ok({ token: await deps.signToken({ email: user.email, v: user.tokenVersion }), user: publicUser(user) });
    }

    if (method === "PUT" && path === "/profile") {
      const changes = clean(body, [...BASIC, ...EXTRA]);
      if (changes.badDob) return fail(400, "Date of birth must be a real date and you must be 13–100 years old.");
      const next = { ...user, ...changes };
      for (const f of NULLABLE) if (next[f] === null) delete next[f];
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

    if (method === "POST" && (path === "/plan/alternatives" || path === "/plan/swap")) {
      const day = num(body.day), slot = str(body.slot, 20);
      if (!Number.isInteger(day) || day < 0 || day > 6 || !/^[a-zA-Z]+$/.test(slot)) return fail(400, "Pick a meal to swap.");
      if (path === "/plan/alternatives") {
        const options = swapOptions(user, user.plan, day, slot);
        return options ? ok({ options }) : fail(404, "Meal not found.");
      }
      const name = str(body.name, 120);
      if (!isSwapAllowed(user, user.plan, day, slot, name)) return fail(400, "That meal isn't available for this slot.");
      user.swaps = { ...(user.swaps && typeof user.swaps === "object" ? user.swaps : {}), [`${day}|${slot}`]: name };
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(user.email), user);
      await log(deps, headers, "meal_swap", user.email, { fields: `${user.plan.days[day].day} ${slot} → ${name}` });
      return ok({ user: publicUser(user) });
    }

    if (method === "POST" && path === "/weight") {
      const kg = num(body.weight);
      if (!(Number.isFinite(kg) && kg >= 30 && kg <= 250)) return fail(400, "Weight must be between 30 and 250 kg.");
      const w = Math.round(kg * 10) / 10;
      const list = (Array.isArray(user.weights) ? user.weights : [{ date: String(user.createdAt || today()).slice(0, 10), kg: user.weight }]).filter((e) => e.date !== today());
      user.weights = [...list, { date: today(), kg: w }].slice(-200);
      user.weight = w;
      user.updatedAt = new Date().toISOString();
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(user.email), user);
      await log(deps, headers, "weigh_in", user.email, { fields: `${w} kg` });
      return ok({ user: publicUser(user) });
    }

    if (method === "POST" && path === "/checkin") {
      const date = validDate(body.date, -1, 1); // user's local date may differ from the server's by a day
      if (!date) return fail(400, "Check-in date is not valid.");
      const prev = user.checkins && typeof user.checkins === "object" ? user.checkins : {};
      const entry = { ...(prev[date] || {}) };
      if (body.followed !== undefined) { if (!["yes", "partly", "no"].includes(body.followed)) return fail(400, "Choose yes, partly or no."); entry.f = body.followed; }
      if (body.water !== undefined) { const wg = num(body.water); if (!(Number.isInteger(wg) && wg >= 0 && wg <= 30)) return fail(400, "Water must be 0–30 glasses."); entry.w = wg; }
      const keep = Object.keys(prev).sort().slice(-89).filter((d) => d !== date);
      user.checkins = Object.fromEntries([...keep.map((d) => [d, prev[d]]), [date, entry]]);
      await deps.store.set(keyFor(user.email), user);
      if (body.followed !== undefined) await log(deps, headers, "checkin", user.email, { fields: `followed: ${body.followed}` });
      return ok({ user: publicUser(user) });
    }

    if (method === "PUT" && path === "/reminders") {
      const channel = has({ none: 1, email: 1, whatsapp: 1 }, body.channel) ? body.channel : null;
      if (!channel) return fail(400, "Choose email, WhatsApp or off.");
      const phone = str(body.phone, 20).replace(/[\s-]/g, "");
      if (channel === "whatsapp" && !/^\+?\d{10,13}$/.test(phone)) return fail(400, "Enter a valid WhatsApp number (10 digits, or with +91).");
      const time = typeof body.time === "string" && TIME_RE.test(body.time) ? body.time : "07:00";
      user.reminders = { channel, phone: channel === "whatsapp" ? phone : undefined, time, updatedAt: new Date().toISOString() };
      await deps.store.set(keyFor(user.email), user);
      await log(deps, headers, "reminders_update", user.email, { fields: channel === "none" ? "off" : `${channel} at ${time}` });
      return ok({ user: publicUser(user) });
    }

    if (method === "POST" && path === "/plan/regenerate") {
      user.seed = (Number(user.seed) || 1) + 1;
      delete user.swaps;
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

  const m = path.match(/^\/users\/([^/]+)(?:\/(deactivate|activate|reset-password))?$/);
  if (m) {
    let email; try { email = normEmail(decodeURIComponent(m[1])); } catch { return fail(400, "Bad email."); }
    const user = isEmail(email) ? await deps.store.get(keyFor(email)) : null;
    if (!user) return fail(404, "User not found.");
    const action = m[2];

    if (method === "GET" && !action) {
      const events = await deps.store.listEvents({ email, limit: 100 });
      return ok({ user: { ...publicUser(user), ...summarize(user) }, events });
    }
    if (method === "POST" && (action === "deactivate" || action === "activate")) {
      user.deactivated = action === "deactivate";
      user.tokenVersion = (user.tokenVersion || 0) + 1; // ends any open session
      user.statusChangedAt = new Date().toISOString();
      await deps.store.set(keyFor(email), user);
      await log(deps, headers, action === "deactivate" ? "admin_user_deactivated" : "admin_user_activated", email);
      return ok({ user: { ...publicUser(user), ...summarize(user) } });
    }
    if (method === "POST" && action === "reset-password") {
      if (!user.dob) return fail(400, "This user has no date of birth on file, so their password can't be reset to it. Ask them to add it in their profile.");
      user.passwordHash = await deps.hashPassword(dobPassword(user.dob));
      user.mustChangePassword = true; // a birthday is guessable — must be changed at next login
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      for (const k of ["failedLogins", "lockUntil"]) delete user[k];
      user.passwordResetAt = new Date().toISOString();
      await deps.store.set(keyFor(email), user);
      await log(deps, headers, "admin_user_password_reset", email);
      return ok({ user: { ...publicUser(user), ...summarize(user) }, format: "DDMMYYYY" });
    }
    if (method === "DELETE" && !action) {
      await deps.store.del(keyFor(email));
      await log(deps, headers, "admin_user_deleted", email, { note: user.name });
      return ok({ deleted: true });
    }
    return fail(404, "Not found");
  }

  if (method === "GET" && path === "/activity") {
    const type = str(query.type, 40);
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));
    return ok({ events: await deps.store.listEvents({ type: /^[a-z_]+$/.test(type) ? type : undefined, limit }) });
  }

  return fail(404, "Not found");
}

