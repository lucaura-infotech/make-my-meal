// Make My Meal — frontend (vanilla JS single-page app)
const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
$("#yr").textContent = new Date().getFullYear();

// ---------- storage + API ----------
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
let token = store.get("mmm_token");
let me = null;

const session = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
  del: (k) => { try { sessionStorage.removeItem(k); } catch {} },
};
// admin token lives in sessionStorage only: it disappears when the tab is closed
const adminSession = { get token() { return session.get("mmm_admin"); }, set token(v) { v ? session.set("mmm_admin", v) : session.del("mmm_admin"); } };

async function api(path, { method = "GET", body, admin = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  const t = admin ? adminSession.token : token;
  if (t) headers.Authorization = `Bearer ${t}`;
  if (window.MMM_LOCAL_API) { // demo build: backend runs in the browser
    const out = await window.MMM_LOCAL_API(method, `/api${path}`, body, headers);
    if (out.status >= 400) throw Object.assign(new Error(out.body.error), { status: out.status });
    return out.body;
  }
  const res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong"), { status: res.status });
  return data;
}

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600);
}
function setSession(t, user) { token = t; me = user; store.set("mmm_token", t); }
function logout() { token = null; me = null; store.del("mmm_token"); if (location.hash === "#/" || !location.hash) route(); else location.hash = "#/"; toast("Logged out. See you at the next meal!"); }

// ---------- option lists ----------
const DIETS = [
  ["veg", "🥦", "Vegetarian", "Dairy OK, no egg/meat"],
  ["egg", "🥚", "Eggetarian", "Veg + eggs"],
  ["nonveg", "🍗", "Non-veg", "Chicken, fish, eggs"],
  ["vegan", "🌱", "Vegan", "Fully plant-based"],
  ["jain", "🪷", "Jain", "No root veg, onion, garlic"],
];
const GOALS = [["lose", "🔥", "Lose fat"], ["maintain", "⚖️", "Stay fit"], ["gain", "💪", "Gain muscle"]];
const ACTIVITY = [
  ["sedentary", "Sedentary — desk job, little exercise"],
  ["light", "Lightly active — 1–3 workouts/week"],
  ["moderate", "Moderately active — 3–5 workouts/week"],
  ["active", "Very active — 6–7 workouts/week"],
  ["athlete", "Athlete / physical job"],
];
const CONDITIONS = [
  ["diabetes", "Diabetes / pre-diabetes"], ["bp", "High BP"], ["thyroid", "Thyroid"], ["pcos", "PCOS / PCOD"], ["cholesterol", "High cholesterol"],
  ["acidity", "Acidity / IBS"], ["fattyliver", "Fatty liver"], ["uricacid", "High uric acid / gout"], ["anaemia", "Anaemia (low iron)"], ["kidney", "Kidney problem"], ["menopause", "Menopause"],
];
const WORKOUT_TIMES = [["none", "🛋️", "I don't work out"], ["morning", "🌅", "Morning"], ["evening", "🌇", "Evening"], ["night", "🌙", "Night"]];
const WORKOUT_TYPES = [["gym", "Gym / weights"], ["cardio", "Walking / running"], ["yoga", "Yoga"], ["sports", "Sports"]];
const DISLIKES = [["paneer", "Paneer"], ["eggs", "Eggs"], ["chicken", "Chicken"], ["fish", "Fish"], ["tofu", "Tofu"], ["soya", "Soya"], ["oats", "Oats"], ["curd", "Curd / raita"], ["milk", "Milk"], ["bhindi", "Bhindi"], ["lauki", "Lauki"], ["cabbage", "Cabbage"], ["palak", "Spinach"], ["rajma", "Rajma"], ["chole", "Chole"], ["peanuts", "Peanuts"], ["quinoa", "Quinoa"], ["banana", "Banana"], ["dates", "Dates"], ["coconut", "Coconut"], ["sprouts", "Sprouts"], ["besan", "Besan"]];
const BUDGETS = [["low", "💰", "Low", "Simple, affordable foods"], ["medium", "💰💰", "Medium", "Everyday mix"], ["high", "💰💰💰", "No limit", "Include quinoa, nuts, berries"]];
const PLACES = [["home", "🏠", "Home-cooked"], ["tiffin", "🍱", "Office tiffin"], ["hostel", "🏫", "Hostel / PG mess"], ["eatout", "🍽️", "Eating out"]];
const FASTING = [["none", "No fasting"], ["navratri", "Navratri"], ["ekadashi", "Ekadashi"], ["jain", "Jain tithi / upvas"], ["ramzan", "Ramzan (roza)"], ["if16", "Intermittent fasting 16:8"]];
const ALLERGIES = [["dairy", "Lactose / dairy"], ["gluten", "Gluten"], ["nuts", "Nuts / peanuts"], ["soy", "Soy"]];
const CUISINES = [["any", "Mix it up"], ["north", "North Indian"], ["south", "South Indian"], ["guj", "Gujarati"], ["cont", "Continental"]];
const label = (list, v) => { const x = list.find((i) => i[0] === v); return x ? (x.length >= 3 ? x[2] : x[1]) : v; };

const tiles = (name, list, val, cls = "", type = "radio") => `<div class="tiles ${cls}">${list.map(([v, ic, t, sub]) => `
  <label class="tile"><input type="${type}" name="${name}" value="${v}" ${[].concat(val).includes(v) ? "checked" : ""} ${type === "radio" ? "required" : ""}><span><em>${ic}</em>${t}${sub ? `<small>${sub}</small>` : ""}</span></label>`).join("")}</div>`;
const chips = (name, list, vals = [], type = "checkbox") => `<div class="chips">${list.map(([v, t]) => `
  <label class="chip"><input type="${type}" name="${name}" value="${v}" ${[].concat(vals).includes(v) ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>`;

function ageFromDob(dob) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob || "")) return "";
  const d = new Date(dob + "T00:00:00"), n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
  return a;
}
const isoYearsAgo = (y) => { const d = new Date(); d.setFullYear(d.getFullYear() - y); return d.toISOString().slice(0, 10); };

const cuisineText = (u) => (u.cuisines?.length ? u.cuisines : [u.cuisine || "any"]).map((c) => label(CUISINES, c)).join(", ");

function formData(form) {
  const fd = new FormData(form); const o = {};
  for (const [k, v] of fd) { if (o[k] !== undefined) o[k] = [].concat(o[k], v); else o[k] = v; }
  for (const k of ["conditions", "allergies", "cuisines"]) if (form.querySelector(`[name=${k}]`)) o[k] = [].concat(o[k] || []);
  return o;
}
function showErr(form, msg) { const e = $(".err", form); e.textContent = msg; e.classList.add("show"); e.scrollIntoView({ block: "center", behavior: "smooth" }); }
async function submitting(form, fn) {
  const btn = form.querySelector("[type=submit]"); const txt = btn.textContent;
  btn.disabled = true; btn.textContent = "Please wait…"; $(".err", form).classList.remove("show");
  try { await fn(); } catch (e) { showErr(form, e.message); } finally { btn.disabled = false; btn.textContent = txt; }
}

// ---------- nav ----------
function renderNav() {
  const here = location.hash.replace(/^#/, "") || "/";
  const on = (p) => (here === p || (p !== "/" && here.startsWith(p)) ? "on" : "");
  $("#nav").innerHTML = me
    ? `<a class="btn-text hide-sm ${on("/")}" href="#/">Home</a><a class="btn-text hide-sm ${on("/dashboard")}" href="#/dashboard">My chart</a><a class="btn-text hide-sm ${on("/profile")}" href="#/profile">Profile</a><button class="btn btn-ghost btn-sm" id="logout">Log out</button>`
    : `<a class="btn-text" href="#/login">Log in</a><a class="btn btn-primary btn-sm" href="#/register">Get started</a>`;
  $("#logout")?.addEventListener("click", logout);
  // phone: app-style bottom tabs when logged in
  let bar = $("#tabbar");
  if (!me) { bar?.remove(); document.body.classList.remove("has-tabbar"); return; }
  if (!bar) { bar = document.createElement("nav"); bar.id = "tabbar"; bar.setAttribute("aria-label", "Main"); document.body.append(bar); }
  document.body.classList.add("has-tabbar");
  bar.innerHTML = [["/", "🏠", "Home"], ["/dashboard", "📅", "My chart"], ["/dashboard/grocery", "🛒", "Grocery"], ["/profile", "👤", "Profile"]]
    .map(([p, i, t]) => `<a href="#${p}" class="${here === p ? "on" : ""}"><span>${i}</span>${t}</a>`).join("");
}

// ---------- pages ----------
function pageHome() {
  if (me) return pageOverview();
  app.innerHTML = `
  <section class="hero"><div class="wrap hero-grid">
    <div>
      <span class="eyebrow">Your personal diet coach</span>
      <h1>Eat right for <em>your</em> body, not someone else's.</h1>
      <p class="lead">Tell us your height, weight and goal. We'll build a 7-day Indian diet chart with the right calories, protein and portions for you.</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="#/register">Get my free diet chart →</a>
        <a class="btn btn-ghost" href="#/login">I already have an account</a>
      </div>
      <div class="trust"><span>Takes 2 minutes</span><span>5 diet types</span><span>Pregnancy-safe options</span></div>
      <p class="bmi-jump"><button type="button" class="btn-text" id="toBmi">📏 Just want to check your BMI? Try the free calculator ↓</button></p>
    </div>
    <div class="plate" aria-hidden="true">
      <div class="plate-ring"></div><div class="plate-seg"></div>
      <div class="plate-center"><div><strong>7-day</strong><small>diet chart</small></div></div>
      <div class="plate-tag t1"><i style="background:var(--lime)"></i>½ plate veggies</div>
      <div class="plate-tag t2"><i style="background:var(--sun)"></i>¼ whole grains</div>
      <div class="plate-tag t3"><i style="background:var(--tomato)"></i>¼ protein</div>
    </div>
  </div></section>

  <section class="section bmi-sec" id="bmi"><div class="wrap">
    <div class="bmi-card">
      <div>
        <span class="eyebrow">Free tool</span>
        <h2>BMI calculator</h2>
        <p class="hint">Body Mass Index compares your weight to your height. It's a quick first check — your full plan also looks at age, activity and goals.</p>
        <form id="bmiForm" novalidate>
          <div class="field"><span class="label">Height</span>
            <div class="chips">${[["cm", "cm"], ["ft", "ft + in"]].map(([v, t]) => `<label class="chip"><input type="radio" name="hunit" value="${v}" ${v === "cm" ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>
            <div id="hcm" class="unit" style="margin-top:8px"><input id="bh" type="number" inputmode="decimal" min="100" max="230" step="0.1" placeholder="e.g. 165" aria-label="Height in cm"><span>cm</span></div>
            <div id="hft" class="row2" style="margin-top:8px" hidden>
              <div class="unit"><input id="bft" type="number" inputmode="numeric" min="3" max="7" placeholder="5" aria-label="Feet"><span>ft</span></div>
              <div class="unit"><input id="bin" type="number" inputmode="decimal" min="0" max="11.9" step="0.5" placeholder="6" aria-label="Inches"><span>in</span></div>
            </div></div>
          <div class="field"><label for="bw">Weight</label><div class="unit"><input id="bw" type="number" inputmode="decimal" min="20" max="300" step="0.1" placeholder="e.g. 68"><span>kg</span></div></div>
          <button class="btn btn-primary" type="submit">Calculate BMI</button>
        </form>
      </div>
      <div id="bmiOut" class="bmi-out" aria-live="polite">
        <div class="bmi-empty"><p class="w-big">?</p><p class="hint">Enter your height and weight to see your BMI.</p></div>
      </div>
    </div>
  </div></section>

  <section class="section"><div class="wrap">
    <h2>Everything a good coach would check</h2>
    <div class="cards">
      <div class="card"><div class="ico">📏</div><h3>BMI, BMR & calories</h3><p>Science-based numbers (Mifflin-St Jeor / Katch-McArdle) for your exact body.</p></div>
      <div class="card"><div class="ico">🥗</div><h3>Your food style</h3><p>Veg, Jain, vegan, eggetarian or non-veg — plus North, South Indian, Gujarati or continental.</p></div>
      <div class="card"><div class="ico">🤰</div><h3>Life-stage aware</h3><p>Pregnancy by trimester and breastfeeding plans that never cut calories unsafely.</p></div>
      <div class="card"><div class="ico">🩺</div><h3>Health friendly</h3><p>Adjusts for diabetes, BP, thyroid, PCOS, cholesterol and food allergies.</p></div>
    </div>
  </div></section>

  <section class="section"><div class="wrap">
    <h2>How it works</h2>
    <div class="steps">
      <div class="step"><h3>Register</h3><p>Name, age, height, weight, goal and your diet type.</p></div>
      <div class="step"><h3>Personalise</h3><p>Pregnancy, health conditions, allergies, cuisine and how many meals you like.</p></div>
      <div class="step"><h3>Eat & track</h3><p>Get your 7-day chart with portions and calories. Print it, or shuffle meals anytime.</p></div>
    </div>
  </div></section>

  <section class="section"><div class="wrap narrow">
    <div class="coach"><div class="avatar">💬</div><p><b>Coach says:</b> There's no "perfect diet" — there's the one you can stick to. That's why every chart here uses everyday Indian food you already like, in the right amounts.</p></div>
  </div></section>`;
  wireBmi();
}

// ---------- free BMI calculator (landing page) ----------
function wireBmi() {
  const f = $("#bmiForm"), out = $("#bmiOut");
  $("#toBmi").onclick = () => $("#bmi").scrollIntoView({ behavior: "smooth", block: "start" });
  f.addEventListener("change", (e) => { if (e.target.name === "hunit") { $("#hcm").hidden = e.target.value !== "cm"; $("#hft").hidden = e.target.value === "cm"; } });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const ft = f.querySelector("[name=hunit]:checked").value === "ft";
    const h = ft ? (Number($("#bft").value) * 12 + (Number($("#bin").value) || 0)) * 2.54 : Number($("#bh").value);
    const w = Number($("#bw").value);
    if (!(h >= 100 && h <= 230) || !(w >= 20 && w <= 300)) {
      out.innerHTML = `<div class="bmi-empty"><p class="w-big">!</p><p class="hint">Please enter a height between 100–230 cm (3'4"–7'6") and a weight between 20–300 kg.</p></div>`;
      return;
    }
    const hm = h / 100, bmi = Math.round((w / (hm * hm)) * 10) / 10;
    const cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : bmi < 30 ? "Overweight" : "Obese";
    const lo = Math.round(18.5 * hm * hm * 10) / 10, hi = Math.round(24.9 * hm * hm * 10) / 10;
    const pct = Math.min(100, Math.max(0, ((bmi - 12) / (40 - 12)) * 100));
    const msg = {
      Underweight: `You're below the healthy range. Gaining about ${Math.round((lo - w) * 10) / 10} kg would bring you to a healthy weight.`,
      Healthy: "You're in the healthy range — great! A good diet keeps you here and builds strength.",
      Overweight: `You're a little above the healthy range. Losing about ${Math.round((w - hi) * 10) / 10} kg would bring you into it.`,
      Obese: `Your BMI is in the obese range. Losing about ${Math.round((w - hi) * 10) / 10} kg would bring you to a healthy weight — steady, safe steps work best.`,
    }[cat];
    try { sessionStorage.setItem("mmm_prefill", JSON.stringify({ height: Math.round(h * 10) / 10, weight: w })); } catch {}
    out.innerHTML = `
      <p class="label" style="margin:0">Your BMI</p>
      <p class="bmi-num">${bmi}</p><span class="pill ${cat}">${cat}</span>
      <div class="gauge"><i style="left:${pct}%"></i></div>
      <div class="gauge-l"><span>Under</span><span>Healthy</span><span>Over</span><span>Obese</span></div>
      <p class="bmi-msg">${msg}</p>
      <p class="hint">Healthy weight for your height: <b>${lo}–${hi} kg</b></p>
      <div class="bmi-cta">
        <p><b>Want to know exactly what to eat?</b> Create a free account to get your daily calories, protein target and a 7-day Indian diet chart made for your body and goal.</p>
        <div class="cta-row"><a class="btn btn-primary" href="#/register">Get my free diet chart →</a><a class="btn btn-ghost" href="#/login">Log in</a></div>
      </div>`;
    out.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function basicsFields(u = {}, withAccount = true) {
  return `
    ${withAccount ? `
    <div class="field"><label for="name">Full name</label><input id="name" name="name" type="text" autocomplete="name" value="${esc(u.name)}" required></div>
    <div class="row2">
      <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="password">Password <span class="hint">(min 6)</span></label><input id="password" name="password" type="password" minlength="6" autocomplete="new-password" required></div>
    </div>` : `<div class="field"><label for="name">Full name</label><input id="name" name="name" type="text" value="${esc(u.name)}" required></div>`}
    <div class="field"><span class="label">I am</span>${tiles("gender", [["male", "👨", "Male"], ["female", "👩", "Female"]], u.gender, "two")}</div>
    <div class="row">
      <div class="field"><label for="dob">Date of birth</label><input id="dob" name="dob" type="date" min="${isoYearsAgo(100)}" max="${isoYearsAgo(13)}" value="${esc(u.dob || "")}" required>${u.age && !u.dob ? `<small class="hint">Now ${esc(u.age)} yrs — add your date of birth</small>` : ""}</div>
      <div class="field"><label for="height">Height</label><div class="unit"><input id="height" name="height" type="number" inputmode="decimal" min="120" max="230" step="0.1" value="${esc(u.height)}" required><span>cm</span></div></div>
      <div class="field"><label for="weight">Weight</label><div class="unit"><input id="weight" name="weight" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${esc(u.weight)}" required><span>kg</span></div></div>
    </div>
    <div class="field"><label for="activity">Activity level</label><select id="activity" name="activity" required>
      <option value="">Choose one…</option>${ACTIVITY.map(([v, t]) => `<option value="${v}" ${u.activity === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <div class="field"><span class="label">My goal</span>${tiles("goal", GOALS, u.goal)}</div>
    <div class="field" id="paceBox" data-pace="${esc(u.plan?.targets?.pace || u.pace || "")}" data-zigzag="${u.zigzag ? "yes" : ""}"></div>
    <div class="field"><span class="label">Diet type</span>${tiles("dietType", DIETS, u.dietType)}</div>`;
}

// ---------- calorie pace chart ----------
const PACE_ALL = ["maintain", "mild_loss", "loss", "extreme_loss", "mild_gain", "gain", "fast_gain"];
const PACE_ROWS = { lose: PACE_ALL, gain: PACE_ALL, maintain: PACE_ALL };
const goalOfPace = (k) => (/loss/.test(k) ? "lose" : /gain/.test(k) ? "gain" : "maintain");
const PACE_DEFAULT = { lose: "loss", gain: "mild_gain", maintain: "maintain" };
const fmtN = (n) => Number(n).toLocaleString("en-IN");
const kgWeek = (kg) => (kg === 0 ? "" : `${Math.abs(kg)} kg/week`);

function zigzagDays(opt, gender) {
  const high = opt.tdee, cal = opt.calories;
  if (cal >= high - 50) return null;
  const low = Math.round((cal * 7 - high * 2) / 5 / 10) * 10;
  if (low < (gender === "male" ? 1500 : 1200)) return { blocked: true };
  return { high, low, days: [low, low, low, low, low, high, high] };
}
function zigzagTable(z) {
  const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return `<table class="zz"><thead><tr>${names.map((d) => `<th>${d}</th>`).join("")}</tr></thead>
    <tbody><tr>${z.days.map((c) => `<td class="${c === z.high ? "hi" : ""}">${fmtN(c)}</td>`).join("")}</tr></tbody></table>
    <p class="hint">Same weekly total as eating ${fmtN(Math.round((z.low * 5 + z.high * 2) / 7 / 10) * 10)} every day — the 2 higher days help you stick with it.</p>`;
}

// interactive: rows are radio buttons named "pace"
function paceChart(options, goal, selected, zigzag, gender) {
  const rows = PACE_ROWS[goal] || PACE_ROWS.maintain;
  const byKey = Object.fromEntries(options.map((o) => [o.key, o]));
  const sel = byKey[selected];
  const z = sel && sel.kg < 0 ? zigzagDays(sel, gender) : null;
  return `<span class="label">How fast? <span class="hint">(daily calories for each pace)</span></span>
    <div class="pace-chart">${rows.map((k) => { const o = byKey[k]; return `${k === "mild_loss" ? `<p class="pace-group">⬇️ Lose weight</p>` : k === "mild_gain" ? `<p class="pace-group">⬆️ Gain weight</p>` : ""}
      <label class="pace-row ${o.allowed ? "" : "off"}">
        <input type="radio" name="pace" value="${o.key}" ${o.key === selected ? "checked" : ""} ${o.allowed ? "" : "disabled"}>
        <span class="pace-l"><b>${esc(o.label)}</b>${o.kg ? `<small>${kgWeek(o.kg)}</small>` : ""}${o.warn && o.allowed ? `<em class="warn">Short-term only</em>` : ""}${o.allowed ? "" : `<em>${esc(o.reason)}</em>`}</span>
        <span class="pace-r"><b>${fmtN(o.calories)}</b><small>${o.pct}%</small><span>Calories/day</span>${o.capped ? `<em>minimum safe level</em>` : ""}</span>
      </label>`; }).join("")}</div>
    ${sel?.kg < 0 && z ? `<div class="zz-box">${chips("zigzag", [["yes", "🔀 Zigzag calorie cycling"]], zigzag ? "yes" : "")}
      <p class="hint">Eat less on weekdays and at maintenance on the weekend — same weekly calories, easier to stick to and helps avoid plateaus.</p>
      ${zigzag ? (z.blocked ? `<div class="callout">Zigzag would take your weekdays below the minimum safe calories, so it isn't available at this pace.</div>` : zigzagTable(z)) : ""}</div>` : ""}`;
}

function wirePace(form, u = {}) {
  const box = $("#paceBox", form);
  let options = null, t = null;
  const state = () => {
    const d = formData(form);
    return { d, goal: d.goal || u.goal || "", pace: d.pace || box.dataset.pace || "", zig: form.querySelector("[name=zigzag]") ? !!form.querySelector("[name=zigzag]:checked") : box.dataset.zigzag === "yes" };
  };
  const draw = () => {
    const { d, goal } = state();
    if (!goal) { box.innerHTML = ""; return; }
    if (!options) { box.innerHTML = `<span class="label">How fast?</span><p class="hint pace-wait">Fill in gender, date of birth, height, weight and activity to see your daily calories.</p>`; return; }
    let { pace, zig } = state();
    const rows = PACE_ROWS[goal] || PACE_ROWS.maintain;
    const ok = (k) => rows.includes(k) && options.find((o) => o.key === k)?.allowed;
    if (!ok(pace)) pace = ok(PACE_DEFAULT[goal]) ? PACE_DEFAULT[goal] : "maintain";
    box.dataset.pace = pace; box.dataset.zigzag = zig ? "yes" : "";
    box.innerHTML = paceChart(options, goal, pace, zig, d.gender || u.gender);
  };
  const fetchOptions = async () => {
    const d = formData(form);
    const body = { gender: d.gender || u.gender, age: d.dob ? ageFromDob(d.dob) : u.age, height: d.height, weight: d.weight, activity: d.activity, bodyFat: u.bodyFat, pregnancy: u.pregnancy, conditions: u.conditions };
    if (!body.gender || !(body.age >= 13) || !body.height || !body.weight || !body.activity) { options = null; return draw(); }
    try { options = (await api("/estimate", { method: "POST", body })).options; } catch { options = null; }
    draw();
  };
  form.addEventListener("input", (e) => { if (["dob", "height", "weight"].includes(e.target.name)) { clearTimeout(t); t = setTimeout(fetchOptions, 350); } });
  form.addEventListener("change", (e) => {
    const n = e.target.name;
    if (["gender", "activity"].includes(n)) fetchOptions();
    else if (n === "goal") { box.dataset.pace = ""; draw(); }
    else if (n === "pace" || n === "zigzag") {
      if (n === "pace") {
        box.dataset.pace = e.target.value;
        const g = form.querySelector(`[name=goal][value=${goalOfPace(e.target.value)}]`); if (g) g.checked = true;
      }
      draw();
    }
  });
  fetchOptions();
}
// explicit zigzag value only when the form has the chart
function paceData(form, d) {
  const box = $("#paceBox", form);
  if (box && box.innerHTML) { d.pace = box.dataset.pace || d.pace; d.zigzag = box.dataset.zigzag === "yes"; }
  else delete d.zigzag;
  return d;
}

function pageRegister() {
  if (me) return (location.hash = "#/");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <div class="progress"><i class="on"></i><i></i><i></i></div>
      <h2>Let's build your plan</h2>
      <p class="hint">Step 1 of 3 — the basics. Be honest with the numbers, coach can't help what he can't see 😉</p>
      <form id="f" novalidate>
        <div class="err"></div>
        ${basicsFields()}
        <div class="form-actions"><span class="hint">Your data stays private to your account.</span><button class="btn btn-primary" type="submit">Create account →</button></div>
      </form>
      <p class="switch">Already registered? <a href="#/login">Log in</a></p>
    </div></div></div>`;
  const f = $("#f");
  try { const pre = JSON.parse(sessionStorage.getItem("mmm_prefill") || "null"); if (pre) { $("#height").value = pre.height; $("#weight").value = pre.weight; } } catch {}
  wirePace(f);
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = paceData(f, formData(f));
    if (!d.gender) return showErr(f, "Please choose male or female.");
    if (!d.dob) return showErr(f, "Please enter your date of birth.");
    const age = ageFromDob(d.dob);
    if (!(age >= 13 && age <= 100)) return showErr(f, "Date of birth must be a real date and you must be 13–100 years old.");
    if (!d.goal) return showErr(f, "Please choose your goal.");
    if (!d.dietType) return showErr(f, "Please choose a diet type.");
    submitting(f, async () => {
      const r = await api("/register", { method: "POST", body: d });
      setSession(r.token, r.user); renderNav();
      toast(`Welcome, ${r.user.name.split(" ")[0]}! Let's personalise more.`);
      location.hash = "#/details";
    });
  });
}

function pageLogin() {
  if (me) return (location.hash = "#/");
  app.innerHTML = `<div class="form-shell"><div class="wrap" style="max-width:460px">
    <div class="panel reveal">
      <h2>Welcome back</h2><p class="hint">Log in to see your diet chart.</p>
      <form id="f" novalidate><div class="err"></div>
        <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
        <button class="btn btn-primary" style="width:100%" type="submit">Log in</button>
      </form>
      <p class="switch">New here? <a href="#/register">Create your free chart</a></p>
    </div></div></div>`;
  const f = $("#f");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(f, async () => {
      const r = await api("/login", { method: "POST", body: formData(f) });
      setSession(r.token, r.user); renderNav();
      location.hash = !r.user.detailsCompleted ? "#/details" : "#/";
    });
  });
}

function detailsFields(u) {
  const fem = u.gender === "female";
  return `
    ${fem ? `
    <div class="field"><span class="label">Are you currently pregnant or breastfeeding?</span>
      ${tiles("pregnancy", [["no", "🙂", "No"], ["pregnant", "🤰", "Pregnant"], ["breastfeeding", "🤱", "Breastfeeding"]], u.pregnancy || "no")}</div>
    <div class="field reveal" id="tri" ${u.pregnancy === "pregnant" ? "" : "hidden"}><span class="label">Which trimester?</span>
      ${chips("trimester", [["1", "1st (0–13 wks)"], ["2", "2nd (14–27 wks)"], ["3", "3rd (28+ wks)"]], String(u.trimester || 1), "radio")}
      <div class="callout">We'll keep you at healthy, steady nourishment — no weight-loss deficit during pregnancy. Please share this chart with your gynaecologist.</div></div>` : ""}
    <div class="field"><label for="bodyFat">Body fat % <span class="hint">(optional — skip if you don't know, we'll calculate without it)</span></label>
      <div class="unit"><input id="bodyFat" name="bodyFat" type="number" inputmode="decimal" min="3" max="60" step="0.1" value="${esc(u.bodyFat || "")}" placeholder="Leave blank if unsure"><span>%</span></div>
      <button type="button" class="btn-text est-toggle" id="estToggle" aria-expanded="false">📏 Don't know? Estimate it with a measuring tape</button>
      <div class="estimator reveal" id="estimator" hidden>
        <p class="hint">Use a soft tape, measure on bare skin, relaxed (don't suck in!). This is the US Navy method — usually within 3–4%.</p>
        <div class="row">
          <div class="field"><label for="estNeck">Neck</label><div class="unit"><input id="estNeck" type="number" inputmode="decimal" step="0.1" placeholder="just below Adam's apple"><span>cm</span></div></div>
          <div class="field"><label for="estWaist">Waist</label><div class="unit"><input id="estWaist" type="number" inputmode="decimal" step="0.1" placeholder="${fem ? "narrowest point" : "at belly button"}"><span>cm</span></div></div>
          ${fem ? `<div class="field"><label for="estHip">Hips</label><div class="unit"><input id="estHip" type="number" inputmode="decimal" step="0.1" placeholder="widest point"><span>cm</span></div></div>` : ""}
        </div>
        <div class="est-result"><span id="estOut">Enter your measurements</span><button type="button" class="btn btn-lime btn-sm" id="estUse" disabled>Use this</button></div>
      </div></div>
    <div class="field"><span class="label">Any health conditions? <span class="hint">(select all that apply)</span></span>${chips("conditions", CONDITIONS.filter(([k]) => k !== "menopause" || fem), u.conditions)}</div>
    <div class="field"><span class="label">Do you take regular medicines?</span>${chips("medicines", [["no", "No"], ["yes", "Yes"]], u.medicines ? "yes" : "no", "radio")}</div>
    <div class="field"><span class="label">Food allergies / intolerances</span>${chips("allergies", ALLERGIES, u.allergies)}</div>
    <div class="field"><span class="label">Favourite cuisine <span class="hint">(select all you like)</span></span>${chips("cuisines", CUISINES, u.cuisines?.length ? u.cuisines : [u.cuisine || "any"])}</div>
    <div class="field"><span class="label">Meals per day</span>${chips("mealsPerDay", [["3", "3 meals"], ["4", "4 meals"], ["5", "5 meals"], ["6", "6 meals"]], String(u.mealsPerDay || 5), "radio")}</div>`;
}

// US Navy body-fat formula (all measurements in cm)
function navyBodyFat(gender, height, neck, waist, hip) {
  const L = Math.log10;
  const bf = gender === "male"
    ? 495 / (1.0324 - 0.19077 * L(waist - neck) + 0.15456 * L(height)) - 450
    : 495 / (1.29579 - 0.35004 * L(waist + hip - neck) + 0.221 * L(height)) - 450;
  return Number.isFinite(bf) && bf >= 3 && bf <= 60 ? Math.round(bf * 10) / 10 : null;
}

function wireDetails(form) {
  form.addEventListener("change", (e) => {
    if (e.target.name === "pregnancy") $("#tri", form).hidden = e.target.value !== "pregnant";
    if (e.target.name === "cuisines") { // "Mix it up" and specific cuisines exclude each other
      const boxes = [...form.querySelectorAll("[name=cuisines]")], any = boxes.find((b) => b.value === "any");
      if (e.target.value === "any" && e.target.checked) boxes.forEach((b) => { if (b !== any) b.checked = false; });
      else if (e.target.checked) any.checked = false;
      if (!boxes.some((b) => b.checked)) any.checked = true;
    }
  });
  // estimator (re-wired with event delegation so it survives re-renders on the profile page)
  let est = null;
  form.addEventListener("click", (e) => {
    if (e.target.id === "estToggle") {
      const box = $("#estimator", form); box.hidden = !box.hidden;
      e.target.setAttribute("aria-expanded", String(!box.hidden));
      if (!box.hidden) $("#estNeck", form).focus();
    }
    if (e.target.id === "estUse" && est) {
      $("#bodyFat", form).value = est; $("#estimator", form).hidden = true;
      $("#estToggle", form).setAttribute("aria-expanded", "false");
      toast(`Body fat set to ${est}% 👍`);
    }
  });
  form.addEventListener("input", (e) => {
    if (!e.target.id?.startsWith("est")) return;
    const gender = form.querySelector("[name=gender]:checked")?.value || me?.gender;
    const height = Number(form.querySelector("#height")?.value || me?.height);
    const n = (id) => Number($(id, form)?.value) || 0;
    const neck = n("#estNeck"), waist = n("#estWaist"), hip = n("#estHip");
    const ready = neck > 0 && waist > 0 && (gender === "male" || hip > 0);
    est = ready ? navyBodyFat(gender, height, neck, waist, hip) : null;
    $("#estOut", form).innerHTML = !ready ? "Enter your measurements"
      : est ? `Estimated body fat: <b>${est}%</b>` : "Those numbers don't look right — please re-measure (waist should be bigger than neck).";
    $("#estUse", form).disabled = !est;
  });
}

function lifestyleFields(u) {
  const t = u.plan?.targets;
  const wt = u.workoutTime || "none";
  const minDate = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  return `
    <h3 class="sec-title">🎯 Your target</h3>
    <div class="row2">
      <div class="field"><label for="targetWeight">Target weight <span class="hint">(optional)</span></label><div class="unit"><input id="targetWeight" name="targetWeight" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${esc(u.targetWeight ?? "")}" placeholder="${t ? `healthy: ${t.idealMin}–${t.idealMax}` : "e.g. 65"}"><span>kg</span></div></div>
      <div class="field"><label for="targetDate">By when? <span class="hint">(optional)</span></label><input id="targetDate" name="targetDate" type="date" min="${minDate}" value="${esc(u.targetDate || "")}"></div>
    </div>
    <h3 class="sec-title">🏋️ Workout</h3>
    <div class="field"><span class="label">When do you usually work out?</span>${tiles("workoutTime", WORKOUT_TIMES, wt)}</div>
    <div class="field" id="wtype" ${wt === "none" ? "hidden" : ""}><span class="label">What kind?</span>${chips("workoutType", WORKOUT_TYPES, u.workoutType || "gym", "radio")}</div>
    <h3 class="sec-title">⏰ Your day</h3>
    <div class="row2">
      <div class="field"><label for="wakeTime">Wake-up time</label><input id="wakeTime" name="wakeTime" type="time" value="${esc(u.wakeTime || "07:00")}"></div>
      <div class="field"><label for="sleepTime">Bedtime</label><input id="sleepTime" name="sleepTime" type="time" value="${esc(u.sleepTime || "23:00")}"></div>
    </div>
    <div class="field">${chips("nightShift", [["yes", "🌙 I work night shifts"]], u.nightShift ? "yes" : "")}<p class="hint">Meal times will follow your own day — even if you sleep in the daytime.</p></div>
    <h3 class="sec-title">🍽️ Food preferences</h3>
    <div class="field"><span class="label">Foods you don't eat or dislike</span>${chips("dislikes", DISLIKES, u.dislikes)}</div>
    <div class="field"><label for="dislikeOther">Anything else? <span class="hint">(comma separated, e.g. mushroom, brinjal)</span></label><input id="dislikeOther" name="dislikeOther" type="text" maxlength="80" value="${esc(u.dislikeOther || "")}"></div>
    <div class="field"><span class="label">Food budget</span>${tiles("budget", BUDGETS, u.budget || "medium")}</div>
    <div class="field"><span class="label">Where do you usually eat? <span class="hint">(select all that apply)</span></span>${tiles("eatingPlaces", PLACES, u.eatingPlaces?.length ? u.eatingPlaces : [u.eatingPlace || "home"], "two", "checkbox")}</div>
    <h3 class="sec-title">☕ Tea & coffee</h3>
    <div class="row2">
      <div class="field"><label for="teaCups">Cups a day (with milk)</label><select id="teaCups" name="teaCups">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${Number(u.teaCups || 0) === n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="field"><label for="teaSugar">Sugar per cup</label><select id="teaSugar" name="teaSugar">${[0, 0.5, 1, 1.5, 2, 3, 4].map((n) => `<option value="${n}" ${Number(u.teaSugar || 0) === n ? "selected" : ""}>${n} tsp</option>`).join("")}</select></div>
    </div>
    <h3 class="sec-title">🙏 Fasting</h3>
    <div class="field"><span class="label">Do you keep any fasts?</span>${chips("fasting", FASTING, u.fasting || "none", "radio")}</div>
    <h3 class="sec-title">💧 Lifestyle</h3>
    <div class="row2">
      <div class="field"><label for="waterNow">Glasses of water you drink now</label><input id="waterNow" name="waterNow" type="number" inputmode="numeric" min="0" max="20" value="${esc(u.waterNow ?? "")}" placeholder="e.g. 6"></div>
      <div class="field"><label for="sleepHours">Hours of sleep</label><input id="sleepHours" name="sleepHours" type="number" inputmode="decimal" min="3" max="12" step="0.5" value="${esc(u.sleepHours ?? "")}" placeholder="e.g. 7"></div>
    </div>
    <div class="row2">
      <div class="field"><span class="label">Do you smoke?</span>${chips("smoking", [["no", "No"], ["yes", "Yes"]], u.smoking || "no", "radio")}</div>
      <div class="field"><span class="label">Alcohol</span>${chips("alcohol", [["none", "Never"], ["occasional", "Sometimes"], ["regular", "Weekly+"]], u.alcohol || "none", "radio")}</div>
    </div>`;
}
function wireLifestyle(form) {
  form.addEventListener("change", (e) => { if (e.target.name === "workoutTime") $("#wtype", form).hidden = e.target.value === "none"; });
}
// unchecked boxes/radios aren't sent by forms — make "nothing selected" explicit
function lifestyleData(form) {
  const d = formData(form);
  d.nightShift = d.nightShift === "yes";
  d.dislikes = [].concat(d.dislikes || []);
  if (form.querySelector("[name=eatingPlaces]")) d.eatingPlaces = [].concat(d.eatingPlaces || []);
  return d;
}

function pageDetails() {
  if (!me) return (location.hash = "#/login");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <div class="progress"><i class="on"></i><i class="on"></i><i></i></div>
      <h2>Nice, ${esc(me.name.split(" ")[0])}! A few health questions</h2>
      <p class="hint">Step 2 of 3 — these unlock a safer, more personal plan.</p>
      <form id="f" novalidate><div class="err"></div>
        ${detailsFields(me)}
        <div class="form-actions"><button type="button" class="btn-text" id="skip">Skip for now</button><button class="btn btn-primary" type="submit">Next: your routine →</button></div>
      </form>
    </div></div></div>`;
  const f = $("#f"); wireDetails(f);
  $("#skip").onclick = () => (location.hash = "#/lifestyle");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(f, async () => {
      const r = await api("/profile", { method: "PUT", body: { ...formData(f), detailsCompleted: true } });
      me = r.user; location.hash = "#/lifestyle";
    });
  });
}

function pageLifestyle() {
  if (!me) return (location.hash = "#/login");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <div class="progress"><i class="on"></i><i class="on"></i><i class="on"></i></div>
      <h2>Last step: your routine</h2>
      <p class="hint">Step 3 of 3 — so meal times, foods and portions fit your real life.</p>
      <form id="f" novalidate><div class="err"></div>
        ${lifestyleFields(me)}
        <div class="form-actions"><button type="button" class="btn-text" id="skip">Skip for now</button><button class="btn btn-primary" type="submit">Show my diet chart →</button></div>
      </form>
    </div></div></div>`;
  const f = $("#f"); wireLifestyle(f);
  $("#skip").onclick = () => (location.hash = "#/dashboard");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(f, async () => {
      const r = await api("/profile", { method: "PUT", body: { ...lifestyleData(f), detailsCompleted: true } });
      me = r.user; toast("Your chart is ready 🎉"); location.hash = "#/dashboard";
    });
  });
}

function pageProfile() {
  if (!me) return (location.hash = "#/login");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <h2>Update your details</h2><p class="hint">Change anything — your chart recalculates instantly.</p>
      <form id="f" novalidate><div class="err"></div>
        <details class="fold" open><summary>👤 Basics</summary>${basicsFields(me, false)}</details>
        <details class="fold"><summary>🩺 Health</summary><div id="more">${detailsFields(me)}</div></details>
        <details class="fold"><summary>⏰ Routine, food & lifestyle</summary>${lifestyleFields(me)}</details>
        <div class="form-actions"><a class="btn-text" href="#/dashboard">Cancel</a><button class="btn btn-primary" type="submit">Save & update chart</button></div>
      </form>
      <details class="fold" style="margin-top:16px"><summary>🔒 Change password</summary>${pwForm(false)}</details>
    </div></div></div>`;
  const f = $("#f"); wireDetails(f); wireLifestyle(f); wirePace(f, me);
  wirePw($("#pwf"), () => pageProfile());
  f.addEventListener("change", (e) => {
    if (e.target.name === "gender") { const cur = { ...me, ...formData(f), gender: e.target.value }; $("#more").innerHTML = detailsFields(cur); }
  });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(f, async () => {
      const r = await api("/profile", { method: "PUT", body: { ...paceData(f, lifestyleData(f)), detailsCompleted: true } });
      me = r.user; toast("Saved — chart updated 💪"); location.hash = "#/dashboard";
    });
  });
}

// ---------- password change (forced after an admin reset) ----------
const pwForm = (forced) => `<form id="pwf" novalidate><div class="err"></div>
  <div class="field"><label for="pcur">${forced ? "Current password (your date of birth as DDMMYYYY)" : "Current password"}</label><input id="pcur" name="current" type="password" autocomplete="current-password" required></div>
  <div class="field"><label for="pnew">New password <span class="hint">(min 6, not your date of birth)</span></label><input id="pnew" name="password" type="password" minlength="6" autocomplete="new-password" required></div>
  <div class="field"><label for="pcon">Confirm new password</label><input id="pcon" name="confirm" type="password" autocomplete="new-password" required></div>
  <button class="btn btn-primary" type="submit">Save new password</button></form>`;
function wirePw(form, after) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(form, async () => {
      const d = formData(form);
      if (d.password !== d.confirm) throw new Error("New passwords don't match.");
      const r = await api("/password", { method: "POST", body: { current: d.current, password: d.password } });
      setSession(r.token, r.user); toast("Password changed 🔒"); after();
    });
  });
}
function pageSetPassword() {
  app.innerHTML = `<div class="form-shell"><div class="wrap" style="max-width:460px"><div class="panel reveal">
    <span class="eyebrow">Security</span><h2>Set a new password</h2>
    <p class="hint">Your password was reset to your date of birth by our team. Please choose a new one to keep your account safe.</p>
    ${pwForm(true)}</div></div></div>`;
  wirePw($("#pwf"), () => { location.hash = "#/"; route(); });
}

// ---------- dashboard ----------
let activeDay = Math.max(0, (new Date().getDay() + 6) % 7);
const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const niceDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function mealRows(day, di, interactive = true) {
  return day.meals.map((m) => `
    <div class="meal" data-slot="${esc(m.slot)}">
      <div class="when"><strong>${esc(m.label)}</strong><small>${esc(m.time)}</small></div>
      <div class="what">${esc(m.name)}
        <small>${m.portion === 1 ? "1 standard serving" : `${m.portion}× standard serving`} · P ${m.p}g · C ${m.c}g · F ${m.f}g</small>
        ${m.note ? `<small class="jain">🪷 ${esc(m.note)}</small>` : ""}
        ${interactive ? `<div class="meal-actions no-print"><button type="button" class="chip-btn" data-act="recipe">📖 Recipe</button><button type="button" class="chip-btn" data-act="swap">🔄 Swap</button></div>
        <div class="recipe" hidden><p><b>You'll need:</b> ${esc(m.ingredients.join(", "))}</p><p>${esc(m.recipe)}</p></div>
        <div class="swaps" hidden></div>` : ""}
      </div>
      <div class="kcal">${m.k}<small>kcal</small></div>
    </div>`).join("") + (me.plan.tea ? `<div class="meal tea"><div class="when"><strong>☕ Tea/coffee</strong><small>through the day</small></div><div class="what">${me.plan.tea.cups} cup${me.plan.tea.cups > 1 ? "s" : ""} with ${me.plan.tea.sugar} tsp sugar each<small>already counted in your calories</small></div><div class="kcal">${me.plan.tea.kcal}<small>kcal</small></div></div>` : "");
}

function streak(checkins = {}) {
  let n = 0; const d = new Date();
  if (!checkins[localDate(d)]?.f) d.setDate(d.getDate() - 1); // today not done yet → count from yesterday
  while (["yes", "partly"].includes(checkins[localDate(d)]?.f)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function sparkline(weights, target) {
  if (!weights || weights.length < 2) return "";
  const W = 300, H = 70, pad = 6;
  const vals = weights.map((w) => w.kg).concat(target ? [target] : []);
  const lo = Math.min(...vals) - 0.5, hi = Math.max(...vals) + 0.5;
  const x = (i) => pad + (i / (weights.length - 1)) * (W - 2 * pad);
  const y = (v) => H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad);
  const pts = weights.map((w, i) => `${x(i).toFixed(1)},${y(w.kg).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Weight trend">
    ${target ? `<line x1="0" x2="${W}" y1="${y(target)}" y2="${y(target)}" class="spark-target"/>` : ""}
    <polyline points="${pts}" class="spark-line"/>${weights.map((w, i) => `<circle cx="${x(i)}" cy="${y(w.kg)}" r="3" class="spark-dot"/>`).join("")}</svg>`;
}

function progressCard(T) {
  const ws = me.weights || [];
  const start = ws[0]?.kg ?? me.weight;
  const change = Math.round((me.weight - start) * 10) / 10;
  const tg = T.target;
  let goalLine = "Set a target weight in <a href=\"#/profile\">your details</a> to see your finish date.";
  if (tg?.reached) goalLine = `🎉 You've reached your target of <b>${tg.target} kg</b>!`;
  else if (tg) goalLine = `Target <b>${tg.target} kg</b> · ${Math.abs(tg.diff)} kg to go · about <b>${tg.weeks} weeks</b> at ${tg.rate} kg/week → <b>${niceDate(tg.eta)}</b>`;
  const lastLog = ws.length ? ws[ws.length - 1].date : null;
  return `<div class="chart-wrap progress-card">
    <div class="row-head"><h3>📈 Your progress</h3><span class="hint">${ws.length} weigh-in${ws.length === 1 ? "" : "s"}</span></div>
    <div class="prog-nums"><div><small>Started</small><b>${start} kg</b></div><div><small>Now</small><b>${me.weight} kg</b></div><div><small>Change</small><b class="${change < 0 ? "down" : change > 0 ? "up" : ""}">${change > 0 ? "+" : ""}${change} kg</b></div></div>
    ${sparkline(ws, tg?.target)}
    <p class="goal-line">${goalLine}</p>
    <form id="wform" class="inline-form no-print"><div class="unit"><input id="wnew" name="weight" type="number" inputmode="decimal" step="0.1" min="30" max="250" placeholder="Today's weight" required><span>kg</span></div><button class="btn btn-primary btn-sm" type="submit">Log weight</button></form>
    <p class="hint">${lastLog === localDate() ? "✅ Logged today." : "Weigh once a week, same day, in the morning before breakfast."}</p>
  </div>`;
}

function checkinCard(T) {
  const today = localDate();
  const c = (me.checkins || {})[today] || {};
  const w = c.w || 0, goal = T.waterGlasses;
  const s = streak(me.checkins);
  return `<div class="chart-wrap checkin-card no-print">
    <div class="row-head"><h3>✅ Today's check-in</h3><span class="streak">${s ? `🔥 ${s}-day streak` : "Start your streak today"}</span></div>
    <p class="label">Did you follow today's plan?</p>
    <div class="seg" id="followed">${[["yes", "💪 Yes"], ["partly", "👍 Partly"], ["no", "😅 Not today"]].map(([v, t]) => `<button type="button" data-v="${v}" class="${c.f === v ? "on" : ""}">${t}</button>`).join("")}</div>
    <p class="label" style="margin-top:14px">Water today: <b>${w} / ${goal} glasses</b></p>
    <div class="glasses" id="glasses">${Array.from({ length: Math.max(goal, w) }, (_, i) => `<button type="button" data-i="${i + 1}" class="${i < w ? "full" : ""}" aria-label="${i + 1} glasses">💧</button>`).join("")}</div>
  </div>`;
}

function groceryCard(plan) {
  let ticked = {}; try { ticked = JSON.parse(localStorage.getItem(`mmm_grocery_${plan.seed}`) || "{}"); } catch {}
  return `<div class="chart-wrap" id="grocery">
    <div class="row-head"><h3>🛒 Grocery list for the week</h3><span class="hint">tick what you have</span></div>
    <div class="grocery">${plan.grocery.map((c) => `<div class="gcat"><h4>${esc(c.category)}</h4>${c.items.map((i) => `
      <label class="gitem"><input type="checkbox" data-k="${esc(i.key)}" ${ticked[i.key] ? "checked" : ""}><span>${esc(i.name)}</span><small>${i.meals} meal${i.meals > 1 ? "s" : ""}</small></label>`).join("")}</div>`).join("")}</div>
    <p class="hint">Plus pantry basics: oil, ghee, salt, spices, ginger-garlic, green chillies.</p>
    <div class="actions no-print"><a class="btn btn-lime btn-sm" id="gshare" target="_blank" rel="noopener">📲 Share on WhatsApp</a><button type="button" class="btn btn-ghost btn-sm" id="gcopy">📋 Copy list</button></div>
  </div>`;
}

function remindersCard() {
  const r = me.reminders || { channel: "none", time: "07:00" };
  return `<div class="chart-wrap no-print" id="remind">
    <h3>🔔 Daily plan reminder</h3>
    <p class="hint">Get each morning's meals sent to you. We're switching sending on soon — save your choice now and you'll start receiving them automatically.</p>
    <form id="rform"><div class="err"></div>
      ${chips("channel", [["none", "Off"], ["email", "📧 Email"], ["whatsapp", "💬 WhatsApp"]], r.channel || "none", "radio")}
      <div class="row2" style="margin-top:12px">
        <div class="field" id="rphone" ${r.channel === "whatsapp" ? "" : "hidden"}><label for="phone">WhatsApp number</label><input id="phone" name="phone" type="tel" inputmode="tel" placeholder="98765 43210" value="${esc(r.phone || "")}"></div>
        <div class="field"><label for="rtime">Send at</label><input id="rtime" name="time" type="time" value="${esc(r.time || "07:00")}"></div>
      </div>
      <button class="btn btn-primary btn-sm" type="submit">Save reminder</button>
    </form></div>`;
}

function dayText(d) {
  return `*${d.day} — Make My Meal*\n` + d.meals.map((m) => `${m.time} ${m.label}: ${m.name}${m.portion !== 1 ? ` (${m.portion}×)` : ""} — ${m.k} kcal`).join("\n") + `\nTotal ≈ ${d.total.k} kcal`;
}

function pageDashboard() {
  if (!me) return (location.hash = "#/login");
  const { plan } = me; const T = plan.targets;
  const pct = Math.min(100, Math.max(0, ((T.bmi - 12) / (40 - 12)) * 100));
  const pc = T.protein * 4, cc = T.carbs * 4, fc = T.fat * 9, tot = pc + cc + fc;
  const goalTxt = { lose: "Fat loss", maintain: "Maintenance", gain: "Muscle gain" }[T.effectiveGoal];
  const modeTxt = { if16: " · 16:8 fasting", ramzan: " · Ramzan" }[plan.mode] || "";
  const extra = [];
  if (T.pregnant) extra.push(`🤰 Pregnant · trimester ${me.trimester || 1}`);
  if (T.lactating) extra.push("🤱 Breastfeeding");
  if (me.workoutTime && me.workoutTime !== "none") extra.push(`🏋️ ${label(WORKOUT_TIMES, me.workoutTime)} ${label(WORKOUT_TYPES, me.workoutType || "gym").toLowerCase()}`);
  if (me.fasting && me.fasting !== "none") extra.push(`🙏 ${label(FASTING, me.fasting)}`);
  (me.conditions || []).forEach((c) => extra.push(label(CONDITIONS, c)));
  (me.allergies || []).forEach((c) => extra.push(`No ${label(ALLERGIES, c).toLowerCase()}`));
  if ((me.dislikes || []).length) extra.push(`Skipping: ${me.dislikes.map((d) => label(DISLIKES, d)).join(", ")}`);
  const fd = plan.fastingDay, eo = plan.eatingOut;
  const needsMore = !me.detailsCompleted || !me.wakeTime;

  app.innerHTML = `<div class="dash"><div class="wrap">
    <div class="dash-head">
      <div><h2>${esc(me.name.split(" ")[0])}'s diet chart</h2><p>${goalTxt} plan · ${T.calories} kcal/day${modeTxt}</p></div>
      <div class="actions no-print">
        <button class="btn btn-lime btn-sm" id="shuffle">🔄 New meal ideas</button>
        <a class="btn btn-ghost btn-sm" href="#/profile">✏️ Edit details</a>
        <button class="btn btn-primary btn-sm" id="print">⬇️ Print / PDF</button>
      </div>
    </div>
    <div class="profile-strip">
      <span>${me.gender === "male" ? "👨 Male" : "👩 Female"} · ${esc(me.age)} yrs</span><span>${esc(me.height)} cm · ${esc(me.weight)} kg</span>
      <span>${esc(label(DIETS, me.dietType))}</span><span>${esc(cuisineText(me))}</span>
      ${extra.map((x) => `<span>${esc(x)}</span>`).join("")}
    </div>
    ${needsMore ? `<div class="note no-print">👉 <a href="#/${!me.detailsCompleted ? "details" : "lifestyle"}">Answer a few more questions</a> (health, routine, food likes, fasting) to make this plan fit you better.</div>` : ""}
    <div class="stats">
      <div class="stat"><div class="k">BMI</div><div class="v">${T.bmi}</div><span class="pill ${T.bmiCategory}">${T.bmiCategory}</span><div class="gauge"><i style="left:${pct}%"></i></div><div class="s" style="margin-top:8px">Healthy weight for you: ${T.idealMin}–${T.idealMax} kg</div></div>
      <div class="stat"><div class="k">Daily calories</div><div class="v">${T.calories} <small>kcal</small></div><div class="s">BMR ${T.bmr} · Maintenance ${T.tdee}${T.teaKcal ? ` · incl. ${T.teaKcal} from tea` : ""}</div></div>
      <div class="stat"><div class="k">Macros / day</div>
        <div class="macro-bar"><span style="width:${(pc / tot) * 100}%"></span><span style="width:${(cc / tot) * 100}%"></span><span style="width:${(fc / tot) * 100}%"></span></div>
        <div class="legend"><span><i style="background:var(--tomato)"></i>Protein ${T.protein}g</span><span><i style="background:var(--sun)"></i>Carbs ${T.carbs}g</span><span><i style="background:var(--sky)"></i>Fat ${T.fat}g</span></div>
        <div class="s" style="margin-top:6px">Fibre: ${T.fiber}g+</div></div>
      <div class="stat"><div class="k">Water</div><div class="v">${T.water} <small>L/day</small></div><div class="s">≈ ${T.waterGlasses} glasses</div></div>
    </div>
    ${T.notes.length ? `<div class="notes">${T.notes.map((n) => `<div class="note">⚠️ ${esc(n)}</div>`).join("")}</div>` : ""}
    ${T.options ? `<div class="chart-wrap no-print"><div class="row-head"><h3>🎯 Your calorie plan</h3><span class="hint">tap a row to switch</span></div>
      <form id="paceForm"><div class="err"></div><div id="paceBox" data-pace="${esc(T.pace)}" data-zigzag="${T.zigzag ? "yes" : ""}">${paceChart(T.options, me.goal, T.pace, !!me.zigzag, me.gender)}</div></form></div>` : ""}
    <div class="grid2">${progressCard(T)}${checkinCard(T)}</div>
    <div class="chart-wrap" id="plan">
      <div class="tabs no-print" role="tablist">${plan.days.map((d, i) => `<button role="tab" data-i="${i}" aria-selected="${i === activeDay}">${d.day.slice(0, 3)}</button>`).join("")}</div>
      <div id="day" class="no-print"></div>
      <div class="print-only">${plan.days.map((d, i) => `<div class="day-print"><h3>${d.day} — ${d.total.k} kcal</h3>${mealRows(d, i, false)}</div>`).join("")}</div>
    </div>
    ${fd ? `<div class="chart-wrap"><h3>🙏 ${esc(fd.title)} menu</h3><p class="hint">Use this on your fasting days instead of the regular plan · about ${fd.total} kcal. ${esc(fd.note)}</p>
      ${fd.cautions.map((c) => `<div class="note">⚠️ ${esc(c)}</div>`).join("")}
      ${fd.meals.map((m) => `<div class="meal"><div class="when"><strong>${esc(m.label)}</strong><small>${esc(m.time)}</small></div><div class="what">${esc(m.name)}<small>${m.portion === 1 ? "1 serving" : `${m.portion}× serving`} · ${esc(m.recipe)}</small></div><div class="kcal">${m.k}<small>kcal</small></div></div>`).join("")}</div>` : ""}
    <div class="grid2">${groceryCard(plan)}<div>${[].concat(eo || []).map((g) => `<div class="chart-wrap"><h3>${g.icon || "🍽️"} ${esc(g.title)}</h3><ul class="sec">${g.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("")}${remindersCard()}</div></div>
    <h2 style="margin-top:28px">Coach's tips for you</h2>
    <div class="tips">${plan.tips.map((t) => `<div class="tip">${esc(t)}</div>`).join("")}</div>
    <p class="hint" style="margin-top:20px">Portions are relative to a normal home serving (1 roti ≈ 30 g atta, 1 bowl ≈ 150–200 g cooked). Tap 🔄 Swap on any meal for alternatives with similar calories.</p>
  </div></div>`;

  const showDay = (i) => {
    activeDay = i; const d = plan.days[i];
    app.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.i === i)));
    $("#day").innerHTML = `<div class="day-total"><b>${d.day}</b>${d.kind ? `<span class="day-kind ${d.kind}">${d.kind === "high" ? "⬆️ Higher day" : "⬇️ Lower day"} · target ${d.calories} kcal</span>` : ""}<span>${d.total.k} kcal · P ${d.total.p}g · C ${d.total.c}g · F ${d.total.f}g</span></div>${mealRows(d, i)}
      <div class="actions" style="margin-top:12px"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(dayText(d))}">📲 Share ${d.day}'s plan on WhatsApp</a></div>`;
  };
  showDay(activeDay);
  app.querySelector(".tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showDay(+b.dataset.i); });

  // recipe + swap
  $("#day").addEventListener("click", async (e) => {
    const btn = e.target.closest("button"); if (!btn) return;
    const row = btn.closest(".meal"); const slot = row?.dataset.slot;
    if (btn.dataset.act === "recipe") { const r = $(".recipe", row); r.hidden = !r.hidden; return; }
    if (btn.dataset.act === "swap") {
      const box = $(".swaps", row);
      if (!box.hidden) { box.hidden = true; return; }
      box.hidden = false; box.innerHTML = `<p class="hint">Finding options…</p>`;
      try {
        const { options } = await api("/plan/alternatives", { method: "POST", body: { day: activeDay, slot } });
        box.innerHTML = options.length ? `<p class="hint">Pick one (similar calories):</p>` + options.map((o) => `<button type="button" class="swap-opt" data-pick="${esc(o.name)}"><span>${esc(o.name)}</span><small>${o.k} kcal · P ${o.p}g</small></button>`).join("") : `<p class="hint">No other options fit your preferences for this meal.</p>`;
      } catch (err) { box.innerHTML = `<p class="hint">${esc(err.message)}</p>`; }
    }
    if (btn.dataset.pick) {
      btn.disabled = true;
      try { me = (await api("/plan/swap", { method: "POST", body: { day: activeDay, slot, name: btn.dataset.pick } })).user; pageDashboard(); toast("Meal swapped 👍"); }
      catch (err) { toast(err.message); btn.disabled = false; }
    }
  });

  // switch pace / zigzag
  const pf = $("#paceForm");
  if (pf) pf.addEventListener("change", async (e) => {
    if (!["pace", "zigzag"].includes(e.target.name)) return;
    const box = $("#paceBox", pf);
    const pace = e.target.name === "pace" ? e.target.value : box.dataset.pace;
    const zigzag = e.target.name === "zigzag" ? e.target.checked : box.dataset.zigzag === "yes";
    try {
      me = (await api("/profile", { method: "PUT", body: { pace, zigzag } })).user;
      const y = window.scrollY; pageDashboard(); window.scrollTo(0, y);
      toast(e.target.name === "zigzag" ? (zigzag ? "Zigzag on 🔀" : "Zigzag off") : `Switched to ${me.plan.targets.paceLabel.toLowerCase()} — ${me.plan.targets.calories} kcal/day`);
    } catch (err) { toast(err.message); }
  });

  // weigh-in
  $("#wform").addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = e.target.querySelector("button"); b.disabled = true;
    try { me = (await api("/weight", { method: "POST", body: { weight: $("#wnew").value } })).user; pageDashboard(); toast("Weight logged — plan updated 📈"); }
    catch (err) { toast(err.message); b.disabled = false; }
  });

  // check-in
  const checkin = async (body, msg) => {
    try { me = (await api("/checkin", { method: "POST", body: { date: localDate(), ...body } })).user; const y = window.scrollY; pageDashboard(); window.scrollTo(0, y); if (msg) toast(msg); }
    catch (err) { toast(err.message); }
  };
  $("#followed").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) checkin({ followed: b.dataset.v }, { yes: "Great work! 💪", partly: "Every bit counts 👍", no: "Tomorrow's a new day 🌱" }[b.dataset.v]); });
  $("#glasses").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const cur = ((me.checkins || {})[localDate()] || {}).w || 0;
    const n = +b.dataset.i === cur ? cur - 1 : +b.dataset.i; // tap the last full glass to undo
    checkin({ water: n }, n >= T.waterGlasses && cur < T.waterGlasses ? "Water goal done 💧" : "");
  });

  // grocery
  const gKey = `mmm_grocery_${plan.seed}`;
  const gText = () => "*My grocery list — Make My Meal*\n" + plan.grocery.map((c) => `\n_${c.category}_\n` + c.items.map((i) => `• ${i.name}`).join("\n")).join("\n");
  $("#gshare").href = `https://wa.me/?text=${encodeURIComponent(gText())}`;
  $("#grocery").addEventListener("change", (e) => {
    if (!e.target.dataset.k) return;
    let t = {}; try { t = JSON.parse(localStorage.getItem(gKey) || "{}"); } catch {}
    t[e.target.dataset.k] = e.target.checked;
    try { localStorage.setItem(gKey, JSON.stringify(t)); } catch {}
  });
  $("#gcopy").onclick = async () => { try { await navigator.clipboard.writeText(gText().replace(/[*_]/g, "")); toast("List copied 📋"); } catch { toast("Couldn't copy here — use WhatsApp share instead."); } };

  // reminders
  const rf = $("#rform");
  rf.addEventListener("change", (e) => { if (e.target.name === "channel") $("#rphone").hidden = e.target.value !== "whatsapp"; });
  rf.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(rf, async () => {
      const d = formData(rf);
      me = (await api("/reminders", { method: "PUT", body: { channel: d.channel || "none", phone: d.phone || "", time: d.time } })).user;
      toast(d.channel === "none" ? "Reminders off" : "Reminder saved 🔔");
    });
  });

  $("#print").onclick = () => window.print();
  $("#shuffle").onclick = async (e) => {
    e.target.disabled = true;
    try { me = (await api("/plan/regenerate", { method: "POST" })).user; pageDashboard(); toast("Fresh meal ideas loaded 🥗"); }
    catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

// ---------- logged-in home: overview widgets ----------
const toMin = (t) => { const m = /^(\d+):(\d+) (AM|PM)$/.exec(t || ""); if (!m) return 0; let h = +m[1] % 12; if (m[3] === "PM") h += 12; return h * 60 + +m[2]; };
function ring(value, max, label, sub, color = "var(--leaf-2)") {
  const pct = Math.max(0, Math.min(1, max ? value / max : 0)), r = 42, c = 2 * Math.PI * r;
  return `<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" class="ring-bg"/><circle cx="50" cy="50" r="${r}" class="ring-fg" style="stroke:${color};stroke-dasharray:${(c * pct).toFixed(1)} ${c.toFixed(1)}"/></svg>
    <div class="ring-c"><b>${label}</b><small>${sub}</small></div></div>`;
}

function pageOverview() {
  const { plan } = me; const T = plan.targets;
  const now = new Date();
  const di = (now.getDay() + 6) % 7, today = plan.days[di];
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const next = today.meals.find((m) => toMin(m.time) >= nowMin - 30) || plan.days[(di + 1) % 7].meals[0];
  const nextIsTomorrow = !today.meals.includes(next);
  const hour = now.getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const c = (me.checkins || {})[localDate()] || {};
  const water = c.w || 0, goalW = T.waterGlasses, st = streak(me.checkins);
  const ws = me.weights || [], start = ws[0]?.kg ?? me.weight, change = Math.round((me.weight - start) * 10) / 10, tg = T.target;
  const dayTarget = today.calories || T.calories;
  const eatenSoFar = today.meals.filter((m) => toMin(m.time) + 30 <= nowMin).reduce((t, m) => t + m.k, 0);
  const tip = plan.tips.length ? plan.tips[(now.getDate() + now.getMonth() * 31) % plan.tips.length] : "";
  const pct = Math.min(100, Math.max(0, ((T.bmi - 12) / (40 - 12)) * 100));
  const goalTxt = { lose: "Fat loss", maintain: "Maintenance", gain: "Muscle gain" }[T.effectiveGoal];

  app.innerHTML = `<div class="dash home"><div class="wrap">
    <div class="dash-head"><div>
      <p class="hello-date">${now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
      <h2>${hello}, ${esc(me.name.split(" ")[0])} 👋</h2>
      <p>${goalTxt} · ${esc(T.paceLabel || "")} · ${fmtN(T.calories)} kcal/day</p></div>
      <div class="actions"><a class="btn btn-primary btn-sm" href="#/dashboard">📅 Full 7-day chart</a></div>
    </div>
    ${!me.detailsCompleted || !me.wakeTime ? `<div class="note">👉 <a href="#/${!me.detailsCompleted ? "details" : "lifestyle"}">Answer a few more questions</a> (health, routine, food likes, fasting) to make this plan fit you better.</div>` : ""}

    <div class="widgets">
      <div class="w w-cal">
        <h3>🔥 Today's calories</h3>
        ${ring(eatenSoFar, dayTarget, fmtN(dayTarget), "kcal target")}
        <p class="w-sub">${eatenSoFar ? `≈ ${fmtN(eatenSoFar)} kcal of meals scheduled so far` : "Your first meal is coming up"}${today.kind ? ` · ${today.kind === "high" ? "⬆️ Higher day" : "⬇️ Lower day"}` : ""}</p>
      </div>

      <div class="w w-water">
        <h3>💧 Water</h3>
        ${ring(water, goalW, `${water}/${goalW}`, "glasses", "var(--sky)")}
        <div class="w-btns"><button type="button" class="btn btn-ghost btn-sm" id="wMinus" ${water ? "" : "disabled"} aria-label="Remove a glass">−</button><button type="button" class="btn btn-primary btn-sm" id="wPlus">+ 1 glass</button></div>
      </div>

      <div class="w w-next">
        <h3>🍽️ ${nextIsTomorrow ? "Tomorrow first" : "Next meal"}</h3>
        <p class="w-time">${esc(next.time)} · ${esc(next.label)}</p>
        <p class="w-meal">${esc(next.name)}</p>
        <p class="w-sub">${next.k} kcal · P ${next.p}g · C ${next.c}g · F ${next.f}g${next.portion !== 1 ? ` · ${next.portion}× serving` : ""}</p>
        <details class="w-recipe"><summary>📖 Recipe</summary><p><b>You'll need:</b> ${esc(next.ingredients.join(", "))}</p><p>${esc(next.recipe)}</p></details>
      </div>

      <div class="w w-streak">
        <h3>✅ Daily check-in</h3>
        <p class="w-big">${st ? `🔥 ${st}` : "🌱"}</p><p class="w-sub">${st ? `${st}-day streak` : "Start your streak today"}</p>
        <p class="label">Did you follow today's plan?</p>
        <div class="seg" id="followed">${[["yes", "💪 Yes"], ["partly", "👍 Partly"], ["no", "😅 Not today"]].map(([v, t]) => `<button type="button" data-v="${v}" class="${c.f === v ? "on" : ""}">${t}</button>`).join("")}</div>
      </div>

      <div class="w w-weight">
        <div class="row-head"><h3>⚖️ Weight</h3><a href="#/dashboard">Log weight →</a></div>
        <div class="prog-nums"><div><small>Started</small><b>${start} kg</b></div><div><small>Now</small><b>${me.weight} kg</b></div><div><small>Change</small><b class="${change < 0 ? "down" : change > 0 ? "up" : ""}">${change > 0 ? "+" : ""}${change} kg</b></div></div>
        ${sparkline(ws, tg?.target)}
        <p class="w-sub">${tg?.reached ? `🎉 Target ${tg.target} kg reached!` : tg ? `Target ${tg.target} kg → ${niceDate(tg.eta)}` : `<a href="#/profile">Set a target weight</a> to see your finish date.`}</p>
      </div>

      <div class="w w-bmi">
        <h3>📏 BMI</h3>
        <p class="w-big">${T.bmi}</p><span class="pill ${T.bmiCategory}">${T.bmiCategory}</span>
        <div class="gauge"><i style="left:${pct}%"></i></div>
        <p class="w-sub">Healthy weight for you: ${T.idealMin}–${T.idealMax} kg</p>
      </div>

      <div class="w w-macros">
        <h3>🥗 Daily macros</h3>
        ${[["Protein", T.protein, "var(--tomato)"], ["Carbs", T.carbs, "var(--sun)"], ["Fat", T.fat, "var(--sky)"]].map(([n, g, col]) => {
          const tot = T.protein * 4 + T.carbs * 4 + T.fat * 9, kc = n === "Fat" ? g * 9 : g * 4;
          return `<div class="hbar"><span class="hbar-l">${n}</span><span class="hbar-t"><i style="width:${Math.round((kc / tot) * 100)}%;background:${col}"></i></span><span class="hbar-v">${g}g</span></div>`; }).join("")}
        <p class="w-sub">Fibre: ${T.fiber}g+ · Water: ${T.water} L</p>
      </div>

      <div class="w w-profile">
        <div class="row-head"><h3>👤 My details</h3><a href="#/profile">Edit →</a></div>
        <dl class="kv">
          <dt>Body</dt><dd>${me.gender === "male" ? "Male" : "Female"} · ${esc(me.age)} yrs · ${esc(me.height)} cm · ${esc(me.weight)} kg</dd>
          <dt>Diet</dt><dd>${esc(label(DIETS, me.dietType))} · ${esc(cuisineText(me))}</dd>
          <dt>Plan</dt><dd>${esc(T.paceLabel || goalTxt)}${T.zigzag ? " · zigzag" : ""}</dd>
          <dt>Workout</dt><dd>${me.workoutTime && me.workoutTime !== "none" ? `${esc(label(WORKOUT_TIMES, me.workoutTime))} · ${esc(label(WORKOUT_TYPES, me.workoutType || "gym"))}` : "None"}</dd>
          ${(me.conditions || []).length ? `<dt>Health</dt><dd>${me.conditions.map((x) => esc(label(CONDITIONS, x))).join(", ")}</dd>` : ""}
          ${me.fasting && me.fasting !== "none" ? `<dt>Fasting</dt><dd>${esc(label(FASTING, me.fasting))}</dd>` : ""}
        </dl>
      </div>
    </div>

    <div class="chart-wrap">
      <div class="row-head"><h3>📅 Today · ${esc(today.day)}</h3><a href="#/dashboard">Swap or see recipes →</a></div>
      <ul class="today">${today.meals.map((m) => { const past = toMin(m.time) + 30 <= nowMin, isNext = m === next; return `
        <li class="${past ? "past" : ""} ${isNext ? "next" : ""}"><span class="t">${esc(m.time)}</span><span class="n"><b>${esc(m.label)}</b>${esc(m.name)}</span><span class="k">${m.k}</span></li>`; }).join("")}</ul>
      <p class="w-sub">≈ ${fmtN(today.total.k)} kcal planned today${plan.tea ? ` (incl. ${plan.tea.kcal} from tea)` : ""}</p>
    </div>

    ${tip ? `<div class="coach" style="margin-top:14px"><div class="avatar">💬</div><p><b>Coach's tip of the day:</b> ${esc(tip)}</p></div>` : ""}

    <div class="quick">
      <a href="#/dashboard"><span>📅</span>7-day chart</a>
      <a href="#/dashboard/grocery"><span>🛒</span>Grocery list</a>
      <a href="#/profile"><span>✏️</span>Edit details</a>
      <a href="https://wa.me/?text=${encodeURIComponent(dayText(today))}" target="_blank" rel="noopener"><span>📲</span>Share today</a>
    </div>
  </div></div>`;

  const save = async (body, msg) => {
    try { me = (await api("/checkin", { method: "POST", body: { date: localDate(), ...body } })).user; const y = window.scrollY; pageOverview(); window.scrollTo(0, y); if (msg) toast(msg); }
    catch (err) { toast(err.message); }
  };
  $("#wPlus").onclick = () => save({ water: Math.min(30, water + 1) }, water + 1 === goalW ? "Water goal done 💧" : "");
  $("#wMinus").onclick = () => save({ water: Math.max(0, water - 1) });
  $("#followed").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) save({ followed: b.dataset.v }, { yes: "Great work! 💪", partly: "Every bit counts 👍", no: "Tomorrow's a new day 🌱" }[b.dataset.v]); });
}

// ---------- router ----------
const routes = { "/dashboard/grocery": () => { pageDashboard(); requestAnimationFrame(() => $("#grocery")?.scrollIntoView({ block: "start" })); }, "/": pageHome, "/register": pageRegister, "/login": pageLogin, "/details": pageDetails, "/lifestyle": pageLifestyle, "/dashboard": pageDashboard, "/profile": pageProfile };
async function route() {
  const path = location.hash.replace(/^#/, "") || "/";
  // admin lives at /admin on the real site (#admin inside the single-file test build); nothing links to it
  const isAdmin = window.MMM_LOCAL_API ? /^#admin\b/.test(location.hash) : /^\/admin(\/|$)/.test(location.pathname);
  document.body.classList.toggle("is-admin", isAdmin);
  if (isAdmin) {
    if (!window.MMM_ADMIN) return;
    await window.MMM_ADMIN();
    window.scrollTo(0, 0);
    return app.focus({ preventScroll: true });
  }
  if (token && !me) {
    try { me = (await api("/me")).user; } catch { token = null; store.del("mmm_token"); }
  }
  renderNav();
  if (me?.mustChangePassword) { pageSetPassword(); window.scrollTo(0, 0); return; }
  (routes[path] || pageHome)();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
window.MMM = { api, app, $, esc, toast, label, adminSession, DIETS, GOALS, ACTIVITY, CONDITIONS, ALLERGIES, CUISINES, WORKOUT_TIMES, WORKOUT_TYPES, DISLIKES, BUDGETS, PLACES, FASTING };
window.addEventListener("hashchange", route);
// wait for admin.js (loaded after this file) before the first render
if (document.readyState === "complete") route(); else document.addEventListener("DOMContentLoaded", route);
