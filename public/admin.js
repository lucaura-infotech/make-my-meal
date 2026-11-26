// Make My Meal — admin panel. Live site: /admin, /admin/users, /admin/user/<email>, /admin/activity, /admin/settings
// (single-file test build uses #admin, #admin/users … instead). Nothing on the public site links here.
// Every value that came from users is escaped with esc() before it touches innerHTML.
const { api, app, $, esc, toast, label, adminSession, DIETS, GOALS, CONDITIONS, ALLERGIES, CUISINES, WORKOUT_TIMES, WORKOUT_TYPES, DISLIKES, BUDGETS, PLACES, FASTING } = window.MMM;

const EVENTS = {
  register: ["🆕", "Registered"], login: ["🔓", "Logged in"], login_failed: ["⚠️", "Failed login"],
  login_blocked: ["⛔", "Login blocked (locked)"], account_locked: ["🔒", "Account locked"],
  profile_update: ["✏️", "Updated profile"], plan_regenerate: ["🔄", "New meal ideas"],
  admin_login: ["🛡️", "Admin logged in"], admin_login_failed: ["🚨", "Admin login failed"],
  admin_login_blocked: ["⛔", "Admin login blocked"], admin_setup: ["🛡️", "Admin account created"],
  admin_setup_failed: ["🚨", "Admin setup failed"], admin_password_changed: ["🔑", "Admin password changed"],
  admin_user_deactivated: ["⏸️", "Admin deactivated user"], admin_user_activated: ["▶️", "Admin reactivated user"],
  admin_user_password_reset: ["🔑", "Admin reset password to DOB"], admin_user_deleted: ["🗑️", "Admin deleted user"],
  login_deactivated: ["⛔", "Login refused (deactivated)"], password_changed: ["🔒", "Changed password"],
  weigh_in: ["⚖️", "Logged weight"], checkin: ["✅", "Daily check-in"], meal_swap: ["🔁", "Swapped a meal"], reminders_update: ["🔔", "Changed reminders"],
};
const DEMO = !!window.MMM_LOCAL_API;
const href = (sub = "") => (DEMO ? `#admin${sub ? "/" + sub : ""}` : `/admin${sub ? "/" + sub : ""}`);
const currentSub = () => (DEMO ? location.hash.replace(/^#admin\/?/, "") : location.pathname.replace(/^\/admin\/?/, "")).replace(/\/$/, "");
function go(sub = "") {
  if (DEMO) { if (location.hash === href(sub)) renderAdmin(); else location.hash = href(sub); return; }
  history.pushState(null, "", href(sub)); renderAdmin();
}
if (!DEMO) {
  // in-panel links navigate without reloading; back/forward buttons work
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-nav]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); history.pushState(null, "", a.getAttribute("href")); renderAdmin();
  });
  window.addEventListener("popstate", () => { if (location.pathname.startsWith("/admin")) renderAdmin(); });
}
const evLabel = (t) => (EVENTS[t] || ["•", t])[1];
const evIcon = (t) => (EVENTS[t] || ["•"])[0];
const fmt = (iso) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—");
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
function ago(iso) {
  if (!iso) return "never";
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(iso);
}
const device = (ua = "") => /iphone|ipad/i.test(ua) ? "iPhone/iPad" : /android/i.test(ua) ? "Android" : /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "Mac" : /linux/i.test(ua) ? "Linux" : ua ? "Other" : "—";
const dietName = (v) => label(DIETS, v);
const goalName = (v) => label(GOALS, v);

const adminApi = async (path, opts = {}) => {
  try { return await api(`/admin${path}`, { ...opts, admin: true }); }
  catch (e) {
    if (e.status === 401 && adminSession.token) { adminSession.token = null; toast("Session expired — please log in again."); go(); }
    throw e;
  }
};

function adminNav(active) {
  $("#nav").innerHTML = adminSession.token
    ? `<a class="btn-text ${active === "overview" ? "on" : ""}" href="${href()}" data-nav>Overview</a>
       <a class="btn-text ${active === "users" ? "on" : ""}" href="${href("users")}" data-nav>Users</a>
       <a class="btn-text ${active === "activity" ? "on" : ""}" href="${href("activity")}" data-nav>Activity</a>
       <a class="btn-text ${active === "settings" ? "on" : ""}" href="${href("settings")}" data-nav>Settings</a>
       <button class="btn btn-ghost btn-sm" id="adminOut">Log out</button>`
    : `<a class="btn-text" href="${DEMO ? "#/" : "/"}">← Back to site</a>`;
  $("#adminOut")?.addEventListener("click", () => { adminSession.token = null; toast("Admin logged out."); go(); });
}

const shell = (title, sub, inner) => `<div class="dash admin"><div class="wrap">
  <div class="dash-head"><div><span class="eyebrow">Admin</span><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div></div>${inner}</div></div>`;

function wireForm(form, fn) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("[type=submit]"); const txt = btn.textContent; const err = $(".err", form);
    btn.disabled = true; btn.textContent = "Please wait…"; err.classList.remove("show");
    try { await fn(Object.fromEntries(new FormData(form))); }
    catch (ex) { err.textContent = ex.message; err.classList.add("show"); }
    finally { btn.disabled = false; btn.textContent = txt; }
  });
}
const pwRules = `<ul class="pw-rules"><li>At least 10 characters</li><li>Letters and numbers</li><li>At least one symbol like ! @ # $</li></ul>`;

// ---------- login / first-time setup ----------
async function pageGate() {
  adminNav();
  app.innerHTML = `<div class="form-shell"><div class="wrap" style="max-width:460px"><div class="panel">Loading…</div></div></div>`;
  let status;
  try { status = await adminApi("/status"); } catch (e) { app.querySelector(".panel").textContent = e.message; return; }
  const panel = app.querySelector(".panel");
  if (!status.configured) {
    panel.innerHTML = `<span class="eyebrow">First-time setup</span><h2>Create the admin password</h2>
      <p class="hint">Username will be <b>${esc(status.username)}</b>. You need the <b>setup key</b> from the server settings (ADMIN_SETUP_KEY) — this stops anyone else from claiming the admin account.</p>
      <form id="f" autocomplete="off"><div class="err"></div>
        <div class="field"><label for="setupKey">Setup key</label><input id="setupKey" name="setupKey" type="password" required></div>
        <div class="field"><label for="password">New admin password</label><input id="password" name="password" type="password" autocomplete="new-password" required>${pwRules}</div>
        <div class="field"><label for="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" autocomplete="new-password" required></div>
        <button class="btn btn-primary" style="width:100%" type="submit">Create admin account</button></form>`;
    wireForm($("#f"), async (d) => {
      if (d.password !== d.confirm) throw new Error("Passwords don't match.");
      const r = await adminApi("/setup", { method: "POST", body: { setupKey: d.setupKey, password: d.password } });
      adminSession.token = r.token; toast("Admin account created 🛡️"); go();
    });
    return;
  }
  panel.innerHTML = `<span class="eyebrow">Admin</span><h2>Admin login</h2><p class="hint">Restricted area. Every attempt is logged.</p>
    <form id="f"><div class="err"></div>
      <div class="field"><label for="username">Username</label><input id="username" name="username" type="text" value="${esc(status.username)}" autocomplete="username" autocapitalize="off" required></div>
      <div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
      <button class="btn btn-primary" style="width:100%" type="submit">Log in</button></form>`;
  wireForm($("#f"), async (d) => {
    const r = await adminApi("/login", { method: "POST", body: { username: d.username, password: d.password } });
    adminSession.token = r.token; renderAdmin();
  });
  $("#password").focus();
}

// ---------- overview ----------
function bars(obj, names = {}, total) {
  const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return `<p class="hint">No data yet.</p>`;
  const max = Math.max(...entries.map((e) => e[1]));
  return entries.map(([k, v]) => `<div class="hbar"><span class="hbar-l">${esc(names[k] || k)}</span>
    <span class="hbar-t"><i style="width:${(v / max) * 100}%"></i></span><span class="hbar-v">${v}${total ? ` <small>${Math.round((v / total) * 100)}%</small>` : ""}</span></div>`).join("");
}

async function pageOverview() {
  adminNav("overview");
  app.innerHTML = shell("Overview", "Loading…", "");
  const [s, act] = await Promise.all([adminApi("/stats"), adminApi("/activity?limit=8")]);
  const T = s.totals; const n = T.users;
  const maxDay = Math.max(1, ...s.signups.map((d) => d.count));
  const pct = (a) => (n ? Math.round((a / n) * 100) : 0);
  app.innerHTML = shell("Overview", `As of ${fmt(new Date().toISOString())}`, `
    <div class="stats">
      <div class="stat"><div class="k">Total users</div><div class="v">${n}</div><div class="s">+${T.new7} this week · +${T.new30} in 30 days</div></div>
      <div class="stat"><div class="k">Active (7 days)</div><div class="v">${T.active7}</div><div class="s">${pct(T.active7)}% of users</div></div>
      <div class="stat"><div class="k">Completed details</div><div class="v">${pct(T.detailsCompleted)}<small>%</small></div><div class="s">${T.detailsCompleted} of ${n} users</div></div>
      <div class="stat"><div class="k">Average BMI</div><div class="v">${T.avgBmi ?? "—"}</div><div class="s">🤰 ${T.pregnant} pregnant · 🤱 ${T.breastfeeding} breastfeeding</div></div>
    </div>
    <div class="stats">
      <div class="stat"><div class="k">Check-ins (7 days)</div><div class="v">${T.checkins7}</div><div class="s">daily "did you follow" answers</div></div>
      <div class="stat"><div class="k">Weigh-ins (7 days)</div><div class="v">${T.weighIns7}</div><div class="s">${T.withTarget} users set a target</div></div>
      <div class="stat"><div class="k">Reminder opt-ins</div><div class="v">${T.reminders}</div><div class="s">email or WhatsApp</div></div>
      <div class="stat"><div class="k">Failed logins (7 days)</div><div class="v">${T.failedLogins7}</div><div class="s"><a href="${href("activity")}" data-nav>see activity</a></div></div>
    </div>
    ${T.failedLogins7 >= 10 ? `<div class="note">🚨 ${T.failedLogins7} failed logins in the last 7 days — <a href="${href("activity")}" data-nav>check activity</a>.</div>` : ""}
    <div class="chart-wrap"><h3>New sign-ups · last 30 days</h3>
      <div class="vbars" role="img" aria-label="Sign-ups per day for the last 30 days">${s.signups.map((d) => `
        <div class="vbar" title="${esc(fmtDate(d.date))}: ${d.count}"><i style="height:${(d.count / maxDay) * 100}%"></i>${d.count ? `<b>${d.count}</b>` : ""}</div>`).join("")}</div>
      <div class="vbars-x"><span>${fmtDate(s.signups[0].date)}</span><span>Today</span></div></div>
    <div class="grid2">
      <div class="chart-wrap"><h3>Diet type</h3>${bars(s.byDiet, s.labels.diet, n)}</div>
      <div class="chart-wrap"><h3>Goal</h3>${bars(s.byGoal, s.labels.goal, n)}</div>
      <div class="chart-wrap"><h3>Pace chosen</h3>${bars(s.byPace, s.labels.pace, n)}</div>
      <div class="chart-wrap"><h3>BMI category</h3>${bars(s.byBmi, {}, n)}</div>
      <div class="chart-wrap"><h3>Gender</h3>${bars(s.byGender, { male: "Male", female: "Female" }, n)}</div>
      <div class="chart-wrap"><h3>Health conditions</h3>${bars(s.byConditions, s.labels.conditions, n)}</div>
      <div class="chart-wrap"><h3>Cuisine</h3>${bars(s.byCuisine, s.labels.cuisine, n)}</div>
      <div class="chart-wrap"><h3>Workout time</h3>${bars(s.byWorkout, s.labels.workout, n)}</div>
      <div class="chart-wrap"><h3>Fasting</h3>${bars(s.byFasting, s.labels.fasting, n)}</div>
      <div class="chart-wrap"><h3>Budget</h3>${bars(s.byBudget, s.labels.budget, n)}</div>
      <div class="chart-wrap"><h3>Where they eat</h3>${bars(s.byPlace, s.labels.place, n)}</div>
    </div>
    <div class="chart-wrap"><div class="row-head"><h3>Latest activity</h3><a href="${href("activity")}" data-nav>See all →</a></div>${eventList(act.events)}</div>`);
}

function eventList(events, showUser = true) {
  if (!events.length) return `<p class="hint">No activity yet.</p>`;
  return `<ul class="timeline">${events.map((e) => `<li class="${/fail|block|lock/.test(e.type) ? "bad" : ""}">
    <span class="ti">${evIcon(e.type)}</span>
    <div><b>${esc(evLabel(e.type))}</b>${showUser && e.email ? ` · <a href="${href("user/" + encodeURIComponent(e.email))}" data-nav>${esc(e.email)}</a>` : ""}${e.note ? ` <span class="hint">(${esc(e.note)})</span>` : ""}${e.fields ? ` <span class="hint">— ${esc(e.fields)}</span>` : ""}
    <small>${esc(fmt(e.at))} · ${esc(device(e.ua))}${e.ip ? ` · IP ${esc(e.ip)}` : ""}</small></div></li>`).join("")}</ul>`;
}

// ---------- per-user actions ----------
// in-page dialog (browser confirm() is blocked in some viewers)
function dialog(title, bodyHtml, buttons) {
  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    wrap.className = "modal-bg";
    wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mTitle"><h3 id="mTitle">${title}</h3><div class="modal-body">${bodyHtml}</div>
      <div class="modal-actions">${buttons.map((b, i) => `<button type="button" class="btn btn-sm ${b.cls || "btn-ghost"}" data-i="${i}">${b.label}</button>`).join("")}</div></div>`;
    const close = (v) => { wrap.remove(); document.removeEventListener("keydown", onKey); resolve(v); };
    const onKey = (e) => { if (e.key === "Escape") close(null); };
    wrap.addEventListener("click", (e) => { if (e.target === wrap) return close(null); const b = e.target.closest("button[data-i]"); if (b) close(buttons[+b.dataset.i].value); });
    document.addEventListener("keydown", onKey);
    document.body.append(wrap);
    wrap.querySelector(".modal-actions .btn:last-child").focus();
  });
}
const dobText = (dob) => (dob ? `${dob.slice(8, 10)}${dob.slice(5, 7)}${dob.slice(0, 4)}` : "");

function actionButtons(u) {
  return `<div class="row-actions" data-email="${esc(u.email)}">
    <button type="button" class="icon-btn" data-act="contact" title="Contact" aria-label="Contact ${esc(u.name)}">📞</button>
    <button type="button" class="icon-btn" data-act="${u.deactivated ? "activate" : "deactivate"}" title="${u.deactivated ? "Reactivate" : "Deactivate"}" aria-label="${u.deactivated ? "Reactivate" : "Deactivate"} ${esc(u.name)}">${u.deactivated ? "▶️" : "⏸️"}</button>
    <button type="button" class="icon-btn" data-act="reset" title="${u.dob ? "Reset password to date of birth" : "No date of birth on file"}" aria-label="Reset password for ${esc(u.name)}" ${u.dob ? "" : "disabled"}>🔑</button>
    <button type="button" class="icon-btn danger" data-act="delete" title="Delete" aria-label="Delete ${esc(u.name)}">🗑️</button>
  </div>`;
}

// runs an action; calls refresh() afterwards (or onDeleted for deletes)
async function runAction(act, u, refresh, onDeleted) {
  const who = `<b>${esc(u.name)}</b> (${esc(u.email)})`;
  const path = `/users/${encodeURIComponent(u.email)}`;
  try {
    if (act === "contact") {
      const phone = String(u.phone || "").replace(/\D/g, "");
      const wa = phone ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}?text=${encodeURIComponent(`Hi ${u.name.split(" ")[0]}, this is the Make My Meal team.`)}` : "";
      await dialog(`Contact ${esc(u.name)}`, `<div class="contact-list">
        <a class="btn btn-ghost btn-sm" href="mailto:${esc(u.email)}?subject=${encodeURIComponent("Make My Meal")}">✉️ Email ${esc(u.email)}</a>
        ${wa ? `<a class="btn btn-ghost btn-sm" href="${wa}" target="_blank" rel="noopener">💬 WhatsApp ${esc(u.phone)}</a>` : `<p class="hint">No WhatsApp number on file (users add one in their reminder settings).</p>`}
        <button type="button" class="btn btn-ghost btn-sm" id="copyEmail">📋 Copy email</button></div>`, [{ label: "Close", value: null }]);
      return;
    }
    if (act === "deactivate" || act === "activate") {
      const off = act === "deactivate";
      const ok = await dialog(off ? "Deactivate user?" : "Reactivate user?", off
        ? `${who} will be logged out and won't be able to log in until you reactivate them. Their data is kept.`
        : `${who} will be able to log in again.`, [{ label: "Cancel", value: false }, { label: off ? "⏸️ Deactivate" : "▶️ Reactivate", value: true, cls: "btn-primary" }]);
      if (!ok) return;
      await adminApi(`${path}/${act}`, { method: "POST" });
      toast(off ? "User deactivated" : "User reactivated"); return refresh();
    }
    if (act === "reset") {
      const ok = await dialog("Reset password?", `${who}'s password will be reset to their <b>date of birth</b> in DDMMYYYY format:
        <p class="big-code">${esc(dobText(u.dob))}</p><p class="hint">They'll be asked to choose a new password right after logging in. Any open sessions are signed out and a lock (if any) is cleared.</p>`,
        [{ label: "Cancel", value: false }, { label: "🔑 Reset password", value: true, cls: "btn-primary" }]);
      if (!ok) return;
      await adminApi(`${path}/reset-password`, { method: "POST" });
      toast(`Password reset to ${dobText(u.dob)}`); return refresh();
    }
    if (act === "delete") {
      const ok = await dialog("Delete user permanently?", `${who} and their diet plan, weigh-ins and check-ins will be deleted. <b>This can't be undone.</b><p class="hint">Their activity log entries stay for your records.</p>`,
        [{ label: "Cancel", value: false }, { label: "🗑️ Delete forever", value: true, cls: "btn-danger" }]);
      if (!ok) return;
      await adminApi(path, { method: "DELETE" });
      toast("User deleted"); return onDeleted ? onDeleted() : refresh();
    }
  } catch (e) { toast(e.message); }
}
document.addEventListener("click", async (e) => {
  if (e.target.id === "copyEmail") {
    const a = e.target.closest(".modal").querySelector("a[href^='mailto:']");
    try { await navigator.clipboard.writeText(a.getAttribute("href").slice(7).split("?")[0]); toast("Email copied 📋"); } catch { toast("Couldn't copy here."); }
  }
});

// ---------- users ----------
let lastUsers = [];
async function pageUsers() {
  adminNav("users");
  app.innerHTML = shell("Users", "Loading…", "");
  const draw = async (q = "") => {
    const r = await adminApi(`/users?search=${encodeURIComponent(q)}`);
    lastUsers = r.users;
    $("#count").textContent = `${r.total} user${r.total === 1 ? "" : "s"}${q ? ` matching “${q}”` : ""}`;
    $("#tbody").innerHTML = r.users.length ? r.users.map((u) => `
      <tr data-email="${esc(u.email)}" tabindex="0">
        <td data-l="User"><b>${esc(u.name)}</b>${u.deactivated ? ` <span class="pill off-pill">Deactivated</span>` : ""}<small>${esc(u.email)}</small></td>
        <td data-l="Profile">${u.gender === "female" ? "F" : "M"} · ${esc(u.age)} yrs${u.pregnancy === "pregnant" ? " · 🤰" : u.pregnancy === "breastfeeding" ? " · 🤱" : ""}</td>
        <td data-l="BMI">${esc(u.bmi)} <span class="pill ${esc(u.bmiCategory)}">${esc(u.bmiCategory)}</span></td>
        <td data-l="Plan">${esc(goalName(u.goal))}<small>${esc(dietName(u.dietType))} · ${esc(u.calories)} kcal</small></td>
        <td data-l="Joined">${esc(fmtDate(u.createdAt))}</td>
        <td data-l="Last login">${esc(ago(u.lastLoginAt))}<small>${u.loginCount} login${u.loginCount === 1 ? "" : "s"}${u.locked ? " · 🔒 locked" : ""}</small></td>
        <td data-l="Actions">${actionButtons(u)}</td>
      </tr>`).join("") : `<tr><td colspan="7" class="hint" style="text-align:center;padding:30px">No users found.</td></tr>`;
  };
  app.innerHTML = shell("Users", "Everyone who registered. Tap a user to see their full details and activity.", `
    <div class="toolbar"><input id="q" type="search" placeholder="Search by name or email…" aria-label="Search users"><button class="btn btn-ghost btn-sm" id="csv">⬇️ Export CSV</button></div>
    <p class="hint" id="count"></p>
    <div class="chart-wrap table-wrap"><table class="stack"><thead><tr><th>User</th><th>Profile</th><th>BMI</th><th>Plan</th><th>Joined</th><th>Last login</th><th>Actions</th></tr></thead><tbody id="tbody"></tbody></table></div>`);
  let t; $("#q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => draw(e.target.value.trim()), 250); });
  const open = (tr) => tr?.dataset.email && go("user/" + encodeURIComponent(tr.dataset.email));
  $("#tbody").addEventListener("click", (e) => {
    const btn = e.target.closest(".row-actions button");
    if (btn) { const u = lastUsers.find((x) => x.email === btn.closest(".row-actions").dataset.email); if (u) runAction(btn.dataset.act, u, () => draw($("#q").value.trim())); return; }
    open(e.target.closest("tr"));
  });
  $("#tbody").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.target.closest("button")) open(e.target.closest("tr")); });
  $("#csv").addEventListener("click", exportCsv);
  await draw();
}

function exportCsv() {
  const cols = ["name", "email", "gender", "age", "height", "weight", "bmi", "bmiCategory", "calories", "goal", "dietType", "pregnancy", "conditions", "allergies", "cuisines", "detailsCompleted", "createdAt", "lastLoginAt", "loginCount"];
  // prefix risky first characters so spreadsheet apps don't run them as formulas (CSV injection)
  const cell = (v) => { let s = Array.isArray(v) ? v.join("; ") : String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = [cols.join(","), ...lastUsers.map((u) => cols.map((c) => cell(u[c])).join(","))].join("\r\n");
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `make-my-meal-users-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a); a.click(); a.remove();
    toast(`Exported ${lastUsers.length} users`);
  } catch { toast("Download isn't allowed here — it works on the live site."); }
}

async function pageUser(email) {
  adminNav("users");
  app.innerHTML = shell("User", "Loading…", "");
  let r;
  try { r = await adminApi(`/users/${encodeURIComponent(email)}`); }
  catch (e) { app.innerHTML = shell("User not found", esc(e.message), `<a class="btn btn-ghost" href="${href("users")}" data-nav>← All users</a>`); return; }
  const u = r.user; const T = u.plan?.targets || {};
  const list = (arr, names) => (arr?.length ? arr.map((x) => esc(label(names, x))).join(", ") : "None");
  const preg = u.pregnancy === "pregnant" ? `Pregnant (trimester ${esc(u.trimester || 1)})` : u.pregnancy === "breastfeeding" ? "Breastfeeding" : "No";
  const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
  app.innerHTML = shell(esc(u.name), `${esc(u.email)} · joined ${esc(fmtDate(u.createdAt))}`, `
    <div class="detail-bar"><a href="${href("users")}" data-nav>← All users</a>
      <div class="detail-actions">${u.deactivated ? `<span class="pill off-pill">Deactivated</span>` : ""}${u.mustChangePassword ? `<span class="pill Overweight">Must set new password</span>` : ""}${actionButtons(u)}</div></div>
    <div class="grid2">
      <div class="chart-wrap"><h3>Body & goal</h3>${kv([
        ["Gender", u.gender === "female" ? "Female" : "Male"], ["Age", `${esc(u.age)} yrs`], ["Height", `${esc(u.height)} cm`], ["Weight", `${esc(u.weight)} kg`],
        ["Body fat", u.bodyFat ? `${esc(u.bodyFat)}%` : "Not given"], ["BMI", `${esc(T.bmi)} <span class="pill ${esc(T.bmiCategory)}">${esc(T.bmiCategory)}</span>`],
        ["Goal", esc(goalName(u.goal))], ["Activity", esc(u.activity)], ["Diet type", esc(dietName(u.dietType))]])}</div>
      <div class="chart-wrap"><h3>Health & preferences</h3>${kv([
        ["Pregnancy", preg], ["Conditions", list(u.conditions, CONDITIONS)], ["Allergies", list(u.allergies, ALLERGIES)],
        ["Cuisine", (u.cuisines?.length ? u.cuisines : [u.cuisine || "any"]).map((c) => esc(label(CUISINES, c))).join(", ")], ["Meals / day", esc(u.mealsPerDay || 5)], ["Step 2 done", u.detailsCompleted ? "✅ Yes" : "❌ Skipped"]])}</div>
      <div class="chart-wrap"><h3>Current plan</h3>${kv([
        ["Calories", `${esc(T.calories)} kcal/day`], ["Maintenance", `${esc(T.tdee)} kcal`], ["BMR", `${esc(T.bmr)} kcal`],
        ["Protein", `${esc(T.protein)} g`], ["Carbs", `${esc(T.carbs)} g`], ["Fat", `${esc(T.fat)} g`], ["Water", `${esc(T.water)} L`],
        ["Plan type", esc({ lose: "Fat loss", maintain: "Maintenance", gain: "Muscle gain" }[T.effectiveGoal] || "—")],
        ["Pace", `${esc(T.paceLabel || "—")}${T.weeklyKg ? ` (${T.weeklyKg > 0 ? "+" : ""}${esc(T.weeklyKg)} kg/week)` : ""}${T.zigzag ? ` · zigzag ${esc(T.zigzag.low)}/${esc(T.zigzag.high)}` : ""}`]])}
        ${(T.notes || []).map((x) => `<div class="note">⚠️ ${esc(x)}</div>`).join("")}</div>
      <div class="chart-wrap"><h3>Routine & lifestyle</h3>${kv([
        ["Target", u.targetWeight ? `${esc(u.targetWeight)} kg${u.targetDate ? ` by ${esc(fmtDate(u.targetDate))}` : ""}${T.target?.eta ? ` <span class="hint">(healthy ETA ${esc(fmtDate(T.target.eta))})</span>` : ""}` : "Not set"],
        ["Workout", u.workoutTime && u.workoutTime !== "none" ? `${esc(label(WORKOUT_TIMES, u.workoutTime))} · ${esc(label(WORKOUT_TYPES, u.workoutType || "gym"))}` : "None"],
        ["Day", `${esc(u.wakeTime || "07:00")} – ${esc(u.sleepTime || "23:00")}${u.nightShift ? " · night shift" : ""}`],
        ["Dislikes", [...(u.dislikes || []).map((d) => esc(label(DISLIKES, d))), u.dislikeOther ? esc(u.dislikeOther) : ""].filter(Boolean).join(", ") || "None"],
        ["Budget", esc(label(BUDGETS, u.budget || "medium"))], ["Eats at", (u.eatingPlaces?.length ? u.eatingPlaces : [u.eatingPlace || "home"]).map((x) => esc(label(PLACES, x))).join(", ")],
        ["Tea/coffee", u.teaCups ? `${esc(u.teaCups)} cups · ${esc(u.teaSugar || 0)} tsp sugar (${esc(T.teaKcal)} kcal)` : "None"],
        ["Fasting", esc(label(FASTING, u.fasting || "none"))], ["Medicines", u.medicines ? "Yes" : "No"],
        ["Water now", u.waterNow != null ? `${esc(u.waterNow)} glasses` : "—"], ["Sleep", u.sleepHours ? `${esc(u.sleepHours)} h` : "—"],
        ["Smoking", u.smoking === "yes" ? "Yes" : "No"], ["Alcohol", esc({ none: "Never", occasional: "Sometimes", regular: "Weekly+" }[u.alcohol || "none"])],
        ["Reminders", u.reminders?.channel && u.reminders.channel !== "none" ? `${esc(u.reminders.channel)}${u.reminders.phone ? ` (${esc(u.reminders.phone)})` : ""} at ${esc(u.reminders.time)}` : "Off"]])}</div>
      <div class="chart-wrap"><h3>Weight & check-ins</h3>${kv([
        ["Weigh-ins", (u.weights || []).length ? (u.weights || []).slice(-8).map((w) => `${esc(fmtDate(w.date))}: <b>${esc(w.kg)} kg</b>`).join("<br>") : "None yet"],
        ["Check-ins", (() => { const c = Object.entries(u.checkins || {}).filter(([, v]) => v.f); if (!c.length) return "None yet"; const y = c.filter(([, v]) => v.f === "yes").length, pa = c.filter(([, v]) => v.f === "partly").length; return `${c.length} days · ${y} followed fully, ${pa} partly`; })()],
        ["Meal swaps", esc(Object.keys(u.swaps || {}).length)]])}</div>
      <div class="chart-wrap"><h3>Account</h3>${kv([
        ["Joined", esc(fmt(u.createdAt))], ["Last login", `${esc(fmt(u.lastLoginAt))} (${esc(ago(u.lastLoginAt))})`], ["Total logins", esc(u.loginCount)],
        ["Date of birth", u.dob ? esc(fmtDate(u.dob)) : "Not given"],
        ["Profile updated", esc(fmt(u.updatedAt))], ["Status", u.deactivated ? "⏸️ Deactivated" : u.locked ? "🔒 Locked (too many wrong passwords)" : "✅ Active"]])}</div>
    </div>
    ${u.plan?.days ? `<div class="chart-wrap"><h3>7-day meal plan</h3>${u.plan.days.map((d, i) => `<details ${i === 0 ? "open" : ""}><summary><b>${esc(d.day)}</b> · ${esc(d.total.k)} kcal</summary>
      <ul class="mini">${d.meals.map((m) => `<li><span>${esc(m.label)}</span>${esc(m.name)} <small>${m.portion !== 1 ? `${esc(m.portion)}× · ` : ""}${esc(m.k)} kcal</small></li>`).join("")}</ul></details>`).join("")}</div>` : ""}
    <div class="chart-wrap"><h3>Activity</h3>${eventList(r.events, false)}</div>`);
  $(".detail-actions").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (b) runAction(b.dataset.act, u, () => pageUser(email), () => go("users"));
  });
}

// ---------- activity ----------
async function pageActivity() {
  adminNav("activity");
  app.innerHTML = shell("Activity", "Loading…", "");
  const draw = async (type = "") => {
    const r = await adminApi(`/activity?limit=300${type ? `&type=${encodeURIComponent(type)}` : ""}`);
    $("#list").innerHTML = eventList(r.events);
  };
  app.innerHTML = shell("Activity", "Sign-ups, logins, failed attempts, profile changes and admin actions (kept for 180 days).", `
    <div class="toolbar"><select id="type" aria-label="Filter by event"><option value="">All events</option>
      ${Object.entries(EVENTS).map(([k, [ic, t]]) => `<option value="${k}">${ic} ${t}</option>`).join("")}</select></div>
    <div class="chart-wrap" id="list"></div>`);
  $("#type").addEventListener("change", (e) => draw(e.target.value));
  await draw();
}

// ---------- settings ----------
async function pageSettings() {
  adminNav("settings");
  const meInfo = await adminApi("/me");
  app.innerHTML = shell("Settings", "", `
    <div class="grid2">
      <div class="panel"><h3>Change admin password</h3>
        <form id="f"><div class="err"></div>
          <div class="field"><label for="current">Current password</label><input id="current" name="current" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="password">New password</label><input id="password" name="password" type="password" autocomplete="new-password" required>${pwRules}</div>
          <div class="field"><label for="confirm">Confirm new password</label><input id="confirm" name="confirm" type="password" autocomplete="new-password" required></div>
          <button class="btn btn-primary" type="submit">Update password</button></form></div>
      <div class="chart-wrap"><h3>Admin account</h3><dl class="kv">
        <dt>Username</dt><dd>${esc(meInfo.username)}</dd>
        <dt>Last login</dt><dd>${esc(fmt(meInfo.lastLoginAt))}</dd>
        <dt>Password changed</dt><dd>${esc(meInfo.passwordChangedAt ? fmt(meInfo.passwordChangedAt) : "Never")}</dd></dl>
        <h3 style="margin-top:18px">How your data is protected</h3>
        <ul class="sec">
          <li>Passwords stored as scrypt hashes — nobody, including admin, can read them.</li>
          <li>5 wrong passwords lock the account for 15 minutes (users and admin).</li>
          <li>Admin sessions expire after 8 hours and end when the tab closes.</li>
          <li>Changing this password signs out every other admin session.</li>
          <li>Inputs are type-checked, so database injection tricks are rejected.</li>
        </ul></div>
    </div>`);
  wireForm($("#f"), async (d) => {
    if (d.password !== d.confirm) throw new Error("New passwords don't match.");
    const r = await adminApi("/password", { method: "POST", body: { current: d.current, password: d.password } });
    adminSession.token = r.token; toast("Password updated 🔑"); pageSettings();
  });
}

// ---------- router ----------
async function renderAdmin() {
  const sub = currentSub();
  document.title = "Admin · Make My Meal";
  try {
    if (!adminSession.token) return await pageGate();
    if (sub === "") return await pageOverview();
    if (sub === "users") return await pageUsers();
    if (sub === "activity") return await pageActivity();
    if (sub === "settings") return await pageSettings();
    const m = sub.match(/^user\/(.+)$/);
    if (m) { let e; try { e = decodeURIComponent(m[1]); } catch { e = ""; } return await pageUser(e); }
    go();
  } catch (e) {
    if (e.status === 401) return pageGate();
    app.innerHTML = shell("Something went wrong", esc(e.message), `<a class="btn btn-ghost" href="${href()}" data-nav>Back to overview</a>`);
  }
}
window.MMM_ADMIN = renderAdmin;
