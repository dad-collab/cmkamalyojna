"use strict";

/* महिला स्वावलंबन योजना — उत्तर प्रदेश सरकार आधिकारिक पोर्टल */

const DRAFT_KEY = "swavalamban-upgov-draft";
const APPS_KEY = "swavalamban-upgov-applications";
const SESSION_KEY = "swavalamban-upgov-session";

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
const PAGES = ["home", "apply", "status", "downloads", "admin", "login"];
const ADMIN_HASH = "aman-admin";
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

/* Secret admin entry: #aman-admin link, or tap footer note 3 times quickly */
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
    check("pincode", /^\d{6}$/.test(val("pincode")), "6 अंकों का पिन कोड दर्ज करें।");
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
    if (!silent) showNotice("ड्राफ्ट सुरक्षित हो गया है। पृष्ठ दोबारा खोलने पर भरा हुआ मिलेगा।");
    return true;
  } catch (e) {
    if (!silent) showNotice("ड्राफ्ट सेव नहीं हो सका — ब्राउज़र स्टोरेज बंद है।");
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
    ["वर्ग", d.category],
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

/* ---------- Applications storage & Official Receipt ---------- */
function loadApps() {
  try { return JSON.parse(localStorage.getItem(APPS_KEY) || "[]"); }
  catch (e) { return []; }
}
function saveApps(apps) {
  try { localStorage.setItem(APPS_KEY, JSON.stringify(apps)); } catch (e) { /* storage full/blocked */ }
}
function makeRef() {
  const part = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return "UP-MSY-" + part + rand;
}

const STATUSES = ["जमा किया गया", "जाँच प्रक्रिया में", "निर्णय"];
function normStatus(s) { return STATUSES.includes(s) ? s : "जमा किया गया"; }
function fmtDate(iso) { return new Date(iso).toLocaleString("hi-IN"); }

function receiptHTML(app) {
  const d = app.data || {};
  const rows = [
    ["पंजीकरण संख्या / Registration No.", app.ref],
    ["जमा तिथि व समय / Date & Time", fmtDate(app.submittedAt)],
    ["आवेदक का नाम / Applicant Name", d.fullName || "—"],
    ["मोबाइल नंबर / Mobile No.", d.mobile || "—"],
    ["प्रस्तावित व्यवसाय / Business", d.business || "—"],
    ["जनपद / District", d.district || "—"],
    ["आवेदन की स्थिति / Current Status", normStatus(app.status)],
  ];
  return "<div class=\"receipt\">" +
    "<h3>उत्तर प्रदेश सरकार — महिला कल्याण विभाग</h3>" +
    "<p class=\"receipt-sub\">महिला स्वावलंबन योजना — आधिकारिक आवेदन पावती / Official Receipt</p>" +
    "<p class=\"receipt-label\">उत्तर प्रदेश शासन द्वारा अधिकृत ऑनलाइन पावती</p>" +
    "<table>" + rows.map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v) + "</td></tr>").join("") + "</table>" +
    "<p class=\"hint\">यह कंप्यूटर जनित आधिकारिक पावती है। भविष्य के संदर्भ एवं स्थिति जाँच हेतु इसे सुरक्षित रखें।</p></div>";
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
    "धन्यवाद, " + data.fullName + "। आपका आवेदन उत्तर प्रदेश शासन के पोर्टल पर सफलतापूर्वक दर्ज कर लिया गया है।";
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
    "उत्तर प्रदेश सरकार — महिला कल्याण विभाग",
    "महिला स्वावलंबन योजना — आधिकारिक आवेदन पावती",
    "================================================",
    "",
    "पंजीकरण संख्या: " + app.ref,
    "जमा तिथि व समय: " + new Date(app.submittedAt).toLocaleString("hi-IN"),
    "आवेदन स्थिति: " + normStatus(app.status),
    "",
  ];
  summaryRows(app.data).forEach(([k, v]) => lines.push(k + ": " + (v || "—")));
  lines.push(
    "",
    "================================================",
    "यह कंप्यूटर जनित आधिकारिक पावती है।",
    "टोल-फ्री हेल्पलाइन: 1800-180-XXXX | ईमेल: helpdesk-msy@up.gov.in"
  );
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
  if (lastApplication) downloadReceipt(lastApplication);
});

/* ---------- Status page ---------- */
const statusForm = document.getElementById("statusForm");
statusForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const ref = String(statusForm.elements.refNo.value || "").trim().toUpperCase();
  const mobile = String(statusForm.elements.statusMobile.value || "").trim();
  let ok = true;
  if (!setErrIn(statusForm, "refNo", ref ? "" : "पंजीकरण / संदर्भ संख्या दर्ज करें।")) ok = false;
  if (!setErrIn(statusForm, "statusMobile",
    /^[6-9]\d{9}$/.test(mobile) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) ok = false;
  const box = document.getElementById("statusResult");
  if (!ok) { box.hidden = true; return; }

  const app = loadApps().find((a) =>
    a.ref.toUpperCase() === ref && String(a.data.mobile || "") === mobile);
  box.hidden = false;
  if (!app) {
    box.innerHTML =
      "<div class=\"status-card not-found\"><h3>❌ आवेदन प्राप्त नहीं हुआ</h3>" +
      "<p>इस पंजीकरण संख्या और मोबाइल नंबर से कोई आवेदन रिकॉर्ड में नहीं मिला। " +
      "कृपया अपनी पंजीकरण संख्या एवं मोबाइल नंबर की जाँच करके पुनः प्रयास करें।</p></div>";
    return;
  }
  const submitted = fmtDate(app.submittedAt);
  const st = normStatus(app.status);
  const stage = STATUSES.indexOf(st);
  box.innerHTML =
    "<div class=\"status-card\">" +
    "<h3>आवेदन की स्थिति — " + esc(app.ref) + "</h3>" +
    "<ol class=\"timeline\">" +
    "<li class=\"" + (stage >= 0 ? "done" : "") + "\"><strong>आवेदन सफलतापूर्वक जमा</strong><br><span>" + esc(submitted) + "</span></li>" +
    "<li class=\"" + (stage === 1 ? "current" : stage > 1 ? "done" : "") + "\"><strong>विभागीय सत्यापन / जाँच प्रक्रिया में</strong><br><span>संबंधित अधिकारी द्वारा दस्तावेज़ों का सत्यापन किया जाता है।</span></li>" +
    "<li class=\"" + (stage === 2 ? "current" : "") + "\"><strong>अंतिम निर्णय</strong><br><span>वर्तमान स्थिति: " + esc(st) + "</span></li>" +
    "</ol>" +
    "<table class=\"review-table\">" +
    summaryRows(app.data).map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
    "</table>" + receiptHTML(app) + "</div>";
  box.scrollIntoView({ behavior: "smooth", block: "center" });
});

/* ---------- Department Admin Panel ---------- */
let adminSelectedRef = "";
function renderAdmin() {
  const list = document.getElementById("adminList");
  const detail = document.getElementById("adminDetail");
  if (!list) return;
  const apps = loadApps().slice().reverse();
  if (!apps.length) {
    list.innerHTML = "<p class=\"hint\">पोर्टल पर अभी कोई आवेदन प्राप्त नहीं हुआ है। “नया आवेदन करें” से आवेदन दर्ज होने के बाद विवरण यहाँ दिखाई देगा।</p>";
    detail.hidden = true;
    return;
  }
  list.innerHTML = "<table class=\"admin-table\"><thead><tr><th>पंजीकरण संख्या</th><th>नाम</th><th>मोबाइल</th><th>तिथि</th><th>स्थिति</th><th>कार्रवाई</th></tr></thead><tbody>" +
    apps.map((a) => "<tr><td><strong>" + esc(a.ref) + "</strong></td><td>" + esc(a.data.fullName || "—") +
      "</td><td>" + esc(a.data.mobile || "—") + "</td><td>" + esc(fmtDate(a.submittedAt)) +
      "</td><td><span class=\"status-pill\">" + esc(normStatus(a.status)) + "</span></td>" +
      "<td><button type=\"button\" class=\"btn secondary btn-sm\" data-admin-view=\"" + esc(a.ref) + "\">देखें</button> " +
      "<button type=\"button\" class=\"btn ghost btn-sm\" data-admin-delete=\"" + esc(a.ref) + "\">हटाएँ</button></td></tr>").join("") +
    "</tbody></table>";
  const selected = apps.find((a) => a.ref === adminSelectedRef);
  if (selected) renderAdminDetail(selected); else detail.hidden = true;
}

function renderAdminDetail(app) {
  adminSelectedRef = app.ref;
  const detail = document.getElementById("adminDetail");
  detail.hidden = false;
  detail.innerHTML = "<div class=\"admin-detail\"><h3>आवेदन विवरण — " + esc(app.ref) + "</h3>" +
    "<table class=\"review-table\">" +
    summaryRows(app.data).map(([k, v]) =>
      "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
    "</table>" + receiptHTML(app) +
    "<div class=\"grid\" style=\"margin-top:14px;\"><label>विभागीय स्थिति अपडेट करें" +
    "<select id=\"adminStatusSelect\">" +
    STATUSES.map((s) => "<option" + (s === normStatus(app.status) ? " selected" : "") + ">" + esc(s) + "</option>").join("") +
    "</select></label></div>" +
    "<div class=\"actions left\">" +
    "<button type=\"button\" class=\"btn primary\" id=\"adminSaveStatus\">स्थिति अपडेट करें</button>" +
    "<button type=\"button\" class=\"btn secondary\" id=\"adminPrint\">🖨️ पावती प्रिंट</button>" +
    "<button type=\"button\" class=\"btn secondary\" id=\"adminDownload\">⬇️ पावती डाउनलोड</button>" +
    "<button type=\"button\" class=\"btn ghost\" id=\"adminDelete\">आवेदन निरस्त / हटाएँ</button></div></div>";

  document.getElementById("adminSaveStatus").addEventListener("click", () => {
    const apps = loadApps();
    const target = apps.find((a) => a.ref === app.ref);
    if (!target) return;
    target.status = document.getElementById("adminStatusSelect").value;
    saveApps(apps);
    renderAdmin();
    showNotice("आवेदन की स्थिति सफलतापूर्वक अपडेट हो गई: " + target.status);
  });
  document.getElementById("adminPrint").addEventListener("click", () => printReceipt(app));
  document.getElementById("adminDownload").addEventListener("click", () => downloadReceipt(app));
  document.getElementById("adminDelete").addEventListener("click", () => deleteAdminApp(app.ref));
  detail.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteAdminApp(ref) {
  if (!confirm("क्या आप वाकई इस आवेदन को रिकॉर्ड से हटाना चाहते हैं?")) return;
  saveApps(loadApps().filter((a) => a.ref !== ref));
  if (adminSelectedRef === ref) adminSelectedRef = "";
  renderAdmin();
  showNotice("आवेदन रिकॉर्ड से सफलतापूर्वक हटा दिया गया है।");
}

document.getElementById("adminList").addEventListener("click", (e) => {
  const view = e.target.closest("[data-admin-view]");
  const del = e.target.closest("[data-admin-delete]");
  if (view) {
    const app = loadApps().find((a) => a.ref === view.dataset.adminView);
    if (app) renderAdminDetail(app);
  }
  if (del) deleteAdminApp(del.dataset.adminDelete);
});

/* ---------- Portal Login ---------- */
const loginForm = document.getElementById("loginForm");
let activeOtp = "";

function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch (e) { return null; }
}
function renderSession() {
  const s = getSession();
  const info = document.getElementById("sessionInfo");
  const navLogin = document.getElementById("navLogin");
  document.getElementById("loginBox").hidden = !!s;
  document.getElementById("loggedInBox").hidden = !s;
  if (s) {
    info.hidden = false;
    info.textContent = "👤 " + s.mobile;
    navLogin.textContent = "मेरा खाता";
    document.getElementById("loggedInText").textContent =
      "आप पंजीकृत मोबाइल नंबर " + s.mobile + " से पोर्टल पर लॉगिन हैं।";
    const sf = document.getElementById("statusForm");
    if (!sf.elements.statusMobile.value) sf.elements.statusMobile.value = s.mobile;
    if (!form.elements.mobile.value) form.elements.mobile.value = s.mobile;
  } else {
    info.hidden = true;
    info.textContent = "";
    navLogin.textContent = "अधिकारी/आवेदक लॉगिन";
  }
}

document.getElementById("sendOtpBtn").addEventListener("click", () => {
  const mobile = String(loginForm.elements.loginMobile.value || "").trim();
  if (!setErrIn(loginForm, "loginMobile",
    /^[6-9]\d{9}$/.test(mobile) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) return;
  activeOtp = String(Math.floor(100000 + Math.random() * 900000));
  document.getElementById("otpArea").hidden = false;
  document.getElementById("loginBtn").hidden = false;
  document.getElementById("otpShow").textContent =
    "सत्यापन कोड (OTP): " + activeOtp + " — कृपया नीचे बॉक्स में दर्ज करें।";
  loginForm.elements.loginOtp.value = "";
  loginForm.elements.loginOtp.focus();
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const mobile = String(loginForm.elements.loginMobile.value || "").trim();
  const otp = String(loginForm.elements.loginOtp.value || "").trim();
  if (!activeOtp) { showNotice("कृपया पहले “OTP प्राप्त करें” पर क्लिक करें।"); return; }
  if (!setErrIn(loginForm, "loginOtp",
    otp === activeOtp ? "" : "अमान्य OTP — कृपया ऊपर प्रदर्शित सही OTP दर्ज करें।")) return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ mobile, at: Date.now() }));
  } catch (err) { /* ignore */ }
  activeOtp = "";
  document.getElementById("otpArea").hidden = true;
  document.getElementById("loginBtn").hidden = true;
  renderSession();
  showNotice("पोर्टल पर सफलतापूर्वक लॉगिन हो गया है। अब आप नया आवेदन कर सकते हैं या स्थिति देख सकते हैं।");
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  renderSession();
  showNotice("आप पोर्टल से सफलतापूर्वक लॉगआउट हो गए हैं।");
});

/* ---------- Init ---------- */
(function init() {
  let startStep = 1;
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      restore(data);
      if (data._step) startStep = Math.min(TOTAL_STEPS, Math.max(1, data._step));
      const hasContent = Object.keys(data).some((k) =>
        k !== "_step" && k !== "decl" && String(data[k] || "").trim() !== "");
      if (hasContent) document.getElementById("draftHint").hidden = false;
    }
  } catch (e) { /* ignore corrupt draft */ }
  syncEpic();
  renderSession();
  showStep(startStep);
  gotoPage(pageForHash(location.hash));
})();
