"use strict";

/* महिला स्वावलंबन योजना — उत्तर प्रदेश शासन 
   ऑनलाइन आवेदन पोर्टल */

const DRAFT_KEY = "swavalamban-up-draft";
const APPS_KEY = "swavalamban-up-applications";
const SESSION_KEY = "swavalamban-up-session";

const form = document.getElementById("applyForm");
const notice = document.getElementById("notice");

function showNotice(msg) {
  notice.textContent = msg;
  notice.hidden = false;
  notice.scrollIntoView({ behavior: "smooth", block: "center" });
}
function hideNotice() { notice.hidden = true; }

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Font size ---------- */
let fs = 16;
function applyFs() { document.documentElement.style.setProperty("--fs", fs + "px"); }
document.getElementById("fontPlus").addEventListener("click", () => { fs = Math.min(20, fs + 1); applyFs(); });
document.getElementById("fontMinus").addEventListener("click", () => { fs = Math.max(13, fs - 1); applyFs(); });
document.getElementById("fontReset").addEventListener("click", () => { fs = 16; applyFs(); });

/* ---------- Page switching ---------- */
const PAGES = ["home", "apply", "status", "admin", "login"];
const ADMIN_HASH = "up-admin"; // secret link only
let currentPage = "home";

function hashForPage(page) {
  return "#" + (page === "admin" ? ADMIN_HASH : page);
}
function pageForHash(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (h === ADMIN_HASH) return "admin";
  return PAGES.includes(h) && h !== "admin" ? h : "home";
}

function gotoPage(page) {
  if (!PAGES.includes(page)) page = "home";
  currentPage = page;
  PAGES.forEach((p) => {
    document.getElementById("page-" + p).hidden = p !== page;
  });
  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === page);
  });
  hideNotice();
  if (page === "admin") renderAdmin();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (location.hash !== hashForPage(page)) {
    history.replaceState(null, "", hashForPage(page));
  }
}

document.querySelectorAll("[data-nav]").forEach((a) => {
  a.addEventListener("click", (e) => { e.preventDefault(); gotoPage(a.dataset.nav); });
});
document.querySelectorAll("[data-goto]").forEach((b) => {
  b.addEventListener("click", () => gotoPage(b.dataset.goto));
});

/* Secret admin entry: #up-admin link, or tap footer note 3 times quickly */
window.addEventListener("hashchange", () => {
  const page = pageForHash(location.hash);
  if (page !== currentPage) gotoPage(page);
});
(function footerAdminTap() {
  const note = document.getElementById("demoNote");
  if (!note) return;
  let taps = 0;
  let lastTap = 0;
  note.addEventListener("click", () => {
    const now = Date.now();
    taps = now - lastTap < 600 ? taps + 1 : 1;
    lastTap = now;
    if (taps >= 3) {
      taps = 0;
      gotoPage("admin");
    }
  });
})();

/* ---------- Helpers ---------- */
function val(name) {
  const f = form.elements[name];
  return f ? String(f.value || "").trim() : "";
}
function setErr(name, msg) {
  const el = document.querySelector('[data-err="' + name + '"]');
  if (el) el.textContent = msg || "";
  const field = form.elements[name] || document.querySelector('[name="' + name + '"]');
  if (field && field.classList) field.classList.toggle("invalid", !!msg);
  return !msg;
}
function setErrIn(scope, name, msg) {
  const el = scope.querySelector('[data-err="' + name + '"]');
  if (el) el.textContent = msg || "";
  const field = scope.elements ? scope.elements[name] : null;
  if (field && field.classList) field.classList.toggle("invalid", !!msg);
  return !msg;
}

/* ---------- EPIC choice ---------- */
const epicFields = document.getElementById("epicFields");
function epicChoice() {
  const c = form.querySelector('input[name="epicChoice"]:checked');
  return c ? c.value : "";
}
function syncEpic() {
  const choice = epicChoice();
  epicFields.style.display = choice && choice !== "none" ? "" : "none";
  const label = document.getElementById("epicLabel");
  if (label && label.firstChild) {
    label.firstChild.textContent =
      choice === "form6" ? "फॉर्म-6 पंजीकरण संख्या * " : "EPIC नंबर * ";
  }
}
form.querySelectorAll('input[name="epicChoice"]').forEach((r) =>
  r.addEventListener("change", syncEpic));

/* ---------- Validation (per step) ---------- */
function ageFromDob(dob) {
  const d = new Date(dob);
  if (isNaN(d)) return -1;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

function validateStep(step) {
  let ok = true;
  const check = (name, valid, msg) => { if (!setErr(name, valid ? "" : msg)) ok = false; };

  if (step === 1) {
    check("fullName", val("fullName").length >= 3, "कृपया पूरा नाम दर्ज करें।");
    check("mobile", /^[6-9]\d{9}$/.test(val("mobile")), "10 अंकों का सही मोबाइल नंबर दर्ज करें।");
    check("email", !val("email") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email")), "सही ईमेल दर्ज करें।");
    const age = ageFromDob(val("dob"));
    check("dob", !!val("dob") && age >= 18 && age <= 100,
      !val("dob") ? "जन्म तिथि चुनें।" : "आवेदक की आयु 18 वर्ष या अधिक होनी चाहिए।");
  }
  if (step === 2) {
    const choice = epicChoice();
    check("epicChoice", !!choice, "कृपया एक विकल्प चुनें।");
    if (choice && choice !== "none") {
      check("epicNumber", val("epicNumber").length >= 5, "EPIC / पंजीकरण संख्या दर्ज करें।");
    } else setErr("epicNumber", "");
  }
  if (step === 3) {
    check("area", !!val("area"), "क्षेत्र चुनें।");
    check("district", val("district").length >= 2, "जनपद दर्ज करें।");
    check("tehsil", val("tehsil").length >= 2, "तहसील दर्ज करें।");
    check("village", val("village").length >= 2, "ग्राम / मोहल्ला दर्ज करें।");
    check("pincode", !val("pincode") || /^\d{6}$/.test(val("pincode")), "6 अंकों का पिन कोड दर्ज करें।");
    check("marital", !!val("marital"), "वैवाहिक स्थिति चुनें।");
    check("category", !!val("category"), "वर्ग चुनें।");
    check("business", !!val("business"), "व्यवसाय चुनें।");
  }
  if (step === 4) {
    const decls = form.querySelectorAll('input[name="decl"]');
    check("decl", Array.from(decls).every((c) => c.checked),
      "सभी स्व-घोषणाओं पर टिक करना आवश्यक है।");
  }
  return ok;
}
function validateAll() {
  let ok = true;
  let firstBad = 0;
  for (let s = 1; s <= 4; s++) {
    if (!validateStep(s)) { ok = false; if (!firstBad) firstBad = s; }
  }
  return { ok, firstBad };
}

/* ---------- Wizard ---------- */
const TOTAL_STEPS = 5;
let currentStep = 1;

function showStep(step) {
  currentStep = Math.min(TOTAL_STEPS, Math.max(1, step));
  document.querySelectorAll(".step").forEach((sec) => {
    sec.hidden = Number(sec.dataset.step) !== currentStep;
  });
  document.querySelectorAll("[data-step-label]").forEach((el) => {
    const n = Number(el.dataset.stepLabel);
    el.classList.toggle("current", n === currentStep);
    el.classList.toggle("done", n < currentStep);
  });
  document.getElementById("progressFill").style.width =
    (currentStep / TOTAL_STEPS) * 100 + "%";
  document.getElementById("prevBtn").hidden = currentStep === 1;
  document.getElementById("nextBtn").hidden = currentStep === TOTAL_STEPS;
  document.getElementById("submitBtn").hidden = currentStep !== TOTAL_STEPS;
  if (currentStep === TOTAL_STEPS) renderReview();
  hideNotice();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("nextBtn").addEventListener("click", () => {
  if (currentStep < TOTAL_STEPS && !validateStep(currentStep)) {
    showNotice("कुछ जानकारी अधूरी है — लाल रंग में दिख रहे खानों को भरें।");
    return;
  }
  saveDraft(true);
  showStep(currentStep + 1);
});
document.getElementById("prevBtn").addEventListener("click", () => {
  saveDraft(true);
  showStep(currentStep - 1);
});

/* ---------- Draft auto-save / resume ---------- */
function collect() {
  const data = {};
  new FormData(form).forEach((v, k) => { data[k] = v; });
  data.decl = Array.from(form.querySelectorAll('input[name="decl"]')).map((c) => c.checked);
  data._step = currentStep;
  return data;
}
function restore(data) {
  Object.keys(data).forEach((k) => {
    if (k === "decl" || k === "_step") return;
    const f = form.elements[k];
    if (!f) return;
    if (f instanceof RadioNodeList) f.value = data[k];
    else f.value = data[k];
  });
  if (Array.isArray(data.decl)) {
    form.querySelectorAll('input[name="decl"]').forEach((c, i) => { c.checked = !!data.decl[i]; });
  }
  syncEpic();
}
function saveDraft(silent) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(collect()));
    if (!silent) showNotice("ड्राफ्ट सुरक्षित कर लिया गया है।");
    return true;
  } catch (e) {
    if (!silent) showNotice("ड्राफ्ट सेव नहीं हो सका।");
    return false;
  }
}
document.getElementById("draftBtn").addEventListener("click", () => saveDraft(false));
form.addEventListener("input", () => saveDraft(true));
form.addEventListener("change", () => saveDraft(true));

document.getElementById("resetBtn").addEventListener("click", () => {
  form.reset();
  localStorage.removeItem(DRAFT_KEY);
  document.querySelectorAll(".err").forEach((e) => { e.textContent = ""; });
  document.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
  document.getElementById("draftHint").hidden = true;
  syncEpic();
  showStep(1);
});

/* ---------- Review ---------- */
const EPIC_LABELS = { epic: "EPIC नंबर उपलब्ध है", form6: "फॉर्म-6 पंजीकरण संख्या", none: "अन्य पहचान पत्र" };
function summaryRows(d) {
  const rows = [
    ["पूरा नाम", d.fullName],
    ["मोबाइल नंबर", d.mobile],
    ["ईमेल", d.email || "—"],
    ["जन्म तिथि", d.dob],
    ["पहचान पत्र", EPIC_LABELS[d.epicChoice] || "—"],
  ];
  if (d.epicChoice && d.epicChoice !== "none") rows.push(["EPIC / पंजीकरण संख्या", d.epicNumber]);
  rows.push(
    ["क्षेत्र", d.area],
    ["जनपद", d.district],
    ["तहसील", d.tehsil],
    ["ब्लॉक", d.block || "—"],
    ["ग्राम पंचायत / वार्ड", d.village],
    ["पिन कोड", d.pincode || "—"],
    ["वैवाहिक स्थिति", d.marital],
    ["श्रेणी", d.category],
    ["प्रस्तावित व्यवसाय", d.business]
  );
  return rows;
}
function renderReview() {
  const d = collect();
  document.getElementById("reviewBox").innerHTML =
    "<table class=\"review-table\">" +
    summaryRows(d).map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
    "</table>";
}

/* ---------- Applications storage ---------- */
function loadApps() {
  try { return JSON.parse(localStorage.getItem(APPS_KEY) || "[]"); }
  catch (e) { return []; }
}
function saveApps(apps) {
  try { localStorage.setItem(APPS_KEY, JSON.stringify(apps)); } catch (e) { }
}
function makeRef() {
  const part = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return "UP-MSY-" + part + rand;
}

const STATUSES = ["जमा किया गया", "जाँच प्रक्रिया में", "निर्णय"];
function normStatus(s) { return STATUSES.includes(s) ? s : "जमा किया गया"; }
function fmtDate(iso) { return new Date(iso).toLocaleString("hi-IN"); }
function receiptHTML(app) {
  const d = app.data || {};
  const rows = [
    ["पंजीकरण संख्या / Reference No", app.ref],
    ["आवेदन तिथि व समय / Date & Time", fmtDate(app.submittedAt)],
    ["आवेदक का नाम / Applicant Name", d.fullName || "—"],
    ["मोबाइल नंबर / Mobile No", d.mobile || "—"],
    ["प्रस्तावित व्यवसाय / Business", d.business || "—"],
    ["जनपद / District", d.district || "—"],
    ["आवेदन स्थिति / Status", normStatus(app.status)],
  ];
  return "<div class=\"receipt\">" +
    "<h3>महिला स्वावलंबन योजना — उत्तर प्रदेश सरकार</h3>" +
    "<p class=\"receipt-sub\">ऑनलाइन आवेदन पावती रसीद</p>" +
    "<p class=\"receipt-label\">उत्तर प्रदेश शासन — अधिकृत पोर्टल</p>" +
    "<table>" + rows.map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v) + "</td></tr>").join("") + "</table>" +
    "<p class=\"hint\">यह पावती रसीद कंप्यूटर जनित है। भविष्य के संदर्भ के लिए पंजीकरण संख्या सुरक्षित रखें।</p></div>";
}

let lastApplication = null;

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const { ok, firstBad } = validateAll();
  if (!ok) {
    showStep(firstBad || 1);
    showNotice("कुछ जानकारी अधूरी है — लाल रंग में दिख रहे खानों को भरें।");
    return;
  }
  const data = collect();
  delete data._step;
  const app = {
    ref: makeRef(),
    submittedAt: new Date().toISOString(),
    status: "जमा किया गया",
    data,
  };
  const apps = loadApps();
  apps.push(app);
  saveApps(apps);
  lastApplication = app;
  localStorage.removeItem(DRAFT_KEY);

  document.getElementById("successText").textContent =
    "धन्यवाद, " + data.fullName + "। आपका आवेदन सफलताપૂર્વક जमा हो गया है।";
  document.getElementById("successRef").textContent = "पंजीकरण संख्या: " + app.ref;
  document.getElementById("receiptBox").innerHTML = receiptHTML(app);
  form.hidden = true;
  document.querySelector(".progress-wrap").hidden = true;
  hideNotice();
  const success = document.getElementById("success");
  success.hidden = false;
  success.scrollIntoView({ behavior: "smooth", block: "center" });
});

document.getElementById("againBtn").addEventListener("click", () => {
  document.getElementById("success").hidden = true;
  form.reset();
  form.hidden = false;
  document.querySelector(".progress-wrap").hidden = false;
  document.getElementById("draftHint").hidden = true;
  syncEpic();
  showStep(1);
});

document.getElementById("statusGoBtn").addEventListener("click", () => {
  gotoPage("status");
  if (lastApplication) {
    const sf = document.getElementById("statusForm");
    sf.elements.refNo.value = lastApplication.ref;
    sf.elements.statusMobile.value = lastApplication.data.mobile || "";
  }
});

/* ---------- Print / download summary ---------- */
function summaryText(app) {
  const lines = [
    "महिला स्वावलंबन योजना — उत्तर प्रदेश सरकार",
    "ऑनलाइन आवेदन पावती रसीद",
    "उत्तर प्रदेश शासन — अधिकृत पोर्टल",
    "",
    "पंजीकरण संख्या: " + app.ref,
    "जमा तिथि: " + new Date(app.submittedAt).toLocaleString("hi-IN"),
    "स्थिति: " + normStatus(app.status),
    "",
  ];
  summaryRows(app.data).forEach(([k, v]) => lines.push(k + ": " + (v || "—")));
  lines.push("", "यह उत्तर प्रदेश सरकार की महिला स्वावलंबन योजना का आधिकारिक डिजिटल सारांश है।");
  return lines.join("\n");
}
document.getElementById("printBtn").addEventListener("click", () => {
  if (!lastApplication) return;
  printReceipt(lastApplication);
});
function printReceipt(app) {
  const pa = document.getElementById("printArea");
  pa.innerHTML = receiptHTML(app) +
    "<table class=\"review-table\">" +
    summaryRows(app.data).map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
    "</table>";
  pa.hidden = false;
  window.print();
  pa.hidden = true;
}
function downloadReceipt(app) {
  const blob = new Blob([summaryText(app)], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "UP-MSY-Receipt-" + app.ref + ".txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
document.getElementById("downloadBtn").addEventListener("click", () => {
  if (lastApplication)
