// Make My Meal — nutrition engine (pure JS, runs on server and in the browser)
import { FOODS, FASTING_FOODS, INGREDIENTS, PRICEY, DISLIKES } from "./foods.js";

export const DIET_TYPES = { veg: "Vegetarian", egg: "Eggetarian", nonveg: "Non-vegetarian", vegan: "Vegan", jain: "Jain" };
export const ACTIVITY = {
  sedentary: { label: "Sedentary (desk job, little exercise)", f: 1.2 },
  light: { label: "Lightly active (1–3 workouts/week)", f: 1.375 },
  moderate: { label: "Moderately active (3–5 workouts/week)", f: 1.55 },
  active: { label: "Very active (6–7 workouts/week)", f: 1.725 },
  athlete: { label: "Athlete / physical job", f: 1.9 },
};
export const GOALS = { lose: "Lose fat", maintain: "Stay fit / maintain", gain: "Gain muscle / weight" };
export const CONDITIONS = {
  diabetes: "Diabetes / pre-diabetes", bp: "High blood pressure", thyroid: "Thyroid (hypo)", pcos: "PCOS / PCOD", cholesterol: "High cholesterol",
  acidity: "Acidity / IBS", fattyliver: "Fatty liver", uricacid: "High uric acid / gout", anaemia: "Anaemia (low iron)", kidney: "Kidney problem", menopause: "Menopause",
};
export const ALLERGIES = { dairy: "Lactose / dairy", gluten: "Gluten", nuts: "Nuts / peanuts", soy: "Soy" };
export const CUISINES = { any: "Mix of everything", north: "North Indian", south: "South Indian", guj: "Gujarati", cont: "Continental" };
export const WORKOUT_TIMES = { none: "I don't work out", morning: "Morning", evening: "Evening", night: "Night" };
export const WORKOUT_TYPES = { gym: "Gym / weights", cardio: "Walking / running / cardio", yoga: "Yoga", sports: "Sports" };
export const BUDGETS = { low: "Low", medium: "Medium", high: "No limit" };
export const EATING_PLACES = { home: "Home-cooked", tiffin: "Office tiffin", hostel: "Hostel / PG mess", eatout: "Eating out" };
export const FASTING = { none: "No fasting", navratri: "Navratri", ekadashi: "Ekadashi", jain: "Jain tithi / upvas", ramzan: "Ramzan (roza)", if16: "Intermittent fasting 16:8" };
export const PACES = {
  maintain: { label: "Maintain weight", kg: 0 },
  mild_loss: { label: "Mild weight loss", kg: -0.25 },
  loss: { label: "Weight loss", kg: -0.5 },
  extreme_loss: { label: "Extreme weight loss", kg: -1 },
  mild_gain: { label: "Mild weight gain", kg: 0.25 },
  gain: { label: "Weight gain", kg: 0.5 },
  fast_gain: { label: "Fast weight gain", kg: 1 },
};
const KCAL_PER_KG_PER_DAY = 7700 / 7; // ~7,700 kcal ≈ 1 kg of body fat
export const SMOKING = { no: "No", yes: "Yes" };
export const ALCOHOL = { none: "Never", occasional: "Occasionally", regular: "Regularly (weekly+)" };
export { DISLIKES };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const LABELS = { breakfast: "Breakfast", midMorning: "Mid-morning", lunch: "Lunch", eveningSnack: "Evening snack", dinner: "Dinner", bedtime: "Bedtime", preWorkout: "Pre-workout", sehri: "Sehri", iftar: "Iftar", late: "Late snack" };
const r1 = (x) => Math.round(x * 10) / 10;
const r0 = Math.round;
const own = (o, k) => typeof k === "string" && Object.hasOwn(o, k);

const IFTAR = [
  { n: "3 dates + fruit chaat + water", k: 220, p: 3, c: 52, f: 1, t: "", cu: "any", g: ["dates", "fruit", "lemon"], r: "Open the fast with dates and water, then a bowl of fresh fruit with chaat masala." },
  { n: "3 dates + coconut water + roasted chana", k: 230, p: 8, c: 44, f: 3, t: "", cu: "any", g: ["dates", "cocowater", "rchana"], r: "Dates and coconut water to rehydrate, roasted chana for steady energy." },
  { n: "2 dates + vegetable soup + 1 boiled egg", k: 210, p: 9, c: 30, f: 6, t: "E", cu: "any", g: ["dates", "mixveg", "eggs"], r: "Dates with warm vegetable soup and a boiled egg — light on the stomach after fasting." },
  { n: "2 dates + dahi chana chaat", k: 240, p: 11, c: 36, f: 5, t: "D", cu: "any", g: ["dates", "curd", "chole"], r: "Mix boiled chana with curd, cucumber, chaat masala and coriander." },
];
const POOLS = { ...FOODS, iftar: IFTAR };

export function bmiCategory(bmi) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Healthy";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

// ---------- validation ----------
export function validateBasics(b) {
  const errs = [];
  const num = (v) => Number(v);
  if (!b.name || String(b.name).trim().length < 2) errs.push("Please enter your name.");
  if (!["male", "female"].includes(b.gender)) errs.push("Please choose male or female.");
  if (!(num(b.age) >= 13 && num(b.age) <= 100)) errs.push("Age must be between 13 and 100.");
  if (!(num(b.height) >= 120 && num(b.height) <= 230)) errs.push("Height must be between 120 and 230 cm.");
  if (!(num(b.weight) >= 30 && num(b.weight) <= 250)) errs.push("Weight must be between 30 and 250 kg.");
  if (!own(GOALS, b.goal)) errs.push("Please choose a goal.");
  if (!own(ACTIVITY, b.activity)) errs.push("Please choose an activity level.");
  if (!own(DIET_TYPES, b.dietType)) errs.push("Please choose a diet type.");
  return errs;
}

// ---------- calculations ----------
const teaKcal = (u) => Math.max(0, Math.min(8, Number(u.teaCups) || 0)) * (35 + 16 * Math.max(0, Math.min(4, Number(u.teaSugar) || 0)));

function ageOf(u) {
  if (typeof u.dob === "string" && /^\d{4}-\d{2}-\d{2}$/.test(u.dob)) {
    const d = new Date(u.dob + "T00:00:00Z"), n = new Date();
    let a = n.getUTCFullYear() - d.getUTCFullYear();
    if (n.getUTCMonth() < d.getUTCMonth() || (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) a--;
    if (a >= 13 && a <= 100) return a;
  }
  return Number(u.age);
}
function energy(u) {
  const w = Number(u.weight), h = Number(u.height), a = ageOf(u);
  const hm = h / 100, bmi = w / (hm * hm), bf = Number(u.bodyFat) || 0;
  // BMR: Katch-McArdle when body fat is known, else Mifflin-St Jeor
  const bmr = bf >= 3 && bf <= 60 ? 370 + 21.6 * w * (1 - bf / 100) : 10 * w + 6.25 * h - 5 * a + (u.gender === "male" ? 5 : -161);
  const tdee = bmr * (ACTIVITY[u.activity]?.f || 1.2);
  return { w, h, a, hm, bmi, bmr, tdee, floor: u.gender === "male" ? 1500 : 1200,
    pregnant: u.gender === "female" && u.pregnancy === "pregnant", lactating: u.gender === "female" && u.pregnancy === "breastfeeding" };
}

// why a pace isn't offered to this person (null = fine)
function paceBlock(key, u, E) {
  const kg = PACES[key].kg;
  if (kg === 0) return null;
  if (E.pregnant || E.lactating) return kg < 0 ? "Not during pregnancy or breastfeeding" : "Your plan follows pregnancy / breastfeeding needs";
  if (kg < 0) {
    if (E.a < 18) return "Not under 18 — you're still growing";
    if (E.bmi < 18.5) return "Your BMI is already below the healthy range";
    if (key === "extreme_loss") {
      if (E.bmi < 25) return "Only offered when BMI is 25 or above";
      if ((u.conditions || []).includes("kidney")) return "Not with a kidney problem";
    }
  }
  return null;
}

// calculator-style table of daily calories for every pace
export function calorieOptions(u) {
  const E = energy(u);
  const tdee = Math.round(E.tdee / 10) * 10;
  return Object.entries(PACES).map(([key, p]) => {
    const raw = E.tdee + p.kg * KCAL_PER_KG_PER_DAY;
    const capped = raw < E.floor;
    const calories = Math.round(Math.max(raw, E.floor) / 10) * 10;
    const realKg = Math.round(((calories - E.tdee) / KCAL_PER_KG_PER_DAY) * 100) / 100;
    const block = paceBlock(key, u, E);
    return {
      key, label: p.label, kg: p.kg, realKg, calories, pct: Math.round((calories / E.tdee) * 100), capped,
      allowed: !block, reason: block || "", warn: key === "extreme_loss" || key === "fast_gain",
    };
  }).map((o) => ({ ...o, tdee }));
}

export function computeTargets(u) {
  const { w, h, a, hm, bmi, bmr, tdee, pregnant, lactating } = energy(u);
  const cond = new Set(u.conditions || []);
  const notes = [];

  // pace (how fast to lose / gain) drives the calories; goal follows it
  const E = { w, h, a, hm, bmi, bmr, tdee, floor: u.gender === "male" ? 1500 : 1200, pregnant, lactating };
  const defaultPace = { lose: "loss", gain: "mild_gain", maintain: "maintain" }[u.goal] || "maintain";
  let pace = own(PACES, u.pace) ? u.pace : defaultPace;
  if ((u.goal === "lose" && PACES[pace].kg > 0) || (u.goal === "gain" && PACES[pace].kg < 0)) pace = defaultPace;
  let goal = PACES[pace].kg < 0 ? "lose" : PACES[pace].kg > 0 ? "gain" : "maintain";
  if ((pregnant || lactating) && goal === "lose") notes.push(pregnant
    ? "Weight loss is not advised during pregnancy, so your plan focuses on healthy, steady nourishment."
    : "While breastfeeding we keep calories at maintenance + extra so milk supply is protected.");
  if (pregnant || lactating) { goal = "maintain"; pace = "maintain"; }
  if (goal === "lose" && bmi < 18.5) { goal = "maintain"; pace = "maintain"; notes.push("Your BMI is already below the healthy range, so we've set a maintenance plan instead of fat loss."); }
  if (a < 18 && goal === "lose") { goal = "maintain"; pace = "maintain"; notes.push("Under 18 you're still growing, so we don't create a calorie deficit. Focus on activity and whole foods."); }
  if (pace === "extreme_loss" && paceBlock(pace, u, E)) { pace = "loss"; { const r = paceBlock("extreme_loss", u, E); notes.push(`Extreme weight loss isn't offered for you (${r.charAt(0).toLowerCase() + r.slice(1)}), so we've set 0.5 kg/week instead.`); } }
  if (pace === "extreme_loss") notes.push("Extreme weight loss (1 kg/week) is hard to keep up and can cost muscle. Use it for a few weeks at most, ideally with a doctor or dietitian.");
  if (pace === "fast_gain") notes.push("Gaining 1 kg a week is mostly fat. 0.25–0.5 kg/week with strength training builds more muscle.");

  let cal = tdee + PACES[pace].kg * KCAL_PER_KG_PER_DAY;
  if (pregnant) cal = tdee + ({ 1: 0, 2: 340, 3: 450 }[Number(u.trimester) || 1]);
  if (lactating) cal = tdee + 450;
  const floor = E.floor;
  if (cal < floor) { cal = floor; notes.push(`We never go below ${floor} kcal/day — eating less than that makes it hard to get enough nutrients.`); }
  cal = Math.round(cal / 10) * 10;

  // Macros
  let pPerKg = goal === "maintain" ? 1.4 : 1.8;
  if (["gym", "sports"].includes(u.workoutType) && u.workoutTime && u.workoutTime !== "none") pPerKg = Math.max(pPerKg, 1.6);
  if (pregnant || lactating) pPerKg = 1.2;
  if (a < 18) pPerKg = Math.min(pPerKg, 1.4);
  const refW = bmi > 27 ? 25 * hm * hm : w; // healthy reference weight when overweight
  let protein = Math.min(pPerKg * refW, (cal * 0.35) / 4);
  if (pregnant) protein += 10;
  if (cond.has("kidney")) {
    protein = Math.min(protein, 0.8 * refW);
    notes.push("Kidney problem: protein is limited to 0.8 g per kg. Kidney diets differ a lot by stage — please follow your nephrologist's protein, salt and potassium limits.");
  }
  const fatPct = cond.has("cholesterol") || cond.has("fattyliver") ? 0.25 : 0.28;
  const fat = (cal * fatPct) / 9;
  const carbs = (cal - protein * 4 - fat * 9) / 4;

  const tea = teaKcal(u);
  const mealCalories = Math.round(Math.max(cal - tea, cal * 0.75));
  if (tea >= 250) notes.push(`Your tea/coffee adds about ${tea} kcal a day. We've counted it, but cutting sugar would free up room for real food.`);

  const water = r1((w * 0.035) + (pregnant ? 0.3 : 0) + (lactating ? 0.7 : 0) + (["active", "athlete"].includes(u.activity) ? 0.5 : 0));
  const idealMin = r1(18.5 * hm * hm), idealMax = r1(24.9 * hm * hm);

  const T = {
    bmi: r1(bmi), bmiCategory: bmiCategory(bmi), bmr: r0(bmr), tdee: r0(tdee),
    calories: cal, mealCalories, teaKcal: tea, effectiveGoal: goal,
    protein: r0(protein), carbs: r0(carbs), fat: r0(fat), fiber: r0(cal / 1000 * 14),
    water, waterGlasses: Math.round(water / 0.25), idealMin, idealMax, notes, pregnant, lactating,
  };
  T.pace = pace; T.paceLabel = PACES[pace].label;
  T.weeklyKg = Math.round(((cal - tdee) / KCAL_PER_KG_PER_DAY) * 100) / 100 || 0;
  T.options = calorieOptions(u);
  // zigzag calorie cycling: same weekly total, 2 higher days (Sat, Sun at maintenance) + 5 lower days
  T.zigzag = null;
  if (u.zigzag && cal < tdee - 50) {
    const high = Math.round(tdee / 10) * 10;
    const low = Math.round((cal * 7 - high * 2) / 5 / 10) * 10;
    if (low >= E.floor) T.zigzag = { high, low, days: [low, low, low, low, low, high, high] };
    else notes.push(`Zigzag cycling would take your low days under ${E.floor} kcal, so we've kept the same calories every day.`);
  }
  T.target = targetInfo(u, T);
  if (T.target?.note) notes.push(T.target.note);
  return T;
}

// Target weight: safe pace and finish date
function targetInfo(u, T) {
  const tw = Number(u.targetWeight);
  if (!tw || T.pregnant || T.lactating) return null;
  const w = Number(u.weight);
  let target = tw, note = "";
  if (tw < T.idealMin) { target = T.idealMin; note = `${tw} kg is below the healthy weight for your height. We'll aim for ${T.idealMin} kg instead.`; }
  const diff = r1(target - w);
  if (Math.abs(diff) < 0.5) return { current: w, target, diff: 0, reached: true, note };
  const lose = diff < 0;
  const safeRate = r1(lose ? Math.min(0.75, w * 0.0075) : 0.35); // kg per week
  const plannedRate = r1(Math.abs(T.tdee - T.calories) * 7 / 7700);
  const rate = Math.max(0.1, Math.min(1, plannedRate || safeRate)); // follow the pace the person chose
  const weeks = Math.ceil(Math.abs(diff) / rate);
  const eta = new Date(Date.now() + weeks * 7 * 864e5).toISOString().slice(0, 10);
  let desiredWeeks = null, tooFast = false;
  if (u.targetDate) {
    desiredWeeks = Math.max(0, Math.round((Date.parse(u.targetDate) - Date.now()) / (7 * 864e5)));
    tooFast = desiredWeeks < Math.ceil(Math.abs(diff) / safeRate);
    if (tooFast) {
      const needed = r1(Math.abs(diff) / Math.max(1, desiredWeeks));
      note = (note ? note + " " : "") + `Reaching ${target} kg by your date needs about ${needed} kg/week — that isn't safe. At a healthy pace you'll get there around ${fmtDate(eta)}.`;
    }
  }
  const mismatch = (lose && T.effectiveGoal === "gain") || (!lose && T.effectiveGoal === "lose");
  if (mismatch) note = (note ? note + " " : "") + `Your target is ${lose ? "below" : "above"} your current weight but your goal is "${GOALS[u.goal]}" — update your goal so the calories match.`;
  return { current: w, target, diff, lose, rate, safeRate, weeks, eta, desiredWeeks, targetDate: u.targetDate || null, tooFast, mismatch, note };
}
function fmtDate(iso) { const d = new Date(iso); return `${d.getDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getFullYear()}`; }

// ---------- food filtering ----------
function rng(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function dislikedKeys(u) {
  const keys = new Set();
  for (const d of u.dislikes || []) for (const k of DISLIKES[d]?.[1] || []) keys.add(k);
  return keys;
}
function otherWords(u) {
  return String(u.dislikeOther || "").toLowerCase().split(/[,;\n]+/).map((s) => s.trim()).filter((s) => s.length >= 3).slice(0, 10);
}

// level 0 = everything respected; 1 = ignore cuisine; 2 = ignore condition/budget preferences; 3 = ignore dislikes
function allowed(item, u, level) {
  const t = item.t, d = u.dietType;
  if ((t.includes("M") || t.includes("F")) && d !== "nonveg") return false;
  if (t.includes("E") && !["egg", "nonveg"].includes(d)) return false;
  if (t.includes("D") && d === "vegan") return false;
  if (t.includes("R") && d === "jain") return false;
  const al = new Set(u.allergies || []);
  if (al.has("dairy") && t.includes("D")) return false;
  if (al.has("gluten") && t.includes("G")) return false;
  if (al.has("nuts") && t.includes("N")) return false;
  if (al.has("soy") && t.includes("S")) return false;
  if (u.gender === "female" && u.pregnancy === "pregnant" && t.includes("P")) return false;
  const g = item.g || [];
  if (level < 3) {
    const dk = dislikedKeys(u);
    if (g.some((k) => dk.has(k))) return false;
    const name = item.n.toLowerCase() + " " + g.map((k) => (INGREDIENTS[k]?.[0] || k).toLowerCase()).join(" ");
    if (otherWords(u).some((w) => name.includes(w))) return false;
  }
  if (level < 2) {
    const c = new Set(u.conditions || []);
    if ((c.has("diabetes") || c.has("pcos") || c.has("fattyliver")) && t.includes("H")) return false;
    if (c.has("acidity") && t.includes("Y")) return false;
    if (c.has("uricacid") && (t.includes("F") || g.includes("rajma") || g.includes("chole"))) return false;
    if (u.budget === "low" && g.some((k) => PRICEY.includes(k))) return false;
  }
  if (level < 1) { const cs = cuisinesOf(u); if (cs[0] !== "any" && item.cu && item.cu !== "any" && !cs.includes(item.cu)) return false; }
  return true;
}

export function pool(slotPool, u) {
  const items = POOLS[slotPool] || [];
  for (let level = 0; level <= 3; level++) {
    const list = items.filter((it) => allowed(it, u, level));
    if (list.length >= (level === 0 ? 4 : 2) || (level === 3 && list.length)) return list;
  }
  return items.filter((it) => allowed(it, u, 3)).length ? items.filter((it) => allowed(it, u, 3)) : items.slice(0, 1);
}

// ---------- schedule ----------
const parseTime = (s, dflt) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(s || "")); return m ? +m[1] * 60 + +m[2] : dflt; };
export function fmtTime(min) {
  min = ((Math.round(min / 15) * 15) % 1440 + 1440) % 1440;
  const h = Math.floor(min / 60), m = min % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function ifAllowed(u, T) {
  const c = new Set(u.conditions || []);
  return !(T.pregnant || T.lactating || Number(u.age) < 18 || T.bmi < 18.5 || c.has("diabetes") || c.has("kidney"));
}

function layout(u, T) {
  const meals = Number(u.mealsPerDay) || 5;
  const fasting = u.fasting || "none";

  if (fasting === "ramzan") {
    return { mode: "ramzan", slots: [
      { slot: "sehri", pool: "breakfast", share: 0.32, time: 4 * 60 + 45 },
      { slot: "iftar", pool: "iftar", share: 0.13, time: 18 * 60 },
      { slot: "dinner", pool: "lunch", share: 0.4, time: 20 * 60 + 30 },
      { slot: "late", pool: "bedtime", share: 0.15, time: 22 * 60 + 30 },
    ] };
  }
  if (fasting === "if16" && ifAllowed(u, T)) {
    return { mode: "if16", slots: [
      { slot: "lunch", pool: "lunch", share: 0.4, time: 12 * 60 + 30 },
      { slot: "eveningSnack", pool: "eveningSnack", share: 0.2, time: 16 * 60 },
      { slot: "dinner", pool: "dinner", share: 0.4, time: 19 * 60 + 30 },
    ] };
  }

  let split;
  if (meals <= 3) split = { breakfast: 0.3, lunch: 0.4, dinner: 0.3 };
  else if (meals === 4) split = { breakfast: 0.27, lunch: 0.35, eveningSnack: 0.12, dinner: 0.26 };
  else split = { breakfast: 0.25, midMorning: 0.1, lunch: 0.3, eveningSnack: 0.1, dinner: 0.25 };
  if (T.pregnant || T.lactating || T.effectiveGoal === "gain" || meals >= 6) { for (const k in split) split[k] *= 0.93; split.bedtime = 0.07; }
  const wt = u.workoutTime && u.workoutTime !== "none" ? u.workoutTime : null;
  if (wt) { for (const k in split) split[k] *= 0.95; split.preWorkout = 0.05; }

  // clock: follow the user's own day (handles night shifts that cross midnight)
  const wake = parseTime(u.wakeTime, 7 * 60);
  let sleep = parseTime(u.sleepTime, 23 * 60);
  if (sleep <= wake) sleep += 1440;
  let span = sleep - wake;
  if (span < 12 * 60 || span > 20 * 60) { sleep = wake + 16 * 60; span = 16 * 60; }
  const at = { breakfast: wake + 60, lunch: wake + span * 0.38, eveningSnack: wake + span * 0.62, dinner: sleep - 150, bedtime: sleep - 30 };
  let post = null;
  if (wt === "morning") { at.preWorkout = wake + 15; at.breakfast = wake + 150; post = "breakfast"; }
  if (wt === "evening") { const w0 = wake + span * 0.72; at.preWorkout = w0 - 40; at.eveningSnack = Math.min(at.eveningSnack, at.preWorkout - 90); post = "dinner"; at.dinner = Math.max(at.dinner, w0 + 75); }
  if (wt === "night") { const w0 = sleep - 210; at.preWorkout = w0 - 40; at.eveningSnack = Math.min(at.eveningSnack, at.preWorkout - 90); post = "dinner"; at.dinner = Math.max(at.dinner, w0 + 75); }
  at.midMorning = (at.breakfast + at.lunch) / 2;
  if (at.bedtime - at.dinner < 60) at.bedtime = at.dinner + 75;
  const slots = Object.entries(split).map(([slot, share]) => ({ slot, pool: slot, share, time: at[slot], post: slot === post }));
  slots.sort((a, b) => a.time - b.time);
  return { mode: "normal", slots };
}

function makeMeal(pick, s, target, u) {
  const portion = Math.min(2.5, Math.max(0.5, Math.round((target / pick.k) * 4) / 4));
  const jain = u.dietType === "jain" && pick.t.includes("O");
  return {
    slot: s.slot, pool: s.pool, label: LABELS[s.slot] + (s.post ? " (post-workout)" : ""), time: fmtTime(s.time), post: !!s.post,
    name: pick.n, portion, target: r0(target),
    k: r0(pick.k * portion), p: r0(pick.p * portion), c: r0(pick.c * portion), f: r0(pick.f * portion),
    note: jain ? "Make without onion & garlic" : "",
    ingredients: (pick.g || []).map((k) => INGREDIENTS[k]?.[0] || k), g: pick.g || [], recipe: pick.r || "",
  };
}

function choose(options, rand, avoid, post) {
  let list = options;
  if (post) list = [...options].sort((a, b) => b.p / b.k - a.p / a.k).slice(0, Math.min(3, options.length)); // protein-rich after training
  let pick;
  for (let i = 0; i < 6; i++) { pick = list[Math.floor(rand() * list.length)]; if (pick.n !== avoid) break; }
  return pick;
}

const sumDay = (meals, tea) => meals.reduce((t, m) => ({ k: t.k + m.k, p: t.p + m.p, c: t.c + m.c, f: t.f + m.f }), { k: tea, p: 0, c: 0, f: 0 });

export function buildPlan(u, seed = "1") {
  const T = computeTargets(u);
  const rand = rng(`${u.email || u.name}|${seed}`);
  const L = layout(u, T);
  if (u.fasting === "if16" && L.mode !== "if16") T.notes.push("Intermittent fasting isn't recommended for you right now (pregnancy, breastfeeding, under 18, underweight, diabetes or kidney issues), so we've kept regular meals.");
  if (L.mode === "ramzan" && (T.pregnant || T.lactating || (u.conditions || []).some((c) => ["diabetes", "kidney"].includes(c)))) T.notes.push("Please check with your doctor before keeping roza — they may advise you not to fast or to adjust medicines.");

  const swaps = u.swaps && typeof u.swaps === "object" ? u.swaps : {};
  const last = {};
  const days = DAYS.map((day, di) => {
    const dayCal = T.zigzag ? T.zigzag.days[di] : T.calories;
    const dayMeals = Math.round(Math.max(dayCal - T.teaKcal, dayCal * 0.75));
    const meals = L.slots.map((s) => {
      const options = pool(s.pool, u);
      const target = dayMeals * s.share;
      const swapped = swaps[`${di}|${s.slot}`] && options.find((o) => o.n === swaps[`${di}|${s.slot}`]);
      const pick = swapped || choose(options, rand, last[s.slot], s.post);
      last[s.slot] = pick.n;
      return makeMeal(pick, s, target, u);
    });
    return { day, meals, total: sumDay(meals, T.teaKcal), calories: dayCal, kind: T.zigzag ? (dayCal > T.calories ? "high" : "low") : null };
  });

  return {
    targets: T, mode: L.mode, days, tea: T.teaKcal ? { cups: Number(u.teaCups), sugar: Number(u.teaSugar) || 0, kcal: T.teaKcal } : null,
    grocery: groceryList(days), fastingDay: fastingMenu(u, T, rand), eatingOut: eatingOutGuide(u),
    tips: buildTips(u, T, L), generatedAt: new Date().toISOString(), seed: String(seed),
  };
}

// ---------- swapping one meal ----------
export function swapOptions(u, plan, di, slot) {
  const meal = plan?.days?.[di]?.meals?.find((m) => m.slot === slot);
  if (!meal) return null;
  const s = { slot: meal.slot, pool: meal.pool, time: 0, post: meal.post };
  const opts = pool(meal.pool, u).filter((o) => o.n !== meal.name);
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  return opts.slice(0, 3).map((o) => ({ ...makeMeal(o, s, meal.target, u), time: meal.time, label: meal.label }));
}
export function isSwapAllowed(u, plan, di, slot, name) {
  const meal = plan?.days?.[di]?.meals?.find((m) => m.slot === slot);
  return !!meal && pool(meal.pool, u).some((o) => o.n === name);
}

// ---------- grocery list ----------
const CAT_ORDER = ["Vegetables", "Fruit", "Dal & pulses", "Grains & flours", "Dairy", "Eggs, meat & fish", "Soy", "Nuts & seeds", "Other"];
export function groceryList(days) {
  const count = {};
  for (const d of days) for (const m of d.meals) for (const k of m.g || []) count[k] = (count[k] || 0) + 1;
  const cats = {};
  for (const [k, n] of Object.entries(count)) {
    const [name, cat] = INGREDIENTS[k] || [k, "Other"];
    (cats[cat] ||= []).push({ key: k, name, meals: n });
  }
  return CAT_ORDER.filter((c) => cats[c]).map((c) => ({ category: c, items: cats[c].sort((a, b) => b.meals - a.meals) }));
}

// ---------- fasting-day menu ----------
function fastingMenu(u, T, rand) {
  const f = u.fasting;
  if (!["navratri", "ekadashi", "jain"].includes(f)) return null;
  const title = { navratri: "Navratri vrat day", ekadashi: "Ekadashi vrat day", jain: "Jain upvas / tithi day" }[f];
  const fu = { ...u, dietType: u.dietType === "vegan" ? "vegan" : f === "jain" ? "jain" : "veg", cuisine: "any", cuisines: ["any"] };
  const plan = [["morning", "Morning", 0.25, "8:00 AM"], ["lunch", "Lunch", 0.35, "1:00 PM"], ["evening", "Evening", 0.12, "5:00 PM"], ["dinner", "Dinner", 0.28, "8:00 PM"]];
  const meals = plan.map(([key, label, share, time]) => {
    const items = FASTING_FOODS[key];
    let opts = items.filter((it) => allowed({ cu: "any", ...it }, fu, 2));
    if (!opts.length) opts = items.filter((it) => allowed({ cu: "any", ...it }, fu, 3));
    if (!opts.length) opts = items;
    const pick = opts[Math.floor(rand() * opts.length)];
    const m = makeMeal({ cu: "any", ...pick }, { slot: "lunch", pool: "fasting", time: 0 }, T.mealCalories * share, u);
    return { ...m, label, time };
  });
  const cautions = [];
  if (T.pregnant || T.lactating) cautions.push("Strict fasting isn't advised during pregnancy or breastfeeding — if you fast, keep eating these small meals and drink plenty of water.");
  if ((u.conditions || []).includes("diabetes")) cautions.push("With diabetes, check your sugar more often on fasting days and don't skip meals.");
  return { title, meals, total: meals.reduce((s, m) => s + m.k, 0), note: "Use sendha namak, and avoid fried vrat snacks like pakoras and chips.", cautions };
}

// ---------- eating out ----------
export function cuisinesOf(u) {
  const list = (Array.isArray(u.cuisines) && u.cuisines.length ? u.cuisines : [u.cuisine || "any"]).filter((c) => own(CUISINES, c));
  return !list.length || list.includes("any") ? ["any"] : list;
}
export function eatingPlacesOf(u) {
  const list = Array.isArray(u.eatingPlaces) && u.eatingPlaces.length ? u.eatingPlaces : [u.eatingPlace || "home"];
  return list.filter((p) => own(EATING_PLACES, p));
}
function eatingOutGuide(u) {
  return eatingPlacesOf(u).map((p) => placeGuide(p)).filter(Boolean);
}
function placeGuide(p) {
  if (p === "tiffin") return { place: p, icon: "🍱", title: "Packing your tiffin", items: [
    "Pack roti and sabzi separately so rotis don't go soggy; dal or curd in a leak-proof box.",
    "Add a small salad box (cucumber, carrot, tomato) — it's the easiest fibre of the day.",
    "Keep a fruit and a handful of roasted chana in your bag for the evening snack.",
    "If you can't carry curd, have buttermilk at the canteen.",
  ] };
  if (p === "hostel") return { place: p, icon: "🏫", title: "Eating smart at the hostel / PG mess", items: [
    "Take 2 rotis, a big bowl of dal and sabzi; go easy on extra rice and anything fried.",
    "Always add curd or buttermilk if the mess has it — cheap, easy protein.",
    "Keep roasted chana, peanuts, bananas and a jar of peanut butter in your room for snacks.",
    "Ask the mess for 2 boiled eggs or a bowl of sprouts at breakfast if they offer it.",
  ] };
  if (p === "eatout") return { place: p, icon: "🍽️", title: "How to order when eating out", items: [
    "North Indian: tandoori roti + dal (not makhani) + tandoori paneer / chicken tikka + salad.",
    "South Indian: idli or plain dosa + sambar; skip extra chutney oil and medu vada.",
    "Gujarati thali: dal, sabzi, 2 rotli, salad and chaas; skip farsan and sweets.",
    "Fast food: grilled sandwich or wrap instead of fried burger; water or fresh lime soda without sugar.",
    "Street food: sprouts chaat, corn cup or fruit chaat are better than pani puri or vada pav.",
    "Ask for less oil and butter — most places will do it.",
  ] };
  return null;
}

// ---------- coach tips ----------
export function buildTips(u, T, L = { mode: "normal" }) {
  const tips = [];
  const cond = new Set(u.conditions || []);
  const goal = T.effectiveGoal;
  if (goal === "lose") tips.push("Aim for 0.5–0.75 kg loss per week. Faster than that usually means you're losing muscle, not fat.", "Hit your protein every day and lift weights 3×/week — this keeps muscle while fat comes off.", "Fill half your plate with vegetables first; they fill you up for very few calories.");
  if (goal === "gain") tips.push("Progressive overload: add a little weight or a rep to your lifts each week.", "Don't skip the bedtime snack — it's an easy 150 kcal toward your surplus.", "Aim for 0.25–0.5 kg gain per week to keep it mostly lean.");
  if (goal === "maintain") tips.push("Keep meals at roughly the same times each day — it makes hunger easier to manage.", "Mix strength training (2–3×/week) with 150 min of brisk walking or cardio.");
  tips.push(`Drink about ${T.water} L (${T.waterGlasses} glasses) of water a day — keep a bottle with you.`);

  // workout
  const wt = u.workoutTime && u.workoutTime !== "none";
  if (wt && u.workoutType === "gym") tips.push("Gym days: your post-workout meal is the protein-rich one — have it within 1–2 hours of training.");
  if (wt && u.workoutType === "cardio") tips.push("Cardio: sip water during long sessions; on runs over an hour, a banana or dates help.");
  if (wt && u.workoutType === "yoga") tips.push("Yoga: practise on a light stomach — keep 2 hours after a full meal, or have just the small pre-workout snack.");
  if (wt && u.workoutType === "sports") tips.push("Sports: have carbs (roti, rice, banana) 2–3 hours before a match and rehydrate with water + a pinch of salt after.");
  if (!wt && goal !== "maintain") tips.push("Even without a gym, 30–45 minutes of brisk walking daily makes a big difference to your results.");

  // routine
  if (u.nightShift) tips.push("Night shift: keep your main meal before the shift, eat light during it, and avoid heavy food in the last 2 hours before you sleep.");
  const sleepH = Number(u.sleepHours);
  if (sleepH && sleepH < 7) tips.push(`You sleep about ${sleepH} hours. Under 7 hours raises hunger hormones — try to add 30–60 minutes.`);
  else tips.push("Sleep 7–9 hours. Poor sleep raises cravings the next day.");

  // tea
  if (Number(u.teaCups) >= 3 || Number(u.teaSugar) >= 2) tips.push(`Chai check: ${u.teaCups} cups with ${u.teaSugar || 0} tsp sugar each is about ${T.teaKcal} kcal a day. Halving the sugar saves ${Math.round(Number(u.teaCups) * 8 * (Number(u.teaSugar) || 0))} kcal daily.`);

  // budget
  if (u.budget === "low") tips.push("Budget protein: eggs, soya chunks, chana, moong, peanuts and curd give the most protein per rupee.");

  // water habit
  const wn = Number(u.waterNow);
  if (wn && wn < T.waterGlasses - 2) tips.push(`You drink about ${wn} glasses now — add one glass with every meal to reach ${T.waterGlasses}.`);

  if (u.smoking === "yes") tips.push("Smoking: quitting is the biggest health upgrade you can make. India's free quitline is 1800-112-356.");
  if (u.alcohol === "regular") tips.push("Alcohol: a drink is roughly 150–250 kcal and slows fat loss. Keep it occasional and never on an empty stomach.");

  if (u.dietType === "vegan") tips.push("As a vegan, ask your doctor about a vitamin B12 supplement and get vitamin D checked.");
  if (["veg", "jain"].includes(u.dietType)) tips.push("Combine dal + grain (like dal-roti or khichdi) for complete protein.");
  if (T.pregnant) tips.push("Pregnancy: take the folic acid, iron and calcium your gynaecologist prescribes.", "Avoid raw/unripe papaya, raw sprouts, unpasteurised milk/cheese, undercooked eggs/meat and high-mercury fish.", "Keep caffeine under 200 mg/day (about 1 cup of coffee).", "Eat small, frequent meals if you have nausea or acidity.");
  if (T.lactating) tips.push("Breastfeeding: drink a glass of water each time you feed.", "Keep taking any calcium / vitamin D your doctor recommended.");

  if (T.zigzag) tips.push(`Zigzag: eat ${T.zigzag.low} kcal Monday–Friday and ${T.zigzag.high} kcal on Saturday and Sunday. Your weekly total stays the same, and the higher days make the diet easier to stick to.`);
  // fasting
  if (L.mode === "if16") tips.push("Intermittent fasting 16:8: eat between 12 PM and 8 PM. Water, black coffee and plain tea are fine outside that window.");
  if (L.mode === "ramzan") tips.push("Ramzan: don't skip sehri — slow carbs (oats, roti) and protein keep you full longer. Drink water between iftar and sehri, not all at once.");

  // conditions
  if (cond.has("diabetes")) tips.push("Diabetes: we've avoided high-GI foods. Pair carbs with protein/fibre and check sugars as advised by your doctor.");
  if (cond.has("bp")) tips.push("High BP: keep salt under 1 tsp a day, skip pickles, papad and packaged snacks.");
  if (cond.has("thyroid")) tips.push("Thyroid: take your tablet on an empty stomach and wait 30–60 min before tea, coffee, soy or calcium.");
  if (cond.has("pcos")) tips.push("PCOS: low-GI carbs + protein at every meal help keep insulin steady. Regular strength training helps a lot.");
  if (cond.has("cholesterol")) tips.push("Cholesterol: prefer mustard/groundnut oil in small amounts, more oats, dal and nuts; limit fried food and ghee.");
  if (cond.has("acidity")) tips.push("Acidity: we've left out spicy dishes. Eat dinner 2–3 hours before bed and limit tea/coffee on an empty stomach.");
  if (cond.has("fattyliver")) tips.push("Fatty liver: cut sugar, sweets, soft drinks and fried food; even 5–7% weight loss improves the liver.");
  if (cond.has("uricacid")) tips.push("Uric acid: we've skipped fish, rajma and chole. Drink plenty of water and avoid alcohol and sugary drinks.");
  if (cond.has("anaemia")) tips.push("Anaemia: pair iron foods (palak, dal, chana, jaggery, eggs) with vitamin C (lemon, amla, orange) and keep tea away from meals.");
  if (cond.has("menopause")) tips.push("Menopause: aim for calcium (curd, milk, paneer, ragi), vitamin D, and strength training to protect your bones.");
  if (u.medicines) tips.push("You take regular medicines — ask your doctor if any foods (grapefruit, high-potassium, vitamin K greens, etc.) need limiting.");
  return tips;
}
