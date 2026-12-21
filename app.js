"use strict";

/* महिला स्वावलंबन योजना — उत्तर प्रदेश शासन 
   ऑनलाइन आवेदन पोर्टल */

const DRAFT_KEY = "swavalamban-up-draft";
const APPS_KEY = "swavalamban-up-applications";
const SESSION_KEY = "swavalamban-up-session";

const form = document.getElementById("applyForm");
const notice = document.getElementById("notice");

function showNotice(msg) {
  if (!notice) return;
  notice.textContent = msg;
  notice.hidden = false;
  notice.scrollIntoView({ behavior: "smooth", block: "center" });
}
function hideNotice() { if (notice) notice.hidden = true; }

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Font size ---------- */
let fs = 16;
function applyFs() { document.documentElement.style.setProperty("--fs", fs + "px"); }
const fPlus = document.getElementById("fontPlus");
const fMinus = document.getElementById("fontMinus");
const fReset = document.getElementById("fontReset");
if (fPlus) fPlus.addEventListener("click", () => { fs = Math.min(20, fs + 1); applyFs(); });
if (fMinus) fMinus.addEventListener("click", () => { fs = Math.max(13, fs - 1); applyFs(); });
if (fReset) fReset.addEventListener("click", () => { fs = 16; applyFs(); });

/* ---------- Page switching ---------- */
const PAGES = ["home", "apply", "status", "admin", "login"];
const ADMIN_HASH = "up-admin";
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
    const el = document.getElementById("page-" + p);
    if (el) el.hidden = p !== page;
  });
  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === page);
  });
  hideNotice();
  if (page === "admin" && typeof renderAdmin === "function") renderAdmin();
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
  if (epicFields) epicFields.style.display = choice && choice !== "none" ? "" : "none";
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
  const fill = document.getElementById("progressFill");
  if (fill) fill.style.width = (currentStep / TOTAL_STEPS) * 100 + "%";
  
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const submitBtn = document.getElementById("submitBtn");
  if (prevBtn) prevBtn.hidden = currentStep === 1;
  if (nextBtn) nextBtn.hidden = currentStep === TOTAL_STEPS;
  if (submitBtn) submitBtn.hidden = currentStep !== TOTAL_STEPS;
  
  if (currentStep === TOTAL_STEPS) renderReview();
  hideNotice();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

const nextBtnEl = document.getElementById("nextBtn");
if (nextBtnEl) {
  nextBtnEl.addEventListener("click", () => {
    if (currentStep < TOTAL_STEPS && !validateStep(currentStep)) {
      showNotice("कुछ जानकारी अधूरी है — लाल रंग में दिख रहे खानों को भरें।");
      return;
    }
    saveDraft(true);
    showStep(currentStep + 1);
  });
}

const prevBtnEl = document.getElementById("prevBtn");
if (prevBtnEl) {
  prevBtnEl.addEventListener("click", () => {
    saveDraft(true);
    showStep(currentStep - 1);
  });
}

/* ---------- Draft auto-save / resume ---------- */
function collect() {
  const data = {};
  new FormData(form).forEach((v, k) => { data[k] = v; });
  data.decl = Array.from(form.querySelectorAll('input[name="decl"]')).map((c) => c.checked);
  data._step = currentStep;
  return data;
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
const draftBtnEl = document.getElementById("draftBtn");
if (draftBtnEl) draftBtnEl.addEventListener("click", () => saveDraft(false));

if (form) {
  form.addEventListener("input", () => saveDraft(true));
  form.addEventListener("change", () => saveDraft(true));
}

const resetBtnEl = document.getElementById("resetBtn");
if (resetBtnEl) {
  resetBtnEl.addEventListener("click", () => {
    form.reset();
    localStorage.removeItem(DRAFT_KEY);
    document.querySelectorAll(".err").forEach((e) => { e.textContent = ""; });
    document.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
    const draftHint = document.getElementById("draftHint");
    if (draftHint) draftHint.hidden = true;
    syncEpic();
    showStep(1);
  });
}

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
  const reviewBox = document.getElementById("reviewBox");
  if (reviewBox) {
    reviewBox.innerHTML =
      "<table class=\"review-table\">" +
      summaryRows(d).map(([k, v]) =>
        "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
      "</table>";
  }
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

if (form) {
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

    const successText = document.getElementById("successText");
    const successRef = document.getElementById("successRef");
    const receiptBox = document.getElementById("receiptBox");
    if (successText) successText.textContent = "धन्यवाद, " + data.fullName + "। आपका आवेदन सफलतापूर्वक जमा हो गया है।";
    if (successRef) successRef.textContent = "पंजीकरण संख्या: " + app.ref;
    if (receiptBox) receiptBox.innerHTML = receiptHTML(app);
    
    form.hidden = true;
    const progressWrap = document.querySelector(".progress-wrap");
    if (progressWrap) progressWrap.hidden = true;
    hideNotice();
    const success = document.getElementById("success");
    if (success) {
      success.hidden = false;
      success.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

const againBtn = document.getElementById("againBtn");
if (againBtn) {
  againBtn.addEventListener("click", () => {
    const success = document.getElementById("success");
    if (success) success.hidden = true;
    if (form) {
      form.reset();
      form.hidden = false;
    }
    const progressWrap = document.querySelector(".progress-wrap");
    if (progressWrap) progressWrap.hidden = false;
    const draftHint = document.getElementById("draftHint");
    if (draftHint) draftHint.hidden = true;
    syncEpic();
    showStep(1);
  });
}

const statusGoBtn = document.getElementById("statusGoBtn");
if (statusGoBtn) {
  statusGoBtn.addEventListener("click", () => {
    gotoPage("status");
    if (lastApplication) {
      const sf = document.getElementById("statusForm");
      if (sf) {
        sf.elements.refNo.value = lastApplication.ref;
        sf.elements.statusMobile.value = lastApplication.data.mobile || "";
      }
    }
  });
}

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

const printBtn = document.getElementById("printBtn");
if (printBtn) {
  printBtn.addEventListener("click", () => {
    if (!lastApplication) return;
    printReceipt(lastApplication);
  });
}

function printReceipt(app) {
  const pa = document.getElementById("printArea");
  if (!pa) return;
  pa.innerHTML = receiptHTML(app) +
    "<table class=\"review-table\">" +
    summaryRows(app.data).map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
    "</table>";
  pa.hidden = false;
  window.print();
  pa.hidden = true;
}

const downloadBtn = document.getElementById("downloadBtn");
if (downloadBtn) {
  downloadBtn.addEventListener("click", () => {
    if (lastApplication) downloadReceipt(lastApplication);
  });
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

/* ---------- Status page ---------- */
const statusForm = document.getElementById("statusForm");
if (statusForm) {
  statusForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ref = String(statusForm.elements.refNo.value || "").trim().toUpperCase();
    const mobile = String(statusForm.elements.statusMobile.value || "").trim();
    let ok = true;
    if (!setErrIn(statusForm, "refNo", ref ? "" : "पंजीकरण संख्या दर्ज करें।")) ok = false;
    if (!setErrIn(statusForm, "statusMobile",
      /^[6-9]\d{9}$/.test(mobile) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) ok = false;
    const box = document.getElementById("statusResult");
    if (!box) return;
    if (!ok) { box.hidden = true; return; }

    const app = loadApps().find((a) =>
      a.ref.toUpperCase() === ref && String(a.data.mobile || "") === mobile);
    box.hidden = false;
    if (!app) {
      box.innerHTML =
        "<div class=\"status-card not-found\"><h3>❌ आवेदन नहीं मिला</h3>" +
        "<p>इस पंजीकरण संख्या और मोबाइल नंबर से कोई आवेदन इस ब्राउज़र में नहीं मिला। " +
        "कृपया पंजीकरण संख्या जाँचकर दोबारा प्रयास करें।</p></div>";
      return;
    }
    const submitted = fmtDate(app.submittedAt);
    const st = normStatus(app.status);
    const stage = STATUSES.indexOf(st);
    box.innerHTML =
      "<div class=\"status-card\">" +
      "<h3>आवेदन स्थिति — " + esc(app.ref) + "</h3>" +
      "<ol class=\"timeline\">" +
      "<li class=\"" + (stage >= 0 ? "done" : "") + "\"><strong>आवेदन जमा किया गया</strong><br><span>" + esc(submitted) + "</span></li>" +
      "<li class=\"" + (stage === 1 ? "current" : stage > 1 ? "done" : "") + "\"><strong>जाँच प्रक्रिया में</strong><br><span>दस्तावेजों व विवरण का सत्यापन जारी है।</span></li>" +
      "<li class=\"" + (stage === 2 ? "current" : "") + "\"><strong>निर्णय</strong><br><span>वर्तमान स्थिति: " + esc(st) + "</span></li>" +
      "</ol>" +
      "<table class=\"review-table\">" +
      summaryRows(app.data).map(([k, v]) =>
        "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
      "</table>" + receiptHTML(app) + "</div>";
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

/* ---------- Admin Panel ---------- */
let adminSelectedRef = "";
function renderAdmin() {
  const list = document.getElementById("adminList");
  const detail = document.getElementById("adminDetail");
  if (!list) return;
  const apps = loadApps().slice().reverse();
  if (!apps.length) {
    list.innerHTML = "<p class=\"hint\">इस ब्राउज़र में अभी कोई आवेदन सेव नहीं है।</p>";
    if (detail) detail.hidden = true;
    return;
  }
  list.innerHTML = "<table class=\"admin-table\"><thead><tr><th>पंजीकरण संख्या</th><th>नाम</th><th>मोबाइल</th><th>तिथि</th><th>स्थिति</th><th>कार्रवाई</th></tr></thead><tbody>" +
    apps.map((a) => "<tr><td><strong>" + esc(a.ref) + "</strong></td><td>" + esc(a.data.fullName || "—") +
      "</td><td>" + esc(a.data.mobile || "—") + "</td><td>" + esc(fmtDate(a.submittedAt)) +
      "</td><td><span class=\"status-pill\">
