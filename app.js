"use strict";

/* CM-KAMAL — उत्तर प्रदेश सरकार आधिकारिक पोर्टल */

const DRAFT_KEY = "cmkamal-upgov-draft";
const APPS_KEY = "cmkamal-upgov-applications";
const SESSION_KEY = "cmkamal-upgov-session";

const OFFICER_ID = "aman@951039";
const OFFICER_PASS = "upgov123";

const form = document.getElementById("applyForm");
const notice = document.getElementById("notice");

function showNotice(msg) {
  notice.textContent = msg;
  notice.hidden = false;
  notice.scrollIntoView({ behavior: "smooth", block: "center" });
}
function hideNotice() { notice.hidden = true; }

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

/* ---------- Font size ---------- */
let fs = 16;
function applyFs() { document.documentElement.style.setProperty("--fs", fs + "px"); }
document.getElementById("fontPlus").addEventListener("click", function () { fs = Math.min(20, fs + 1); applyFs(); });
document.getElementById("fontMinus").addEventListener("click", function () { fs = Math.max(13, fs - 1); applyFs(); });
document.getElementById("fontReset").addEventListener("click", function () { fs = 16; applyFs(); });

/* ---------- Session & Role ---------- */
function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch (e) { return null; }
}
function isAdminSession() {
  const s = getSession();
  return !!(s && s.role === "admin");
}

/* ---------- Page switching ---------- */
const PAGES = ["home", "apply", "status", "downloads", "admin", "login"];
const ADMIN_HASH = "aman-admin";
let currentPage = "home";

function hashForPage(page) { return "#" + (page === "admin" ? ADMIN_HASH : page); }
function pageForHash(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (h === ADMIN_HASH) return "admin";
  return PAGES.includes(h) && h !== "admin" ? h : "home";
}

function gotoPage(page) {
  if (!PAGES.includes(page)) page = "home";
  if (page === "apply" && isAdminSession()) {
    page = "admin";
    showNotice("अधिकारी (Admin) लॉगिन में आवेदन फॉर्म उपलब्ध नहीं है। आप केवल आवेदनों की जाँच व भुगतान कर सकते हैं।");
  }
  currentPage = page;
  PAGES.forEach(function (p) {
    const el = document.getElementById("page-" + p);
    if (el) el.hidden = p !== page;
  });
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    a.classList.toggle("active", a.dataset.nav === page);
  });
  if (page !== "apply" || !isAdminSession()) hideNotice();
  if (page === "admin") renderAdmin();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (location.hash !== hashForPage(page)) history.replaceState(null, "", hashForPage(page));
}

document.querySelectorAll("[data-nav]").forEach(function (a) {
  a.addEventListener("click", function (e) { e.preventDefault(); gotoPage(a.dataset.nav); });
});
document.querySelectorAll("[data-goto]").forEach(function (b) {
  b.addEventListener("click", function () { gotoPage(b.dataset.goto); });
});

document.getElementById("homeSelfApplyBtn").addEventListener("click", function () {
  document.querySelector('input[name="applyMode"][value="self"]').checked = true;
  syncApplyMode();
  gotoPage("apply");
});
document.getElementById("homeAssistApplyBtn").addEventListener("click", function () {
  document.querySelector('input[name="applyMode"][value="assisted"]').checked = true;
  syncApplyMode();
  gotoPage("apply");
});

window.addEventListener("hashchange", function () {
  const page = pageForHash(location.hash);
  if (page !== currentPage) gotoPage(page);
});
(function footerAdminTap() {
  const note = document.getElementById("demoNote");
  if (!note) return;
  let taps = 0, lastTap = 0;
  note.addEventListener("click", function () {
    const now = Date.now();
    taps = now - lastTap < 600 ? taps + 1 : 1;
    lastTap = now;
    if (taps >= 3) { taps = 0; gotoPage("admin"); }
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

/* ---------- Mode, Husband & EPIC Sync ---------- */
function getApplyMode() {
  const r = document.querySelector('input[name="applyMode"]:checked');
  return r ? r.value : "self";
}
function syncApplyMode() {
  document.getElementById("helperBox").hidden = getApplyMode() !== "assisted";
}
document.querySelectorAll('input[name="applyMode"]').forEach(function (r) {
  r.addEventListener("change", syncApplyMode);
});

function syncMarital() {
  document.getElementById("husbandBox").hidden = val("marital") !== "विवाहित";
}
form.elements.marital.addEventListener("change", syncMarital);

const epicFields = document.getElementById("epicFields");
function epicChoice() {
  const c = form.querySelector('input[name="epicChoice"]:checked');
  return c ? c.value : "";
}
function syncEpic() {
  const choice = epicChoice();
  epicFields.style.display = choice ? "" : "none";
  const label = document.getElementById("epicLabel");
  if (label && label.firstChild) {
    label.firstChild.textContent = choice === "form6" ? "फॉर्म-6 पंजीकरण संख्या * " : "EPIC नंबर * ";
  }
}
form.querySelectorAll('input[name="epicChoice"]').forEach(function (r) {
  r.addEventListener("change", syncEpic);
});

/* ---------- Aadhaar e-KYC OTP ---------- */
let aadhaarOtpCode = "";
let aadhaarVerified = false;

document.getElementById("sendAadhaarOtpBtn").addEventListener("click", function () {
  if (!setErr("aadhaar", /^\d{12}$/.test(val("aadhaar")) ? "" : "12 अंकों का सही आधार नंबर दर्ज करें।")) return;
  if (!form.elements.aadhaarConsent.checked) {
    setErr("aadhaarConsent", "आधार e-KYC सहमति पर टिक करें।");
    return;
  }
  setErr("aadhaarConsent", "");
  aadhaarOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  document.getElementById("aadhaarOtpArea").hidden = false;
  document.getElementById("aadhaarOtpShow").textContent = "आधार सत्यापन OTP: " + aadhaarOtpCode + " — नीचे बॉक्स में दर्ज करें।";
  form.elements.aadhaarOtp.value = "";
});

document.getElementById("verifyAadhaarBtn").addEventListener("click", function () {
  if (!aadhaarOtpCode) return;
  if (val("aadhaarOtp") !== aadhaarOtpCode) {
    setErr("aadhaarOtp", "गलत आधार OTP — ऊपर दिखाया गया कोड दर्ज करें।");
    return;
  }
  setErr("aadhaarOtp", "");
  aadhaarVerified = true;
  document.getElementById("aadhaarVerifiedBadge").hidden = false;
  document.getElementById("aadhaarOtpArea").hidden = true;
  if (!val("familyId")) {
    form.elements.familyId.value = "UPFAM-" + val("aadhaar").slice(-4) + "-" + Math.floor(1000 + Math.random() * 9000);
  }
  showNotice("आधार e-KYC सफलतापूर्वक सत्यापित हो गया है। यू.पी. फैमिली आईडी संलग्न कर दी गई है।");
});

/* ---------- Math Captcha & Mobile OTP (Step 5) ---------- */
let capA = 0, capB = 0;
function genCaptcha() {
  capA = Math.floor(2 + Math.random() * 9);
  capB = Math.floor(1 + Math.random() * 9);
  document.getElementById("captchaQuestion").textContent = capA + " + " + capB + " = ?";
  form.elements.captchaInput.value = "";
}
document.getElementById("refreshCaptchaBtn").addEventListener("click", genCaptcha);

let applyOtpCode = "";
let applyMobileVerified = false;
document.getElementById("sendApplyOtpBtn").addEventListener("click", function () {
  if (!setErr("mobile", /^[6-9]\d{9}$/.test(val("mobile")) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) return;
  applyOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  applyMobileVerified = true;
  document.getElementById("applyOtpArea").hidden = false;
  document.getElementById("applyOtpShow").textContent = "मोबाइल सत्यापन OTP: " + applyOtpCode + " — नीचे बॉक्स में दर्ज करें।";
  form.elements.applyOtp.value = "";
});

/* ---------- Validation ---------- */
function ageFromDob(dob) {
  const d = new Date(dob);
  if (isNaN(d)) return -1;
  const refDate = new Date("2027-01-01");
  let age = refDate.getFullYear() - d.getFullYear();
  const m = refDate.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && refDate.getDate() < d.getDate())) age--;
  return age;
}

function validateStep(step) {
  let ok = true;
  function check(name, valid, msg) {
    if (!setErr(name, valid ? "" : msg)) ok = false;
  }

  if (step === 1) {
    if (getApplyMode() === "assisted") {
      check("helperName", val("helperName").length >= 3, "सहायक का नाम दर्ज करें।");
      check("helperAadhaar", /^\d{12}$/.test(val("helperAadhaar")), "सहायक का 12 अंकों का आधार नंबर दर्ज करें।");
    } else {
      setErr("helperName", "");
      setErr("helperAadhaar", "");
    }
    check("aadhaar", /^\d{12}$/.test(val("aadhaar")), "12 अंकों का आधार नंबर दर्ज करें।");
    check("fullName", val("fullName").length >= 3, "कृपया पूरा नाम दर्ज करें।");
    const age = ageFromDob(val("dob"));
    check("dob", !!val("dob") && age >= 18 && age <= 60,
      !val("dob") ? "जन्म तिथि चुनें।" : "आवेदक की आयु 18 से 60 वर्ष के मध्य होनी चाहिए।");
    check("aadhaarConsent", form.elements.aadhaarConsent.checked, "आधार e-KYC सहमति आवश्यक है।");
    if (!aadhaarVerified) {
      check("aadhaarOtp", false, "कृपया आधार OTP भेजकर e-KYC सत्यापित करें।");
    }
  }
  if (step === 2) {
    const choice = epicChoice();
    check("epicChoice", !!choice, "कृपया एक विकल्प चुनें।");
    if (choice) check("epicNumber", val("epicNumber").length >= 5, "EPIC / फॉर्म-6 संख्या दर्ज करें।");
  }
  if (step === 3) {
    check("marital", !!val("marital"), "वैवाहिक स्थिति चुनें।");
    check("category", !!val("category"), "वर्ग चुनें।");
    check("area", !!val("area"), "क्षेत्र चुनें।");
    check("district", val("district").length >= 2, "जनपद दर्ज करें।");
    check("tehsil", val("tehsil").length >= 2, "तहसील दर्ज करें।");
    check("village", val("village").length >= 2, "ग्राम / वार्ड दर्ज करें।");
    check("pincode", /^\d{6}$/.test(val("pincode")), "6 अंकों का पिन कोड दर्ज करें।");
    check("business", !!val("business"), "व्यवसाय चुनें।");
    if (val("marital") === "विवाहित") {
      check("husbandName", val("husbandName").length >= 2, "पति का नाम दर्ज करें।");
    } else {
      setErr("husbandName", "");
    }
  }
  if (step === 4) {
    const decls = form.querySelectorAll('input[name="decl"]');
    check("decl", Array.from(decls).every(function (c) { return c.checked; }), "सभी 8 स्व-घोषणाओं पर टिक करना आवश्यक है।");
  }
  if (step === 5) {
    check("mobile", /^[6-9]\d{9}$/.test(val("mobile")), "10 अंकों का सही मोबाइल नंबर दर्ज करें।");
    check("applyOtp", applyMobileVerified && val("applyOtp") === applyOtpCode, "सही मोबाइल OTP दर्ज करें।");
    check("captchaInput", Number(val("captchaInput")) === (capA + capB), "सही कैप्चा उत्तर दर्ज करें।");
  }
  return ok;
}

function validateAll() {
  let ok = true, firstBad = 0;
  for (let s = 1; s <= 5; s++) {
    if (!validateStep(s)) { ok = false; if (!firstBad) firstBad = s; }
  }
  return { ok: ok, firstBad: firstBad };
}

/* ---------- Wizard ---------- */
const TOTAL_STEPS = 5;
let currentStep = 1;

function showStep(step) {
  currentStep = Math.min(TOTAL_STEPS, Math.max(1, step));
  document.querySelectorAll(".step").forEach(function (sec) {
    sec.hidden = Number(sec.dataset.step) !== currentStep;
  });
  document.querySelectorAll("[data-step-label]").forEach(function (el) {
    const n = Number(el.dataset.stepLabel);
    el.classList.toggle("current", n === currentStep);
    el.classList.toggle("done", n < currentStep);
  });
  document.getElementById("progressFill").style.width = (currentStep / TOTAL_STEPS) * 100 + "%";
  document.getElementById("prevBtn").hidden = currentStep === 1;
  document.getElementById("nextBtn").hidden = currentStep === TOTAL_STEPS;
  document.getElementById("submitBtn").hidden = currentStep !== TOTAL_STEPS;
  if (currentStep === TOTAL_STEPS) { renderReview(); genCaptcha(); }
  hideNotice();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("nextBtn").addEventListener("click", function () {
  if (currentStep < TOTAL_STEPS && !validateStep(currentStep)) {
    showNotice("कुछ जानकारी अधूरी है — लाल रंग में दिख रहे खानों को पूरा करें।");
    return;
  }
  saveDraft(true);
  showStep(currentStep + 1);
});
document.getElementById("prevBtn").addEventListener("click", function () {
  saveDraft(true);
  showStep(currentStep - 1);
});

/* ---------- Draft ---------- */
function collect() {
  const data = {};
  new FormData(form).forEach(function (v, k) { data[k] = v; });
  data.applyMode = getApplyMode();
  data.decl = Array.from(form.querySelectorAll('input[name="decl"]')).map(function (c) { return c.checked; });
  data._step = currentStep;
  return data;
}
function restore(data) {
  Object.keys(data).forEach(function (k) {
    if (k === "decl" || k === "_step" || k === "applyMode") return;
    const f = form.elements[k];
    if (!f) return;
    f.value = data[k];
  });
  if (data.applyMode) {
    const r = document.querySelector('input[name="applyMode"][value="' + data.applyMode + '"]');
    if (r) r.checked = true;
  }
  if (Array.isArray(data.decl)) {
    form.querySelectorAll('input[name="decl"]').forEach(function (c, i) { c.checked = !!data.decl[i]; });
  }
  syncApplyMode();
  syncMarital();
  syncEpic();
}
function saveDraft(silent) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(collect()));
    if (!silent) showNotice("ड्राफ्ट सुरक्षित हो गया है।");
    return true;
  } catch (e) { return false; }
}
document.getElementById("draftBtn").addEventListener("click", function () { saveDraft(false); });
form.addEventListener("input", function () { saveDraft(true); });
form.addEventListener("change", function () { saveDraft(true); });

document.getElementById("resetBtn").addEventListener("click", function () {
  form.reset();
  localStorage.removeItem(DRAFT_KEY);
  aadhaarVerified = false;
  aadhaarOtpCode = "";
  applyMobileVerified = false;
  applyOtpCode = "";
  document.getElementById("aadhaarVerifiedBadge").hidden = true;
  document.getElementById("aadhaarOtpArea").hidden = true;
  document.getElementById("applyOtpArea").hidden = true;
  document.querySelectorAll(".err").forEach(function (e) { e.textContent = ""; });
  document.querySelectorAll(".invalid").forEach(function (e) { e.classList.remove("invalid"); });
  document.getElementById("draftHint").hidden = true;
  syncApplyMode();
  syncMarital();
  syncEpic();
  showStep(1);
});

/* ---------- Review & Receipt ---------- */
const EPIC_LABELS = { epic: "EPIC नंबर उपलब्ध है", form6: "फॉर्म-6 पंजीकरण संख्या" };

function summaryRows(d) {
  const rows = [
    ["आवेदन माध्यम", d.applyMode === "assisted" ? "सहायक के माध्यम से (" + (d.helperName || "—") + ")" : "स्वयं आवेदन"],
    ["पूरा नाम", d.fullName],
    ["आधार (अंतिम 4 अंक)", d.aadhaar ? "XXXX-XXXX-" + d.aadhaar.slice(-4) : "—"],
    ["यू.पी. फैमिली आईडी", d.familyId || "—"],
    ["जन्म तिथि", d.dob],
    ["वोटर विवरण", EPIC_LABELS[d.epicChoice] || "—"],
    ["EPIC / फॉर्म-6 संख्या", d.epicNumber || "—"],
    ["वैवाहिक स्थिति", d.marital]
  ];
  if (d.marital === "विवाहित") rows.push(["पति का नाम", d.husbandName || "—"]);
  rows.push(
    ["वर्ग", d.category],
    ["क्षेत्र", d.area],
    ["जनपद", d.district],
    ["तहसील", d.tehsil],
    ["ब्लॉक", d.block || "—"],
    ["ग्राम पंचायत / वार्ड", d.village],
    ["पिन कोड", d.pincode || "—"],
    ["प्रस्तावित व्यवसाय", d.business],
    ["मोबाइल नंबर", d.mobile || "—"]
  );
  return rows;
}

function renderReview() {
  const d = collect();
  const html = summaryRows(d).map(function (pair) {
    return "<tr><th>" + esc(pair[0]) + "</th><td>" + esc(pair[1] || "—") + "</td></tr>";
  }).join("");
  document.getElementById("reviewBox").innerHTML = '<table class="review-table">' + html + "</table>";
}

function loadApps() {
  try { return JSON.parse(localStorage.getItem(APPS_KEY) || "[]"); } catch (e) { return []; }
}
function saveApps(apps) {
  try { localStorage.setItem(APPS_KEY, JSON.stringify(apps)); } catch (e) {}
}
function makeRef() {
  const part = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return "UP-CMK-" + part + rand;
}

const STATUSES = [
  "जमा किया गया",
  "जाँच प्रक्रिया में",
  "स्वीकृत (Accepted)",
  "अस्वीकृत (Rejected)",
  "राशि अंतरित (DBT Paid)"
];
function normStatus(s) { return STATUSES.includes(s) ? s : "जमा किया गया"; }
function statusClass(s) {
  const st = normStatus(s);
  if (st === "स्वीकृत (Accepted)") return "ok";
  if (st === "अस्वीकृत (Rejected)") return "err";
  if (st === "राशि अंतरित (DBT Paid)") return "paid";
  return "";
}
function fmtDate(iso) { return new Date(iso).toLocaleString("hi-IN"); }

function receiptHTML(app) {
  const d = app.data || {};
  const st = normStatus(app.status);
  const rows = [
    ["पंजीकरण संख्या / Application No.", app.ref],
    ["जमा तिथि व समय / Date & Time", fmtDate(app.submittedAt)],
    ["आवेदक का नाम / Applicant Name", d.fullName || "—"],
    ["मोबाइल नंबर / Mobile No.", d.mobile || "—"],
    ["यू.पी. फैमिली आईडी / Family ID", d.familyId || "—"],
    ["प्रस्तावित व्यवसाय / Business", d.business || "—"],
    ["जनपद / District", d.district || "—"],
    ["आवेदन की स्थिति / Status", st]
  ];
  if (app.paidAmount) {
    rows.push(["DBT अंतरित राशि / Paid Amount", "₹" + Number(app.paidAmount).toLocaleString("hi-IN")]);
    rows.push(["ट्रांज़ैक्शन / UTR संख्या", app.utrNo || "—"]);
    if (app.paidAt) rows.push(["भुगतान तिथि / Payment Date", fmtDate(app.paidAt)]);
  }
  if (app.adminRemark) {
    rows.push(["अधिकारी टिप्पणी / Remark", app.adminRemark]);
  }
  const rowsHtml = rows.map(function (pair) {
    return "<tr><th>" + esc(pair[0]) + "</th><td>" + esc(pair[1]) + "</td></tr>";
  }).join("");
  return '<div class="receipt">' +
    "<h3>उत्तर प्रदेश सरकार — महिला कल्याण विभाग</h3>" +
    '<p class="receipt-sub">मुख्यमंत्री कर्मशील आत्मनिर्भर महिला लाभ योजना (CM-KAMAL) — आधिकारिक पावती</p>' +
    '<p class="receipt-label">उत्तर प्रदेश शासन द्वारा अधिकृत ऑनलाइन पावती</p>' +
    "<table>" + rowsHtml + "</table>" +
    '<p class="hint">यह कंप्यूटर जनित आधिकारिक पावती है। भविष्य में स्थिति जाँच एवं DBT विवरण हेतु इसे सुरक्षित रखें।</p></div>';
}

let lastApplication = null;

form.addEventListener("submit", function (e) {
  e.preventDefault();
  const res = validateAll();
  if (!res.ok) {
    showStep(res.firstBad || 1);
    showNotice("कुछ जानकारी अधूरी या गलत है — कृपया लाल रंग में दिख रहे खानों को ठीक करें।");
    return;
  }
  const data = collect();
  delete data._step;
  const app = { ref: makeRef(), submittedAt: new Date().toISOString(), status: "जमा किया गया", data: data };
  const apps = loadApps();
  apps.push(app);
  saveApps(apps);
  lastApplication = app;
  localStorage.removeItem(DRAFT_KEY);

  document.getElementById("successText").textContent =
    "धन्यवाद, " + data.fullName + "। आपका CM-KAMAL योजना आवेदन उत्तर प्रदेश शासन के पोर्टल पर सफलतापूर्वक दर्ज हो गया है।";
  document.getElementById("successRef").textContent = "पंजीकरण संख्या: " + app.ref;
  document.getElementById("receiptBox").innerHTML = receiptHTML(app);
  form.hidden = true;
  document.querySelector(".progress-wrap").hidden = true;
  document.querySelector(".mode-card").hidden = true;
  hideNotice();
  const success = document.getElementById("success");
  success.hidden = false;
  success.scrollIntoView({ behavior: "smooth", block: "center" });
});

document.getElementById("againBtn").addEventListener("click", function () {
  document.getElementById("success").hidden = true;
  document.getElementById("resetBtn").click();
  form.hidden = false;
  document.querySelector(".progress-wrap").hidden = false;
  document.querySelector(".mode-card").hidden = false;
});

document.getElementById("statusGoBtn").addEventListener("click", function () {
  gotoPage("status");
  if (lastApplication) {
    const sf = document.getElementById("statusForm");
    sf.elements.refNo.value = lastApplication.ref;
    sf.elements.statusMobile.value = lastApplication.data.mobile || "";
  }
});

/* ---------- Print / Download ---------- */
function printReceipt(app) {
  const pa = document.getElementById("printArea");
  const rowsHtml = summaryRows(app.data).map(function (pair) {
    return "<tr><th>" + esc(pair[0]) + "</th><td>" + esc(pair[1] || "—") + "</td></tr>";
  }).join("");
  pa.innerHTML = receiptHTML(app) + '<table class="review-table">' + rowsHtml + "</table>";
  pa.hidden = false;

  function cleanup() {
    pa.hidden = true;
    window.removeEventListener("afterprint", cleanup);
  }
  window.addEventListener("afterprint", cleanup);
  setTimeout(cleanup, 60000);

  if (typeof window.print === "function") {
    setTimeout(function () { window.print(); }, 150);
  } else {
    showNotice("इस ब्राउज़र में प्रिंट उपलब्ध नहीं है — कृपया 'पावती डाउनलोड करें' बटन दबाएँ।");
  }
}

function downloadReceipt(app) {
  const rowsHtml = summaryRows(app.data).map(function (pair) {
    return "<tr><th>" + esc(pair[0]) + "</th><td>" + esc(pair[1] || "—") + "</td></tr>";
  }).join("");
  const htmlDoc = '<!DOCTYPE html><html lang="hi"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1.0">' +
    "<title>UP-CMKAMAL Receipt - " + esc(app.ref) + "</title>" +
    "<style>body{font-family:Arial,sans-serif;padding:16px;max-width:800px;margin:auto;color:#1c2430}" +
    "h3{color:#0b2a5b;text-align:center;margin:0}table{width:100%;border-collapse:collapse;margin-top:12px}" +
    "th,td{border:1px solid #ccc;padding:8px 10px;text-align:left;font-size:14px}" +
    "th{background:#fdf6e3;color:#0b2a5b;width:40%}.receipt{border:1px dashed #0b2a5b;padding:16px;border-radius:8px}" +
    ".receipt-sub,.receipt-label{text-align:center;font-size:13px;margin:4px 0}" +
    "@media print{.no-print{display:none}}</style></head><body>" +
    receiptHTML(app) + '<table class="review-table">' + rowsHtml + "</table>" +
    '<p class="no-print" style="text-align:center;margin-top:16px;">' +
    '<button onclick="window.print()" style="padding:10px 20px;background:#0b2a5b;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">🖨️ प्रिंट / PDF सेव करें</button></p>' +
    "</body></html>";

  const blob = new Blob([htmlDoc], { type: "text/html;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "UP-CMKAMAL-Receipt-" + app.ref + ".html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
}
/* ---------- Status Page ---------- */
const statusForm = document.getElementById("statusForm");
statusForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const ref = String(statusForm.elements.refNo.value || "").trim().toUpperCase();
  const mobile = String(statusForm.elements.statusMobile.value || "").trim();
  let ok = true;
  if (!setErrIn(statusForm, "refNo", ref ? "" : "पंजीकरण संख्या दर्ज करें।")) ok = false;
  if (!setErrIn(statusForm, "statusMobile", /^[6-9]\d{9}$/.test(mobile) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) ok = false;
  const box = document.getElementById("statusResult");
  if (!ok) { box.hidden = true; return; }

  const app = loadApps().find(function (a) {
    return a.ref.toUpperCase() === ref && String(a.data.mobile || "") === mobile;
  });
  box.hidden = false;
  if (!app) {
    box.innerHTML = '<div class="status-card not-found"><h3>❌ आवेदन प्राप्त नहीं हुआ</h3><p>कृपया अपनी पंजीकरण संख्या एवं मोबाइल नंबर की जाँच करके पुनः प्रयास करें।</p></div>';
    return;
  }
  const st = normStatus(app.status);
  const isRejected = st === "अस्वीकृत (Rejected)";
  const isPaid = st === "राशि अंतरित (DBT Paid)";
  const isAccepted = st === "स्वीकृत (Accepted)" || isPaid;

  const step2Class = st === "जाँच प्रक्रिया में" ? "current" : (isAccepted || isRejected ? "done" : "");
  const step3Class = isRejected ? "" : (isPaid ? "done" : (isAccepted ? "current" : ""));
  const step3Title = isRejected ? "❌ आवेदन अस्वीकृत (Rejected)" : "✅ विभागीय स्वीकृति (Accepted)";
  const step3Desc = isRejected ? ("कारण: " + esc(app.adminRemark || "पात्रता/दस्तावेज़ अपूर्ण")) : (isAccepted ? "आपका आवेदन स्वीकृत हो चुका है।" : "सत्यापन के बाद निर्णय होगा।");
  const paidLi = isPaid ? '<li class="done"><strong>💸 DBT राशि अंतरित (Paid)</strong><br><span>₹' + esc(app.paidAmount) + " आपके खाते में भेजे गए (UTR: " + esc(app.utrNo) + ")</span></li>" : "";

  box.innerHTML = '<div class="status-card"><h3>आवेदन की स्थिति — ' + esc(app.ref) + "</h3>" +
    '<ol class="timeline">' +
    '<li class="done"><strong>आवेदन सफलतापूर्वक जमा</strong><br><span>' + esc(fmtDate(app.submittedAt)) + "</span></li>" +
    '<li class="' + step2Class + '"><strong>जिला स्तरीय समिति द्वारा सत्यापन</strong><br><span>दस्तावेज़ एवं पात्रता की जाँच।</span></li>' +
    '<li class="' + step3Class + '"><strong>' + step3Title + "</strong><br><span>" + step3Desc + "</span></li>" +
    paidLi +
    "</ol>" + receiptHTML(app) + "</div>";
  box.scrollIntoView({ behavior: "smooth", block: "center" });
});

/* ---------- Admin Panel (Approve, Reject & DBT Money Transfer) ---------- */
let adminSelectedRef = "";
function renderAdmin() {
  const statsEl = document.getElementById("adminStats");
  const list = document.getElementById("adminList");
  const detail = document.getElementById("adminDetail");
  if (!list) return;
  const apps = loadApps().slice().reverse();

  const totalCount = apps.length;
  const accCount = apps.filter(function (a) { return normStatus(a.status) === "स्वीकृत (Accepted)"; }).length;
  const rejCount = apps.filter(function (a) { return normStatus(a.status) === "अस्वीकृत (Rejected)"; }).length;
  const totalPaid = apps.reduce(function (sum, a) { return sum + (Number(a.paidAmount) || 0); }, 0);

  if (statsEl) {
    statsEl.innerHTML =
      '<div class="stat-box"><strong>' + totalCount + "</strong><span>कुल आवेदन</span></div>" +
      '<div class="stat-box"><strong>' + accCount + "</strong><span>स्वीकृत (Accepted)</span></div>" +
      '<div class="stat-box"><strong>' + rejCount + "</strong><span>अस्वीकृत (Rejected)</span></div>" +
      '<div class="stat-box"><strong>₹' + totalPaid.toLocaleString("hi-IN") + "</strong><span>कुल DBT भुगतान</span></div>";
  }

  if (!apps.length) {
    list.innerHTML = '<p class="hint">पोर्टल पर अभी कोई आवेदन प्राप्त नहीं हुआ है।</p>';
    detail.hidden = true;
    return;
  }
  const tbody = apps.map(function (a) {
    const st = normStatus(a.status);
    const amt = a.paidAmount ? "₹" + Number(a.paidAmount).toLocaleString("hi-IN") : "—";
    return "<tr><td><strong>" + esc(a.ref) + "</strong></td><td>" + esc(a.data.fullName || "—") +
      "</td><td>" + esc(a.data.mobile || "—") + "</td>" +
      '<td><span class="status-pill ' + statusClass(st) + '">' + esc(st) + "</span></td>" +
      "<td>" + amt + "</td>" +
      '<td><button type="button" class="btn secondary btn-sm" data-admin-view="' + esc(a.ref) + '">जाँचें / पैसे भेजें</button> ' +
      '<button type="button" class="btn ghost btn-sm" data-admin-delete="' + esc(a.ref) + '">हटाएँ</button></td></tr>';
  }).join("");

  list.innerHTML = '<table class="admin-table"><thead><tr><th>पंजीकरण संख्या</th><th>नाम</th><th>मोबाइल</th><th>स्थिति</th><th>DBT राशि</th><th>कार्रवाई</th></tr></thead><tbody>' + tbody + "</tbody></table>";
  const selected = apps.find(function (a) { return a.ref === adminSelectedRef; });
  if (selected) renderAdminDetail(selected); else detail.hidden = true;
}

function renderAdminDetail(app) {
  adminSelectedRef = app.ref;
  const detail = document.getElementById("adminDetail");
  detail.hidden = false;
  const rowsHtml = summaryRows(app.data).map(function (pair) {
    return "<tr><th>" + esc(pair[0]) + "</th><td>" + esc(pair[1] || "—") + "</td></tr>";
  }).join("");

  detail.innerHTML = '<div class="admin-detail"><h3>आवेदन जाँच एवं भुगतान — ' + esc(app.ref) + "</h3>" +
    '<table class="review-table">' + rowsHtml + "</table>" + receiptHTML(app) +
    '<div class="sub-box" style="margin-top:14px;"><h3>1. आवेदन स्वीकृति / अस्वीकृति (Accept / Reject)</h3>' +
    '<div class="grid"><label>अधिकारी टिप्पणी / अस्वीकृति का कारण<input type="text" id="adminRemarkInput" value="' + esc(app.adminRemark || "") + '" placeholder="जैसे: दस्तावेज़ सही हैं / आधार अपूर्ण"></label></div>' +
    '<div class="actions left">' +
    '<button type="button" class="btn ok-btn btn-sm" id="btnAcceptApp">✅ स्वीकृत करें (Accept)</button>' +
    '<button type="button" class="btn err-btn btn-sm" id="btnRejectApp">❌ अस्वीकृत करें (Reject)</button>' +
    '<button type="button" class="btn secondary btn-sm" id="btnVerifyApp">🔍 जाँच प्रक्रिया में डालें</button></div></div>' +
    '<div class="sub-box"><h3>2. DBT राशि अंतरण (आवेदक को पैसे भेजें)</h3>' +
    '<div class="grid">' +
    '<label>राशि चुनें (₹) *<select id="dbtAmountSelect"><option value="10000">₹10,000 (पहली किस्त)</option><option value="20000">₹20,000 (पूर्ण अनुदान)</option></select></label>' +
    '<label>UTR / ट्रांज़ैक्शन नंबर (खाली छोड़ने पर स्वतः बनेगा)<input type="text" id="dbtUtrInput" value="' + esc(app.utrNo || "") + '" placeholder="जैसे: UTRUP2026XXXX"></label>' +
    "</div>" +
    '<div class="actions left">' +
    '<button type="button" class="btn primary" id="btnSendMoney">💸 पैसे भेजें (DBT Transfer)</button>' +
    '<button type="button" class="btn secondary btn-sm" id="adminPrint">🖨️ पावती प्रिंट</button>' +
    '<button type="button" class="btn secondary btn-sm" id="adminDownload">⬇️ डाउनलोड</button>' +
    '<button type="button" class="btn ghost btn-sm" id="adminDelete">हटाएँ</button></div></div></div>';

  function updateAppRecord(newStatus, extra) {
    const apps = loadApps();
    const target = apps.find(function (a) { return a.ref === app.ref; });
    if (!target) return;
    target.status = newStatus;
    target.adminRemark = document.getElementById("adminRemarkInput").value.trim();
    if (extra) Object.assign(target, extra);
    saveApps(apps);
    renderAdmin();
    showNotice("अपडेट सफल: " + app.ref + " — " + newStatus);
  }

  document.getElementById("btnAcceptApp").addEventListener("click", function () { updateAppRecord("स्वीकृत (Accepted)"); });
  document.getElementById("btnVerifyApp").addEventListener("click", function () { updateAppRecord("जाँच प्रक्रिया में"); });
  document.getElementById("btnRejectApp").addEventListener("click", function () {
    const rem = document.getElementById("adminRemarkInput").value.trim();
    if (!rem) { alert("कृपया अस्वीकृत (Reject) करने का कारण लिखें।"); return; }
    updateAppRecord("अस्वीकृत (Rejected)", { paidAmount: 0, utrNo: "" });
  });
  document.getElementById("btnSendMoney").addEventListener("click", function () {
    const amt = Number(document.getElementById("dbtAmountSelect").value) || 10000;
    let utr = document.getElementById("dbtUtrInput").value.trim();
    if (!utr) utr = "DBT-UP-" + Date.now().toString(36).slice(-6).toUpperCase();
    updateAppRecord("राशि अंतरित (DBT Paid)", {
      paidAmount: amt,
      utrNo: utr,
      paidAt: new Date().toISOString()
    });
  });

  document.getElementById("adminPrint").addEventListener("click", function () { printReceipt(app); });
  document.getElementById("adminDownload").addEventListener("click", function () { downloadReceipt(app); });
  document.getElementById("adminDelete").addEventListener("click", function () { deleteAdminApp(app.ref); });
}

function deleteAdminApp(ref) {
  if (!confirm("क्या आप वाकई इस आवेदन को हटाना चाहते हैं?")) return;
  saveApps(loadApps().filter(function (a) { return a.ref !== ref; }));
  if (adminSelectedRef === ref) adminSelectedRef = "";
  renderAdmin();
  showNotice("आवेदन हटा दिया गया है।");
}
document.getElementById("adminList").addEventListener("click", function (e) {
  const view = e.target.closest("[data-admin-view]");
  const del = e.target.closest("[data-admin-delete]");
  if (view) {
    const app = loadApps().find(function (a) { return a.ref === view.dataset.adminView; });
    if (app) renderAdminDetail(app);
  }
  if (del) deleteAdminApp(del.dataset.adminDelete);
});

/* ---------- Role-Based Login ---------- */
const loginForm = document.getElementById("loginForm");
const adminLoginForm = document.getElementById("adminLoginForm");
let activeOtp = "";

document.getElementById("tabApplicantLogin").addEventListener("click", function () {
  loginForm.hidden = false;
  adminLoginForm.hidden = true;
  document.getElementById("tabApplicantLogin").className = "btn secondary btn-sm";
  document.getElementById("tabAdminLogin").className = "btn ghost btn-sm";
});
document.getElementById("tabAdminLogin").addEventListener("click", function () {
  loginForm.hidden = true;
  adminLoginForm.hidden = false;
  document.getElementById("tabAdminLogin").className = "btn secondary btn-sm";
  document.getElementById("tabApplicantLogin").className = "btn ghost btn-sm";
});

function doLogout() {
  localStorage.removeItem(SESSION_KEY);
  renderSession();
  gotoPage("home");
  showNotice("लॉगआउट हो गया।");
}

function renderSession() {
  const s = getSession();
  const info = document.getElementById("sessionInfo");
  const navLogin = document.getElementById("navLogin");
  const navApply = document.getElementById("navApply");
  const navAdmin = document.getElementById("navAdmin");
  const loggedInActions = document.getElementById("loggedInActions");

  document.getElementById("loginBox").hidden = !!s;
  document.getElementById("loggedInBox").hidden = !s;

  if (s && s.role === "admin") {
    info.hidden = false;
    info.textContent = "🛡️ अधिकारी: " + s.officerId;
    navApply.hidden = true;
    navAdmin.hidden = false;
    navLogin.textContent = "अधिकारी खाता";
    document.getElementById("loggedInText").textContent = "आप विभागीय अधिकारी (Admin) के रूप में लॉगिन हैं।";
    loggedInActions.innerHTML =
      '<button type="button" class="btn primary" id="goAdminDashBtn">अधिकारी डैशबोर्ड खोलें</button>' +
      '<button type="button" class="btn ghost" id="dynLogoutBtn">लॉगआउट</button>';
    document.getElementById("goAdminDashBtn").addEventListener("click", function () { gotoPage("admin"); });
    document.getElementById("dynLogoutBtn").addEventListener("click", doLogout);
  } else if (s) {
    info.hidden = false;
    info.textContent = "👤 " + s.mobile;
    navApply.hidden = false;
    navAdmin.hidden = true;
    navLogin.textContent = "मेरा खाता";
    document.getElementById("loggedInText").textContent = "आप मोबाइल नंबर " + s.mobile + " से लॉगिन हैं।";
    loggedInActions.innerHTML =
      '<button type="button" class="btn primary" id="goApplyBtn">नया आवेदन भरें</button>' +
      '<button type="button" class="btn secondary" id="goStatusBtn">मेरी स्थिति देखें</button>' +
      '<button type="button" class="btn ghost" id="dynLogoutBtn">लॉगआउट</button>';
    document.getElementById("goApplyBtn").addEventListener("click", function () { gotoPage("apply"); });
    document.getElementById("goStatusBtn").addEventListener("click", function () { gotoPage("status"); });
    document.getElementById("dynLogoutBtn").addEventListener("click", doLogout);
    const sf = document.getElementById("statusForm");
    if (!sf.elements.statusMobile.value) sf.elements.statusMobile.value = s.mobile;
    if (!form.elements.mobile.value) form.elements.mobile.value = s.mobile;
  } else {
    info.hidden = true;
    info.textContent = "";
    navApply.hidden = false;
    navAdmin.hidden = true;
    navLogin.textContent = "अधिकारी/आवेदक लॉगिन";
  }
}

document.getElementById("sendOtpBtn").addEventListener("click", function () {
  const mobile = String(loginForm.elements.loginMobile.value || "").trim();
  if (!setErrIn(loginForm, "loginMobile", /^[6-9]\d{9}$/.test(mobile) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) return;
  activeOtp = String(Math.floor(100000 + Math.random() * 900000));
  document.getElementById("otpArea").hidden = false;
  document.getElementById("loginBtn").hidden = false;
  document.getElementById("otpShow").textContent = "सत्यापन कोड (OTP): " + activeOtp;
});

loginForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const mobile = String(loginForm.elements.loginMobile.value || "").trim();
  const otp = String(loginForm.elements.loginOtp.value || "").trim();
  if (!activeOtp) { showNotice("पहले OTP प्राप्त करें।"); return; }
  if (!setErrIn(loginForm, "loginOtp", otp === activeOtp ? "" : "अमान्य OTP।")) return;
  try { localStorage.setItem(SESSION_KEY, JSON.stringify({ role: "applicant", mobile: mobile, at: Date.now() })); } catch (err) {}
  activeOtp = "";
  document.getElementById("otpArea").hidden = true;
  document.getElementById("loginBtn").hidden = true;
  renderSession();
  showNotice("आवेदक लॉगिन सफल रहा।");
});

adminLoginForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const id = String(adminLoginForm.elements.officerId.value || "").trim();
  const pass = String(adminLoginForm.elements.officerPass.value || "").trim();
  let ok = true;
  if (!setErrIn(adminLoginForm, "officerId", id === OFFICER_ID ? "" : "सही Officer ID दर्ज करें।")) ok = false;
  if (!setErrIn(adminLoginForm, "officerPass", pass === OFFICER_PASS ? "" : "सही पासवर्ड दर्ज करें।")) ok = false;
  if (!ok) return;
  try { localStorage.setItem(SESSION_KEY, JSON.stringify({ role: "admin", officerId: id, at: Date.now() })); } catch (err) {}
  adminLoginForm.reset();
  renderSession();
  gotoPage("admin");
  showNotice("अधिकारी (Admin) लॉगिन सफल रहा।");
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
      if (Object.keys(data).some(function (k) { return k !== "_step" && k !== "decl" && k !== "applyMode" && String(data[k] || "").trim() !== ""; })) {
        document.getElementById("draftHint").hidden = false;
      }
    }
  } catch (e) {}
  syncApplyMode();
  syncMarital();
  syncEpic();
  renderSession();
  showStep(startStep);
  gotoPage(pageForHash(location.hash));
})();
