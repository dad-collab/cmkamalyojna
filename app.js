"use strict";

/* CM-KAMAL — उत्तर प्रदेश सरकार आधिकारिक पोर्टल */

const DRAFT_KEY = "cmkamal-upgov-draft";
const APPS_KEY = "cmkamal-upgov-applications";
const SESSION_KEY = "cmkamal-upgov-session";

const OFFICER_ID = "admin";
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
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Font size ---------- */
let fs = 16;
function applyFs() { document.documentElement.style.setProperty("--fs", fs + "px"); }
document.getElementById("fontPlus").addEventListener("click", () => { fs = Math.min(20, fs + 1); applyFs(); });
document.getElementById("fontMinus").addEventListener("click", () => { fs = Math.max(13, fs - 1); applyFs(); });
document.getElementById("fontReset").addEventListener("click", () => { fs = 16; applyFs(); });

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
  PAGES.forEach((p) => {
    const el = document.getElementById("page-" + p);
    if (el) el.hidden = p !== page;
  });
  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === page);
  });
  if (page !== "apply" || !isAdminSession()) hideNotice();
  if (page === "admin") renderAdmin();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (location.hash !== hashForPage(page)) history.replaceState(null, "", hashForPage(page));
}

document.querySelectorAll("[data-nav]").forEach((a) => {
  a.addEventListener("click", (e) => { e.preventDefault(); gotoPage(a.dataset.nav); });
});
document.querySelectorAll("[data-goto]").forEach((b) => {
  b.addEventListener("click", () => gotoPage(b.dataset.goto));
});

document.getElementById("homeSelfApplyBtn").addEventListener("click", () => {
  document.querySelector('input[name="applyMode"][value="self"]').checked = true;
  syncApplyMode();
  gotoPage("apply");
});
document.getElementById("homeAssistApplyBtn").addEventListener("click", () => {
  document.querySelector('input[name="applyMode"][value="assisted"]').checked = true;
  syncApplyMode();
  gotoPage("apply");
});

window.addEventListener("hashchange", () => {
  const page = pageForHash(location.hash);
  if (page !== currentPage) gotoPage(page);
});
(function footerAdminTap() {
  const note = document.getElementById("demoNote");
  if (!note) return;
  let taps = 0, lastTap = 0;
  note.addEventListener("click", () => {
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
document.querySelectorAll('input[name="applyMode"]').forEach((r) =>
  r.addEventListener("change", syncApplyMode));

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
    label.firstChild.textContent =
      choice === "form6" ? "फॉर्म-6 पंजीकरण संख्या * " : "EPIC नंबर * ";
  }
}
form.querySelectorAll('input[name="epicChoice"]').forEach((r) =>
  r.addEventListener("change", syncEpic));

/* ---------- Aadhaar e-KYC OTP ---------- */
let aadhaarOtpCode = "";
let aadhaarVerified = false;

document.getElementById("sendAadhaarOtpBtn").addEventListener("click", () => {
  if (!setErr("aadhaar", /^\d{12}$/.test(val("aadhaar")) ? "" : "12 अंकों का सही आधार नंबर दर्ज करें।")) return;
  if (!form.elements.aadhaarConsent.checked) {
    setErr("aadhaarConsent", "आधार e-KYC सहमति पर टिक करें।");
    return;
  }
  setErr("aadhaarConsent", "");
  aadhaarOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  document.getElementById("aadhaarOtpArea").hidden = false;
  document.getElementById("aadhaarOtpShow").textContent =
    "आधार सत्यापन OTP: " + aadhaarOtpCode + " — नीचे बॉक्स में दर्ज करें।";
  form.elements.aadhaarOtp.value = "";
});

document.getElementById("verifyAadhaarBtn").addEventListener("click", () => {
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
document.getElementById("sendApplyOtpBtn").addEventListener("click", () => {
  if (!setErr("mobile", /^[6-9]\d{9}$/.test(val("mobile")) ? "" : "10 अंकों का सही मोबाइल नंबर दर्ज करें।")) return;
  applyOtpCode = String(Math.floor(100000 + Math.random() * 900000));
  applyMobileVerified = true;
  document.getElementById("applyOtpArea").hidden = false;
  document.getElementById("applyOtpShow").textContent =
    "मोबाइल सत्यापन OTP: " + applyOtpCode + " — नीचे बॉक्स में दर्ज करें।";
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
  const check = (name, valid, msg) => { if (!setErr(name, valid ? "" : msg)) ok = false; };

  if (step === 1) {
    if (getApplyMode() === "assisted") {
      check("helperName", val("helperName").length >= 3, "सहायक का नाम दर्ज करें।");
      check("helperAadhaar", /^\d{12}$/.test(val("helperAadhaar")), "सहायक का 12 अंकों का आधार नंबर दर्ज करें।");
    } else {
      setErr("helperName", ""); setErr("helperAadhaar", "");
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
    check("decl", Array.from(decls).every((c) => c.checked), "सभी 8 स्व-घोषणाओं पर टिक करना आवश्यक है।");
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
  document.getElementById("progressFill").style.width = (currentStep / TOTAL_STEPS) * 100 + "%";
  document.getElementById("prevBtn").hidden = currentStep === 1;
  document.getElementById("nextBtn").hidden = currentStep === TOTAL_STEPS;
  document.getElementById("submitBtn").hidden = currentStep !== TOTAL_STEPS;
  if (currentStep === TOTAL_STEPS) { renderReview(); genCaptcha(); }
  hideNotice();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("nextBtn").addEventListener("click", () => {
  if (currentStep < TOTAL_STEPS && !validateStep(currentStep)) {
    showNotice("कुछ जानकारी अधूरी है — लाल रंग में दिख रहे खानों को पूरा करें।");
    return;
  }
  saveDraft(true);
  showStep(currentStep + 1);
});
document.getElementById("prevBtn").addEventListener("click", () => {
  saveDraft(true);
  showStep(currentStep - 1);
});

/* ---------- Draft ---------- */
function collect() {
  const data = {};
  new FormData(form).forEach((v, k) => { data[k] = v; });
  data.applyMode = getApplyMode();
  data.decl = Array.from(form.querySelectorAll('input[name="decl"]')).map((c) => c.checked);
  data._step = currentStep;
  return data;
}
function restore(data) {
  Object.keys(data).forEach((k) => {
    if (k === "decl" || k === "_step" || k === "applyMode") return;
    const f = form.elements[k];
    if (!f) return;
    if (f instanceof RadioNodeList) f.value = data[k];
    else f.value = data[k];
  });
  if (data.applyMode) {
    const r = document.querySelector('input[name="applyMode"][value="' + data.applyMode + '"]');
    if (r) r.checked = true;
  }
  if (Array.isArray(data.decl)) {
    form.querySelectorAll('input[name="decl"]').forEach((c, i) => { c.checked = !!data.decl[i]; });
  }
  syncApplyMode(); syncMarital(); syncEpic();
}
function saveDraft(silent) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(collect()));
    if (!silent) showNotice("ड्राफ्ट सुरक्षित हो गया है।");
    return true;
  } catch (e) { return false; }
}
document.getElementById("draftBtn").addEventListener("click", () => saveDraft(false));
form.addEventListener("input", () => saveDraft(true));
form.addEventListener("change", () => saveDraft(true));

document.getElementById("resetBtn").addEventListener("click", () => {
  form.reset();
  localStorage.removeItem(DRAFT_KEY);
  aadhaarVerified = false; aadhaarOtpCode = ""; applyMobileVerified = false; applyOtpCode = "";
  document.getElementById("aadhaarVerifiedBadge").hidden = true;
  document.getElementById("aadhaarOtpArea").hidden = true;
  document.getElementById("applyOtpArea").hidden = true;
  document.querySelectorAll(".err").forEach((e) => { e.textContent = ""; });
  document.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
  document.getElementById("draftHint").hidden = true;
  syncApplyMode(); syncMarital(); syncEpic(); showStep(1);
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
    ["वैवाहिक स्थिति", d.marital],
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
  document.getElementById("reviewBox").innerHTML =
    "<table class=\"review-table\">" +
    summaryRows(d).map(([k, v]) => "<tr><th>" + esc(k) + "</th><td>" + esc(v || "—") + "</td></tr>").join("") +
    "</table>";
}

function loadApps() {
  try { return JSON.parse(localStorage.getItem(APPS_KEY) || "[]"); } catch (e) { return []; }
}
function saveApps(apps) {
  try { localStorage.setItem(APP
