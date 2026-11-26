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
function logout() { token = null; me = null; store.del("mmm_token"); location.hash = "#/"; toast("Logged out. See you at the next meal!"); }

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
const CONDITIONS = [["diabetes", "Diabetes / pre-diabetes"], ["bp", "High BP"], ["thyroid", "Thyroid"], ["pcos", "PCOS / PCOD"], ["cholesterol", "High cholesterol"]];
const ALLERGIES = [["dairy", "Lactose / dairy"], ["gluten", "Gluten"], ["nuts", "Nuts / peanuts"], ["soy", "Soy"]];
const CUISINES = [["any", "Mix it up"], ["north", "North Indian"], ["south", "South Indian"], ["guj", "Gujarati"], ["cont", "Continental"]];
const label = (list, v) => { const x = list.find((i) => i[0] === v); return x ? (x.length >= 3 ? x[2] : x[1]) : v; };

const tiles = (name, list, val, cls = "") => `<div class="tiles ${cls}">${list.map(([v, ic, t, sub]) => `
  <label class="tile"><input type="radio" name="${name}" value="${v}" ${val === v ? "checked" : ""} required><span><em>${ic}</em>${t}${sub ? `<small>${sub}</small>` : ""}</span></label>`).join("")}</div>`;
const chips = (name, list, vals = [], type = "checkbox") => `<div class="chips">${list.map(([v, t]) => `
  <label class="chip"><input type="${type}" name="${name}" value="${v}" ${[].concat(vals).includes(v) ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>`;

function formData(form) {
  const fd = new FormData(form); const o = {};
  for (const [k, v] of fd) { if (o[k] !== undefined) o[k] = [].concat(o[k], v); else o[k] = v; }
  for (const k of ["conditions", "allergies"]) if (form.querySelector(`[name=${k}]`)) o[k] = [].concat(o[k] || []);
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
  $("#nav").innerHTML = me
    ? `<a class="btn-text hide-sm" href="#/dashboard">My chart</a><a class="btn-text hide-sm" href="#/profile">Profile</a><button class="btn btn-ghost btn-sm" id="logout">Log out</button>`
    : `<a class="btn-text" href="#/login">Log in</a><a class="btn btn-primary btn-sm" href="#/register">Get started</a>`;
  $("#logout")?.addEventListener("click", logout);
}

// ---------- pages ----------
function pageHome() {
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
    </div>
    <div class="plate" aria-hidden="true">
      <div class="plate-ring"></div><div class="plate-seg"></div>
      <div class="plate-center"><div><strong>7-day</strong><small>diet chart</small></div></div>
      <div class="plate-tag t1"><i style="background:var(--lime)"></i>½ plate veggies</div>
      <div class="plate-tag t2"><i style="background:var(--sun)"></i>¼ whole grains</div>
      <div class="plate-tag t3"><i style="background:var(--tomato)"></i>¼ protein</div>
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
      <div class="field"><label for="age">Age</label><div class="unit"><input id="age" name="age" type="number" inputmode="numeric" min="13" max="100" value="${esc(u.age)}" required><span>yrs</span></div></div>
      <div class="field"><label for="height">Height</label><div class="unit"><input id="height" name="height" type="number" inputmode="decimal" min="120" max="230" step="0.1" value="${esc(u.height)}" required><span>cm</span></div></div>
      <div class="field"><label for="weight">Weight</label><div class="unit"><input id="weight" name="weight" type="number" inputmode="decimal" min="30" max="250" step="0.1" value="${esc(u.weight)}" required><span>kg</span></div></div>
    </div>
    <div class="field"><span class="label">My goal</span>${tiles("goal", GOALS, u.goal)}</div>
    <div class="field"><label for="activity">Activity level</label><select id="activity" name="activity" required>
      <option value="">Choose one…</option>${ACTIVITY.map(([v, t]) => `<option value="${v}" ${u.activity === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <div class="field"><span class="label">Diet type</span>${tiles("dietType", DIETS, u.dietType)}</div>`;
}

function pageRegister() {
  if (me) return (location.hash = "#/dashboard");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <div class="progress"><i class="on"></i><i></i><i></i></div>
      <h2>Let's build your plan</h2>
      <p class="hint">Step 1 of 2 — the basics. Be honest with the numbers, coach can't help what he can't see 😉</p>
      <form id="f" novalidate>
        <div class="err"></div>
        ${basicsFields()}
        <div class="form-actions"><span class="hint">Your data stays private to your account.</span><button class="btn btn-primary" type="submit">Create account →</button></div>
      </form>
      <p class="switch">Already registered? <a href="#/login">Log in</a></p>
    </div></div></div>`;
  const f = $("#f");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = formData(f);
    if (!d.gender) return showErr(f, "Please choose male or female.");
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
  if (me) return (location.hash = "#/dashboard");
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
      location.hash = r.user.detailsCompleted ? "#/dashboard" : "#/details";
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
    <div class="field"><span class="label">Any health conditions? <span class="hint">(select all that apply)</span></span>${chips("conditions", CONDITIONS, u.conditions)}</div>
    <div class="field"><span class="label">Food allergies / intolerances</span>${chips("allergies", ALLERGIES, u.allergies)}</div>
    <div class="field"><span class="label">Favourite cuisine</span>${chips("cuisine", CUISINES, u.cuisine || "any", "radio")}</div>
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
  form.addEventListener("change", (e) => { if (e.target.name === "pregnancy") $("#tri", form).hidden = e.target.value !== "pregnant"; });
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

function pageDetails() {
  if (!me) return (location.hash = "#/login");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <div class="progress"><i class="on"></i><i class="on"></i><i></i></div>
      <h2>Nice, ${esc(me.name.split(" ")[0])}! A few more questions</h2>
      <p class="hint">Step 2 of 2 — these unlock a safer, more personal plan.</p>
      <form id="f" novalidate><div class="err"></div>
        ${detailsFields(me)}
        <div class="form-actions"><button type="button" class="btn-text" id="skip">Skip for now</button><button class="btn btn-primary" type="submit">Show my diet chart →</button></div>
      </form>
    </div></div></div>`;
  const f = $("#f"); wireDetails(f);
  $("#skip").onclick = () => (location.hash = "#/dashboard");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(f, async () => {
      const r = await api("/profile", { method: "PUT", body: { ...formData(f), detailsCompleted: true } });
      me = r.user; toast("Your chart is ready 🎉"); location.hash = "#/dashboard";
    });
  });
}

function pageProfile() {
  if (!me) return (location.hash = "#/login");
  app.innerHTML = `<div class="form-shell"><div class="wrap narrow">
    <div class="panel reveal">
      <h2>Update your details</h2><p class="hint">Weight changed? Update it here — your chart recalculates instantly.</p>
      <form id="f" novalidate><div class="err"></div>
        ${basicsFields(me, false)}
        <div id="more">${detailsFields(me)}</div>
        <div class="form-actions"><a class="btn-text" href="#/dashboard">Cancel</a><button class="btn btn-primary" type="submit">Save & update chart</button></div>
      </form>
    </div></div></div>`;
  const f = $("#f"); wireDetails(f);
  f.addEventListener("change", (e) => {
    if (e.target.name === "gender") { const cur = { ...me, ...formData(f), gender: e.target.value }; $("#more").innerHTML = detailsFields(cur); }
  });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    submitting(f, async () => {
      const r = await api("/profile", { method: "PUT", body: { ...formData(f), detailsCompleted: true } });
      me = r.user; toast("Saved — chart updated 💪"); location.hash = "#/dashboard";
    });
  });
}

let activeDay = Math.max(0, (new Date().getDay() + 6) % 7);
function mealRows(day) {
  return day.meals.map((m) => `
    <div class="meal">
      <div class="when"><strong>${m.label}</strong><small>${m.time}</small></div>
      <div class="what">${esc(m.name)}
        <small>${m.portion === 1 ? "1 standard serving" : `${m.portion}× standard serving`} · P ${m.p}g · C ${m.c}g · F ${m.f}g</small>
        ${m.note ? `<small class="jain">🪷 ${m.note}</small>` : ""}</div>
      <div class="kcal">${m.k}<small>kcal</small></div>
    </div>`).join("");
}

function pageDashboard() {
  if (!me) return (location.hash = "#/login");
  const { plan } = me; const T = plan.targets;
  const pct = Math.min(100, Math.max(0, ((T.bmi - 12) / (40 - 12)) * 100));
  const pc = T.protein * 4, cc = T.carbs * 4, fc = T.fat * 9, tot = pc + cc + fc;
  const goalTxt = { lose: "Fat loss", maintain: "Maintenance", gain: "Muscle gain" }[T.effectiveGoal];
  const extra = [];
  if (T.pregnant) extra.push(`🤰 Pregnant · trimester ${me.trimester || 1}`);
  if (T.lactating) extra.push("🤱 Breastfeeding");
  (me.conditions || []).forEach((c) => extra.push(label(CONDITIONS, c)));
  (me.allergies || []).forEach((c) => extra.push(`No ${label(ALLERGIES, c).toLowerCase()}`));

  app.innerHTML = `<div class="dash"><div class="wrap">
    <div class="dash-head">
      <div><h2>${esc(me.name.split(" ")[0])}'s diet chart</h2><p>${goalTxt} plan · ${T.calories} kcal/day</p></div>
      <div class="actions">
        <button class="btn btn-lime btn-sm" id="shuffle">🔄 New meal ideas</button>
        <a class="btn btn-ghost btn-sm" href="#/profile">✏️ Edit details</a>
        <button class="btn btn-primary btn-sm" id="print">⬇️ Print / PDF</button>
      </div>
    </div>
    <div class="profile-strip">
      <span>${me.gender === "male" ? "👨 Male" : "👩 Female"} · ${me.age} yrs</span><span>${me.height} cm · ${me.weight} kg</span>
      <span>${label(DIETS, me.dietType)}</span><span>${label(CUISINES, me.cuisine || "any")}</span>
      ${extra.map((x) => `<span>${esc(x)}</span>`).join("")}
    </div>
    ${!me.detailsCompleted ? `<div class="note no-print">👉 <a href="#/details">Answer a few more questions</a> (health, allergies, pregnancy) to make this plan more personal.</div>` : ""}
    <div class="stats">
      <div class="stat"><div class="k">BMI</div><div class="v">${T.bmi}</div><span class="pill ${T.bmiCategory}">${T.bmiCategory}</span><div class="gauge"><i style="left:${pct}%"></i></div><div class="s" style="margin-top:8px">Healthy weight for you: ${T.idealMin}–${T.idealMax} kg</div></div>
      <div class="stat"><div class="k">Daily calories</div><div class="v">${T.calories} <small>kcal</small></div><div class="s">BMR ${T.bmr} · Maintenance ${T.tdee}</div></div>
      <div class="stat"><div class="k">Macros / day</div>
        <div class="macro-bar"><span style="width:${(pc / tot) * 100}%"></span><span style="width:${(cc / tot) * 100}%"></span><span style="width:${(fc / tot) * 100}%"></span></div>
        <div class="legend"><span><i style="background:var(--tomato)"></i>Protein ${T.protein}g</span><span><i style="background:var(--sun)"></i>Carbs ${T.carbs}g</span><span><i style="background:var(--sky)"></i>Fat ${T.fat}g</span></div>
        <div class="s" style="margin-top:6px">Fibre: ${T.fiber}g+</div></div>
      <div class="stat"><div class="k">Water</div><div class="v">${T.water} <small>L/day</small></div><div class="s">≈ ${Math.round(T.water / 0.25)} glasses</div></div>
    </div>
    ${T.notes.length ? `<div class="notes">${T.notes.map((n) => `<div class="note">⚠️ ${esc(n)}</div>`).join("")}</div>` : ""}
    <div class="chart-wrap">
      <div class="tabs" role="tablist">${plan.days.map((d, i) => `<button role="tab" data-i="${i}" aria-selected="${i === activeDay}">${d.day.slice(0, 3)}</button>`).join("")}</div>
      <div id="day"></div>
      <div class="print-only">${plan.days.map((d) => `<div class="day-print"><h3>${d.day} — ${d.total.k} kcal</h3>${mealRows(d)}</div>`).join("")}</div>
    </div>
    <h2 style="margin-top:28px">Coach's tips for you</h2>
    <div class="tips">${plan.tips.map((t) => `<div class="tip">${esc(t)}</div>`).join("")}</div>
    <p class="hint" style="margin-top:20px">Portions are relative to a normal home serving (1 roti ≈ 30 g atta, 1 bowl ≈ 150–200 g cooked). Swap any meal for another from the same slot — just keep calories close.</p>
  </div></div>`;

  const showDay = (i) => {
    activeDay = i; const d = plan.days[i];
    app.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.i === i)));
    $("#day").innerHTML = `<div class="day-total"><b>${d.day}</b><span>${d.total.k} kcal · P ${d.total.p}g · C ${d.total.c}g · F ${d.total.f}g</span></div>${mealRows(d)}`;
  };
  showDay(activeDay);
  app.querySelector(".tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showDay(+b.dataset.i); });
  $("#print").onclick = () => window.print();
  $("#shuffle").onclick = async (e) => {
    e.target.disabled = true;
    try { me = (await api("/plan/regenerate", { method: "POST" })).user; pageDashboard(); toast("Fresh meal ideas loaded 🥗"); }
    catch (err) { toast(err.message); e.target.disabled = false; }
  };
}

// ---------- router ----------
const routes = { "/": pageHome, "/register": pageRegister, "/login": pageLogin, "/details": pageDetails, "/dashboard": pageDashboard, "/profile": pageProfile };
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
  (routes[path] || pageHome)();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
window.MMM = { api, app, $, esc, toast, label, adminSession, DIETS, GOALS, ACTIVITY, CONDITIONS, ALLERGIES, CUISINES };
window.addEventListener("hashchange", route);
// wait for admin.js (loaded after this file) before the first render
if (document.readyState === "complete") route(); else document.addEventListener("DOMContentLoaded", route);
