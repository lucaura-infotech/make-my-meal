// Tests for questions & features added in v1.2. Usage: node scripts/test-features.mjs [baseUrl]
const BASE = process.argv[2] || "http://localhost:8888";
let token = "";
const call = async (method, path, body) => {
  const r = await fetch(BASE + "/api" + path, { method, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
let fails = 0;
const check = (c, m) => { console.log(c ? "✓" : "✗", m); if (!c) fails++; };
const today = new Date().toISOString().slice(0, 10);
const in6mo = new Date(Date.now() + 180 * 864e5).toISOString().slice(0, 10);

let r = await call("POST", "/register", { email: `f${Date.now()}@x.com`, password: "secret1", name: "Feature Test", gender: "male", age: 32, height: 172, weight: 84, goal: "lose", activity: "moderate", dietType: "egg" });
token = r.body.token;
check(r.body.user.weights?.length === 1, "registration starts a weight history");

r = await call("PUT", "/profile", {
  targetWeight: 74, targetDate: in6mo, workoutTime: "evening", workoutType: "gym", wakeTime: "06:30", sleepTime: "23:00",
  dislikes: ["paneer", "oats", "bogus"], dislikeOther: "mushroom, <script>", budget: "low", eatingPlaces: ["home", "tiffin", "eatout", "bogus"],
  teaCups: 3, teaSugar: 2, fasting: "ekadashi", conditions: ["acidity", "anaemia"], medicines: true,
  waterNow: 5, sleepHours: 6, smoking: "no", alcohol: "occasional", detailsCompleted: true,
});
const u = r.body.user, P = u.plan, T = P.targets;
check(r.status === 200, "all new questions saved");
check(JSON.stringify(u.dislikes) === '["paneer","oats"]' && !/[<>]/.test(u.dislikeOther), "unknown dislike dropped, HTML stripped from free text");
check(T.target && T.target.target === 74 && T.target.weeks > 0 && T.target.eta, `target: 84 → 74 kg in ~${T.target?.weeks} weeks (by ${T.target?.eta})`);
check(T.teaKcal === 3 * (35 + 32) && T.mealCalories === T.calories - T.teaKcal, `chai counted: ${T.teaKcal} kcal, meals get ${T.mealCalories}`);
const meals = P.days.flatMap((d) => d.meals);
check(meals.some((m) => m.slot === "preWorkout") && meals.some((m) => m.post), "pre-workout snack + post-workout meal added");
check(P.days[0].meals[0].time === "7:30 AM", `meal times follow wake-up (breakfast ${P.days[0].meals[0].time})`);
check(!meals.some((m) => /paneer|oats|mushroom/i.test(m.name)), "disliked foods never appear");
check(!meals.some((m) => (m.g || []).some((k) => ["quinoa", "gyog", "berries", "chia", "walnuts", "tofu", "hummus"].includes(k))), "low budget skips pricey ingredients");
check(!meals.some((m) => /chole|egg curry|chicken curry|peanut chaat/i.test(m.name)), "acidity: spicy dishes skipped");
check(meals.every((m) => m.recipe && m.ingredients.length), "every meal has a recipe + ingredients");
check(P.grocery.length >= 4 && P.grocery.every((c) => c.items.length), `grocery list: ${P.grocery.map((c) => c.category).join(", ")}`);
check(P.fastingDay?.title === "Ekadashi vrat day" && P.fastingDay.meals.length === 4, "Ekadashi fasting-day menu");
check(JSON.stringify(u.eatingPlaces) === '["home","tiffin","eatout"]' && P.eatingOut.map((g) => g.place).join() === "tiffin,eatout", "several eating places saved; tiffin + eating-out guides shown (bogus dropped)");
{ const r2 = await call("PUT", "/profile", { eatingPlaces: [] }); check(JSON.stringify(r2.body.user.eatingPlaces) === '["home"]' && r2.body.user.plan.eatingOut.length === 0, "nothing selected → home-cooked, no guide"); await call("PUT", "/profile", { eatingPlaces: ["tiffin"] }); }
check(P.tips.some((t) => /Anaemia/.test(t)) && P.tips.some((t) => /Chai check/.test(t)) && P.tips.some((t) => /sleep about 6/.test(t)), "tips for anaemia, chai and short sleep");

r = await call("PUT", "/profile", { targetDate: "1999-01-01", teaCups: 99, wakeTime: "25:99", fasting: "constructor" });
check(r.status === 200 && r.body.user.targetDate === undefined && r.body.user.teaCups === 3 && r.body.user.wakeTime === "06:30" && r.body.user.fasting === "ekadashi", "bad values ignored (past date, 99 cups, 25:99, prototype key)");

console.log("\n— Swap a meal —");
r = await call("POST", "/plan/alternatives", { day: 2, slot: "lunch" });
check(r.status === 200 && r.body.options.length >= 1, `alternatives offered: ${r.body.options?.map((o) => o.name).join(" | ")}`);
const pick = r.body.options[0].name;
r = await call("POST", "/plan/swap", { day: 2, slot: "lunch", name: pick });
check(r.status === 200 && r.body.user.plan.days[2].meals.find((m) => m.slot === "lunch").name === pick, "swap applied");
r = await call("POST", "/plan/swap", { day: 2, slot: "lunch", name: "Butter chicken with naan" });
check(r.status === 400, "can't swap in a meal that isn't allowed");
r = await call("POST", "/plan/swap", { day: 9, slot: "lunch", name: pick });
check(r.status === 400, "invalid day rejected");
r = await call("POST", "/weight", { weight: 83.2 });
check(r.body.user.plan.days[2].meals.find((m) => m.slot === "lunch").name === pick, "swap survives a weigh-in");

console.log("\n— Weigh-in —");
check(r.status === 200 && r.body.user.weight === 83.2 && r.body.user.weights.length === 1 && r.body.user.weights[0].kg === 83.2, "same-day weigh-in replaces today's entry");
check(r.body.user.plan.targets.target.current === 83.2, "plan recalculated from new weight");
r = await call("POST", "/weight", { weight: "abc" });
check(r.status === 400, "invalid weight rejected");

console.log("\n— Daily check-in —");
r = await call("POST", "/checkin", { date: today, water: 4 });
r = await call("POST", "/checkin", { date: today, followed: "yes" });
check(r.status === 200 && r.body.user.checkins[today].f === "yes" && r.body.user.checkins[today].w === 4, "check-in saves followed + water");
r = await call("POST", "/checkin", { date: "2020-01-01", followed: "yes" });
check(r.status === 400, "check-in for an old date refused");
r = await call("POST", "/checkin", { date: today, followed: "maybe" });
check(r.status === 400, "invalid answer refused");

console.log("\n— Reminders —");
r = await call("PUT", "/reminders", { channel: "whatsapp", phone: "12" });
check(r.status === 400, "bad WhatsApp number refused");
r = await call("PUT", "/reminders", { channel: "whatsapp", phone: "+91 98765 43210", time: "07:30" });
check(r.status === 200 && r.body.user.reminders.phone === "+919876543210", "WhatsApp reminder preference saved");

console.log("\n— Fasting modes —");
r = await call("PUT", "/profile", { fasting: "if16" });
check(r.body.user.plan.mode === "if16" && r.body.user.plan.days[0].meals.length === 3, "16:8 → 3 meals in 12–8 PM window");
r = await call("PUT", "/profile", { fasting: "ramzan" });
check(r.body.user.plan.mode === "ramzan" && r.body.user.plan.days[0].meals[0].label === "Sehri", "Ramzan → sehri / iftar / dinner");
r = await call("POST", "/plan/regenerate");
check(r.status === 200 && !r.body.user.swaps, "new meal ideas clears swaps");

console.log("\n— Calorie pace chart —");
token = "";
r = await call("POST", "/estimate", { gender: "male", age: 30, height: 178, weight: 95, activity: "moderate" });
const opts = Object.fromEntries((r.body.options || []).map((o) => [o.key, o]));
check(r.status === 200 && opts.maintain.calories > opts.mild_loss.calories && opts.mild_loss.calories > opts.loss.calories && opts.loss.calories > opts.extreme_loss.calories, `estimate: maintain ${opts.maintain?.calories} > mild ${opts.mild_loss?.calories} > loss ${opts.loss?.calories} > extreme ${opts.extreme_loss?.calories}`);
check(Math.abs(opts.maintain.calories - opts.loss.calories - 550) <= 10 && opts.extreme_loss.allowed, "0.5 kg/week = ~550 kcal less; extreme allowed at BMI 30");
r = await call("POST", "/estimate", { gender: "female", age: 25, height: 162, weight: 58, activity: "light" });
const f = Object.fromEntries(r.body.options.map((o) => [o.key, o]));
check(!f.extreme_loss.allowed && /BMI/.test(f.extreme_loss.reason) && f.extreme_loss.calories >= 1200, `extreme blocked at healthy BMI ("${f.extreme_loss.reason}"), never under 1200`);
r = await call("POST", "/estimate", { gender: "male", age: 15, height: 170, weight: 80, activity: "light" });
check(r.body.options.filter((o) => o.kg < 0).every((o) => !o.allowed), "no weight-loss paces under 18");
r = await call("POST", "/estimate", { gender: "male", age: 30 });
check(r.status === 400, "estimate needs all basics");
r = await call("POST", "/register", { email: `p${Date.now()}@x.com`, password: "secret1", name: "Pace Test", gender: "male", age: 30, height: 178, weight: 95, goal: "lose", activity: "moderate", dietType: "veg", pace: "extreme_loss" });
token = r.body.token;
check(r.status === 201 && r.body.user.plan.targets.pace === "extreme_loss" && r.body.user.plan.targets.weeklyKg === -1, `registered with extreme loss: ${r.body.user.plan.targets.calories} kcal (−1 kg/week)`);
check(r.body.user.plan.targets.notes.some((n) => /Extreme weight loss/.test(n)), "extreme pace shows a caution note");
r = await call("PUT", "/profile", { pace: "mild_gain" });
check(r.body.user.goal === "gain" && r.body.user.plan.targets.effectiveGoal === "gain", "picking a gain pace switches the goal to gain");
r = await call("PUT", "/profile", { pace: "loss", zigzag: true });
const Z = r.body.user.plan.targets.zigzag, D = r.body.user.plan.days;
check(Z && D[5].calories === Z.high && D[0].calories === Z.low && D[0].kind === "low", `zigzag: Mon–Fri ${Z?.low}, Sat–Sun ${Z?.high}`);
const avg = D.reduce((t, d) => t + d.calories, 0) / 7;
check(Math.abs(avg - r.body.user.plan.targets.calories) <= 15, `zigzag keeps the weekly average (${Math.round(avg)} vs ${r.body.user.plan.targets.calories})`);
check(D[5].total.k > D[0].total.k, "weekend meals are bigger than weekday meals");
r = await call("PUT", "/profile", { zigzag: false });
check(!r.body.user.plan.targets.zigzag, "zigzag off");
r = await call("PUT", "/profile", { pace: "__proto__" });
check(r.status === 200 && r.body.user.plan.targets.pace === "loss", "bogus pace ignored");

console.log("\n— Multiple cuisines —");
r = await call("PUT", "/profile", { cuisines: ["south", "guj", "bogus"], dietType: "veg", pace: "maintain", zigzag: false, fasting: "none" });
const cu = r.body.user;
check(JSON.stringify(cu.cuisines) === '["south","guj"]', "several cuisines saved (bogus dropped)");
const { FOODS } = await import("../lib/foods.js");
const cuOf = Object.fromEntries(Object.values(FOODS).flat().map((f) => [f.n, f.cu]));
const bad = cu.plan.days.flatMap((d) => d.meals).filter((m) => ["breakfast", "lunch", "dinner"].includes(m.slot) && !["south", "guj", "any", undefined].includes(cuOf[m.name]));
check(bad.length === 0, `main meals only South Indian / Gujarati / any (${bad.length} others)`);
r = await call("PUT", "/profile", { cuisines: ["any", "north"] });
check(JSON.stringify(r.body.user.cuisines) === '["any"]', '"Mix it up" overrides specific picks');
r = await call("PUT", "/profile", { cuisines: [] });
check(JSON.stringify(r.body.user.cuisines) === '["any"]', "nothing picked → mix of everything");
r = await call("PUT", "/profile", { pace: "maintain" });
check(r.body.user.plan.targets.options.length === 7 && r.body.user.goal === "maintain", "maintain users still get all 7 pace options");
r = await call("PUT", "/profile", { pace: "mild_loss" });
check(r.body.user.goal === "lose" && r.body.user.plan.targets.pace === "mild_loss", "switching from maintain to mild loss works");
console.log(fails ? `\n${fails} FEATURE TEST(S) FAILED` : "\nAll feature tests passed");
process.exitCode = fails ? 1 : 0;
