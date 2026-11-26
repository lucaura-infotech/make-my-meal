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
  dislikes: ["paneer", "oats", "bogus"], dislikeOther: "mushroom, <script>", budget: "low", eatingPlace: "tiffin",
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
check(P.eatingOut?.title === "Packing your tiffin", "tiffin guide");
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
console.log(fails ? `\n${fails} FEATURE TEST(S) FAILED` : "\nAll feature tests passed");
process.exitCode = fails ? 1 : 0;
