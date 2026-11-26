// End-to-end API test against a running local server (npm start). Usage: node scripts/test-api.mjs [baseUrl]
const BASE = process.argv[2] || "http://localhost:8888";
let token = "";
const call = async (method, path, body) => {
  const r = await fetch(BASE + "/api" + path, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const check = (cond, msg) => { if (!cond) { console.error("✗", msg); process.exitCode = 1; } else console.log("✓", msg); };

const email = `test${Date.now()}@example.com`;
let r = await call("POST", "/register", { email, password: "secret1", name: "Priya Shah", gender: "female", age: 28, height: 160, weight: 68, goal: "lose", activity: "light", dietType: "jain" });
check(r.status === 201 && r.body.token, "register works");
token = r.body.token;
const T = r.body.user.plan.targets;
check(T.calories >= 1200 && T.calories < T.tdee, `fat-loss calories ${T.calories} below maintenance ${T.tdee}`);
check(!JSON.stringify(r.body.user).includes("passwordHash"), "password hash never sent to browser");
check(r.body.user.plan.days.length === 7, "7-day plan");
const jainBad = r.body.user.plan.days.flatMap((d) => d.meals).filter((m) => /chicken|fish|\beggs?\b|carrot/i.test(m.name));
check(jainBad.length === 0, "Jain plan has no meat/egg/root veg");

r = await call("POST", "/register", { email, password: "secret1", name: "X Y", gender: "male", age: 30, height: 170, weight: 70, goal: "lose", activity: "light", dietType: "veg" });
check(r.status === 409, "duplicate email rejected");

r = await call("PUT", "/profile", { pregnancy: "pregnant", trimester: 2, conditions: ["diabetes"], allergies: ["dairy"], detailsCompleted: true });
const P = r.body.user.plan.targets;
check(r.status === 200 && P.pregnant && P.calories > P.tdee, `pregnancy T2 adds calories (${P.calories} vs ${P.tdee})`);
check(P.notes.some((n) => /pregnan/i.test(n)), "pregnancy note shown instead of weight loss");
const meals = r.body.user.plan.days.flatMap((d) => d.meals);
check(!meals.some((m) => /curd|paneer|(?<!soy )milk|yogurt|chaas|raita/i.test(m.name)), "dairy allergy respected");
check(meals.some((m) => m.slot === "bedtime"), "bedtime snack added in pregnancy");

const before = JSON.stringify(r.body.user.plan.days);
r = await call("POST", "/plan/regenerate");
check(r.status === 200 && JSON.stringify(r.body.user.plan.days) !== before, "regenerate gives new meals");

token = "";
r = await call("GET", "/me");
check(r.status === 401, "protected route needs login");
r = await call("POST", "/login", { email, password: "wrong" });
check(r.status === 401, "wrong password rejected");
r = await call("POST", "/login", { email: email.toUpperCase(), password: "secret1" });
check(r.status === 200 && r.body.user.detailsCompleted, "login works (email case-insensitive)");

token = r.body.token;
r = await call("PUT", "/profile", { weight: 20 });
check(r.status === 400, "invalid weight rejected");

// male, underweight, wants to lose → switched to maintain
token = "";
r = await call("POST", "/register", { email: "u" + email, password: "secret1", name: "Rahul K", gender: "male", age: 22, height: 180, weight: 55, goal: "lose", activity: "moderate", dietType: "nonveg" });
check(r.body.user.plan.targets.effectiveGoal === "maintain", "underweight user is not put on fat loss");
console.log(process.exitCode ? "\nSOME TESTS FAILED" : "\nAll tests passed");
