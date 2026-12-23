/*!
 * FindJob Now V34.0.0 — Smart Career Tokyo
 * Resume → Profile → Real Jobs → Apply → Track
 * Mobile-first PWA · iPhone / Safari optimized · Local-first
 */
(function () {
  "use strict";

  const APP_VERSION = "34.6.0";
  const STORAGE_KEY = "fj24_state";
  const CV_DB_NAME = "findjobnow-v31-files";
  const CV_DB_VERSION = 2;
  const CV_STORE = "documents";
  const SCHEMA_VERSION = 34;

  // ─── Storage helpers ───────────────────────────────────────────────
  const L = (k, d) => { try { const v = localStorage.getItem(k); return v != null ? JSON.parse(v) : d; } catch { return d; } };
  const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  // ─── Default application note (prompt-specified) ───────────────────
  const DEFAULT_NOTE = `Dear Hiring Manager,

I am writing to express my interest in any suitable job opportunities within your organization.

Please find my resume attached for your consideration. With over 30 years of professional experience, I would welcome the opportunity to contribute my skills, knowledge, and experience to your team.

I would be pleased to discuss any suitable opportunities and am available for an interview at your convenience.

Thank you for your time and consideration.

Best regards,
Rafat Kotaki`;

  // ─── State ─────────────────────────────────────────────────────────
  function defaultState() {
    return {
      version: APP_VERSION,
      lang: "en",
      view: "landing",
      flow: null,                 // "resume" | "noresume"
      schemaVersion: SCHEMA_VERSION,
      // V31 bilingual
      resumeEn: null,  // { name, mime, hash, uploadedAt, analyzedAt, status }
      resumeJp: null,
      profileEn: null,
      profileJp: null,
      analysisEn: null,
      analysisJp: null,
      comparison: null,
      activeProfileLang: "en", // en | jp
      resumeHash: null,
      resumeName: null,
      resumeMime: null,
      profile: null,              // master profile object
      applicationNote: DEFAULT_NOTE,
      goals: [],                  // legacy + expanded preferences
      preferences: {              // V26 preference engine
        fullTime: false, partTime: false, contract: false, temporary: false,
        freelance: false, remote: false, hybrid: false, onsite: false,
        executive: false, management: false, entryLevel: false, any: true
      },
      jobLevels: ["low", "medium", "high"], // V33: all levels default ON
      languageRequirement: "", // language preference for search
      noResumeStep: 1,
      searchEntryMode: null, // "easy" | "experience" — V30 guided search
      guidedStep: 1,
      difficulty: "any", // easy | basic | intermediate | management | executive | any
      workingHours: [], // morning afternoon evening night flexible weekends weekdays
      salaryMinHourly: 0,
      salaryMinMonthly: 0,
      experiencePreference: "any", // none | training | some | experienced | any
      applicationPreference: "either", // direct | agency | either | simple | resume_required | no_resume
      workAuthNote: "",
      jobDisplayMode: "group", // group | individual
      categories: [],             // tourism, hotel, ...
      locationFilters: [],        // Tokyo, Yokohama, Osaka, ...
      executiveMode: false,       // only when High selected & user opts in
      discoveryModes: ["travel", "foreign", "embassy", "government"], // Multi-select: travel | foreign | embassy | government
      jobs: [],
      bookmarks: [],
      tracker: {
        Saved: [], ReadyToApply: [], ApplicationStarted: [], Submitted: [],
        AwaitingConfirmation: [], Applied: [], Interview: [], Offer: [], Rejected: [], Archived: []
      },
      lastSearchSignature: "",    // invalidate stale results when filters change
      rawJobs: [],
      sourceHealth: {},           // V27: per-source result counts / status
      history: [],
      viewHistory: [],            // back-stack for persistent back arrow
      settings: {
        apifyToken: L("fj_apify_token", "") || "",
        theme: L("fj_theme", "system") || "system",
        textSize: L("fj_text_size", "normal") || "normal",
        seniorMode: L("fj_senior_mode", "0") === "1",
        excludeSales: String(L("fj_exclude_sales", "0")) === "1",
        excludeCoding: String(L("fj_exclude_coding", "0")) === "1",
        excludeTechSupport: String(L("fj_exclude_tech_support", "0")) === "1",
        excludeCustomerSupport: String(L("fj_exclude_customer_support", "0")) === "1",
        excludeRoutineService: String(L("fj_exclude_routine_service", "0")) === "1",
        accommodationFilter: false,
        overseasAssignment: false,
        internationalOnly: false
      },
      // V34 career interest checkmarks (multi-select)
      careerInterests: L("fj_career_interests", null) || [
        "travel_tourism", "inbound_tourism", "private_tours",
        "ai_product", "software_pm", "website_pwa_pm",
        "international_partnerships", "digital_marketing", "sns_marketing"
      ],
      companyPrefs: L("fj_company_prefs", null) || [
        "foreign_owned", "international", "foreign_friendly", "english_speaking"
      ],
      lastFetch: 0,
      currentJobId: null,
      analysisDone: false,
      packageReady: false,
      searchMode: "opportunities",
      searchChoice: null
    };
  }

  function migrate(raw) {
    if (!raw || typeof raw !== "object") return defaultState();
    const d = defaultState();
    // Preserve useful data from older versions where possible
    if (raw.profile) d.profile = raw.profile;
    if (raw.preferences) d.preferences = { ...d.preferences, ...raw.preferences };
    if (raw.locationFilters) d.locationFilters = raw.locationFilters;
    if (Array.isArray(raw.jobLevels) && raw.jobLevels.length) d.jobLevels = raw.jobLevels.filter(x => ["low","medium","high"].includes(x));
    if (raw.executiveMode != null) d.executiveMode = !!raw.executiveMode;
    if (Array.isArray(raw.discoveryModes)) d.discoveryModes = raw.discoveryModes;
    else if (raw.discoveryMode) d.discoveryModes = raw.discoveryMode === "all" ? ["travel","foreign","embassy","government"] : [raw.discoveryMode];
    if (Array.isArray(raw.viewHistory)) d.viewHistory = raw.viewHistory;
    if (raw.applicationNote || raw.masterNote) d.applicationNote = raw.applicationNote || raw.masterNote;
    if (raw.resumeHash) d.resumeHash = raw.resumeHash;
    if (raw.resumeName) d.resumeName = raw.resumeName;
    if (Array.isArray(raw.jobs)) d.jobs = raw.jobs;
    if (raw.tracker) d.tracker = { ...d.tracker, ...raw.tracker };
    if (Array.isArray(raw.bookmarks)) d.bookmarks = raw.bookmarks;
    if (raw.settings) d.settings = { ...d.settings, ...raw.settings };
    if (raw.lang) d.lang = raw.lang;
    // V32: carry the bilingual state across reloads (V31 rebuilt from defaults and dropped it)
    ["resumeEn", "resumeJp", "profileEn", "profileJp", "analysisEn", "analysisJp", "comparison"].forEach(k => {
      if (raw[k] && typeof raw[k] === "object") d[k] = raw[k];
    });
    if (["en", "jp", "combined"].includes(raw.activeProfileLang)) d.activeProfileLang = raw.activeProfileLang;
    if (raw.resumeMime) d.resumeMime = raw.resumeMime;
    if (raw.flow) d.flow = raw.flow;
    if (typeof raw.analysisDone === "boolean") d.analysisDone = raw.analysisDone;
    // Real stored schema version, so migrations actually run for older data
    d.schemaVersion = Number(raw.schemaVersion) || 0;
    // If we already have a profile, skip landing
    if (d.profile && (d.profile.fullName || d.profile.email)) {
      d.view = "home";
      d.packageReady = true;
    }
    return d;
  }

  let STATE = migrate(L(STORAGE_KEY, null));
  STATE.discoveryModes = Array.isArray(STATE.discoveryModes) ? STATE.discoveryModes : ["travel"];
  STATE.discoveryModes = STATE.discoveryModes.filter(x => ["travel","foreign","embassy","government"].includes(x));
  
  function migrateToV31() {
    if ((STATE.schemaVersion || 0) >= 31) return;
    // Legacy single profile → English profile
    if (STATE.profile && !STATE.profileEn) {
      STATE.profileEn = { ...STATE.profile, _lang: "en" };
    }
    if (STATE.resumeHash && !STATE.resumeEn) {
      STATE.resumeEn = {
        name: STATE.resumeName || "resume",
        mime: STATE.resumeMime || "",
        hash: STATE.resumeHash,
        uploadedAt: null,
        analyzedAt: STATE.analysisDone ? new Date().toISOString() : null,
        status: STATE.analysisDone ? "analyzed" : "uploaded"
      };
    }
    if (!STATE.profile && STATE.profileEn) STATE.profile = STATE.profileEn;
    STATE.schemaVersion = 31;
    persist();
  }
  migrateToV31();

  function migrateToV32() {
    if ((STATE.schemaVersion || 0) >= 32) return;
    ["resumeEn", "resumeJp", "profileEn", "profileJp", "analysisEn", "analysisJp", "comparison"].forEach(k => {
      if (STATE[k] === undefined) STATE[k] = null;
    });
    if (!STATE.activeProfileLang) STATE.activeProfileLang = "en";
    // Data saved by V31 builds may hold only the legacy single profile/resume: treat it as English
    if (STATE.profile && !STATE.profileEn && !STATE.profileJp) {
      STATE.profileEn = normalizeProfile({ ...STATE.profile, _lang: "en" });
    }
    if (STATE.resumeHash && !STATE.resumeEn && !STATE.resumeJp) {
      STATE.resumeEn = {
        name: STATE.resumeName || "resume",
        mime: STATE.resumeMime || "",
        hash: STATE.resumeHash,
        uploadedAt: null,
        analyzedAt: STATE.profileEn ? new Date().toISOString() : null,
        status: STATE.profileEn ? "analyzed" : "uploaded"
      };
    }
    if (STATE.profileEn) STATE.profileEn = normalizeProfile(STATE.profileEn);
    if (STATE.profileJp) STATE.profileJp = normalizeProfile(STATE.profileJp);
    STATE.schemaVersion = 32;
    persist();
  }
  migrateToV32();
  function migrateToV33() {
    if ((STATE.schemaVersion || 0) >= 33) return;
    STATE.settings = STATE.settings || {};
    const s = STATE.settings;
    if (s.theme == null) s.theme = L("fj_theme", "system") || "system";
    if (s.textSize == null) s.textSize = L("fj_text_size", "normal") || "normal";
    if (s.seniorMode == null) s.seniorMode = L("fj_senior_mode", "0") === "1";
    if (s.excludeSales == null) s.excludeSales = String(L("fj_exclude_sales", "0")) === "1";
    if (s.excludeCoding == null) s.excludeCoding = String(L("fj_exclude_coding", "0")) === "1";
    if (s.accommodationFilter == null) s.accommodationFilter = false;
    if (s.overseasAssignment == null) s.overseasAssignment = false;
    if (s.internationalOnly == null) s.internationalOnly = false;
    if (!Array.isArray(STATE.jobLevels) || !STATE.jobLevels.length) STATE.jobLevels = ["low", "medium", "high"];
    STATE.schemaVersion = 33;
  }
  migrateToV33();
  function migrateToV34() {
    if ((STATE.schemaVersion || 0) >= 34) return;
    STATE.settings = STATE.settings || {};
    const s = STATE.settings;
    if (s.excludeTechSupport == null) s.excludeTechSupport = false;
    if (s.excludeCustomerSupport == null) s.excludeCustomerSupport = false;
    if (s.excludeRoutineService == null) s.excludeRoutineService = false;
    if (!Array.isArray(STATE.careerInterests) || !STATE.careerInterests.length) {
      STATE.careerInterests = [
        "travel_tourism", "inbound_tourism", "private_tours",
        "ai_product", "software_pm", "website_pwa_pm",
        "international_partnerships", "digital_marketing", "sns_marketing"
      ];
    }
    if (!Array.isArray(STATE.companyPrefs) || !STATE.companyPrefs.length) {
      STATE.companyPrefs = ["foreign_owned", "international", "foreign_friendly", "english_speaking"];
    }
    STATE.schemaVersion = 34;
  }
  migrateToV34();
  // A page closed mid-analysis must not stay "analyzing" forever
  [STATE.resumeEn, STATE.resumeJp].forEach(m => { if (m && m.status === "analyzing") m.status = "uploaded"; });
  rebuildCombinedProfile();

  STATE.jobLevels = Array.isArray(STATE.jobLevels) && STATE.jobLevels.length
    ? STATE.jobLevels.filter(x => ["low","medium","high"].includes(x))
    : ["low", "medium"];
  // V26: never force executive mode when user selected only low/medium
  function syncExecutiveModeFromLevels() {
    const levels = STATE.jobLevels || [];
    if (!levels.includes("high") && levels.length) STATE.executiveMode = false;
  }
  syncExecutiveModeFromLevels();
  function persist() { // trimmed copy keeps browser storage within quota
    W(STORAGE_KEY, { ...STATE, rawJobs: (STATE.rawJobs || []).slice(0, 500).map(j => ({ ...j, description: String(j.description || "").slice(0, 500) })) });
  }
  function navigate(view, opts = {}) {
    if (!opts.replace && STATE.view && STATE.view !== view) {
      STATE.viewHistory = STATE.viewHistory || [];
      STATE.viewHistory.push(STATE.view);
      if (STATE.viewHistory.length > 30) STATE.viewHistory.shift();
    }
    STATE.view = view;
    persist();
    render();
  }
  function goBack() {
    const hist = STATE.viewHistory || [];
    if (hist.length) {
      STATE.view = hist.pop();
      persist();
      render();
      return;
    }
    // Fallback hierarchy
    if (STATE.view === "websites" || STATE.view === "preferences" || STATE.view === "jobs" || STATE.view === "apply") {
      navigate("home", { replace: true });
    } else if (STATE.view === "profile" || STATE.view === "tracker") {
      navigate(STATE.profile ? "home" : "landing", { replace: true });
    } else {
      navigate(STATE.profile ? "home" : "landing", { replace: true });
    }
  }


  // ─── i18n ──────────────────────────────────────────────────────────
  function tx(en, jp) { return STATE.lang === "jp" ? (jp || en) : en; }

  function applyThemeAndAccessibility() {
    const s = STATE.settings || {};
    const theme = s.theme || "system";
    const root = document.documentElement;
    root.classList.remove("theme-light", "theme-dark", "senior-mode", "text-normal", "text-large", "text-xlarge");
    let resolved = theme;
    if (theme === "system") {
      resolved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
    }
    root.classList.add(resolved === "light" ? "theme-light" : "theme-dark");
    root.classList.add("text-" + (s.textSize || "normal"));
    if (s.seniorMode) root.classList.add("senior-mode");
    try {
      localStorage.setItem("fj_theme", theme);
      localStorage.setItem("fj_text_size", s.textSize || "normal");
      localStorage.setItem("fj_senior_mode", s.seniorMode ? "1" : "0");
      localStorage.setItem("fj_exclude_sales", s.excludeSales === false ? "0" : "1");
      localStorage.setItem("fj_exclude_coding", s.excludeCoding === false ? "0" : "1");
    } catch (_) {}
  }

  function renderSettingsPanel() {
    const s = STATE.settings || {};
    const theme = s.theme || "system";
    const textSize = s.textSize || "normal";
    return `<div class="screen-enter settings-panel">
      <h2>${tx("Settings", "設定")}</h2>
      <section class="card"><h3>${tx("Theme", "テーマ")}</h3>
        <div class="btn-row">
          <button type="button" class="chip ${theme==="light"?"active":""}" data-set-theme="light">${tx("Light", "ライト")}</button>
          <button type="button" class="chip ${theme==="dark"?"active":""}" data-set-theme="dark">${tx("Dark", "ダーク")}</button>
          <button type="button" class="chip ${theme==="system"?"active":""}" data-set-theme="system">${tx("Follow Device", "端末に合わせる")}</button>
        </div></section>
      <section class="card"><h3>${tx("Text size", "文字サイズ")}</h3>
        <div class="btn-row">
          <button type="button" class="chip ${textSize==="normal"?"active":""}" data-set-text="normal">${tx("Normal", "標準")}</button>
          <button type="button" class="chip ${textSize==="large"?"active":""}" data-set-text="large">${tx("Large", "大")}</button>
          <button type="button" class="chip ${textSize==="xlarge"?"active":""}" data-set-text="xlarge">${tx("Extra Large", "特大")}</button>
        </div></section>
      <section class="card"><h3>${tx("Senior Mode", "見やすい表示")}</h3>
        <label class="switch-row"><input type="checkbox" id="chkSeniorMode" ${s.seniorMode?"checked":""}>
          <span>${tx("Larger text, buttons, spacing, simpler navigation", "文字・ボタン・余白を大きく、操作をシンプルに")}</span></label>
      </section>
      <section class="card"><h3>${tx("Unwanted jobs (default ON)", "除外する職種（初期オン）")}</h3>
        <label class="switch-row"><input type="checkbox" id="chkExcludeSales" ${s.excludeSales!==false?"checked":""}>
          <span>${tx("Exclude Sales", "営業を除外")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeCoding" ${s.excludeCoding!==false?"checked":""}>
          <span>${tx("Exclude Programming / Coding", "プログラミング・コーディングを除外")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeTechSupport" ${s.excludeTechSupport!==false?"checked":""}>
          <span>${tx("Exclude Technical Support", "テクニカルサポートを除外")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeCustomerSupport" ${s.excludeCustomerSupport!==false?"checked":""}>
          <span>${tx("Exclude Customer Support", "カスタマーサポートを除外")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeRoutineService" ${s.excludeRoutineService!==false?"checked":""}>
          <span>${tx("Exclude Routine Service Positions", "単純サービス職を除外")}</span></label>
      </section>
      <section class="card"><h3>${tx("Extra filters", "追加フィルター")}</h3>
        <label class="switch-row"><input type="checkbox" id="chkAccommodation" ${s.accommodationFilter?"checked":""}>
          <span>${tx("Accommodation / housing allowance", "社宅・寮・住宅手当")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkOverseas" ${s.overseasAssignment?"checked":""}>
          <span>${tx("Overseas assignment interest", "海外赴任に関心")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkInternational" ${s.internationalOnly?"checked":""}>
          <span>${tx("International / foreign-friendly employers", "外資・国際企業")}</span></label>
      </section>
      <div class="btn-row"><button type="button" class="btn primary" id="btnSettingsDone">${tx("Done", "完了")}</button></div>
    </div>`;
  }

  function setLang(lang) {
    STATE.lang = lang === "jp" ? "jp" : "en";
    document.getElementById("btnEn")?.classList.toggle("active", STATE.lang === "en");
    document.getElementById("btnJp")?.classList.toggle("active", STATE.lang === "jp");
    document.getElementById("btnEn")?.setAttribute("aria-pressed", STATE.lang === "en");
    document.getElementById("btnJp")?.setAttribute("aria-pressed", STATE.lang === "jp");
    persist();
    render();
  }

  // ─── Toast ─────────────────────────────────────────────────────────
  let toastTimer;
  function say(msg, sec = 2.5) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), sec * 1000);
  }

  // ─── SHA-256 for resume memory ─────────────────────────────────────
  async function sha256(buffer) {
    const hash = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  // ─── IndexedDB resume storage ──────────────────────────────────────
  function openCVDatabase() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(CV_DB_NAME, CV_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CV_STORE)) db.createObjectStore(CV_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function storeResumeFile(file, hash, langKey) {
    const key = langKey === "jp" ? "resume_jp" : (langKey === "en" ? "resume_en" : "resume");
    const db = await openCVDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CV_STORE, "readwrite");
      const rec = { blob: file, name: file.name, mime: file.type, hash, ts: Date.now(), lang: langKey || "legacy" };
      tx.objectStore(CV_STORE).put(rec, key);
      if (langKey === "en" || !langKey) tx.objectStore(CV_STORE).put(rec, "resume");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function readStoredResume(langKey) {
    try {
      const key = langKey === "jp" ? "resume_jp" : (langKey === "en" ? "resume_en" : "resume");
      const db = await openCVDatabase();
      return new Promise((resolve) => {
        const tx = db.transaction(CV_STORE, "readonly");
        const req = tx.objectStore(CV_STORE).get(key);
        req.onsuccess = () => {
          if (req.result) return resolve(req.result);
          if (langKey === "en" || !langKey) {
            const r2 = tx.objectStore(CV_STORE).get("resume");
            r2.onsuccess = () => resolve(r2.result || null);
            r2.onerror = () => resolve(null);
          } else resolve(null);
        };
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  }

  async function deleteStoredResume(langKey) {
    try {
      const db = await openCVDatabase();
      await new Promise((resolve) => {
        const tx = db.transaction(CV_STORE, "readwrite");
        if (langKey === "jp") tx.objectStore(CV_STORE).delete("resume_jp");
        else if (langKey === "en") {
          tx.objectStore(CV_STORE).delete("resume_en");
          tx.objectStore(CV_STORE).delete("resume");
        } else {
          ["resume", "resume_en", "resume_jp"].forEach(k => tx.objectStore(CV_STORE).delete(k));
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      });
    } catch {}
  }

  // ─── Real resume text extraction (PDF.js + Mammoth, lazy-loaded) ──
  const LIB_URLS = {
    pdf: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
    mammoth: "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.9.0/mammoth.browser.min.js",
    zip: "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"
  };
  const LIB_PROMISES = {};
  function loadLibrary(key, src) {
    if (LIB_PROMISES[key]) return LIB_PROMISES[key];
    LIB_PROMISES[key] = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-fj-lib="${key}"]`);
      if (existing) {
        if (existing.dataset.loaded === "yes") return resolve();
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.dataset.fjLib = key;
      script.onload = () => { script.dataset.loaded = "yes"; resolve(); };
      script.onerror = () => { delete LIB_PROMISES[key]; reject(new Error(key + " library failed to load")); };
      document.head.appendChild(script);
    });
    return LIB_PROMISES[key];
  }

  async function extractPdfText(file) {
    await loadLibrary("pdf", LIB_URLS.pdf);
    if (!window.pdfjsLib) throw new Error("PDF parser unavailable");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages = [];
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      const items = (content.items || []).filter(it => (it.str || "").trim());
      const yOf = it => (it.transform && it.transform[5]) || 0;
      const xOf = it => (it.transform && it.transform[4]) || 0;
      const sorted = items.slice().sort((a, b) => {
        const dy = yOf(b) - yOf(a);
        if (Math.abs(dy) > 2) return dy;
        return xOf(a) - xOf(b);
      });
      const lines = [];
      let curY = null, cur = [];
      sorted.forEach(it => {
        const y = yOf(it);
        if (curY == null || Math.abs(y - curY) < 3.5) {
          cur.push(it.str);
          if (curY == null) curY = y;
        } else {
          if (cur.length) lines.push(cur.join(" ").replace(/\s+/g, " ").trim());
          cur = [it.str];
          curY = y;
        }
      });
      if (cur.length) lines.push(cur.join(" ").replace(/\s+/g, " ").trim());
      pages.push(lines.join("\n"));
    }
    const text = pages.join("\n\n");
    if (!text.trim()) {
      const err = new Error("No selectable PDF text found. This may be a scanned image PDF. Please upload a text PDF, DOCX, or TXT.");
      err.code = "SCANNED_PDF";
      throw err;
    }
    return text;
  }

  async function extractDocxText(file) {
    await loadLibrary("mammoth", LIB_URLS.mammoth);
    if (!window.mammoth) throw new Error("DOCX parser unavailable");
    const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return (result.value || "").trim();
  }

  async function extractTextFromFile(file) {
    const name = (file.name || "").toLowerCase();
    if (name.endsWith(".txt") || (file.type || "").includes("text")) return await file.text();
    if (name.endsWith(".pdf") || file.type === "application/pdf") return await extractPdfText(file);
    if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) return await extractDocxText(file);
    if (name.endsWith(".doc") || file.type === "application/msword")
      throw new Error("Legacy .doc files are not supported. Please save as .docx or PDF.");
    throw new Error("Unsupported file type. Upload PDF, DOCX, or TXT.");
  }

  // ─── V29 Phase 4: structured resume analysis (local, no invented facts) ──
  function extractEmail(text) {
    const m = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
    return m ? m[0] : "";
  }
  function extractPhone(text) {
    const patterns = [
      /(?:\+?\d{1,3}[\s\-]?)?(?:\(?\d{2,4}\)?[\s\-]?)?\d{3,4}[\s\-]?\d{3,4}[\s\-]?\d{0,4}/,
      /0\d{1,4}[\-\s]?\d{1,4}[\-\s]?\d{3,4}/
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[0].replace(/\D/g, "").length >= 9) return m[0].trim();
    }
    return "";
  }
  function extractName(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (const l of lines.slice(0, 12)) {
      if (l.length < 3 || l.length > 60) continue;
      if (/@/.test(l) || /\d{5,}/.test(l)) continue;
      if (/resume|curriculum|cv\b|profile|objective|summary|experience|education|skills|contact/i.test(l)) continue;
      if (/^[A-Z][a-zA-Z'\-]+(?:\s+[A-Z][a-zA-Z'\-]+){1,4}$/.test(l)) return l;
      if (/^[A-Za-z][A-Za-z\s\-'.]{2,50}$/.test(l) && l.split(/\s+/).length <= 5) return l;
      if (/^[\u3040-\u30ff\u4e00-\u9faf\u3400-\u4dbf\s]{2,20}$/.test(l)) return l;
    }
    const m = text.match(/(?:full\s*)?name\s*[:：]\s*([^\n]{3,50})/i);
    return m ? m[1].trim() : "";
  }
  function extractAddress(text) {
    const m = text.match(/(?:address|住所|location|所在地)\s*[:：]\s*([^\n]{5,120})/i);
    if (m) return m[1].trim();
    const jp = text.match(/〒?\s*\d{3}-?\d{4}[^\n]{0,80}/);
    return jp ? jp[0].trim() : "";
  }
  function extractLinkedIn(text) {
    const m = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_%]+\/?/i)
      || text.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i);
    return m ? (m[0].startsWith("http") ? m[0] : "https://" + m[0]) : "";
  }
  function extractWebsite(text) {
    const m = text.match(/(?:website|portfolio|site)\s*[:：]\s*(https?:\/\/[^\s]+)/i);
    if (m) return m[1].trim();
    const urls = text.match(/https?:\/\/(?!linkedin\.com)[a-zA-Z0-9.\-]+\.[a-z]{2,}[^\s]*/gi) || [];
    return urls[0] || "";
  }

  /** Languages only when explicitly mentioned — do NOT assume from resume language. */
  function detectLanguagesStructured(text) {
    const found = [];
    const rules = [
      { re: /arabic|عربي|العربية/i, name: "Arabic" },
      { re: /english|英語|英文/i, name: "English" },
      { re: /japanese|日本語|nihongo/i, name: "Japanese" },
      { re: /chinese|mandarin|中文|中国語/i, name: "Chinese" },
      { re: /korean|한국어|韓国語/i, name: "Korean" },
      { re: /spanish|español|スペイン語/i, name: "Spanish" },
      { re: /french|français|フランス語/i, name: "French" },
      { re: /german|deutsch|ドイツ語/i, name: "German" },
      { re: /portuguese|ポルトガル語/i, name: "Portuguese" },
      { re: /russian|ロシア語/i, name: "Russian" }
    ];
    rules.forEach(({ re, name }) => { if (re.test(text)) found.push(name); });
    const jlpt = [];
    ["N1", "N2", "N3", "N4", "N5"].forEach(n => {
      if (new RegExp("JLPT\\s*" + n + "|日本語能力試験\\s*" + n, "i").test(text)) jlpt.push("JLPT " + n);
    });
    return { languages: found, jlpt };
  }

  function extractSkillsStructured(text) {
    const skills = new Set();
    const keywords = [
      "management", "leadership", "sales", "marketing", "customer service", "hospitality",
      "tourism", "travel", "hotel", "restaurant", "retail", "logistics", "warehouse",
      "excel", "powerpoint", "word", "crm", "sap", "project management", "negotiation",
      "communication", "teamwork", "budget", "operations", "hr", "recruitment",
      "javascript", "python", "sql", "analysis", "planning", "strategy", "training",
      "accounting", "inventory", "pos", "kitchen", "front desk", "concierge",
      "tour guide", "reservation", "ms office", "google workspace"
    ];
    const lower = text.toLowerCase();
    keywords.forEach(k => {
      if (lower.includes(k)) skills.add(k.replace(/\b\w/g, c => c.toUpperCase()));
    });
    const sec = text.match(/(?:skills|skill set|技術|スキル|得意分野)\s*[:：]?\s*([\s\S]{0,800}?)(?=\n\s*(?:experience|education|employment|work history|職歴|学歴|certification)|\n{2,}|$)/i);
    if (sec) {
      sec[1].split(/[,;|•·・\n]/).map(s => s.trim()).filter(s => s.length > 1 && s.length < 40).slice(0, 20)
        .forEach(s => { if (!/^(and|or|the|with)$/i.test(s)) skills.add(s); });
    }
    return Array.from(skills).slice(0, 30);
  }

  function estimateYears(text) {
    let m = text.match(/(\d{1,2})\+\s*(?:years?|yrs?)/i);
    if (m) return parseInt(m[1], 10);
    m = text.match(/(?:over|more than|above)\s+(\d{1,2})\s*(?:years?|yrs?)/i);
    if (m) return parseInt(m[1], 10);
    m = text.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp|professional)/i);
    if (m) return parseInt(m[1], 10);
    m = text.match(/(\d{1,2})\s*(?:years?|yrs?)\s*(?:experience|exp)/i);
    if (m) return parseInt(m[1], 10);
    const rangeYears = [];
    const re = /((?:19|20)\d{2})\s*[\-–—to]+\s*((?:19|20)\d{2}|present|current|now|現在)/gi;
    let r;
    while ((r = re.exec(text)) !== null) {
      const a = parseInt(r[1], 10);
      const b = /present|current|now|現在/i.test(r[2]) ? new Date().getFullYear() : parseInt(r[2], 10);
      if (b >= a && b - a <= 40) rangeYears.push(b - a);
    }
    if (rangeYears.length >= 2) return Math.min(45, rangeYears.reduce((s, x) => s + x, 0));
    return 0;
  }

  function isExecutiveTitle(text) {
    return /managing director|general manager|\bgm\b|founder|owner|president|\bceo\b|\bcoo\b|\bcfo\b|\bcto\b|\bvp\b|vice president|executive director|chief executive|board member/i.test(text);
  }
  function detectSeniority(text, yrs) {
    if (isExecutiveTitle(text)) return "Executive";
    if (/executive/i.test(text) && yrs >= 10) return "Executive";
    if (/manager|director|head of|lead |senior /i.test(text) || yrs >= 8) return "Management";
    if (yrs >= 3) return "Mid-level";
    if (yrs > 0) return "Entry / Junior";
    return "";
  }
  function detectIndustryFlags(text) {
    const travel = /travel|tourism|tour|airline|hotel|hospitality|resort|cruise|inbound|outbound|ota\b|online travel|travel agency|旅行|観光|ホテル|航空/i.test(text);
    const tourism = /tourism|tour|inbound|outbound|観光|ツアー/i.test(text) || travel;
    const hospitality = /hospitality|hotel|restaurant|fnb|f&b|front desk|concierge|resort|guest services|旅行会社|hotel operations|飲食|宿泊|接客/i.test(text) || travel;
    const technology = /software|developer|engineer|python|javascript|cloud|devops|saas|api\b|エンジニア|開発/i.test(text);
    return { travel, tourism, hospitality, technology };
  }

  function extractWorkHistoryEntries(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const entries = [];
    let start = -1, end = lines.length;
    for (let i = 0; i < lines.length; i++) {
      if (/^(work history|employment|professional experience|experience|職歴|職務経歴|実務経験)\b/i.test(lines[i]) && lines[i].length < 60) {
        start = i + 1; break;
      }
    }
    if (start < 0) start = 0;
    for (let i = start; i < lines.length; i++) {
      if (/^(education|academic|qualifications|skills|certifications|languages|references|学歴|資格|スキル|語学)\b/i.test(lines[i]) && lines[i].length < 50) {
        end = i; break;
      }
    }
    const block = lines.slice(start, end).filter(Boolean);
    const dateRe = /((?:19|20)\d{2})\s*[\-–—to]+\s*((?:19|20)\d{2}|present|current|now|現在)/i;
    let cur = null;
    const flush = () => { if (cur && (cur.title || cur.company || cur.bullets.length || cur.raw)) entries.push(cur); };
    block.forEach(line => {
      const dm = line.match(dateRe);
      const titleAt = line.match(/^(.{3,60}?)\s+(?:at|@|–|-|—)\s+(.{3,60})$/i);
      const companyTitle = line.match(/^([A-Z][A-Za-z0-9&.\s'\-]{2,40})\s*[|\-–—]\s*(.{3,50})$/);
      const looksHeader = dm || titleAt || companyTitle ||
        (/^[A-Z][\w\s&\-\/,.]{2,50}$/.test(line) && line.length < 70 && !/^[•·\-\*]/.test(line));
      if (dm || titleAt || companyTitle || (looksHeader && line.length < 100 && !/^[•·\-\*]/.test(line) && !/responsible|managed|worked/i.test(line))) {
        flush();
        cur = { title: "", company: "", dates: dm ? dm[0] : "", bullets: [], raw: line };
        if (titleAt) { cur.title = titleAt[1].trim(); cur.company = titleAt[2].trim(); }
        else if (companyTitle) { cur.company = companyTitle[1].trim(); cur.title = companyTitle[2].trim(); }
        else if (!dm) { cur.title = line; }
        else {
          const rest = line.replace(dateRe, "").replace(/[|\-–—]/g, " ").trim();
          if (rest.length > 2) cur.title = rest;
          cur.dates = dm[0];
        }
      } else if (cur) {
        if (/^[•·\-\*]/.test(line) || line.length > 25) cur.bullets.push(line.replace(/^[•·\-\*]\s*/, ""));
        else if (!cur.company && line.length < 60) cur.company = line;
      }
    });
    flush();
    if (!entries.length && block.length) {
      return [{ title: "", company: "", dates: "", bullets: [], raw: block.join("\n").slice(0, 6000), fullText: block.join("\n").slice(0, 6000) }];
    }
    return entries.slice(0, 30);
  }

  function formatWorkHistory(entries) {
    if (!entries || !entries.length) return "";
    return entries.map(e => {
      if (e.fullText) return e.fullText;
      const head = [e.title, e.company, e.dates].filter(Boolean).join(" · ");
      const bullets = (e.bullets || []).slice(0, 12).map(b => "• " + b).join("\n");
      return [head || e.raw, bullets].filter(Boolean).join("\n");
    }).join("\n\n");
  }

  function extractEducation(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let start = -1, end = lines.length;
    for (let i = 0; i < lines.length; i++) {
      if (/^(education|academic|qualifications|学歴|教育)\b/i.test(lines[i]) && lines[i].length < 40) {
        start = i + 1; break;
      }
    }
    if (start < 0) {
      const deg = text.match(/(?:Bachelor|Master|MBA|PhD|B\.?Sc|M\.?Sc|B\.?A\.|M\.?A\.|Associate|Diploma|学士|修士|博士|大学)[^\n]{0,80}/gi);
      return deg ? deg.slice(0, 8).join("\n") : "";
    }
    for (let i = start; i < lines.length; i++) {
      if (/^(experience|employment|work history|skills|certifications|職歴|スキル|資格)\b/i.test(lines[i]) && lines[i].length < 40) {
        end = i; break;
      }
    }
    return lines.slice(start, end).join("\n").slice(0, 2000);
  }

  function extractCertifications(text) {
    const certs = [];
    const jlpt = text.match(/JLPT\s*N[1-5]|日本語能力試験\s*N[1-5]/gi);
    if (jlpt) jlpt.forEach(x => certs.push(x.trim()));
    const sec = text.match(/(?:certifications?|licen[cs]es?|資格|認定)\s*[:：]?\s*([\s\S]{0,600}?)(?=\n\s*(?:experience|education|skills|languages|references|職歴|学歴|スキル)|\n{2,}|$)/i);
    if (sec) {
      sec[1].split(/[,;\n•·・]/).map(s => s.trim()).filter(s => s.length > 2 && s.length < 80).slice(0, 15)
        .forEach(s => certs.push(s));
    }
    const known = text.match(/\b(?:PMP|CPA|AWS|Azure|TOEIC\s*\d*|TOEFL|IELTS|First Aid|ServSafe|Food Hygiene|食品衛生)\b[^\n,]{0,20}/gi);
    if (known) known.forEach(k => certs.push(k.trim()));
    return [...new Set(certs)].slice(0, 20);
  }

  function extractVisa(text) {
    if (/permanent resident|永住者|永住/i.test(text)) return "Permanent resident";
    if (/spouse visa|配偶者/i.test(text)) return "Spouse visa";
    if (/specified skilled|特定技能/i.test(text)) return "Specified Skilled";
    if (/engineer.?humanities|技術・人文知識/i.test(text)) return "Engineer/Humanities";
    if (/work visa|就労ビザ|working visa/i.test(text)) return "Work visa";
    if (/student visa|留学/i.test(text)) return "Student visa";
    return "";
  }

  function extractLocation(text) {
    if (/tokyo|東京/i.test(text)) return "Tokyo";
    if (/osaka|大阪/i.test(text)) return "Osaka";
    if (/yokohama|横浜/i.test(text)) return "Yokohama";
    if (/kyoto|京都/i.test(text)) return "Kyoto";
    if (/nagoya|名古屋/i.test(text)) return "Nagoya";
    if (/fukuoka|福岡/i.test(text)) return "Fukuoka";
    const m = text.match(/(?:based in|location|current city|居住地|現住所)[:：]?\s*([A-Za-z\u3040-\u30ff\u4e00-\u9faf\s]{2,40})/i);
    return m ? m[1].trim() : "";
  }

  function fieldStatus(value) {
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) return "missing";
    if (typeof value === "number" && value === 0) return "missing";
    return "ok";
  }

  // V26 job-level classifiers
  const LEVEL_PATTERNS = {
    high: /\b(director|general manager|country manager|managing director|vice president|\bvp\b|head of|chief |c-level|executive advisor|regional manager|operations director|business development director|strategic partnerships|president|ceo|coo|cfo)\b/i,
    medium: /\b(supervisor|team leader|coordinator|consultant|account executive|business development executive|assistant manager|office manager|operations specialist|senior |lead |manager\b|customer success)\b/i,
    low: /\b(assistant|staff|receptionist|front.?desk|customer service|hotel staff|reservation agent|retail|warehouse|delivery|data entry|administrative assistant|part.?time|アルバイト|パート|entry.?level|junior|trainee|intern|crew|support|clerk|cashier|bell|housekeep|restaurant staff|sales assistant|tourism assistant|travel assistant|general support|未経験)\b/i
  };

  function classifyJobLevel(job) {
    // V28: classify from the TITLE only; description keywords never decide the level
    const title = String(job.title || "");
    if (/assistant (general )?manager|assistant director|deputy manager|sales executive|account executive|customer (support|service|success) (manager|lead)|customer success/i.test(title)) return "medium";
    if (/\b(managing director|general manager|country manager|regional (director|manager)|director|vice president|vp|head of|chief|ceo|coo|cfo|cto|executive advisor|president)\b/i.test(title)) return "high";
    if (LEVEL_PATTERNS.medium.test(title)) return "medium";
    if (LEVEL_PATTERNS.low.test(title)) return "low";
    return "unclassified";
  }

  function selectedJobLevels() {
    const levels = (STATE.jobLevels || []).filter(x => ["low","medium","high"].includes(x));
    return levels.length ? levels : ["low", "medium", "high"];
  }

  function generateRecommendedJobTitles(text, flags, years, seniority) {
    // V26: titles follow selected job levels — never force director/GM list
    const levels = selectedJobLevels();
    const titles = new Set();
    const isTravel = flags.travel || flags.tourism || flags.hospitality ||
      /ota|airline|hotel|hospitality|tourism|travel|inbound|outbound/i.test(text || "");
    const cats = STATE.categories || [];

    const LOW = [
      "Hotel Staff", "Front Desk Staff", "Receptionist", "Customer Service Representative",
      "Travel Assistant", "Tourism Assistant", "Reservation Agent", "Sales Assistant",
      "Retail Assistant", "Restaurant Staff", "Office Assistant", "Administrative Assistant",
      "General Assistant", "Data Entry", "Warehouse Staff", "Part-time Staff",
      "Hotel スタッフ", "フロントスタッフ", "受付", "カスタマーサポート", "旅行アシスタント",
      "予約係", "販売スタッフ", "事務アシスタント", "アルバイト", "未経験歓迎"
    ];
    const MED = [
      "Travel Consultant", "Senior Travel Consultant", "Operations Coordinator",
      "Business Development Executive", "Account Executive", "Sales Coordinator",
      "Reservation Supervisor", "Hotel Supervisor", "Assistant Manager", "Office Manager",
      "Customer Success Specialist", "Team Leader", "Operations Specialist",
      "Travel Coordinator", "Tourism Coordinator"
    ];
    const HIGH = [
      "Travel Operations Director", "General Manager", "Country Manager",
      "Business Development Director", "Operations Director", "Regional Manager",
      "Managing Director", "Head of Partnerships", "Strategic Partnerships Director",
      "Hotel General Manager", "Senior Consultant", "Executive Advisor"
    ];

    if (levels.includes("low")) LOW.forEach(t => titles.add(t));
    if (levels.includes("medium")) MED.forEach(t => titles.add(t));
    if (levels.includes("high")) HIGH.forEach(t => titles.add(t));

    // Category-specific boosts (still respect level)
    if (cats.some(c => /hotel|hospitality/i.test(c))) {
      if (levels.includes("low")) ["Hotel Staff", "Front Desk Staff", "Housekeeping Staff"].forEach(t => titles.add(t));
      if (levels.includes("medium")) ["Hotel Supervisor", "Assistant Hotel Manager"].forEach(t => titles.add(t));
      if (levels.includes("high")) ["Hotel General Manager", "Hospitality Director"].forEach(t => titles.add(t));
    }
    if (cats.some(c => /travel|tourism/i.test(c)) || isTravel) {
      if (levels.includes("low")) ["Travel Assistant", "Tourism Assistant", "Reservation Agent"].forEach(t => titles.add(t));
      if (levels.includes("medium")) ["Travel Consultant", "Tour Operations Coordinator"].forEach(t => titles.add(t));
    }
    if (cats.some(c => /retail|warehouse|logistics/i.test(c))) {
      if (levels.includes("low")) ["Retail Assistant", "Warehouse Staff", "Delivery Support"].forEach(t => titles.add(t));
    }
    if (cats.some(c => /restaurant|飲食/i.test(c))) {
      if (levels.includes("low")) ["Restaurant Staff", "Kitchen Staff", "Hall Staff", "Cafe Staff", "ホールスタッフ", "キッチンスタッフ"].forEach(t => titles.add(t));
      if (levels.includes("medium")) ["Restaurant Supervisor", "Shift Leader", "Restaurant Manager"].forEach(t => titles.add(t));
    }

    // If nothing selected somehow, default to low+medium
    if (!titles.size) LOW.concat(MED).forEach(t => titles.add(t));
    return Array.from(titles).slice(0, 28);
  }


  function analyseResume(text) {
    const raw = String(text || "");
    const years = estimateYears(raw);
    const flags = detectIndustryFlags(raw);
    const langPack = detectLanguagesStructured(raw);
    const skills = extractSkillsStructured(raw);
    const seniority = detectSeniority(raw, years);
    const workEntries = extractWorkHistoryEntries(raw);
    const workHistory = formatWorkHistory(workEntries);
    const education = extractEducation(raw);
    const certifications = extractCertifications(raw);
    const executiveLevel = isExecutiveTitle(raw) || seniority === "Executive";
    const managementLevel = /manager|director|lead|head of|founder|owner/i.test(raw) || years >= 8 || executiveLevel;
    const preferredRoles = generateRecommendedJobTitles(raw, flags, years, seniority || "Mid-level");
    const preferredIndustries = [];
    if (flags.travel || flags.tourism) preferredIndustries.push("Travel", "Tourism");
    if (flags.hospitality) preferredIndustries.push("Hospitality", "Hotels");
    if (flags.technology) preferredIndustries.push("Technology");

    const profile = {
      fullName: extractName(raw) || "",
      email: extractEmail(raw) || "",
      phone: extractPhone(raw) || "",
      address: extractAddress(raw),
      nationality: "",
      currentLocation: extractLocation(raw),
      visaStatus: extractVisa(raw),
      languages: langPack.languages,
      languageProficiency: langPack.jlpt,
      skills,
      workHistory,
      workHistoryEntries: workEntries,
      yearsExperience: years,
      education,
      preferredRoles,
      preferredIndustries,
      executiveLevel,
      managementLevel,
      travelIndustryExperience: !!flags.travel,
      tourismExperience: !!flags.tourism,
      hospitalityExperience: !!flags.hospitality,
      technologyExperience: !!flags.technology,
      certifications,
      linkedin: extractLinkedIn(raw),
      website: extractWebsite(raw),
      portfolio: "",
      seniority: seniority || "",
      rawTextPreview: raw.slice(0, 600),
      analysisMeta: {
        extractedAt: new Date().toISOString(),
        workEntryCount: workEntries.length,
        textLength: raw.length,
        fieldStatus: {}
      }
    };
    const fs = profile.analysisMeta.fieldStatus;
    ["fullName", "email", "phone", "currentLocation", "visaStatus", "languages", "skills", "education", "workHistory", "yearsExperience", "certifications", "linkedin"].forEach(k => {
      fs[k] = fieldStatus(profile[k]);
    });
    if (years === 0) fs.yearsExperience = "missing";
    if (workEntries.length) fs.workHistory = "ok";
    return profile;
  }

  function mergeProfilePreserveEdits(previous, next) {
    if (!previous) return next;
    const out = { ...next };
    if (previous._userEdited) {
      Object.keys(previous._userEdited).forEach(k => {
        if (previous._userEdited[k] && previous[k] !== undefined) out[k] = previous[k];
      });
      out._userEdited = { ...previous._userEdited };
    }
    return out;
  }

  // ─── V32: combined master profile (EN + JP → STATE.profile) ────────
  // NOTE: helpers below use function-local constants only, because rebuildCombinedProfile()
  // runs at boot, before later top-level consts in this file are initialised.
  function profileStr(v) { return String(v == null ? "" : v).trim(); }

  function toProfileList(v) {
    if (Array.isArray(v)) return v.map(profileStr).filter(Boolean);
    if (typeof v === "string") return v.split(/[,、;；\n]+/).map(s => s.trim()).filter(Boolean);
    return [];
  }

  function uniqueCI(list, max) {
    const seen = new Set();
    const out = [];
    (list || []).forEach(x => {
      const s = profileStr(x);
      if (!s) return;
      const k = s.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      out.push(s);
    });
    return max ? out.slice(0, max) : out;
  }

  /** Coerce list fields to arrays and years to a number (tolerates V31 comma-string profiles). */
  function normalizeProfile(p) {
    if (!p || typeof p !== "object") return p;
    const out = { ...p };
    ["languages", "languageProficiency", "skills", "certifications", "preferredRoles", "preferredIndustries"]
      .forEach(k => { out[k] = toProfileList(p[k]); });
    out.yearsExperience = parseFloat(p.yearsExperience) || 0;
    if (!Array.isArray(out.workHistoryEntries)) out.workHistoryEntries = [];
    return out;
  }

  function seniorityRank(s) {
    const t = profileStr(s).toLowerCase();
    if (t.startsWith("exec")) return 3;
    if (t.startsWith("manag")) return 2;
    if (t.startsWith("mid")) return 1;
    if (t.startsWith("entry")) return 0;
    return -1;
  }

  function combineProfiles(en, jp) {
    const a = en ? normalizeProfile(en) : null;
    const b = jp ? normalizeProfile(jp) : null;
    if (!a && !b) return null;
    const from = [];
    if (a) from.push("en");
    if (b) from.push("jp");
    if (!a || !b) {
      const only = { ...(a || b) };
      only._combinedFrom = from;
      return only;
    }
    const out = { ...b, ...a };
    delete out._userEdited;
    delete out._lang;
    const pick = k => (profileStr(a[k]) ? a[k] : (profileStr(b[k]) ? b[k] : ""));
    ["fullName", "email", "phone", "address", "currentLocation", "visaStatus", "nationality", "linkedin", "website", "portfolio"]
      .forEach(k => { out[k] = pick(k); });

    out.languages = uniqueCI(a.languages.concat(b.languages));
    out.languageProficiency = uniqueCI(a.languageProficiency.concat(b.languageProficiency));
    out.skills = uniqueCI(a.skills.concat(b.skills), 40);
    out.certifications = uniqueCI(a.certifications.concat(b.certifications));
    out.preferredRoles = uniqueCI(a.preferredRoles.concat(b.preferredRoles), 30);
    out.preferredIndustries = uniqueCI(a.preferredIndustries.concat(b.preferredIndustries));

    const ae = profileStr(a.education), be = profileStr(b.education);
    out.education = ae && be && ae !== be ? a.education + "\n\n" + b.education : (ae ? a.education : (be ? b.education : ""));

    const wh = [];
    if (profileStr(a.workHistory)) wh.push("[EN]\n" + a.workHistory);
    if (profileStr(b.workHistory)) wh.push("[JP]\n" + b.workHistory);
    out.workHistory = wh.join("\n\n");

    const seen = new Set();
    out.workHistoryEntries = a.workHistoryEntries.concat(b.workHistoryEntries).filter(e => {
      if (!e || typeof e !== "object") return false;
      const key = (e.title || e.raw || "") + "|" + (e.company || "") + "|" + (e.dates || "");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // Max, never the sum: both resumes describe the same career
    out.yearsExperience = Math.max(a.yearsExperience || 0, b.yearsExperience || 0);

    const sa = seniorityRank(a.seniority), sb = seniorityRank(b.seniority);
    out.seniority = sb > sa ? b.seniority : (profileStr(a.seniority) ? a.seniority : (b.seniority || ""));

    ["travelIndustryExperience", "tourismExperience", "hospitalityExperience", "technologyExperience", "executiveLevel", "managementLevel"]
      .forEach(k => { out[k] = !!(a[k] || b[k]); });

    out.rawTextPreview = (a.rawTextPreview || "").slice(0, 300) + " | JP: " + (b.rawTextPreview || "").slice(0, 300);
    const fs = {};
    ["fullName", "email", "phone", "currentLocation", "visaStatus", "languages", "skills", "education", "workHistory", "yearsExperience", "certifications", "linkedin"]
      .forEach(k => { fs[k] = fieldStatus(out[k]); });
    if (!out.yearsExperience) fs.yearsExperience = "missing";
    if (out.workHistoryEntries.length) fs.workHistory = "ok";
    out.analysisMeta = {
      extractedAt: nowISO(),
      workEntryCount: out.workHistoryEntries.length,
      textLength: (a.rawTextPreview || "").length + (b.rawTextPreview || "").length,
      fieldStatus: fs
    };
    out._combinedFrom = from;
    return out;
  }

  function buildComparison(en, jp) {
    const out = { onlyEn: [], onlyJp: [], conflicts: [] };
    if (!en || !jp) return out; // nothing to compare against
    const fields = ["fullName", "email", "phone", "address", "currentLocation", "visaStatus", "nationality",
      "yearsExperience", "education", "workHistory", "skills", "languages", "languageProficiency", "certifications", "preferredRoles"];
    const scalars = ["email", "phone", "address", "currentLocation", "visaStatus", "nationality"];
    const has = v => Array.isArray(v) ? v.length > 0 : (typeof v === "number" ? v > 0 : profileStr(v) !== "");
    fields.forEach(f => {
      const ha = has(en[f]), hb = has(jp[f]);
      if (ha && !hb) out.onlyEn.push(f);
      else if (hb && !ha) out.onlyJp.push(f);
      else if (ha && hb && scalars.includes(f) && String(en[f]).trim() !== String(jp[f]).trim()) {
        out.conflicts.push({ field: f, en: String(en[f]).trim(), jp: String(jp[f]).trim() });
      }
    });
    return out;
  }

  /** STATE.profile is always derived from profileEn + profileJp. */
  function rebuildCombinedProfile() {
    const en = STATE.profileEn ? normalizeProfile(STATE.profileEn) : null;
    const jp = STATE.profileJp ? normalizeProfile(STATE.profileJp) : null;
    if (en || jp) {
      STATE.profile = combineProfiles(en, jp);
      STATE.comparison = buildComparison(en, jp);
      STATE.analysisDone = true;
      STATE.packageReady = true;
    } else {
      STATE.profile = null;
      STATE.comparison = null;
    }
    persist();
  }


  // ─── Job matching score 0–100 ──────────────────────────────────────
  function scoreJobMatch(job, profile) {
    // V27 simplified formula: base 50, cap 95
    let score = 50;
    const reasons = [];
    const title = (job.title || "").toLowerCase();
    const desc = (job.description || "").toLowerCase();
    const company = (job.company || "").toLowerCase();
    const loc = (job.location || "").toLowerCase();
    const blob = title + " " + desc + " " + company;
    const level = job.jobLevel || classifyJobLevel(job);
    job.jobLevel = level;
    const levels = selectedJobLevels();
    const pref = STATE.preferences || {};

    // Title vs preferred roles
    const roles = (profile && profile.preferredRoles) || [];
    let strongTitle = false;
    roles.forEach(r => {
      const rl = String(r).toLowerCase();
      const words = rl.split(/\s+/).filter(w => w.length > 3);
      if (title.includes(rl)) { score += 15; strongTitle = true; }
      else if (words.some(w => title.includes(w))) { score += 8; strongTitle = true; }
    });
    if (strongTitle) reasons.push(tx("Title match", "タイトル一致"));

    // Level
    if (level === "unclassified") {
      score -= 20;
      reasons.push(tx("Level unconfirmed", "レベル未確認"));
    } else if (levels.includes(level)) {
      score += 12;
      reasons.push(tx("Level: ", "レベル: ") + level);
    } else {
      score -= 20;
    }

    job._why = "locationFilters";
    // Location
    const locs = STATE.locationFilters || [];
    if (locs.length) {
      let locHit = false;
      locs.forEach(l => {
        const ll = String(l).toLowerCase();
        if (ll === "anywhere japan" || ll === "remote") {
          if (/japan|日本|remote|anywhere|worldwide/i.test(loc)) locHit = true;
        } else if (loc.includes(ll) || blob.includes(ll)) locHit = true;
      });
      if (locHit) { score += 10; reasons.push(tx("Location match", "勤務地一致")); }
      else if (loc.trim() && !/not specified|unknown/i.test(loc)) score -= 15;
    }

    job._why = "preferences";
    // Employment
    if (pref.partTime) {
      if (/part.?time|アルバイト|パート|時給|hourly/i.test(blob)) { score += 8; reasons.push(tx("Part-time", "パート")); }
      else if (/full.?time|正社員/i.test(blob)) score -= 10;
    }
    if (pref.fullTime && /full.?time|正社員|permanent/i.test(blob)) score += 8;
    if (pref.remote && /remote|在宅|リモート|wfh/i.test(blob)) score += 8;
    if (pref.contract && /contract|契約/i.test(blob)) score += 8;

    // Company priority (Japan travel / hospitality / known employers)
    if (PRIORITY_COMPANIES.test(company) || PRIORITY_COMPANIES.test(blob)) {
      score += 5;
      reasons.push(tx("Priority employer", "優先企業"));
    }

    // Category soft boost
    (STATE.categories || []).forEach(c => {
      if (blob.includes(String(c).toLowerCase())) score += 5;
    });

    // V32: Japanese-language requirement vs. combined profile (English or Japanese resume)
    const jpText = (job.title || "") + " " + (job.description || "");
    if (/japanese|日本語|JLPT/i.test(jpText)) {
      const prof = profile || STATE.profile || {};
      const langs = (prof.languages || []).map(x => String(x).toLowerCase());
      const profs = (prof.languageProficiency || []).map(x => String(x).toUpperCase());
      if (langs.includes("japanese") || profs.some(p => /JLPT\s*N[1-3]/.test(p))) {
        score += 8;
        reasons.push(tx("Japanese language match", "日本語要件一致"));
      }
    }

    
    // V34: career interest alignment (preferred occupations)
    const interests = STATE.careerInterests || [];
    const interestMap = {
      travel_tourism: /travel|tourism|tour|ota|airline|hospitality|観光|旅行|ツアー/i,
      inbound_tourism: /inbound|訪日|インバウンド/i,
      private_tours: /private tour|custom tour|private travel|手配|個人旅行/i,
      ai_product: /\bai\b|artificial intelligence|machine learning|生成AI|人工知能/i,
      software_pm: /project manager|program manager|delivery manager|PMO|プロジェクトマネ/i,
      website_pwa_pm: /website|web product|pwa|digital product|ウェブ|サイト運用/i,
      international_partnerships: /partnership|alliance|international relation|提携|パートナー/i,
      digital_marketing: /digital marketing|content marketing|デジタルマーケ/i,
      sns_marketing: /sns|social media|instagram|tiktok|ソーシャル/i
    };
    let interestHits = 0;
    for (const key of interests) {
      const re = interestMap[key];
      if (re && re.test(title + " " + desc)) interestHits++;
    }
    if (interestHits > 0) {
      score += Math.min(20, interestHits * 6);
      reasons.push(tx("Preferred career interest", "希望職種に一致") + " ×" + interestHits);
    }
    score = Math.max(5, Math.min(95, Math.round(score)));
    // V33 transparent bands (not hiring probability)
    if (score >= 80) job.matchBand = "strong";
    else if (score >= 60) job.matchBand = "potential";
    else if (score >= 40) job.matchBand = "additional";
    else job.matchBand = "low";
    job.matchBandLabel = {
      strong: tx("Strong Match", "強い一致"),
      potential: tx("Potential Match", "可能性がある一致"),
      additional: tx("Additional Requirements", "追加要件あり"),
      low: tx("Insufficient Information", "情報不足")
    }[job.matchBand];
    job.matchReasons = reasons.slice(0, 6);
    return score;
  }

  /** V26 Stage 1: strict eligibility — unknown is not a free pass for mandatory filters */

  // ─── V29 Phase 2: occupation classification (title-first) ──────────
  // Employer industry ≠ job occupation. Description keyword alone is NOT enough.
  const OCC_TECH = /\b(software|developer|engineer|programmer|devops|sre|backend|front.?end|fullstack|full.?stack|data scientist|machine learning|ml engineer|ai engineer|cloud architect|solutions architect|qa engineer|test engineer|ios developer|android developer|mobile developer|platform engineer|infrastructure engineer|security engineer|cyber|sysadmin|system administrator|database administrator|dba|it support specialist|network engineer|python developer|java developer|react|node\.?js|typescript|golang|rust engineer|c\+\+|firmware|embedded software|web developer|app developer|エンジニア|開発者|プログラマ|システムエンジニア|SE\b|インフラエンジニア|データサイエンティスト)\b/i;
  const OCC_EXCLUDE_FROM_SERVICE = OCC_TECH; // tech titles never pass restaurant/hotel/etc.

  const OCC_DICTS = {
    restaurant: {
      title: /(restaurant|waiter|waitress|dishwasher|barista|chef|cook|kitchen|hall staff|floor staff|food service|cafe|café|dining|bistro|サーバー|ホールスタッフ|キッチン|調理|飲食|接客スタッフ|カフェ|レストラン|フード|給仕|洗い場|居酒屋|ファミレス|喫茶|ダイニング|フードコート|学食|社食|給食|弁当|惣菜|デリ|テイクアウト|ホール|洗い場|接客|配膳|食器|清掃)/i,
      strong: /\b(restaurant staff|ホールスタッフ|キッチンスタッフ|調理補助|restaurant manager|food service staff|飲食店スタッフ|waiter|waitress|dishwasher|cafe staff|カフェスタッフ|調理スタッフ|キッチン補助)\b/i,
      weak: /\b(fnb|f&b|food\s*&?\s*beverage|hospitality|接客)\b/i
    },
    hotel: {
      title: /\b(hotel|resort|front desk|concierge|bell|housekeep|room attendant|guest service|宿泊|ホテル|フロント|コンシェルジュ|ベル|客室|清掃|旅館)\b/i,
      strong: /\b(hotel staff|front desk|concierge|room attendant|hotel manager|宿泊スタッフ|ホテルスタッフ|フロントスタッフ)\b/i,
      weak: /\b(hospitality|guest|resort)\b/i
    },
    tourism: {
      title: /\b(tourism|tour guide|tour coordinator|travel consultant|travel agent|inbound|outbound|観光|ツアー|旅行会社|添乗|ガイド)\b/i,
      strong: /\b(tour guide|travel consultant|tourism coordinator|旅行コンサルタント|ツアーガイド|観光スタッフ)\b/i,
      weak: /\b(travel|tourism|ota|airline|観光|旅行)\b/i
    },
    travel: {
      title: /\b(travel|tour|ota|airline|reservation agent|ticketing|旅行|航空|予約|チケット)\b/i,
      strong: /\b(travel consultant|reservation agent|travel agent|旅行コンサルタント|予約係)\b/i,
      weak: /\b(travel|tourism|airline|ota)\b/i
    },
    retail: {
      title: /\b(retail|store|shop|cashier|sales associate|販売|店舗|レジ|売場)\b/i,
      strong: /\b(retail assistant|sales associate|store staff|販売スタッフ|店舗スタッフ|レジ係)\b/i,
      weak: /\b(retail|shop|store|販売)\b/i
    },
    "customer service": {
      title: /\b(customer service|customer support|call center|contact center|helpdesk|ヘルプデスク|カスタマー|コールセンター|お客様対応)\b/i,
      strong: /\b(customer service|customer support|カスタマーサポート|コールセンター)\b/i,
      weak: /\b(support|service desk|接客)\b/i
    },
    warehouse: {
      title: /\b(warehouse|picker|packer|forklift|inventory|倉庫|ピッキング|仕分け|在庫)\b/i,
      strong: /\b(warehouse staff|warehouse operative|倉庫スタッフ|ピッキング)\b/i,
      weak: /\b(warehouse|logistics|倉庫)\b/i
    },
    delivery: {
      title: /\b(delivery|courier|driver|配送|ドライバー|配達)\b/i,
      strong: /\b(delivery driver|courier|配達員|配送ドライバー)\b/i,
      weak: /\b(delivery|driver|配送)\b/i
    },
    "office administration": {
      title: /\b(office|admin|administrative|clerk|receptionist|事務|受付|総務|経理助手)\b/i,
      strong: /\b(office assistant|administrative assistant|receptionist|事務アシスタント|受付)\b/i,
      weak: /\b(office|admin|事務)\b/i
    },
    technology: {
      title: OCC_TECH,
      strong: OCC_TECH,
      weak: /\b(it|tech|software|digital|システム)\b/i
    },
    hospitality: {
      title: /\b(hospitality|hotel|restaurant|resort|guest|front desk|hotel|レストラン|ホテル|接客|ホスピタリティ)\b/i,
      strong: /\b(hotel staff|restaurant staff|front desk|ホールスタッフ|ホテルスタッフ)\b/i,
      weak: /\b(hospitality|guest service|接客)\b/i
    }
  };

  // Map UI category values (from chips) to dict keys
  function normalizeCategoryKey(c) {
    const s = String(c || "").toLowerCase().trim();
    if (/restaurant|kitchen|hall-staff|dishwasher|cafe|food-prep|飲食|ホール|キッチン/.test(s)) return "restaurant";
    if (/hotel|housekeeping|room-attendant|guest-services|hotel-reception|hotel-reservations|宿泊|フロント|客室/.test(s)) return "hotel";
    if (/tourism|tour|観光|ツアー/.test(s)) return "tourism";
    if (/travel|旅行/.test(s)) return "travel";
    if (/retail|store-staff|cashier|supermarket|convenience|sales-assistant|stock|販売|コンビニ|スーパー|レジ/.test(s)) return "retail";
    if (/customer|call-center/.test(s)) return "customer service";
    if (/warehouse|packing|sorting|picking|inventory|倉庫|ピッキング|梱包/.test(s)) return "warehouse";
    if (/delivery|配送/.test(s)) return "delivery";
    if (/office|data-entry|admin|reception|事務|受付|データ入力/.test(s)) return "office administration";
    if (/tech|software|it\b|開発|technology/.test(s)) return "technology";
    if (/hospitality|ホスピタリティ/.test(s)) return "hospitality";
    if (/cleaning|factory|general-support|清掃|工場/.test(s)) return "office administration";
    if (/remote/.test(s)) return s;
    return s;
  }

  /**
   * Classify occupation from TITLE primarily.
   * Returns { occupation, confidence: "strong"|"weak"|"tech"|"unknown", isTech }
   */
  function classifyOccupation(job) {
    const title = String(job.title || "");
    const desc = String(job.description || "").slice(0, 800);
    const isTech = OCC_TECH.test(title) || (/engineer|developer|ソフトウェア/.test(title) && OCC_TECH.test(title + " " + desc.slice(0, 200)));
    if (isTech) {
      return { occupation: "technology", confidence: "tech", isTech: true, score: 100 };
    }
    // Score each dict by title first
    let best = { occupation: "unknown", confidence: "unknown", isTech: false, score: 0 };
    for (const [key, dict] of Object.entries(OCC_DICTS)) {
      if (key === "technology") continue;
      let score = 0;
      if (dict.strong && dict.strong.test(title)) score += 100;
      else if (dict.title && dict.title.test(title)) score += 70;
      else if (dict.weak && dict.weak.test(title)) score += 40;
      // Description only adds a little — never enough alone to pass a hard category
      if (score === 0 && dict.title && dict.title.test(desc)) score += 15;
      if (score > best.score) {
        best = {
          occupation: key,
          confidence: score >= 70 ? "strong" : (score >= 40 ? "weak" : "unknown"),
          isTech: false,
          score
        };
      }
    }
    return best;
  }

  /**
   * Strict category gate: selected categories must match occupation.
   * Software Engineer at a restaurant company = technology, NOT restaurant.
   */
  function occupationPassesCategories(job, cats) {
    if (!cats || !cats.length) return true;
    const keys = cats.map(normalizeCategoryKey);
    const occ = classifyOccupation(job);
    job._occupation = occ.occupation;
    job._occConfidence = occ.confidence;

    // Unknown occupations are visible for non-technology searches; label them unconfirmed.
    if (occ.occupation === "unknown" && !keys.includes("technology")) {
      job._occupation = "unknown";
      job._occConfidence = "unknown";
      return true;
    }

    // If user selected only service/hospitality categories, hard-exclude tech titles
    const serviceOnly = keys.every(k => !["technology"].includes(k));
    if (serviceOnly && occ.isTech) return false;

    // Must match at least one selected category via title-primary occupation
    for (const k of keys) {
      if (k === "technology" && occ.isTech) return true;
      if (k === "hospitality" && ["hotel", "restaurant", "hospitality"].includes(occ.occupation) && occ.score >= 40) return true;
      if (occ.occupation === k && occ.score >= 40) return true;
      // Allow strong title synonym across travel/tourism
      if ((k === "travel" || k === "tourism") && (occ.occupation === "travel" || occ.occupation === "tourism") && occ.score >= 40) return true;
    }
    // No title match for selected category → exclude (do not rescue via description)
    return false;
  }

  function jobPassesFilters(job, skipOccupation = false) {
    const title = String(job.title || "");
    const desc = String(job.description || "");
    const loc = String(job.location || "");
    const blob = (title + " " + desc + " " + loc).toLowerCase();
    const pref = STATE.preferences || {};
    const levels = selectedJobLevels();
    const level = job.jobLevel || classifyJobLevel(job);
    job.jobLevel = level;
    const settings = STATE.settings || {};

    job._why = "exclusion flags";
    // V33 hard exclusions before scoring
    if (settings.excludeSales !== false) {
      const salesTitle = /\b(sales representative|sales rep|account executive|business development representative|\bbdr\b|\bsdr\b|telemarketing|cold.?call|door.?to.?door|commission.?only|sales quota|inside sales|outside sales|field sales|sales associate|販売員|営業職|テレアポ)\b/i.test(title);
      const salesDuty = /\b(cold calling|telemarketing|door.?to.?door selling|commission.?only|sales quotas?|personal sales targets?)\b/i.test(desc);
      const partnershipsOk = /\b(partnership|alliances?|channel|collaboration)\b/i.test(title + " " + desc)
        && !/\b(sales quota|cold call|commission.?only)\b/i.test(blob);
      if ((salesTitle || salesDuty) && !partnershipsOk) { job._excludeReason = "sales"; return false; }
    }
    if (settings.excludeCoding !== false) {
      const codingTitle = /\b(software engineer|full.?stack|front.?end developer|back.?end developer|web developer|programmer|software developer|mobile developer|ios developer|android developer|devops engineer|\bsre\b|エンジニア|プログラマー)\b/i.test(title);
      const codingCore = /\b(write production code|daily (software )?programming|coding assessment|leetcode|hackerrank|pair programming)\b/i.test(desc);
      const pmAllowed = /\b(product manager|project manager|program manager|product owner|technical program manager|digital transformation|ai product)\b/i.test(title)
        && !/\b(write (production )?code|hands.?on coding|daily programming)\b/i.test(desc);
      if ((codingTitle || codingCore) && !pmAllowed) { job._excludeReason = "coding"; return false; }
    }
    // V34: technical support, customer support, routine service exclusions (default ON)
    if (settings.excludeTechSupport !== false) {
      if (/\b(technical support|tech support|helpdesk|help desk|it support specialist|desktop support|サポートエンジニア|技術サポート)\b/i.test(title)
          && !/\b(manager|lead|director|product|project)\b/i.test(title)) {
        job._excludeReason = "tech_support"; return false;
      }
    }
    if (settings.excludeCustomerSupport !== false) {
      if (/\b(customer support|customer service|call center|contact center|カスタマーサポート|カスタマーサービス|コールセンター)\b/i.test(title)
          && !/\b(manager|lead|director|success manager)\b/i.test(title)) {
        job._excludeReason = "customer_support"; return false;
      }
    }
    if (settings.excludeRoutineService !== false) {
      if (/\b(cashier|waiter|waitress|barista|housekeeping|cleaner|warehouse staff|delivery driver|レジ|清掃|配達員)\b/i.test(title)) {
        job._excludeReason = "routine_service"; return false;
      }
    }
    job._why = "preferences";
    const cprefs = STATE.companyPrefs || [];
    const wantAccom = settings.accommodationFilter || cprefs.includes("accommodation") || cprefs.includes("housing_allowance");
    if (wantAccom) {
      if (!/社宅|寮完備|住居提供|住宅手当|家賃補助|転居支援|company housing|staff accommodation|housing allowance|relocation assistance|furnished accommodation/i.test(blob)) return false;
    }
    if (settings.internationalOnly) {
      if (!/international|global|foreign|multinational|外資|海外|english.?speaking|多国籍/i.test(blob + " " + (job.company || ""))) return false;
    }
    if (settings.overseasAssignment) {
      job._overseasSignal = /overseas assignment|海外赴任|海外駐在|international assignment|global remote|japan.?based/i.test(blob);
    }

    job._why = "jobLevels";
    // V27 hard-filter: HIGH title when user only selected low/medium
    if (!levels.includes("high") && levels.length && level === "high") {
      return false;
    }
    if (levels.length && levels.length < 3) {
      if (level !== "unclassified" && !levels.includes(level)) return false;
    }

    // Employment
    const empKeys = [
      ["partTime", /part.?time|アルバイト|パート|時給|hourly|casual/i],
      ["fullTime", /full.?time|正社員|permanent/i],
      ["contract", /contract|契約社員/i],
      ["temporary", /temporary|派遣|期間限定/i],
      ["freelance", /freelance|業務委託/i]
    ];
    const empSelected = empKeys.filter(([k]) => !!pref[k]);
    if (empSelected.length) {
      const hasSignal = empKeys.some(([, re]) => re.test(blob));
      const anyEmp = empSelected.some(([, re]) => re.test(blob));
      if (hasSignal && !anyEmp) return false;
    }

    // Work arrangement
    const workKeys = [
      ["remote", /remote|在宅|リモート|wfh/i],
      ["hybrid", /hybrid/i],
      ["onsite", /onsite|on-site|出社/i]
    ];
    const workSelected = workKeys.filter(([k]) => !!pref[k]);
    if (workSelected.length) {
      const hasWork = workKeys.some(([, re]) => re.test(blob));
      const anyWork = workSelected.some(([, re]) => re.test(blob));
      if (hasWork && !anyWork) return false;
    }

    // Location
    const locs = STATE.locationFilters || [];
    if (locs.length && loc.trim() && !/not specified|unknown|n\/a/i.test(loc)) {
      const locHit = locs.some(l => {
        const ll = String(l).toLowerCase();
        if (ll === "anywhere japan") return /japan|日本|tokyo|osaka|yokohama|remote|anywhere/i.test(loc + " " + blob);
        if (ll === "remote") return /remote|在宅|リモート|anywhere|worldwide/i.test(loc + " " + blob);
        const alias = { "tokyo": ["東京","shibuya","渋谷","shinjuku","新宿","minato","港区","chiyoda","千代田"], "東京": ["tokyo"], "japan": ["日本","東京","tokyo","大阪","osaka"], "osaka": ["大阪"], "yokohama": ["横浜"], "kyoto": ["京都"], "greater tokyo": ["tokyo","東京","yokohama","横浜","kanagawa","神奈川","saitama","埼玉","chiba","千葉"] };
        return [ll, ...(alias[ll] || [])].some(x => loc.toLowerCase().includes(x) || blob.includes(x));
      });
      if (!locHit) return false;
    }

    job._why = "categories";
    // V29 Phase 2: strict occupation filter (title-first; industry ≠ occupation)
    const cats = STATE.categories || [];
    const hasResumeProfile = !!(hasAnyResume() || (STATE.profile && (STATE.profile.fullName || STATE.profile.email)));
    if (!skipOccupation && hasResumeProfile && cats.length) {
      if (!occupationPassesCategories(job, cats)) return false;
    }

    return true;
  }

  // ─── Job fetch engine (preserved & adapted from V22) ───────────────
  let DIAG = { req: [] };
  async function jget(url, timeoutMs = 9000) {
    const u = new URL(url);
    const rec = { src: u.hostname + u.pathname, status: "unavailable" };
    DIAG.req.push(rec);
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) {
          rec.status = res.status === 429 ? "rate_limited" : res.status === 401 ? "auth_required"
            : res.status === 403 ? "blocked" : "unavailable";
          if (res.status >= 500) continue;
          return null;
        }
        try { const d = await res.json(); rec.status = "ok"; return d; }
        catch { rec.status = ctrl.signal.aborted ? "timeout" : "parse_error"; return null; }
      } catch { rec.status = ctrl.signal.aborted ? "timeout" : "network_or_cors"; }
      finally { clearTimeout(t); }
    }
    return null;
  }

  async function fetchApifyActor(actorId, input, token, timeoutMs = 90000) {
    if (!token) return [];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(
        `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input), signal: ctrl.signal }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : (data && (data.items || data.results)) || [];
    } catch { return []; }
    finally { clearTimeout(timer); }
  }

  async function fetchTownworkJobs(keyword, area, token) {
    const apifyToken = token || STATE.settings?.apifyToken || L("fj_apify_token", "") || "";
    if (!apifyToken) return [];
    const items = await fetchApifyActor("bovi~townwork-jobs-scraper", {
      keyword: keyword || "飲食 アルバイト",
      maxItems: 50,
      pagesToFetch: 2,
      includeDescription: false,
      area: area || "東京"
    }, apifyToken, 90000);
    return items.map(it => normalizeJob({
      id: it.id || it.url,
      title: it.title || it.jobTitle,
      company: it.company || it.companyName,
      salary: it.wage || it.salary || "",
      workType: it.employmentType || it.jobType || "part-time",
      url: it.url || it.applyUrl,
      location: it.station || it.location || area || "Japan",
      description: it.description || ""
    }, "Townwork"));
  }

  function normalizeJob(raw, source) {
    const id = String(raw.id || raw.uuid || raw.absolute_url || raw.url || (raw.title + raw.company + Math.random())).slice(0, 120);
    const candidateUrl = raw.url || raw.absolute_url || raw.applyUrl || raw.hostedUrl || "";
    const safeUrl = /^https?:\/\//i.test(String(candidateUrl)) ? String(candidateUrl) : "#";
    const title = String(raw.title || raw.jobTitle || raw.text || "Untitled").trim();
    const company = String(raw.company || raw.company_name || raw.companyName || raw.employer || "Company").trim();
    const location = String(raw.location || raw.candidate_required_location || raw.jobGeo || raw.city || "").trim() || "Location not specified";
    const src = source || raw.source || "Feed";
    // V30 Phase 2: never treat a bare company homepage as a vacancy
    const isHomepageOnly = safeUrl !== "#" && !/job|career|position|vacancy|posting|boards\.|lever\.|greenhouse|ashby|indeed|求人/i.test(safeUrl + " " + title)
      && /^(https?:\/\/)?(www\.)?[^/]+\/?$/i.test(safeUrl.replace(/https?:\/\//i, ""));
    const hasTitle = title && title !== "Untitled" && title.length > 2;
    return {
      id,
      title: hasTitle ? title : "Untitled",
      company,
      location,
      salary: raw.salary || raw.compensation || raw.wage || "",
      workType: raw.workType || raw.job_type || (Array.isArray(raw.jobType) ? raw.jobType.join(" ") : raw.jobType) || "",
      visa: raw.visa || raw.visaInfo || "",
      posted: raw.posted || raw.updated_at || raw.createdAt || raw.date || "",
      url: isHomepageOnly ? "#" : safeUrl,
      companyUrl: raw.companyUrl || raw.company_url || (isHomepageOnly ? safeUrl : ""),
      applicationMethod: raw.applicationMethod || "Assisted apply (external page)",
      description: (raw.description || raw.jobDescription || raw.content || "").slice(0, 1200),
      source: src,
      matchScore: 0,
      // V30 Phase 2 metadata
      recordType: "vacancy_feed", // not external_search_link
      verificationStatus: (hasTitle && safeUrl !== "#" && !isHomepageOnly) ? "feed_listing" : "unverified",
      japanLocationScore: 0
    };
  }

  function scoreJapanLocation(job) {
    const loc = String(job.location || "");
    if (/tokyo|東京|新宿|渋谷|池袋|練馬|中野|板橋|豊島|yokohama|横浜/i.test(loc)) return 30;
    if (/osaka|大阪|kyoto|京都|nagoya|名古屋|fukuoka|福岡|saitama|埼玉/i.test(loc)) return 20;
    if (/japan|日本/i.test(loc) && !/remote/i.test(loc)) return 15;
    if (/remote/i.test(loc) && /japan|日本|apac|asia|worldwide|anywhere/i.test(loc)) return 8;
    if (/remote|worldwide|anywhere/i.test(loc)) return 2;
    return 0;
  }



  // ─── V30 Phase 3: employer ownership & hiring channel (evidence only) ──
  // Never classify from language of the posting alone.
  // Domains and well-known entities only — everything else = unknown.

  const EMPLOYER_EVIDENCE = {
    // Japanese companies (primary HQ Japan / JP group)
    "jtb": { ownership: "japanese", note: "JTB Corp (JP)" },
    "jtbcorp": { ownership: "japanese", note: "JTB Corp" },
    "his.co.jp": { ownership: "japanese", note: "HIS Co., Ltd." },
    "ana.co.jp": { ownership: "japanese", note: "ANA" },
    "jal.com": { ownership: "japanese", note: "JAL" },
    "jr-central": { ownership: "japanese", note: "JR Central" },
    "recruit.co.jp": { ownership: "japanese", note: "Recruit Holdings" },
    "rakuten": { ownership: "japanese", note: "Rakuten Group" },
    "softbank": { ownership: "japanese", note: "SoftBank Group" },
    "linecorp": { ownership: "japanese", note: "LY Corporation / LINE" },
    "cyberagent": { ownership: "japanese", note: "CyberAgent" },
    "hoshinoresorts": { ownership: "japanese", note: "Hoshino Resorts" },
    "tokyu": { ownership: "japanese", note: "Tokyu" },
    "odakyū": { ownership: "japanese", note: "Odakyu" },
    "seven-eleven": { ownership: "japanese", note: "Seven & i" },
    "lawson": { ownership: "japanese", note: "Lawson" },
    "familymart": { ownership: "japanese", note: "FamilyMart" },
    "aeon": { ownership: "japanese", note: "AEON" },
    "mufg": { ownership: "japanese", note: "MUFG" },
    "mizuho": { ownership: "japanese", note: "Mizuho" },
    "smbc": { ownership: "japanese", note: "SMBC" },
    "toyota": { ownership: "japanese", note: "Toyota" },
    "sony": { ownership: "japanese", note: "Sony" },
    "panasonic": { ownership: "japanese", note: "Panasonic" },
    "fujitsu": { ownership: "japanese", note: "Fujitsu" },
    "hitachi": { ownership: "japanese", note: "Hitachi" },
    "nippon": { ownership: "japanese", note: "Nippon / JP group signal" },
    // Foreign-owned / multinational brands known in Japan
    "booking.com": { ownership: "foreign", note: "Booking Holdings (NL/US)" },
    "expedia": { ownership: "foreign", note: "Expedia Group (US)" },
    "agoda": { ownership: "foreign", note: "Agoda / Booking Holdings" },
    "airbnb": { ownership: "foreign", note: "Airbnb (US)" },
    "klook": { ownership: "foreign", note: "Klook (HK/SG)" },
    "hilton": { ownership: "foreign", note: "Hilton (US)" },
    "marriott": { ownership: "foreign", note: "Marriott (US)" },
    "hyatt": { ownership: "foreign", note: "Hyatt (US)" },
    "accor": { ownership: "foreign", note: "Accor (FR)" },
    "ihg": { ownership: "foreign", note: "IHG (UK)" },
    "fourseasons": { ownership: "foreign", note: "Four Seasons (CA)" },
    "google": { ownership: "foreign", note: "Google / Alphabet (US)" },
    "amazon": { ownership: "foreign", note: "Amazon (US)" },
    "microsoft": { ownership: "foreign", note: "Microsoft (US)" },
    "apple": { ownership: "foreign", note: "Apple (US)" },
    "meta": { ownership: "foreign", note: "Meta (US)" },
    "uber": { ownership: "foreign", note: "Uber (US)" },
    "stripe": { ownership: "foreign", note: "Stripe (US/IE)" },
    "shopify": { ownership: "foreign", note: "Shopify (CA)" },
    "salesforce": { ownership: "foreign", note: "Salesforce (US)" },
    "cloudflare": { ownership: "foreign", note: "Cloudflare (US)" },
    "openai": { ownership: "foreign", note: "OpenAI (US)" },
    "anthropic": { ownership: "foreign", note: "Anthropic (US)" },
    "gitlab": { ownership: "foreign", note: "GitLab" },
    "datadog": { ownership: "foreign", note: "Datadog (US)" },
    "twilio": { ownership: "foreign", note: "Twilio (US)" },
    "zendesk": { ownership: "foreign", note: "Zendesk" },
    "hubspot": { ownership: "foreign", note: "HubSpot (US)" },
    "canva": { ownership: "foreign", note: "Canva (AU)" },
    "figma": { ownership: "foreign", note: "Figma (US)" },
    "wise": { ownership: "foreign", note: "Wise (UK)" },
    "paypay": { ownership: "mixed", note: "PayPay (SoftBank / Yahoo JP joint)" },
  };

  // Agency / staffing signals — only when explicit in text
  const AGENCY_STRONG = /人材紹介|人材派遣|派遣社員|派遣スタッフ|登録型派遣|紹介予定派遣|staffing agency|recruitment agency|temp agency|人材ビジネス|派遣会社|はけん|haken\b|派遣の求人/i;
  const DIRECT_STRONG = /正社員募集|直接雇用|自社採用|direct hire|in-house recruitment|当社採用|社員登用/i;

  function lookupEmployerEvidence(company, url) {
    const blob = (String(company || "") + " " + String(url || "")).toLowerCase();
    for (const [key, info] of Object.entries(EMPLOYER_EVIDENCE)) {
      if (blob.includes(key.toLowerCase())) return { ...info, key };
    }
    return null;
  }

  /**
   * Ownership: japanese | foreign | mixed | unknown
   * Never guess from job language or location alone.
   */
  function classifyCompanyOwnership(job) {
    const hit = lookupEmployerEvidence(job.company, job.url || job.companyUrl);
    if (hit) {
      return {
        ownership: hit.ownership,
        ownershipLabel: ({
          japanese: "Japanese Company",
          foreign: "Foreign-owned Company",
          mixed: "Multinational / Mixed"
        })[hit.ownership] || "Unknown",
        ownershipEvidence: hit.note,
        ownershipVerified: true
      };
    }
    return {
      ownership: "unknown",
      ownershipLabel: "Employer Type Not Verified",
      ownershipEvidence: "",
      ownershipVerified: false
    };
  }

  /**
   * Channel: direct | agency | staffing | unknown
   * Listing on Indeed alone is NOT agency evidence.
   */
  function classifyHiringChannel(job) {
    const text = [job.title, job.company, job.description, job.source].map(x => String(x || "")).join(" ");
    if (AGENCY_STRONG.test(text)) {
      const staffing = /派遣|haken|temp agency|staffing|登録型派遣/i.test(text);
      return {
        channel: staffing ? "staffing" : "agency",
        channelLabel: staffing ? "Staffing / Dispatch Agency" : "Recruitment Agency",
        channelEvidence: "Explicit agency/dispatch wording in listing",
        channelVerified: true
      };
    }
    if (DIRECT_STRONG.test(text)) {
      return {
        channel: "direct",
        channelLabel: "Direct Employer",
        channelEvidence: "Explicit direct-hire wording",
        channelVerified: true
      };
    }
    // Greenhouse/Lever/Ashby company boards are typically the employer's own board
    if (/greenhouse\.io|boards\.greenhouse|lever\.co|ashbyhq\.com/i.test(String(job.url || ""))) {
      return {
        channel: "direct",
        channelLabel: "Direct Employer",
        channelEvidence: "Employer ATS career board URL",
        channelVerified: true
      };
    }
    return {
      channel: "unknown",
      channelLabel: "Hiring Channel Not Verified",
      channelEvidence: "",
      channelVerified: false
    };
  }

  function applyEmployerClassification(job) {
    const o = classifyCompanyOwnership(job);
    const c = classifyHiringChannel(job);
    Object.assign(job, o, c);
    return job;
  }


  // ─── Japan Travel & Hospitality Employer Database (V24) ────────────
  const JAPAN_TRAVEL_EMPLOYERS = [
    { name: "JTB", career: "https://www.jtbcorp.jp/jp/recruit/", domain: "jtbcorp.jp" },
    { name: "HIS", career: "https://www.his.co.jp/company/recruit/", domain: "his.co.jp" },
    { name: "Rakuten Travel", career: "https://corp.rakuten.co.jp/careers/", domain: "rakuten.co.jp" },
    { name: "Jalan (Recruit)", career: "https://www.recruit.co.jp/career/", domain: "recruit.co.jp" },
    { name: "Booking.com Japan", career: "https://careers.booking.com/", domain: "booking.com" },
    { name: "Expedia Japan", career: "https://careers.expediagroup.com/", domain: "expediagroup.com" },
    { name: "Agoda", career: "https://careers.agoda.com/", domain: "agoda.com" },
    { name: "Airbnb Japan", career: "https://careers.airbnb.com/", domain: "airbnb.com" },
    { name: "Klook Japan", career: "https://www.klook.com/en-US/careers/", domain: "klook.com" },
    { name: "ANA", career: "https://www.ana.co.jp/group/en/company/recruit/", domain: "ana.co.jp" },
    { name: "JAL", career: "https://www.jal.com/en/employment/", domain: "jal.com" },
    { name: "Peach Aviation", career: "https://www.flypeach.com/pc/en/recruit/", domain: "flypeach.com" },
    { name: "Jetstar Japan", career: "https://www.jetstar.com/jp/en/about-us/careers", domain: "jetstar.com" },
    { name: "Hilton Japan", career: "https://jobs.hilton.com/", domain: "hilton.com" },
    { name: "Marriott Japan", career: "https://careers.marriott.com/", domain: "marriott.com" },
    { name: "Hyatt Japan", career: "https://careers.hyatt.com/", domain: "hyatt.com" },
    { name: "Accor Japan", career: "https://careers.accor.com/", domain: "accor.com" },
    { name: "APA Hotels", career: "https://www.apahotel.com/recruit/", domain: "apahotel.com" },
    { name: "JR East", career: "https://www.jreast.co.jp/recruit/", domain: "jreast.co.jp" },
    { name: "JR Central", career: "https://company.jr-central.co.jp/recruit/", domain: "jr-central.co.jp" },
    { name: "JR West", career: "https://www.westjr.co.jp/company/recruit/", domain: "westjr.co.jp" },
    { name: "Tokyo Metro", career: "https://www.tokyometro.jp/corporate/recruit/", domain: "tokyometro.jp" },
    { name: "Yokohama Tourism", career: "https://www.yokohamajapan.com/", domain: "yokohamajapan.com" },
    { name: "JNTO", career: "https://www.jnto.go.jp/", domain: "jnto.go.jp" },
    { name: "Tokyo Convention & Visitors Bureau", career: "https://www.tcvb.or.jp/", domain: "tcvb.or.jp" },
    { name: "H.I.S.", career: "https://www.his.co.jp/", domain: "his.co.jp" },
    { name: "Club Tourism", career: "https://www.club-t.com/", domain: "club-t.com" },
    { name: "Kinki Nippon Tourist", career: "https://www.knt.co.jp/", domain: "knt.co.jp" },
    { name: "Nippon Travel Agency", career: "https://www.nta.co.jp/", domain: "nta.co.jp" },
    { name: "Hankyu Travel", career: "https://www.hankyu-travel.com/", domain: "hankyu-travel.com" },
    { name: "Jalan.net", career: "https://www.jalan.net/", domain: "jalan.net" },
    { name: "Ikyu", career: "https://www.ikyu.com/", domain: "ikyu.com" },
    { name: "Tripadvisor Japan", career: "https://careers.tripadvisor.com/", domain: "tripadvisor.com" },
    { name: "GetYourGuide", career: "https://www.getyourguide.com/careers/", domain: "getyourguide.com" },
    { name: "Viator", career: "https://www.viator.com/", domain: "viator.com" },
    { name: "Tourradar", career: "https://www.tourradar.com/careers", domain: "tourradar.com" },
    { name: "Skyscanner", career: "https://www.skyscanner.net/jobs", domain: "skyscanner.net" },
    { name: "Kayak", career: "https://www.kayak.com/careers", domain: "kayak.com" },
    { name: "Trip.com", career: "https://careers.trip.com/", domain: "trip.com" },
    { name: "Ctrip", career: "https://careers.ctrip.com/", domain: "ctrip.com" },
    { name: "Oriental Land (Disney)", career: "https://www.olc.co.jp/en/recruit.html", domain: "olc.co.jp" },
    { name: "Universal Studios Japan", career: "https://www.usj.co.jp/e/company/recruit/", domain: "usj.co.jp" },
    { name: "Hoshino Resorts", career: "https://www.hoshinoresorts.com/en/recruit/", domain: "hoshinoresorts.com" },
    { name: "Prince Hotels", career: "https://www.princehotels.com/recruit/", domain: "princehotels.com" },
    { name: "Imperial Hotel", career: "https://www.imperialhotel.co.jp/e/recruit/", domain: "imperialhotel.co.jp" },
    { name: "Okura Hotels", career: "https://www.okura-nikko.com/", domain: "okura-nikko.com" },
    { name: "Mitsui Garden Hotels", career: "https://www.gardenhotels.co.jp/", domain: "gardenhotels.co.jp" },
    { name: "Tokyu Hotels", career: "https://www.tokyuhotels.co.jp/", domain: "tokyuhotels.co.jp" },
    { name: "Daiwa Roynet", career: "https://www.daiwaroynet.jp/", domain: "daiwaroynet.jp" },
    { name: "Route Inn", career: "https://www.route-inn.co.jp/", domain: "route-inn.co.jp" },
    { name: "Toyoko Inn", career: "https://www.toyoko-inn.com/", domain: "toyoko-inn.com" },
    { name: "Super Hotel", career: "https://www.superhotel.co.jp/", domain: "superhotel.co.jp" },
    { name: "Sotetsu Hotels", career: "https://www.sotetsu-hotels.com/", domain: "sotetsu-hotels.com" },
    { name: "Fujita Kanko", career: "https://www.fujita-kanko.co.jp/", domain: "fujita-kanko.co.jp" },
    { name: "Kyoritsu Hotels", career: "https://www.kyoritsuhotels.com/", domain: "kyoritsuhotels.com" },
    { name: "Solare Hotels", career: "https://www.solarehotels.com/", domain: "solarehotels.com" },
    { name: "IHG Japan", career: "https://careers.ihg.com/", domain: "ihg.com" },
    { name: "InterContinental", career: "https://careers.ihg.com/", domain: "ihg.com" },
    { name: "Four Seasons Japan", career: "https://jobs.fourseasons.com/", domain: "fourseasons.com" },
    { name: "Ritz-Carlton Japan", career: "https://careers.marriott.com/", domain: "ritzcarlton.com" },
    { name: "Peninsula Tokyo", career: "https://www.peninsula.com/en/careers", domain: "peninsula.com" },
    { name: "Mandarin Oriental Tokyo", career: "https://www.mandarinoriental.com/careers", domain: "mandarinoriental.com" },
    { name: "Shangri-La Tokyo", career: "https://www.shangri-la.com/careers/", domain: "shangri-la.com" },
    { name: "Conrad Tokyo", career: "https://jobs.hilton.com/", domain: "conradhotels.com" },
    { name: "W Hotels Japan", career: "https://careers.marriott.com/", domain: "whotels.com" },
    { name: "Starwood / SPG", career: "https://careers.marriott.com/", domain: "marriott.com" },
    { name: "Savor Japan", career: "https://savorjapan.com/", domain: "savorjapan.com" },
    { name: "Gurunavi", career: "https://corporate.gnavi.co.jp/recruit/", domain: "gnavi.co.jp" },
    { name: "Tabelog / Kakaku", career: "https://corporate.kakaku.com/", domain: "kakaku.com" },
    { name: "Hot Pepper / Recruit", career: "https://www.recruit.co.jp/", domain: "recruit.co.jp" },
    { name: "Air Do", career: "https://www.airdo.jp/", domain: "airdo.jp" },
    { name: "Skymark", career: "https://www.skymark.co.jp/", domain: "skymark.co.jp" },
    { name: "Star Flyer", career: "https://www.starflyer.jp/", domain: "starflyer.jp" },
    { name: "Solaseed Air", career: "https://www.solaseedair.jp/", domain: "solaseedair.jp" },
    { name: "Fuji Dream Airlines", career: "https://www.fujidream.co.jp/", domain: "fujidream.co.jp" },
    { name: "Japan Airlines (JAL)", career: "https://www.jal.com/en/employment/", domain: "jal.com" },
    { name: "All Nippon Airways", career: "https://www.ana.co.jp/", domain: "ana.co.jp" },
    { name: "Nippon Express Travel", career: "https://www.nipponexpress.com/", domain: "nipponexpress.com" },
    { name: "Yamato Transport Travel", career: "https://www.kuronekoyamato.co.jp/", domain: "kuronekoyamato.co.jp" },
    { name: "Odakyu Travel", career: "https://www.odakyu-travel.co.jp/", domain: "odakyu-travel.co.jp" },
    { name: "Keio Travel", career: "https://www.keio-travel.co.jp/", domain: "keio-travel.co.jp" },
    { name: "Tobu Travel", career: "https://www.tobu-travel.co.jp/", domain: "tobu-travel.co.jp" },
    { name: "Seibu Travel", career: "https://www.seibu-travel.co.jp/", domain: "seibu-travel.co.jp" },
    { name: "Kintetsu International", career: "https://www.kintetsu-international.com/", domain: "kintetsu-international.com" },
    { name: "Meitetsu Travel", career: "https://www.meitetsu-travel.co.jp/", domain: "meitetsu-travel.co.jp" },
    { name: "Nishitetsu Travel", career: "https://www.nnr.co.jp/", domain: "nnr.co.jp" },
    { name: "JTB Global Marketing", career: "https://www.jtbgmt.com/", domain: "jtbgmt.com" },
    { name: "Japan Experience", career: "https://www.japan-experience.com/", domain: "japan-experience.com" },
    { name: "WAmazing", career: "https://wamazing.com/", domain: "wamazing.com" },
    { name: "Voyagin", career: "https://www.voyagin.com/", domain: "voyagin.com" },
    { name: "Veltra", career: "https://www.veltra.com/", domain: "veltra.com" },
    { name: "Activity Japan", career: "https://activityjapan.com/", domain: "activityjapan.com" },
    { name: "ASOVIEW", career: "https://www.asoview.com/", domain: "asoview.com" },
    { name: "Japanican", career: "https://www.japanican.com/", domain: "japanican.com" },
    { name: "Rurubu / JTB Publishing", career: "https://www.jtbcorp.jp/", domain: "jtbcorp.jp" },
    { name: "Mapple", career: "https://www.mapple.co.jp/", domain: "mapple.co.jp" },
    { name: "Tour East", career: "https://www.toureast.com/", domain: "toureast.com" },
    { name: "Inside Japan Tours", career: "https://www.insidejapantours.com/", domain: "insidejapantours.com" },
    { name: "Walk Japan", career: "https://walkjapan.com/", domain: "walkjapan.com" },
    { name: "Oku Japan", career: "https://www.okujapan.com/", domain: "okujapan.com" },
    { name: "Magical Trip", career: "https://www.magical-trip.com/", domain: "magical-trip.com" },
    { name: "Tokyo Free Walking Tour", career: "https://www.tokyofreewalking.com/", domain: "tokyofreewalking.com" },
    { name: "Japan National Tourism Organization", career: "https://www.japan.travel/", domain: "japan.travel" },
    { name: "Osaka Convention & Tourism Bureau", career: "https://www.osaka-info.jp/", domain: "osaka-info.jp" },
    { name: "Kyoto City Tourism", career: "https://kyoto.travel/", domain: "kyoto.travel" },
    { name: "Fukuoka Convention Bureau", career: "https://yokanavi.com/", domain: "yokanavi.com" },
    { name: "Nagoya Convention Bureau", career: "https://www.nagoya-info.jp/", domain: "nagoya-info.jp" },
    { name: "Hokkaido Tourism", career: "https://www.visit-hokkaido.jp/", domain: "visit-hokkaido.jp" },
    { name: "Okinawa Tourism", career: "https://www.okinawastory.jp/", domain: "okinawastory.jp" },
    { name: "Workday (generic JP searches)", career: "https://www.workday.com/en-us/company/careers.html", domain: "workday.com" }
  ];


  // ─── V24.1 International employers operating in Japan ──────────────
  const INTERNATIONAL_EMPLOYERS = [
    { name: "Google Japan", career: "https://careers.google.com/locations/tokyo/", domain: "google.com", kind: "foreign" },
    { name: "Microsoft Japan", career: "https://careers.microsoft.com/v2/global/en/home.html", domain: "microsoft.com", kind: "foreign" },
    { name: "Amazon Japan", career: "https://www.amazon.jobs/en/locations/tokyo-japan", domain: "amazon.jobs", kind: "foreign" },
    { name: "Apple Japan", career: "https://jobs.apple.com/en-us/search?location=tokyo-metropolitan-area-JPN", domain: "apple.com", kind: "foreign" },
    { name: "Meta Japan", career: "https://www.metacareers.com/jobs", domain: "metacareers.com", kind: "foreign" },
    { name: "Cisco Japan", career: "https://jobs.cisco.com/", domain: "cisco.com", kind: "foreign" },
    { name: "Oracle Japan", career: "https://www.oracle.com/careers/", domain: "oracle.com", kind: "foreign" },
    { name: "Salesforce Japan", career: "https://careers.salesforce.com/", domain: "salesforce.com", kind: "foreign" },
    { name: "Booking.com Japan", career: "https://careers.booking.com/", domain: "booking.com", kind: "travel" },
    { name: "Expedia Japan", career: "https://careers.expediagroup.com/", domain: "expediagroup.com", kind: "travel" },
    { name: "Agoda", career: "https://careers.agoda.com/", domain: "agoda.com", kind: "travel" },
    { name: "Trip.com", career: "https://careers.trip.com/", domain: "trip.com", kind: "travel" },
    { name: "Airbnb Japan", career: "https://careers.airbnb.com/", domain: "airbnb.com", kind: "travel" },
    { name: "Rakuten", career: "https://corp.rakuten.co.jp/careers/", domain: "rakuten.co.jp", kind: "foreign" },
    { name: "Mercari", career: "https://careers.mercari.com/", domain: "mercari.com", kind: "foreign" },
    { name: "LINE", career: "https://linecorp.com/en/career/en/", domain: "linecorp.com", kind: "foreign" },
    { name: "PayPay", career: "https://about.paypay.ne.jp/career/", domain: "paypay.ne.jp", kind: "foreign" },
    { name: "SmartNews", career: "https://about.smartnews.com/en/careers/", domain: "smartnews.com", kind: "foreign" },
    { name: "Accenture Japan", career: "https://www.accenture.com/jp-ja/careers", domain: "accenture.com", kind: "foreign" },
    { name: "Deloitte Japan", career: "https://www2.deloitte.com/jp/ja/careers.html", domain: "deloitte.com", kind: "foreign" },
    { name: "PwC Japan", career: "https://www.pwc.com/jp/ja/careers.html", domain: "pwc.com", kind: "foreign" },
    { name: "EY Japan", career: "https://www.ey.com/ja_jp/careers", domain: "ey.com", kind: "foreign" },
    { name: "KPMG Japan", career: "https://home.kpmg/jp/ja/home/careers.html", domain: "kpmg.com", kind: "foreign" },
    { name: "JTB", career: "https://www.jtbcorp.jp/jp/recruit/", domain: "jtbcorp.jp", kind: "travel" },
    { name: "HIS", career: "https://www.his.co.jp/company/recruit/", domain: "his.co.jp", kind: "travel" },
    { name: "JNTO", career: "https://www.jnto.go.jp/", domain: "jnto.go.jp", kind: "government" },
    { name: "Hilton", career: "https://jobs.hilton.com/", domain: "hilton.com", kind: "travel" },
    { name: "Marriott", career: "https://careers.marriott.com/", domain: "marriott.com", kind: "travel" },
    { name: "Hyatt", career: "https://careers.hyatt.com/", domain: "hyatt.com", kind: "travel" },
    { name: "Accor", career: "https://careers.accor.com/", domain: "accor.com", kind: "travel" },
    { name: "ANA", career: "https://www.ana.co.jp/group/en/company/recruit/", domain: "ana.co.jp", kind: "travel" },
    { name: "JAL", career: "https://www.jal.com/en/employment/", domain: "jal.com", kind: "travel" },
    { name: "Peach Aviation", career: "https://www.flypeach.com/pc/en/recruit/", domain: "flypeach.com", kind: "travel" },
    { name: "Jetstar Japan", career: "https://www.jetstar.com/jp/en/about-us/careers", domain: "jetstar.com", kind: "travel" }
  ];


  // ─── V24.4 Tokyo / priority employers (ranking boost) ──────────────
  // V25.0 Employer priority database
  const TOKYO_PRIORITY_EMPLOYERS = [
    // Travel / OTA / Hotels / Airlines
    "booking.com", "expedia", "agoda", "airbnb", "klook", "jtb", "his",
    "rakuten", "ana", "jal", "hilton", "marriott", "hyatt", "accor",
    // Foreign
    "google", "microsoft", "amazon", "apple", "meta", "cisco", "oracle", "salesforce",
    "accenture", "deloitte", "pwc", "ey", "kpmg",
    // Government / IO signals in company text
    "mofa", "jetro", "jica", "jnto", "united nations", "un jobs"
  ];
  const PRIORITY_EMPLOYER_DB = {
    travel: ["Booking.com", "Expedia", "Agoda", "Airbnb", "Klook", "JTB", "HIS", "Rakuten Travel", "ANA", "JAL", "Hilton", "Marriott", "Hyatt", "Accor"],
    foreign: ["Google Japan", "Microsoft Japan", "Amazon Japan", "Apple Japan", "Meta Japan", "Cisco Japan", "Oracle Japan", "Salesforce Japan", "Accenture Japan", "Deloitte Japan", "PwC Japan", "EY Japan", "KPMG Japan"],
    government: ["MOFA", "JETRO", "JICA", "JNTO", "UN", "Tokyo Employment Service Center for Foreigners"]
  };

  // ─── V24.1 Career portals (Travel / International / Government) ───
  const CAREER_PORTALS = {
    // V24.4: REAL JOB SOURCES only (actual job opportunities)
    realJobs: [
      { name: "LinkedIn Jobs Japan", url: "https://www.linkedin.com/jobs/search/?location=Japan", note: "Professional network" },
      { name: "Indeed Japan", url: "https://jp.indeed.com/", note: "Japan job board" },
      { name: "HelloWorld Japan Jobs", url: "https://helloworldjapan.com/en/job", note: "International careers Japan" },
      { name: "GaijinPot Jobs", url: "https://jobs.gaijinpot.com/", note: "Foreign professionals" },
      { name: "CareerCross", url: "https://www.careercross.com/en/", note: "Bilingual jobs" },
      { name: "Daijob", url: "https://www.daijob.com/en/", note: "Global talent" },
      { name: "Jobs in Japan", url: "https://jobsinjapan.com/", note: "English-friendly" },
      { name: "HotelCareer", url: "https://www.hotelcareer.jp/", note: "Hospitality jobs Japan" },
      { name: "Hilton Careers", url: "https://jobs.hilton.com/", note: "Hotels" },
      { name: "Marriott Careers", url: "https://careers.marriott.com/", note: "Hotels" },
      { name: "Hyatt Careers", url: "https://careers.hyatt.com/", note: "Hotels" },
      { name: "Booking.com Careers", url: "https://careers.booking.com/", note: "OTA" },
      { name: "Expedia Careers", url: "https://careers.expediagroup.com/", note: "OTA" },
      { name: "Agoda Careers", url: "https://careers.agoda.com/", note: "OTA" },
      { name: "Airbnb Careers", url: "https://careers.airbnb.com/", note: "OTA" },
      { name: "Klook Careers", url: "https://www.klook.com/en-US/careers/", note: "Experiences" },
      { name: "ANA Careers", url: "https://www.ana.co.jp/group/en/company/recruit/", note: "Airline" },
      { name: "JAL Careers", url: "https://www.jal.com/en/employment/", note: "Airline" },
      { name: "JTB Careers", url: "https://www.jtbcorp.jp/jp/recruit/", note: "Travel group" },
      { name: "HIS Careers", url: "https://www.his.co.jp/company/recruit/", note: "Travel agency" },
      { name: "Rakuten Careers", url: "https://corp.rakuten.co.jp/careers/", note: "Tech / travel" },
      { name: "Google Japan Careers", url: "https://careers.google.com/locations/tokyo/", note: "Tech / global" },
      { name: "Microsoft Japan Careers", url: "https://careers.microsoft.com/", note: "Tech" },
      { name: "Amazon Japan Careers", url: "https://www.amazon.jobs/en/locations/tokyo-japan", note: "Tech / operations" },
      { name: "Accenture Japan Careers", url: "https://www.accenture.com/jp-ja/careers", note: "Consulting" }
    ],
    // V24.4: INFORMATION SOURCES (not direct job boards)
    infoSources: [
      { name: "MOFA", url: "https://www.mofa.go.jp/", note: "Ministry of Foreign Affairs" },
      { name: "JETRO", url: "https://www.jetro.go.jp/", note: "Trade organization" },
      { name: "JICA", url: "https://www.jica.go.jp/", note: "International cooperation" },
      { name: "JNTO", url: "https://www.japan.travel/en/", note: "Japan National Tourism" },
      { name: "Tokyo Convention Bureau", url: "https://www.tcvb.or.jp/", note: "Tokyo tourism" },
      { name: "Kyoto Tourism", url: "https://kyoto.travel/", note: "Kyoto tourism" },
      { name: "Osaka Tourism", url: "https://www.osaka-info.jp/", note: "Osaka tourism" },
      { name: "Fukuoka Tourism", url: "https://www.crossroadfukuoka.jp/", note: "Fukuoka tourism" }
    ],
    // Keep legacy keys for discovery mode compatibility
    travel: [
      { name: "HotelCareer", url: "https://www.hotelcareer.jp/", note: "Hospitality jobs Japan" },
      { name: "JTB Careers", url: "https://www.jtbcorp.jp/jp/recruit/", note: "Travel group" },
      { name: "HIS Recruit", url: "https://www.his.co.jp/company/recruit/", note: "Travel agency" },
      { name: "ANA Recruit", url: "https://www.ana.co.jp/group/en/company/recruit/", note: "Airline" },
      { name: "JAL Employment", url: "https://www.jal.com/en/employment/", note: "Airline" },
      { name: "Booking.com Careers", url: "https://careers.booking.com/", note: "OTA" },
      { name: "Expedia Careers", url: "https://careers.expediagroup.com/", note: "OTA" },
      { name: "Agoda Careers", url: "https://careers.agoda.com/", note: "OTA" },
      { name: "Airbnb Careers", url: "https://careers.airbnb.com/", note: "OTA" },
      { name: "Klook Careers", url: "https://www.klook.com/en-US/careers/", note: "Experiences" }
    ],
    hospitality: [
      { name: "Hilton Jobs", url: "https://jobs.hilton.com/", note: "Hotels" },
      { name: "Marriott Careers", url: "https://careers.marriott.com/", note: "Hotels" },
      { name: "Hyatt Careers", url: "https://careers.hyatt.com/", note: "Hotels" },
      { name: "Accor Careers", url: "https://careers.accor.com/", note: "Hotels" },
      { name: "HotelCareer", url: "https://www.hotelcareer.jp/", note: "Japan hospitality board" }
    ],
    tourism: [
      { name: "JNTO", url: "https://www.japan.travel/en/", note: "Japan National Tourism" },
      { name: "Tokyo Convention Bureau", url: "https://www.tcvb.or.jp/", note: "Tokyo tourism" },
      { name: "Osaka Info", url: "https://www.osaka-info.jp/", note: "Osaka tourism" },
      { name: "Kyoto Travel", url: "https://kyoto.travel/", note: "Kyoto tourism" }
    ],
    international: [
      { name: "HelloWorld Japan Jobs", url: "https://helloworldjapan.com/en/job", note: "International careers Japan" },
      { name: "GaijinPot Jobs", url: "https://jobs.gaijinpot.com/", note: "Foreign professionals" },
      { name: "CareerCross", url: "https://www.careercross.com/en/", note: "Bilingual jobs" },
      { name: "Daijob", url: "https://www.daijob.com/en/", note: "Global talent" },
      { name: "Jobs in Japan", url: "https://jobsinjapan.com/", note: "English-friendly" },
      { name: "Google Japan Careers", url: "https://careers.google.com/locations/tokyo/", note: "Tech / global" },
      { name: "Amazon Japan Jobs", url: "https://www.amazon.jobs/en/locations/tokyo-japan", note: "Tech / operations" },
      { name: "Microsoft Japan", url: "https://careers.microsoft.com/", note: "Tech" },
      { name: "Accenture Japan", url: "https://www.accenture.com/jp-ja/careers", note: "Consulting" }
    ],
    government: [
      { name: "MOFA Careers", url: "https://www.mofa.go.jp/", note: "Ministry of Foreign Affairs" },
      { name: "JETRO Careers", url: "https://www.jetro.go.jp/", note: "Trade organization" },
      { name: "JICA Careers", url: "https://www.jica.go.jp/", note: "International cooperation" },
      { name: "Tokyo Employment Service Center for Foreigners", url: "https://jsite.mhlw.go.jp/tokyo-foreigner/", note: "Hello Work for foreigners" }
    ],
    embassy: [
      { name: "MOFA — Embassies", url: "https://www.mofa.go.jp/about/emb_cons/protocol/index.html", note: "Embassy directory" },
      { name: "US Embassy Tokyo Jobs", url: "https://jp.usembassy.gov/jobs/", note: "US Mission Japan" },
      { name: "HelloWorld Japan", url: "https://helloworldjapan.com/en/job", note: "International org roles" }
    ]
  };

  const ATS_SLUGS = [
    ...["airbnb","stripe","thenewyorktimes","appier","alpaca","asm","aift","nice","zeals","databricks","hennge"].map(slug => ({ ats: "greenhouse", slug })),
    ...["palantir","matchgroup","arcteryx"].map(slug => ({ ats: "lever", slug })),
    ...["notion","deepl","bjak"].map(slug => ({ ats: "ashby", slug })),
    ...["sap","keywordsstudios"].map(slug => ({ ats: "smartrecruiters", slug }))
  ];

  const PRIORITY_COMPANIES = /booking|expedia|agoda|airbnb|klook|hilton|marriott|hyatt|accor|ihg|rakuten|mercari|ana|jal|jtb|his|hoshino|softbank|line|recruit/i;

  function normalizeCompanyName(name) {
    return String(name || "unknown")
      .toLowerCase()
      .replace(/[\u3000]/g, " ")
      .replace(/\b(incorporated|inc\.?|ltd\.?|llc\.?|co\.?|corp\.?|corporation|kabushiki|kaisha|株式会社|有限会社|合同会社|グループ|group)\b/gi, "")
      .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]+/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "unknown";
  }

  /** Canonical vacancy identity across feeds (V30 Phase 5). */
  function vacancyIdentityKey(j) {
    const url = String(j.url || "").toLowerCase().replace(/[?#].*$/, "").replace(/\/$/, "");
    if (url && url !== "#" && /^https?:/.test(url)) {
      // Strip tracking params already; use host+path
      try {
        const u = new URL(url.startsWith("http") ? url : "https://" + url);
        return "url:" + u.host + u.pathname.replace(/\/$/, "");
      } catch {}
      return "url:" + url;
    }
    if (j.id && String(j.id).length > 4 && !String(j.id).includes("Math.random")) {
      return "id:" + String(j.source || "") + ":" + String(j.id);
    }
    const co = normalizeCompanyName(j.company);
    const title = String(j.title || "").toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]+/g, " ").trim();
    const loc = String(j.location || "").toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]+/g, " ").trim();
    return "sig:" + co + "|" + title + "|" + loc;
  }

  function dedupeVacancies(list) {
    const seen = new Map();
    for (const j of list || []) {
      const key = vacancyIdentityKey(j);
      const prev = seen.get(key);
      if (!prev) {
        j.vacancyKey = key;
        seen.set(key, j);
      } else {
        // Keep higher matchScore / better Japan score
        const score = (x) => (x.matchScore || 0) * 10 + (x.japanLocationScore || 0);
        if (score(j) > score(prev)) {
          j.vacancyKey = key;
          // merge sources note
          if (prev.source && j.source && prev.source !== j.source) {
            j.source = j.source + " · " + prev.source;
          }
          seen.set(key, j);
        } else if (j.source && prev.source && j.source !== prev.source) {
          prev.source = prev.source + " · " + j.source;
        }
      }
    }
    return Array.from(seen.values());
  }


  async function fetchAtsFeeds() {
    const out = [];
    const tasks = ATS_SLUGS.map(async ({ ats, slug }) => {
      try {
        if (ats === "greenhouse") {
          const d = await jget(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`, 20000);
          ((d && d.jobs) || []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.title, company: slug, location: (j.location && j.location.name) || "Location not specified",
            url: j.absolute_url, description: String(j.content || "").replace(/&lt;.*?&gt;|<[^>]*>|&[a-z#0-9]+;/gi, " ").slice(0, 6000), posted: j.updated_at
          }, "Greenhouse")));
        } else if (ats === "lever") {
          const d = await jget(`https://api.lever.co/v0/postings/${slug}?mode=json`, 8000);
          (Array.isArray(d) ? d : []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.text, company: slug, location: (j.categories && j.categories.location) || "Location not specified",
            url: j.hostedUrl || j.applyUrl, description: (j.descriptionPlain || "").slice(0, 6000), posted: j.createdAt
          }, "Lever")));
        } else if (ats === "smartrecruiters") {
          const d = await jget(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?country=jp&city=Tokyo&limit=100`, 15000);
          ((d && d.content) || []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.name, company: slug, location: ((j.location && j.location.city) || "Tokyo") + ", Japan",
            url: `https://jobs.smartrecruiters.com/${slug}/${j.id}`, description: "", posted: j.releasedDate
          }, "SmartRecruiters")));
        } else if (ats === "ashby") {
          const d = await jget(`https://api.ashbyhq.com/posting-api/job-board/${slug}`, 8000);
          ((d && d.jobs) || []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.title, company: slug, location: j.location || "Location not specified",
            url: j.jobUrl || j.applyUrl, description: (j.descriptionPlain || "").slice(0, 6000)
          }, "Ashby")));
        }
      } catch {}
    });
    await Promise.allSettled(tasks);
    return out;
  }


  /** V27: try HTML board pages (often blocked by CORS from browser — fail silently) */
  async function fetchHtmlBoard(name, url, parseFn) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 9000);
      const res = await fetch(url, { signal: ctrl.signal, mode: "cors", credentials: "omit" });
      clearTimeout(t);
      if (!res.ok) return { jobs: [], status: "http_" + res.status };
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const jobs = parseFn(doc, url) || [];
      return { jobs, status: jobs.length ? "ok" : "empty" };
    } catch (e) {
      return { jobs: [], status: "cors_or_network" };
    }
  }

  function parseGenericJobLinks(doc, baseUrl, source) {
    const out = [];
    const anchors = Array.from(doc.querySelectorAll("a[href]"));
    const seen = new Set();
    for (const a of anchors) {
      const href = a.getAttribute("href") || "";
      const text = (a.textContent || "").trim().replace(/\s+/g, " ");
      if (text.length < 8 || text.length > 120) continue;
      if (!/job|career|position|求人|募集|応募/i.test(href + " " + text) && !/\/jobs?\//i.test(href)) continue;
      if (/login|signup|register|about|contact/i.test(href)) continue;
      let url = href;
      try { url = new URL(href, baseUrl).href; } catch { continue; }
      if (seen.has(url)) continue;
      seen.add(url);
      out.push(normalizeJob({
        id: url,
        title: text.slice(0, 100),
        company: source,
        location: "Japan",
        url,
        description: ""
      }, source));
      if (out.length >= 25) break;
    }
    return out;
  }

  async function fetchJapanHtmlBoards() {
    const health = {};
    const all = [];
    const boards = [
      { name: "GaijinPot", url: "https://jobs.gaijinpot.com/index/search" },
      { name: "CareerCross", url: "https://www.careercross.com/en/job-search" },
      { name: "Daijob", url: "https://www.daijob.com/en/jobs" },
      { name: "JobsInJapan", url: "https://jobsinjapan.com/job-listings" }
    ];
    await Promise.all(boards.map(async b => {
      const { jobs, status } = await fetchHtmlBoard(b.name, b.url, (doc, u) => parseGenericJobLinks(doc, u, b.name));
      health[b.name] = { count: jobs.length, status };
      jobs.forEach(j => all.push(j));
    }));
    return { jobs: all, health };
  }

  async function fetchApifyJapan(token, health) {
    if (!token) { health["Apify Japan"] = { count: 0, status: "no_token", message: "Add your Apify token" }; return []; }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 240000);
    try {
      const res = await fetch("https://api.apify.com/v2/acts/getascraper~japan-jobs-feed/run-sync-get-dataset-items?token=" + encodeURIComponent(token), {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ sources: ["japan-dev","tokyo-dev","mynavi","kyujinbox","green-japan","rikunabi-graduate"], locations: ["Tokyo"],
          englishOk: false, visaSponsorshipOnly: false, maxTotalRows: 200, maxItemsPerSource: 50 }) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const jobs = (await res.json()).filter(i => i.title && (i.listingUrl || i.url)).map(i => normalizeJob({
        id: i.listingKey || i.listingUrl || i.url, title: i.title, company: i.company || "Company not shown",
        location: [i.prefectureEn, i.locationRaw || i.location].filter(Boolean).join(" ") || "Tokyo, Japan",
        url: i.listingUrl || i.url, salary: i.salaryRaw || i.salary, description: i.description || "", workType: i.employmentType || ""
      }, "apify_japan"));
      health["Apify Japan"] = { count: jobs.length, status: jobs.length ? "ok" : "empty" };
      return jobs;
    } catch (err) {
      health["Apify Japan"] = { count: 0, status: "error", message: err.message };
      return [];
    } finally { clearTimeout(t); }
  }

  async function fetchRemoteFeeds(keywords) {
    const out = [];
    const terms = (keywords && keywords.length) ? keywords.slice(0, 6) : ["japan", "hospitality", "travel"];
    const tasks = [];
    terms.forEach(t => {
      tasks.push(jget("https://remotive.com/api/remote-jobs?search=" + encodeURIComponent(t), 8000).then(rem => {
        ((rem && rem.jobs) || []).forEach(j => out.push(normalizeJob({
          id: j.id, title: j.title, company: j.company_name, location: j.candidate_required_location || "Remote",
          url: j.url, description: j.description, workType: j.job_type
        }, "Remotive")));
      }));
      tasks.push(jget("https://jobicy.com/api/v2/remote-jobs?count=40&geo=japan&tag=" + encodeURIComponent(t), 8000).then(jb => {
        ((jb && jb.jobs) || []).forEach(j => out.push(normalizeJob({
          id: j.id, title: j.jobTitle, company: j.companyName, location: j.jobGeo || "Remote",
          url: j.url, description: j.jobDescription, workType: Array.isArray(j.jobType) ? j.jobType.join(" ") : j.jobType
        }, "Jobicy")));
      }));
    });
    await Promise.allSettled(tasks);
    return out;
  }

  function buildSearchKeywords() {
    // V26: keywords from actual user selections only — no forced executive/travel spam
    const kws = [];
    const pref = STATE.preferences || {};
    const levels = selectedJobLevels();

    if (pref.partTime) kws.push("part time", "アルバイト", "パート", "時給");
    if (pref.fullTime) kws.push("full time", "正社員");
    if (pref.remote) kws.push("remote Japan", "在宅", "リモート");
    if (pref.contract) kws.push("contract", "契約社員");
    if (pref.freelance) kws.push("freelance", "業務委託");
    if (pref.temporary) kws.push("temporary", "派遣");

    if (levels.includes("low") && !levels.includes("high")) {
      kws.push("assistant", "staff", "receptionist", "customer service", "アルバイト", "未経験", "entry level");
    }
    if (levels.includes("medium")) {
      kws.push("coordinator", "supervisor", "consultant", "assistant manager");
    }
    if (levels.includes("high")) {
      kws.push("director", "general manager", "country manager", "business development");
    }

    (STATE.categories || []).forEach(c => {
      kws.push(c);
      const cl = String(c).toLowerCase();
      if (/hotel|hospitality/i.test(cl)) kws.push("hotel", "ホテル", "hospitality");
      if (/travel|tourism/i.test(cl)) kws.push("travel", "tourism", "旅行", "観光");
      if (/retail/i.test(cl)) kws.push("retail", "販売");
      if (/warehouse|logistics/i.test(cl)) kws.push("warehouse", "倉庫");
      if (/restaurant/i.test(cl)) kws.push("restaurant", "飲食");
      if (/office|admin/i.test(cl)) kws.push("office", "事務");
    });

    // Only add travel keywords when travel discovery or category selected
    if ((STATE.discoveryModes || []).includes("travel") || (STATE.categories || []).some(c => /travel|tourism|hotel|hospitality/i.test(c))) {
      if (!kws.some(k => /travel|hotel|tourism/i.test(k))) kws.push("travel", "hospitality");
    }
    if ((STATE.discoveryModes || []).includes("foreign")) kws.push("foreign capital", "外資");
    if ((STATE.discoveryModes || []).includes("embassy")) kws.push("embassy", "国際機関");
    if ((STATE.discoveryModes || []).includes("government")) kws.push("JETRO", "JICA", "public sector");

    (STATE.locationFilters || []).forEach(l => kws.push(l));

    if (STATE.profile && (STATE.profile.preferredRoles || []).length && levels.includes("high")) {
      (STATE.profile.preferredRoles || []).slice(0, 4).forEach(r => kws.push(r));
    } else if (STATE.profile && (STATE.profile.preferredRoles || []).length) {
      (STATE.profile.preferredRoles || []).filter(r => !LEVEL_PATTERNS.high.test(r)).slice(0, 4).forEach(r => kws.push(r));
    }

    // unique preserve order
    const seen = new Set();
    return kws.filter(k => {
      const key = String(k).toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 20);
  }

  // ─── V29 Phase 3: Japan-first discovery (external search; no fake jobs) ──
  /**
   * Build Japanese + English query terms from selected categories / prefs.
   * Does NOT inject travel/executive defaults when user selected restaurant, etc.
   */
  function japanSearchContext() {
    const cats = (STATE.categories || []).map(c => String(c).toLowerCase());
    const locs = STATE.locationFilters || [];
    const pref = STATE.preferences || {};
    const levels = selectedJobLevels();

    // Location for JP boards
    let locJp = "東京";
    let locEn = "Tokyo";
    if (locs.length) {
      const L0 = String(locs[0]);
      const map = {
        Tokyo: ["東京", "Tokyo"], Yokohama: ["横浜", "Yokohama"], Osaka: ["大阪", "Osaka"],
        Kyoto: ["京都", "Kyoto"], Nagoya: ["名古屋", "Nagoya"], Fukuoka: ["福岡", "Fukuoka"],
        Nerima: ["練馬", "Nerima"], Shinjuku: ["新宿", "Shinjuku"], Shibuya: ["渋谷", "Shibuya"],
        Ikebukuro: ["池袋", "Ikebukuro"], Toshima: ["豊島", "Toshima"], Nakano: ["中野", "Nakano"],
        Itabashi: ["板橋", "Itabashi"], Saitama: ["埼玉", "Saitama"],
        Remote: ["リモート", "Remote"],
        "Anywhere Japan": ["日本", "Japan"]
      };
      for (const [k, v] of Object.entries(map)) {
        if (L0.toLowerCase() === k.toLowerCase() || L0.includes(k)) {
          locJp = v[0]; locEn = v[1]; break;
        }
      }
    }

    // Occupation keywords — category drives, never default to Director/GM
    let kwJp = [];
    let kwEn = [];
    let tier = "domestic"; // domestic | international | any
    const add = (jp, en) => { kwJp.push(...jp); kwEn.push(...en); };

    // V30 Phase 2: map expanded category chips to JP/EN search keywords
    if (cats.some(c => /restaurant|kitchen|hall-staff|dishwasher|cafe|food-prep|飲食/.test(c))) {
      add(["飲食", "ホール", "キッチン", "調理補助", "レストラン", "カフェ", "洗い場"],
          ["restaurant", "kitchen staff", "hall staff", "cafe", "dishwasher"]);
      tier = "domestic";
    }
    if (cats.some(c => /hotel|housekeeping|room-attendant|guest-services|hotel-reception|hotel-reservations|宿泊/.test(c))) {
      add(["ホテル", "フロント", "宿泊", "客室", "清掃", "ハウスキーピング"],
          ["hotel", "front desk", "housekeeping", "room attendant", "concierge"]);
      tier = "domestic";
    }
    if (cats.some(c => /tourism|tour-support|tourism-ops|観光/.test(c))) {
      add(["観光", "ツアー", "ガイド", "添乗"], ["tourism", "tour guide", "tour support"]);
      tier = "domestic";
    }
    if (cats.some(c => /travel-assistant|travel-consultant|travel|旅行/.test(c))) {
      add(["旅行", "旅行会社", "予約"], ["travel", "travel consultant", "travel assistant"]);
      tier = "international";
    }
    if (cats.some(c => /retail|store-staff|cashier|supermarket|convenience|sales-assistant|stock|販売|コンビニ|スーパー/.test(c))) {
      add(["販売", "店舗", "レジ", "コンビニ", "スーパー", "品出し"],
          ["retail", "store staff", "cashier", "convenience store"]);
      tier = "domestic";
    }
    if (cats.some(c => /warehouse|packing|sorting|picking|倉庫|ピッキング|梱包/.test(c))) {
      add(["倉庫", "ピッキング", "仕分け", "梱包"], ["warehouse", "picker", "packer"]);
      tier = "domestic";
    }
    if (cats.some(c => /delivery|配送/.test(c))) {
      add(["配送", "配達", "ドライバー"], ["delivery", "driver"]);
      tier = "domestic";
    }
    if (cats.some(c => /customer|call-center/.test(c))) {
      add(["カスタマーサポート", "コールセンター", "接客"], ["customer service", "call center"]);
    }
    if (cats.some(c => /office|data-entry|admin|reception|事務|受付|データ入力/.test(c))) {
      add(["事務", "受付", "データ入力", "オフィス"], ["office", "data entry", "reception"]);
      tier = "domestic";
    }
    if (cats.some(c => /cleaning|factory|general-support|清掃|工場/.test(c))) {
      add(["清掃", "工場", "軽作業", "サポート"], ["cleaning", "factory", "light work"]);
      tier = "domestic";
    }
    if (cats.some(c => /tech|software|technology|開発|engineer/.test(c))) {
      add(["エンジニア", "開発"], ["software engineer", "developer"]);
      tier = "international";
    }
    if (cats.some(c => /hospitality|ホスピタリティ/.test(c))) {
      add(["ホテル", "飲食", "接客", "ホスピタリティ"], ["hospitality", "hotel", "restaurant"]);
      tier = "domestic";
    }
    if (cats.some(c => /remote-work|remote/.test(c))) {
      add(["リモート", "在宅"], ["remote", "work from home"]);
    }
    // Easy mode: bias keywords toward 未経験 / アルバイト when difficulty is easy
    if ((STATE.difficulty === "easy" || STATE.difficulty === "basic") && tier === "domestic") {
      add(["未経験歓迎", "アルバイト", "パート"], ["no experience", "part-time", "entry level"]);
    }

    // If no category, use mild generic Japan job terms (not executive)
    if (!kwJp.length) {
      const roles = (STATE.profile && STATE.profile.preferredRoles) || [];
      if (roles.length) {
        kwEn = roles.slice(0, 3).map(String);
        kwJp = roles.slice(0, 3).map(String);
      } else {
        add(["求人", "スタッフ"], ["staff", "jobs Japan"]);
      }
    }

    // Employment hints for Indeed jt= param
    let jt = "";
    if (pref.partTime && !pref.fullTime) jt = "parttime";
    else if (pref.fullTime && !pref.partTime) jt = "fulltime";
    else if (pref.contract) jt = "contract";
    else if (pref.temporary) jt = "temporary";

    if (pref.partTime) {
      kwJp.push("アルバイト", "パート");
      kwEn.push("part-time");
    }

    // de-dupe
    const uniq = a => [...new Set(a.filter(Boolean))];
    return {
      locJp, locEn, locs,
      kwJp: uniq(kwJp).slice(0, 6),
      kwEn: uniq(kwEn).slice(0, 6),
      jt, tier, cats, levels
    };
  }

  /**
   * Category-specific Japan external search links.
   * These are REAL search pages — not in-app vacancy objects.
   * Labeled external; never presented as verified in-feed jobs.
   */
  function buildJapanExternalSearchLinks() {
    const ctx = japanSearchContext();
    const qJp = encodeURIComponent(ctx.kwJp.join(" "));
    const qEn = encodeURIComponent(ctx.kwEn.join(" "));
    const locJp = encodeURIComponent(ctx.locJp);
    const locEn = encodeURIComponent(ctx.locEn);
    const jt = ctx.jt ? `&jt=${encodeURIComponent(ctx.jt)}` : "";

    const domestic = [
      {
        name: "Indeed Japan",
        tier: "Tier1",
        note: tx("Largest JP job search — prefilled keywords", "日本最大級の検索（キーワード入力済）"),
        url: `https://jp.indeed.com/jobs?q=${qJp}&l=${locJp}${jt}`
      },
      {
        name: "求人ボックス",
        tier: "Tier1",
        note: tx("Aggregates many JP boards", "複数求人サイトを横断検索"),
        url: `https://xn--pckua2a7gp15o89zb.com/search?query=${qJp}&location=${locJp}`
      },
      {
        name: "スタンバイ",
        tier: "Tier1",
        note: tx("Yahoo! Japan jobs", "Yahoo! Japan 求人"),
        url: `https://jp.stanby.com/search?q=${qJp}&l=${locJp}`
      },
      {
        name: "タウンワーク",
        tier: "Tier1",
        note: tx("Part-time / hourly focus", "アルバイト・パート向け"),
        url: `https://townwork.net/joSrchRsltList/?ab=2&ks=${qJp}`
      },
      {
        name: "バイトル",
        tier: "Tier1",
        note: tx("Part-time jobs Japan", "バイト求人"),
        url: `https://www.baitoru.com/kanto/jlist/k${encodeURIComponent(ctx.kwJp[0] || "飲食")}/`
      },
      {
        name: "ハローワーク インターネット",
        tier: "Tier1",
        note: tx("Official public employment", "公的職業紹介"),
        url: `https://www.hellowork.mhlw.go.jp/index.html`
      }
    ];

    const international = [
      {
        name: "GaijinPot Jobs",
        tier: "Tier2",
        note: tx("English-friendly Japan roles", "英語可の求人"),
        url: `https://jobs.gaijinpot.com/job/index/page/1/lang/en?keyword=${qEn}`
      },
      {
        name: "Jobs in Japan",
        tier: "Tier2",
        note: tx("International candidates", "外国人向け"),
        url: `https://jobsinjapan.com/job-search/?keyword=${qEn}`
      },
      {
        name: "CareerCross",
        tier: "Tier2",
        note: tx("Bilingual professional", "バイリンガル"),
        url: `https://www.careercross.com/en/job-search?keyword=${qEn}`
      },
      {
        name: "Daijob",
        tier: "Tier2",
        note: tx("Global careers in Japan", "グローバル求人"),
        url: `https://www.daijob.com/en/jobs?keyword=${qEn}`
      }
    ];

    const more = [
      {
        name: "HotelCareer",
        tier: "Tier3",
        note: tx("Hotel industry", "ホテル業界"),
        url: "https://www.hotelcareer.jp/"
      },
      {
        name: "LinkedIn Japan",
        tier: "Tier3",
        note: tx("Professional network", "プロフィール連携"),
        url: `https://www.linkedin.com/jobs/search/?keywords=${qEn}&location=${encodeURIComponent("Japan")}`
      },
      {
        name: "Google Jobs",
        tier: "Tier3",
        note: tx("Aggregated web results", "Web横断"),
        url: `https://www.google.com/search?q=${qJp}+${locJp}+求人&ibp=htl;jobs`
      }
    ];

    // Order: domestic first for restaurant/hotel/retail; international first for tech/travel exec
    if (ctx.tier === "international") return [...international, ...domestic, ...more];
    return [...domestic, ...international, ...more];
  }

  function renderJapanExternalPanel(opts = {}) {
    const links = buildJapanExternalSearchLinks();
    const ctx = japanSearchContext();
    const emphasize = !!opts.emphasize;
    const qShow = ctx.kwJp.slice(0, 4).join(" · ") + " / " + ctx.locJp;
    const rows = links.map(l => `
      <a class="jp-ext-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
        <span class="jp-ext-name">${esc(l.name)}</span>
        <span class="jp-ext-note">${esc(l.note || "")}</span>
        <span class="jp-ext-tier">${esc(l.tier || "")}</span>
      </a>`).join("");
    return `
      <section class="profile-section japan-ext-panel ${emphasize ? "emphasize" : ""}">
        <h3>🇯🇵 ${tx("Japan real job search (external)", "日本の実求人検索（外部）")}</h3>
        <p class="japan-ext-lead">${tx(
          "In-app feeds rarely list Japan restaurant / hotel / part-time roles. Use these prefilled searches on major Japanese boards. Links open real vacancy lists — not invented jobs.",
          "アプリ内フィードには日本の飲食・ホテル・パート求人がほとんどありません。以下は主要求人サイトへの条件入り検索です。実在の求人一覧を開きます（架空求人ではありません）。"
        )}</p>
        <div class="japan-ext-query"><strong>${tx("Search context", "検索条件")}:</strong> ${esc(qShow)}</div>
        <div class="japan-ext-list">${rows}</div>
        <p class="japan-ext-foot">${tx(
          "Verification: external boards show live listings. This app does not scrape or mirror those pages (CORS / ToS). GitHub Pages stays frontend-only.",
          "検証: 外部サイトの掲載が実求人です。本アプリはCORS・利用規約のためページを取得・複製しません。GitHub Pagesはフロントのみです。"
        )}</p>
      </section>`;
  }

  function openJapanDeepSearch() {
    // Phase 3: show picker modal — do NOT open many tabs automatically
    const links = buildJapanExternalSearchLinks();
    const body = `
      <p class="fj-modal-lead">${tx("Pick one Japan job board. Opens in a new tab with your filters applied where possible.", "求人サイトを1つ選んでください。可能な範囲で条件を反映した検索が新しいタブで開きます。")}</p>
      <div class="japan-ext-list modal-list">
        ${links.map((l, i) => `
          <button type="button" class="jp-ext-link as-btn" data-jp-open="${i}">
            <span class="jp-ext-name">${esc(l.name)}</span>
            <span class="jp-ext-note">${esc(l.note || "")}</span>
          </button>`).join("")}
      </div>`;
    openAppModal({
      title: tx("Japan job boards", "日本の求人サイト"),
      bodyHtml: body,
      primaryLabel: tx("Close", "閉じる"),
      primaryId: "btnJpExtClose",
      secondaryLabel: tx("Cancel", "キャンセル"),
      secondaryId: "btnJpExtCancel"
    });
    const close = () => closeAppModal();
    document.getElementById("btnJpExtClose")?.addEventListener("click", close);
    document.getElementById("btnJpExtCancel")?.addEventListener("click", close);
    document.querySelectorAll("[data-jp-open]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = +btn.getAttribute("data-jp-open");
        const link = links[i];
        if (link) {
          try { window.open(link.url, "_blank", "noopener,noreferrer"); } catch (_) {}
          say(tx("Opened ", "開きました: ") + link.name, 2);
        }
        close();
      });
    });
  }

  function buildOpenJobWebsiteLinks() {
    const roles = (STATE.profile && STATE.profile.preferredRoles) || ["Travel Manager", "Hospitality Manager", "Business Development"];
    const roleQ = encodeURIComponent(roles.slice(0, 3).join(" OR "));
    const locQ = encodeURIComponent((STATE.locationFilters || ["Tokyo"]).join(" OR ") || "Japan");
    const kw = encodeURIComponent((buildSearchKeywords().slice(0, 4) || ["travel Japan"]).join(" "));
    const links = [
      { name: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${roleQ}&location=Japan` },
      { name: "Indeed", url: `https://www.indeed.com/jobs?q=${roleQ}&l=Japan` },
      { name: "Indeed Japan", url: `https://jp.indeed.com/jobs?q=${kw}&l=${locQ}` },
      { name: "Jobs in Japan", url: `https://jobsinjapan.com/job-listings/?search_keywords=${kw}` },
      { name: "GaijinPot", url: `https://jobs.gaijinpot.com/job/index/page/1/lang/en?keyword=${kw}` },
      { name: "CareerCross", url: `https://www.careercross.com/en/job-search?keyword=${kw}` },
      { name: "Daijob", url: `https://www.daijob.com/en/jobs/search?keyword=${kw}` },
      { name: "Google Jobs", url: `https://www.google.com/search?q=${kw}+jobs+Japan&ibp=htl;jobs` },
      { name: "Townwork", url: `https://townwork.net/joSrchRsltList/?sac=013&ssc=01301&j=0` },
      { name: "Baitoru", url: `https://www.baitoru.com/kanto/jlist/` },
      { name: "Mynavi", url: `https://tenshoku.mynavi.jp/search/` },
      { name: "KyujinBox", url: `https://hnb.kyujin-box.jp/` },
      { name: "HotelCareer", url: `https://www.hotelcareer.jp/` },
      { name: "Workday (search)", url: `https://www.workday.com/en-us/company/careers.html` }
    ];
    // Top priority employer career pages
    JAPAN_TRAVEL_EMPLOYERS.slice(0, 20).forEach(e => {
      if (e.career) links.push({ name: e.name + " Careers", url: e.career });
    });
    INTERNATIONAL_EMPLOYERS.forEach(e => {
      if (e.career) links.push({ name: e.name + " Careers", url: e.career });
    });
    // International / government / embassy sources (V24.1)
    [
      { name: "MOFA", url: "https://www.mofa.go.jp/" },
      { name: "JETRO", url: "https://www.jetro.go.jp/" },
      { name: "JICA", url: "https://www.jica.go.jp/" },
      { name: "Tokyo Employment Center for Foreigners", url: "https://jsite.mhlw.go.jp/tokyo-foreigner/" },
      { name: "HelloWorld Japan Jobs", url: "https://helloworldjapan.com/en/job" },
      { name: "UN Careers", url: "https://careers.un.org/" }
    ].forEach(x => links.push(x));
    // V24.2: one company / source once
    const seen = new Set();
    return links.filter(l => {
      const k = String(l.name || "").toLowerCase().replace(/\s+careers?$/i, "").trim();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  function dedupeJobs(list) {
    // V30 Phase 5: (1) vacancy-level dedupe (2) optional company grouping
    const unique = dedupeVacancies(list);
    const mode = STATE.jobDisplayMode || "group";
    if (mode === "individual") {
      return unique.map(j => Object.assign({}, j, {
        companyKey: normalizeCompanyName(j.company),
        morePositions: 0,
        otherPositions: []
      }));
    }
    // Group by company — keep distinct titles under same employer
    const byCo = new Map();
    for (const j of unique) {
      const key = normalizeCompanyName(j.company);
      // Do not merge unrelated companies that only share a short token
      if (key.length < 2) {
        const soloKey = "solo:" + vacancyIdentityKey(j);
        byCo.set(soloKey, { best: j, others: [] });
        continue;
      }
      const entry = byCo.get(key) || { best: null, others: [] };
      if (!entry.best) {
        entry.best = j;
      } else {
        const a = entry.best.matchScore || 0;
        const b = j.matchScore || 0;
        const t1 = String(entry.best.title || "").toLowerCase();
        const t2 = String(j.title || "").toLowerCase();
        if (b > a) {
          if (t1 !== t2) entry.others.push(entry.best);
          entry.best = j;
        } else if (t1 !== t2) {
          entry.others.push(j);
        }
        // identical title under same company already dropped by vacancyIdentity when location matches
      }
      byCo.set(key, entry);
    }
    return Array.from(byCo.values()).map(({ best, others }) => {
      const uniqueOthers = [];
      const seenKeys = new Set([vacancyIdentityKey(best)]);
      const seenT = new Set([String(best.title || "").toLowerCase()]);
      for (const o of others) {
        const vk = vacancyIdentityKey(o);
        const t = String(o.title || "").toLowerCase();
        if (seenKeys.has(vk) || seenT.has(t)) continue;
        seenKeys.add(vk);
        seenT.add(t);
        uniqueOthers.push(o);
      }
      return Object.assign({}, best, {
        companyKey: normalizeCompanyName(best.company),
        morePositions: uniqueOthers.length,
        otherPositions: uniqueOthers.slice(0, 12)
      });
    });
  }

  /** Partition jobs into sections without repeating the same vacancy. */
  function partitionJobsNoRepeat(jobs) {
    const used = new Set();
    const companyUsed = new Set();
    const normalizeCompanyKey = (name) => String(name || "")
      .toLowerCase()
      .replace(/[.,\u3000]/g, " ")
      .replace(/\b(inc|ltd|llc|co|corp|corporation|company|株式会社|有限会社|合同会社|group|ホールディングス)\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const take = (arr, n) => {
      const out = [];
      for (const j of arr) {
        const k = j.vacancyKey || (j.company + "|" + j.title + "|" + (j.url || ""));
        const ck = normalizeCompanyKey(j.company || j.employer || "");
        if (used.has(k)) continue;
        if (ck && companyUsed.has(ck)) continue;
        used.add(k);
        if (ck) companyUsed.add(ck);
        out.push(j);
        if (out.length >= n) break;
      }
      return out;
    };
    const sorted = [...(jobs || [])].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    const byLevel = (lvl) => sorted.filter(j => (j.jobLevel || classifyJobLevel(j)) === lvl);
    const average = take(byLevel("low"), 10);
    const middle = take(byLevel("medium"), 10);
    const high = take(byLevel("high"), 10);
    const tokyoPriority = take(sorted.filter(j =>
      /tokyo|yokohama|東京|横浜|新宿|渋谷|池袋/i.test((j.location || "") + " " + (j.title || ""))
    ), 10);
    const recommended = take(sorted.filter(j => (j.matchScore || 0) >= 75), 12);
    const strong = middle.slice();
    const possible = average.slice();
    const allUnique = sorted;
    return { average, middle, high, tokyoPriority, recommended, strong, possible, allUnique, used };
  }



  function sourceHealthHtml() {
    const h = STATE.sourceHealth || {};
    const keys = Object.keys(h);
    if (!keys.length) return "";
    const line = keys.map(k => {
      const s = h[k] || {};
      const icon = s.status === "ok" ? "✅" : (s.status === "cors_or_network" ? "🚫" : (String(s.status || "").startsWith("skipped") ? "⏭️" : "⚠️"));
      const nm = ({RemotiveJobicy:"Remotive + Jobicy", GreenhouseLeverAshby:"Greenhouse / Lever / Ashby", ExternalBoards:"Japan boards (external links only)", Apify:"Apify (optional)"})[k] || k;
      return `${icon} ${esc(nm)} (${tx("fetched ", "取得 ")}${s.count || 0})`;
    }).join(" · ");
    const nmMap = {
      RemotiveJobicy: "Remotive + Jobicy",
      GreenhouseLeverAshby: "Greenhouse / Lever / Ashby",
      ExternalBoards: "Japan boards (external links only)",
      JapanDomestic: "Japan domestic APIs",
      Apify: "Apify (optional)"
    };
    const line2 = keys.map(k => {
      const s = h[k] || {};
      const icon = s.status === "ok" ? "✅" : (s.status === "cors_or_network" ? "🚫" : (String(s.status || "").startsWith("skipped") || s.status === "external_search_only" || s.status === "no_public_api" ? "⏭️" : "⚠️"));
      return `${icon} ${nmMap[k] || k} (${tx("fetched ", "取得 ")}${s.count || 0}${s.status && s.status !== "ok" ? " · " + s.status : ""})`;
    }).join(" · ");
    return `<div class="source-health"><strong>${tx("Sources", "ソース")}:</strong> ${line2 || line}
      <div class="muted" style="font-size:11px;margin-top:4px">${tx(
        "Counts are raw feed items before filters. In-app feeds = ATS/remote boards. Japan part-time boards are External Search only (no fake vacancies). Hello Work / Indeed JP / Townwork are not scraped here.",
        "件数はフィルタ前の生データです。アプリ内=ATS/リモート。日本のアルバイト系は外部検索のみ（架空求人なし）。ハローワーク等は取得しません。"
      )}
    </div>
    </div>`;
  }

  function filtersStale() {
    if (!STATE.lastSearchSignature) return false;
    return STATE.lastSearchSignature !== searchSignature();
  }

  function activeFilterSummary() {
    const bits = [];
    (STATE.jobLevels || []).forEach(l => bits.push(({low:"Low",medium:"Medium",high:"High"}[l] || l)));
    (STATE.locationFilters || []).forEach(l => bits.push(l));
    (STATE.categories || []).forEach(c => bits.push(c));
    const pref = STATE.preferences || {};
    if (pref.partTime) bits.push("Part-time");
    if (pref.fullTime) bits.push("Full-time");
    if (pref.remote) bits.push(tx("Work: Remote", "勤務: リモート"));
    return bits.length ? bits.join(" · ") : tx("No strict filters", "厳しい条件なし");
  }

  function noMatchGuidanceHtml(opts = {}) {
    const few = !!opts.few;
    const cats = STATE.categories || [];
    const catLabel = cats.length ? cats.join(", ") : "";
    const title = few
      ? tx("Few matching jobs", "マッチが少ない")
      : (cats.length
          ? tx("No verified matching " + catLabel + " vacancies found with your current filters.", "現在の条件に合う検証済み「" + catLabel + "」求人はありません。")
          : tx("No matching jobs", "条件に合う求人がありません"));
    const body = few
      ? tx("Strict occupation filters are working correctly. Unrelated titles (e.g. software) are excluded. Widen level or location, or use Japan external search links.", "職種の厳密フィルタは正常です。無関係な職種（例: ソフトウェア）は除外されます。レベルや勤務地を広げるか、日本の外部検索リンクを使ってください。")
      : (cats.length
          ? tx("No feed items matched your selected occupation. We do not fill empty results with unrelated jobs. Try Japan Deep Search / external boards, or widen location and level.", "選択した職種に一致するフィードがありません。無関係な求人で埋めません。Japan Deep Search や外部求人サイトを使うか、勤務地・レベルを広げてください。")
          : tx("This is not an error — no feed items passed your filters. Try the steps below.", "エラーではありません。フィードに条件を満たす求人がありません。下の手順を試してください。"));
    return `<div class="guidance-panel profile-section">
      <h3 style="margin:0 0 8px">${few ? "💡" : "📭"} ${title}</h3>
      <p style="font-size:13px;color:var(--mu);margin:0 0 10px">${body}</p>
      <p style="font-size:12px;margin:0 0 10px"><strong>${tx("Active filters", "有効な条件")}:</strong> ${esc(activeFilterSummary())}</p>
      <ol class="guidance-steps">
        <li>${tx("Add Medium (or All levels) if only Low is selected", "Lowのみの場合は Medium も追加")}</li>
        <li>${tx("Add Tokyo + Anywhere Japan location", "勤務地に東京と日本全国を追加")}</li>
        <li>${tx("Clear employment type if too narrow", "雇用形態が厳しすぎる場合はクリア")}</li>
        <li>${tx("Use Japan Deep Search / Open Job Websites for LinkedIn, Indeed JP, GaijinPot", "Japan Deep Search / 求人サイトを開く")}</li>
      </ol>
      <div style="display:grid;gap:8px;margin-top:12px">
        <button type="button" class="btn primary" id="btnWidenFilters">${tx("Widen filters (Low+Medium, keep location)", "条件を広げる（Low+Medium）")}</button>
        <button type="button" class="btn secondary" id="btnJapanDeepSearchJobs">${tx("Japan Deep Search", "Japan Deep Search")}</button>
        <button type="button" class="btn secondary" id="btnOpenWebsites">${tx("Open Job Websites", "求人サイトを開く")}</button>
        <button type="button" class="btn secondary" id="btnPrefsJobs">${tx("Edit Preferences", "希望条件を編集")}</button>
        <button type="button" class="btn secondary" id="btnFindJobsEmpty">🔍 ${tx("Search again", "再検索")}</button>
      </div>
      <p style="font-size:11px;color:var(--mu);margin:12px 0 0">${tx("Optional Apify token stays only on this device. Prefer a backend proxy for production secrets.", "任意の Apify トークンはこの端末のみに保存されます。本番の秘密情報はバックエンド推奨。")}</p>
    </div>`;
  }

  function widenFiltersSoft() {
    STATE.jobLevels = ["low", "medium"];
    STATE.executiveMode = false;
    const pref = STATE.preferences || {};
    // keep location; soften employment if all types locked to one rare type only
    STATE.preferences = pref;
    STATE.jobs = [];
    STATE.lastSearchSignature = "";
    persist();
    say(tx("Filters widened to Low + Medium. Run search.", "条件を Low + Medium に広げました。検索してください。"), 3);
    render();
  }


  function searchSignature() {
    const t = STATE.settings || {};
    return JSON.stringify({ prefs: STATE.preferences, levels: STATE.jobLevels, modes: STATE.discoveryModes, locs: STATE.locationFilters, cats: STATE.categories,
      hasToken: !!(t.apifyToken || L("fj_apify_token", "")),
      excl: { sales: t.excludeSales, coding: t.excludeCoding, tech: t.excludeTechSupport, cust: t.excludeCustomerSupport, routine: t.excludeRoutineService },
      extra: { accom: t.accommodationFilter, overseas: t.overseasAssignment, intl: t.internationalOnly },
      salaryH: STATE.salaryMinHourly, salaryM: STATE.salaryMinMonthly, exp: STATE.experiencePreference, app: STATE.applicationPreference, lang: STATE.languageRequirement });
  }

  let SEARCH_SEQ = 0;
  let SEARCH_ABORT = null;
  let SEARCH_IN_FLIGHT = false;

  function criteriaDetailsList() {
    const levels = selectedJobLevels().map(l => ({low:"Low",medium:"Medium",high:"High"}[l] || l));
    const locs = (STATE.locationFilters || []).slice();
    const cats = (STATE.categories || []).slice();
    const pref = STATE.preferences || {};
    const emp = [];
    if (pref.fullTime) emp.push(tx("Full-time", "正社員"));
    if (pref.partTime) emp.push(tx("Part-time", "パート"));
    if (pref.contract) emp.push(tx("Contract", "契約"));
    if (pref.temporary) emp.push(tx("Temporary", "派遣・臨時"));
    if (pref.freelance) emp.push(tx("Freelance", "フリーランス"));
    if (pref.any || !emp.length) emp.push(tx("Any employment type", "雇用形態: 指定なし"));
    const work = [];
    if (pref.remote) work.push(tx("Remote", "リモート"));
    if (pref.hybrid) work.push(tx("Hybrid", "ハイブリッド"));
    if (pref.onsite) work.push(tx("Onsite", "出社"));
    if (!work.length) work.push(tx("Any work arrangement", "働き方: 指定なし"));
    const modes = (STATE.discoveryModes || []).slice();
    const hasResume = !!(hasAnyResume() || (STATE.profile && (STATE.profile.fullName || STATE.profile.email)));
    const entry = STATE.searchEntryMode === "experience"
      ? tx("Search by experience", "経験から検索")
      : (STATE.searchEntryMode === "easy" ? tx("Find easy jobs", "簡単な仕事") : "");
    const modeLabel = (entry ? entry + " · " : "") + (hasResume
      ? tx("Resume available", "履歴書あり")
      : tx("No resume", "履歴書なし"));
    const sources = [
      "Remotive + Jobicy",
      "Greenhouse / Lever / Ashby",
      tx("Japan boards (external links)", "日本求人サイト（外部リンク）")
    ];
    if (STATE.settings?.apifyToken || L("fj_apify_token", "")) sources.push("Apify (optional)");
    return {
      levels, locs, cats, emp, work, modes, modeLabel, sources,
      rows: [
        [tx("Search mode", "検索モード"), modeLabel],
        [tx("Difficulty", "難易度"), STATE.difficulty || "any"],
        [tx("Job levels", "求人レベル"), levels.length ? levels.join(", ") : tx("All", "すべて")],
        [tx("Categories", "職種カテゴリ"), cats.length ? cats.join(", ") : tx("None selected", "未選択")],
        [tx("Locations", "勤務地"), locs.length ? locs.join(", ") : tx("None selected", "未選択")],
        [tx("Employment type", "雇用形態"), emp.join(", ")],
        [tx("Work arrangement", "働き方"), work.join(", ")],
        [tx("Discovery modes", "探索モード"), modes.length ? modes.join(", ") : "—"],
        [tx("Job sources", "求人ソース"), sources.join(" · ")]
      ]
    };
  }

  function closeAppModal() {
    document.getElementById("fjModalRoot")?.remove();
  }

  function openAppModal({ title, bodyHtml, primaryLabel, primaryId, secondaryLabel, secondaryId, danger }) {
    closeAppModal();
    const root = document.createElement("div");
    root.id = "fjModalRoot";
    root.className = "fj-modal-root";
    root.innerHTML = `
      <div class="fj-modal-backdrop" data-modal-dismiss="1"></div>
      <div class="fj-modal-panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <h2 class="fj-modal-title">${esc(title)}</h2>
        <div class="fj-modal-body">${bodyHtml}</div>
        <div class="fj-modal-actions">
          <button type="button" class="btn ${danger ? "danger" : "primary"}" id="${primaryId}">${primaryLabel}</button>
          <button type="button" class="btn secondary" id="${secondaryId}">${secondaryLabel}</button>
        </div>
      </div>`;
    document.body.appendChild(root);
    root.querySelector("[data-modal-dismiss]")?.addEventListener("click", closeAppModal);
    return root;
  }

  /** Show search confirmation — NO network until Confirm & Search. */
  function openSearchConfirm() {
    const d = criteriaDetailsList();
    const rows = d.rows.map(([k, v]) =>
      `<div class="fj-confirm-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`
    ).join("");
    const body = `
      <p class="fj-modal-lead">${tx("Review your search criteria. Searching starts only after you confirm.", "検索条件を確認してください。確定するまで検索は始まりません。")}</p>
      <div class="fj-confirm-grid">${rows}</div>
      <p class="fj-modal-note">${tx("Previous in-flight search (if any) will be cancelled when you confirm.", "確定すると、実行中の前回検索はキャンセルされます。")}</p>`;
    openAppModal({
      title: tx("Confirm search", "検索の確認"),
      bodyHtml: body,
      primaryLabel: "✅ " + tx("Confirm & Search", "確定して検索"),
      primaryId: "btnConfirmSearch",
      secondaryLabel: "❌ " + tx("Cancel", "キャンセル"),
      secondaryId: "btnCancelSearch"
    });
    document.getElementById("btnCancelSearch")?.addEventListener("click", closeAppModal);
    document.getElementById("btnConfirmSearch")?.addEventListener("click", async () => {
      closeAppModal();
      await runConfirmedSearch();
    });
  }

  /** Public entry: every user-triggered search goes through confirmation first. */
  function requestSearch() {
    if (SEARCH_IN_FLIGHT) {
      say(tx("A search is already running. Confirm again to cancel it and start a new one.", "検索実行中です。再度確定するとキャンセルして新規検索します。"), 3);
    }
    openSearchConfirm();
  }

  function openClearConfirm() {
    const body = `
      <p class="fj-modal-lead">${tx("Are you sure you want to clear your current search filters?", "現在の検索条件をクリアしますか？")}</p>
      <ul class="fj-modal-list">
        <li>${tx("Clears: job levels, locations, categories, employment preferences", "クリア対象: 求人レベル・勤務地・カテゴリ・雇用条件")}</li>
        <li>${tx("Keeps: resume, master profile, saved jobs, tracker, application notes", "保持: 履歴書・プロフィール・保存求人・トラッカー・応募文")}</li>
      </ul>`;
    openAppModal({
      title: tx("Clear filters?", "条件をクリアしますか？"),
      bodyHtml: body,
      primaryLabel: "🗑️ " + tx("Clear Filters", "条件をクリア"),
      primaryId: "btnConfirmClear",
      secondaryLabel: tx("Cancel", "キャンセル"),
      secondaryId: "btnCancelClear",
      danger: true
    });
    document.getElementById("btnCancelClear")?.addEventListener("click", closeAppModal);
    document.getElementById("btnConfirmClear")?.addEventListener("click", () => {
      closeAppModal();
      applyClearFilters();
    });
  }

  function applyClearFilters() {
    STATE.preferences = {
      fullTime: false, partTime: false, contract: false, temporary: false,
      freelance: false, remote: false, hybrid: false, onsite: false,
      executive: false, management: false, entryLevel: false, any: true
    };
    STATE.jobLevels = ["low", "medium"];
    STATE.locationFilters = [];
    STATE.categories = [];
    STATE.executiveMode = false;
    STATE.jobs = [];
    STATE.lastSearchSignature = "";
    STATE.sourceHealth = {};
    // Do NOT touch resume, profile, bookmarks, tracker, applicationNote
    persist();
    say(tx("Filters cleared — personal data kept", "条件をクリアしました — 個人データは保持"));
    STATE.view = "preferences";
    persist();
    render();
  }

  async function runConfirmedSearch() {
    // Cancel any previous in-flight search
    if (SEARCH_ABORT) {
      try { SEARCH_ABORT.abort(); } catch (_) {}
    }
    SEARCH_ABORT = (typeof AbortController !== "undefined") ? new AbortController() : null;
    SEARCH_IN_FLIGHT = true;
    try {
      await fetchRealOpportunities(SEARCH_ABORT ? SEARCH_ABORT.signal : null);
    } finally {
      SEARCH_IN_FLIGHT = false;
    }
    if (STATE.view !== "jobs") {
      STATE.view = "jobs";
      persist();
    }
    render();
  }

  async function fetchRealOpportunities(signal) {
    const mySeq = ++SEARCH_SEQ; // V28/V29: newer searches win
    say(tx("Searching real opportunities…", "実際の求人を検索中…"), 4);
    syncExecutiveModeFromLevels();
    const keywords = buildSearchKeywords();
    const token = STATE.settings?.apifyToken || L("fj_apify_token", "") || "";
    const sig = searchSignature();
    DIAG = { req: [] };
    const health = {};
    const aborted = () => signal && signal.aborted;
    if (aborted()) return STATE.jobs;

    const reuse = sig === STATE.lastSearchSignature && (STATE.rawJobs || []).length && Date.now() - (STATE.lastFetch || 0) < 1800000;
    const [ats, remote, htmlPack] = reuse ? [STATE.rawJobs, [], {}] : await Promise.all([
      fetchAtsFeeds().then(jobs => {
        health.GreenhouseLeverAshby = { count: jobs.length, status: jobs.length ? "ok" : "empty" };
        return jobs;
      }),
      fetchRemoteFeeds(keywords).then(jobs => {
        health.RemotiveJobicy = { count: jobs.length, status: jobs.length ? "ok" : "empty" };
        return jobs;
      }),
      Promise.resolve({ jobs: [], health: {
        ExternalBoards: { count: 0, status: "external_search_only", note: "Japan boards: use External Search links (not in-app fetch)" },
        JapanDomestic: { count: 0, status: "no_public_api", note: "Hello Work / Indeed JP / Townwork require external browser or licensed API" }
      } })
    ]);
    if (aborted() || mySeq !== SEARCH_SEQ) return STATE.jobs;
    Object.assign(health, htmlPack.health || {});

    const japanBoards = reuse ? [] : await fetchApifyJapan(token, health);
    let all = [...japanBoards, ...ats, ...remote, ...(htmlPack.jobs || [])];

    // Townwork Japan part-time feed via user-supplied Apify token.
    const wantsTownwork = (STATE.preferences?.partTime || (STATE.categories || []).some(c =>
      /restaurant|hospitality|cafe|kitchen|hall|飲食|居酒屋|カフェ|ホール|キッチン/i.test(String(c))
    ));
    if (wantsTownwork) {
      if (token) {
        const twKeyword = (keywords || []).find(k => /飲食|restaurant|アルバイト|part.?time/i.test(k)) || "飲食 アルバイト";
        const twArea = (STATE.locationFilters || []).find(l => !/remote|anywhere/i.test(l)) || "東京";
        const townwork = await fetchTownworkJobs(twKeyword, twArea, token);
        all = all.concat(townwork);
        health.Townwork = { count: townwork.length, status: townwork.length ? "ok" : "empty" };
      } else {
        health.Townwork = { count: 0, status: "skipped_no_token", note: "Add your Apify token in Settings to fetch live Townwork jobs." };
        say(tx("Add your Apify token in Settings to fetch live Townwork jobs.", "Townworkの求人取得には設定でApifyトークンを追加してください。"), 4);
      }
    }

    // Apify only when thin results and token present
    let apifyJobs = [];
    if (token && all.length < 5) {
      try {
        const actors = [
          { id: "epctex/indeed-scraper", label: "Indeed JP" },
          { id: "epctex/baitoru-scraper", label: "Baitoru" }
        ];
        const kw = keywords[0] || "ホテル アルバイト 東京";
        for (const a of actors) {
          const items = await fetchApifyActor(a.id, { keyword: kw, maxItems: 20 }, token, 45000);
          items.forEach(it => {
            apifyJobs.push(normalizeJob({
              id: it.id || it.url,
              title: it.title || it.positionName,
              company: it.company || it.companyName,
              location: it.location || it.city || "Japan",
              url: it.url || it.applyUrl,
              salary: it.salary || it.wage,
              description: it.description || "",
              workType: it.jobType || it.employmentType || ""
            }, a.label));
          });
          health[a.label] = { count: items.length, status: items.length ? "ok" : "empty" };
        }
      } catch {
        health.Apify = { count: 0, status: "error" };
      }
    } else if (!token) {
      health.Apify = { count: 0, status: "skipped_no_token" };
    } else {
      health.Apify = { count: 0, status: "skipped_enough_results" };
    }
    all = all.concat(apifyJobs);

    const JP_PLACE = /japan|日本|tokyo|東京|osaka|大阪|yokohama|横浜|kyoto|京都|nagoya|名古屋|fukuoka|福岡|sapporo|kobe|saitama|埼玉|新宿|渋谷|池袋|練馬|中野|板橋|豊島/i;
    // V30 Phase 2: Japan-first — drop pure foreign remote when user selected domestic categories / Tokyo
    const wantsDomestic = (STATE.categories || []).some(c =>
      /restaurant|hotel|retail|warehouse|cafe|kitchen|hall|cleaning|コンビニ|飲食|ホテル|販売|倉庫/i.test(c)
    ) || (STATE.searchEntryMode === "easy");
    const seen = new Set();
    all = all.filter(j => { const u = String(j.url || "").toLowerCase().replace(/[?#]utm[^#]*|\/+$/g, "");
      const n = [j.title, j.company, j.location].join("|").toLowerCase().replace(/\s+/g, " ");
      if ((u && seen.has(u)) || seen.has(n)) return false;
      seen.add(u).add(n); return true; });
    if (!reuse) {
      const h = {}, names = { "remotive.com": "Remotive", "jobicy.com": "Jobicy" };
      DIAG.req.forEach(r => {
        const m = r.src.match(/(greenhouse)\.io\/v1\/boards\/([^/]+)|(lever)\.co\/v0\/postings\/([^/]+)|(ashby)hq\.com\/posting-api\/job-board\/([^/]+)|(smartrecruiters)\.com\/v1\/companies\/([^/]+)/);
        const src = m ? (m[1] ? "Greenhouse" : m[3] ? "Lever" : m[5] ? "Ashby" : "SmartRecruiters") : names[r.src.split("/")[0]];
        if (!src) return;
        const slug = m && (m[2] || m[4] || m[6] || m[8]);
        const name = slug ? src + ":" + slug : src;
        const count = all.filter(j => j.source === src && (!slug || j.company === slug)).length;
        const failed = r.status !== "ok" && !count;
        h[name] = { count, status: failed ? "error" : count ? "ok" : "empty", message: r.status === "ok" ? "" : r.status };
      });
      
      Object.keys(health).filter(k => !/GreenhouseLeverAshby|RemotiveJobicy/.test(k)).forEach(k => h[k] = health[k]);
      delete h.Apify;
      Object.entries(h).forEach(([k, v]) => console.log(`[FJ] ${k}: ${v.count} jobs, status ${v.status}`));
      STATE.sourceHealth = h;
    }
    STATE.rawJobs = all;
    const japanRelevant = all.filter(j => {
      if (j.verificationStatus === "unverified" && (!j.title || j.title === "Untitled")) return false;
      const place = String(j.location || "");
      if (/^(Indeed JP|Baitoru)$/.test(String(j.source || ""))) return true;
      if (!place.trim() || /not specified|unknown/i.test(place)) {
        j.locationUnknown = true;
        // Unknown location: only keep if title clearly Japan-related
        return /japan|東京|tokyo|日本/i.test(String(j.title || "") + " " + String(j.company || ""));
      }
      if (JP_PLACE.test(place)) return true;
      const remoteOk = /remote|anywhere|worldwide|apac|asia/i.test(place) && /japan|日本|apac|asia|worldwide|anywhere/i.test(place);
      if (wantsDomestic && /remote|worldwide/i.test(place) && !/japan|日本|tokyo|東京/i.test(place)) return false;
      return remoteOk;
    });

    japanRelevant.forEach(j => {
      j.jobLevel = classifyJobLevel(j);
      j.japanLocationScore = scoreJapanLocation(j);
      applyEmployerClassification(j);
      j.availability = j.url && /^https?:\/\//i.test(j.url) ? "feed_listing" : "no_url";
      j.recordType = "vacancy_feed";
      j.easyApply = false;
      j.applyMethod = "assisted";
      if (/greenhouse\.io/i.test(j.url || "")) j.applyMethod = "greenhouse";
      if (/lever\.co/i.test(j.url || "")) j.applyMethod = "lever";
      if (/ashby/i.test(j.url || "")) j.applyMethod = "ashby";
    });

    const before = japanRelevant.length;
    let filtered = japanRelevant.filter(jobPassesFilters);
    let relaxedMatch = false;
    if (!filtered.length && (STATE.categories || []).length) {
      filtered = japanRelevant.filter(job => jobPassesFilters(job, true));
      relaxedMatch = filtered.length > 0;
    }
    filtered.forEach(j => {
      j.matchScore = scoreJobMatch(j, STATE.profile);
      // Boost real Japan locations slightly for ranking (not eligibility)
      j.matchScore = Math.min(95, (j.matchScore || 0) + Math.min(10, Math.floor((j.japanLocationScore || 0) / 3)));
    });
    const why = {};
    japanRelevant.filter(j => !filtered.includes(j)).forEach(j => { const k = j._why || "other"; why[k] = (why[k] || 0) + 1; });
    const passed = filtered.length;
    filtered = dedupeVacancies(filtered);
    STATE.jobsFlat = filtered.map(j => ({ ...j })); // preserve pre-group list for display mode toggle
    filtered = dedupeJobs(filtered);
    // Japan on-site first, then score
    filtered.sort((a, b) => {
      const lj = (b.japanLocationScore || 0) - (a.japanLocationScore || 0);
      if (lj !== 0) return lj;
      return (b.matchScore || 0) - (a.matchScore || 0);
    });

    if ((signal && signal.aborted) || mySeq !== SEARCH_SEQ) return STATE.jobs; // aborted or superseded
    STATE.lastSearchSignature = sig;
    STATE.jobs = filtered.slice(0, 200);
    
    STATE.searchDiag = { at: new Date().toISOString(), attempted: DIAG.req.length,
      ok: DIAG.req.filter(r => r.status === "ok").length, retrieved: all.length,
      outsideJapan: all.length - japanRelevant.length, excluded: why,
      duplicates: passed - filtered.length, displayed: STATE.jobs.length,
      failed: DIAG.req.filter(r => r.status !== "ok") };
    if (!reuse) STATE.lastFetch = Date.now();
    persist();

    const filteredOut = before - filtered.length;
    if (relaxedMatch && STATE.jobs.length) {
      say(tx("No exact matches — showing related jobs", "完全一致なし — 関連求人を表示しています"), 4);
    } else if (!STATE.jobs.length) {
      const cats = STATE.categories || [];
      if (cats.length) {
        const d = STATE.searchDiag;
        say(!d.retrieved && d.failed.length ? tx("Job sources are unavailable. Check Search Diagnostics.", "求人ソースに接続できません。検索診断をご確認ください。")
          : tx("No direct vacancies matched. Check Search Diagnostics.", "条件に合う求人がありません。検索診断をご確認ください。"), 4);
      } else {
        say(tx("No matching jobs for current filters. Try widening level or location.", "条件に合う求人がありません。レベルや勤務地を広げてください。"), 4);
      }
    } else if (STATE.jobs.length < 5) {
      say(tx(`${STATE.jobs.length} matches (${filteredOut} filtered). Try Japan Deep Search or optional Apify.`, `${STATE.jobs.length}件（${filteredOut}件除外）。Deep Search または Apify を試せます。`), 3.5);
    } else {
      say(tx(`${STATE.jobs.length} matching companies/jobs`, `${STATE.jobs.length}件の企業・求人`));
    }
    return STATE.jobs;
  }

  // ─── Full ZIP profile package export / import ──────────────────────
  function resumeMetaOnly(m) {
    if (!m) return null;
    return { name: m.name, mime: m.mime, hash: m.hash, uploadedAt: m.uploadedAt, analyzedAt: m.analyzedAt, status: m.status };
  }

  async function exportPackage() {
    // V24.2: single FindJobNow.fjn JSON (iPhone-friendly) — replaces multi-file ZIP as primary
    const resume = await readPrimaryStoredResume();
    let resumeB64 = null;
    if (resume && resume.blob) {
      try {
        const buf = await resume.blob.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        resumeB64 = {
          name: resume.name || "resume.pdf",
          mime: resume.mime || "application/pdf",
          hash: resume.hash || STATE.resumeHash,
          data: btoa(binary)
        };
      } catch (e) { console.warn("resume encode", e); }
    }
    const pkg = {
      format: "FindJobNow.fjn",
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      profile: STATE.profile,
      // V32 bilingual: profiles + file metadata only (never the resume blobs)
      profileEn: STATE.profileEn,
      profileJp: STATE.profileJp,
      comparison: STATE.comparison,
      resumeEn: resumeMetaOnly(STATE.resumeEn),
      resumeJp: resumeMetaOnly(STATE.resumeJp),
      activeProfileLang: STATE.activeProfileLang,
      applicationNote: STATE.applicationNote,
      goals: STATE.goals,
      preferences: STATE.preferences,
      jobLevels: STATE.jobLevels,
      categories: STATE.categories,
      locationFilters: STATE.locationFilters,
      executiveMode: STATE.executiveMode,
      discoveryModes: STATE.discoveryModes || [],
      discoveryMode: (STATE.discoveryModes || [])[0] || "travel", // legacy compatibility
      jobs: STATE.jobs,
      bookmarks: STATE.bookmarks,
      tracker: STATE.tracker,
      history: STATE.history,
      settings: { ...STATE.settings, apifyToken: "" }, // V28: tokens excluded from backups
      resumeHash: STATE.resumeHash,
      resumeName: STATE.resumeName,
      resumeMime: STATE.resumeMime,
      resume: resumeB64
    };
    downloadBlob(
      new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" }),
      "FindJobNow.fjn"
    );
    say(tx("FindJobNow.fjn exported", "FindJobNow.fjn を出力しました"));
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function importPackage(file) {
    if (!file) {
      say(tx("No file selected", "ファイルが選ばれていません"), 3);
      return;
    }
    say(tx("Loading profile…", "プロフィールを読み込み中…"), 2);
    try {
      let pkg = null;
      const name = (file.name || "").toLowerCase();

      const readAsText = (f) => new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ""));
        fr.onerror = () => reject(fr.error || new Error("read failed"));
        fr.readAsText(f);
      });
      const readAsArrayBuffer = (f) => new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = () => reject(fr.error || new Error("read failed"));
        fr.readAsArrayBuffer(f);
      });

      if (name.endsWith(".zip")) {
        await loadLibrary("zip", LIB_URLS.zip);
        const zip = await window.JSZip.loadAsync(await readAsArrayBuffer(file));
        const profileFile = zip.file("profile.json") || (zip.file(/profile\.json$/i) || [])[0];
        if (!profileFile) throw new Error("profile.json missing from ZIP");
        pkg = JSON.parse(await profileFile.async("string"));
        const resumeEntry = Object.values(zip.files).find(x => !x.dir && String(x.name).startsWith("resume/"));
        if (resumeEntry) {
          try {
            const blob = await resumeEntry.async("blob");
            const resumeFile = new File([blob], resumeEntry.name.split("/").pop(), { type: blob.type || "application/pdf" });
            const hash = await sha256(await resumeFile.arrayBuffer());
            await storeResumeFile(resumeFile, hash, "en");
            STATE.resumeHash = hash;
            STATE.resumeName = resumeFile.name;
            STATE.resumeMime = resumeFile.type || "";
            STATE.resumeEn = { name: resumeFile.name, mime: resumeFile.type || "", hash, uploadedAt: new Date().toISOString(), analyzedAt: null, status: "uploaded" };
          } catch (e) { console.warn("zip resume", e); }
        }
      } else {
        const rawText = await readAsText(file);
        if (!String(rawText).trim()) throw new Error("Empty file");
        pkg = JSON.parse(rawText);
      }

      if (!pkg || typeof pkg !== "object") throw new Error("Invalid package");

      if (!pkg.profile && !pkg.profileEn && !pkg.profileJp && (pkg.fullName || pkg.email)) {
        pkg = { profile: pkg, profileEn: pkg };
      }

      if (pkg.profile) STATE.profile = normalizeProfile(pkg.profile);

      if (pkg.profileEn) STATE.profileEn = normalizeProfile({ ...pkg.profileEn, _lang: "en" });
      if (pkg.profileJp) STATE.profileJp = normalizeProfile({ ...pkg.profileJp, _lang: "jp" });

      if (!STATE.profileEn && STATE.profile) {
        STATE.profileEn = normalizeProfile({ ...STATE.profile, _lang: "en" });
      }
      if (!STATE.profile && STATE.profileEn) {
        STATE.profile = normalizeProfile(STATE.profileEn);
      }
      if (!STATE.profile && STATE.profileJp) {
        STATE.profile = normalizeProfile(STATE.profileJp);
      }

      if (pkg.resumeEn && typeof pkg.resumeEn === "object") {
        STATE.resumeEn = { ...resumeMetaOnly(pkg.resumeEn), status: pkg.resumeEn.status || "uploaded" };
      }
      if (pkg.resumeJp && typeof pkg.resumeJp === "object") {
        STATE.resumeJp = { ...resumeMetaOnly(pkg.resumeJp), status: pkg.resumeJp.status || "uploaded" };
      }
      if (pkg.resumeHash) STATE.resumeHash = pkg.resumeHash;
      if (pkg.resumeName) STATE.resumeName = pkg.resumeName;
      if (pkg.resumeMime) STATE.resumeMime = pkg.resumeMime;

      if (pkg.resume && pkg.resume.data) {
        try {
          const bin = atob(pkg.resume.data);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const blob = new Blob([bytes], { type: pkg.resume.mime || "application/pdf" });
          const resumeFile = new File([blob], pkg.resume.name || "resume.pdf", { type: pkg.resume.mime || "application/pdf" });
          const hash = pkg.resume.hash || await sha256(await resumeFile.arrayBuffer());
          await storeResumeFile(resumeFile, hash, "en");
          STATE.resumeHash = hash;
          STATE.resumeName = resumeFile.name;
          STATE.resumeMime = resumeFile.type || STATE.resumeMime || "";
          STATE.resumeEn = STATE.resumeEn || { name: resumeFile.name, mime: resumeFile.type || "", hash, uploadedAt: new Date().toISOString(), analyzedAt: null, status: "uploaded" };
          STATE.resumeEn.hash = hash;
          STATE.resumeEn.name = resumeFile.name;
        } catch (e) {
          console.warn("resume blob restore skipped", e);
        }
      }

      if (pkg.applicationNote || pkg.masterNote) STATE.applicationNote = pkg.applicationNote || pkg.masterNote;
      if (Array.isArray(pkg.goals)) STATE.goals = pkg.goals;
      if (pkg.preferences && typeof pkg.preferences === "object") STATE.preferences = { ...STATE.preferences, ...pkg.preferences };
      if (Array.isArray(pkg.jobLevels)) {
        const lv = pkg.jobLevels.filter(x => ["low", "medium", "high"].includes(x));
        if (lv.length) STATE.jobLevels = lv;
      }
      if (Array.isArray(pkg.categories)) STATE.categories = pkg.categories;
      if (Array.isArray(pkg.locationFilters)) STATE.locationFilters = pkg.locationFilters;
      if (pkg.executiveMode != null) STATE.executiveMode = !!pkg.executiveMode;
      if (Array.isArray(pkg.discoveryModes)) STATE.discoveryModes = pkg.discoveryModes;
      if (Array.isArray(pkg.jobs)) STATE.jobs = pkg.jobs.slice(0, 80);
      if (Array.isArray(pkg.bookmarks)) STATE.bookmarks = pkg.bookmarks.slice(0, 100);
      if (pkg.tracker && typeof pkg.tracker === "object") STATE.tracker = { ...STATE.tracker, ...pkg.tracker };
      if (Array.isArray(pkg.history)) STATE.history = pkg.history.slice(0, 50);
      if (pkg.settings && typeof pkg.settings === "object") {
        const ps = { ...pkg.settings };
        delete ps.apifyToken;
        STATE.settings = { ...STATE.settings, ...ps };
      }
      if (["en", "jp", "combined"].includes(pkg.activeProfileLang)) STATE.activeProfileLang = pkg.activeProfileLang;
      else STATE.activeProfileLang = STATE.profileEn ? "en" : (STATE.profileJp ? "jp" : "en");

      STATE.analysisEn = null;
      STATE.analysisJp = null;
      STATE.comparison = pkg.comparison || null;
      rebuildCombinedProfile();

      STATE.packageReady = !!(STATE.profile || STATE.profileEn || STATE.profileJp);
      STATE.analysisDone = STATE.packageReady;
      STATE.flow = "resume";
      STATE.view = "profiles";

      try {
        persist();
      } catch (e1) {
        try {
          STATE.jobs = [];
          STATE.history = [];
          persist();
        } catch (e2) {
          console.warn("persist after import", e2);
        }
      }

      const enOk = !!(STATE.profileEn && (STATE.profileEn.fullName || STATE.profileEn.email));
      const jpOk = !!(STATE.profileJp && (STATE.profileJp.fullName || STATE.profileJp.email));
      say(
        tx(
          "Loaded: English " + (enOk ? "✓" : "—") + " · Japanese " + (jpOk ? "✓" : "—") + ". Edit any field.",
          "読込: 英語 " + (enOk ? "✓" : "—") + " · 日本語 " + (jpOk ? "✓" : "—") + "。各項目を編集できます。"
        ),
        4
      );
      render();
    } catch (err) {
      console.error(err);
      const msg = (err && err.message) ? String(err.message) : "";
      say(
        tx("Import failed: ", "インポート失敗: ") + (msg || tx("Use FindJobNow.fjn or JSON", "FindJobNow.fjn か JSON を使用")),
        5
      );
    }
  }

  function openProfileImportPicker() {
    const existing = document.getElementById("packageInput");
    if (existing) {
      try { existing.value = ""; } catch (_) {}
      existing.click();
      return;
    }
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "application/json,.json,.fjn,text/json,application/zip,.zip,*/*";
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (f) importPackage(f);
    };
    inp.style.cssText = "position:fixed;left:-9999px;opacity:0;width:1px;height:1px;";
    document.body.appendChild(inp);
    inp.click();
    setTimeout(() => { try { inp.remove(); } catch (_) {} }, 4000);
  }



  // ─── Tracker helpers ───────────────────────────────────────────────
  function addToTracker(job, column = "Saved") {
    const cols = ["Saved", "Applied", "Interview", "Offer", "Rejected", "Archived"];
    cols.forEach(c => {
      STATE.tracker[c] = (STATE.tracker[c] || []).filter(x => x.id !== job.id);
    });
    const entry = {
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      url: job.url,
      matchScore: job.matchScore,
      addedAt: new Date().toISOString()
    };
    if (!STATE.tracker[column]) STATE.tracker[column] = [];
    STATE.tracker[column].unshift(entry);
    if (!STATE.bookmarks.find(b => b.id === job.id)) STATE.bookmarks.push(entry);
    persist();
    say(tx(`Saved to ${column}`, `${column}に保存しました`));
  }

  function moveTrackerItem(jobId, fromCol, toCol) {
    const item = (STATE.tracker[fromCol] || []).find(x => x.id === jobId);
    if (!item) return;
    STATE.tracker[fromCol] = STATE.tracker[fromCol].filter(x => x.id !== jobId);
    if (!STATE.tracker[toCol]) STATE.tracker[toCol] = [];
    STATE.tracker[toCol].unshift(item);
    persist();
  }

  // ─── UI helpers ────────────────────────────────────────────────────
  function chk(selected, label, value, group) {
    const on = selected.includes(value);
    return `<div class="chk-item ${on ? "on" : ""}" data-chk-group="${group}" data-chk-value="${value}" role="checkbox" aria-checked="${on}">
      <span class="chk-mark">${on ? "✅" : "⬜"}</span>
      <span class="chk-label">${label}</span>
    </div>`;
  }

  function nextStep(text) {
    return `<div class="next-step"><span class="arrow">👉</span><span class="txt">${text}</span></div>`;
  }

  function matchBadge(score) {
    const cls = score >= 80 ? "high" : score >= 70 ? "mid" : score >= 60 ? "low" : "low";
    const label = score >= 80 ? "Recommended" : score >= 70 ? "Strong" : score >= 60 ? "Possible" : "";
    return `<span class="match-badge ${cls}" title="${label}">${score}%</span>`;
  }

  function jobCard(job, index) {
    const link = /^https?:\/\//i.test(job.url || "");
    const num = (typeof index === "number" && index >= 0) ? `<span class="job-num">#${index + 1}</span> ` : "";
    const level = job.jobLevel || classifyJobLevel(job);
    const levelLabel = { low: tx("Low", "初級"), medium: tx("Medium", "中級"), high: tx("High", "上級"), unclassified: tx("Unclassified", "未分類") }[level] || level;
    const reasons = (job.matchReasons || []).slice(0, 3);
    const others = job.otherPositions || [];
    const more = (job.morePositions && job.morePositions > 0)
      ? `<details class="other-positions"><summary>+${job.morePositions} ${tx("other positions", "件の他ポジション")}</summary>
          <ul>${others.map(o => `<li><a href="${esc(o.url || "#")}" target="_blank" rel="noopener">${esc(o.title)}</a> <span class="muted">${esc(o.location || "")}</span></li>`).join("")}</ul>
         </details>`
      : "";
    let applyUrl = job.url || "";
    if (/greenhouse\.io/i.test(applyUrl) && !/[?&]embed=true/i.test(applyUrl)) {
      applyUrl += (applyUrl.includes("?") ? "&" : "?") + "embed=true";
    }
    return `<article class="job-card" data-job-id="${job.id}" data-company-key="${esc(job.companyKey || normalizeCompanyName(job.company))}">
      ${matchBadge(job.matchScore || 0)}
      <h3>${num}${esc(job.company || job.title)}</h3>
      <div class="company">${tx("Best match", "最良マッチ")}: ${esc(job.title)}</div>
      ${more}
      <div class="job-meta">
        <span class="chip level-${level}">📶 ${esc(levelLabel)}</span>
        ${job.location ? `<span class="chip">📍 ${esc(job.location)}</span>` : ""}
        ${job.workType ? `<span class="chip">🕐 ${esc(job.workType)}</span>` : ""}
        ${job.salary ? `<span class="chip">💰 ${esc(job.salary)}</span>` : ""}
        <span class="chip">📎 ${esc(job.source || "")}</span>
        <span class="chip">${tx("Assisted apply", "アシスト応募")}</span>
      </div>
      <div class="job-meta employer-tags" style="margin-top:4px">
        <span class="chip ${job.ownershipVerified ? "verified" : "unverified"}" title="${esc(job.ownershipEvidence || "")}">🏢 ${esc(tx(
          job.ownershipLabel || "Employer Type Not Verified",
          ({japanese:"日本企業",foreign:"外資系",mixed:"外資・合弁",unknown:"企業区分未確認"})[job.ownership] || "企業区分未確認"
        ))}</span>
        <span class="chip ${job.channelVerified ? "verified" : "unverified"}" title="${esc(job.channelEvidence || "")}">🤝 ${esc(tx(
          job.channelLabel || "Hiring Channel Not Verified",
          ({direct:"直接雇用",agency:"人材紹介",staffing:"派遣",unknown:"採用経路未確認"})[job.channel] || "採用経路未確認"
        ))}</span>
      </div>
      ${reasons.length ? `<div class="match-reasons">${reasons.map(r => `· ${esc(r)}`).join("<br>")}</div>` : ""}
      <div class="job-actions">
        <button type="button" class="btn primary sm" data-open-apply="${job.id}">${tx("Apply", "応募")}</button>
        <button type="button" class="btn secondary sm" data-save-job="${job.id}">${tx("Save company", "企業を保存")}</button>
        ${link
          ? `<a class="btn secondary sm" href="${esc(applyUrl)}" target="_blank" rel="noopener noreferrer" style="grid-column:1 / -1">${tx("Open listing", "求人を開く")}</a>`
          : `<span class="chip" style="grid-column:1 / -1;text-align:center">${tx("Apply link unavailable", "応募リンクなし")}</span>`}
      </div>
    </article>`;
  }

  function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ─── Screens ───────────────────────────────────────────────────────

  function selectedMark(on) { return on ? "✅ Selected" : "⬜ Not Selected"; }
  function selectedValues(values) {
    return (values || []).map(v => `✅ ${esc(v)}`).join(" · ") || tx("None selected", "未選択");
  }
  function currentSearchSettings() {
    const pref = STATE.preferences || {};
    const locs = STATE.locationFilters || [];
    const jobTypes = [["fullTime","Full Time"],["partTime","Part Time"],["contract","Contract"],["temporary","Temporary"],["freelance","Freelance"]];
    const workStyles = [["remote","Remote"],["hybrid","Hybrid"],["onsite","Onsite"]];
    const levels = [["executive","Executive"],["management","Management"],["entryLevel","Entry Level"]];
    const chosen = arr => arr.filter(([k]) => !!pref[k]).map(([,label]) => label);
    const modes = (STATE.discoveryModes || []).map(k => ({travel:"Travel Focus",foreign:"Foreign Companies",embassy:"Embassy / IO",government:"Government"}[k]));
    return `<section class="profile-section fj-settings-panel" aria-label="Current search settings">
      <h3>⚙️ ${tx("CURRENT SEARCH SETTINGS", "現在の検索設定")}</h3>
      <div><strong>${tx("Location", "勤務地")}:</strong> ${selectedValues(locs)}</div>
      <div><strong>${tx("Job Type", "雇用形態")}:</strong> ${selectedValues(chosen(jobTypes))}</div>
      <div><strong>${tx("Work Style", "勤務形態")}:</strong> ${selectedValues(chosen(workStyles))}</div>
      <div><strong>${tx("Level", "職位")}:</strong> ${selectedValues(chosen(levels))}</div>
      <div><strong>${tx("Discovery", "検索対象")}:</strong> ${selectedValues(modes)}</div>
      <button type="button" class="btn secondary sm" id="btnPrefsHome">${tx("Review / Edit Preferences", "希望条件を確認・編集")}</button>
    </section>`;
  }

  function renderPreferences() {
    const s = STATE.settings || {};
    const interests = STATE.careerInterests || [];
    const companyPrefs = STATE.companyPrefs || [];
    const levels = STATE.jobLevels || [];
    const interestOpts = [
      ["travel_tourism", tx("Travel & Tourism", "旅行・観光")],
      ["inbound_tourism", tx("Inbound Tourism", "インバウンド")],
      ["private_tours", tx("Private Tour Arrangements", "個人旅行手配")],
      ["ai_product", tx("AI Product Development", "AIプロダクト")],
      ["software_pm", tx("Software Project Management", "ソフトPM")],
      ["website_pwa_pm", tx("Website & PWA Management", "Web/PWA管理")],
      ["international_partnerships", tx("International Partnerships", "国際提携")],
      ["digital_marketing", tx("Digital Marketing", "デジタルマーケ")],
      ["sns_marketing", tx("SNS Marketing", "SNSマーケ")]
    ];
    const companyOpts = [
      ["foreign_owned", tx("Foreign-owned in Japan", "外資系（日本）")],
      ["international", tx("International companies", "国際企業")],
      ["japanese", tx("Japanese companies", "日系企業")],
      ["multinational", tx("Multinational organizations", "多国籍組織")],
      ["tourism_co", tx("International tourism companies", "国際観光企業")],
      ["global_tech", tx("Global technology companies", "グローバルIT")],
      ["foreign_friendly", tx("Foreign-friendly workplaces", "外国人歓迎")],
      ["english_speaking", tx("English-speaking workplaces", "英語環境")],
      ["multilingual", tx("Multilingual workplaces", "多言語環境")],
      ["overseas_assignment", tx("Overseas assignments", "海外赴任")],
      ["overseas_employment", tx("Overseas employment", "海外就労")],
      ["remote_japan", tx("Remote work from Japan", "日本からリモート")],
      ["accommodation", tx("Jobs with accommodation", "社宅・寮あり")],
      ["housing_allowance", tx("Housing allowances", "住宅手当")],
      ["relocation", tx("Relocation assistance", "転居支援")],
      ["other_benefits", tx("Additional benefits", "その他福利厚生")]
    ];
    const chk = (id, label, checked) =>
      `<label class="chk-item ${checked ? "on" : ""}"><input type="checkbox" data-pref-check="${id}" ${checked ? "checked" : ""}> <span class="chk-mark">${checked ? "✓" : ""}</span> ${label}</label>`;
    return `<div class="screen-enter prefs-v34" style="padding:12px 16px 28px">
      <h2>${tx("Job Preferences", "希望条件")}</h2>
      <p class="hint-line">${tx("Select what you want. Exclusions are ON by default.", "希望を選択。除外は初期オンです。")}</p>

      <section class="card profile-section">
        <h3>${tx("A. Desired jobs", "A. 希望職種")}</h3>
        <div class="chk-grid">${interestOpts.map(([id, lab]) => chk("interest:" + id, lab, interests.includes(id))).join("")}</div>
        <div class="btn-row">
          <button type="button" class="btn secondary sm" id="btnInterestsAll">${tx("Select All", "すべて選択")}</button>
          <button type="button" class="btn secondary sm" id="btnInterestsClear">${tx("Clear", "クリア")}</button>
        </div>
      </section>

      <section class="card profile-section">
        <h3>${tx("B. Desired companies & conditions", "B. 希望企業・条件")}</h3>
        <div class="chk-grid">${companyOpts.map(([id, lab]) => chk("company:" + id, lab, companyPrefs.includes(id))).join("")}</div>
        <div class="btn-row">
          <button type="button" class="btn secondary sm" id="btnCompanyAll">${tx("Select All", "すべて選択")}</button>
          <button type="button" class="btn secondary sm" id="btnCompanyClear">${tx("Clear", "クリア")}</button>
        </div>
      </section>

      <section class="card profile-section">
        <h3>${tx("C. Unwanted jobs (default ON)", "C. 除外する職種（初期オン）")}</h3>
        <label class="switch-row"><input type="checkbox" id="chkExcludeSales" ${s.excludeSales!==false?"checked":""}><span>${tx("Sales", "営業")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeCoding" ${s.excludeCoding!==false?"checked":""}><span>${tx("Programming / Coding", "プログラミング")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeTechSupport" ${s.excludeTechSupport!==false?"checked":""}><span>${tx("Technical Support", "テクニカルサポート")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeCustomerSupport" ${s.excludeCustomerSupport!==false?"checked":""}><span>${tx("Customer Support", "カスタマーサポート")}</span></label>
        <label class="switch-row"><input type="checkbox" id="chkExcludeRoutineService" ${s.excludeRoutineService!==false?"checked":""}><span>${tx("Routine Service Positions", "単純サービス職")}</span></label>
      </section>

      <section class="card profile-section">
        <h3>${tx("Job levels", "レベル")}</h3>
        <div class="chk-grid">
          ${chk("level:low", tx("Average", "平均"), levels.includes("low"))}
          ${chk("level:medium", tx("Middle", "中級"), levels.includes("medium"))}
          ${chk("level:high", tx("High", "上級"), levels.includes("high"))}
        </div>
      </section>

      <div class="btn-row">
        <button type="button" class="btn primary large-btn" id="btnSavePrefs">${tx("Save Preferences", "希望条件を保存")}</button>
        <button type="button" class="btn secondary" id="btnRestoreDefaultPrefs">${tx("Restore Defaults", "初期値に戻す")}</button>
        <button type="button" class="btn ghost" id="btnPrefsToSearch">${tx("Continue to Search", "検索へ進む")}</button>
      </div>
    </div>`;
  }


  function renderOpenWebsites() {
    const links = buildOpenJobWebsiteLinks();
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">${tx("Open Job Websites", "求人サイトを開く")}</h2>
      <p style="color:var(--mu);font-size:13px;margin:0 0 14px">${tx("Direct search links for boards and priority Japan travel employers. Opens in a new tab.", "求人ボードと優先日本旅行・ホスピタリティ企業の直リンク。新しいタブで開きます。")}</p>
      <div class="profile-section">
        ${links.map(l => `<a class="btn secondary" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" style="display:block;margin-bottom:8px;text-align:left">🌐 ${esc(l.name)}</a>`).join("")}
      </div>
      <button type="button" class="btn primary" id="btnBackFromWebsites" style="width:100%;margin-top:8px">${tx("Back", "戻る")}</button>
    </div>`;
  }


  function renderPortals() {
    const selectedModes = STATE.discoveryModes || [];
    const sections = [
      ["realJobs", tx("REAL JOB SOURCES", "実際の求人ソース")],
      ["infoSources", tx("INFORMATION SOURCES", "情報ソース")],
      ["travel", tx("Travel Job Sources", "旅行求人ソース")],
      ["hospitality", tx("Hospitality Job Sources", "ホスピタリティ求人")],
      ["international", tx("International Company Sources", "外資・国際企業")],
      ["government", tx("Government Sources", "政府・公的機関")],
      ["embassy", tx("Embassy Sources", "大使館・国際機関")]
    ];
    const modes = [
      ["travel", tx("Travel Industry", "旅行業界")],
      ["foreign", tx("Foreign Companies in Japan", "外資系日本")],
      ["embassy", tx("Embassy & International Orgs", "大使館・国際機関")],
      ["government", tx("Government & Public Sector", "政府・公共")],
      ["all", tx("All sources", "すべて")]
    ];
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">${tx("Travel Industry Portal", "旅行業界ポータル")}</h2>
      <p style="color:var(--mu);font-size:13px;margin:0 0 12px">${tx("One-click career sources for Japan travel, hospitality, international and government roles.", "日本の旅行・ホスピタリティ・外資・政府のキャリアソース。")}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
        ${modes.filter(([id]) => id !== "all").map(([id, label]) => { const on = selectedModes.includes(id); return `<button type="button" class="chk-item ${on ? "on" : ""}" data-discovery="${id}">${on ? "✅" : "⬜"} ${label} <small>${selectedMark(on)}</small></button>`; }).join("")}
      </div>
      ${sections.map(([key, title]) => {
        const items = (CAREER_PORTALS[key] || []);
        return `<section class="profile-section" style="margin-bottom:12px">
          <h3 style="margin:0 0 8px">${title}</h3>
          ${items.map(it => `<a class="btn secondary" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="display:block;margin-bottom:6px;text-align:left">🌐 ${esc(it.name)} <span style="font-size:11px;color:var(--mu)">${esc(it.note || "")}</span></a>`).join("")}
        </section>`;
      }).join("")}
      <section class="profile-section">
        <h3 style="margin:0 0 8px">${tx("International Opportunities", "国際キャリア")}</h3>
        <a class="btn secondary" href="https://www.mofa.go.jp/" target="_blank" rel="noopener" style="display:block;margin-bottom:6px;text-align:left">MOFA Careers</a>
        <a class="btn secondary" href="https://www.jetro.go.jp/" target="_blank" rel="noopener" style="display:block;margin-bottom:6px;text-align:left">JETRO Careers</a>
        <a class="btn secondary" href="https://www.jica.go.jp/" target="_blank" rel="noopener" style="display:block;margin-bottom:6px;text-align:left">JICA Careers</a>
        <a class="btn secondary" href="https://careers.un.org/" target="_blank" rel="noopener" style="display:block;margin-bottom:6px;text-align:left">UN Jobs</a>
        <a class="btn secondary" href="https://helloworldjapan.com/en/job" target="_blank" rel="noopener" style="display:block;margin-bottom:6px;text-align:left">HelloWorld Japan Jobs</a>
        <a class="btn secondary" href="https://jsite.mhlw.go.jp/tokyo-foreigner/" target="_blank" rel="noopener" style="display:block;margin-bottom:6px;text-align:left">Tokyo Employment Service Center for Foreigners</a>
      </section>
      <button type="button" class="btn primary" id="btnPortalToJobs" style="width:100%;margin-top:8px">${tx("Find Real Opportunities", "実際の求人を探す")}</button>
    </div>`;
  }


  function workflowSteps() {
    // V24.2 visible step system
    const steps = [
      { id: "upload", n: 1, en: "Upload Resume", jp: "履歴書" },
      { id: "profile", n: 2, en: "Review Profile", jp: "プロフィール" },
      { id: "preferences", n: 3, en: "Job Preferences", jp: "希望条件" },
      { id: "jobs", n: 4, en: "Find Opportunities", jp: "求人検索" },
      { id: "apply", n: 5, en: "Apply", jp: "応募" },
      { id: "tracker", n: 6, en: "Tracker", jp: "追跡" }
    ];
    const map = {
      landing: 1, upload: 1,
      profile: 2,
      preferences: 3, goals: 3, categories: 3,
      jobs: 4, websites: 4, portals: 4, home: 4,
      apply: 5,
      tracker: 6
    };
    const cur = map[STATE.view] || 1;
    return `<div class="workflow-steps" style="display:flex;gap:4px;overflow-x:auto;padding:8px 0 12px;font-size:11px">
      ${steps.map(s => {
        const active = s.n === cur;
        const done = s.n < cur;
        const mark = done ? "✅" : (active ? "▶" : "⬜");
        return `<button type="button" data-step-go="${s.id}" style="flex:0 0 auto;padding:6px 8px;border-radius:8px;border:1px solid ${active?"var(--gold,#D4B36A)":"var(--bd,#1a2a40)"};background:${active?"rgba(212,179,106,0.15)":"transparent"};color:inherit;font-size:11px">
          ${mark} ${s.n}. ${tx(s.en, s.jp)}
        </button>`;
      }).join("")}
    </div>`;
  }

  function renderLanding() {
    return `<div class="screen-enter landing-hero v33-home">
      <h1>FindJob <span style="color:var(--ac)">Now</span></h1>
      <p class="sub">${tx(
        "Find suitable jobs in Japan and prepare applications easily. Private — everything stays on this device.",
        "日本で合う求人を見つけ、応募を簡単に。プライベート — すべてこの端末に保存。"
      )}</p>
      <ol class="workflow-steps-list">
        <li><strong>${tx("STEP 1", "ステップ1")}</strong> — ${tx("Upload English resume", "英文履歴書をアップロード")}</li>
        <li><strong>${tx("STEP 2", "ステップ2")}</strong> — ${tx("Analyze and review profile", "分析してプロフィール確認")}</li>
        <li><strong>${tx("STEP 3", "ステップ3")}</strong> — ${tx("Choose how to search", "検索方法を選ぶ")}</li>
        <li><strong>${tx("STEP 4", "ステップ4")}</strong> — ${tx("Review matching vacancies", "マッチした求人を確認")}</li>
        <li><strong>${tx("STEP 5", "ステップ5")}</strong> — ${tx("Prepare and apply", "準備して応募")}</li>
      </ol>
      <div class="landing-actions">
        <button type="button" class="btn primary pulse large-btn" id="btnUploadResumePrimary">📄 ${tx("UPLOAD ENGLISH RESUME", "英文履歴書をアップロード")}</button>
        <button type="button" class="btn secondary large-btn" id="btnSearchEasy">✨ ${tx("Easy Apply (no resume)", "かんたん応募（履歴書なし）")}</button>
        <button type="button" class="btn ghost" id="btnLoadProfile">${tx("Load Saved Profile", "保存済みプロフィールを読込")}</button>
        <button type="button" class="btn ghost" id="btnOpenSettings">${tx("Settings", "設定")}</button>
      </div>
      <p class="hint-line">${tx("English resume is primary. Japanese profile is generated after analysis. Existing Japanese resumes are preserved.", "英文履歴書がメインです。分析後に日本語プロフィールを作成します。既存の日本語履歴書は保持されます。")}</p>
      <input type="file" id="resumeInput" accept=".pdf,.docx,.doc,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" class="hidden" aria-hidden="true">
    </div>`;
  }
  function renderUploadDone() {
    return `<div class="screen-enter" style="padding:20px 16px">
      <div style="text-align:center;padding:24px 0">
        <div style="font-size:48px">✅</div>
        <h2 style="margin:8px 0">${tx("Resume Uploaded", "履歴書をアップロードしました")}</h2>
        <p style="color:var(--mu)">${esc(STATE.resumeName || "")}</p>
      </div>
      ${nextStep(tx("Analyzing resume…", "履歴書を分析中…"))}
    </div>`;
  }

  function renderProfileForm(editable = true) {
    const p = STATE.profile || {};
    const fs = (p.analysisMeta && p.analysisMeta.fieldStatus) || {};
    const statusMark = (key) => {
      const s = fs[key];
      if (s === "ok") return `<span class="fld-status ok" title="Extracted">✅</span>`;
      if (s === "missing") return `<span class="fld-status miss" title="Not found in resume">⬜</span>`;
      return `<span class="fld-status unk" title="Needs verification">⚠️</span>`;
    };
    const field = (key, label, type = "text") => {
      const val = Array.isArray(p[key]) ? p[key].join(", ") : (p[key] ?? "");
      const mark = statusMark(key);
      if (type === "textarea") {
        return `<div class="field-row"><label>${mark} ${label}</label><textarea data-pf="${key}" ${editable ? "" : "readonly"}>${esc(val)}</textarea></div>`;
      }
      return `<div class="field-row"><label>${mark} ${label}</label><input type="${type}" data-pf="${key}" value="${esc(val)}" ${editable ? "" : "readonly"}></div>`;
    };
    const entryCount = (p.workHistoryEntries && p.workHistoryEntries.length) || 0;
    const metaLine = p.analysisMeta
      ? tx(`Resume analysis: ${entryCount} work block(s) · text ${p.analysisMeta.textLength || 0} chars`,
          `履歴書分析: 職歴ブロック ${entryCount} · 文字数 ${p.analysisMeta.textLength || 0}`)
      : "";
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">${tx("Resume Analysis Results", "履歴書分析結果")}</h2>
      <p style="color:var(--mu);font-size:13px;margin:0 0 8px">${tx("Extracted on this device only. Empty fields were not found — nothing was invented. Edit freely.", "この端末のみで抽出。空欄は履歴書に無かった項目です（推測しません）。自由に編集できます。")}</p>
      <p style="font-size:12px;color:var(--mu);margin:0 0 12px">✅ ${tx("Extracted", "抽出済")} · ⚠️ ${tx("Check", "要確認")} · ⬜ ${tx("Not found", "未検出")}${metaLine ? " · " + metaLine : ""}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
        <button type="button" class="btn secondary sm" id="btnAnalyzeAgain">${tx("Analyze Again", "再分析")}</button>
        <button type="button" class="btn secondary sm" id="btnUploadAnother">${tx("Upload Another", "別の履歴書")}</button>
      </div>
      <div class="profile-section">
        <h3>${tx("Identity", "基本情報")}</h3>
        ${field("fullName", tx("Full Name", "氏名"))}
        ${field("email", "Email", "email")}
        ${field("phone", tx("Phone", "電話"))}
        ${field("currentLocation", tx("Current Location", "現在地"))}
        ${field("nationality", tx("Nationality", "国籍"))}
        ${field("visaStatus", tx("Visa Status", "ビザ状況"))}
      </div>
      <div class="profile-section">
        <h3>${tx("Experience", "経験")}</h3>
        ${field("yearsExperience", tx("Years Experience", "経験年数"), "number")}
        ${field("seniority", tx("Seniority", "職位レベル"))}
        ${field("skills", tx("Skills (comma-separated)", "スキル（カンマ区切り）"))}
        ${field("languages", tx("Languages", "言語"))}
        ${field("languageProficiency", tx("Language certificates (e.g. JLPT)", "語学資格（JLPT等）"))}
        ${field("education", tx("Education", "学歴"), "textarea")}
        ${field("workHistory", tx("Work History (all entries kept)", "職歴（全件保持）"), "textarea")}
        ${field("certifications", tx("Certifications", "資格・認定"))}
      </div>
      <div class="profile-section">
        <h3>${tx("Preferences & Flags", "希望・フラグ")}</h3>
        ${field("preferredRoles", tx("Preferred Roles", "希望職種"))}
        ${field("preferredIndustries", tx("Preferred Industries", "希望業界"))}
        ${field("linkedin", "LinkedIn")}
        ${field("website", "Website")}
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;font-size:13px">
          <span>${p.executiveLevel ? "✅" : "⬜"} Executive</span>
          <span>${p.managementLevel ? "✅" : "⬜"} Management</span>
          <span>${p.travelIndustryExperience ? "✅" : "⬜"} Travel</span>
          <span>${p.tourismExperience ? "✅" : "⬜"} Tourism</span>
          <span>${p.hospitalityExperience ? "✅" : "⬜"} Hospitality</span>
          <span>${p.technologyExperience ? "✅" : "⬜"} Technology</span>
        </div>
      </div>
      <div class="profile-section">
        <h3>${tx("Default Application Note", "デフォルト応募文")}</h3>
        <div class="field-row">
          <textarea id="noteEditor" style="min-height:180px">${esc(STATE.applicationNote || DEFAULT_NOTE)}</textarea>
        </div>
      </div>
      ${nextStep(tx("Confirm profile, then set job preferences", "プロフィールを確定して希望条件へ"))}
      <button type="button" class="btn primary pulse" id="btnSaveProfile" style="width:100%;min-height:52px;margin-top:8px">
        ✅ ${tx("Confirm Profile", "プロフィールを確定")}
      </button>
      <button type="button" class="btn secondary" id="btnFindJobsFromProfile" style="width:100%;min-height:48px;margin-top:10px">
        ⚙️ ${tx("Edit Preferences & Search", "希望条件を編集して検索")}
      </button>
    </div>`;
  }

  function renderNoResumeGoals() {
    return renderGuidedSearch();
  }

  function renderNoResumeCategories() {
    return renderGuidedSearch();
  }

  function renderNoResumeWizard() {
    return renderGuidedSearch();
  }

  /** V30 Phase 1: unified guided search (easy + experience share the same wizard). */
  function renderGuidedSearch() {
    const totalSteps = 8;
    const step = Math.min(totalSteps, Math.max(1, STATE.guidedStep || STATE.noResumeStep || 1));
    STATE.guidedStep = step;
    const mode = STATE.searchEntryMode || "easy";
    const modeLabel = mode === "experience"
      ? tx("Search by experience", "経験から検索")
      : tx("Find easy jobs", "簡単な仕事");

    // Expanded categories (V30)
    const catGroups = [
      { title: tx("Restaurants & Cafes", "飲食・カフェ"), items: [
        ["restaurant-staff", "Restaurant Staff", "レストランスタッフ"],
        ["kitchen-assistant", "Kitchen Assistant", "キッチン補助"],
        ["hall-staff", "Hall Staff", "ホールスタッフ"],
        ["dishwasher", "Dishwasher", "洗い場"],
        ["cafe-staff", "Cafe Staff", "カフェスタッフ"],
        ["food-prep", "Food Preparation", "調理補助"],
        ["restaurant-supervisor", "Restaurant Supervisor", "店舗リーダー"]
      ]},
      { title: tx("Hotels & Hospitality", "ホテル・宿泊"), items: [
        ["hotel-reception", "Hotel Reception", "フロント"],
        ["housekeeping", "Housekeeping", "客室清掃"],
        ["room-attendant", "Room Attendant", "ルームアテンダント"],
        ["guest-services", "Guest Services", "ゲストサービス"],
        ["hotel-reservations", "Reservations", "予約"],
        ["hotel-supervisor", "Hotel Supervisor", "ホテル管理"]
      ]},
      { title: tx("Retail", "販売"), items: [
        ["store-staff", "Store Staff", "店舗スタッフ"],
        ["cashier", "Cashier", "レジ"],
        ["supermarket", "Supermarket", "スーパー"],
        ["convenience-store", "Convenience Store", "コンビニ"],
        ["sales-assistant", "Sales Assistant", "販売補助"],
        ["stock", "Stock Replenishment", "品出し"]
      ]},
      { title: tx("Warehouse & Logistics", "倉庫・物流"), items: [
        ["packing", "Packing", "梱包"],
        ["sorting", "Sorting", "仕分け"],
        ["picking", "Picking", "ピッキング"],
        ["warehouse-assistant", "Warehouse Assistant", "倉庫補助"],
        ["delivery-support", "Delivery Support", "配送補助"]
      ]},
      { title: tx("Office", "事務"), items: [
        ["data-entry", "Data Entry", "データ入力"],
        ["office-assistant", "Office Assistant", "事務補助"],
        ["reception", "Reception", "受付"],
        ["admin-support", "Administrative Support", "総務補助"]
      ]},
      { title: tx("Tourism & Travel", "観光・旅行"), items: [
        ["travel-assistant", "Travel Assistant", "旅行アシスタント"],
        ["tour-support", "Tour Support", "ツアーサポート"],
        ["tourism-ops", "Tourism Operations", "観光オペレーション"],
        ["travel-consultant", "Travel Consultant", "旅行コンサルタント"]
      ]},
      { title: tx("Other", "その他"), items: [
        ["cleaning", "Cleaning", "清掃"],
        ["customer-service", "Customer Service", "カスタマーサービス"],
        ["call-center", "Call Center", "コールセンター"],
        ["factory-assistant", "Factory Assistant", "工場補助"],
        ["general-support", "General Support", "一般サポート"],
        ["remote-work", "Remote Work", "リモート"],
        ["technology", "Technology / IT", "テクノロジー"]
      ]}
    ];

    const locs = ["Tokyo", "Nerima", "Ikebukuro", "Shinjuku", "Shibuya", "Toshima", "Nakano", "Itabashi", "Saitama", "Yokohama", "Osaka", "Anywhere Japan", "Remote"];
    const chip = (on, label) => `${on ? "✅" : "⬜"} ${label}`;

    let body = "";
    if (step === 1) {
      // Difficulty
      const diffs = [
        ["easy", "Easy entry / No experience required", "未経験歓迎・簡単"],
        ["basic", "Basic experience", "基礎経験"],
        ["intermediate", "Intermediate", "中級"],
        ["management", "Management", "管理職"],
        ["executive", "Executive", "幹部"],
        ["any", "Any level", "レベル指定なし"]
      ];
      if (mode === "easy") {
        // Pre-select easy if not set
        if (!STATE.difficulty || STATE.difficulty === "any") STATE.difficulty = "easy";
      }
      body = `
        <h2 style="margin:0 0 4px">${tx("Job difficulty", "仕事の難易度")}</h2>
        <p style="color:var(--mu);font-size:13px;margin:0 0 12px">${tx(
          "Your choice overrides any seniority inferred from a resume. We do not assume experienced people only want senior roles.",
          "選択は履歴書から推定した職位より優先されます。経験者でも簡単な仕事を選べます。"
        )}</p>
        <div class="chk-grid">
          ${diffs.map(([id, en, jp]) => {
            const on = (STATE.difficulty || "any") === id;
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-gs-diff="${id}">${chip(on, tx(en, jp))}</button>`;
          }).join("")}
        </div>`;
    } else if (step === 2) {
      body = `
        <h2 style="margin:0 0 4px">${tx("Job categories", "職種カテゴリ")}</h2>
        <p style="color:var(--mu);font-size:13px;margin:0 0 12px">${tx("Select one or more. Software jobs only appear if Technology is selected.", "1つ以上選択。テクノロジーを選ばない限りソフト職は出ません。")}</p>
        ${catGroups.map(g => `
          <div style="margin-bottom:14px">
            <div style="font-size:12px;font-weight:800;color:var(--ac);margin-bottom:6px">${g.title}</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${g.items.map(([v, en, jp]) => {
                const on = (STATE.categories || []).includes(v);
                return `<button type="button" class="chk-item ${on ? "on" : ""}" data-nr-cat="${v}">${chip(on, tx(en, jp))}</button>`;
              }).join("")}
            </div>
          </div>`).join("")}`;
    } else if (step === 3) {
      body = `
        <h2 style="margin:0 0 4px">${tx("Location", "勤務地")}</h2>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${locs.map(l => {
            const on = (STATE.locationFilters || []).includes(l);
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-nr-loc="${esc(l)}">${chip(on, l)}</button>`;
          }).join("")}
        </div>`;
    } else if (step === 4) {
      const pref = STATE.preferences || {};
      const emp = [
        ["fullTime", "Full-time / Permanent", "正社員"],
        ["partTime", "Part-time", "パート"],
        ["hourly", "Hourly", "時給"],
        ["contract", "Contract", "契約"],
        ["temporary", "Temporary / Dispatch", "派遣・臨時"],
        ["any", "Any", "指定なし"]
      ];
      body = `
        <h2 style="margin:0 0 4px">${tx("Employment type", "雇用形態")}</h2>
        <div class="chk-grid">
          ${emp.map(([k, en, jp]) => {
            const on = k === "any" ? !!pref.any : !!(pref[k] || (k === "hourly" && pref.partTime));
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-nr-emp="${k}">${chip(on, tx(en, jp))}</button>`;
          }).join("")}
        </div>`;
    } else if (step === 5) {
      const hours = [
        ["morning", "Morning", "朝"],
        ["afternoon", "Afternoon", "昼"],
        ["evening", "Evening", "夕方"],
        ["night", "Night", "夜"],
        ["flexible", "Flexible", "柔軟"],
        ["weekends", "Weekends", "週末"],
        ["weekdays", "Weekdays", "平日"]
      ];
      const cur = STATE.workingHours || [];
      body = `
        <h2 style="margin:0 0 4px">${tx("Working hours (optional)", "勤務時間（任意）")}</h2>
        <div class="chk-grid">
          ${hours.map(([id, en, jp]) => {
            const on = cur.includes(id);
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-gs-hours="${id}">${chip(on, tx(en, jp))}</button>`;
          }).join("")}
        </div>`;
    } else if (step === 6) {
      const langs = [
        ["none", "Japanese not required", "日本語不要"],
        ["basic", "Basic Japanese", "簡単な日本語"],
        ["N5", "JLPT N5", "JLPT N5"],
        ["N4", "JLPT N4", "JLPT N4"],
        ["N3", "JLPT N3", "JLPT N3"],
        ["N2", "JLPT N2", "JLPT N2"],
        ["N1", "JLPT N1", "JLPT N1"],
        ["english", "English-speaking workplace", "英語職場"],
        ["any", "Any / Not specified", "指定なし"]
      ];
      body = `
        <h2 style="margin:0 0 4px">${tx("Japanese language level", "日本語レベル")}</h2>
        <p style="color:var(--mu);font-size:13px;margin:0 0 12px">${tx("We never assume ability from nationality or resume language.", "国籍や履歴書の言語から能力を仮定しません。")}</p>
        <div class="chk-grid">
          ${langs.map(([id, en, jp]) => {
            const on = (STATE.languageRequirement || "any") === id;
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-nr-lang="${id}">${chip(on, tx(en, jp))}</button>`;
          }).join("")}
        </div>`;
    } else if (step === 7) {
      const exps = [
        ["none", "No experience required", "未経験可"],
        ["training", "Training provided", "研修あり"],
        ["some", "Some experience", "多少の経験"],
        ["experienced", "Experienced", "経験者"],
        ["any", "Any", "指定なし"]
      ];
      const apps = [
        ["direct", "Direct employer only", "直接雇用のみ"],
        ["agency", "Agencies accepted", "人材紹介OK"],
        ["either", "Either", "どちらでも"],
        ["simple", "Simple application preferred", "簡単な応募を優先"],
        ["no_resume", "No resume required (where advertised)", "履歴書不要（掲載がある場合）"]
      ];
      body = `
        <h2 style="margin:0 0 4px">${tx("Experience & application", "経験・応募方法")}</h2>
        <p style="font-size:13px;font-weight:700;margin:8px 0 6px">${tx("Experience preference", "経験の希望")}</p>
        <div class="chk-grid" style="margin-bottom:14px">
          ${exps.map(([id, en, jp]) => {
            const on = (STATE.experiencePreference || "any") === id;
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-gs-exp="${id}">${chip(on, tx(en, jp))}</button>`;
          }).join("")}
        </div>
        <p style="font-size:13px;font-weight:700;margin:8px 0 6px">${tx("Application preference", "応募の希望")}</p>
        <div class="chk-grid">
          ${apps.map(([id, en, jp]) => {
            const on = (STATE.applicationPreference || "either") === id;
            return `<button type="button" class="chk-item ${on ? "on" : ""}" data-gs-app="${id}">${chip(on, tx(en, jp))}</button>`;
          }).join("")}
        </div>`;
    } else {
      // Review
      const pref = STATE.preferences || {};
      const empBits = [];
      if (pref.fullTime) empBits.push(tx("Full-time", "正社員"));
      if (pref.partTime || pref.hourly) empBits.push(tx("Part-time / Hourly", "パート・時給"));
      if (pref.contract) empBits.push(tx("Contract", "契約"));
      if (pref.temporary) empBits.push(tx("Temporary", "派遣"));
      if (pref.any || !empBits.length) empBits.push(tx("Any", "指定なし"));
      const rows = [
        [tx("Mode", "モード"), modeLabel],
        [tx("Difficulty", "難易度"), STATE.difficulty || "any"],
        [tx("Categories", "カテゴリ"), (STATE.categories || []).join(", ") || "—"],
        [tx("Locations", "勤務地"), (STATE.locationFilters || []).join(", ") || "—"],
        [tx("Employment", "雇用形態"), empBits.join(", ")],
        [tx("Hours", "時間"), (STATE.workingHours || []).join(", ") || tx("Any", "指定なし")],
        [tx("Language", "言語"), STATE.languageRequirement || "any"],
        [tx("Experience pref.", "経験希望"), STATE.experiencePreference || "any"],
        [tx("Application pref.", "応募希望"), STATE.applicationPreference || "either"]
      ];
      body = `
        <h2 style="margin:0 0 4px">${tx("Review search", "検索条件の確認")}</h2>
        <p style="color:var(--mu);font-size:13px;margin:0 0 12px">${tx("Edit below or confirm. Searching starts only after Confirm & Search on the next dialog.", "下で修正するか確定。次の確認ダイアログで「確定して検索」するまで検索は始まりません。")}</p>
        <div class="fj-confirm-grid">
          ${rows.map(([k,v]) => `<div class="fj-confirm-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join("")}
        </div>`;
    }

    const canNext = step === 2 ? (STATE.categories || []).length > 0 : true;

    return `<div class="screen-enter" style="padding:16px">
      <div style="font-size:12px;color:var(--ac);font-weight:700;margin-bottom:8px">${tx(`Step ${step} of ${totalSteps}`, `ステップ ${step} / ${totalSteps}`)} · ${modeLabel}</div>
      ${body}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px">
        <button type="button" class="btn secondary" id="btnNrBack" ${step <= 1 ? "disabled" : ""}>${tx("Back", "戻る")}</button>
        ${step < totalSteps
          ? `<button type="button" class="btn primary" id="btnNrNext" ${!canNext ? "disabled" : ""}>${tx("Next", "次へ")}</button>`
          : `<button type="button" class="btn primary pulse" id="btnNrConfirmSearch">${tx("Confirm & Search", "確定して検索")}</button>`}
      </div>
      ${step === totalSteps ? `<button type="button" class="btn secondary" id="btnGsEdit" style="width:100%;margin-top:8px">${tx("Edit categories", "カテゴリを編集")}</button>` : ""}
      ${step === 2 && !(STATE.categories || []).length ? `<p style="font-size:12px;color:var(--warn,#FACC15);margin-top:10px">${tx("Select at least one category.", "カテゴリを1つ以上選んでください。")}</p>` : ""}
    </div>`;
  }

  function renderHome() {
    const p = STATE.profile;
    const hasResume = !!(STATE.resumeEn && STATE.resumeEn.status) || !!STATE.resumeHash;
    const firstName = (p?.fullName || tx("there", "ゲスト")).split(" ")[0];
    const s = STATE.settings || {};
    const exS = s.excludeSales !== false;
    const exC = s.excludeCoding !== false;
    return `<div class="screen-enter v33-home">
      <div class="home-welcome">
        <h1>${tx("Welcome", "ようこそ")}, ${esc(firstName)}</h1>
        <p class="sub">${tx("Find suitable jobs in Japan and prepare applications easily.", "日本で合う求人を見つけ、応募を準備しましょう。")}</p>
      </div>
      <section class="card step-card">
        <h2>${tx("STEP 1 — Upload English Resume", "ステップ1 — 英文履歴書")}</h2>
        <p>${hasResume
          ? tx("Resume on file. You can replace it anytime.", "履歴書は保存済みです。いつでも差し替えできます。")
          : tx("Upload PDF, DOCX, or TXT. Japanese resume is optional and preserved if already stored.", "PDF / DOCX / TXT をアップロード。日本語履歴書は任意（既にある場合は保持）。")}</p>
        <div class="btn-row">
          <button type="button" class="btn primary large-btn" id="btnGoResumes">${hasResume ? tx("Manage Resume", "履歴書を管理") : tx("UPLOAD ENGLISH RESUME", "英文履歴書をアップロード")}</button>
          <button type="button" class="btn secondary" id="btnGoProfiles">${tx("Review Profile", "プロフィール確認")}</button>
        </div>
      </section>
      <section class="card step-card">
        <h2>${tx("STEP 3 — Choose How to Search", "ステップ3 — 検索方法を選ぶ")}</h2>
        <div class="search-choice-grid">
          <button type="button" class="choice-card" id="btnSmartApply">
            <span class="choice-title">${tx("SMART APPLY", "スマート応募")}</span>
            <span class="choice-desc">${tx("Find jobs matching my resume.", "履歴書に合う求人を探す。")}</span>
          </button>
          <button type="button" class="choice-card" id="btnEasyApply">
            <span class="choice-title">${tx("EASY APPLY", "かんたん応募")}</span>
            <span class="choice-desc">${tx("Find jobs using my preferences.", "希望条件から求人を探す。")}</span>
          </button>
          <button type="button" class="choice-card" id="btnSearchJobsChoice">
            <span class="choice-title">${tx("SEARCH JOBS", "求人サイト")}</span>
            <span class="choice-desc">${tx("Browse Japanese job websites.", "日本の求人サイトを見る。")}</span>
          </button>
        </div>
        <p class="hint-line">${tx("Exclusions:", "除外:")} ${exS ? tx("Sales OFF", "営業除外") : tx("Sales ON", "営業含む")} · ${exC ? tx("Coding OFF", "開発除外") : tx("Coding ON", "開発含む")}</p>
      </section>
      <section class="card step-card">
        <h2>${tx("Next", "次へ")}</h2>
        <div class="btn-row">
          <button type="button" class="btn secondary" id="btnGoJobs">${tx("Review Matching Vacancies", "マッチした求人を確認")}</button>
          <button type="button" class="btn secondary" id="btnGoApply">${tx("Prepare Application", "応募準備")}</button>
          <button type="button" class="btn ghost" id="btnOpenSettingsHome">${tx("Settings", "設定")}</button>
        </div>
      </section>
    </div>`;
  }
  function renderSources() {
    const realJobs = [
      ["HelloWorld Japan", "https://helloworldjapan.com/en/job"],
      ["CareerCross", "https://www.careercross.com/en/"],
      ["Daijob", "https://www.daijob.com/en/"],
      ["Jobs In Japan", "https://jobsinjapan.com/"],
      ["GaijinPot", "https://jobs.gaijinpot.com/"],
      ["HotelCareer", "https://www.hotelcareer.jp/"],
      ["Indeed Japan", "https://jp.indeed.com/"],
      ["LinkedIn", "https://www.linkedin.com/jobs/search/?location=Japan"],
      ["Booking Careers", "https://careers.booking.com/"],
      ["Expedia Careers", "https://careers.expediagroup.com/"],
      ["Agoda Careers", "https://careers.agoda.com/"],
      ["Hilton Careers", "https://jobs.hilton.com/"],
      ["Marriott Careers", "https://careers.marriott.com/"],
      ["Hyatt Careers", "https://careers.hyatt.com/"],
      ["JTB Careers", "https://www.jtbcorp.jp/jp/recruit/"],
      ["HIS Careers", "https://www.his.co.jp/company/recruit/"]
    ];
    const infoSources = [
      ["MOFA", "https://www.mofa.go.jp/"],
      ["JETRO", "https://www.jetro.go.jp/"],
      ["JICA", "https://www.jica.go.jp/"],
      ["JNTO", "https://www.japan.travel/en/"],
      ["Tokyo Convention Bureau", "https://www.tcvb.or.jp/"],
      ["Tokyo Employment Service Center for Foreigners", "https://jsite.mhlw.go.jp/tokyo-foreigner/"]
    ];
    const international = [
      ["Airbnb Careers", "https://careers.airbnb.com/"],
      ["Klook Careers", "https://www.klook.com/en-US/careers/"],
      ["Google Japan Careers", "https://careers.google.com/locations/tokyo/"],
      ["Microsoft Careers", "https://careers.microsoft.com/"],
      ["Amazon Japan Jobs", "https://www.amazon.jobs/en/locations/tokyo-japan"],
      ["Accenture Japan", "https://www.accenture.com/jp-ja/careers"],
      ["Rakuten Careers", "https://corp.rakuten.co.jp/careers/"],
      ["UN Careers", "https://careers.un.org/"]
    ];
    const government = [
      ["MOFA", "https://www.mofa.go.jp/"],
      ["JETRO", "https://www.jetro.go.jp/"],
      ["JICA", "https://www.jica.go.jp/"],
      ["JNTO", "https://www.japan.travel/en/"],
      ["Tokyo Convention Bureau", "https://www.tcvb.or.jp/"]
    ];
    const link = (n, u) => `<a class="source-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span class="src-icon">🔗</span><span>${esc(n)}</span></a>`;
    const section = (title, items) => `<section class="profile-section" style="margin-bottom:12px">
      <h3 style="margin:0 0 8px">${title}</h3>
      <div class="source-list">${items.map(([n,u]) => link(n,u)).join("")}</div>
    </section>`;
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">🌐 ${tx("Job Sources", "求人ソース")}</h2>
      <p style="color:var(--mu);font-size:13px;margin:0 0 14px">${tx("Real job boards and reference sources for Japan travel, hospitality, and international roles.", "日本の旅行・ホスピタリティ・国際キャリア向けの実求人ボードと情報ソース。")}</p>
      ${section(tx("REAL JOB SOURCES", "実際の求人ソース"), realJobs)}
      ${section(tx("INFORMATION SOURCES", "情報ソース"), infoSources)}
      ${section(tx("INTERNATIONAL SOURCES", "国際ソース"), international)}
      ${section(tx("GOVERNMENT SOURCES", "政府ソース"), government)}
      <button type="button" class="btn primary" id="btnSourcesToJobs" style="width:100%;margin-top:8px;min-height:48px">${tx("Find Real Opportunities", "実際の求人を探す")}</button>
      <button type="button" class="btn secondary" id="btnSourcesBack" style="width:100%;margin-top:8px">${tx("Back", "戻る")}</button>
    </div>`;
  }

  function renderJobs() {
    const jobs = STATE.jobs || [];
    const part = partitionJobsNoRepeat(jobs);
    const tokyoPriority = part.tokyoPriority;
    let recommended = part.recommended;
    if (!recommended.length && jobs.length) recommended = part.allUnique.slice(0, 10);
    const strong = part.strong;
    const possible = part.possible;
    const average = part.average || [];
    const middle = part.middle || [];
    const high = part.high || [];
    const sortedAll = part.allUnique;
    const partTime = (STATE.goals || []).includes("part-time");
    const displayMode = STATE.jobDisplayMode || "group";
    const levelSection = (titleEn, titleJp, list, target) => {
      const n = list.length;
      const note = n < target
        ? tx(n + " verified positions found. " + (target - n) + " additional unavailable.",
             n + "件の確認済み求人。追加 " + (target - n) + " 件は見つかりませんでした。")
        : tx(n + " positions", n + "件");
      return `<section class="job-level-section card" style="margin:12px 0;padding:12px">
        <h3 style="margin:0 0 6px;color:var(--ac)">${tx(titleEn, titleJp)} <span style="font-size:12px;color:var(--mu);font-weight:600">${note}</span></h3>
        <div class="job-list">${n ? list.map((j,i) => jobCard(j,i)).join("") : `<p class="hint-line">${tx("No verified positions in this category yet.", "この区分の確認済み求人はまだありません。")}</p>`}</div>
      </section>`;
    };
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div><h2 style="margin:0">${tx("Jobs", "求人")} <span style="font-size:13px;color:var(--mu);font-weight:600">${jobs.length}</span></h2>
        <div style="font-size:12px;color:var(--mu)">${STATE.lastFetch ? tx("Updated", "更新") + ": " + new Date(STATE.lastFetch).toLocaleString() : tx("Not searched yet", "未検索")}</div></div>
        <button type="button" class="btn secondary sm" id="btnJapanDeepSearchJobs" title="Japan Deep Search">🇯🇵</button>
        <button type="button" class="btn secondary sm" id="btnRefreshJobsIcon" title="Re-search">🔄</button>
      </div>
      <section class="profile-section fj-filters-used filters-bar" aria-label="Active filters">
        <div class="filters-compact-head">
          <div class="filters-summary-line">
            <span class="filters-label">🔎 ${tx("Filters", "条件")}</span>
            <span class="filters-chips">${esc(activeFilterSummary())}</span>
          </div>
          ${filtersStale() ? `<div class="filter-stale-hint">⚠️ ${tx("Filters changed. Tap Re-search.", "条件が変わりました。「再検索」をタップ。")}</div>` : ""}
          <div class="filters-action-row">
            <button type="button" class="btn primary sm" id="btnRefreshJobs">${tx("Re-search", "再検索")}</button>
            <button type="button" class="btn secondary sm" id="btnPrefsJobs">${tx("Edit", "編集")}</button>
            <button type="button" class="btn secondary sm" id="btnClearFilters">${tx("Clear", "クリア")}</button>
          </div>
        </div>
      </section>
      ${levelSection("AVERAGE-LEVEL POSITIONS", "平均レベルの求人", average, 10)}
      ${levelSection("MIDDLE-LEVEL POSITIONS", "中級レベルの求人", middle, 10)}
      ${levelSection("HIGH-LEVEL POSITIONS", "上級レベルの求人", high, 10)}
      <div class="display-mode-row" style="display:flex;gap:8px;margin:8px 0 12px;flex-wrap:wrap">
        <button type="button" class="chip ${displayMode === "group" ? "active" : ""}" id="btnDisplayGroup">${displayMode === "group" ? "✅" : "⬜"} ${tx("Group by Company", "企業でまとめる")}</button>
        <button type="button" class="chip ${displayMode === "individual" ? "active" : ""}" id="btnDisplayIndividual">${displayMode === "individual" ? "✅" : "⬜"} ${tx("Show Individual Jobs", "求人を個別表示")}</button>
      </div>
      ${sourceHealthHtml() ? `<div class="source-health-block">${sourceHealthHtml()}</div>` : ""}
      ${renderJapanExternalPanel({ emphasize: !jobs.length })}
      ${jobs.length ? `
        <section class="profile-section" style="margin-bottom:14px">
          <h3>🗼 ${tx("Tokyo Priority Jobs", "東京優先求人")} (${tokyoPriority.length})</h3>
          <p style="font-size:12px;color:var(--mu);margin:0 0 10px">${tx("Tokyo, Yokohama, Remote and Anywhere Japan first.", "東京・横浜・リモート・日本全国を優先。")}</p>
          ${tokyoPriority.length ? tokyoPriority.map((j,i)=>jobCard(j,i)).join("") : `<p style="font-size:13px">${tx("No Tokyo-priority matches yet. Run a search or adjust location filters.", "東京優先の求人はまだありません。")}</p>`}
        </section>
        <section class="profile-section" style="margin-bottom:14px">
          <h3>⭐ ${tx("Recommended (80%+)", "おすすめ (80%+)")} (${recommended.length})</h3>
          <p style="font-size:12px;color:var(--mu);margin:0 0 10px">${tx("Only high-confidence matches. Scores are local relevance estimates.", "高信頼度の一致のみ。スコアはローカル関連度の目安です。")}</p>
          ${recommended.length ? recommended.map((j,i)=>jobCard(j,i)).join("") : `<p style="font-size:13px">${tx("No 80%+ matches yet. Check Strong / All below or refine preferences.", "80%以上の一致はまだありません。")}</p>`}
        </section>
        ${strong.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>💪 ${tx("Strong Match (70–79%)", "強い一致 (70–79%)")} (${strong.length})</h3>${strong.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
        ${possible.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>🔎 ${tx("Possible Match (60–69%)", "可能性あり (60–69%)")} (${possible.length})</h3>${possible.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
        <div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap">
          <button type="button" class="btn primary sm" id="btnFindJobsRefresh">🔍 ${tx("Find Real Opportunities", "実際の求人を探す")}</button>
          <button type="button" class="btn secondary sm" id="btnOpenWebsites">🌐 ${tx("Open Job Websites", "求人サイトを開く")}</button>
          <button type="button" class="btn secondary sm" id="btnPrefsJobs">⚙️ ${tx("Preferences", "希望条件")}</button>
        </div>
        <h3 style="font-size:15px">${tx("All discovered jobs", "見つかったすべての求人")}</h3>
        ${sortedAll.map((j,i)=>jobCard(j,i)).join("")}
        ${partTime ? `<p style="font-size:12px;color:var(--mu)">${tx("Part-time filter is prioritized when listings include clear part-time / hourly signals. Some feeds do not provide employment type, so check each employer listing.", "パート・時給条件を優先しています。雇用形態がデータにない場合があるため、応募先で確認してください。")}</p>` : ""}
      ` : `
        ${noMatchGuidanceHtml({ few: false })}
        <div style="margin-top:12px;display:grid;gap:8px">
          <button type="button" class="btn primary pulse" id="btnJapanDeepSearchEmpty" style="width:100%;min-height:52px">🇯🇵 ${tx("Search Japan job boards", "日本の求人サイトで探す")}</button>
          <button type="button" class="btn secondary" id="btnFindJobsEmpty" style="width:100%;min-height:48px">🔍 ${tx("Retry in-app feeds", "アプリ内フィードを再試行")}</button>
        </div>
      `}
      ${jobs.length && jobs.length < 5 ? noMatchGuidanceHtml({ few: true }) : ""}
    </div>`;
  }

  function applicationReadiness() {
    const hasResume = hasAnyResume();
    const p = STATE.profile;
    const profileOk = !!(p && p.fullName && (p.email || "").includes("@"));
    const noteOk = !!(STATE.applicationNote && STATE.applicationNote.trim().length > 20);
    return { hasResume, profileOk, noteOk, p };
  }

  function personalizedNote(job) {
    let note = STATE.applicationNote || DEFAULT_NOTE;
    note = note.replace(/\{\{role\}\}/gi, job.title || "")
               .replace(/\{\{company\}\}/gi, job.company || "")
               .replace(/\{\{position\}\}/gi, job.title || "");
    // light personalization without inventing facts
    if (job.company && !note.toLowerCase().includes(String(job.company).toLowerCase())) {
      note = note.replace(/Dear Hiring Manager,?/i, `Dear ${job.company} Hiring Team,`);
    }
    if (job.title && note.includes("any suitable job opportunities")) {
      note = note.replace(/any suitable job opportunities/i, `the ${job.title} opportunity`);
    }
    return note;
  }

  function renderApply() {
    const job = STATE.jobs.find(j => j.id === STATE.currentJobId)
      || (STATE.currentJobId && (STATE.savedJobs || []).find(j => j.id === STATE.currentJobId))
      || STATE.jobs[0];
    if (!job) {
      return `<div class="screen-enter empty-state" style="padding:40px 16px">
        <div class="ico">📨</div>
        <p>${tx("Select a job from the Jobs tab first.", "先に求人タブから求人を選んでください。")}</p>
        <button type="button" class="btn primary" data-go="jobs">${tx("Go to Jobs", "求人へ")}</button>
      </div>`;
    }
    const { hasResume, profileOk, noteOk, p } = applicationReadiness();
    const note = personalizedNote(job);
    const level = job.jobLevel || classifyJobLevel(job);
    let applyOpenUrl = job.url || "";
    if (/greenhouse\.io/i.test(applyOpenUrl) && !/[?&]embed=true/i.test(applyOpenUrl)) {
      applyOpenUrl += (applyOpenUrl.includes("?") ? "&" : "?") + "embed=true";
    }
    const hasUrl = /^https?:\/\//i.test(applyOpenUrl);
    // Method A: true direct API submit — not available on static GitHub Pages
    const directAvailable = false;
    const mode = STATE.applyUiMode || "choose"; // choose | assisted | quick

    const ownershipChip = job.ownershipLabel
      ? `<span class="chip ${job.ownershipVerified ? "verified" : "unverified"}">🏢 ${esc(job.ownershipLabel)}</span>` : "";
    const channelChip = job.channelLabel
      ? `<span class="chip ${job.channelVerified ? "verified" : "unverified"}">🤝 ${esc(job.channelLabel)}</span>` : "";

    if (mode === "choose") {
      return `<div class="screen-enter" style="padding:12px 16px 24px">
        <h2 style="margin:0 0 8px">${tx("Apply", "応募")}</h2>
        <div class="apply-panel">
          <h3 style="margin:0 0 4px;font-size:16px">${esc(job.title)}</h3>
          <div style="color:var(--mu);font-size:14px;margin-bottom:8px">${esc(job.company)} · ${esc(job.location || "")}</div>
          <div class="job-meta" style="margin-bottom:12px">
            <span class="chip">📶 ${esc(level)}</span>
            ${ownershipChip}${channelChip}
            <span class="chip">📎 ${esc(job.source || "")}</span>
          </div>
          <p style="font-size:13px;color:var(--mu);margin:0 0 14px">${tx(
            "Choose how you want to apply. Opening a website is not the same as submitting an application.",
            "応募方法を選んでください。サイトを開いただけでは「提出済み」にはなりません。"
          )}</p>

          <div class="apply-method-list">
            <button type="button" class="apply-method-card" id="btnApplyMethodAssisted" style="text-align:left;width:100%;margin-bottom:10px">
              <div style="font-weight:800;font-size:15px">📋 ${tx("Prepare Application", "応募を準備")}</div>
              <div style="font-size:12px;color:var(--mu);margin-top:4px">${tx(
                "Assisted Apply: reuse your saved profile, copy fields, download resume, then open the employer form. Recommended.",
                "アシスト応募: 保存済みプロフィールを使い、項目コピー・履歴書DLのあと企業フォームを開きます（推奨）。"
              )}</div>
            </button>
            <button type="button" class="apply-method-card" id="btnApplyMethodQuick" ${hasUrl ? "" : "disabled"} style="text-align:left;width:100%;margin-bottom:10px">
              <div style="font-weight:800;font-size:15px">🔗 ${tx("Open Original Application", "元の応募ページを開く")}</div>
              <div style="font-size:12px;color:var(--mu);margin-top:4px">${tx(
                "Quick external apply: open the listing with a short checklist. Mark Submitted yourself after you finish.",
                "クイック外部応募: 求人を開きチェックリストを確認。完了後に自分で「提出済み」にしてください。"
              )}</div>
            </button>
            <div class="apply-method-card disabled" style="opacity:0.65;margin-bottom:10px">
              <div style="font-weight:800;font-size:15px">⚡ ${tx("Direct Application (API)", "直接応募（API）")}</div>
              <div style="font-size:12px;color:var(--mu);margin-top:4px">${tx(
                "Not available on this public site. One-click submit needs an authorized employer integration and secure backend — we do not claim it here.",
                "この公開サイトでは利用できません。ワンクリック送信には認可された連携と安全なバックエンドが必要です。"
              )}</div>
            </div>
          </div>
          <button type="button" class="btn secondary" data-go="jobs" style="width:100%;margin-top:8px">${tx("Back to Jobs", "求人一覧へ")}</button>
        </div>
      </div>`;
    }

    // Shared package panel for assisted + quick
    const packageHtml = `
      <div class="profile-section" style="margin-top:12px">
        <h3>${tx("Saved application information", "保存済み応募情報")}</h3>
        <div class="ready-row">
          <span class="ready-chip ${hasResume ? "" : "off"}">${hasResume ? "✅" : "⬜"} ${tx("Resume", "履歴書")}</span>
          <span class="ready-chip ${profileOk ? "" : "off"}">${profileOk ? "✅" : "⬜"} ${tx("Profile", "プロフィール")}</span>
          <span class="ready-chip ${noteOk ? "" : "off"}">${noteOk ? "✅" : "⬜"} ${tx("Note", "応募文")}</span>
        </div>
        <div style="font-size:13px;margin-top:10px;line-height:1.6">
          <div><strong>${tx("Name", "氏名")}:</strong> ${esc(p?.fullName || "—")}</div>
          <div><strong>Email:</strong> ${esc(p?.email || "—")}</div>
          <div><strong>${tx("Phone", "電話")}:</strong> ${esc(p?.phone || "—")}</div>
          <div><strong>${tx("Location", "勤務地")}:</strong> ${esc(p?.currentLocation || "—")}</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
          <button type="button" class="btn secondary sm" id="btnCopyAllApply">${tx("Copy all fields", "全項目コピー")}</button>
          <button type="button" class="btn secondary sm" id="btnCopyName">${tx("Copy name", "氏名")}</button>
          <button type="button" class="btn secondary sm" id="btnCopyEmail">${tx("Copy email", "メール")}</button>
          <button type="button" class="btn secondary sm" id="btnCopyPhone">${tx("Copy phone", "電話")}</button>
          <button type="button" class="btn secondary sm" id="btnDownloadResume">${tx("Download resume", "履歴書DL")}</button>
          <button type="button" class="btn secondary sm" data-go="profile">${tx("Edit profile", "プロフィール編集")}</button>
        </div>
      </div>
      <div class="profile-section" style="margin-top:12px">
        <h3>${tx("Application note", "応募文")}</h3>
        <textarea id="applyNoteBox" rows="5" style="width:100%;min-height:100px">${esc(note || STATE.applicationNote || "")}</textarea>
        <button type="button" class="btn secondary sm" id="btnCopyNote" style="margin-top:8px">${tx("Copy note", "応募文をコピー")}</button>
      </div>`;

    if (mode === "assisted") {
      return `<div class="screen-enter" style="padding:12px 16px 24px">
        <button type="button" class="btn ghost sm" id="btnApplyBackChoose">← ${tx("Change method", "方法を変更")}</button>
        <h2 style="margin:8px 0 8px">📋 ${tx("Prepare Application", "応募を準備")}</h2>
        <div class="apply-panel">
          <h3 style="margin:0 0 4px;font-size:16px">${esc(job.title)}</h3>
          <div style="color:var(--mu);font-size:13px">${esc(job.company)} · ${esc(job.location || "")}</div>
          <p style="font-size:12px;color:var(--mu);margin:8px 0 0">${tx(
            "Assisted Apply prepares your information. You still complete and submit on the employer site. We never auto-submit.",
            "アシスト応募は情報を準備します。送信は企業サイトで行います。自動送信はしません。"
          )}</p>
          ${packageHtml}
          <ol style="font-size:13px;line-height:1.6;padding-left:18px;margin:14px 0">
            <li>${tx("Review / copy fields above", "上の項目を確認・コピー")}</li>
            <li>${tx("Download resume if needed", "必要なら履歴書をダウンロード")}</li>
            <li>${tx("Open employer application page", "企業の応募ページを開く")}</li>
            <li>${tx("Paste and submit there", "そちらで貼り付けて送信")}</li>
            <li>${tx("Return here and mark Submitted if you finished", "戻って完了したら「提出済み」にする")}</li>
          </ol>
          ${hasUrl
            ? `<a class="btn primary" href="${esc(applyOpenUrl)}" target="_blank" rel="noopener" id="btnOpenApplyAssisted" style="display:block;text-align:center;min-height:52px;line-height:52px">${tx("Open employer application page", "企業の応募ページを開く")}</a>`
            : `<p class="muted">${tx("No application URL available for this listing.", "この求人には応募URLがありません。")}</p>`}
          <button type="button" class="btn secondary" id="btnMarkOpened" style="width:100%;margin-top:8px">${tx("I opened the page (not submitted yet)", "ページを開いた（未提出）")}</button>
          <button type="button" class="btn primary" id="btnMarkSubmitted" style="width:100%;margin-top:8px">${tx("I submitted the application", "応募を提出した")}</button>
          <p style="font-size:11px;color:var(--mu);margin:10px 0 0">${tx(
            "Local-first: data stays on this device until you copy it or open an external site. True one-click API apply is not offered on this public static site.",
            "ローカル優先: コピーや外部サイトを開くまでデータはこの端末に残ります。公開静的サイトではAPIワンクリック応募は提供しません。"
          )}</p>
        </div>
      </div>`;
    }

    // quick external
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <button type="button" class="btn ghost sm" id="btnApplyBackChoose">← ${tx("Change method", "方法を変更")}</button>
      <h2 style="margin:8px 0 8px">🔗 ${tx("Open Original Application", "元の応募ページを開く")}</h2>
      <div class="apply-panel">
        <h3 style="margin:0 0 4px;font-size:16px">${esc(job.title)}</h3>
        <div style="color:var(--mu);font-size:13px;margin-bottom:10px">${esc(job.company)} · ${esc(job.location || "")}</div>
        <p style="font-size:13px;margin:0 0 10px"><strong>${tx("Quick checklist", "チェックリスト")}:</strong></p>
        <ul style="font-size:13px;line-height:1.6;padding-left:18px;margin:0 0 12px">
          <li>${hasResume ? "✅" : "⬜"} ${tx("Resume ready", "履歴書")}</li>
          <li>${profileOk ? "✅" : "⬜"} ${tx("Name & email ready", "氏名・メール")}</li>
          <li>⬜ ${tx("Submit on employer site", "企業サイトで送信")}</li>
        </ul>
        ${hasUrl
          ? `<a class="btn primary" href="${esc(applyOpenUrl)}" target="_blank" rel="noopener" id="btnOpenApplyQuick" style="display:block;text-align:center;min-height:52px;line-height:52px">${tx("Open original listing", "求人ページを開く")}</a>`
          : `<p class="muted">${tx("No URL available.", "URLがありません。")}</p>`}
        <button type="button" class="btn secondary" id="btnMarkOpened" style="width:100%;margin-top:8px">${tx("I opened the page", "ページを開いた")}</button>
        <button type="button" class="btn primary" id="btnMarkSubmitted" style="width:100%;margin-top:8px">${tx("I submitted the application", "応募を提出した")}</button>
        <button type="button" class="btn ghost" id="btnApplySwitchAssisted" style="width:100%;margin-top:8px">${tx("Need field copy tools? Prepare Application", "項目コピーが必要 → 応募を準備")}</button>
      </div>
    </div>`;
  }

  function renderTracker() {
    const cols = ["Saved", "ReadyToApply", "ApplicationStarted", "Submitted", "AwaitingConfirmation", "Applied", "Interview", "Offer", "Rejected", "Archived"];
    const labels = {
      Saved: tx("Saved", "保存"),
      ReadyToApply: tx("Ready to Apply", "応募準備"),
      ApplicationStarted: tx("Started", "開始"),
      Submitted: tx("Submitted", "送信済"),
      AwaitingConfirmation: tx("Awaiting Confirmation", "確認待ち"),
      Applied: tx("Applied", "応募済"),
      Interview: tx("Interview", "面接"),
      Offer: tx("Offer", "内定"),
      Rejected: tx("Rejected", "不採用"),
      Archived: tx("Archived", "アーカイブ")
    };
    return `<div class="screen-enter" style="padding:12px 8px 24px">
      <h2 style="margin:0 12px 12px">${tx("Tracker", "トラッカー")}</h2>
      <div class="tracker-board" id="trackerBoard">
        ${cols.map(col => {
          const items = STATE.tracker[col] || [];
          return `<div class="tracker-col" data-col="${col}">
            <h4>${labels[col]} <span>${items.length}</span></h4>
            ${items.map(it => `
              <div class="tracker-item" draggable="true" data-id="${it.id}" data-from="${col}">
                <div class="t-title">${esc(it.title)}</div>
                <div class="t-co">${esc(it.company)}</div>
              </div>`).join("") || `<div style="font-size:12px;color:var(--mu);padding:8px">${tx("Drop here", "ここにドロップ")}</div>`}
          </div>`;
        }).join("")}
      </div>
      <p style="font-size:12px;color:var(--mu);padding:0 12px">${tx("Drag cards between columns to update status.", "カードを列間でドラッグしてステータスを更新。")}</p>
    </div>`;
  }

  function renderProfileView() {
    if (!STATE.profile) {
      return `<div class="screen-enter empty-state" style="padding:40px 16px">
        <div class="ico">👤</div>
        <p>${tx("No profile yet. Upload a resume or continue without one.", "プロフィールがありません。履歴書をアップロードするか、なしで続けてください。")}</p>
        <button type="button" class="btn primary" data-go="landing">${tx("Go to Start", "スタートへ")}</button>
      </div>`;
    }
    return renderProfileForm(true);
  }

  function renderTool(id) {
    const content = {
      salary: `<h2>${tx("Salary Benchmarks (Japan)", "給与目安（日本）")}</h2>
        <ul style="padding-left:18px;font-size:14px;line-height:1.7">
          <li>Hotel / Front desk: ¥1,100–1,600/h or ¥250–350k/mo</li>
          <li>Restaurant hall: ¥1,050–1,400/h</li>
          <li>Tour guide / inbound: ¥1,200–2,000/h or contract</li>
          <li>Office admin: ¥220–320k/mo</li>
          <li>Manager / Executive: ¥500k–1.2M+/mo</li>
        </ul>`,
      visa: `<h2>${tx("Visa Guidance", "ビザガイド")}</h2>
        <p style="font-size:14px;line-height:1.6">${tx(
          "Common work-authorized statuses: Engineer/Humanities, Skilled Labor, Specified Skilled Worker, Highly Skilled Professional, Spouse, Permanent Resident. Always confirm sponsorship on the job posting or with the employer. This app does not provide legal advice.",
          "一般的な就労可能な在留資格：技術・人文知識・国際業務、技能、特定技能、高度専門職、配偶者、永住者など。求人や雇用主でスポンサー可否を必ず確認してください。本アプリは法的助言を行いません。"
        )}</p>`,
      culture: `<h2>${tx("Culture Tips", "文化Tips")}</h2>
        <ul style="padding-left:18px;font-size:14px;line-height:1.7">
          <li>${tx("Punctuality is critical.", "時間厳守が重要です。")}</li>
          <li>${tx("Keep emails polite and concise.", "メールは丁寧かつ簡潔に。")}</li>
          <li>${tx("A short Japanese greeting in your note is appreciated.", "応募文の短い日本語の挨拶は好印象です。")}</li>
        </ul>`,
      jlpt: `<h2>JLPT Resources</h2>
        <ul style="padding-left:18px;font-size:14px;line-height:1.7">
          <li>jlpt.jp — official</li>
          <li>N3/N2 often expected for customer-facing roles</li>
          <li>Many hospitality roles accept N4–N3 with strong English/other languages</li>
        </ul>`
    };
    return `<div class="screen-enter" style="padding:16px">${content[id] || ""}
      <button type="button" class="btn secondary" data-go="home" style="margin-top:16px">${tx("Back", "戻る")}</button>
    </div>`;
  }

  // ─── Main render ───────────────────────────────────────────────────
  function setProgress(show, step, name, pct) {
    const wrap = document.getElementById("progressWrap");
    if (!wrap) return;
    if (!show) {
      wrap.classList.add("hidden");
      wrap.setAttribute("aria-hidden", "true");
      return;
    }
    wrap.classList.remove("hidden");
    wrap.setAttribute("aria-hidden", "false");
    document.getElementById("stepLabel").textContent = step;
    document.getElementById("stepName").textContent = name;
    document.getElementById("progressFill").style.width = (pct || 20) + "%";
  }

  function updateNav() {
    const nav = document.getElementById("bottomNav");
    if (!nav) return;
    const map = { landing: "home", home: "home", profile: "profiles", profiles: "profiles", profile_en: "profiles", profile_jp: "profiles", compare: "profiles", resumes: "resumes", jobs: "jobs", apply: "apply", tracker: "apply", goals: "home", categories: "home", upload: "resumes", tools: "home", preferences: "home", websites: "jobs", portals: "jobs" };
    const active = map[STATE.view] || "home";
    nav.querySelectorAll("button").forEach(b => {
      b.classList.toggle("active", b.dataset.view === active);
    });
  }

  function render() {
    const main = document.getElementById("main");
    if (!main) return;
    let html = "";
    switch (STATE.view) {
      case "settings":
        html = renderSettingsPanel();
        break;
      case "landing":
        setProgress(false);
        html = renderLanding();
        break;
      case "upload":
        setProgress(true, "Step 1", tx("Upload", "アップロード"), 20);
        html = renderUploadDone();
        break;
      case "profile":
        setProgress(false);
        html = renderProfilesView();
        break;
      case "goals":
        setProgress(true, "Step 1", tx("Goal", "目標"), 30);
        html = renderNoResumeGoals();
        break;
      case "categories":
        setProgress(true, "Step 2", tx("Categories", "カテゴリ"), 55);
        html = renderNoResumeCategories();
        break;
      case "home":
        setProgress(false);
        html = renderHome();
        break;
      case "preferences":
        setProgress(false);
        html = renderPreferences();
        break;
      case "portals":
        setProgress(false);
        html = renderPortals();
        break;
      case "sources":
        setProgress(false);
        html = renderSources();
        break;
      case "websites":
        setProgress(false);
        html = renderOpenWebsites();
        break;
      
      case "resumes":
        setProgress(false);
        html = renderResumes();
        break;
      case "profiles":
      case "profile_en":
      case "profile_jp":
      case "compare":
        setProgress(false);
        html = renderProfilesView();
        break;

      case "jobs":
        setProgress(false);
        html = renderJobs();
        break;
      case "apply":
        setProgress(false);
        html = renderApply();
        break;
      case "tracker":
        setProgress(false);
        html = renderTracker();
        break;
      case "tool-salary":
        html = renderTool("salary"); break;
      case "tool-visa":
        html = renderTool("visa"); break;
      case "tool-culture":
        html = renderTool("culture"); break;
      case "tool-jlpt":
        html = renderTool("jlpt"); break;
      default:
        html = renderLanding();
    }
    main.innerHTML = workflowSteps() + html;
    // Persistent back arrow (V24)
    const backEl = document.getElementById("btnBack");
    if (backEl) {
      const showBack = !["landing", "home"].includes(STATE.view);
      backEl.classList.toggle("hidden", !showBack);
      backEl.onclick = () => goBack();
    }

    updateNav();
    bindEvents();
    window.scrollTo(0, 0);
  }

  // ─── Event binding ─────────────────────────────────────────────────
  function bindEvents() {

    // V32 dual resume slots + profile tabs
    bindResumeSlotEvents();
    bindProfileEvents();

    // Landing + V33 home (same-gesture file pick for iOS Safari)
    const goResumesAndPickEn = () => {
      const live =
        document.getElementById("resumeInputGlobal") ||
        document.getElementById("resumeInput") ||
        document.getElementById("resumeInput_en");
      if (live) { live.click(); return; }
      STATE.view = "resumes";
      persist();
      render();
    };
    const onResumeFile = async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      await handleResumeUpload(file);
    };
    document.getElementById("btnUploadResume")?.addEventListener("click", goResumesAndPickEn);
    document.getElementById("btnUploadResumePrimary")?.addEventListener("click", goResumesAndPickEn);
    document.getElementById("btnGoResumes")?.addEventListener("click", goResumesAndPickEn);
    document.getElementById("resumeInput")?.addEventListener("change", onResumeFile);
    document.getElementById("resumeInputGlobal")?.addEventListener("change", onResumeFile);
    document.getElementById("btnOpenSettings")?.addEventListener("click", () => { STATE.view = "settings"; persist(); render(); });
    document.getElementById("btnOpenSettingsHome")?.addEventListener("click", () => { STATE.view = "settings"; persist(); render(); });
    document.getElementById("btnGoProfiles")?.addEventListener("click", () => { STATE.view = "profiles"; persist(); render(); });
    document.getElementById("btnGoJobs")?.addEventListener("click", () => { STATE.view = "jobs"; persist(); render(); });
    document.getElementById("btnGoApply")?.addEventListener("click", () => { STATE.view = "apply"; persist(); render(); });
    document.getElementById("btnSmartApply")?.addEventListener("click", () => {
      STATE.searchChoice = "smart";
      STATE.searchEntryMode = "experience";
      STATE.flow = "resume";
      if (!hasAnyResume() && !(STATE.profile && (STATE.profile.fullName || STATE.profile.email))) {
        goResumesAndPickEn();
        return;
      }
      STATE.view = "goals";
      STATE.guidedStep = 1;
      persist();
      render();
    });
    document.getElementById("btnEasyApply")?.addEventListener("click", () => {
      STATE.searchChoice = "easy";
      startGuidedSearch("easy");
    });
    document.getElementById("btnSearchJobsChoice")?.addEventListener("click", () => {
      STATE.searchChoice = "search";
      STATE.view = "websites";
      persist();
      render();
    });
    document.querySelectorAll("[data-set-theme]").forEach(btn => {
      btn.addEventListener("click", () => {
        STATE.settings = STATE.settings || {};
        STATE.settings.theme = btn.getAttribute("data-set-theme");
        applyThemeAndAccessibility();
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-set-text]").forEach(btn => {
      btn.addEventListener("click", () => {
        STATE.settings = STATE.settings || {};
        STATE.settings.textSize = btn.getAttribute("data-set-text");
        applyThemeAndAccessibility();
        persist();
        render();
      });
    });
    document.getElementById("chkSeniorMode")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.seniorMode = !!e.target.checked;
      applyThemeAndAccessibility();
      persist();
      render();
    });
    document.getElementById("chkExcludeSales")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.excludeSales = !!e.target.checked;
      persist();
    });
    document.getElementById("chkExcludeCoding")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.excludeCoding = !!e.target.checked;
      persist();
    });
    document.getElementById("chkExcludeTechSupport")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.excludeTechSupport = !!e.target.checked;
      persist();
    });
    document.getElementById("chkExcludeCustomerSupport")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.excludeCustomerSupport = !!e.target.checked;
      persist();
    });
    document.getElementById("chkExcludeRoutineService")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.excludeRoutineService = !!e.target.checked;
      persist();
    });
    // V34 preference checkmarks
    document.querySelectorAll("[data-pref-check]").forEach(el => {
      el.addEventListener("change", () => {
        const key = el.getAttribute("data-pref-check") || "";
        const checked = !!el.checked;
        if (key.startsWith("interest:")) {
          const id = key.slice(9);
          STATE.careerInterests = Array.isArray(STATE.careerInterests) ? STATE.careerInterests.slice() : [];
          const i = STATE.careerInterests.indexOf(id);
          if (checked && i < 0) STATE.careerInterests.push(id);
          if (!checked && i >= 0) STATE.careerInterests.splice(i, 1);
          try { localStorage.setItem("fj_career_interests", JSON.stringify(STATE.careerInterests)); } catch (_) {}
        } else if (key.startsWith("company:")) {
          const id = key.slice(8);
          STATE.companyPrefs = Array.isArray(STATE.companyPrefs) ? STATE.companyPrefs.slice() : [];
          const i = STATE.companyPrefs.indexOf(id);
          if (checked && i < 0) STATE.companyPrefs.push(id);
          if (!checked && i >= 0) STATE.companyPrefs.splice(i, 1);
          try { localStorage.setItem("fj_company_prefs", JSON.stringify(STATE.companyPrefs)); } catch (_) {}
        } else if (key.startsWith("level:")) {
          const id = key.slice(6);
          STATE.jobLevels = Array.isArray(STATE.jobLevels) ? STATE.jobLevels.slice() : [];
          const i = STATE.jobLevels.indexOf(id);
          if (checked && i < 0) STATE.jobLevels.push(id);
          if (!checked && i >= 0) STATE.jobLevels.splice(i, 1);
          if (!STATE.jobLevels.length) STATE.jobLevels = ["low", "medium", "high"];
        }
        persist();
        // refresh visual on-state without full navigation
        render();
      });
    });
    document.getElementById("btnInterestsAll")?.addEventListener("click", () => {
      STATE.careerInterests = ["travel_tourism","inbound_tourism","private_tours","ai_product","software_pm","website_pwa_pm","international_partnerships","digital_marketing","sns_marketing"];
      try { localStorage.setItem("fj_career_interests", JSON.stringify(STATE.careerInterests)); } catch (_) {}
      persist(); render();
    });
    document.getElementById("btnInterestsClear")?.addEventListener("click", () => {
      STATE.careerInterests = [];
      try { localStorage.setItem("fj_career_interests", "[]"); } catch (_) {}
      persist(); render();
    });
    document.getElementById("btnCompanyAll")?.addEventListener("click", () => {
      STATE.companyPrefs = ["foreign_owned","international","japanese","multinational","tourism_co","global_tech","foreign_friendly","english_speaking","multilingual","overseas_assignment","overseas_employment","remote_japan","accommodation","housing_allowance","relocation","other_benefits"];
      try { localStorage.setItem("fj_company_prefs", JSON.stringify(STATE.companyPrefs)); } catch (_) {}
      persist(); render();
    });
    document.getElementById("btnCompanyClear")?.addEventListener("click", () => {
      STATE.companyPrefs = [];
      try { localStorage.setItem("fj_company_prefs", "[]"); } catch (_) {}
      persist(); render();
    });
    document.getElementById("btnSavePrefs")?.addEventListener("click", () => {
      persist();
      say(tx("Preferences saved", "希望条件を保存しました"), 2);
    });
    document.getElementById("btnRestoreDefaultPrefs")?.addEventListener("click", () => {
      STATE.careerInterests = ["travel_tourism","inbound_tourism","private_tours","ai_product","software_pm","website_pwa_pm","international_partnerships","digital_marketing","sns_marketing"];
      STATE.companyPrefs = ["foreign_owned","international","foreign_friendly","english_speaking"];
      STATE.jobLevels = ["low","medium","high"];
      STATE.settings = STATE.settings || {};
      STATE.settings.excludeSales = false;
      STATE.settings.excludeCoding = false;
      STATE.settings.excludeTechSupport = false;
      STATE.settings.excludeCustomerSupport = false;
      STATE.settings.excludeRoutineService = false;
      persist(); render();
      say(tx("Defaults restored", "初期値に戻しました"), 2);
    });
    document.getElementById("btnPrefsToSearch")?.addEventListener("click", () => {
      STATE.view = "home";
      persist(); render();
    });
    document.getElementById("chkAccommodation")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.accommodationFilter = !!e.target.checked;
      persist();
    });
    document.getElementById("chkOverseas")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.overseasAssignment = !!e.target.checked;
      persist();
    });
    document.getElementById("chkInternational")?.addEventListener("change", (e) => {
      STATE.settings = STATE.settings || {};
      STATE.settings.internationalOnly = !!e.target.checked;
      persist();
    });
    document.getElementById("btnSettingsDone")?.addEventListener("click", () => {
      STATE.view = STATE.profile ? "home" : "landing";
      persist();
      render();
    });
    function startGuidedSearch(mode) {
      STATE.searchEntryMode = mode; // "easy" | "experience"
      STATE.flow = mode === "experience" && (STATE.profile || hasAnyResume()) ? "resume" : "noresume";
      STATE.guidedStep = 1;
      STATE.noResumeStep = 1;
      if (mode === "easy") {
        STATE.difficulty = "easy";
        STATE.jobLevels = ["low"];
        STATE.experiencePreference = STATE.experiencePreference || "none";
      }
      STATE.categories = STATE.categories || [];
      STATE.view = "goals";
      persist();
      render();
    }
    document.getElementById("btnSearchEasy")?.addEventListener("click", () => startGuidedSearch("easy"));
    document.getElementById("btnSearchExperience")?.addEventListener("click", () => startGuidedSearch("experience"));
    document.getElementById("btnNoResume")?.addEventListener("click", () => startGuidedSearch("easy"));
    document.getElementById("btnFindJobsHome")?.addEventListener("click", () => startGuidedSearch(STATE.searchEntryMode || "easy"));

    // Phase 5 no-resume wizard controls
    document.querySelectorAll("[data-nr-cat]").forEach(el => {
      el.addEventListener("click", () => {
        const v = el.dataset.nrCat;
        STATE.categories = STATE.categories || [];
        const i = STATE.categories.indexOf(v);
        if (i >= 0) STATE.categories.splice(i, 1);
        else STATE.categories.push(v);
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-nr-loc]").forEach(el => {
      el.addEventListener("click", () => {
        const v = el.dataset.nrLoc;
        STATE.locationFilters = STATE.locationFilters || [];
        const i = STATE.locationFilters.indexOf(v);
        if (i >= 0) STATE.locationFilters.splice(i, 1);
        else STATE.locationFilters.push(v);
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-nr-emp]").forEach(el => {
      el.addEventListener("click", () => {
        const k = el.dataset.nrEmp;
        STATE.preferences = STATE.preferences || {};
        if (k === "any") {
          STATE.preferences = { ...STATE.preferences, fullTime: false, partTime: false, contract: false, temporary: false, freelance: false, any: true };
        } else {
          STATE.preferences.any = false;
          STATE.preferences[k] = !STATE.preferences[k];
        }
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-nr-level]").forEach(el => {
      el.addEventListener("click", () => {
        const id = el.dataset.nrLevel;
        const map = {
          entry: ["low"],
          medium: ["medium"],
          management: ["medium", "high"],
          executive: ["high"],
          any: ["low", "medium", "high"]
        };
        STATE.jobLevels = map[id] || ["low", "medium"];
        STATE.executiveMode = id === "executive";
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-nr-lang]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.languageRequirement = el.dataset.nrLang || "";
        persist();
        render();
      });

    document.querySelectorAll("[data-gs-diff]").forEach(el => {
      el.addEventListener("click", () => {
        const id = el.dataset.gsDiff;
        STATE.difficulty = id;
        const map = {
          easy: ["low"],
          basic: ["low"],
          intermediate: ["medium"],
          management: ["medium", "high"],
          executive: ["high"],
          any: ["low", "medium", "high"]
        };
        STATE.jobLevels = map[id] || ["low", "medium"];
        STATE.executiveMode = id === "executive";
        // Difficulty always overrides inferred resume seniority for search
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-gs-hours]").forEach(el => {
      el.addEventListener("click", () => {
        const id = el.dataset.gsHours;
        STATE.workingHours = STATE.workingHours || [];
        const i = STATE.workingHours.indexOf(id);
        if (i >= 0) STATE.workingHours.splice(i, 1);
        else STATE.workingHours.push(id);
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-gs-exp]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.experiencePreference = el.dataset.gsExp || "any";
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-gs-app]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.applicationPreference = el.dataset.gsApp || "either";
        persist();
        render();
      });
    });
    document.getElementById("btnGsEdit")?.addEventListener("click", () => {
      STATE.guidedStep = 2;
      STATE.noResumeStep = 2;
      persist();
      render();
    });
    });
    document.getElementById("btnNrBack")?.addEventListener("click", () => {
      STATE.noResumeStep = Math.max(1, (STATE.noResumeStep || STATE.guidedStep || 1) - 1);
      STATE.guidedStep = STATE.noResumeStep;
      persist();
      render();
    });
    document.getElementById("btnNrNext")?.addEventListener("click", () => {
      const step = STATE.guidedStep || STATE.noResumeStep || 1;
      // Categories are selected on step 2 (step 1 = difficulty only)
      if (step === 2 && !(STATE.categories || []).length) {
        say(tx("Select at least one category", "カテゴリを1つ以上選んでください"), 3);
        return;
      }
      STATE.noResumeStep = Math.min(8, step + 1);
      STATE.guidedStep = STATE.noResumeStep;
      persist();
      render();
    });
    document.getElementById("btnNrConfirmSearch")?.addEventListener("click", () => {
      // Apply categories as mandatory; open search confirmation (no auto-fetch)
      STATE.view = "jobs";
      STATE.packageReady = true;
      persist();
      render();
      requestSearch();
    });
    document.getElementById("btnLoadProfile")?.addEventListener("click", openProfileImportPicker);
    document.getElementById("btnImportProfileResumes")?.addEventListener("click", openProfileImportPicker);
    document.getElementById("btnImportProfileProfiles")?.addEventListener("click", openProfileImportPicker);
    document.getElementById("packageInput")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (f) importPackage(f);
    });

    // Checkmark toggles
    document.querySelectorAll("[data-chk-group]").forEach(el => {
      el.addEventListener("click", () => {
        const group = el.dataset.chkGroup;
        const value = el.dataset.chkValue;
        const arr = group === "goals" ? STATE.goals : STATE.categories;
        const idx = arr.indexOf(value);
        if (idx >= 0) arr.splice(idx, 1);
        else arr.push(value);
        persist();
        say("✅ Saved", 2);
        render();
      });
    });

    document.getElementById("btnGoalsNext")?.addEventListener("click", () => {
      if (!STATE.goals.length) {
        say(tx("Select at least one goal", "目標を1つ以上選んでください"));
        return;
      }
      STATE.view = "categories";
      persist();
      render();
    });

    document.getElementById("btnFindFromCats")?.addEventListener("click", () => {
      STATE.view = "jobs";
      persist();
      render();
      requestSearch();
    });

    
    // Legacy buttons (V24–V30 profile form) now route through the V32 dual-resume flow
    document.getElementById("btnAnalyzeAgain")?.addEventListener("click", () => reanalyzeAllResumes());
    document.getElementById("btnUploadAnother")?.addEventListener("click", () => {
      STATE.view = "resumes";
      persist();
      render();
    });

    document.getElementById("btnSaveProfile")?.addEventListener("click", () => {
      saveProfileFromForm();
      STATE.packageReady = true;
      STATE.view = "preferences";
      persist();
      say(tx("Profile saved — review Job Preferences", "プロフィール保存完了 — 希望条件を確認してください"));
      render();
    });

    document.getElementById("btnFindJobsFromProfile")?.addEventListener("click", async () => {
      saveProfileFromForm();
      STATE.packageReady = true;
      STATE.view = "preferences";
      persist();
      say(tx("Profile saved — review Job Preferences before searching", "検索前に希望条件を確認してください"));
      render();
    });

    document.getElementById("btnFindJobsHome")?.addEventListener("click", () => {
      STATE.view = "jobs";
      persist();
      render();
      requestSearch();
    });
    document.getElementById("btnFindJobsEmpty")?.addEventListener("click", () => requestSearch());
    document.getElementById("btnDisplayGroup")?.addEventListener("click", () => {
      STATE.jobDisplayMode = "group";
      const base = (STATE.jobsFlat && STATE.jobsFlat.length) ? STATE.jobsFlat : (STATE.jobs || []);
      STATE.jobs = dedupeJobs(dedupeVacancies(base));
      persist();
      render();
    });
    document.getElementById("btnDisplayIndividual")?.addEventListener("click", () => {
      STATE.jobDisplayMode = "individual";
      const base = (STATE.jobsFlat && STATE.jobsFlat.length) ? STATE.jobsFlat : (STATE.jobs || []);
      STATE.jobs = dedupeJobs(dedupeVacancies(base));
      persist();
      render();
    });
    const _doRefreshJobs = () => requestSearch();
    document.getElementById("btnRefreshJobs")?.addEventListener("click", _doRefreshJobs);
    document.getElementById("btnRefreshJobsIcon")?.addEventListener("click", _doRefreshJobs);
    document.getElementById("btnFindJobsRefresh")?.addEventListener("click", () => requestSearch());
    document.getElementById("btnOpenWebsitesHome")?.addEventListener("click", () => {
      navigate("websites");
    });
    document.getElementById("btnOpenWebsites")?.addEventListener("click", () => {
      navigate("websites");
    });
    document.getElementById("btnPrefsHome")?.addEventListener("click", () => navigate("preferences"));
    document.getElementById("btnPrefsJobs")?.addEventListener("click", () => navigate("preferences"));
    document.getElementById("btnBackFromWebsites")?.addEventListener("click", () => goBack());
    document.querySelectorAll("[data-pref]").forEach(el => {
      el.addEventListener("change", () => {
        STATE.preferences = STATE.preferences || {};
        STATE.preferences[el.dataset.pref] = !!el.checked;
        if (el.dataset.pref === "executive" || el.dataset.pref === "management") STATE.executiveMode = !!(STATE.preferences.executive || STATE.preferences.management);
        persist();
        const status = el.closest(".fj-select-row")?.querySelector(".fj-selected-state");
        if (status) status.textContent = selectedMark(!!el.checked);
        say("✅ Saved", 2);
      });
    });
    document.querySelectorAll("[data-job-level]").forEach(el => {
      el.addEventListener("click", () => {
        const id = el.dataset.jobLevel;
        let levels = Array.isArray(STATE.jobLevels) ? [...STATE.jobLevels] : [];
        if (levels.includes(id)) levels = levels.filter(x => x !== id);
        else levels.push(id);
        if (!levels.length) levels = [id];
        STATE.jobLevels = levels;
        syncExecutiveModeFromLevels();
        STATE.jobs = []; // invalidate stale results
        STATE.lastSearchSignature = "";
        persist();
        render();
      });
    });
    function savePrefsFromForm() {
      const pref = STATE.preferences || {};
      document.querySelectorAll("[data-pref]").forEach(el => {
        pref[el.dataset.pref] = !!el.checked;
      });
      STATE.preferences = pref;
      const g = new Set(STATE.goals || []);
      if (pref.partTime) g.add("part-time"); else g.delete("part-time");
      if (pref.fullTime) g.add("full-time"); else g.delete("full-time");
      if (pref.remote) g.add("remote"); else g.delete("remote");
      if (pref.executive) g.add("executive"); else g.delete("executive");
      STATE.goals = Array.from(g);
      const wantExec = !!document.getElementById("chkExecMode")?.checked;
      STATE.executiveMode = wantExec && (STATE.jobLevels || []).includes("high");
      const tok = (document.getElementById("apifyTokenInput")?.value || "").trim();
      STATE.settings = STATE.settings || {};
      STATE.settings.apifyToken = tok;
      try { if (tok) localStorage.setItem("fj_apify_token", tok); else localStorage.removeItem("fj_apify_token"); } catch {}
      STATE.jobs = [];
      STATE.lastSearchSignature = "";
      persist();
    }

    document.getElementById("btnSavePrefs")?.addEventListener("click", () => {
      savePrefsFromForm();
      say(tx("Preferences saved — search not started", "希望条件を保存しました — 検索は開始していません"), 3);
      navigate("jobs");
    });
    document.getElementById("btnReviewAndSearch")?.addEventListener("click", () => {
      savePrefsFromForm();
      navigate("jobs");
      // Opens confirmation — does NOT fetch until user confirms
      requestSearch();
    });
    document.getElementById("btnPrefsCancel")?.addEventListener("click", () => {
      navigate("jobs");
    });
    document.getElementById("btnPrefsHomeQuick")?.addEventListener("click", () => navigate("preferences"));
    document.getElementById("btnClearFilters")?.addEventListener("click", () => openClearConfirm());
    document.getElementById("btnWidenFilters")?.addEventListener("click", () => {
      widenFiltersSoft();
      // Do not auto-search — user must confirm via Re-search
    });
    document.getElementById("btnCopyProfile")?.addEventListener("click", async () => {
      const p = STATE.profile || {};
      const lines = [
        p.fullName || "", p.email || "", p.phone || "", p.currentLocation || "",
        p.seniority || "", (p.skills || []).slice(0, 12).join(", "),
        (p.languages || []).join(", "), p.visaStatus || ""
      ].filter(Boolean).join("\n");
      try {
        await navigator.clipboard.writeText(lines);
        say(tx("Profile copied", "プロフィールをコピーしました"));
      } catch { say(tx("Copy failed", "コピーに失敗")); }
    });
    document.getElementById("btnSourcesHome")?.addEventListener("click", () => navigate("sources"));
    document.getElementById("btnSourcesBack")?.addEventListener("click", () => goBack());
    document.getElementById("btnSourcesToJobs")?.addEventListener("click", () => {
      navigate("jobs");
      requestSearch();
    });
    document.getElementById("btnPortalHome")?.addEventListener("click", () => navigate("portals"));
    document.getElementById("btnJapanDeepSearch")?.addEventListener("click", () => openJapanDeepSearch());
    document.getElementById("btnJapanDeepSearchJobs")?.addEventListener("click", () => openJapanDeepSearch());
    document.getElementById("btnJapanDeepSearchEmpty")?.addEventListener("click", () => openJapanDeepSearch());
    document.getElementById("btnPortalToJobs")?.addEventListener("click", () => {
      navigate("jobs");
      requestSearch();
    });
    document.querySelectorAll("[data-discovery]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.discoveryModes = STATE.discoveryModes || [];
        const mode = el.dataset.discovery;
        const idx = STATE.discoveryModes.indexOf(mode);
        if (idx >= 0) STATE.discoveryModes.splice(idx, 1);
        else STATE.discoveryModes.push(mode);
        persist();
        say("✅ Saved", 2);
        render();
      });
    });
    document.querySelectorAll("[data-loc]").forEach(el => {
      el.addEventListener("click", () => {
        const loc = el.dataset.loc;
        STATE.locationFilters = STATE.locationFilters || [];
        const i = STATE.locationFilters.indexOf(loc);
        if (i >= 0) STATE.locationFilters.splice(i, 1);
        else STATE.locationFilters.push(loc);
        persist();
        say("✅ Saved", 2);
        render();
      });
    });

    document.querySelectorAll("[data-step-go]").forEach(el => {
      el.addEventListener("click", () => {
        const id = el.dataset.stepGo;
        if (id === "upload") navigate("resumes");
        else if (id === "profile") navigate(STATE.profile ? "profile" : "landing");
        else if (id === "preferences") navigate("preferences");
        else if (id === "jobs") navigate("jobs");
        else if (id === "apply") navigate("apply");
        else if (id === "tracker") navigate("tracker");
      });
    });
    document.querySelectorAll("[data-go]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.view = el.dataset.go;
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-tool]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.view = "tool-" + el.dataset.tool;
        render();
      });
    });

    document.querySelectorAll("[data-open-apply]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.currentJobId = el.dataset.openApply;
        STATE.applyUiMode = "choose";
        STATE.view = "apply";
        persist();
        render();
      });
    });
    document.getElementById("btnApplyMethodAssisted")?.addEventListener("click", () => {
      STATE.applyUiMode = "assisted";
      persist();
      render();
    });
    document.getElementById("btnApplyMethodQuick")?.addEventListener("click", () => {
      STATE.applyUiMode = "quick";
      persist();
      render();
    });
    document.getElementById("btnApplyBackChoose")?.addEventListener("click", () => {
      STATE.applyUiMode = "choose";
      persist();
      render();
    });
    document.getElementById("btnApplySwitchAssisted")?.addEventListener("click", () => {
      STATE.applyUiMode = "assisted";
      persist();
      render();
    });
    function trackApplyEvent(status) {
      const job = (STATE.jobs || []).find(j => j.id === STATE.currentJobId)
        || (STATE.savedJobs || []).find(j => j.id === STATE.currentJobId);
      if (!job) {
        say(tx("No job selected", "求人が選択されていません"), 2);
        return;
      }
      STATE.tracker = STATE.tracker || {};
      const cols = ["saved", "preparing", "opened", "applied", "interview", "offer", "rejected", "archived"];
      // Normalize board keys used in tracker
      const board = STATE.tracker;
      // Prefer existing tracker structure: find arrays
      let bucket = null;
      for (const k of Object.keys(board)) {
        if (Array.isArray(board[k])) { bucket = k; break; }
      }
      // Common structure from prior versions
      if (!board.opened) board.opened = board.opened || [];
      if (!board.applied) board.applied = board.applied || [];
      if (!board.saved) board.saved = board.saved || [];
      if (!board.preparing) board.preparing = board.preparing || [];
      const entry = {
        id: job.id,
        title: job.title,
        company: job.company,
        url: job.url || "",
        status,
        method: STATE.applyUiMode || "unknown",
        updatedAt: new Date().toISOString()
      };
      // Remove from other status arrays by id
      ["saved", "preparing", "opened", "applied", "interview", "offer", "rejected", "archived", "wishlist"].forEach(k => {
        if (Array.isArray(board[k])) board[k] = board[k].filter(x => x && x.id !== job.id);
      });
      const target = status === "submitted" || status === "applied" ? "applied"
        : status === "opened" ? "opened"
        : status === "preparing" ? "preparing"
        : "saved";
      if (!Array.isArray(board[target])) board[target] = [];
      board[target].unshift(entry);
      persist();
      if (status === "opened") {
        say(tx("Tracked as Opened Application — not Submitted", "「応募ページを開いた」として記録（未提出）"), 3);
      } else if (status === "submitted" || status === "applied") {
        say(tx("Marked as Submitted — only because you confirmed", "「提出済み」にしました（あなたが確認したため）"), 3);
      } else {
        say(tx("Application status updated", "応募ステータスを更新しました"), 2);
      }
    }
    document.getElementById("btnMarkOpened")?.addEventListener("click", () => trackApplyEvent("opened"));
    document.getElementById("btnMarkSubmitted")?.addEventListener("click", () => {
      if (!confirm(tx(
        "Mark as Submitted only if you finished the employer form. Opening a page is not enough.",
        "企業フォームを送信し終えた場合のみ「提出済み」にしてください。ページを開いただけでは不十分です。"
      ))) return;
      trackApplyEvent("applied");
    });
    // Opening external links should not auto-submit; optional soft track as opened
    document.getElementById("btnOpenApplyAssisted")?.addEventListener("click", () => {
      setTimeout(() => trackApplyEvent("opened"), 50);
    });
    document.getElementById("btnOpenApplyQuick")?.addEventListener("click", () => {
      setTimeout(() => trackApplyEvent("opened"), 50);
    });
    document.querySelectorAll("[data-save-job]").forEach(el => {
      el.addEventListener("click", () => {
        const job = STATE.jobs.find(j => j.id === el.dataset.saveJob);
        if (job) addToTracker(job, "Saved");
      });
    });

    document.getElementById("btnCopyAllApply")?.addEventListener("click", async () => {
      const p = STATE.profile || {};
      const note = document.getElementById("applyNoteBox")?.value || STATE.applicationNote || "";
      const block = ["Name: " + (p.fullName || ""), "Email: " + (p.email || ""), "Phone: " + (p.phone || ""), "Location: " + (p.currentLocation || ""), "", "Note:", note].join("\n");
      try { await navigator.clipboard.writeText(block); say(tx("All fields copied — paste into employer form", "全項目をコピーしました — 企業フォームに貼り付け")); }
      catch { say(tx("Copy failed", "コピー失敗")); }
    });
    document.getElementById("btnCopyAllFields")?.addEventListener("click", async () => {
      const p = STATE.profile || {};
      const note = document.getElementById("applyNoteBox")?.value || STATE.applicationNote || "";
      const block = [
        "Name: " + (p.fullName || ""),
        "Email: " + (p.email || ""),
        "Phone: " + (p.phone || ""),
        "Location: " + (p.currentLocation || ""),
        "",
        "Application note:",
        note
      ].join("\n");
      try { await navigator.clipboard.writeText(block); say(tx("All fields copied — paste into employer form", "全項目をコピーしました — 企業フォームに貼り付け")); }
      catch { say(tx("Copy failed", "コピー失敗")); }
    });
    document.getElementById("btnCopyName")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText((STATE.profile || {}).fullName || ""); say(tx("Name copied", "氏名をコピー")); } catch {}
    });
    document.getElementById("btnCopyEmail")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText((STATE.profile || {}).email || ""); say(tx("Email copied", "メールをコピー")); } catch {}
    });
    document.getElementById("btnCopyPhone")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText((STATE.profile || {}).phone || ""); say(tx("Phone copied", "電話をコピー")); } catch {}
    });
    document.getElementById("btnCopyNote")?.addEventListener("click", async () => {
      const box = document.getElementById("applyNoteBox");
      try {
        await navigator.clipboard.writeText(box?.value || STATE.applicationNote || "");
        say(tx("Note copied", "応募文をコピーしました"));
      } catch {
        say(tx("Copy failed — select and copy manually", "コピー失敗 — 手動で選択してコピー"));
      }
    });

    document.getElementById("btnDownloadResume")?.addEventListener("click", async () => {
      const stored = await readPrimaryStoredResume();
      if (stored?.blob) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(stored.blob);
        a.download = stored.name || "resume.pdf";
        a.click();
        URL.revokeObjectURL(a.href);
      } else {
        say(tx("No resume file stored. Upload one first.", "履歴書ファイルがありません。先にアップロードしてください。"));
      }
    });

    // Tracker drag & drop
    const board = document.getElementById("trackerBoard");
    if (board) {
      let dragId = null, dragFrom = null;
      board.querySelectorAll(".tracker-item").forEach(item => {
        item.addEventListener("dragstart", (e) => {
          dragId = item.dataset.id;
          dragFrom = item.dataset.from;
          e.dataTransfer.effectAllowed = "move";
        });
      });
      board.querySelectorAll(".tracker-col").forEach(col => {
        col.addEventListener("dragover", (e) => { e.preventDefault(); });
        col.addEventListener("drop", (e) => {
          e.preventDefault();
          const to = col.dataset.col;
          if (dragId && dragFrom && to && dragFrom !== to) {
            moveTrackerItem(dragId, dragFrom, to);
            render();
          }
        });
      });
    }
  }

  function saveProfileFromForm() {
    if (!STATE.profile) STATE.profile = {};
    STATE.profile._userEdited = STATE.profile._userEdited || {};
    document.querySelectorAll("[data-pf]").forEach(el => {
      const key = el.dataset.pf;
      let val = el.value;
      if (key === "skills" || key === "languages" || key === "languageProficiency" || key === "preferredRoles" || key === "preferredIndustries" || key === "certifications") {
        val = val.split(",").map(s => s.trim()).filter(Boolean);
      }
      if (key === "yearsExperience") val = parseInt(val, 10) || 0;
      const prev = STATE.profile[key];
      const prevStr = Array.isArray(prev) ? prev.join(", ") : String(prev ?? "");
      const newStr = Array.isArray(val) ? val.join(", ") : String(val ?? "");
      if (prevStr !== newStr) STATE.profile._userEdited[key] = true;
      STATE.profile[key] = val;
    });
    const noteEl = document.getElementById("noteEditor");
    if (noteEl) STATE.applicationNote = noteEl.value;
    persist();
  }


  // ═══════════════════════════════════════════════════════════════════
  // V32 — Dual resume upload (EN + JP) → profileEn / profileJp → combined profile
  // Everything runs locally (localStorage + IndexedDB). No new network calls.
  // ═══════════════════════════════════════════════════════════════════

  // Transient UI state (never persisted): analysis spinner + last upload error per slot
  const RESUME_UI = { en: { busy: false, error: "" }, jp: { busy: false, error: "" } };

  function langOf(k) { return k === "jp" ? "jp" : "en"; }
  function resumeMeta(lang) { return lang === "jp" ? STATE.resumeJp : STATE.resumeEn; }
  function profileOf(lang) { return lang === "jp" ? STATE.profileJp : STATE.profileEn; }
  function hasAnyResume() { return !!(STATE.resumeHash || STATE.resumeEn || STATE.resumeJp); }
  function nowISO() { return new Date().toISOString(); }
  function valueToText(v) {
    if (Array.isArray(v)) return v.join(", ");
    return v == null ? "" : String(v);
  }

  /** Stored file used for Apply attachment / export: English first, Japanese as fallback. */
  async function readPrimaryStoredResume() {
    return (await readStoredResume("en")) || (await readStoredResume("jp")) || null;
  }

  function detectResumeLanguage(text) {
    const s = String(text || "");
    const jpChars = (s.match(/[\u3040-\u30ff\u4e00-\u9faf]/g) || []).length;
    const latin = (s.match(/[A-Za-z]/g) || []).length;
    if (jpChars > 40 && jpChars > latin * 0.15) return "jp";
    if (jpChars > 20 && /履歴書|職務経歴|氏名|学歴|職歴/.test(s)) return "jp";
    return "en";
  }

  /** Legacy (V31) string-shaped profile builder. Unused since V32; kept for compatibility. */
  function profileFromAnalysis(analysis, lang) {
    const p = analysis || {};
    const j = v => Array.isArray(v) ? v.join(", ") : (v || "");
    return {
      _lang: lang,
      fullName: p.fullName || "", nameReading: p.nameReading || "", email: p.email || "", phone: p.phone || "",
      currentLocation: p.currentLocation || "", address: p.address || "", headline: p.seniority || "",
      summary: (p.workHistory || "").slice(0, 600), careerObjective: "",
      workHistory: p.workHistory || "", education: p.education || "",
      skills: j(p.skills), languages: j(p.languages), languageProficiency: j(p.languageProficiency),
      certifications: j(p.certifications), yearsExperience: p.yearsExperience || 0,
      preferredRoles: j(p.preferredRoles), preferredIndustries: j(p.preferredIndustries),
      visaStatus: p.visaStatus || "", linkedin: p.linkedin || "", website: p.website || "",
      selfPR: "", motivation: "", updatedAt: nowISO()
    };
  }

  // ── Analysis commit (shared by upload, re-analyze and boot restore) ──
  function commitAnalysis(lang, text) {
    const raw = analyseResume(text);
    // Soft name assist only when the text clearly contains the tokens (not invented)
    if (!raw.fullName && /rafat/i.test(text) && /kotaki/i.test(text)) raw.fullName = "Rafat Kotaki";
    const at = nowISO();
    const analysis = { ...raw, detectedLang: detectResumeLanguage(text), sourceLang: lang, analyzedAt: at };
    const prev = profileOf(lang);
    const fresh = normalizeProfile(JSON.parse(JSON.stringify(raw)));
    const merged = mergeProfilePreserveEdits(prev ? normalizeProfile(prev) : null, fresh);
    merged._lang = lang;
    if (lang === "jp") { STATE.analysisJp = analysis; STATE.profileJp = merged; }
    else { STATE.analysisEn = analysis; STATE.profileEn = merged; }
    const meta = resumeMeta(lang);
    if (meta) { meta.analyzedAt = at; meta.status = "analyzed"; delete meta.error; }
    return raw;
  }

  function applyResumeSideEffects(text, raw) {
    // V25/V26 behaviour: resume seniority only enables Executive mode when "High" is selected
    const detectedExec = !!(raw.executiveLevel || raw.seniority === "Executive" ||
      /managing director|general manager|director|executive|founder|owner|president|vp\b|country manager|business development/i.test(text));
    if (detectedExec && (STATE.jobLevels || []).includes("high")) {
      STATE.executiveMode = true;
      STATE.preferences = STATE.preferences || {};
      STATE.preferences.executive = true;
      STATE.preferences.management = true;
    } else {
      syncExecutiveModeFromLevels();
    }
    if (!STATE.applicationNote || !String(STATE.applicationNote).trim()) STATE.applicationNote = DEFAULT_NOTE;
    STATE.flow = "resume";
  }

  function refreshResumeSlots() {
    const box = document.getElementById("resumeSlots");
    if (!box || STATE.view !== "resumes") return;
    box.innerHTML = renderResumeCard("en") + renderResumeCard("jp");
    bindResumeSlotEvents();
  }

  // ── Upload / remove / re-analyze ─────────────────────────────────
  async function uploadResumeForLang(file, langKey) {
    const lang = langOf(langKey);
    const ui = RESUME_UI[lang];
    if (!file || ui.busy) return;
    ui.busy = true;
    ui.error = "";
    refreshResumeSlots();
    try {
      // a) validate type — extractTextFromFile throws for anything except PDF / DOCX / TXT
      const text = await extractTextFromFile(file);
      if (!String(text || "").trim()) {
        throw new Error(tx("No readable text found in this file", "読み取れるテキストがありません"));
      }
      // b) hash + store under this language's own IndexedDB key (EN also mirrors legacy "resume")
      const hash = await sha256(await file.arrayBuffer());
      await storeResumeFile(file, hash, lang);
      // c) per-language metadata — never touches the other language
      const meta = { name: file.name, mime: file.type || "", hash, uploadedAt: nowISO(), analyzedAt: null, status: "uploaded" };
      if (lang === "jp") STATE.resumeJp = meta; else STATE.resumeEn = meta;
      if (lang === "en") {
        STATE.resumeHash = hash;
        STATE.resumeName = file.name;
        STATE.resumeMime = file.type || "";
      }
      persist();
      // d–f) analyse locally; keep user edits for this language only
      try {
        const raw = commitAnalysis(lang, text);
        applyResumeSideEffects(text, raw);
        say(tx(lang === "jp" ? "Japanese resume analyzed" : "English resume analyzed",
               lang === "jp" ? "日本語履歴書を分析しました" : "英語履歴書を分析しました"));
      } catch (e) {
        meta.status = "failed";
        meta.error = (e && e.message) || "Analysis failed";
        say(tx("Resume parsing failed: ", "履歴書の解析に失敗しました: ") + meta.error, 6);
      }
      // Land on the tab of the language that was just added when the other one is empty
      if (!profileOf(lang === "jp" ? "en" : "jp")) STATE.activeProfileLang = lang;
      persist();
    } catch (err) {
      ui.error = (err && err.message) || "Upload failed";
      say(tx("Upload failed: ", "アップロード失敗: ") + ui.error, 6);
    } finally {
      ui.busy = false;
    }
    // g) combined profile + render
    rebuildCombinedProfile();
    render();
  }
  const handleResumeUploadLang = uploadResumeForLang; // V31 name kept

  async function removeResumeForLang(langKey) {
    const lang = langOf(langKey);
    if (!confirm(tx("Remove this resume and its profile? The other language is not affected.",
                    "この履歴書とプロフィールを削除しますか？もう一方の言語には影響しません。"))) return;
    await deleteStoredResume(lang);
    if (lang === "jp") { STATE.resumeJp = null; STATE.profileJp = null; STATE.analysisJp = null; }
    else {
      STATE.resumeEn = null; STATE.profileEn = null; STATE.analysisEn = null;
      STATE.resumeHash = null; STATE.resumeName = null; STATE.resumeMime = null;
    }
    RESUME_UI[lang].error = "";
    // Keep the profile tab pointing at something that exists
    if (STATE.activeProfileLang === lang) {
      const other = lang === "jp" ? "en" : "jp";
      STATE.activeProfileLang = profileOf(other) ? other : "en";
    }
    rebuildCombinedProfile();
    if (!STATE.profile) { STATE.analysisDone = false; STATE.packageReady = false; }
    persist();
    render();
  }

  /** Re-read the stored blob for one language and re-run analysis. silent = boot restore (no status change on failure). */
  async function analyzeStoredResume(lang, opts = {}) {
    const meta = resumeMeta(lang);
    if (!meta) return false;
    try {
      const stored = await readStoredResume(lang);
      if (!stored || !stored.blob) {
        throw new Error(tx("No file stored on this device — please upload again", "端末にファイルがありません — 再アップロードしてください"));
      }
      const file = stored.blob instanceof File ? stored.blob
        : new File([stored.blob], stored.name || meta.name || "resume", { type: stored.mime || meta.mime || "" });
      const text = await extractTextFromFile(file);
      if (!String(text || "").trim()) throw new Error(tx("No readable text found in this file", "読み取れるテキストがありません"));
      commitAnalysis(lang, text);
      return true;
    } catch (err) {
      if (!opts.silent) { meta.status = "failed"; meta.error = (err && err.message) || "Analysis failed"; }
      return false;
    }
  }

  async function analyzeResumeLang(lang) {
    lang = langOf(lang);
    const ui = RESUME_UI[lang];
    if (ui.busy || !resumeMeta(lang)) return;
    ui.busy = true; ui.error = "";
    refreshResumeSlots();
    const ok = await analyzeStoredResume(lang);
    ui.busy = false;
    rebuildCombinedProfile();
    render();
    say(ok ? tx("Analysis complete — your manual edits were kept", "分析完了 — 手編集は保持しました")
           : tx("Re-analysis failed: ", "再分析失敗: ") + (resumeMeta(lang)?.error || ""), ok ? 3 : 5);
  }

  async function reanalyzeAllResumes() {
    const langs = ["en", "jp"].filter(l => resumeMeta(l));
    if (!langs.length) return;
    say(tx("Re-analyzing resumes…", "履歴書を再分析中…"), 2);
    let okCount = 0;
    for (const l of langs) { if (await analyzeStoredResume(l)) okCount++; }
    rebuildCombinedProfile();
    render();
    say(okCount === langs.length
      ? tx("Both resumes re-analyzed — your manual edits were kept", "再分析完了 — 手編集は保持しました")
      : tx("Some resumes could not be re-analyzed", "一部の履歴書を再分析できませんでした"), 4);
  }

  /** Boot: if a resume has a hash but no profile, silently rebuild it from IndexedDB. Never blocks the UI. */
  async function restoreResumesOnBoot() {
    let changed = false;
    for (const lang of ["en", "jp"]) {
      const meta = resumeMeta(lang);
      if (!meta || !meta.hash || profileOf(lang)) continue;
      const ok = await analyzeStoredResume(lang, { silent: true });
      if (ok) changed = true;
    }
    if (changed) {
      rebuildCombinedProfile();
      if (["resumes", "profile", "profiles", "profile_en", "profile_jp", "compare"].includes(STATE.view)) render();
    }
  }

  async function downloadStoredResume(lang) {
    const stored = await readStoredResume(lang);
    if (stored && stored.blob) downloadBlob(stored.blob, stored.name || "resume.pdf");
    else say(tx("No file stored", "ファイルがありません"), 3);
  }

  function downloadJson(filename, obj) {
    downloadBlob(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }), filename);
  }

  /** Keys that make sense in a plain-text export: scalars and string lists only. */
  function profileTextKeys(p) {
    return Object.keys(p).filter(k => !k.startsWith("_") &&
      (p[k] === null || typeof p[k] !== "object" || (Array.isArray(p[k]) && p[k].every(x => typeof x !== "object"))));
  }

  function profileForLang(lang) {
    return lang === "combined" ? STATE.profile : profileOf(langOf(lang));
  }

  function downloadTextProfile(lang) {
    const p = profileForLang(lang);
    if (!p) { say(tx("No profile to download", "ダウンロードするプロフィールがありません"), 3); return; }
    const lines = profileTextKeys(p).map(k => k + ": " + valueToText(p[k]));
    const name = lang === "combined" ? "Combined_Profile.txt" : (lang === "jp" ? "Japanese_Profile.txt" : "English_Profile.txt");
    downloadBlob(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }), name);
  }

  // ── Resumes screen: two independent slots ────────────────────────
  function resumeStatusChip(lang) {
    const meta = resumeMeta(lang);
    const ui = RESUME_UI[lang];
    const wrap = "white-space:normal;text-align:left";
    if (ui.busy) return `<span class="badge needs" style="${wrap}">${tx("Analyzing…", "分析中…")}</span>`;
    if (!meta) {
      if (ui.error) return `<span class="badge risk" style="${wrap}">${tx("Failed", "失敗")}: ${esc(ui.error)}</span>`;
      return `<span class="badge" style="color:var(--mu);${wrap}">${tx("Not uploaded", "未アップロード")}</span>`;
    }
    if (meta.status === "analyzed") return `<span class="badge ready" style="${wrap}">✓ ${tx("Analyzed", "分析済み")}</span>`;
    if (meta.status === "failed") return `<span class="badge risk" style="${wrap}">${tx("Failed", "失敗")}: ${esc(meta.error || "")}</span>`;
    return `<span class="badge needs" style="${wrap}">${tx("Uploaded — not analyzed", "アップロード済み — 未分析")}</span>`;
  }

  function renderResumeCard(lang) {
    const isJp = lang === "jp";
    const meta = resumeMeta(lang);
    const ui = RESUME_UI[lang];
    const title = isJp ? tx("Japanese Resume (optional)", "日本語履歴書（任意）") : tx("English Resume (primary)", "英文履歴書（メイン）");
    const sub = isJp ? tx("Optional — improves Japan job matching", "任意 — 日本の求人マッチングが向上します")
                     : tx("Tap to upload PDF, DOCX, or TXT", "タップして PDF / DOCX / TXT をアップロード");
    const dis = ui.busy ? "disabled" : "";
    const body = meta ? `
        <p style="font-size:13px;margin:8px 0 2px;word-break:break-all"><strong>${esc(meta.name || "")}</strong></p>
        <p style="font-size:12px;color:var(--mu);margin:0 0 10px">${esc(meta.mime || "")}${meta.uploadedAt ? " · " + esc(String(meta.uploadedAt).slice(0, 10)) : ""}</p>
        ${ui.error ? `<p style="font-size:12px;color:var(--er);margin:0 0 10px">${tx("Failed", "失敗")}: ${esc(ui.error)}</p>` : ""}
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${meta.status !== "analyzed" ? `<button type="button" class="btn secondary sm" data-analyze-lang="${lang}" ${dis}>${tx("Re-analyze", "再分析")}</button>` : ""}
          <button type="button" class="btn secondary sm" data-replace-lang="${lang}" ${dis}>${tx("Replace", "変更")}</button>
          <button type="button" class="btn secondary sm" data-dl-resume-lang="${lang}">${tx("Download", "ダウンロード")}</button>
          <button type="button" class="btn secondary sm" data-remove-lang="${lang}" ${dis}>${tx("Remove", "削除")}</button>
        </div>`
      : `
        <div class="upload-zone" role="button" tabindex="0" data-upload-lang="${lang}" aria-label="${esc(title)}">
          <div class="ico">📄</div>
          <p><strong>${tx("Tap to upload", "タップしてアップロード")}</strong></p>
          <p>PDF · DOCX · TXT</p>
        </div>`;
    return `<div class="profile-section resume-card" data-resume-lang="${lang}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h3 style="margin:0">${isJp ? "🇯🇵" : "🇬🇧"} ${title}</h3>
        ${resumeStatusChip(lang)}
      </div>
      <p style="font-size:12px;color:var(--mu);margin:6px 0 0">${sub}</p>
      ${body}
      <input type="file" class="hidden" id="resumeInput_${lang}" accept=".pdf,.docx,.txt">
    </div>`;
  }

  function renderResumes() {
    const anyProfile = !!(STATE.profileEn || STATE.profileJp);
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">${tx("Resumes", "履歴書")}</h2>
      <p style="font-size:13px;color:var(--mu);margin:0 0 14px">${tx(
        "Upload an English and/or Japanese resume. Each is analyzed on its own; uploading one never overwrites the other.",
        "英語・日本語の履歴書をアップロードできます。それぞれ個別に分析され、一方が他方を上書きすることはありません。"
      )}</p>
      <div class="btn-row" style="margin-bottom:14px">
        <button type="button" class="btn primary" id="btnImportProfileResumes">📂 ${tx("Import saved profile (EN + JP)", "保存済みプロフィール読込（英・日）")}</button>
      </div>
      <div id="resumeSlots">${renderResumeCard("en")}${renderResumeCard("jp")}</div>
      ${anyProfile ? `<button type="button" class="btn primary" id="btnReviewProfiles" style="width:100%">${tx("Review profiles", "プロフィールを確認")}</button>` : ""}
      <p style="font-size:12px;color:var(--mu);margin-top:12px">${tx(
        "Analysis runs on this device only. We do not invent skills or JLPT levels.",
        "分析はこの端末のみで実行します。スキルやJLPTは推測しません。"
      )}</p>
    </div>`;
  }

  function bindResumeSlotEvents() {
    const pick = lang => document.getElementById("resumeInput_" + lang)?.click();
    document.querySelectorAll("[data-upload-lang]").forEach(el => {
      const lang = el.dataset.uploadLang;
      el.addEventListener("click", () => pick(lang));
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(lang); } });
      el.addEventListener("dragover", e => { e.preventDefault(); el.classList.add("drag"); });
      el.addEventListener("dragleave", () => el.classList.remove("drag"));
      el.addEventListener("drop", e => {
        e.preventDefault(); el.classList.remove("drag");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) uploadResumeForLang(f, lang);
      });
    });
    document.querySelectorAll("[data-replace-lang]").forEach(el => {
      el.addEventListener("click", () => pick(el.dataset.replaceLang));
    });
    ["en", "jp"].forEach(lang => {
      document.getElementById("resumeInput_" + lang)?.addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = "";
        if (file) await uploadResumeForLang(file, lang);
      });
    });
    document.querySelectorAll("[data-analyze-lang]").forEach(el => {
      el.addEventListener("click", () => analyzeResumeLang(el.dataset.analyzeLang));
    });
    document.querySelectorAll("[data-remove-lang]").forEach(el => {
      el.addEventListener("click", () => removeResumeForLang(el.dataset.removeLang));
    });
    document.querySelectorAll("[data-dl-resume-lang]").forEach(el => {
      el.addEventListener("click", () => downloadStoredResume(el.dataset.dlResumeLang));
    });
  }

  // ── Profiles screen: English | Japanese | Combined ───────────────
  function profileFieldDefs(lang) {
    const defs = [
      ["fullName", tx("Full name", "氏名"), "text"],
      ["email", tx("Email", "メール"), "text"],
      ["phone", tx("Phone", "電話"), "text"],
      ["address", tx("Address", "住所"), "text"],
      ["currentLocation", tx("Current location", "現在地"), "text"],
      ["nationality", tx("Nationality", "国籍"), "text"],
      ["visaStatus", tx("Visa status", "在留資格"), "text"],
      ["yearsExperience", tx("Years of experience", "経験年数"), "number"],
      ["seniority", tx("Seniority", "職位レベル"), "text"],
      ["skills", tx("Skills (comma-separated)", "スキル（カンマ区切り）"), "list"],
      ["languages", tx("Languages", "言語"), "list"],
      ["languageProficiency", tx("Language certificates (e.g. JLPT)", "語学資格（JLPT等）"), "list"],
      ["certifications", tx("Certifications", "資格・認定"), "list"],
      ["education", tx("Education", "学歴"), "area"],
      ["workHistory", tx("Work history", "職歴"), "area"],
      ["preferredRoles", tx("Preferred roles", "希望職種"), "list"],
      ["preferredIndustries", tx("Preferred industries", "希望業界"), "list"],
      ["linkedin", "LinkedIn", "text"],
      ["website", tx("Website", "ウェブサイト"), "text"]
    ];
    if (lang === "jp") {
      defs.splice(1, 0, ["nameReading", tx("Name reading (furigana)", "フリガナ"), "text"]);
      defs.push(["selfPR", tx("Self PR", "自己PR"), "area"], ["motivation", tx("Motivation", "志望動機"), "area"]);
    }
    return defs;
  }

  const FIELD_UNDO = {}; // key = lang:field → previous text

  function profileRowHtml(def, p, lang, readonly) {
    const [key, label, type] = def;
    const val = valueToText(p[key]);
    const attrs = readonly ? "readonly" : `data-prof-lang="${lang}" data-prof-key="${key}" data-prof-type="${type}"`;
    const control = type === "area"
      ? `<textarea class="textarea" rows="4" ${attrs}>${esc(val)}</textarea>`
      : `<input class="input" type="${type === "number" ? "number" : "text"}" ${type === "number" ? 'inputmode="numeric" min="0"' : ""} ${attrs} value="${esc(val)}">`;
    const actions = readonly ? "" : `<div class="field-actions">
        <button type="button" class="btn secondary sm" data-copy-field="${lang}:${key}">${tx("Copy", "コピー")}</button>
        <button type="button" class="btn secondary sm" data-clear-field="${lang}:${key}">${tx("Clear", "クリア")}</button>
        <button type="button" class="btn secondary sm" data-paste-field="${lang}:${key}">${tx("Paste", "貼り付け")}</button>
        <button type="button" class="btn ghost sm" data-undo-field="${lang}:${key}">${tx("Undo", "元に戻す")}</button>
      </div>`;
    return `<div class="field-row profile-field" data-field-key="${key}"><label>${esc(label)}</label>${control}${actions}</div>`;
  }

  function renderProfileTabs(active) {
    const tabs = [["en", tx("English", "英語")], ["jp", tx("Japanese", "日本語")], ["combined", tx("Combined", "統合")]];
    return `<div class="tabs scroll" role="tablist">${tabs.map(([k, l]) =>
      `<button type="button" class="tab ${active === k ? "on" : ""}" role="tab" aria-selected="${active === k}" data-prof-tab="${k}">${l}</button>`
    ).join("")}</div>`;
  }

  function renderProfileLangForm(lang) {
    lang = langOf(lang);
    const p = profileOf(lang);
    const isJp = lang === "jp";
    const head = `<div class="screen-enter" style="padding:12px 16px 24px">${renderProfileTabs(lang)}`;
    if (!p) {
      return `${head}
        <div class="profile-section" style="text-align:center">
          <p style="font-size:14px;color:var(--mu);margin:0 0 12px">${isJp
            ? tx("No Japanese profile yet. Upload a Japanese resume to create one.", "日本語プロフィールはまだありません。日本語履歴書をアップロードしてください。")
            : tx("No English profile yet. Upload an English resume to create one.", "英語プロフィールはまだありません。英語履歴書をアップロードしてください。")}</p>
          <button type="button" class="btn primary sm" data-go="resumes">${tx("Go to Resumes", "履歴書へ")}</button>
        </div>
      </div>`;
    }
    const norm = normalizeProfile(p);
    const rows = profileFieldDefs(lang).map(d => profileRowHtml(d, norm, lang, false)).join("");
    return `${head}
      <h2 style="margin:0 0 8px">${isJp ? tx("Japanese Profile", "日本語プロフィール") : tx("English Profile", "英語プロフィール")}</h2>
      <p style="font-size:12px;color:var(--mu);margin:0 0 12px">${tx(
        "Independent from the other language. Empty means not found — nothing invented. Changes save automatically.",
        "他言語とは独立。空欄は未記載です（推測しません）。変更は自動保存されます。"
      )}</p>
      ${rows}
      <div style="display:grid;gap:8px;margin-top:14px">
        <button type="button" class="btn secondary" id="btnCopyProfileLang" data-copy-lang="${lang}">${tx("Copy entire profile", "全文コピー")}</button>
        <button type="button" class="btn secondary" id="btnDlJsonLang" data-dljson-lang="${lang}">${tx("Download JSON", "JSONダウンロード")}</button>
        <button type="button" class="btn secondary" id="btnDlTxtLang" data-dltxt-lang="${lang}">${tx("Download text", "テキストDL")}</button>
      </div>
    </div>`;
  }

  /** Combined tab: read-only master profile that job matching uses. */
  function renderComparison() {
    const p = STATE.profile;
    const head = `<div class="screen-enter" style="padding:12px 16px 24px">${renderProfileTabs("combined")}`;
    if (!p) {
      return `${head}<div class="profile-section" style="text-align:center">
        <p style="font-size:14px;color:var(--mu);margin:0 0 12px">${tx("No combined profile yet. Upload a resume first.", "統合プロフィールはまだありません。先に履歴書をアップロードしてください。")}</p>
        <button type="button" class="btn primary sm" data-go="resumes">${tx("Go to Resumes", "履歴書へ")}</button>
      </div></div>`;
    }
    const src = [STATE.profileEn ? "EN ✓" : "", STATE.profileJp ? "JP ✓" : ""].filter(Boolean).join(" ");
    const labels = {};
    profileFieldDefs("en").forEach(d => { labels[d[0]] = d[1]; });
    const conflicts = (STATE.comparison && STATE.comparison.conflicts) || [];
    const conflictHtml = conflicts.length ? `<div class="profile-section">
        <h3>⚠️ ${tx("Conflict", "矛盾")}</h3>
        ${conflicts.map(c => `<p style="font-size:12px;margin:0 0 8px"><strong>${esc(labels[c.field] || c.field)}</strong><br>EN: ${esc(c.en)} · JP: ${esc(c.jp)}</p>`).join("")}
      </div>` : "";
    const rows = profileFieldDefs("combined").map(d => profileRowHtml(d, p, "combined", true)).join("");
    return `${head}
      <h2 style="margin:0 0 6px">${tx("Combined profile", "統合プロフィール")}</h2>
      <p style="font-size:13px;color:var(--ac);margin:0 0 12px">${tx("Used for job matching", "求人マッチングに使用")} · ${tx("Built from", "作成元")}: ${esc(src)}</p>
      ${conflictHtml}
      ${rows}
      <div style="display:grid;gap:8px;margin-top:14px">
        <button type="button" class="btn secondary" id="btnReanalyzeBoth">${tx("Re-analyze both resumes", "両方の履歴書を再分析")}</button>
        <button type="button" class="btn primary" id="btnProfilesToPrefs">${tx("Continue to Job Preferences", "希望条件へ進む")}</button>
        <button type="button" class="btn secondary" id="btnDlJsonLang" data-dljson-lang="combined">${tx("Download JSON", "JSONダウンロード")}</button>
      </div>
    </div>`;
  }

  function renderProfilesHub() {
    return `<div class="screen-enter empty-state" style="padding:40px 16px">
      <div class="ico">👤</div>
      <p>${tx("No profiles yet. Upload a resume or import your saved FindJobNow.fjn file (English + Japanese).", "プロフィールはまだありません。履歴書をアップロードするか、保存済み FindJobNow.fjn（英・日）を読み込んでください。")}</p>
      <div class="btn-row" style="justify-content:center">
        <button type="button" class="btn primary" id="btnImportProfileProfiles">📂 ${tx("Import saved profile (EN + JP)", "保存済みプロフィール読込（英・日）")}</button>
        <button type="button" class="btn secondary" data-go="resumes">${tx("Go to Resumes", "履歴書へ")}</button>
      </div>
    </div>`;
  }

  function renderProfilesView() {
    if (!STATE.profileEn && !STATE.profileJp && !STATE.profile) return renderProfilesHub();
    let tab = STATE.view === "profile_en" ? "en" : STATE.view === "profile_jp" ? "jp" : STATE.view === "compare" ? "combined" : STATE.activeProfileLang;
    if (!["en", "jp", "combined"].includes(tab)) tab = "en";
    if (tab === "combined") return renderComparison();
    return renderProfileLangForm(tab);
  }

  /** Persist one edited field on EN or JP, flag it as user-edited, rebuild the combined profile. */
  function saveProfileField(lang, key, rawVal, type) {
    lang = langOf(lang);
    const target = profileOf(lang);
    if (!target) return;
    let val;
    if (type === "list") val = toProfileList(rawVal);
    else if (type === "number") val = parseInt(rawVal, 10) || 0;
    else val = String(rawVal == null ? "" : rawVal);
    const prev = target[key];
    const same = Array.isArray(val) ? valueToText(prev) === val.join(", ") : String(prev == null ? "" : prev) === String(val);
    if (same) return;
    target[key] = val;
    target._userEdited = target._userEdited || {};
    target._userEdited[key] = true;
    persist();
    rebuildCombinedProfile();
  }

  function bindProfileEvents() {
    document.querySelectorAll("[data-prof-tab]").forEach(el => {
      el.addEventListener("click", () => {
        STATE.activeProfileLang = el.dataset.profTab;
        STATE.view = "profiles";
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-prof-key]").forEach(el => {
      el.addEventListener("change", () => {
        saveProfileField(el.dataset.profLang, el.dataset.profKey, el.value, el.dataset.profType);
        say(tx("Saved", "保存しました"), 1.2);
      });
    });
    document.querySelectorAll("[data-copy-field]").forEach(el => {
      el.addEventListener("click", async () => {
        const [lang, key] = (el.dataset.copyField || "").split(":");
        const p = profileForLang(lang);
        try {
          await navigator.clipboard.writeText(p ? valueToText(p[key]) : "");
          say(tx("Copied successfully.", "コピーしました。"));
        } catch { say(tx("Copy failed — select manually", "コピー失敗 — 手動で選択"), 3); }
      });
    });
    document.querySelectorAll("[data-clear-field]").forEach(el => {
      el.addEventListener("click", () => {
        const [lang, key] = (el.dataset.clearField || "").split(":");
        if (!lang || !key) return;
        const p = profileForLang(lang);
        const prev = p ? valueToText(p[key]) : "";
        FIELD_UNDO[lang + ":" + key] = prev;
        // clear UI control
        const input = document.querySelector(`[data-prof-lang="${lang}"][data-prof-key="${key}"]`);
        if (input) input.value = "";
        saveProfileField(lang, key, "", input?.dataset?.profType || "text");
        say(tx("Cleared — use Undo to restore", "クリアしました — 元に戻すで復元"), 2);
      });
    });
    document.querySelectorAll("[data-paste-field]").forEach(el => {
      el.addEventListener("click", async () => {
        const [lang, key] = (el.dataset.pasteField || "").split(":");
        if (!lang || !key) return;
        const input = document.querySelector(`[data-prof-lang="${lang}"][data-prof-key="${key}"]`);
        const type = input?.dataset?.profType || "text";
        let textVal = "";
        try {
          textVal = await navigator.clipboard.readText();
        } catch {
          // Fallback: prompt for paste on browsers without clipboard-read permission
          textVal = window.prompt(tx("Paste text here", "ここに貼り付け"), "") || "";
        }
        if (textVal == null) return;
        const p = profileForLang(lang);
        FIELD_UNDO[lang + ":" + key] = p ? valueToText(p[key]) : "";
        if (input) input.value = textVal;
        saveProfileField(lang, key, textVal, type);
        say(tx("Pasted", "貼り付けました"), 1.5);
      });
    });
    document.querySelectorAll("[data-undo-field]").forEach(el => {
      el.addEventListener("click", () => {
        const [lang, key] = (el.dataset.undoField || "").split(":");
        const uk = lang + ":" + key;
        if (!(uk in FIELD_UNDO)) {
          say(tx("Nothing to undo", "取り消す変更がありません"), 2);
          return;
        }
        const prev = FIELD_UNDO[uk];
        delete FIELD_UNDO[uk];
        const input = document.querySelector(`[data-prof-lang="${lang}"][data-prof-key="${key}"]`);
        const type = input?.dataset?.profType || "text";
        if (input) input.value = prev;
        saveProfileField(lang, key, prev, type);
        say(tx("Restored", "復元しました"), 1.5);
      });
    });
    document.getElementById("btnCopyProfileLang")?.addEventListener("click", async () => {
      const lang = document.getElementById("btnCopyProfileLang").dataset.copyLang || "en";
      const p = profileForLang(lang);
      if (!p) return;
      const text = profileTextKeys(p).map(k => k + ": " + valueToText(p[k])).join("\n");
      try { await navigator.clipboard.writeText(text); say(tx("Copied successfully.", "コピーしました。")); }
      catch { say(tx("Copy failed", "コピー失敗"), 3); }
    });
    document.getElementById("btnDlJsonLang")?.addEventListener("click", () => {
      const lang = document.getElementById("btnDlJsonLang").dataset.dljsonLang || "en";
      const name = lang === "combined" ? "Combined_Profile.json" : (lang === "jp" ? "Japanese_Profile.json" : "English_Profile.json");
      downloadJson(name, profileForLang(lang) || {});
    });
    document.getElementById("btnDlTxtLang")?.addEventListener("click", () => {
      downloadTextProfile(document.getElementById("btnDlTxtLang").dataset.dltxtLang || "en");
    });
    document.getElementById("btnReanalyzeBoth")?.addEventListener("click", reanalyzeAllResumes);
    document.getElementById("btnProfilesToPrefs")?.addEventListener("click", () => {
      STATE.packageReady = true;
      STATE.view = "preferences";
      persist();
      render();
    });
    document.getElementById("btnReviewProfiles")?.addEventListener("click", () => {
      STATE.activeProfileLang = STATE.profileEn && STATE.profileJp ? "combined" : (STATE.profileJp ? "jp" : "en");
      STATE.view = "profiles";
      persist();
      render();
    });
  }

  /** Legacy entry point (landing hidden input / old buttons) → English slot. */
  async function handleResumeUpload(file) {
    STATE.view = "resumes";
    await uploadResumeForLang(file, "en");
  }

  // ─── Header actions ────────────────────────────────────────────────
  async function startOver() {
    if (!confirm(tx("Clear all data and start over? Your stored resumes (English and Japanese) and profiles will be deleted from this device.", "すべてのデータを削除して最初から始めますか？保存済みの履歴書（英語・日本語）とプロフィールもこの端末から削除されます。"))) return;
    const keepToken = STATE.settings?.apifyToken;
    await deleteStoredResume(); // no lang → resume, resume_en, resume_jp
    STATE = defaultState();     // resumeEn/Jp, profileEn/Jp, analysisEn/Jp, comparison → null
    if (keepToken) STATE.settings.apifyToken = keepToken;
    RESUME_UI.en.error = RESUME_UI.jp.error = "";
    persist();
    render();
  }

  // ─── Init ──────────────────────────────────────────────────────────
  function init() {
    applyThemeAndAccessibility();
    // v29 phase1: expose real header + workflow height so sticky filter bar never overlaps content
    const _hdr = () => {
      const h = document.querySelector("header");
      const w = document.querySelector(".workflow-steps");
      if (h) document.documentElement.style.setProperty("--hdr-h", h.offsetHeight + "px");
      const wh = w ? w.offsetHeight : 0;
      document.documentElement.style.setProperty("--wf-h", wh + "px");
    };
    _hdr(); setTimeout(_hdr, 50); setTimeout(_hdr, 300);
    window.addEventListener("resize", _hdr); window.addEventListener("orientationchange", _hdr);
    document.getElementById("btnEn")?.addEventListener("click", () => setLang("en"));
    document.getElementById("btnJp")?.addEventListener("click", () => setLang("jp"));
    document.getElementById("btnRestart")?.addEventListener("click", startOver);
    document.getElementById("btnBackup")?.addEventListener("click", () => {
      const choice = confirm(tx("OK = Export package\nCancel = Import package", "OK = エクスポート\nキャンセル = インポート"));
      if (choice) exportPackage();
      else openProfileImportPicker();
    });
    document.getElementById("logoHome")?.addEventListener("click", () => {
      STATE.view = STATE.packageReady || STATE.profile ? "home" : "landing";
      persist();
      render();
    });

    document.getElementById("bottomNav")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-view]");
      if (!btn) return;
      const v = btn.dataset.view;
      if (v === "home") STATE.view = STATE.profile || STATE.packageReady ? "home" : "landing";
      else STATE.view = v;
      persist();
      render();
    });

    // Service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").then(reg => reg.update()).catch(() => {});
    }

    // Lang buttons initial state
    setLang(STATE.lang);

    render();
    // V32: silently rebuild any profile whose resume is still in IndexedDB (never blocks the UI)
    restoreResumesOnBoot().catch(() => {});
  }

  document.addEventListener("DOMContentLoaded", init);

  // V34.4: one-line expandable settings rows + search diagnostics
  const openRows = new Set();
  function compactUI() {
    const main = document.getElementById("main");
    if (!main) return;
    const chk = main.querySelector("#chkExcludeSales");
    if (chk) main.querySelectorAll("section.card.profile-section").forEach((sec, n) => {
      const h = sec.querySelector("h3");
      if (!h || !sec.querySelector('input[type="checkbox"]')) return;
      const d = document.createElement("details");
      d.className = "card fold";
      const sum = document.createElement("summary");
      const update = () => {
        const on = [...d.querySelectorAll('input[type="checkbox"]:checked')];
        sum.textContent = h.textContent + " (" + on.length + ")";
        const small = document.createElement("small");
        small.textContent = on.map(c => (c.closest("label")?.textContent || "").trim()).join(", ");
        sum.appendChild(small);
      };
      d.open = openRows.has(n);
      d.addEventListener("toggle", () => d.open ? openRows.add(n) : openRows.delete(n));
      h.remove();
      d.append(sum, ...sec.childNodes);
      d.addEventListener("change", update);
      sec.replaceWith(d);
      update();
    });
    const onJobs = document.querySelector('#bottomNav [data-view="jobs"].active');
    if (main.querySelector("#diag") || !(onJobs || chk)) return;
    const box = document.createElement("div");
    box.id = "diag"; box.className = "card";
    const add = (parent, tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; parent.appendChild(e); return e; };
    const button = (label, fn) => { const b = add(box, "button", label, "btn"); b.type = "button"; b.onclick = fn; };
    const raw = STATE.rawJobs || [], g = STATE.searchDiag;
    if (onJobs && g && !raw.length) add(box, "p", "No jobs were fetched from any source. Check Source status below. Add an Apify token below for Japan job boards.", "hint-line");
    else if (onJobs && g && !(STATE.jobs || []).length) {
      add(box, "p", "0 jobs match your filters. " + raw.length + " raw jobs were fetched.", "hint-line");
      button("Clear filters", resetFilters);
      button("Show all raw jobs", () => { STATE.jobs = raw.slice(0, 200); STATE.jobsFlat = STATE.jobs.slice(); persist(); render(); });
    }
    button("Reset filters", resetFilters);
    if (onJobs) {
      const d = add(box, "details", "", "more");
      d.open = !!g && !raw.length;
      add(d, "summary", "Source status & filter diagnostics");
      Object.entries(STATE.sourceHealth || {}).forEach(([k, v]) => add(d, "div", k + ": " + v.count + " | " + v.status + (v.message ? " | " + v.message : ""), "muted"));
      add(d, "div", "Total raw jobs: " + raw.length);
      if (g) {
        add(d, "div", "Removed, outside Japan or unknown location: " + g.outsideJapan);
        ["preferences","jobLevels","locationFilters","categories","exclusion flags","salary"].forEach(k => add(d, "div", "Removed by " + k + ": " + (g.excluded[k] || 0)));
        add(d, "div", "Duplicates removed: " + g.duplicates);
      }
      button("Clear all filters and show all raw jobs", async () => { await resetFilters(); STATE.jobs = (STATE.rawJobs || []).slice(0, 200); STATE.jobsFlat = STATE.jobs.slice(); persist(); render(); });
    }
    add(box, "label", "Apify API Token (optional, for Japan job boards)");
    const inp = add(box, "input", ""); inp.type = "password"; inp.id = "inputApifyToken"; inp.placeholder = "apify_api_..."; inp.autocomplete = "off";
    inp.style.width = "100%"; inp.value = STATE.settings?.apifyToken || "";
    add(box, "p", "Enables Mynavi, Kyujin Box, Green, TokyoDev, Japan Dev and Rikunabi Graduate via Apify. Apify may charge per job returned.", "hint-line");
    button("Save token", () => {
      const v = inp.value.trim();
      STATE.settings.apifyToken = v;
      try { v ? localStorage.setItem("fj_apify_token", v) : localStorage.removeItem("fj_apify_token"); } catch (_) {}
      persist(); say(tx("Saved. Tap Re-search.", "保存しました。再検索してください。"), 3);
    });
    if (onJobs) add(box, "div", "Jobs after filters: " + (STATE.jobs || []).length, "muted");
    main.prepend(box);
  }
  async function resetFilters() {
    const off = { fullTime:false, partTime:false, contract:false, temporary:false, freelance:false, remote:false, hybrid:false, onsite:false, executive:false, management:false, entryLevel:false, any:true };
    Object.assign(STATE, { preferences: off, jobLevels: ["low","medium","high"], discoveryModes: ["travel","foreign","embassy","government"], locationFilters: [], categories: [], companyPrefs: [],
      salaryMinHourly: 0, salaryMinMonthly: 0, experiencePreference: "any", applicationPreference: "either", languageRequirement: "", lastSearchSignature: "" });
    ["Sales","Coding","TechSupport","CustomerSupport","RoutineService"].forEach(k => STATE.settings["exclude" + k] = false);
    ["sales","coding","tech_support","customer_support","routine_service"].forEach(k => localStorage.setItem("fj_exclude_" + k, "0"));
    Object.assign(STATE.settings, { accommodationFilter: false, overseasAssignment: false, internationalOnly: false });
    persist();
    await runConfirmedSearch();
  }
  new MutationObserver(compactUI).observe(document.getElementById("main"), { childList: true });
})();
