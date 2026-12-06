/* =========================================================================
   Egyptian German School — platform client
   ========================================================================= */

const app = document.getElementById("app");
const modalRoot = document.getElementById("modal");
const toasts = document.getElementById("toasts");

const S = {
  me: null,
  settings: {},
  unread: 0,
  pending: 0,
  renderToken: 0,
  adminUsers: [],
  after: null,
};

const ROLE_LABEL = { admin: "Admin", teacher: "Teacher", student: "Student", parent: "Parent" };
const DEFAULT_PAGE = { admin: "admin", teacher: "feed", student: "hub", parent: "children" };

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-3.8-.9L3 21l1.9-4.6A8.4 8.4 0 1 1 21 11.5Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  star: '<path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9Z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="m8.2 13.5-1.7 8.5 5.5-3 5.5 3-1.7-8.5"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8Z"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  graduation: '<path d="M22 9 12 4 2 9l10 5 10-5Z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 20h16"/>',
  userPlus: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M19 8v6M16 11h6"/>',
  building: '<path d="M3 21h18"/><path d="M5 21V5l7-3 7 3v16"/><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M9 17h.01M15 17h.01"/>',
  child: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/><path d="M9 7h.01M15 7h.01"/>',
  external: '<path d="M14 3h7v7"/><path d="M21 3 11 13"/><path d="M19 14v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6"/>',
  filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
};

function ic(name, cls = "") {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

const esc = (value) =>
  String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

function initials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function avatarHTML(user, size = "") {
  const color = (user && user.avatar_color) || "#1b4b9b";
  return `<span class="avatar ${size}" style="background:${esc(color)}1f;color:${esc(color)};box-shadow:inset 0 0 0 1.5px ${esc(color)}33">${esc(initials(user && user.full_name))}</span>`;
}

function roleBadge(role) {
  return `<span class="badge badge-${esc(role)}">${ROLE_LABEL[role] || esc(role)}</span>`;
}

function logoUrl() {
  return S.settings.logo || "/assets/school-logo.png";
}

function schoolName() {
  return S.settings.school_name || "Egyptian German School";
}

function timeAgo(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Math.max(0, Date.now() - date.getTime()) / 1000;
  if (diff < 45) return "Just now";
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.round(diff / 86400)}d ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function fmtTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function fmtDay(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

function dueInfo(due) {
  if (!due) return { label: "No due date", cls: "" };
  const date = new Date(due);
  if (Number.isNaN(date.getTime())) return { label: due, cls: "" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const days = Math.round((target - today) / 86400000);
  if (days < 0) return { label: "Overdue", cls: "overdue" };
  if (days === 0) return { label: "Due today", cls: "soon" };
  if (days === 1) return { label: "Due tomorrow", cls: "soon" };
  return {
    label: "Due " + date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    cls: "",
  };
}

function starsHTML(points) {
  const negative = Number(points) < 0;
  return `<span class="stars ${negative ? "neg" : ""}">${ic("star")}${Number(points) || 0}</span>`;
}

function statusBadge(status) {
  const map = {
    active: '<span class="badge badge-green">Active</span>',
    pending: '<span class="badge badge-gold">Pending</span>',
    suspended: '<span class="badge badge-red">Suspended</span>',
    rejected: '<span class="badge badge-muted">Rejected</span>',
  };
  return map[status] || `<span class="badge badge-muted">${esc(status)}</span>`;
}

/* ------------------------------------------------------------------ api */
async function api(path, options = {}) {
  const opts = {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...options,
  };
  if (options.body != null) opts.body = JSON.stringify(options.body);
  const res = await fetch(path, opts);
  let data = {};
  try { data = await res.json(); } catch (err) { data = {}; }
  if (!res.ok) {
    const error = new Error(data.error || "Something went wrong. Please try again.");
    error.status = res.status;
    if (res.status === 401 && S.me) {
      S.me = null;
      renderAuth();
    }
    throw error;
  }
  return data;
}

function toast(message, isError = false) {
  const node = document.createElement("div");
  node.className = "toast" + (isError ? " err" : "");
  node.innerHTML = `${ic(isError ? "x" : "check")}<span>${esc(message)}</span>`;
  toasts.appendChild(node);
  setTimeout(() => {
    node.classList.add("leaving");
    setTimeout(() => node.remove(), 220);
  }, 3400);
}

function openModal(html, wide = false) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" data-action="backdrop-close">
      <div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true">${html}</div>
    </div>`;
  document.body.style.overflow = "hidden";
  setTimeout(() => {
    const first = modalRoot.querySelector("input:not([type=hidden]), textarea, select");
    if (first) first.focus();
  }, 60);
}

function closeModal() {
  modalRoot.innerHTML = "";
  document.body.style.overflow = "";
}

function modalHead(title, sub) {
  return `
    <div class="modal-head">
      <div class="mh-text"><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ""}</div>
      <button class="modal-close" data-action="close-modal" aria-label="Close">${ic("x")}</button>
    </div>`;
}

let confirmHandler = null;
function confirmDialog(title, text, label, fn) {
  confirmHandler = fn;
  openModal(`
    ${modalHead(title)}
    <div class="modal-body"><p class="muted small" style="line-height:1.6">${esc(text)}</p></div>
    <div class="modal-foot">
      <button class="btn btn-soft" data-action="close-modal">Cancel</button>
      <button class="btn btn-red" data-action="confirm-yes">${esc(label)}</button>
    </div>`);
}

/* ----------------------------------------------------------------- auth */
let authMode = "signin";
let authRole = "student";

function authBrandPanel() {
  return `
    <section class="auth-brand">
      <div>
        <div class="auth-plate"><img src="${esc(logoUrl())}" alt="${esc(schoolName())}"></div>
        <span class="eyebrow" style="color:#f3b6c0">The learning community</span>
        <h1 style="margin-top:12px">Two cultures.<br>One <em>brilliant</em> school.</h1>
        <div class="auth-ar">${esc(S.settings.school_name_ar || "المدرسة المصرية الألمانية")}</div>
        <div class="auth-tag">Cairo · Egypt · Academic year ${esc(S.settings.academic_year || "2026 / 2027")}</div>
        <div class="auth-points">
          <div class="auth-point"><span class="ap-ico">${ic("users")}</span><div><b>One place for the whole school</b>Teachers, students and parents connected in a single secure space.</div></div>
          <div class="auth-point"><span class="ap-ico">${ic("star")}</span><div><b>Celebrate every step</b>Stars, feedback and a personal workspace with each teacher.</div></div>
          <div class="auth-point"><span class="ap-ico">${ic("shield")}</span><div><b>Private by design</b>Every account is verified and approved by the school administration.</div></div>
        </div>
      </div>
      <div class="auth-quote">“Bildung ist der Schlüssel — education is the key that opens every door.”<span>Egyptian German School</span></div>
    </section>`;
}

function authField(label, name, type, placeholder, extra = "") {
  return `
    <div class="field">
      <label for="f-${name}">${esc(label)}</label>
      <input class="input" id="f-${name}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" ${extra}>
    </div>`;
}

function renderAuth() {
  document.title = "Sign in — Egyptian German School";
  const signIn = authMode === "signin";
  app.innerHTML = `
    <div class="auth">
      ${authBrandPanel()}
      <section class="auth-panel">
        <div class="auth-card">
          <div class="auth-mobile-logo">
            <div class="plate"><img src="${esc(logoUrl())}" alt="${esc(schoolName())}"></div>
          </div>
          <div class="auth-head">
            <span class="eyebrow">${signIn ? "Welcome back" : "Join the community"}</span>
            <h2>${signIn ? "Sign in to your school" : "Create your account"}</h2>
            <p>${signIn ? "Use the email address registered with the school." : "Registration is reviewed by the school administration."}</p>
          </div>
          <div class="auth-toggle">
            <button data-action="auth-mode" data-mode="signin" class="${signIn ? "active" : ""}">Sign in</button>
            <button data-action="auth-mode" data-mode="register" class="${!signIn ? "active" : ""}">Create account</button>
          </div>
          <div class="card" id="auth-card">
            <div class="card-pad">
              <div id="auth-error"></div>
              ${signIn ? signInForm() : registerForm()}
            </div>
          </div>
          ${signIn ? demoPanel() : `
            <div class="auth-footnote">Already have an account? <a href="#" data-action="auth-mode" data-mode="signin" style="color:#9e0b24;font-weight:700">Sign in here</a></div>`}
          <div class="auth-footnote">© ${new Date().getFullYear()} ${esc(schoolName())} · Private platform</div>
        </div>
      </section>
    </div>`;
}

function signInForm() {
  return `
    <form data-form="login" novalidate>
      <div class="field">
        <label for="login-email">School email</label>
        <div class="input-icon">${ic("mail")}<input class="input" id="login-email" name="email" type="email" autocomplete="username" placeholder="you@egs.edu.eg" required></div>
      </div>
      <div class="field">
        <label for="login-password">Password</label>
        <div class="input-icon">${ic("lock")}<input class="input" id="login-password" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required></div>
      </div>
      <button class="btn btn-primary btn-block" type="submit" data-submit>${ic("lock")}<span>Sign in</span></button>
    </form>`;
}

function registerForm() {
  const roleTiles = [
    ["student", "Student", "Learn & grow", "graduation"],
    ["teacher", "Teacher", "Teach & inspire", "book"],
    ["parent", "Parent", "Follow & support", "users"],
  ];
  return `
    <form data-form="register" novalidate>
      <div class="role-picker">
        ${roleTiles.map(([value, label, sub, icon]) => `
          <button type="button" class="role-tile ${authRole === value ? "active" : ""}" data-action="role-pick" data-role="${value}">
            ${ic(icon)}<b>${label}</b><span>${sub}</span>
          </button>`).join("")}
      </div>
      <input type="hidden" name="role" value="${authRole}">
      ${authField("Full name", "full_name", "text", "Your full name", "autocomplete=\"name\" required")}
      <div class="field-row">
        ${authField("Email", "email", "email", "you@example.com", "autocomplete=\"email\" required")}
        ${authField("Phone", "phone", "tel", "+20 …", "autocomplete=\"tel\"")}
      </div>
      ${authRole === "student" ? `
        <div class="field">
          <label for="reg-grade">Grade</label>
          <select class="select" id="reg-grade" name="grade" required>
            <option value="">Select your grade</option>
            <option>Grade 6</option><option>Grade 7</option><option>Grade 8</option><option>Grade 9</option>
          </select>
        </div>` : ""}
      ${authRole === "teacher" ? authField("Subject you teach", "subject", "text", "e.g. Mathematics", "required") : ""}
      <div class="field-row">
        ${authField("Password", "password", "password", "At least 6 characters", "autocomplete=\"new-password\" minlength=\"6\" required")}
        ${authField("Confirm password", "confirm", "password", "Repeat password", "autocomplete=\"new-password\" minlength=\"6\" required")}
      </div>
      <div class="auth-note">${ic("shield")}<span>A school administrator will verify your details before your account is activated. You will be able to sign in right after approval.</span></div>
      <button class="btn btn-gold btn-block" type="submit" data-submit>${ic("sparkles")}<span>Create my account</span></button>
    </form>`;
}

function demoPanel() {
  // Demo shortcuts are for local development only. On a real deployment the
  // seeded demo accounts have random passwords and must not be advertised.
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
  if (!localHost) return "";
  const demos = [
    ["Admin", "admin@egs.edu.eg", "Admin@123"],
    ["Teacher", "sarah.mueller@egs.edu.eg", "Teacher@123"],
    ["Student", "lina.hassan@egs.edu.eg", "Student@123"],
    ["Parent", "hassan.mahmoud@egs.edu.eg", "Parent@123"],
  ];
  return `
    <div class="auth-demo">
      <div class="auth-demo-label">Try the demo — one click sign in</div>
      <div class="demo-grid">
        ${demos.map(([role, email, password]) => `
          <button class="demo-btn" data-action="demo-login" data-email="${email}" data-password="${password}">
            <b>${role}</b><span>${email}</span>
          </button>`).join("")}
      </div>
    </div>`;
}

function showAuthError(message) {
  const box = document.getElementById("auth-error");
  if (box) box.innerHTML = `<div class="alert">${ic("x")}<span>${esc(message)}</span></div>`;
}

function authBusy(form, busy, label) {
  const btn = form.querySelector("[data-submit]");
  if (!btn) return;
  btn.disabled = busy;
  const span = btn.querySelector("span");
  if (span) span.textContent = busy ? (label || "Please wait…") : (btn.dataset.label || span.textContent);
}

async function loginAs(email, password) {
  try {
    await api("/api/auth/login", { method: "POST", body: { email, password } });
    await startApp();
  } catch (err) {
    showAuthError(err.message);
    toast(err.message, true);
  }
}

/* ----------------------------------------------------------------- shell */
const NAV = {
  teacher: [
    { page: "feed", label: "Home", icon: "home" },
    { page: "messages", label: "Messages", icon: "chat", badge: "unread" },
    { page: "students", label: "My students", icon: "users" },
    { page: "classes", label: "Classes", icon: "grid" },
    { page: "homework", label: "Homework", icon: "clipboard" },
  ],
  student: [
    { page: "hub", label: "My teachers", icon: "book" },
    { page: "feed", label: "School feed", icon: "home" },
    { page: "messages", label: "Messages", icon: "chat", badge: "unread" },
    { page: "homework", label: "Homework", icon: "clipboard" },
  ],
  parent: [
    { page: "children", label: "My children", icon: "child" },
    { page: "feed", label: "School feed", icon: "home" },
    { page: "messages", label: "Messages", icon: "chat", badge: "unread" },
    { page: "homework", label: "Homework", icon: "clipboard" },
  ],
  admin: [
    { page: "admin", label: "Admin console", icon: "shield", badge: "pending" },
    { page: "feed", label: "School feed", icon: "home" },
    { page: "messages", label: "Messages", icon: "chat", badge: "unread" },
    { page: "classes", label: "Classes", icon: "grid" },
  ],
};

const META = {
  feed: ["Campus life", "Home"],
  messages: ["Direct messages", "Messages"],
  students: ["Your roster", "My students"],
  student: ["Learner profile", "Student"],
  hub: ["Your learning space", "My teachers"],
  teacher: ["Teacher workspace", "Classroom"],
  homework: ["Assignments", "Homework"],
  classes: ["School structure", "Classes"],
  class: ["Classroom", "Class"],
  children: ["Family space", "My children"],
  admin: ["School operations", "Admin console"],
  profile: ["Your account", "Profile"],
};

function defaultPage() {
  return DEFAULT_PAGE[S.me ? S.me.role : "student"] || "feed";
}

function navKey(page) {
  if (page === "student") return "students";
  if (page === "teacher") return S.me && S.me.role === "parent" ? "children" : "hub";
  if (page === "class") return "classes";
  return page;
}

function navHTML() {
  const items = NAV[S.me.role] || [];
  return items.map((item) => {
    let badge = "";
    if (item.badge === "unread") {
      const n = S.unread;
      badge = `<span class="nav-badge" data-badge="unread" style="${n ? "" : "display:none"}">${n}</span>`;
    }
    if (item.badge === "pending") {
      const n = S.pending;
      badge = `<span class="nav-badge gold" data-badge="pending" style="${n ? "" : "display:none"}">${n}</span>`;
    }
    return `<a href="#/${item.page}" data-nav="${item.page}">${ic(item.icon)}<span>${esc(item.label)}</span>${badge}</a>`;
  }).join("");
}

function renderShell() {
  const me = S.me;
  app.innerHTML = `
    <div class="scrim" data-action="close-sidebar"></div>
    <div class="shell">
      <aside class="sidebar" id="sidebar">
        <a class="brand" href="#/${defaultPage()}">
          <div class="brand-plate"><img src="${esc(logoUrl())}" alt="${esc(schoolName())}"></div>
          <div class="brand-cap">Learning platform</div>
        </a>
        <div>
          <div class="nav-label">Workspace</div>
          <nav class="nav" id="main-nav">${navHTML()}</nav>
        </div>
        <div class="sidebar-foot">
          <div class="school-mini">
            <strong>${esc(schoolName())}</strong>
            ${esc(S.settings.academic_year || "2026 / 2027")}<br>
            ${esc(S.settings.address || "New Cairo, Egypt")}
          </div>
          <div class="user-chip">
            <a href="#/profile" class="flex grow" style="min-width:0;color:inherit">
              ${avatarHTML(me)}
              <span class="who"><b>${esc(me.full_name)}</b><span>${ROLE_LABEL[me.role]}</span></span>
            </a>
            <button class="icon-btn" style="width:30px;height:30px;border:0;background:#ecf1fa;color:#1b4b9b" data-action="logout" title="Sign out">${ic("logout")}</button>
          </div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <button class="icon-btn menu-btn" data-action="toggle-sidebar" aria-label="Menu">${ic("menu")}</button>
          <div class="topbar-title">
            <div class="eyebrow" id="tb-eyebrow">Workspace</div>
            <h2 id="tb-title">Home</h2>
          </div>
          <div class="topbar-spacer"></div>
          <div class="topbar-actions">
            <span class="topbar-date">${esc(todayLabel())}</span>
            <button class="quickfind" data-action="quickfind" title="Quick find (Ctrl+K)">
              ${ic("search")}<span>Quick find</span><kbd>Ctrl K</kbd>
            </button>
            <button class="icon-btn" data-action="go-messages" aria-label="Messages">
              ${ic("bell")}${S.unread ? '<span class="dot"></span>' : ""}
            </button>
            <button class="icon-btn" style="padding:0;border-radius:50%;background:transparent;border-color:transparent" data-action="go-profile" aria-label="Profile">
              ${avatarHTML(me)}
            </button>
          </div>
        </header>
        <main class="content" id="view"></main>
      </div>
    </div>`;
  setActiveNav();
}

function setActiveNav() {
  const raw = location.hash.replace(/^#\/?/, "");
  const page = raw.split("/").filter(Boolean)[0] || defaultPage();
  const key = navKey(page);
  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.classList.toggle("active", link.dataset.nav === key);
  });
  const meta = META[page] || META.feed;
  const eyebrow = document.getElementById("tb-eyebrow");
  const title = document.getElementById("tb-title");
  if (eyebrow) eyebrow.textContent = meta[0];
  if (title) title.textContent = meta[1];
}

function updateBadges() {
  document.querySelectorAll('[data-badge="unread"]').forEach((el) => {
    el.textContent = S.unread;
    el.style.display = S.unread ? "" : "none";
  });
  document.querySelectorAll('[data-badge="pending"]').forEach((el) => {
    el.textContent = S.pending;
    el.style.display = S.pending ? "" : "none";
  });
  const bell = document.querySelector('.topbar [data-action="go-messages"]');
  if (bell) {
    const dot = bell.querySelector(".dot");
    if (S.unread && !dot) bell.insertAdjacentHTML("beforeend", '<span class="dot"></span>');
    if (!S.unread && dot) dot.remove();
  }
}

async function refreshBadges() {
  if (!S.me) return;
  try {
    const data = await api("/api/bootstrap");
    S.unread = data.unread_messages || 0;
    if (data.pending_approvals != null) S.pending = data.pending_approvals;
    updateBadges();
  } catch (err) { /* keep quiet */ }
}

/* ---------------------------------------------------------------- router */
const views = {
  feed: viewFeed,
  messages: viewMessages,
  students: viewStudents,
  student: viewStudentDetail,
  hub: viewHub,
  teacher: viewTeacherWorkspace,
  homework: viewHomework,
  classes: viewClasses,
  class: viewClassDetail,
  children: viewChildren,
  admin: viewAdmin,
  profile: viewProfile,
};

function skeletonView() {
  return `
    <div class="skeleton sk-card" style="height:150px;margin-bottom:18px"></div>
    <div class="grid grid-3">
      <div class="skeleton sk-card"></div>
      <div class="skeleton sk-card"></div>
      <div class="skeleton sk-card"></div>
    </div>
    <div class="skeleton" style="height:240px;margin-top:18px"></div>`;
}

function errorState(message) {
  return `<div class="card empty" style="padding:60px 24px">
    <div class="ico">${ic("shield")}</div>
    <h3>We couldn't load this page</h3>
    <p>${esc(message || "Please check your connection and try again.")}</p>
    <button class="btn btn-primary btn-sm" data-action="reload-page">Try again</button>
  </div>`;
}

async function router() {
  if (!S.me) return;
  const raw = location.hash.replace(/^#\/?/, "");
  const parts = raw.split("/").filter(Boolean);
  const page = parts[0] || defaultPage();
  const viewFn = page === "students" && parts[1] ? viewStudentDetail : (views[page] || viewFeed);
  const view = document.getElementById("view");
  if (!view) return;
  setActiveNav();
  const token = ++S.renderToken;
  view.innerHTML = skeletonView();
  try {
    const result = await viewFn(parts[1], parts[2], parts[3]);
    if (token !== S.renderToken) return;
    const out = typeof result === "string" ? { html: result } : (result || { html: "" });
    view.innerHTML = out.html;
    document.title = `${(META[page] || META.feed)[1]} — ${schoolName()}`;
    if (out.after) out.after();
  } catch (err) {
    if (token !== S.renderToken) return;
    view.innerHTML = errorState(err.message);
  }
}

function navigate(page) {
  location.hash = "#/" + page;
}

async function startApp() {
  const data = await api("/api/bootstrap");
  S.me = data.user;
  S.settings = data.settings || {};
  S.unread = data.unread_messages || 0;
  S.pending = data.pending_approvals || 0;
  renderShell();
  if (!location.hash || location.hash === "#" || location.hash === "#/") {
    history.replaceState(null, "", "#/" + defaultPage());
  }
  await router();
}

async function boot() {
  window.addEventListener("hashchange", router);
  try {
    await startApp();
  } catch (err) {
    renderAuth();
  }
  setInterval(refreshBadges, 30000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshBadges();
  });
}

/* ------------------------------------------------------------------ feed */
function postCard(post) {
  const canDelete = S.me.role === "admin" || post.author_id === S.me.id;
  const audiencePill = post.audience === "class" && post.class_name
    ? `<span class="pill" style="padding:2px 8px;font-size:10.5px">${esc(post.class_name)}</span>`
    : post.audience === "teachers"
      ? '<span class="pill" style="padding:2px 8px;font-size:10.5px">Staff only</span>'
      : "";
  return `
    <article class="card post" data-post="${post.id}">
      <div class="post-head">
        ${avatarHTML(post)}
        <div class="post-who">
          <div class="post-name">
            <b>${esc(post.full_name)}</b>
            ${roleBadge(post.role)}
            ${audiencePill}
          </div>
          <div class="post-meta">
            <span>${timeAgo(post.created_at)}</span>
            ${post.pinned ? '<span class="dot-sep"></span><span>Pinned</span>' : ""}
          </div>
        </div>
        ${canDelete ? `<button class="post-menu" data-action="delete-post" data-id="${post.id}" title="Delete post">${ic("trash")}</button>` : ""}
      </div>
      <div class="post-body">${esc(post.body)}</div>
      <div class="post-foot">
        <button class="post-btn ${post.liked ? "liked" : ""}" data-action="like-post" data-id="${post.id}">
          ${ic("heart")}<span data-like-count>${post.likes || 0}</span>
        </button>
        <button class="post-btn" data-action="toggle-comments" data-id="${post.id}">
          ${ic("message")}<span data-comment-count>${post.comments || 0}</span>
        </button>
        <span class="post-time">${fmtTime(post.created_at)}</span>
      </div>
      <div class="comments" data-comments="${post.id}" hidden></div>
    </article>`;
}

function commentHTML(comment) {
  return `
    <div class="comment">
      ${avatarHTML(comment, "sm")}
      <div class="bubble"><b>${esc(comment.full_name)}</b>${esc(comment.body)}</div>
    </div>`;
}

async function viewFeed() {
  const [feedData, classData, assignData, leadData, contactData] = await Promise.all([
    api("/api/feed"),
    api("/api/classes").catch(() => ({ classes: [] })),
    api("/api/assignments").catch(() => ({ assignments: [] })),
    api("/api/leaderboard").catch(() => ({ leaderboard: [] })),
    api("/api/contacts").catch(() => ({ contacts: [] })),
  ]);
  const posts = feedData.posts || [];
  const classes = classData.classes || [];
  const assignments = (assignData.assignments || []).slice(0, 3);
  const leaders = (leadData.leaderboard || []).slice(0, 5);
  const contacts = (contactData.contacts || []).slice(0, 4);
  const canPost = S.me.role === "teacher" || S.me.role === "admin";

  const composer = canPost ? `
    <form class="composer" data-form="create-post">
      <div class="composer-top">
        ${avatarHTML(S.me)}
        <textarea name="body" placeholder="Share an update with your ${S.me.role === "admin" ? "school" : "classes"}…" maxlength="3000" required></textarea>
      </div>
      <div class="composer-bar">
        <select class="select" name="audience" data-audience>
          <option value="school">Whole school</option>
          <option value="class">A class</option>
          ${S.me.role === "teacher" ? '<option value="teachers">Teachers only</option>' : ""}
        </select>
        <select class="select" name="class_id" data-class-select hidden>
          <option value="">Choose class…</option>
          ${classes.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}
        </select>
        <div class="spacer"></div>
        <button class="btn btn-gold btn-sm" type="submit">${ic("send")} Post</button>
      </div>
    </form>` : "";

  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">Campus feed</span>
          <h1 class="page-title">${greeting()}, <em>${esc(S.me.full_name.split(" ")[0])}</em></h1>
          <p class="page-sub">${esc(todayLabel())} · News, homework and moments from the ${esc(schoolName())} community.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-soft btn-sm" data-action="new-chat">${ic("message")} New message</button>
        </div>
      </div>
      <div class="feed-grid">
        <div class="feed-main">
          ${composer}
          ${posts.length ? posts.map(postCard).join("") : `
            <div class="card empty">
              <div class="ico">${ic("sparkles")}</div>
              <h3>No posts yet</h3>
              <p>${canPost ? "Share the first update with your school community." : "Class and school updates will appear here."}</p>
            </div>`}
        </div>
        <aside class="feed-rail">
          <div class="card rail-card">
            <div class="rail-title">Up next ${ic("calendar")}</div>
            <div class="rail-list">
              ${assignments.length ? assignments.map((a) => {
                const due = dueInfo(a.due_date);
                return `<a class="rail-item" href="#/homework">
                  <span class="rail-dot" style="background:${esc(a.teacher_color || "#1b4b9b")}"></span>
                  <div class="grow"><b>${esc(a.title)}</b><span>${esc(a.subject || "Homework")}${a.class_name ? " · " + esc(a.class_name) : ""}</span></div>
                  <span class="when">${esc(due.label.replace("Due ", ""))}</span>
                </a>`;
              }).join("") : '<p class="muted small" style="padding:6px 8px">Nothing due right now.</p>'}
            </div>
            <a class="btn btn-soft btn-sm btn-block" href="#/homework" style="margin-top:12px">Open homework</a>
          </div>

          <div class="card rail-card">
            <div class="rail-title">Star standouts ${ic("award")}</div>
            ${leaders.length ? leaders.map((l, i) => `
              <div class="lead-row">
                <span class="lead-rank">${i + 1}</span>
                ${avatarHTML(l, "xs")}
                <div class="grow" style="min-width:0"><b class="small ellipsis" style="display:block">${esc(l.full_name)}</b><span class="tiny muted">${esc(l.class_name || l.grade || "")}</span></div>
                <span class="pts">${l.points}</span>
              </div>`).join("") : '<p class="muted small">Stars will appear here.</p>'}
          </div>

          <div class="card rail-card">
            <div class="rail-title">Quick message ${ic("chat")}</div>
            ${contacts.length ? contacts.map((c) => `
              <div class="contact-row">
                ${avatarHTML(c, "sm")}
                <div class="who"><b>${esc(c.full_name)}</b><span>${esc(c.subtitle || ROLE_LABEL[c.role])}</span></div>
                <button class="mini-msg" data-action="message-user" data-id="${c.id}" title="Message">${ic("message")}</button>
              </div>`).join("") : '<p class="muted small">No contacts available yet.</p>'}
            <button class="btn btn-soft btn-sm btn-block" style="margin-top:10px" data-action="new-chat">${ic("plus")} Start a conversation</button>
          </div>
        </aside>
      </div>`,
  };
}

/* -------------------------------------------------------------- messages */
function convItem(conv, active) {
  return `
    <div class="conv ${active ? "active" : ""} ${conv.unread ? "unread" : ""}" data-action="open-conv" data-cid="${conv.id}">
      ${avatarHTML({ full_name: conv.other_name, avatar_color: conv.other_color }, "sm")}
      <div class="who">
        <div class="top"><b>${esc(conv.other_name)}</b><span class="time">${timeAgo(conv.last_at || conv.created_at)}</span></div>
        <p>${conv.last_sender === S.me.id ? "You: " : ""}${esc(conv.last_body || "Start the conversation…")}</p>
      </div>
      ${conv.unread ? `<span class="unread-dot">${conv.unread > 9 ? "9+" : conv.unread}</span>` : ""}
    </div>`;
}

function chatHTML(detail) {
  const other = detail.conversation.other || {};
  let lastDay = "";
  const messages = detail.messages.map((m) => {
    let day = "";
    const dayLabel = fmtDay(m.created_at);
    if (dayLabel !== lastDay) {
      lastDay = dayLabel;
      day = `<div class="chat-day">${esc(dayLabel)}</div>`;
    }
    return `${day}
      <div class="bubble-row ${m.sender_id === S.me.id ? "mine" : ""}">
        <div>
          <div class="bubble-msg">${esc(m.body)}</div>
          <div class="bubble-meta">${fmtTime(m.created_at)}</div>
        </div>
      </div>`;
  }).join("");
  return `
    <div class="chat" data-chat="${detail.conversation.id}">
      <div class="chat-head">
        ${avatarHTML(other)}
        <div class="who grow">
          <b>${esc(other.full_name || "Conversation")}</b>
          <span>${other.role === "teacher" ? esc(other.subject || "Teacher") : other.role === "student" ? esc(other.grade || "Student") : other.role === "parent" ? "Parent" : "School administration"}</span>
        </div>
        ${roleBadge(other.role || "admin")}
      </div>
      <div class="chat-body">
        ${messages || '<div class="chat-empty" style="padding:40px"><p>No messages yet. Say hello!</p></div>'}
      </div>
      <form class="chat-input" data-form="send-message" data-cid="${detail.conversation.id}">
        <textarea name="body" rows="1" placeholder="Write a message…" maxlength="2000" required></textarea>
        <button class="send" type="submit" aria-label="Send">${ic("send")}</button>
      </form>
    </div>`;
}

async function viewMessages(cid) {
  const [convData, contactData] = await Promise.all([
    api("/api/conversations"),
    api("/api/contacts"),
  ]);
  const conversations = convData.conversations || [];
  const contacts = contactData.contacts || [];
  let detail = null;
  let chatError = "";
  if (cid) {
    try {
      detail = await api("/api/conversations/" + cid);
    } catch (err) {
      chatError = err.message;
    }
  }
  const active = detail ? Number(cid) : null;

  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">Private & secure</span>
          <h1 class="page-title">Messages</h1>
          <p class="page-sub">Chat directly with teachers, students and parents — every conversation stays inside the school.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-gold btn-sm" data-action="new-chat">${ic("plus")} New message</button>
        </div>
      </div>
      <div class="msg-layout">
        <div class="conv-panel">
          <div class="conv-head">
            <div class="flex-between">
              <h3>Conversations</h3>
              <span class="pill" style="padding:2px 8px">${conversations.length}</span>
            </div>
            <div class="conv-search">${ic("search")}<input type="search" placeholder="Search conversations…" data-filter-cards=".conv"></div>
          </div>
          <div class="conv-list">
            ${conversations.length
              ? conversations.map((c) => convItem(c, c.id === active)).join("")
              : `<div class="conv-empty">
                   <div class="empty" style="padding:24px 10px">
                     <div class="ico">${ic("chat")}</div>
                     <h3 style="font-size:17px">No conversations yet</h3>
                     <p>Start a conversation with someone at school.</p>
                     <button class="btn btn-primary btn-sm" data-action="new-chat">New message</button>
                   </div>
                 </div>`}
          </div>
        </div>
        ${detail ? chatHTML(detail) : `
          <div class="chat">
            <div class="chat-empty">
              <div class="big-icon">${ic(chatError ? "shield" : "chat")}</div>
              <h3>${chatError ? "Conversation unavailable" : "Your conversations live here"}</h3>
              <p class="small">${esc(chatError || "Choose a conversation on the left, or start a new one with a teacher, student or parent.")}</p>
              <button class="btn btn-gold btn-sm" data-action="new-chat">${ic("plus")} New message</button>
            </div>
          </div>`}
      </div>`,
    after: () => {
      const body = document.querySelector(".chat-body");
      if (body) body.scrollTop = body.scrollHeight;
      const input = document.querySelector(".chat-input textarea");
      if (input) {
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            input.closest("form").requestSubmit();
          }
        });
      }
    },
  };
}

/* -------------------------------------------------------------- student hub */
function teacherCard(t) {
  return `
    <article class="card teacher-card" style="--c:${esc(t.avatar_color)}" data-action="open-teacher" data-id="${t.id}">
      <div class="tc-top">
        ${avatarHTML(t, "lg")}
        <div class="who">
          <b>${esc(t.full_name)}</b>
          <span>${esc(t.subject)}</span>
          <div style="margin-top:7px"><span class="tc-subject">${esc(t.enrollment_subject || t.subject)}</span></div>
        </div>
        ${t.unread ? `<span class="nav-badge">${t.unread > 9 ? "9+" : t.unread}</span>` : ""}
      </div>
      <div class="tc-last">${t.last_post ? esc(t.last_post.body) : "No class posts yet. Say hello!"}</div>
      <div class="tc-foot">
        <span class="tc-mini gold">${ic("star")}${t.points} stars</span>
        <span class="tc-mini blue">${ic("clipboard")}${t.homework} to do</span>
        <button class="tc-go" data-action="message-user" data-id="${t.id}" title="Message ${esc(t.full_name)}">${ic("message")}</button>
      </div>
    </article>`;
}

async function viewHub() {
  const data = await api("/api/my-teachers");
  const teachers = data.teachers || [];
  const totalStars = teachers.reduce((sum, t) => sum + Number(t.points || 0), 0);
  const pending = teachers.reduce((sum, t) => sum + Number(t.homework || 0), 0);
  const unread = teachers.reduce((sum, t) => sum + Number(t.unread || 0), 0);

  return {
    html: `
      <div class="hub-hero">
        <span class="eyebrow">Your learning space</span>
        <h1>${greeting()}, <em>${esc(S.me.full_name.split(" ")[0])}</em></h1>
        <p>Every teacher has a private workspace for you. Open a teacher to see their posts, homework and stars — separately, at your own pace.</p>
        <div class="hub-stats">
          <div class="hub-stat"><b>${teachers.length}</b><span>Teachers</span></div>
          <div class="hub-stat"><b>${totalStars}</b><span>Stars earned</span></div>
          <div class="hub-stat"><b>${pending}</b><span>Tasks to do</span></div>
          <div class="hub-stat"><b>${unread}</b><span>New messages</span></div>
        </div>
      </div>
      <div class="page-head">
        <div>
          <span class="eyebrow">Follow each teacher separately</span>
          <h2 class="page-title" style="font-size:26px">My teachers</h2>
        </div>
        <div class="page-actions">
          <button class="btn btn-soft btn-sm" data-action="new-chat">${ic("message")} Message a teacher</button>
        </div>
      </div>
      ${teachers.length
        ? `<div class="teacher-grid">${teachers.map(teacherCard).join("")}</div>`
        : `<div class="card empty">
             <div class="ico">${ic("book")}</div>
             <h3>Your teachers will appear here</h3>
             <p>Once the school links you to your classes, each teacher gets a personal workspace on this page.</p>
           </div>`}`,
  };
}

/* ------------------------------------------------------- teacher workspace */
async function viewTeacherWorkspace(tid, extra) {
  let studentId = extra || null;
  if (!studentId && S.me.role === "parent") {
    const kids = await api("/api/children");
    studentId = kids.children && kids.children[0] ? kids.children[0].id : null;
  }
  const path = `/api/teachers/${tid}/workspace${studentId ? `?student_id=${studentId}` : ""}`;
  const ws = await api(path);
  const teacher = ws.teacher;
  const posts = (ws.posts || []).map((p) => ({
    ...p,
    author_id: teacher.id,
    full_name: teacher.full_name,
    role: "teacher",
    avatar_color: teacher.avatar_color,
  }));
  const pendingCount = (ws.assignments || []).filter((a) => a.status !== "done").length;
  const canToggle = S.me.role === "student";

  return {
    html: `
      <div class="flex" style="margin-bottom:14px;gap:6px">
        <button class="btn btn-ghost btn-sm" data-action="back">${ic("back")} Back</button>
        <span class="tiny muted">/ ${esc(ws.student ? ws.student.full_name : "")}${S.me.role === "parent" ? " · your child" : ""}</span>
      </div>
      <div class="ws-banner" style="--c:${esc(teacher.avatar_color)}">
        ${avatarHTML(teacher, "lg")}
        <div class="who">
          <span class="eyebrow" style="color:rgba(255,255,255,.65)">${esc(teacher.subject || "Teacher")} · workspace</span>
          <h1>${esc(teacher.full_name)}</h1>
          <p>${esc(teacher.bio || "Welcome to my classroom workspace.")}</p>
        </div>
        <div class="ws-actions">
          <button class="btn btn-soft btn-sm" data-action="${ws.conversation_id ? "open-conv" : "message-user"}"
                  data-${ws.conversation_id ? "cid" : "id"}="${ws.conversation_id || teacher.id}">
            ${ic("message")} Message
          </button>
          <a class="btn btn-soft btn-sm" href="#/homework">${ic("clipboard")} Homework</a>
        </div>
      </div>
      <div class="ws-stats">
        <div class="card ws-stat">
          <span class="ico" style="background:#fdecef;color:#9e0b24">${ic("star")}</span>
          <div><b>${ws.total_points}</b><span>Stars with ${esc(teacher.full_name.split(" ")[0])}</span></div>
        </div>
        <div class="card ws-stat">
          <span class="ico" style="background:#ecf1fa;color:#1b4b9b">${ic("clipboard")}</span>
          <div><b>${pendingCount}</b><span>Tasks to do</span></div>
        </div>
        <div class="card ws-stat">
          <span class="ico" style="background:#ecf1fa;color:#1b4b9b">${ic("message")}</span>
          <div><b>${posts.length}</b><span>Class updates</span></div>
        </div>
      </div>
      <div class="ws-cols">
        <div class="feed-main">
          <div class="card-head" style="margin:2px 2px 0">
            <div><div class="card-title">From ${esc(teacher.full_name.split(" ")[0])}</div><div class="card-sub">Posts shared with this classroom</div></div>
          </div>
          ${posts.length ? posts.map(postCard).join("") : `<div class="card empty"><div class="ico">${ic("book")}</div><h3>No updates yet</h3><p>This teacher hasn't posted to your class yet.</p></div>`}
        </div>
        <aside class="feed-rail" style="position:static">
          <div class="card rail-card">
            <div class="rail-title">Homework ${ic("clipboard")}</div>
            ${ws.assignments.length
              ? `<div class="hw-list">${ws.assignments.map((a) => hwItem(a, canToggle, false)).join("")}</div>`
              : '<p class="muted small" style="padding:4px 6px">No homework from this teacher.</p>'}
          </div>
          <div class="card rail-card">
            <div class="rail-title">Star history ${ic("award")}</div>
            ${ws.points.length ? `<div class="timeline">${ws.points.map((p) => `
              <div class="tl-item">
                <span class="tl-dot ${p.amount >= 0 ? "pos" : "neg"}">${p.amount > 0 ? "+" : ""}${p.amount}</span>
                <div class="what"><b>${esc(p.reason)}</b><span>${fmtDate(p.created_at)}</span></div>
              </div>`).join("")}</div>`
              : '<p class="muted small" style="padding:4px 6px">No stars from this teacher yet.</p>'}
          </div>
        </aside>
      </div>`,
  };
}

/* ---------------------------------------------------------------- students */
async function viewStudents() {
  const data = await api("/api/students");
  const students = data.students || [];
  const totalStars = students.reduce((sum, s) => sum + Number(s.points || 0), 0);
  const classes = new Set(students.map((s) => s.class_name).filter(Boolean));

  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">Your roster</span>
          <h1 class="page-title">My <em>students</em></h1>
          <p class="page-sub">Everyone enrolled in your subjects. Tap a student to see their stars, homework and family contacts.</p>
        </div>
        <div class="page-actions">
          <span class="pill">${ic("users")} ${students.length} students</span>
          <span class="pill">${ic("grid")} ${classes.size} classes</span>
          <span class="pill">${ic("star")} ${totalStars} stars</span>
        </div>
      </div>
      <div class="filter-bar">
        <div class="filter-search">${ic("search")}<input class="input" type="search" placeholder="Search by name or class…" data-filter-cards="[data-student-card]"></div>
      </div>
      ${students.length ? `
        <div class="student-grid">
          ${students.map((s) => `
            <article class="card student-card" data-student-card data-action="open-student" data-id="${s.id}">
              ${avatarHTML(s)}
              <div class="who">
                <b>${esc(s.full_name)}</b>
                <span>${esc(s.class_name || s.grade || "Student")}</span>
              </div>
              ${starsHTML(s.points)}
            </article>`).join("")}
        </div>` : `<div class="card empty">
          <div class="ico">${ic("users")}</div>
          <h3>No students yet</h3>
          <p>Students linked to your subjects will appear here after the administration enrolls them.</p>
        </div>`}`,
  };
}

async function viewStudentDetail(id) {
  const data = await api("/api/students/" + id);
  const student = data.student;
  const canAward = S.me.role === "teacher" || S.me.role === "admin";
  const isParent = S.me.role === "parent";
  const pending = (data.assignments || []).filter((a) => a.status !== "done").length;

  return {
    html: `
      <div class="flex" style="margin-bottom:14px;gap:6px">
        <button class="btn btn-ghost btn-sm" data-action="back">${ic("back")} Back</button>
        <span class="tiny muted">/ ${isParent ? "my child" : "student profile"}</span>
      </div>
      <div class="card person-hero" style="margin-bottom:18px">
        ${avatarHTML(student, "xl")}
        <div class="who">
          <span class="eyebrow">${esc(student.class_name || student.grade || "Student")}</span>
          <h1>${esc(student.full_name)}</h1>
          <div class="flex-wrap flex" style="gap:7px">
            ${roleBadge("student")}
            ${student.class_name ? `<span class="pill">${ic("grid")} ${esc(student.class_name)}</span>` : ""}
            <span class="pill">${ic("clipboard")} ${pending} tasks to do</span>
          </div>
          <div class="meta">
            <span class="pill">${ic("mail")} ${esc(student.email)}</span>
            ${student.phone ? `<span class="pill">${ic("phone")} ${esc(student.phone)}</span>` : ""}
          </div>
        </div>
        <div class="score"><b>${data.total_points}</b><span>Stars</span></div>
        ${canAward ? `<button class="btn btn-gold btn-sm" data-action="give-points" data-id="${student.id}" data-name="${esc(student.full_name)}">${ic("star")} Give stars</button>` : ""}
      </div>
      <div class="ws-cols">
        <div class="feed-main">
          <div class="card card-pad">
            <div class="card-head">
              <div><div class="card-title">Star history</div><div class="card-sub">Recognition and behaviour notes</div></div>
              ${starsHTML(data.total_points)}
            </div>
            ${data.points.length ? `<div class="timeline">${data.points.map((p) => `
              <div class="tl-item">
                <span class="tl-dot ${p.amount >= 0 ? "pos" : "neg"}">${p.amount > 0 ? "+" : ""}${p.amount}</span>
                <div class="what"><b>${esc(p.reason)}</b><span>${esc(p.teacher_name)} · ${fmtDate(p.created_at)}</span></div>
                <span class="when">${timeAgo(p.created_at)}</span>
              </div>`).join("")}</div>`
              : '<p class="muted small">No stars recorded yet.</p>'}
          </div>
          <div class="card card-pad">
            <div class="card-head">
              <div><div class="card-title">Homework</div><div class="card-sub">Latest assignments for this class</div></div>
              <a class="btn btn-soft btn-sm" href="#/homework">All homework</a>
            </div>
            ${data.assignments.length ? `<div class="hw-list">${data.assignments.slice(0, 8).map((a) => hwItem(a, false, true)).join("")}</div>` : '<p class="muted small">No homework assigned yet.</p>'}
          </div>
        </div>
        <aside class="feed-rail" style="position:static">
          <div class="card rail-card">
            <div class="rail-title">Teachers ${ic("book")}</div>
            ${data.teachers.map((t) => `
              <div class="contact-row">
                ${avatarHTML(t, "sm")}
                <div class="who"><b>${esc(t.full_name)}</b><span>${esc(t.enrollment_subject || t.subject)}</span></div>
                ${S.me.role === "parent" || S.me.role === "admin"
                  ? `<a class="mini-msg" href="#/teacher/${t.id}/${student.id}" title="Open workspace">${ic("chevron")}</a>`
                  : `<button class="mini-msg" data-action="message-user" data-id="${t.id}" title="Message">${ic("message")}</button>`}
              </div>`).join("")}
          </div>
          <div class="card rail-card">
            <div class="rail-title">Family ${ic("users")}</div>
            ${data.parents.length ? data.parents.map((p) => `
              <div class="contact-row">
                ${avatarHTML(p, "sm")}
                <div class="who"><b>${esc(p.full_name)}</b><span>${esc(p.email)}</span></div>
                ${canAward || S.me.role === "admin" ? `<button class="mini-msg" data-action="message-user" data-id="${p.id}" title="Message parent">${ic("message")}</button>` : ""}
              </div>`).join("") : '<p class="muted small">No parent linked yet.</p>'}
          </div>
          ${canAward ? `
            <div class="card rail-card">
              <div class="rail-title">Quick actions ${ic("sparkles")}</div>
              <button class="btn btn-gold btn-sm btn-block" data-action="give-points" data-id="${student.id}" data-name="${esc(student.full_name)}">${ic("star")} Award stars</button>
              <a class="btn btn-soft btn-sm btn-block" style="margin-top:8px" href="#/homework">${ic("clipboard")} Class homework</a>
              <a class="btn btn-ghost btn-sm btn-block" style="margin-top:4px" href="#/students">${ic("users")} Back to roster</a>
            </div>` : ""}
        </aside>
      </div>`,
  };
}

/* ---------------------------------------------------------------- homework */
function hwItem(a, canToggle, showTeacher) {
  const due = dueInfo(a.due_date);
  const done = a.status === "done";
  return `
    <div class="hw-item ${done ? "done" : ""}" data-hw-status="${done ? "done" : "pending"}">
      ${canToggle
        ? `<button class="hw-check" data-action="toggle-hw" data-id="${a.id}" aria-label="${done ? "Mark as not done" : "Mark as done"}">${ic("check")}</button>`
        : `<span class="hw-check" aria-hidden="true">${done ? ic("check") : ""}</span>`}
      <div class="hw-main">
        <b>${esc(a.title)}</b>
        <div class="meta">
          ${a.subject ? `<span>${esc(a.subject)}</span><span class="dot-sep"></span>` : ""}
          ${showTeacher && a.teacher_name ? `<span>${esc(a.teacher_name)}</span><span class="dot-sep"></span>` : ""}
          <span class="hw-due ${due.cls}">${esc(due.label)}</span>
          ${a.class_name ? `<span class="pill" style="padding:1px 7px;font-size:10px">${esc(a.class_name)}</span>` : ""}
        </div>
        ${a.description ? `<p class="tiny muted" style="margin-top:5px">${esc(a.description)}</p>` : ""}
      </div>
      ${done ? '<span class="badge badge-green">Done</span>' : ""}
    </div>`;
}

async function viewHomework() {
  const data = await api("/api/assignments");
  const assignments = data.assignments || [];
  const isStudent = S.me.role === "student";
  const isParent = S.me.role === "parent";
  const isStaff = S.me.role === "teacher" || S.me.role === "admin";
  const pending = assignments.filter((a) => a.status !== "done").length;

  let body = "";
  if (isParent) {
    const groups = new Map();
    assignments.forEach((a) => {
      const key = a.student_name || "Student";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(a);
    });
    body = groups.size
      ? `<div class="grid" style="gap:18px">${[...groups.entries()].map(([name, items]) => `
          <div class="card card-pad">
            <div class="card-head">
              <div class="flex">${avatarHTML({ full_name: name, avatar_color: "#1b4b9b" })}<div><div class="card-title">${esc(name)}</div><div class="card-sub">${items.filter((i) => i.status !== "done").length} tasks remaining</div></div></div>
              <a class="btn btn-soft btn-sm" href="#/children">Overview</a>
            </div>
            <div class="hw-list">${items.map((a) => hwItem(a, false, true)).join("")}</div>
          </div>`).join("")}</div>`
      : `<div class="card empty"><div class="ico">${ic("clipboard")}</div><h3>No homework yet</h3><p>Homework assigned to your children's classes will appear here.</p></div>`;
  } else if (isStaff) {
    body = `<div class="card card-pad">
      <div class="card-head">
        <div><div class="card-title">Assigned homework</div><div class="card-sub">Track completion across your classes</div></div>
        <button class="btn btn-gold btn-sm" data-action="new-assignment">${ic("plus")} New assignment</button>
      </div>
      ${assignments.length ? `<div class="hw-list">
        ${assignments.map((a) => {
          const total = Number(a.total_students || 0);
          const done = Number(a.done_count || 0);
          const pct = total ? Math.round((done / total) * 100) : 0;
          const due = dueInfo(a.due_date);
          return `<div class="hw-item">
            <span class="hw-check" style="background:#fdecef;border-color:#f6d2d8;color:#9e0b24">${ic("clipboard")}</span>
            <div class="hw-main">
              <b>${esc(a.title)}</b>
              <div class="meta">
                ${a.class_name ? `<span>${esc(a.class_name)}</span><span class="dot-sep"></span>` : ""}
                <span>${esc(a.subject)}</span><span class="dot-sep"></span>
                <span class="hw-due ${due.cls}">${esc(due.label)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:10px;margin-top:8px;max-width:300px">
                <div class="progress grow"><span style="width:${pct}%"></span></div>
                <span class="tiny muted nowrap">${done}/${total} done</span>
              </div>
            </div>
          </div>`;
        }).join("")}
      </div>` : '<p class="muted small">You have not assigned homework yet.</p>'}
    </div>`;
  } else {
    const filters = ["all", "pending", "done"];
    body = `
      <div class="filter-bar">
        <div class="flex" style="gap:6px">
          ${filters.map((f, i) => `<button class="btn ${i === 0 ? "btn-primary" : "btn-soft"} btn-sm" data-action="hw-filter" data-status="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join("")}
        </div>
        <span class="pill" style="margin-left:auto">${ic("clipboard")} ${pending} to do</span>
      </div>
      ${assignments.length ? `<div class="hw-list">${assignments.map((a) => hwItem(a, isStudent, true)).join("")}</div>`
        : `<div class="card empty"><div class="ico">${ic("clipboard")}</div><h3>All clear</h3><p>No homework has been assigned to your class yet.</p></div>`}`;
  }

  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">${isStudent ? "Stay ahead" : isParent ? "Family overview" : "Class work"}</span>
          <h1 class="page-title">${isStudent ? "My " : ""}Homework${isStudent ? "" : ""}</h1>
          <p class="page-sub">${isParent ? "Everything your children need to complete, organised per child." : isStudent ? "Tick off tasks as you finish them — your teachers see your progress." : "Assignments, due dates and completion across your classes."}</p>
        </div>
        ${isStaff ? `<div class="page-actions"><button class="btn btn-gold btn-sm" data-action="new-assignment">${ic("plus")} New assignment</button></div>` : ""}
      </div>
      ${body}`,
  };
}

/* ----------------------------------------------------------------- classes */
function classCard(c) {
  return `
    <a class="card class-card" href="#/class/${c.id}">
      <div class="cc-top">
        <div>
          <div class="grade">${esc(c.grade || "")}</div>
          <h3>${esc(c.name)}</h3>
        </div>
        <span class="badge badge-ink">${c.student_count || 0} students</span>
      </div>
      <div class="flex" style="gap:7px;color:#46587a">
        ${avatarHTML({ full_name: c.homeroom_name || "School", avatar_color: c.homeroom_color || "#1b4b9b" }, "xs")}
        <div class="grow"><div class="small strong">${esc(c.homeroom_name || "No homeroom teacher")}</div><div class="tiny muted">Homeroom</div></div>
        ${c.is_homeroom ? '<span class="badge badge-gold">Yours</span>' : ""}
      </div>
      <div class="cc-foot">
        <span class="room-tag">${ic("building")} ${esc(c.room || "Room TBA")}</span>
        <span class="room-tag" style="margin-left:auto">${ic("chevron")}</span>
      </div>
    </a>`;
}

async function viewClasses() {
  const data = await api("/api/classes");
  const classes = data.classes || [];
  const isAdmin = S.me.role === "admin";
  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">School structure</span>
          <h1 class="page-title">${S.me.role === "student" || S.me.role === "parent" ? "My " : "All "}classes</h1>
          <p class="page-sub">${isAdmin ? "Every classroom in the school, with homeroom teachers and enrolment." : "Open a class to see the full roster and classroom details."}</p>
        </div>
        ${isAdmin ? `<div class="page-actions"><button class="btn btn-gold btn-sm" data-action="new-class">${ic("plus")} Create class</button></div>` : ""}
      </div>
      ${classes.length
        ? `<div class="class-grid">${classes.map(classCard).join("")}</div>`
        : `<div class="card empty"><div class="ico">${ic("grid")}</div><h3>No classes yet</h3><p>Classes created by the administration will appear here.</p></div>`}`,
  };
}

async function viewClassDetail(id) {
  const data = await api("/api/classes/" + id);
  const cls = data.class;
  const students = data.students || [];
  const canViewProfiles = S.me.role === "teacher" || S.me.role === "admin";
  return {
    html: `
      <div class="flex" style="margin-bottom:14px;gap:6px">
        <button class="btn btn-ghost btn-sm" data-action="back">${ic("back")} Back</button>
        <span class="tiny muted">/ ${esc(cls.name)}</span>
      </div>
      <div class="card person-hero" style="margin-bottom:18px">
        <span class="avatar xl" style="background:#fdecef;color:#9e0b24;box-shadow:inset 0 0 0 1.5px #f6d2d8">${esc((cls.name || "C").replace("Grade ", ""))}</span>
        <div class="who">
          <span class="eyebrow">${esc(cls.grade || "Class")}</span>
          <h1>${esc(cls.name)}</h1>
          <div class="meta">
            <span class="pill">${ic("users")} ${students.length} students</span>
            <span class="pill">${ic("building")} ${esc(cls.room || "Room TBA")}</span>
            ${cls.homeroom_name ? `<span class="pill">${ic("book")} ${esc(cls.homeroom_name)}</span>` : ""}
          </div>
        </div>
        ${S.me.role === "teacher" || S.me.role === "admin"
          ? `<button class="btn btn-gold btn-sm" data-action="new-assignment" data-class="${cls.id}">${ic("plus")} Assign homework</button>`
          : ""}
      </div>
      <div class="student-grid">
        ${students.map((s) => canViewProfiles
          ? `<article class="card student-card" data-action="open-student" data-id="${s.id}">
               ${avatarHTML(s)}<div class="who"><b>${esc(s.full_name)}</b><span>${esc(s.grade || "")}</span></div>${starsHTML(s.points)}
             </article>`
          : `<article class="card student-card">
               ${avatarHTML(s)}<div class="who"><b>${esc(s.full_name)}</b><span>${esc(s.grade || "")}</span></div>${starsHTML(s.points)}
             </article>`).join("")}
      </div>`,
  };
}

/* ---------------------------------------------------------------- children */
async function viewChildren() {
  const data = await api("/api/children");
  const children = data.children || [];
  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">Family space</span>
          <h1 class="page-title">My <em>children</em></h1>
          <p class="page-sub">Follow progress, homework and teacher conversations for each of your children.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-soft btn-sm" data-action="new-chat">${ic("message")} Message a teacher</button>
        </div>
      </div>
      ${children.length ? `<div class="grid grid-2">
        ${children.map((child) => `
          <div class="card" style="overflow:hidden">
            <div style="padding:20px 20px 16px;background:radial-gradient(300px 150px at 90% -30%, rgba(27,75,155,.10), transparent 70%)">
              <div class="flex" style="align-items:flex-start">
                ${avatarHTML(child, "lg")}
                <div class="grow">
                  <div class="flex" style="gap:6px;flex-wrap:wrap"><b style="font-size:17px">${esc(child.full_name)}</b>${roleBadge("student")}</div>
                  <div class="small muted">${esc(child.class_name || child.grade || "")}</div>
                </div>
                ${starsHTML(child.points)}
              </div>
              <div class="flex flex-wrap" style="gap:7px;margin-top:13px">
                <span class="pill">${ic("clipboard")} ${child.pending_homework} to do</span>
                <span class="pill">${ic("book")} ${child.teachers.length} teachers</span>
              </div>
            </div>
            <div style="padding:0 20px 18px">
              <div class="divider"></div>
              <div class="card-sub" style="margin-bottom:8px">Teachers</div>
              ${child.teachers.map((t) => `
                <div class="contact-row">
                  ${avatarHTML(t, "xs")}
                  <div class="who"><b>${esc(t.full_name)}</b><span>${esc(t.subject)}</span></div>
                  <button class="mini-msg" data-action="message-user" data-id="${t.id}" title="Message teacher">${ic("message")}</button>
                  <a class="mini-msg" href="#/teacher/${t.id}/${child.id}" title="Open workspace">${ic("chevron")}</a>
                </div>`).join("")}
              <div class="flex" style="gap:8px;margin-top:14px">
                <a class="btn btn-primary btn-sm grow" href="#/students/${child.id}">View progress</a>
                <a class="btn btn-soft btn-sm grow" href="#/homework">Homework</a>
              </div>
            </div>
          </div>`).join("")}
      </div>` : `<div class="card empty">
        <div class="ico">${ic("child")}</div>
        <h3>No children linked yet</h3>
        <p>The school administration links your account to your children. Please contact the office if this looks wrong.</p>
      </div>`}`,
  };
}

/* ------------------------------------------------------------------ admin */
const ADMIN_TABS = [
  ["overview", "Overview"],
  ["approvals", "Approvals"],
  ["users", "People"],
  ["classes", "Classes"],
  ["settings", "Settings"],
];

function adminTabsHTML(active) {
  return `<div class="tabs">
    ${ADMIN_TABS.map(([key, label]) => `<a class="tab ${active === key ? "active" : ""}" href="#/admin/${key}">${label}</a>`).join("")}
  </div>`;
}

function adminOverview(d) {
  const counts = d.counts || {};
  const stats = [
    ["Students", counts.student || 0, "users"],
    ["Teachers", counts.teacher || 0, "book"],
    ["Parents", counts.parent || 0, "child"],
    ["Pending approvals", d.pending || 0, "userPlus"],
  ];
  return `
    <div class="stat-grid">
      ${stats.map(([label, value, icon]) => `
        <div class="card stat">
          <div class="label">${label}</div>
          <div class="value">${value}</div>
          <div class="delta">${label === "Pending approvals" ? "awaiting your review" : "active accounts"}</div>
          <span class="s-ico">${ic(icon)}</span>
        </div>`).join("")}
    </div>
    <div class="grid grid-2" style="margin-bottom:18px">
      <div class="card card-pad">
        <div class="card-head">
          <div><div class="card-title">Approval queue</div><div class="card-sub">New registrations waiting for review</div></div>
          <a class="btn btn-soft btn-sm" href="#/admin/approvals">All</a>
        </div>
        ${d.recent_pending.length ? d.recent_pending.map((u) => `
          <div class="approval">
            ${avatarHTML(u, "sm")}
            <div class="who"><b>${esc(u.full_name)}</b><span>${esc(ROLE_LABEL[u.role])} · ${esc(u.email)}</span></div>
            <div class="acts">
              <button class="btn btn-gold btn-xs" data-action="set-status" data-id="${u.id}" data-status="active">Approve</button>
              <button class="btn btn-soft btn-xs" data-action="set-status" data-id="${u.id}" data-status="rejected">Reject</button>
            </div>
          </div>`).join("") : '<p class="muted small">Nothing waiting — the queue is clear.</p>'}
      </div>
      <div class="card card-pad">
        <div class="card-head">
          <div><div class="card-title">Post an announcement</div><div class="card-sub">Visible to every family in the school</div></div>
        </div>
        <form data-form="admin-announcement">
          <textarea class="textarea" name="body" placeholder="Write a school-wide announcement…" maxlength="3000" required></textarea>
          <div class="flex" style="justify-content:flex-end;margin-top:10px">
            <button class="btn btn-gold btn-sm" type="submit">${ic("send")} Publish</button>
          </div>
        </form>
      </div>
    </div>
    <div class="grid grid-2">
      <div class="card card-pad">
        <div class="card-head">
          <div><div class="card-title">Newest members</div><div class="card-sub">Recently activated accounts</div></div>
          <a class="btn btn-soft btn-sm" href="#/admin/users">Manage</a>
        </div>
        ${d.recent_users.map((u) => `
          <div class="contact-row">
            ${avatarHTML(u, "sm")}
            <div class="who"><b>${esc(u.full_name)}</b><span>${esc(ROLE_LABEL[u.role])} · joined ${timeAgo(u.created_at)}</span></div>
            ${roleBadge(u.role)}
          </div>`).join("")}
      </div>
      <div class="card card-pad">
        <div class="card-head">
          <div><div class="card-title">Classes</div><div class="card-sub">${d.totals.classes} classes · ${d.totals.assignments} assignments</div></div>
          <a class="btn btn-soft btn-sm" href="#/admin/classes">Manage</a>
        </div>
        ${d.classes.map((c) => `
          <div class="contact-row">
            <span class="lead-rank">${esc((c.name || "C").replace("Grade ", ""))}</span>
            <div class="who"><b>${esc(c.name)}</b><span>${esc(c.homeroom_name || "No homeroom")} · ${c.student_count} students</span></div>
            <a class="mini-msg" href="#/class/${c.id}" title="Open class">${ic("chevron")}</a>
          </div>`).join("")}
      </div>
    </div>`;
}

function approvalsList(users) {
  if (!users.length) {
    return `<div class="card empty"><div class="ico">${ic("userPlus")}</div><h3>Queue is clear</h3><p>New teacher, student and parent registrations will appear here for approval.</p></div>`;
  }
  return `<div class="card card-pad">
    <div class="card-head"><div><div class="card-title">${users.length} registration${users.length === 1 ? "" : "s"} waiting</div><div class="card-sub">Verify each person's details before activating</div></div></div>
    ${users.map((u) => `
      <div class="approval">
        ${avatarHTML(u)}
        <div class="who">
          <b>${esc(u.full_name)} ${roleBadge(u.role)}</b>
          <span>${esc(u.email)}${u.subject ? " · " + esc(u.subject) : ""}${u.grade ? " · " + esc(u.grade) : ""} · requested ${timeAgo(u.created_at)}</span>
        </div>
        <div class="acts">
          <button class="btn btn-gold btn-sm" data-action="set-status" data-id="${u.id}" data-status="active">${ic("check")} Approve</button>
          <button class="btn btn-soft btn-sm" data-action="set-status" data-id="${u.id}" data-status="rejected">Reject</button>
        </div>
      </div>`).join("")}
  </div>`;
}

function adminPeople(users) {
  return `
    <div class="filter-bar">
      <div class="filter-search">${ic("search")}<input class="input" id="admin-search" type="search" placeholder="Search name or email…"></div>
      <select class="select" id="admin-status">
        <option value="all">All statuses</option>
        <option value="pending">Pending</option>
        <option value="active">Active</option>
        <option value="suspended">Suspended</option>
        <option value="rejected">Rejected</option>
      </select>
      <select class="select" id="admin-role">
        <option value="all">All roles</option>
        <option value="student">Students</option>
        <option value="teacher">Teachers</option>
        <option value="parent">Parents</option>
        <option value="admin">Admins</option>
      </select>
      <button class="btn btn-soft btn-sm" data-action="link-parent" style="margin-left:auto">${ic("userPlus")} Link parent & child</button>
    </div>
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Person</th><th>Role</th><th>Class / family</th><th>Status</th><th>Joined</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>
          ${users.map((u) => `
            <tr data-admin-row data-role="${u.role}" data-status="${u.status}"
                data-text="${esc((u.full_name + " " + u.email + " " + (u.class_name || "") + " " + (u.children || "")).toLowerCase())}">
              <td><div class="person">${avatarHTML(u, "sm")}<div><b>${esc(u.full_name)}</b><span>${esc(u.email)}</span></div></div></td>
              <td>${roleBadge(u.role)}</td>
              <td class="small">${u.role === "student" ? esc(u.class_name || "—") : u.role === "parent" ? esc(u.children || "—") : u.role === "teacher" ? esc(u.subject || "—") : "School office"}</td>
              <td>${statusBadge(u.status)}</td>
              <td class="small muted nowrap">${fmtDate(u.created_at)}</td>
              <td>
                <div class="row-actions" style="justify-content:flex-end">
                  ${u.status === "pending" ? `<button class="btn btn-gold btn-xs" data-action="set-status" data-id="${u.id}" data-status="active">Approve</button>` : ""}
                  ${u.status === "active" && u.id !== S.me.id ? `<button class="btn btn-soft btn-xs" data-action="set-status" data-id="${u.id}" data-status="suspended">Suspend</button>` : ""}
                  ${u.status !== "active" && u.status !== "pending" ? `<button class="btn btn-gold btn-xs" data-action="set-status" data-id="${u.id}" data-status="active">Activate</button>` : ""}
                  <button class="btn btn-icon" style="width:30px;height:30px;border-radius:9px" data-action="edit-user" data-id="${u.id}" title="Edit">${ic("edit")}</button>
                  ${u.id !== S.me.id ? `<button class="btn btn-icon" style="width:30px;height:30px;border-radius:9px;color:#9e0b24" data-action="delete-user" data-id="${u.id}" title="Delete">${ic("trash")}</button>` : ""}
                </div>
              </td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>
    ${users.length ? "" : '<p class="muted small" style="margin-top:12px">No accounts match this filter.</p>'}`;
}

function adminClasses(classes, teachers) {
  return `
    <div class="flex-between" style="margin-bottom:14px">
      <div class="card-sub">${classes.length} classes · homeroom teachers and enrolment</div>
      <button class="btn btn-gold btn-sm" data-action="new-class">${ic("plus")} Create class</button>
    </div>
    ${classes.length ? `<div class="class-grid">${classes.map(classCard).join("")}</div>` : '<div class="card empty"><div class="ico">${ic("grid")}</div><h3>No classes yet</h3><p>Create the first class to get started.</p></div>'}`;
}

function adminSettings(settings) {
  const fields = [
    ["school_name", "School name (English)", "text"],
    ["school_name_ar", "School name (Arabic)", "text"],
    ["tagline", "Tagline", "text"],
    ["academic_year", "Academic year", "text"],
    ["address", "Address", "text"],
    ["phone", "Phone", "text"],
    ["email", "Email", "text"],
  ];
  return `
    <form data-form="save-settings">
      <div class="card card-pad" style="margin-bottom:16px">
        <div class="card-head"><div><div class="card-title">School identity</div><div class="card-sub">The logo and name shown across the platform</div></div></div>
        <div class="settings-logo">
          <div class="plate"><img id="settings-logo-preview" src="${esc(logoUrl())}" alt="Current logo"></div>
          <div class="grow">
            <button type="button" class="btn btn-soft btn-sm" data-action="upload-logo">${ic("upload")} Upload new logo</button>
            <p class="form-note" style="margin-top:7px">PNG, JPG or SVG · up to 1.5 MB. Used on the sign-in screen, sidebar and favicon area.</p>
          </div>
          <input type="hidden" name="logo" id="settings-logo" value="${esc(settings.logo || "")}">
        </div>
      </div>
      <div class="card card-pad" style="margin-bottom:16px">
        <div class="card-head"><div><div class="card-title">School details</div><div class="card-sub">Displayed to families and on the sign-in screen</div></div></div>
        <div class="grid grid-2" style="gap:0 14px">
          ${fields.map(([name, label, type]) => `
            <div class="field"><label for="set-${name}">${esc(label)}</label>
              <input class="input" id="set-${name}" name="${name}" type="${type}" value="${esc(settings[name] || "")}" maxlength="160">
            </div>`).join("")}
        </div>
      </div>
      <div class="flex" style="justify-content:flex-end;gap:8px">
        <button class="btn btn-gold" type="submit">${ic("check")} Save changes</button>
      </div>
    </form>`;
}

async function viewAdmin(tab) {
  tab = tab || "overview";
  let body = "";
  if (tab === "overview") {
    const d = await api("/api/admin/overview");
    body = adminOverview(d);
  } else if (tab === "approvals") {
    const d = await api("/api/admin/users?status=pending");
    body = approvalsList(d.users || []);
  } else if (tab === "users") {
    const d = await api("/api/admin/users");
    S.adminUsers = d.users || [];
    body = adminPeople(S.adminUsers);
  } else if (tab === "classes") {
    const [c, t] = await Promise.all([api("/api/classes"), api("/api/admin/users?role=teacher")]);
    body = adminClasses(c.classes || [], t.users || []);
  } else {
    body = adminSettings(S.settings);
  }
  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">School operations</span>
          <h1 class="page-title">Admin <em>console</em></h1>
          <p class="page-sub">Approve accounts, manage people, classrooms and the school's identity — all from one place.</p>
        </div>
        <div class="page-actions">
          ${S.pending ? `<span class="pill">${ic("userPlus")} ${S.pending} awaiting approval</span>` : ""}
          <a class="btn btn-soft btn-sm" href="#/feed">${ic("home")} Campus feed</a>
        </div>
      </div>
      ${adminTabsHTML(tab)}
      ${body}`,
  };
}

/* ---------------------------------------------------------------- profile */
const AVATAR_COLORS = ["#1b4b9b", "#c8102e", "#123a7b", "#9e0b24", "#0e2450", "#e85468", "#46587a", "#0a1c3d"];

async function viewProfile() {
  const me = S.me;
  return {
    html: `
      <div class="page-head">
        <div>
          <span class="eyebrow">Your account</span>
          <h1 class="page-title">Profile & settings</h1>
          <p class="page-sub">Update your details and keep your account secure.</p>
        </div>
      </div>
      <div class="profile-grid">
        <div class="card profile-card">
          ${avatarHTML(me, "xl")}
          <h2>${esc(me.full_name)}</h2>
          <div class="email">${esc(me.email)}</div>
          <div style="margin-top:10px">${roleBadge(me.role)}</div>
          <div class="meta">
            ${me.phone ? `<div class="meta-row">${ic("phone")} ${esc(me.phone)}</div>` : ""}
            <div class="meta-row">${ic("mail")} ${esc(me.email)}</div>
            ${me.role === "student" && me.grade ? `<div class="meta-row">${ic("graduation")} ${esc(me.grade)}</div>` : ""}
            ${me.role === "teacher" && me.subject ? `<div class="meta-row">${ic("book")} ${esc(me.subject)}</div>` : ""}
            <div class="meta-row">${ic("calendar")} Joined ${fmtDate(me.created_at)}</div>
          </div>
          <div class="divider"></div>
          <p class="small muted" style="text-align:left;line-height:1.6">${esc(me.bio || "No bio added yet.")}</p>
          <button class="btn btn-soft btn-sm btn-block" style="margin-top:16px" data-action="logout">${ic("logout")} Sign out</button>
        </div>
        <div class="feed-main">
          <div class="card card-pad">
            <div class="card-head"><div><div class="card-title">Personal details</div><div class="card-sub">Visible to people you message</div></div></div>
            <form data-form="save-profile">
              <div class="field-row">
                <div class="field"><label for="p-name">Full name</label><input class="input" id="p-name" name="full_name" value="${esc(me.full_name)}" maxlength="120" required></div>
                <div class="field"><label for="p-phone">Phone</label><input class="input" id="p-phone" name="phone" value="${esc(me.phone || "")}" maxlength="40" placeholder="+20 …"></div>
              </div>
              <div class="field">
                <label for="p-bio">About me</label>
                <textarea class="textarea" id="p-bio" name="bio" maxlength="400" placeholder="A short introduction…">${esc(me.bio || "")}</textarea>
              </div>
              <div class="field">
                <label>Avatar colour</label>
                <input type="hidden" name="avatar_color" id="avatar-color" value="${esc(me.avatar_color)}">
                <div class="color-row">
                  ${AVATAR_COLORS.map((c) => `<button type="button" class="color-swatch ${c.toLowerCase() === String(me.avatar_color).toLowerCase() ? "selected" : ""}" style="background:${c}" data-action="select-color" data-color="${c}" aria-label="Colour ${c}"></button>`).join("")}
                </div>
              </div>
              <div class="flex" style="justify-content:flex-end"><button class="btn btn-gold btn-sm" type="submit">${ic("check")} Save profile</button></div>
            </form>
          </div>
          <div class="card card-pad">
            <div class="card-head"><div><div class="card-title">Change password</div><div class="card-sub">Choose something only you know</div></div></div>
            <form data-form="change-password">
              <div class="field"><label for="cp-current">Current password</label><input class="input" id="cp-current" name="current_password" type="password" required></div>
              <div class="field-row">
                <div class="field"><label for="cp-new">New password</label><input class="input" id="cp-new" name="new_password" type="password" minlength="6" required></div>
                <div class="field"><label for="cp-confirm">Confirm new password</label><input class="input" id="cp-confirm" name="confirm_password" type="password" minlength="6" required></div>
              </div>
              <div class="flex" style="justify-content:flex-end"><button class="btn btn-primary btn-sm" type="submit">${ic("lock")} Update password</button></div>
            </form>
          </div>
        </div>
      </div>`,
  };
}

/* ------------------------------------------------------------------ modals */
async function openContactsModal() {
  let contacts = [];
  try {
    const data = await api("/api/contacts");
    contacts = data.contacts || [];
  } catch (err) {
    toast(err.message, true);
    return;
  }
  openModal(`
    ${modalHead("New message", "Choose a teacher, student or parent")}
    <div class="modal-body">
      <div class="field">
        <div class="input-icon">${ic("search")}
          <input class="input" id="contact-search" type="search" placeholder="Search by name or role…" data-filter-cards=".contact-pick">
        </div>
      </div>
      <div style="max-height:52vh;overflow:auto;margin:0 -6px">
        ${contacts.length ? contacts.map((c) => `
          <button class="contact-pick" data-action="message-user" data-id="${c.id}">
            ${avatarHTML(c, "sm")}
            <span class="who"><b>${esc(c.full_name)}</b><span>${esc(c.subtitle || ROLE_LABEL[c.role])}</span></span>
            ${roleBadge(c.role)}
          </button>`).join("") : '<p class="muted small" style="padding:14px">No contacts available yet.</p>'}
      </div>
    </div>`);
}

async function startChat(userId) {
  try {
    const data = await api("/api/conversations", { method: "POST", body: { user_id: Number(userId) } });
    closeModal();
    location.hash = "#/messages/" + data.conversation_id;
  } catch (err) {
    toast(err.message, true);
  }
}

function openPointsModal(id, name) {
  openModal(`
    ${modalHead("Award stars", `Recognition for ${name}`)}
    <form data-form="give-points" data-id="${id}">
      <div class="modal-body">
        <input type="hidden" name="amount" value="1">
        <div class="flex flex-wrap" style="gap:8px;margin-bottom:16px">
          ${[1, 2, 3, 4, 5, -1].map((v) => `<button type="button" class="btn ${v === 1 ? "btn-gold" : "btn-soft"} btn-sm" data-action="pick-point" data-value="${v}">${v > 0 ? "+" : ""}${v} star${Math.abs(v) > 1 ? "s" : ""}</button>`).join("")}
        </div>
        <div class="field"><label for="pt-reason">Reason</label><input class="input" id="pt-reason" name="reason" maxlength="160" placeholder="e.g. Outstanding participation"></div>
        <p class="form-note">Stars are visible to the student and their parents, and count towards the class leaderboard.</p>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-soft" data-action="close-modal">Cancel</button>
        <button class="btn btn-gold" type="submit">${ic("star")} Award stars</button>
      </div>
    </form>`);
}

async function openAssignmentModal(defaultClassId) {
  const data = await api("/api/classes");
  const classes = data.classes || [];
  if (!classes.length) {
    toast("Create a class before assigning homework.", true);
    return;
  }
  const selected = defaultClassId || classes[0].id;
  openModal(`
    ${modalHead("New assignment", "Set homework for one of your classes")}
    <form data-form="create-assignment">
      <div class="modal-body">
        <div class="field"><label for="as-title">Title</label><input class="input" id="as-title" name="title" maxlength="160" placeholder="e.g. Algebra revision sheet" required></div>
        <div class="field-row">
          <div class="field"><label for="as-class">Class</label>
            <select class="select" id="as-class" name="class_id" required>
              ${classes.map((c) => `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label for="as-subject">Subject</label><input class="input" id="as-subject" name="subject" maxlength="80" value="${esc(S.me.subject || "")}" placeholder="e.g. Mathematics"></div>
        </div>
        <div class="field"><label for="as-due">Due date</label><input class="input" id="as-due" name="due_date" type="datetime-local" required></div>
        <div class="field"><label for="as-desc">Instructions</label><textarea class="textarea" id="as-desc" name="description" maxlength="2000" placeholder="What should students do?"></textarea></div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-soft" data-action="close-modal">Cancel</button>
        <button class="btn btn-gold" type="submit">${ic("clipboard")} Assign homework</button>
      </div>
    </form>`);
}

async function openClassModal() {
  let teachers = [];
  try {
    const data = await api("/api/admin/users?role=teacher");
    teachers = data.users || [];
  } catch (err) { /* optional */ }
  openModal(`
    ${modalHead("Create a class", "Add a new homeroom to the school")}
    <form data-form="create-class">
      <div class="modal-body">
        <div class="field"><label for="cl-name">Class name</label><input class="input" id="cl-name" name="name" maxlength="80" placeholder="e.g. Grade 9A" required></div>
        <div class="field-row">
          <div class="field"><label for="cl-grade">Grade</label><input class="input" id="cl-grade" name="grade" maxlength="40" placeholder="e.g. Grade 9" required></div>
          <div class="field"><label for="cl-room">Room</label><input class="input" id="cl-room" name="room" maxlength="40" placeholder="e.g. Room 305"></div>
        </div>
        <div class="field"><label for="cl-teacher">Homeroom teacher</label>
          <select class="select" id="cl-teacher" name="homeroom_teacher_id">
            <option value="">Unassigned</option>
            ${teachers.map((t) => `<option value="${t.id}">${esc(t.full_name)} — ${esc(t.subject || "Teacher")}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-soft" data-action="close-modal">Cancel</button>
        <button class="btn btn-gold" type="submit">${ic("grid")} Create class</button>
      </div>
    </form>`);
}

function openUserEditModal(id) {
  const u = S.adminUsers.find((x) => x.id === Number(id));
  if (!u) { toast("User not found. Refresh the page.", true); return; }
  openModal(`
    ${modalHead("Edit account", u.email)}
    <form data-form="save-user" data-id="${u.id}">
      <div class="modal-body">
        <div class="field"><label for="eu-name">Full name</label><input class="input" id="eu-name" name="full_name" value="${esc(u.full_name)}" maxlength="120" required></div>
        <div class="field"><label for="eu-email">Email</label><input class="input" id="eu-email" name="email" type="email" value="${esc(u.email)}" required></div>
        <div class="field-row">
          <div class="field"><label for="eu-role">Role</label>
            <select class="select" id="eu-role" name="role">
              ${["student", "teacher", "parent", "admin"].map((r) => `<option value="${r}" ${u.role === r ? "selected" : ""}>${ROLE_LABEL[r]}</option>`).join("")}
            </select>
          </div>
          <div class="field"><label for="eu-grade">Grade (students)</label><input class="input" id="eu-grade" name="grade" value="${esc(u.grade || "")}" maxlength="40"></div>
        </div>
        <div class="field"><label for="eu-subject">Subject (teachers)</label><input class="input" id="eu-subject" name="subject" value="${esc(u.subject || "")}" maxlength="80"></div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-soft" data-action="close-modal">Cancel</button>
        <button class="btn btn-gold" type="submit">${ic("check")} Save changes</button>
      </div>
    </form>`);
}

async function openLinkParentModal() {
  const [parentsData, studentsData] = await Promise.all([
    api("/api/admin/parents"),
    api("/api/admin/users?role=student"),
  ]);
  openModal(`
    ${modalHead("Link parent & child", "Connect a parent account to a student")}
    <form data-form="link-parent">
      <div class="modal-body">
        <div class="field"><label for="lp-parent">Parent</label>
          <select class="select" id="lp-parent" name="parent_id" required>
            ${(parentsData.parents || []).map((p) => `<option value="${p.id}">${esc(p.full_name)} — ${esc(p.email)}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label for="lp-student">Student email</label>
          <input class="input" id="lp-student" name="student_email" type="email" list="student-emails" placeholder="student@egs.edu.eg" required>
          <datalist id="student-emails">
            ${(studentsData.users || []).map((s) => `<option value="${esc(s.email)}">${esc(s.full_name)}</option>`).join("")}
          </datalist>
        </div>
        <p class="form-note">Parents only see the children linked to their account.</p>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-soft" data-action="close-modal">Cancel</button>
        <button class="btn btn-gold" type="submit">${ic("userPlus")} Link accounts</button>
      </div>
    </form>`);
}

/* --------------------------------------------------------------- handlers */
const actions = {
  "auth-mode": (el) => {
    authMode = el.dataset.mode || "signin";
    renderAuth();
  },
  "role-pick": (el) => {
    authRole = el.dataset.role;
    renderAuth();
  },
  "demo-login": (el) => loginAs(el.dataset.email, el.dataset.password),
  logout: async () => {
    try { await api("/api/auth/logout", { method: "POST" }); } catch (err) { /* ignore */ }
    S.me = null;
    closeModal();
    history.replaceState(null, "", "#");
    renderAuth();
    toast("You have signed out.");
  },
  "toggle-sidebar": () => {
    const side = document.getElementById("sidebar");
    const scrim = document.querySelector(".scrim");
    if (side) side.classList.toggle("open");
    if (scrim) scrim.classList.toggle("show");
  },
  "close-sidebar": () => {
    const side = document.getElementById("sidebar");
    const scrim = document.querySelector(".scrim");
    if (side) side.classList.remove("open");
    if (scrim) scrim.classList.remove("show");
  },
  "close-modal": () => closeModal(),
  "backdrop-close": (el, e) => {
    if (e.target === el) closeModal();
  },
  "confirm-yes": async () => {
    const fn = confirmHandler;
    confirmHandler = null;
    closeModal();
    if (fn) {
      try { await fn(); } catch (err) { toast(err.message, true); }
    }
  },
  "reload-page": () => router(),
  back: () => history.back(),
  "go-messages": () => navigate("messages"),
  "go-profile": () => navigate("profile"),
  quickfind: () => openContactsModal(),
  "new-chat": () => openContactsModal(),
  "message-user": (el) => startChat(el.dataset.id),
  "open-conv": (el) => { location.hash = "#/messages/" + el.dataset.cid; },
  "open-teacher": (el) => { location.hash = "#/teacher/" + el.dataset.id; },
  "open-student": (el) => { location.hash = "#/students/" + el.dataset.id; },
  "like-post": async (el) => {
    try {
      const data = await api(`/api/posts/${el.dataset.id}/like`, { method: "POST" });
      el.classList.toggle("liked", data.liked);
      const count = el.querySelector("[data-like-count]");
      if (count) count.textContent = data.likes;
    } catch (err) { toast(err.message, true); }
  },
  "toggle-comments": async (el) => {
    const id = el.dataset.id;
    const box = document.querySelector(`[data-comments="${id}"]`);
    if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false;
    if (box.dataset.loaded === "1") return;
    box.innerHTML = '<div class="skeleton sk-line" style="width:60%"></div><div class="skeleton sk-line" style="width:80%"></div>';
    try {
      const data = await api(`/api/posts/${id}/comments`);
      box.innerHTML = `
        ${(data.comments || []).map(commentHTML).join("") || '<p class="muted tiny">No comments yet — be the first.</p>'}
        <form class="comment-form" data-form="add-comment" data-post="${id}">
          <input name="body" maxlength="1000" placeholder="Write a comment…" required>
          <button type="submit" aria-label="Send">${ic("send")}</button>
        </form>`;
      box.dataset.loaded = "1";
    } catch (err) {
      box.innerHTML = `<p class="muted tiny">${esc(err.message)}</p>`;
    }
  },
  "delete-post": (el) => {
    const id = el.dataset.id;
    confirmDialog("Delete this post?", "This will remove the post and its comments for everyone. This cannot be undone.", "Delete post", async () => {
      await api(`/api/posts/${id}`, { method: "DELETE" });
      const card = document.querySelector(`[data-post="${id}"]`);
      if (card) card.remove();
      toast("Post deleted.");
    });
  },
  "give-points": (el) => openPointsModal(el.dataset.id, el.dataset.name),
  "pick-point": (el) => {
    const form = el.closest("form");
    const hidden = form.querySelector('input[name="amount"]');
    if (hidden) hidden.value = el.dataset.value;
    el.parentElement.querySelectorAll("[data-action='pick-point']").forEach((b) => {
      b.classList.toggle("btn-gold", b === el);
      b.classList.toggle("btn-soft", b !== el);
    });
  },
  "toggle-hw": async (el) => {
    try {
      await api(`/api/assignments/${el.dataset.id}/toggle`, { method: "POST" });
      const y = window.scrollY;
      await router();
      window.scrollTo(0, y);
      toast("Homework updated.");
    } catch (err) { toast(err.message, true); }
  },
  "hw-filter": (el) => {
    const status = el.dataset.status;
    el.parentElement.querySelectorAll("[data-action='hw-filter']").forEach((b) => {
      const active = b === el;
      b.classList.toggle("btn-primary", active);
      b.classList.toggle("btn-soft", !active);
    });
    document.querySelectorAll("[data-hw-status]").forEach((item) => {
      item.style.display = status === "all" || item.dataset.hwStatus === status ? "" : "none";
    });
  },
  "new-assignment": (el) => openAssignmentModal(el.dataset.class ? Number(el.dataset.class) : null),
  "new-class": () => openClassModal(),
  "set-status": async (el) => {
    try {
      await api(`/api/admin/users/${el.dataset.id}/status`, { method: "POST", body: { status: el.dataset.status } });
      toast("Account updated.");
      await refreshBadges();
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "delete-user": (el) => {
    const id = el.dataset.id;
    confirmDialog("Delete this account?", "All of this person's messages, posts and records will be permanently removed.", "Delete account", async () => {
      await api(`/api/admin/users/${id}`, { method: "DELETE" });
      toast("Account deleted.");
      await router();
    });
  },
  "edit-user": (el) => openUserEditModal(el.dataset.id),
  "link-parent": () => openLinkParentModal(),
  "upload-logo": () => {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/png,image/jpeg,image/svg+xml,image/webp";
    picker.onchange = () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      if (file.size > 1.5 * 1024 * 1024) { toast("Logo must be smaller than 1.5 MB.", true); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const hidden = document.getElementById("settings-logo");
        const preview = document.getElementById("settings-logo-preview");
        if (hidden) hidden.value = reader.result;
        if (preview) preview.src = reader.result;
        toast("Logo ready — save changes to apply it.");
      };
      reader.readAsDataURL(file);
    };
    picker.click();
  },
  "select-color": (el) => {
    const hidden = document.getElementById("avatar-color");
    if (hidden) hidden.value = el.dataset.color;
    el.parentElement.querySelectorAll(".color-swatch").forEach((sw) => sw.classList.toggle("selected", sw === el));
  },
  "admin-tab": (el) => { location.hash = "#/admin/" + el.dataset.tab; },
};

const forms = {
  login: async (form) => {
    const email = form.email.value.trim();
    const password = form.password.value;
    if (!email || !password) { showAuthError("Please enter your email and password."); return; }
    authBusy(form, true, "Signing in…");
    try {
      await api("/api/auth/login", { method: "POST", body: { email, password } });
      await startApp();
    } catch (err) {
      showAuthError(err.message);
      authBusy(form, false);
    }
  },
  register: async (form) => {
    const body = {
      role: form.role.value,
      full_name: form.full_name.value.trim(),
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      password: form.password.value,
      grade: form.grade ? form.grade.value : "",
      subject: form.subject ? form.subject.value.trim() : "",
    };
    if (body.password !== form.confirm.value) {
      showAuthError("Passwords do not match.");
      return;
    }
    try {
      const data = await api("/api/auth/register", { method: "POST", body });
      const card = document.getElementById("auth-card");
      if (card) {
        card.innerHTML = `<div class="card-pad" style="text-align:center;padding:34px 24px">
          <div style="width:62px;height:62px;border-radius:18px;background:#ecf1fa;border:1px solid #d5e0f2;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;color:#1b4b9b">${ic("shield")}</div>
          <h3 style="font-family:var(--serif);font-size:24px;font-weight:600">Registration received</h3>
          <p class="small muted" style="margin-top:8px;line-height:1.65">${esc(data.message)}</p>
          <button class="btn btn-primary btn-sm" style="margin-top:18px" data-action="auth-mode" data-mode="signin">Back to sign in</button>
        </div>`;
      }
      toast("Registration submitted for approval.");
    } catch (err) {
      showAuthError(err.message);
    }
  },
  "create-post": async (form) => {
    const body = form.body.value.trim();
    const audience = form.audience.value;
    if (!body) return;
    try {
      await api("/api/posts", {
        method: "POST",
        body: {
          body,
          audience,
          class_id: audience === "class" ? form.class_id.value : null,
        },
      });
      toast("Posted to the school community.");
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "add-comment": async (form) => {
    const postId = form.dataset.post;
    const text = form.body.value.trim();
    if (!text) return;
    try {
      const data = await api(`/api/posts/${postId}/comments`, { method: "POST", body: { body: text } });
      const box = document.querySelector(`[data-comments="${postId}"]`);
      if (box) {
        const emptyMsg = box.querySelector("p.muted.tiny");
        if (emptyMsg) emptyMsg.remove();
        box.querySelector(".comment-form").insertAdjacentHTML("beforebegin", commentHTML(data.comment));
      }
      const counter = document.querySelector(`[data-post="${postId}"] [data-comment-count]`);
      if (counter) counter.textContent = Number(counter.textContent || 0) + 1;
      form.reset();
    } catch (err) { toast(err.message, true); }
  },
  "send-message": async (form) => {
    const cid = form.dataset.cid;
    const text = form.body.value.trim();
    if (!text) return;
    const button = form.querySelector(".send");
    if (button) button.disabled = true;
    try {
      const data = await api(`/api/conversations/${cid}/messages`, { method: "POST", body: { body: text } });
      const bodyEl = document.querySelector(".chat-body");
      if (bodyEl) {
        bodyEl.insertAdjacentHTML("beforeend", `
          <div class="bubble-row mine">
            <div><div class="bubble-msg">${esc(data.message.body)}</div><div class="bubble-meta">${fmtTime(data.message.created_at)}</div></div>
          </div>`);
        bodyEl.scrollTop = bodyEl.scrollHeight;
      }
      form.reset();
      refreshBadges();
    } catch (err) {
      toast(err.message, true);
    } finally {
      if (button) button.disabled = false;
    }
  },
  "give-points": async (form) => {
    const id = form.dataset.id;
    const body = {
      student_id: Number(id),
      amount: Number(form.amount.value),
      reason: form.reason.value.trim(),
    };
    if (!body.amount) { toast("Choose a star value.", true); return; }
    try {
      await api("/api/points", { method: "POST", body });
      closeModal();
      toast(`${body.amount > 0 ? "+" : ""}${body.amount} star${Math.abs(body.amount) > 1 ? "s" : ""} awarded.`);
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "create-assignment": async (form) => {
    try {
      await api("/api/assignments", {
        method: "POST",
        body: {
          title: form.title.value.trim(),
          class_id: Number(form.class_id.value),
          subject: form.subject.value.trim(),
          due_date: form.due_date.value,
          description: form.description.value.trim(),
        },
      });
      closeModal();
      toast("Homework assigned.");
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "create-class": async (form) => {
    try {
      await api("/api/classes", {
        method: "POST",
        body: {
          name: form.name.value.trim(),
          grade: form.grade.value.trim(),
          room: form.room.value.trim(),
          homeroom_teacher_id: form.homeroom_teacher_id.value || null,
        },
      });
      closeModal();
      toast("Class created.");
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "save-user": async (form) => {
    try {
      await api(`/api/admin/users/${form.dataset.id}`, {
        method: "PATCH",
        body: {
          full_name: form.full_name.value.trim(),
          email: form.email.value.trim(),
          role: form.role.value,
          grade: form.grade.value.trim(),
          subject: form.subject.value.trim(),
        },
      });
      closeModal();
      toast("Account updated.");
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "save-profile": async (form) => {
    try {
      const data = await api("/api/me", {
        method: "PATCH",
        body: {
          full_name: form.full_name.value.trim(),
          phone: form.phone.value.trim(),
          bio: form.bio.value.trim(),
          avatar_color: form.avatar_color.value,
        },
      });
      S.me = data.user;
      renderShell();
      await router();
      toast("Profile saved.");
    } catch (err) { toast(err.message, true); }
  },
  "change-password": async (form) => {
    if (form.new_password.value !== form.confirm_password.value) {
      toast("New passwords do not match.", true);
      return;
    }
    try {
      await api("/api/me/password", {
        method: "POST",
        body: {
          current_password: form.current_password.value,
          new_password: form.new_password.value,
        },
      });
      form.reset();
      toast("Password updated.");
    } catch (err) { toast(err.message, true); }
  },
  "save-settings": async (form) => {
    const body = {
      logo: form.logo.value,
      school_name: form.school_name.value.trim(),
      school_name_ar: form.school_name_ar.value.trim(),
      tagline: form.tagline.value.trim(),
      academic_year: form.academic_year.value.trim(),
      address: form.address.value.trim(),
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
    };
    try {
      const data = await api("/api/admin/settings", { method: "POST", body });
      S.settings = data.settings;
      toast("School settings saved. Refreshing…");
      setTimeout(() => window.location.reload(), 700);
    } catch (err) { toast(err.message, true); }
  },
  "admin-announcement": async (form) => {
    const body = form.body.value.trim();
    if (!body) return;
    try {
      await api("/api/posts", { method: "POST", body: { body, audience: "school" } });
      form.reset();
      toast("Announcement published to the whole school.");
      await router();
    } catch (err) { toast(err.message, true); }
  },
  "link-parent": async (form) => {
    try {
      await api("/api/admin/parent-links", {
        method: "POST",
        body: {
          parent_id: Number(form.parent_id.value),
          student_email: form.student_email.value.trim(),
        },
      });
      closeModal();
      toast("Parent and student linked.");
      await router();
    } catch (err) { toast(err.message, true); }
  },
};

/* ------------------------------------------------------------------- init */
function filterAdminTable() {
  const q = (document.getElementById("admin-search")?.value || "").trim().toLowerCase();
  const status = document.getElementById("admin-status")?.value || "all";
  const role = document.getElementById("admin-role")?.value || "all";
  document.querySelectorAll("[data-admin-row]").forEach((row) => {
    const matches = (!q || (row.dataset.text || "").includes(q))
      && (status === "all" || row.dataset.status === status)
      && (role === "all" || row.dataset.role === role);
    row.style.display = matches ? "" : "none";
  });
}

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) return;
  const fn = actions[trigger.dataset.action];
  if (!fn) return;
  if (trigger.dataset.action === "backdrop-close" && event.target !== trigger) return;
  event.preventDefault();
  try {
    const result = fn(trigger, event);
    if (result && typeof result.catch === "function") {
      result.catch((err) => toast(err.message, true));
    }
  } catch (err) {
    toast(err.message, true);
  }
});

document.addEventListener("submit", async (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const handler = forms[form.dataset.form];
  if (!handler) return;
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    await handler(form);
  } catch (err) {
    toast(err.message, true);
  } finally {
    if (document.body.contains(form) && submit) submit.disabled = false;
  }
});

document.addEventListener("input", (event) => {
  const target = event.target;
  if (target.dataset.filterCards) {
    const selector = target.dataset.filterCards;
    const query = target.value.trim().toLowerCase();
    const inModal = target.closest(".modal");
    document.querySelectorAll(selector).forEach((el) => {
      if (inModal && !inModal.contains(el)) return;
      el.style.display = el.textContent.toLowerCase().includes(query) ? "" : "none";
    });
  }
  if (["admin-search", "admin-status", "admin-role"].includes(target.id)) {
    filterAdminTable();
  }
});

document.addEventListener("change", (event) => {
  const target = event.target;
  if (target.matches("[data-audience]")) {
    const form = target.closest("form");
    const classSelect = form.querySelector("[data-class-select]");
    if (classSelect) {
      const show = target.value === "class";
      classSelect.hidden = !show;
      classSelect.required = show;
    }
  }
  if (["admin-status", "admin-role"].includes(target.id)) filterAdminTable();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (modalRoot.innerHTML) closeModal();
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (S.me) openContactsModal();
  }
});

boot();


