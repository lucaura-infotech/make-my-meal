// Make My Meal — nutrition engine (pure JS, runs on server and in the browser)
import { FOODS, SLOT_LABELS, SLOT_TIMES } from "./foods.js";

export const DIET_TYPES = {
  veg: "Vegetarian",
  egg: "Eggetarian",
  nonveg: "Non-vegetarian",
  vegan: "Vegan",
  jain: "Jain",
};
export const ACTIVITY = {
  sedentary: { label: "Sedentary (desk job, little exercise)", f: 1.2 },
  light: { label: "Lightly active (1–3 workouts/week)", f: 1.375 },
  moderate: { label: "Moderately active (3–5 workouts/week)", f: 1.55 },
  active: { label: "Very active (6–7 workouts/week)", f: 1.725 },
  athlete: { label: "Athlete / physical job", f: 1.9 },
};
export const GOALS = { lose: "Lose fat", maintain: "Stay fit / maintain", gain: "Gain muscle / weight" };
export const CONDITIONS = { diabetes: "Diabetes / pre-diabetes", bp: "High blood pressure", thyroid: "Thyroid (hypo)", pcos: "PCOS / PCOD", cholesterol: "High cholesterol" };
export const ALLERGIES = { dairy: "Lactose / dairy", gluten: "Gluten", nuts: "Nuts / peanuts", soy: "Soy" };
export const CUISINES = { any: "Mix of everything", north: "North Indian", south: "South Indian", guj: "Gujarati", cont: "Continental" };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const r1 = (x) => Math.round(x * 10) / 10;
const r0 = Math.round;

export function bmiCategory(bmi) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Healthy";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

// ---------- validation ----------
const own = (o, k) => typeof k === "string" && Object.hasOwn(o, k);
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
export function computeTargets(u) {
  const w = Number(u.weight), h = Number(u.height), a = Number(u.age);
  const hm = h / 100;
  const bmi = w / (hm * hm);
  const bf = Number(u.bodyFat) || 0;
  const pregnant = u.gender === "female" && u.pregnancy === "pregnant";
  const lactating = u.gender === "female" && u.pregnancy === "breastfeeding";
  const notes = [];

  // BMR: Katch-McArdle when body fat is known, else Mifflin-St Jeor
  const bmr = bf >= 3 && bf <= 60
    ? 370 + 21.6 * w * (1 - bf / 100)
    : 10 * w + 6.25 * h - 5 * a + (u.gender === "male" ? 5 : -161);
  const tdee = bmr * (ACTIVITY[u.activity]?.f || 1.2);

  let goal = u.goal;
  if ((pregnant || lactating) && goal !== "maintain") {
    if (goal === "lose") notes.push(pregnant
      ? "Weight loss is not advised during pregnancy, so your plan focuses on healthy, steady nourishment."
      : "While breastfeeding we keep calories at maintenance + extra so milk supply is protected.");
  }
  if (pregnant || lactating) goal = "maintain"; // calories are set by pregnancy/lactation needs below
  if (goal === "lose" && bmi < 18.5) {
    goal = "maintain";
    notes.push("Your BMI is already below the healthy range, so we've set a maintenance plan instead of fat loss.");
  }
  if (a < 18 && goal === "lose") {
    goal = "maintain";
    notes.push("Under 18 you're still growing, so we don't create a calorie deficit. Focus on activity and whole foods.");
  }

  let cal = tdee;
  if (goal === "lose") cal = Math.max(tdee * 0.8, tdee - 600);
  if (goal === "gain") cal = Math.min(tdee * 1.15, tdee + 450);
  if (pregnant) cal = tdee + ({ 1: 0, 2: 340, 3: 450 }[Number(u.trimester) || 1]);
  if (lactating) cal = tdee + 450;

  const floor = u.gender === "male" ? 1500 : 1200;
  if (cal < floor) { cal = floor; notes.push(`We never go below ${floor} kcal/day — eating less than that makes it hard to get enough nutrients.`); }
  cal = Math.round(cal / 10) * 10;

  // Macros
  const cond = new Set(u.conditions || []);
  let pPerKg = goal === "lose" ? 1.8 : goal === "gain" ? 1.8 : 1.4;
  if (pregnant || lactating) pPerKg = 1.2;
  if (a < 18) pPerKg = Math.min(pPerKg, 1.4);
  const refW = bmi > 27 ? 25 * hm * hm : w; // use healthy reference weight when overweight
  let protein = Math.min(pPerKg * refW, (cal * 0.35) / 4);
  if (pregnant) protein += 10;
  const fatPct = cond.has("cholesterol") ? 0.25 : 0.28;
  const fat = (cal * fatPct) / 9;
  let carbs = (cal - protein * 4 - fat * 9) / 4;

  const water = r1((w * 0.035) + (pregnant ? 0.3 : 0) + (lactating ? 0.7 : 0) + (["active", "athlete"].includes(u.activity) ? 0.5 : 0));
  const idealMin = r1(18.5 * hm * hm), idealMax = r1(24.9 * hm * hm);

  return {
    bmi: r1(bmi), bmiCategory: bmiCategory(bmi), bmr: r0(bmr), tdee: r0(tdee),
    calories: cal, effectiveGoal: goal,
    protein: r0(protein), carbs: r0(carbs), fat: r0(fat), fiber: r0(cal / 1000 * 14),
    water, idealMin, idealMax, notes, pregnant, lactating,
  };
}

// ---------- meal planning ----------
function rng(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function allowed(item, u, strict) {
  const t = item.t;
  const d = u.dietType;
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
  const cond = new Set(u.conditions || []);
  if (strict && (cond.has("diabetes") || cond.has("pcos")) && t.includes("H")) return false;
  if (strict && u.cuisine && u.cuisine !== "any" && item.cu !== "any" && item.cu !== u.cuisine) return "soft";
  return true;
}

function pool(slot, u) {
  const items = FOODS[slot];
  let strict = items.filter((it) => allowed(it, u, true) === true);
  const soft = items.filter((it) => allowed(it, u, true) === "soft");
  if (strict.length < 4) strict = strict.concat(soft);
  if (strict.length < 2) strict = items.filter((it) => allowed(it, u, false));
  return strict;
}

export function buildPlan(u, seed = "1") {
  const T = computeTargets(u);
  const rand = rng(`${u.email || u.name}|${seed}`);
  const meals = Number(u.mealsPerDay) || 5;
  let split;
  if (meals <= 3) split = { breakfast: 0.3, lunch: 0.4, dinner: 0.3 };
  else if (meals === 4) split = { breakfast: 0.27, lunch: 0.35, eveningSnack: 0.12, dinner: 0.26 };
  else split = { breakfast: 0.25, midMorning: 0.1, lunch: 0.3, eveningSnack: 0.1, dinner: 0.25 };
  if (T.pregnant || T.lactating || T.effectiveGoal === "gain" || meals >= 6) {
    const bt = 0.07;
    for (const k of Object.keys(split)) split[k] *= 1 - bt;
    split.bedtime = bt;
  }

  const last = {};
  const days = DAYS.map((day) => {
    let total = { k: 0, p: 0, c: 0, f: 0 };
    const slots = Object.entries(split).map(([slot, share]) => {
      const target = T.calories * share;
      const options = pool(slot, u);
      let pick;
      for (let i = 0; i < 6; i++) { pick = options[Math.floor(rand() * options.length)]; if (pick.n !== last[slot]) break; }
      last[slot] = pick.n;
      const portion = Math.min(2, Math.max(0.5, Math.round((target / pick.k) * 4) / 4));
      const it = { k: r0(pick.k * portion), p: r0(pick.p * portion), c: r0(pick.c * portion), f: r0(pick.f * portion) };
      total = { k: total.k + it.k, p: total.p + it.p, c: total.c + it.c, f: total.f + it.f };
      const jainNote = u.dietType === "jain" && pick.t.includes("O") ? "Make without onion & garlic" : "";
      return { slot, label: SLOT_LABELS[slot], time: SLOT_TIMES[slot], name: pick.n, portion, note: jainNote, ...it };
    });
    return { day, meals: slots, total };
  });

  return { targets: T, days, tips: buildTips(u, T), generatedAt: new Date().toISOString(), seed: String(seed) };
}

export function buildTips(u, T) {
  const tips = [];
  const cond = new Set(u.conditions || []);
  const goal = T.effectiveGoal;
  if (goal === "lose") tips.push("Aim for 0.5–0.75 kg loss per week. Faster than that usually means you're losing muscle, not fat.", "Hit your protein every day and lift weights 3×/week — this keeps muscle while fat comes off.", "Fill half your plate with vegetables first; they fill you up for very few calories.");
  if (goal === "gain") tips.push("Progressive overload: add a little weight or a rep to your lifts each week.", "Don't skip the bedtime snack — it's an easy 150 kcal toward your surplus.", "Aim for 0.25–0.5 kg gain per week to keep it mostly lean.");
  if (goal === "maintain") tips.push("Keep meals at roughly the same times each day — it makes hunger easier to manage.", "Mix strength training (2–3×/week) with 150 min of brisk walking or cardio.");
  tips.push(`Drink about ${T.water} L of water a day — keep a bottle with you.`, "Sleep 7–9 hours. Poor sleep raises cravings the next day.");
  if (u.dietType === "vegan") tips.push("As a vegan, ask your doctor about a vitamin B12 supplement and get vitamin D checked.");
  if (["veg", "jain"].includes(u.dietType)) tips.push("Combine dal + grain (like dal-roti or khichdi) for complete protein.");
  if (T.pregnant) tips.push("Pregnancy: take the folic acid, iron and calcium your gynaecologist prescribes.", "Avoid raw/unripe papaya, raw sprouts, unpasteurised milk/cheese, undercooked eggs/meat and high-mercury fish.", "Keep caffeine under 200 mg/day (about 1 cup of coffee).", "Eat small, frequent meals if you have nausea or acidity.");
  if (T.lactating) tips.push("Breastfeeding: drink a glass of water each time you feed.", "Keep taking any calcium / vitamin D your doctor recommended.");
  if (cond.has("diabetes")) tips.push("Diabetes: we've avoided high-GI foods. Pair carbs with protein/fibre and check sugars as advised by your doctor.");
  if (cond.has("bp")) tips.push("High BP: keep salt under 1 tsp a day, skip pickles, papad and packaged snacks.");
  if (cond.has("thyroid")) tips.push("Thyroid: take your tablet on an empty stomach and wait 30–60 min before tea, coffee, soy or calcium.");
  if (cond.has("pcos")) tips.push("PCOS: low-GI carbs + protein at every meal help keep insulin steady. Regular strength training helps a lot.");
  if (cond.has("cholesterol")) tips.push("Cholesterol: prefer mustard/groundnut oil in small amounts, more oats, dal and nuts; limit fried food and ghee.");
  return tips;
}
