// Make My Meal — API handlers shared by the local server, Netlify Functions and the demo build.
// deps = { store: {get(key), set(key, value)}, hashPassword, verifyPassword, signToken, verifyToken }
import { validateBasics, buildPlan, GOALS, ACTIVITY, DIET_TYPES, CONDITIONS, ALLERGIES, CUISINES } from "./diet.js";

const ok = (body, status = 200) => ({ status, body });
const fail = (status, error) => ({ status, body: { error } });
const keyFor = (email) => `user:${String(email).trim().toLowerCase()}`;

const BASIC = ["name", "gender", "age", "height", "weight", "goal", "activity", "dietType"];
const EXTRA = ["bodyFat", "pregnancy", "trimester", "conditions", "allergies", "cuisine", "mealsPerDay"];

function clean(input, fields) {
  const out = {};
  for (const f of fields) if (input[f] !== undefined) out[f] = input[f];
  for (const n of ["age", "height", "weight", "bodyFat", "trimester", "mealsPerDay"]) if (out[n] !== undefined && out[n] !== "") out[n] = Number(out[n]);
  if (out.name) out.name = String(out.name).trim().slice(0, 60);
  if (out.conditions) out.conditions = [].concat(out.conditions).filter((c) => CONDITIONS[c]);
  if (out.allergies) out.allergies = [].concat(out.allergies).filter((c) => ALLERGIES[c]);
  if (out.cuisine && !CUISINES[out.cuisine]) out.cuisine = "any";
  if (out.pregnancy && !["no", "pregnant", "breastfeeding"].includes(out.pregnancy)) out.pregnancy = "no";
  return out;
}

const publicUser = (u) => { const { passwordHash, ...rest } = u; return rest; };

async function auth(headers, deps) {
  const h = headers.authorization || headers.Authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const payload = token && (await deps.verifyToken(token));
  if (!payload) return null;
  return deps.store.get(keyFor(payload.email));
}

export async function handle(method, path, body, headers, deps) {
  try {
    path = path.replace(/^\/(\.netlify\/functions\/api|api)/, "") || "/";
    body = body || {};

    if (method === "GET" && path === "/health") return ok({ ok: true });
    if (method === "GET" && path === "/options") return ok({ GOALS, ACTIVITY, DIET_TYPES, CONDITIONS, ALLERGIES, CUISINES });

    if (method === "POST" && path === "/register") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Please enter a valid email.");
      if (String(body.password || "").length < 6) return fail(400, "Password must be at least 6 characters.");
      const basics = clean(body, BASIC);
      const errs = validateBasics(basics);
      if (errs.length) return fail(400, errs[0]);
      if (await deps.store.get(keyFor(email))) return fail(409, "An account with this email already exists. Please log in.");
      const user = {
        email, ...basics,
        pregnancy: "no", conditions: [], allergies: [], cuisine: "any", mealsPerDay: 5,
        detailsCompleted: false, seed: 1,
        passwordHash: await deps.hashPassword(String(body.password)),
        createdAt: new Date().toISOString(),
      };
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(email), user);
      return ok({ token: await deps.signToken({ email }), user: publicUser(user) }, 201);
    }

    if (method === "POST" && path === "/login") {
      const user = await deps.store.get(keyFor(body.email || ""));
      if (!user || !(await deps.verifyPassword(String(body.password || ""), user.passwordHash))) return fail(401, "Wrong email or password.");
      return ok({ token: await deps.signToken({ email: user.email }), user: publicUser(user) });
    }

    const user = await auth(headers, deps);
    if (!user) return fail(401, "Please log in again.");

    if (method === "GET" && path === "/me") return ok({ user: publicUser(user) });

    if (method === "PUT" && path === "/profile") {
      const changes = clean(body, [...BASIC, ...EXTRA]);
      const next = { ...user, ...changes };
      if (next.gender !== "female") { next.pregnancy = "no"; delete next.trimester; }
      if (next.pregnancy !== "pregnant") delete next.trimester;
      else if (![1, 2, 3].includes(next.trimester)) next.trimester = 1;
      const errs = validateBasics(next);
      if (errs.length) return fail(400, errs[0]);
      if (body.detailsCompleted) next.detailsCompleted = true;
      next.updatedAt = new Date().toISOString();
      next.plan = buildPlan(next, next.seed);
      await deps.store.set(keyFor(user.email), next);
      return ok({ user: publicUser(next) });
    }

    if (method === "POST" && path === "/plan/regenerate") {
      user.seed = (Number(user.seed) || 1) + 1;
      user.plan = buildPlan(user, user.seed);
      await deps.store.set(keyFor(user.email), user);
      return ok({ user: publicUser(user) });
    }

    return fail(404, "Not found");
  } catch (e) {
    console.error(e);
    return fail(500, "Something went wrong. Please try again.");
  }
}
