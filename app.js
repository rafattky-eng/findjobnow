/*!
 * FindJob Now V25.0.0 — Final Production Upgrade
 * Resume → Profile → Real Jobs → Apply → Track
 * Mobile-first PWA · iPhone / Safari optimized · Local-first
 */
(function () {
  "use strict";

  const APP_VERSION = "25.0.0";
  const STORAGE_KEY = "fj24_state";
  const CV_DB_NAME = "findjobnow-v24-files";
  const CV_DB_VERSION = 1;
  const CV_STORE = "documents";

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
      resumeHash: null,
      resumeName: null,
      resumeMime: null,
      profile: null,              // master profile object
      applicationNote: DEFAULT_NOTE,
      goals: [],                  // legacy + expanded preferences
      preferences: {              // V24 job preference engine
        fullTime: false, partTime: false, contract: false, temporary: false,
        freelance: false, remote: false, hybrid: false, onsite: false,
        executive: false, management: false, entryLevel: false, any: true
      },
      categories: [],             // tourism, hotel, ...
      locationFilters: [],        // Tokyo, Yokohama, Osaka, ...
      executiveMode: false,       // Travel Executive Mode auto-flag
      discoveryModes: ["travel"], // Multi-select: travel | foreign | embassy | government
      jobs: [],
      bookmarks: [],
      tracker: { Saved: [], Applied: [], Interview: [], Offer: [], Rejected: [], Archived: [] },
      history: [],
      viewHistory: [],            // back-stack for persistent back arrow
      settings: { apifyToken: L("fj_apify_token", "") || "" },
      lastFetch: 0,
      currentJobId: null,
      analysisDone: false,
      packageReady: false,
      searchMode: "opportunities" // "opportunities" | "websites"
    };
  }

  function migrate(raw) {
    if (!raw || typeof raw !== "object") return defaultState();
    const d = defaultState();
    // Preserve useful data from older versions where possible
    if (raw.profile) d.profile = raw.profile;
    if (raw.preferences) d.preferences = { ...d.preferences, ...raw.preferences };
    if (raw.locationFilters) d.locationFilters = raw.locationFilters;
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
  function persist() { W(STORAGE_KEY, STATE); }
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

  async function storeResumeFile(file, hash) {
    const db = await openCVDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CV_STORE, "readwrite");
      tx.objectStore(CV_STORE).put({ blob: file, name: file.name, mime: file.type, hash, ts: Date.now() }, "resume");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function readStoredResume() {
    try {
      const db = await openCVDatabase();
      return new Promise((resolve) => {
        const tx = db.transaction(CV_STORE, "readonly");
        const req = tx.objectStore(CV_STORE).get("resume");
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  }

  async function deleteStoredResume() {
    try {
      const db = await openCVDatabase();
      const tx = db.transaction(CV_STORE, "readwrite");
      tx.objectStore(CV_STORE).delete("resume");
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
      pages.push(content.items.map(item => item.str || "").join(" "));
    }
    const text = pages.join("\n");
    if (!text.trim()) throw new Error("No selectable PDF text found. This may be a scanned image PDF.");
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

  // ─── AI-style resume analysis (local heuristics) ───────────────────
  function extractEmail(text) {
    const m = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
    return m ? m[0] : "";
  }
  function extractPhone(text) {
    const m = text.match(/(?:\+?\d{1,3}[\s\-]?)?(?:\(?\d{2,4}\)?[\s\-]?)?\d{3,4}[\s\-]?\d{3,4}/);
    return m ? m[0].trim() : "";
  }
  function extractName(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (const l of lines.slice(0, 8)) {
      if (l.length > 2 && l.length < 60 && !/@/.test(l) && !/\d{5,}/.test(l) && !/resume|curriculum|cv\b/i.test(l)) {
        if (/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/.test(l) || /^[A-Za-z\s\-']{3,40}$/.test(l)) return l;
      }
    }
    // Try "Name: xxx"
    const m = text.match(/(?:full\s*)?name\s*[:：]\s*([A-Za-z\s\-']{3,50})/i);
    return m ? m[1].trim() : "";
  }
  function detectLanguages(text) {
    const langs = [];
    const map = [
      [/arabic|عربي|العربية/i, "Arabic"],
      [/english/i, "English"],
      [/japanese|日本語|nihongo/i, "Japanese"],
      [/chinese|mandarin|中文/i, "Chinese"],
      [/korean|한국어/i, "Korean"],
      [/spanish|español/i, "Spanish"],
      [/french|français/i, "French"],
      [/german|deutsch/i, "German"]
    ];
    map.forEach(([re, name]) => { if (re.test(text)) langs.push(name); });
    return langs.length ? langs : ["English"];
  }
  function extractSkills(text) {
    const skills = new Set();
    const keywords = [
      "management", "leadership", "sales", "marketing", "customer service", "hospitality",
      "tourism", "travel", "hotel", "restaurant", "retail", "logistics", "warehouse",
      "excel", "powerpoint", "word", "crm", "sap", "project management", "negotiation",
      "communication", "teamwork", "budget", "operations", "hr", "recruitment",
      "javascript", "python", "sql", "analysis", "planning", "strategy", "training"
    ];
    const lower = text.toLowerCase();
    keywords.forEach(k => { if (lower.includes(k)) skills.add(k.replace(/\b\w/g, c => c.toUpperCase())); });
    return Array.from(skills).slice(0, 18);
  }
  function estimateYears(text) {
    // V24.2: robust years detection including "30+ Years Experience", "over 30 years"
    let m = text.match(/(\d{1,2})\+\s*(?:years?|yrs?)/i);
    if (m) return parseInt(m[1], 10);
    m = text.match(/(?:over|more than|above)\s+(\d{1,2})\s*(?:years?|yrs?)/i);
    if (m) return parseInt(m[1], 10);
    m = text.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp|professional)/i);
    if (m) return parseInt(m[1], 10);
    m = text.match(/(\d{1,2})\s*(?:years?|yrs?)\s*(?:experience|exp)/i);
    if (m) return parseInt(m[1], 10);
    const years = (text.match(/20\d{2}/g) || []).map(Number);
    if (years.length >= 2) {
      const min = Math.min(...years);
      const max = Math.max(...years);
      return Math.min(45, Math.max(1, max - min));
    }
    return 0;
  }
  function isExecutiveTitle(text) {
    return /managing director|general manager|\bgm\b|founder|owner|president|\bceo\b|\bcoo\b|\bcfo\b|\bcto\b|\bvp\b|vice president|executive director|chief executive|board member/i.test(text);
  }
  function detectSeniority(text, yrs) {
    // V24.2: Founder / MD / Director always Executive
    if (isExecutiveTitle(text) || /executive/i.test(text) || yrs >= 15)
      return "Executive";
    if (/manager|director|head of|lead |senior /i.test(text) || yrs >= 8) return "Management";
    if (yrs >= 3) return "Mid-level";
    return "Entry / Junior";
  }
  function detectIndustryFlags(text) {
    // V24.2: broader travel / OTA / agency / inbound signals
    const travel = /travel|tourism|tour|airline|hotel|hospitality|resort|cruise|inbound|outbound|ota\b|online travel|travel agency|airnet|tour operator|destination management|dmc\b/i.test(text);
    const tourism = /tourism|tour guide|inbound|sightseeing|inbound tourism|tourist|visitor industry/i.test(text);
    // Hospitality includes hotels AND travel-agency / guest operations contexts
    const hospitality = /hospitality|hotel|restaurant|fnb|f&b|front desk|concierge|resort|guest services|travel agency|tour operations/i.test(text) || travel;
    const technology = /software engineer|developer|full.?stack|devops|\bsaas\b|cloud engineer|machine learning|data scientist|\bai\b engineer/i.test(text);
    return { travel, tourism, hospitality, technology };
  }

  function generateRecommendedJobTitles(text, flags, years, seniority) {
    const titles = new Set();
    // V24.2 required targets
    [
      "Travel Operations Director", "Travel General Manager", "Country Manager",
      "Business Development Director", "OTA Partnerships Manager", "Hospitality Operations Director",
      "Inbound Tourism Manager", "Regional Director", "Executive Advisor", "Senior Consultant",
      "Director of Partnerships", "Director of Business Development",
      "Tourism Operations Manager", "Strategic Partnerships Director", "Airline Commercial Manager"
    ].forEach(t => titles.add(t));
    const isExec = isExecutiveTitle(text) || years >= 12 || seniority === "Executive";
    const isTravel = flags.travel || flags.tourism || flags.hospitality ||
      /ota|airline|hotel|hospitality|tourism|travel|inbound|outbound|destination management|tour operator/i.test(text);
    const isBD = /business development|partnership|sales|commercial|strategy/i.test(text);
    const isOps = /operations|ops|general manager|gm\b/i.test(text);

    if (isTravel || isExec) {
      [
        "Travel Operations Director", "Travel General Manager", "Country Manager",
        "Business Development Director", "OTA Partnerships Manager", "Tourism Operations Manager",
        "Hospitality Operations Director", "Inbound Tourism Manager", "Strategic Partnerships Director",
        "Regional Director", "Executive Advisor", "Senior Consultant",
        "Director of Business Development", "Head of Partnerships", "Director of Tourism",
        "Hotel General Manager", "Airline Commercial Manager", "Destination Management Director",
        "Travel Technology Director", "International Sales Director", "Regional Manager — Japan",
        "Country Manager Japan", "VP Business Development", "Head of Inbound Tourism",
        "Partnerships & Alliances Manager", "Operations Director — Travel",
        "General Manager — Hospitality", "Senior Business Development Manager",
        "Tourism Strategy Director", "Customer Relations Director"
      ].forEach(t => titles.add(t));
    }
    if (isBD) {
      ["Business Development Manager", "Partnerships Manager", "Strategic Alliances Manager",
       "Commercial Director", "Key Account Director"].forEach(t => titles.add(t));
    }
    if (isOps) {
      ["Operations Manager", "Operations Director", "General Manager", "Regional Operations Manager"].forEach(t => titles.add(t));
    }
    if (flags.hospitality) {
      ["Hotel Operations Manager", "Resort General Manager", "Hospitality Director", "F&B Director"].forEach(t => titles.add(t));
    }
    if (flags.technology) {
      ["Travel Technology Manager", "Product Manager — Travel", "Digital Travel Director"].forEach(t => titles.add(t));
    }
    // Always ensure minimum 20 for travel-leaning profiles
    const fallback = [
      "Travel Manager", "Tourism Manager", "Hospitality Manager", "Business Development Executive",
      "Partnerships Executive", "Inbound Sales Manager", "Tour Operations Manager",
      "Customer Success Manager — Travel", "Account Director", "Market Development Manager",
      "Japan Market Manager", "Regional Sales Manager", "Alliance Manager", "Channel Manager",
      "Revenue Manager", "Yield Manager", "Brand Manager — Travel", "Marketing Director — Tourism",
      "Corporate Travel Manager", "MICE Manager"
    ];
    for (const t of fallback) {
      if (titles.size >= 24) break;
      titles.add(t);
    }
    return Array.from(titles).slice(0, 28);
  }

  function analyseResume(text) {
    const years = estimateYears(text);
    const flags = detectIndustryFlags(text);
    const skills = extractSkills(text);
    const langs = detectLanguages(text);
    const seniority = detectSeniority(text, years);
    const executiveLevel = isExecutiveTitle(text) || /executive|director/i.test(text) || years >= 12 || seniority === "Executive";
    const managementLevel = /manager|director|lead|head of|founder|owner/i.test(text) || years >= 8 || executiveLevel;
    const preferredRoles = generateRecommendedJobTitles(text, flags, years, seniority);
    const preferredIndustries = [];
    if (flags.travel || flags.tourism) preferredIndustries.push("Travel", "Tourism");
    if (flags.hospitality) preferredIndustries.push("Hospitality", "Hotels");
    if (flags.technology) preferredIndustries.push("Travel Technology");
    if (!preferredIndustries.length) preferredIndustries.push("Travel", "Tourism", "Hospitality");
    return {
      fullName: extractName(text) || "",
      email: extractEmail(text) || "",
      phone: extractPhone(text) || "",
      address: "",
      nationality: "",
      currentLocation: /tokyo|東京/i.test(text) ? "Tokyo" : (/osaka|大阪/i.test(text) ? "Osaka" : (/yokohama|横浜/i.test(text) ? "Yokohama" : "")),
      visaStatus: /permanent resident|永住|spouse visa|work visa|engineer.?humanities|specified skilled/i.test(text) ? "Work-authorized" : "",
      languages: langs,
      skills,
      workHistory: text.split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 18).join("\n").slice(0, 1800),
      yearsExperience: years,
      education: "",
      preferredRoles,
      preferredIndustries,
      executiveLevel,
      managementLevel,
      travelIndustryExperience: flags.travel,
      tourismExperience: flags.tourism,
      hospitalityExperience: flags.hospitality,
      technologyExperience: flags.technology,
      certifications: [],
      linkedin: (text.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_]+/i) || [""])[0],
      website: "",
      portfolio: "",
      seniority,
      rawTextPreview: text.slice(0, 400)
    };
  }

  // ─── Job matching score 0–100 ──────────────────────────────────────
  function scoreJobMatch(job, profile) {
    if (!profile) return 50;
    let score = 42;
    const title = (job.title || "").toLowerCase();
    const desc = (job.description || "").toLowerCase();
    const company = (job.company || "").toLowerCase();
    const loc = (job.location || "").toLowerCase();
    const blob = title + " " + desc + " " + company;

    (profile.skills || []).forEach(s => {
      if (blob.includes(String(s).toLowerCase())) score += 3;
    });
    if (profile.travelIndustryExperience && /travel|tour|hotel|tourism|hospitality|ota|airline|inbound/i.test(blob)) score += 14;
    if (profile.hospitalityExperience && /hotel|restaurant|hospitality|front.?desk|resort/i.test(blob)) score += 12;
    if (profile.tourismExperience && /tour|tourism|guide|inbound|destination/i.test(blob)) score += 12;
    if (profile.technologyExperience && /tech|software|digital|platform|saas/i.test(blob)) score += 6;

    // V24.1 CRITICAL: travel/hospitality always outrank pure software eng when profile is travel-oriented
    const isTravelProfile = !!(profile.travelIndustryExperience || profile.tourismExperience || profile.hospitalityExperience ||
      STATE.executiveMode || ((STATE.discoveryModes || []).includes("travel")));
    const isPureSoftware = /software engineer|backend engineer|frontend engineer|full.?stack|devops|sre\b|machine learning engineer|data scientist|ios engineer|android engineer/i.test(title) &&
      !/travel|tourism|hospitality|hotel|ota|airline|tour/i.test(blob);
    if (isTravelProfile && isPureSoftware && !profile.technologyExperience) {
      score -= 35;
    }
    // Boost travel/hospitality/OTA/airline/BD titles aggressively for travel profiles
    if (isTravelProfile) {
      if (/travel|tourism|hospitality|hotel|ota|airline|inbound|tour operator|destination|partnership|business development|country manager|general manager/i.test(title)) score += 16;
      if (/travel|tourism|hospitality|hotel|inbound|airline|ota/i.test(blob)) score += 8;
    }
    // Discovery mode boosts
    if ((STATE.discoveryModes || []).includes("foreign")) {
      if (/google|microsoft|amazon|apple|meta|cisco|oracle|salesforce|accenture|deloitte|pwc|ey\b|kpmg|ibm|booking|expedia|agoda|airbnb|rakuten|mercari|line|paypay/i.test(company + " " + blob)) score += 14;
    }
    if ((STATE.discoveryModes || []).some(m => m === "embassy" || m === "government")) {
      if (/embassy|consulate|mofa|jetro|jica|united nations|un\b|government|public sector|ministry|foreign affairs/i.test(blob + " " + company)) score += 16;
    }

    // Preferred role title match (strong)
    (profile.preferredRoles || []).forEach(r => {
      const rl = String(r).toLowerCase();
      if (title.includes(rl) || rl.split(" ").filter(w => w.length > 3).some(w => title.includes(w))) score += 10;
    });

    // Executive / management prioritization
    const isExecTitle = /director|general manager|country manager|head of|vice president|president|executive|vp\b|regional manager|chief /i.test(title);
    const isJunior = /assistant|staff|crew|intern|アルバイト|パート|junior|entry|front.?desk agent|receptionist|bell|housekeep/i.test(title);
    // V25.0 Travel Executive Engine
    if (STATE.executiveMode || profile.executiveLevel || (STATE.preferences && STATE.preferences.executive)) {
      if (isExecTitle) score += 22;
      if (/country manager|general manager|managing director|business development|partnerships|regional manager|executive consultant|senior advisor/i.test(title)) score += 16;
      if (isJunior) score -= 35;
      if (/front.?desk|receptionist|part.?time|アルバイト|junior|entry.?level/i.test(title)) score -= 20;
      if (/business development|partnerships|strategy|commercial|alliance/i.test(title)) score += 14;
    } else if (profile.managementLevel || (STATE.preferences && STATE.preferences.management)) {
      if (/manager|director|lead|supervisor|head/i.test(title)) score += 10;
      if (isJunior) score -= 8;
    }

    // Preferences engine
    const pref = STATE.preferences || {};
    if (pref.partTime || (STATE.goals || []).includes("part-time")) {
      if (/part.?time|アルバイト|パート|週\d日|シフト|時給|hourly|casual/i.test(blob)) score += 16;
      else if (/full.?time|正社員|annual salary/i.test(blob)) score -= 8;
    }
    if (pref.fullTime || (STATE.goals || []).includes("full-time")) {
      if (/full.?time|正社員|permanent|正社員/i.test(blob)) score += 10;
    }
    if (pref.remote || (STATE.goals || []).includes("remote")) {
      if (/remote|remote.?work|在宅|リモート|work from home|wfh/i.test(blob)) score += 12;
    }
    if (pref.hybrid && /hybrid|フレックス|在宅併用/i.test(blob)) score += 8;
    if (pref.contract && /contract|契約|業務委託/i.test(blob)) score += 8;
    if (pref.freelance && /freelance|業務委託|業務請負/i.test(blob)) score += 8;
    if (pref.temporary && /temporary|派遣|期間限定/i.test(blob)) score += 6;
    if (pref.entryLevel && /entry|junior|新卒|未経験/i.test(title)) score += 8;

    (STATE.categories || []).forEach(c => {
      if (blob.includes(c.toLowerCase())) score += 5;
    });

    // Location filters + V24.4 Tokyo Priority Mode
    const locs = STATE.locationFilters || [];
    if (locs.length) {
      const hit = locs.some(l => loc.includes(String(l).toLowerCase()) || blob.includes(String(l).toLowerCase()));
      if (hit) score += 10;
      else if (!/remote|anywhere|worldwide|japan/i.test(loc)) score -= 6;
    }
    if (profile.currentLocation && loc.includes(profile.currentLocation.toLowerCase())) score += 8;
    if (/japan|tokyo|osaka|yokohama|kyoto|nagoya|fukuoka|日本|東京|大阪|横浜|京都|名古屋|福岡/i.test(loc)) score += 5;
    // V25.0 Tokyo Priority Engine
    if (/tokyo|東京/i.test(loc)) score += 25;
    else if (/yokohama|横浜/i.test(loc)) score += 20;
    else if (/remote|anywhere japan|worldwide|anywhere/i.test(loc)) score += 15;
    else if (/japan|日本/i.test(loc) && !/osaka|kyoto|nagoya|fukuoka|大阪|京都|名古屋|福岡/i.test(loc)) score += 12;

    // Known Japan travel / international employers boost
    if (JAPAN_TRAVEL_EMPLOYERS.some(e => company.includes(e.name.toLowerCase().split(" ")[0]) || company.includes((e.domain || "").split(".")[0]))) {
      score += 10;
    }
    if (typeof INTERNATIONAL_EMPLOYERS !== "undefined" && INTERNATIONAL_EMPLOYERS.some(e => company.includes(e.name.toLowerCase().split(" ")[0]) || company.includes((e.domain || "").split(".")[0]))) {
      score += 10;
    }
    // V24.4 Tokyo employer priority boost
    if (typeof TOKYO_PRIORITY_EMPLOYERS !== "undefined") {
      const co = company + " " + blob;
      if (TOKYO_PRIORITY_EMPLOYERS.some(e => co.includes(e))) score += 22;
    }

    if (!job.url || job.url === "#") score -= 18;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  // ─── Job fetch engine (preserved & adapted from V22) ───────────────
  async function jget(url, timeoutMs = 9000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
    finally { clearTimeout(t); }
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

  function normalizeJob(raw, source) {
    const id = String(raw.id || raw.uuid || raw.absolute_url || raw.url || (raw.title + raw.company + Math.random())).slice(0, 120);
    const candidateUrl = raw.url || raw.absolute_url || raw.applyUrl || raw.hostedUrl || "";
    const safeUrl = /^https?:\/\//i.test(String(candidateUrl)) ? String(candidateUrl) : "#";
    return {
      id,
      title: raw.title || raw.jobTitle || raw.text || "Untitled",
      company: raw.company || raw.company_name || raw.companyName || raw.employer || "Company",
      location: raw.location || raw.candidate_required_location || raw.jobGeo || raw.city || "Japan",
      salary: raw.salary || raw.compensation || raw.wage || "",
      workType: raw.workType || raw.job_type || (Array.isArray(raw.jobType) ? raw.jobType.join(" ") : raw.jobType) || "",
      visa: raw.visa || raw.visaInfo || "",
      posted: raw.posted || raw.updated_at || raw.createdAt || raw.date || "",
      url: safeUrl,
      companyUrl: raw.companyUrl || raw.company_url || "",
      applicationMethod: raw.applicationMethod || "External employer / job-board page",
      description: (raw.description || raw.jobDescription || raw.content || "").slice(0, 1200),
      source: source || raw.source || "Feed",
      matchScore: 0
    };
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
    { ats: "greenhouse", slug: "rakuten" },
    { ats: "greenhouse", slug: "mercari" },
    { ats: "greenhouse", slug: "smartnews" },
    { ats: "greenhouse", slug: "klook" },
    { ats: "greenhouse", slug: "getyourguide" },
    { ats: "greenhouse", slug: "airbnb" },
    { ats: "greenhouse", slug: "paypay" },
    { ats: "greenhouse", slug: "wise" },
    { ats: "greenhouse", slug: "duolingo" },
    { ats: "greenhouse", slug: "tripadvisor" },
    { ats: "greenhouse", slug: "bookingcom" },
    { ats: "greenhouse", slug: "expedia" },
    { ats: "greenhouse", slug: "agoda" },
    { ats: "greenhouse", slug: "skyscanner" },
    { ats: "greenhouse", slug: "kayak" },
    { ats: "greenhouse", slug: "hoshinoresorts" },
    { ats: "greenhouse", slug: "hilton" },
    { ats: "greenhouse", slug: "marriott" },
    { ats: "greenhouse", slug: "hyatt" },
    { ats: "greenhouse", slug: "accor" },
    { ats: "greenhouse", slug: "ihg" },
    { ats: "greenhouse", slug: "fourseasons" },
    { ats: "greenhouse", slug: "softbank" },
    { ats: "greenhouse", slug: "linecorp" },
    { ats: "greenhouse", slug: "cyberagent" },
    { ats: "greenhouse", slug: "recruit" },
    { ats: "lever", slug: "line" },
    { ats: "lever", slug: "indeed" },
    { ats: "lever", slug: "gogoro" },
    { ats: "lever", slug: "netflix" },
    { ats: "lever", slug: "spotify" },
    { ats: "ashby", slug: "notion" },
    { ats: "ashby", slug: "linear" },
    { ats: "ashby", slug: "ramp" }
  ];

  async function fetchAtsFeeds() {
    const out = [];
    const tasks = ATS_SLUGS.map(async ({ ats, slug }) => {
      try {
        if (ats === "greenhouse") {
          const d = await jget(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`, 8000);
          ((d && d.jobs) || []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.title, company: slug, location: (j.location && j.location.name) || "Location not specified",
            url: j.absolute_url, description: "", posted: j.updated_at
          }, "Greenhouse")));
        } else if (ats === "lever") {
          const d = await jget(`https://api.lever.co/v0/postings/${slug}?mode=json`, 8000);
          (Array.isArray(d) ? d : []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.text, company: slug, location: (j.categories && j.categories.location) || "Location not specified",
            url: j.hostedUrl || j.applyUrl, description: (j.descriptionPlain || "").slice(0, 800), posted: j.createdAt
          }, "Lever")));
        } else if (ats === "ashby") {
          const d = await jget(`https://api.ashbyhq.com/posting-api/job-board/${slug}`, 8000);
          ((d && d.jobs) || []).forEach(j => out.push(normalizeJob({
            id: j.id, title: j.title, company: slug, location: j.location || "Location not specified",
            url: j.jobUrl || j.applyUrl, description: (j.descriptionPlain || "").slice(0, 800)
          }, "Ashby")));
        }
      } catch {}
    });
    await Promise.allSettled(tasks);
    return out;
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
    const kws = [];
    const pref = STATE.preferences || {};
    if (pref.partTime || (STATE.goals || []).includes("part-time")) kws.push("part time", "アルバイト", "パート", "時給");
    if (pref.fullTime || (STATE.goals || []).includes("full-time")) kws.push("full time", "正社員");
    if (pref.remote || (STATE.goals || []).includes("remote")) kws.push("remote Japan", "在宅", "リモート");
    if (pref.executive || STATE.executiveMode || (STATE.goals || []).includes("executive")) {
      kws.push("director", "general manager", "business development", "country manager", "partnerships");
    }
    if (pref.management) kws.push("manager", "operations manager");
    if (pref.contract) kws.push("contract", "契約社員");
    if (pref.freelance) kws.push("freelance", "業務委託");
    (STATE.categories || []).forEach(c => kws.push(c));
    // Always prioritize travel/tourism/hospitality for Japan focus (V24.1 critical)
    kws.push("travel", "tourism", "hospitality", "hotel", "inbound tourism", "OTA", "airline", "business development");
    if ((STATE.discoveryModes || []).includes("foreign")) kws.push("Google Japan", "Amazon Japan", "Microsoft Japan", "Accenture", "foreign capital");
    if ((STATE.discoveryModes || []).includes("embassy")) kws.push("embassy", "consulate", "international organization");
    if ((STATE.discoveryModes || []).includes("government")) kws.push("JETRO", "JICA", "MOFA", "public sector");
    if ((STATE.discoveryModes || []).includes("travel") || !(STATE.discoveryModes || []).length) kws.push("tour operator", "destination management", "partnerships");
    if (STATE.profile) {
      (STATE.profile.preferredRoles || []).slice(0, 8).forEach(r => kws.push(r));
      if (STATE.profile.travelIndustryExperience) kws.push("travel", "tourism", "inbound", "tour operator");
      if (STATE.profile.hospitalityExperience) kws.push("hotel", "hospitality", "resort");
      if (STATE.profile.technologyExperience) kws.push("travel technology", "OTA");
      if (STATE.profile.managementLevel || STATE.profile.executiveLevel) kws.push("director", "general manager", "business development");
    }
    (STATE.locationFilters || []).forEach(l => kws.push(l));
    if (!kws.length) kws.push("Japan travel", "hotel", "tourism");
    return [...new Set(kws.map(k => String(k).toLowerCase()))].slice(0, 16);
  }


  // ─── V25.0 Japan Deep Search Mode ──────────────────────────────────
  function buildJapanDeepSearchLinks() {
    const profile = STATE.profile || {};
    const roles = (profile.preferredRoles || []).slice(0, 4);
    const skills = (profile.skills || []).slice(0, 5);
    const locs = STATE.locationFilters || [];
    const locStr = locs.length ? locs.join(" OR ") : "Tokyo";
    const roleStr = roles.length ? roles.join(" OR ") : "Business Development OR General Manager OR Director";
    const kwBase = [roleStr, "Japan", locStr].filter(Boolean).join(" ");
    const q = encodeURIComponent(kwBase);
    const qRole = encodeURIComponent(roles[0] || "Director");
    const qLoc = encodeURIComponent(locs[0] || "Tokyo");
    const links = [
      { name: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=Japan` },
      { name: "Indeed Japan", url: `https://jp.indeed.com/jobs?q=${q}&l=${encodeURIComponent(locStr)}` },
      { name: "Jobs in Japan", url: `https://jobsinjapan.com/job-search/?keyword=${qRole}` },
      { name: "GaijinPot", url: `https://jobs.gaijinpot.com/job/index/page/1/lang/en?keyword=${qRole}` },
      { name: "CareerCross", url: `https://www.careercross.com/en/job-search?keyword=${qRole}` },
      { name: "Daijob", url: `https://www.daijob.com/en/jobs?keyword=${qRole}` },
      { name: "HelloWorld Japan", url: `https://helloworldjapan.com/en/job` },
      { name: "Google Jobs", url: `https://www.google.com/search?q=${q}+jobs&ibp=htl;jobs` },
      { name: "HotelCareer", url: `https://www.hotelcareer.jp/` },
      { name: "Mynavi", url: `https://tenshoku.mynavi.jp/` },
      { name: "KyujinBox", url: `https://xn--pckua2a7gp15o89zb.com/` },
      { name: "Townwork", url: `https://townwork.net/` },
      { name: "Baitoru", url: `https://www.baitoru.com/` }
    ];
    // Employer career deep links for priority companies
    (PRIORITY_EMPLOYER_DB.travel || []).slice(0, 8).forEach(name => {
      const e = (typeof JAPAN_TRAVEL_EMPLOYERS !== "undefined" ? JAPAN_TRAVEL_EMPLOYERS : []).find(x => (x.name || "").toLowerCase().includes(name.toLowerCase().split(" ")[0]));
      if (e && e.career) links.push({ name: name + " Careers", url: e.career });
    });
    return links;
  }

  function openJapanDeepSearch() {
    const links = buildJapanDeepSearchLinks();
    let opened = 0;
    links.slice(0, 8).forEach((l, i) => {
      setTimeout(() => {
        try { window.open(l.url, "_blank", "noopener,noreferrer"); } catch (_) {}
      }, i * 250);
      opened++;
    });
    say(tx(`Opened ${opened} Japan Deep Search tabs`, `Japan Deep Search を${opened}タブ開きました`), 3);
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
    // V24.4: one company once — keep highest matchScore + count other positions
    const byCompany = new Map();
    const counts = new Map();
    const seenTitle = new Set();
    for (const j of list) {
      const co = String(j.company || "unknown").toLowerCase().trim();
      const titleKey = (co + "|" + String(j.title || "").toLowerCase()).slice(0, 160);
      if (seenTitle.has(titleKey)) continue;
      seenTitle.add(titleKey);
      counts.set(co, (counts.get(co) || 0) + 1);
      const prev = byCompany.get(co);
      if (!prev || (j.matchScore || 0) > (prev.matchScore || 0)) {
        byCompany.set(co, j);
      }
    }
    return Array.from(byCompany.values()).map(j => {
      const co = String(j.company || "unknown").toLowerCase().trim();
      const total = counts.get(co) || 1;
      return Object.assign({}, j, { morePositions: Math.max(0, total - 1) });
    });
  }

  async function fetchRealOpportunities() {
    say(tx("Searching real opportunities…", "実際の求人を検索中…"), 4);
    const keywords = buildSearchKeywords();
    const token = STATE.settings?.apifyToken || L("fj_apify_token", "") || "";

    const [ats, remote] = await Promise.all([
      fetchAtsFeeds(),
      fetchRemoteFeeds(keywords)
    ]);

    let apifyJobs = [];
    if (token) {
      // Best-effort Japan boards via Apify (same actors as V22 when token present)
      try {
        const actors = [
          { id: "epctex/indeed-scraper", label: "Indeed JP" },
          { id: "epctex/baitoru-scraper", label: "Baitoru" }
        ];
        // Lightweight: one keyword run if token exists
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
              description: it.description || ""
            }, a.label));
          });
        }
      } catch {}
    }

    // Keep the Japan-first promise: retain Japan-based roles and remote roles
    // explicitly open to Japan / worldwide. Do not label unknown global roles as Japan jobs.
    const japanRelevant = remote.filter(j => {
      const place = String(j.location || "").toLowerCase();
      return /japan|日本|tokyo|osaka|worldwide|anywhere|global/i.test(place);
    });
    let all = [...ats, ...apifyJobs, ...japanRelevant];
    // V24.2: score first, then one company = best score only
    all.forEach(j => { j.matchScore = scoreJobMatch(j, STATE.profile); });
    all = dedupeJobs(all);
    all.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

    STATE.jobs = all.slice(0, 200);
    STATE.lastFetch = Date.now();
    persist();
    if (!(STATE.settings?.apifyToken || L("fj_apify_token", "")) && STATE.jobs.length < 5) {
      say(tx("Few live feeds — try Japan Deep Search for LinkedIn/Indeed/GaijinPot", "ライブ求人が少ない場合は Japan Deep Search を試してください"), 3.5);
    } else {
      say(tx(`${STATE.jobs.length} opportunities found`, `${STATE.jobs.length}件の求人が見つかりました`));
    }
    return STATE.jobs;
  }

  // ─── Full ZIP profile package export / import ──────────────────────
  async function exportPackage() {
    // V24.2: single FindJobNow.fjn JSON (iPhone-friendly) — replaces multi-file ZIP as primary
    const resume = await readStoredResume();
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
      profile: STATE.profile,
      applicationNote: STATE.applicationNote,
      goals: STATE.goals,
      preferences: STATE.preferences,
      categories: STATE.categories,
      locationFilters: STATE.locationFilters,
      executiveMode: STATE.executiveMode,
      discoveryModes: STATE.discoveryModes || [],
      discoveryMode: (STATE.discoveryModes || [])[0] || "travel", // legacy compatibility
      jobs: STATE.jobs,
      bookmarks: STATE.bookmarks,
      tracker: STATE.tracker,
      history: STATE.history,
      settings: STATE.settings,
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
    try {
      let pkg = null;
      const name = (file.name || "").toLowerCase();
      if (name.endsWith(".zip")) {
        await loadLibrary("zip", LIB_URLS.zip);
        const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
        const profileFile = zip.file("profile.json") || zip.file(/profile\.json$/i)[0];
        if (!profileFile) throw new Error("profile.json missing from ZIP");
        pkg = JSON.parse(await profileFile.async("string"));
        const resumeEntry = Object.values(zip.files).find(x => !x.dir && x.name.startsWith("resume/"));
        if (resumeEntry) {
          const blob = await resumeEntry.async("blob");
          const resumeFile = new File([blob], resumeEntry.name.split("/").pop(), { type: blob.type || "application/pdf" });
          const hash = await sha256(await resumeFile.arrayBuffer());
          await storeResumeFile(resumeFile, hash);
          STATE.resumeHash = hash;
          STATE.resumeName = resumeFile.name;
        }
      } else {
        // .fjn or .json
        pkg = JSON.parse(await file.text());
      }
      if (!pkg || typeof pkg !== "object") throw new Error("Invalid package");
      if (pkg.profile) STATE.profile = pkg.profile;
      if (pkg.applicationNote || pkg.masterNote) STATE.applicationNote = pkg.applicationNote || pkg.masterNote;
      if (pkg.goals) STATE.goals = pkg.goals;
      if (pkg.preferences) STATE.preferences = { ...STATE.preferences, ...pkg.preferences };
      if (pkg.categories) STATE.categories = pkg.categories;
      if (pkg.locationFilters) STATE.locationFilters = pkg.locationFilters;
      if (pkg.executiveMode != null) STATE.executiveMode = !!pkg.executiveMode;
      if (Array.isArray(pkg.discoveryModes)) STATE.discoveryModes = pkg.discoveryModes;
      else if (pkg.discoveryMode) STATE.discoveryModes = pkg.discoveryMode === "all" ? ["travel","foreign","embassy","government"] : [pkg.discoveryMode];
      if (Array.isArray(pkg.jobs)) STATE.jobs = pkg.jobs;
      if (pkg.tracker) STATE.tracker = { ...STATE.tracker, ...pkg.tracker };
      if (Array.isArray(pkg.bookmarks)) STATE.bookmarks = pkg.bookmarks;
      if (Array.isArray(pkg.history)) STATE.history = pkg.history;
      if (pkg.settings) STATE.settings = { ...STATE.settings, ...pkg.settings };
      STATE.discoveryModes = Array.isArray(STATE.discoveryModes) ? STATE.discoveryModes : ["travel"];
      if (pkg.resumeHash) STATE.resumeHash = pkg.resumeHash;
      if (pkg.resumeName) STATE.resumeName = pkg.resumeName;
      if (pkg.resume && pkg.resume.data) {
        try {
          const bin = atob(pkg.resume.data);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const blob = new Blob([bytes], { type: pkg.resume.mime || "application/pdf" });
          const resumeFile = new File([blob], pkg.resume.name || "resume.pdf", { type: pkg.resume.mime || "application/pdf" });
          const hash = pkg.resume.hash || await sha256(await resumeFile.arrayBuffer());
          await storeResumeFile(resumeFile, hash);
          STATE.resumeHash = hash;
          STATE.resumeName = resumeFile.name;
          STATE.resumeMime = resumeFile.type;
        } catch (e) { console.warn("resume restore", e); }
      }
      STATE.packageReady = !!STATE.profile;
      STATE.analysisDone = !!STATE.profile;
      STATE.view = "home";
      persist();
      say(tx("Package imported", "パッケージを読み込みました"));
      render();
    } catch (err) {
      console.error(err);
      say(tx("Import failed. Use FindJobNow.fjn or JSON/ZIP package.", "インポート失敗。.fjn / JSON / ZIP を確認してください。"));
    }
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
    const ready = {
      resume: !!STATE.resumeHash || !!STATE.profile,
      profile: !!STATE.profile,
      note: !!(STATE.applicationNote && STATE.applicationNote.trim()),
      link: /^https?:\/\//i.test(job.url || "")
    };
    const num = (typeof index === "number" && index >= 0) ? `<span class="job-num">#${index + 1}</span> ` : "";
    const more = (job.morePositions && job.morePositions > 0)
      ? `<div class="more-positions" style="font-size:12px;color:var(--mu);margin:4px 0 2px">${tx("Top Position", "トップポジション")}: ${esc(job.title)} · +${job.morePositions} ${tx("More Positions", "件の追加ポジション")}</div>`
      : "";
    const allReady = ready.resume && ready.profile && ready.note && ready.link;
    return `<article class="job-card" data-job-id="${job.id}">
      ${matchBadge(job.matchScore || 0)}
      <h3>${num}${esc(job.title)}</h3>
      <div class="company">${esc(job.company)}</div>
      ${more}
      <div class="job-meta">
        ${job.location ? `<span class="chip">📍 ${esc(job.location)}</span>` : ""}
        ${job.salary ? `<span class="chip">💰 ${esc(job.salary)}</span>` : ""}
        ${job.workType ? `<span class="chip">🕐 ${esc(job.workType)}</span>` : ""}
        ${job.visa ? `<span class="chip">🛂 ${esc(job.visa)}</span>` : ""}
        ${job.posted ? `<span class="chip">📅 ${esc(String(job.posted).slice(0, 10))}</span>` : ""}
        <span class="chip">📎 ${esc(job.source || "")}</span>
        ${job.companyUrl ? `<a class="chip" href="${esc(job.companyUrl)}" target="_blank" rel="noopener">🏢 Site</a>` : ""}
      </div>
      <div class="job-status-row">
        <span>${ready.resume ? "✅" : "⬜"} Resume</span>
        <span>${ready.profile ? "✅" : "⬜"} Profile</span>
        <span>${ready.note ? "✅" : "⬜"} Note</span>
        <span>${ready.link ? "✅" : "⬜"} Job Link</span>
      </div>
      <div class="job-actions">
        <button type="button" class="btn primary sm" data-open-apply="${job.id}">${tx("Apply Assist", "応募アシスト")}</button>
        ${ready.link ? `<a class="btn secondary sm" href="${esc(job.url)}" target="_blank" rel="noopener noreferrer" data-quick-apply="${job.id}" title="${tx("Opens employer page only — does not auto-submit", "雇用主ページを開くのみ・自動応募しません")}">⚡ ${tx("QUICK APPLY READY", "クイック応募準備")}</a>` : ""}
        <button type="button" class="btn secondary sm" data-save-job="${job.id}">${tx("Save", "保存")}</button>
        ${ready.link ? `<a class="btn secondary sm" href="${esc(job.url)}" target="_blank" rel="noopener noreferrer">${tx("Open", "開く")}</a>` : `<span class="chip">${tx("Apply link unavailable", "応募リンクなし")}</span>`}
      </div>
      ${allReady ? `<div style="font-size:11px;color:var(--mu);margin-top:6px">${tx("Resume Ready ✅ · Application Note Ready ✅ · Profile Ready ✅ · Job Link Ready ✅", "履歴書✅ · 応募メモ✅ · プロフィール✅ · 求人リンク✅")}</div>` : ""}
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
    const pref = STATE.preferences || {};
    const locs = STATE.locationFilters || [];
    const locOpts = ["Tokyo", "Yokohama", "Osaka", "Kyoto", "Nagoya", "Fukuoka", "Remote", "Anywhere Japan"];
    const items = [
      ["fullTime", "Full Time", "正社員"],
      ["partTime", "Part Time", "パート"],
      ["contract", "Contract", "契約"],
      ["temporary", "Temporary", "派遣・臨時"],
      ["freelance", "Freelance", "フリーランス"],
      ["remote", "Remote", "リモート"],
      ["hybrid", "Hybrid", "ハイブリッド"],
      ["onsite", "Onsite", "出社"],
      ["executive", "Executive", "役員・幹部"],
      ["management", "Management", "管理職"],
      ["entryLevel", "Entry Level", "エントリー"],
      ["any", "Any", "すべて"]
    ];
    const chk = (key, en, jp) => {
      const on = !!pref[key];
      return `<label class="chk-row fj-select-row" style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--bd,#1a2a40)"><input type="checkbox" data-pref="${key}" ${on ? "checked" : ""}><span class="fj-option-label">${tx(en, jp)}</span><small class="fj-selected-state">${selectedMark(on)}</small></label>`;
    };
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">${tx("Job Preferences", "希望条件")}</h2>
      <p style="color:var(--mu);font-size:13px;margin:0 0 14px">${tx("Selections influence ranking and search keywords.", "選択内容が検索とマッチ順位に反映されます。")}</p>
      <div class="profile-section">
        <h3>${tx("Employment & work style", "雇用形態・働き方")}</h3>
        ${items.map(([k,e,j]) => chk(k,e,j)).join("")}
      </div>
      <div class="profile-section">
        <h3>${tx("CURRENT LOCATIONS", "現在の勤務地")}</h3>
        <div class="fj-current-locations">${locs.length ? locs.map(l => `<span>✅ ${esc(l)}</span>`).join("") : `<span>${tx("⬜ No locations selected", "⬜ 勤務地未選択")}</span>`}</div>
      </div>
      <div class="profile-section">
        <h3>${tx("Japan location focus", "勤務地")}</h3>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${locOpts.map(l => {
            const on = locs.includes(l);
            return `<button type="button" class="chip ${on ? "active" : ""}" data-loc="${esc(l)}">${on ? "✅" : "⬜"} ${esc(l)} <small>${selectedMark(on)}</small></button>`;
          }).join("")}
        </div>
      </div>
      <div class="profile-section">
        <h3>${tx("Travel Executive Mode", "旅行業界エグゼクティブモード")}</h3>
        <label class="chk-row" style="display:flex;align-items:center;gap:10px">
          <input type="checkbox" id="chkExecMode" ${STATE.executiveMode ? "checked" : ""}>
          <span>${tx("Prioritize Director / GM / BD / Country Manager roles; de-rank junior service jobs.", "ディレクター・GM・事業開発・カントリーマネージャーを優先。")}</span>
        </label>
      </div>
      <button type="button" class="btn primary" id="btnSavePrefs" style="width:100%;min-height:48px;margin-top:12px">${tx("Save preferences", "希望条件を保存")}</button>
      <button type="button" class="btn secondary" id="btnPrefsToJobs" style="width:100%;margin-top:8px">${tx("Go to Jobs", "求人へ")}</button>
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
        ${modes.filter(([id]) => id !== "all").map(([id, label]) => { const on = selectedModes.includes(id); return `<button type="button" class="chip ${on ? "active" : ""}" data-discovery="${id}">${on ? "✅" : "⬜"} ${label} <small>${selectedMark(on)}</small></button>`; }).join("")}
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
    return `<div class="screen-enter landing-hero">
      <h1>FindJob <span style="color:var(--ac)">Now</span></h1>
      <p class="sub">${tx(
        "Real jobs. Matched to you. Apply faster. Everything stays on this device.",
        "実際の求人。あなたにマッチ。応募を速く。すべてこの端末に保存。"
      )}</p>
      <div class="landing-actions">
        <button type="button" class="btn primary pulse" id="btnUploadResume">📄 ${tx("Upload Resume", "履歴書をアップロード")}</button>
        <button type="button" class="btn secondary" id="btnNoResume">${tx("Continue Without Resume", "履歴書なしで続ける")}</button>
        <button type="button" class="btn ghost" id="btnLoadProfile">${tx("Load Saved Profile", "保存済みプロフィールを読込")}</button>
      </div>
      <p style="margin-top:28px;font-size:12px;color:var(--mu)">${tx("Free · Private · No signup · PWA", "無料 · プライベート · 登録不要 · PWA")}</p>
      <input type="file" id="resumeInput" accept=".pdf,.docx,.doc,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" class="hidden">
      <input type="file" id="packageInput" accept=".fjn,.json,.zip,application/json,application/zip" class="hidden">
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
    const field = (key, label, type = "text") => {
      const val = Array.isArray(p[key]) ? p[key].join(", ") : (p[key] ?? "");
      if (type === "textarea") {
        return `<div class="field-row"><label>${label}</label><textarea data-pf="${key}" ${editable ? "" : "readonly"}>${esc(val)}</textarea></div>`;
      }
      return `<div class="field-row"><label>${label}</label><input type="${type}" data-pf="${key}" value="${esc(val)}" ${editable ? "" : "readonly"}></div>`;
    };
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 4px">${tx("Master Profile", "マスタープロフィール")}</h2>
      <p style="color:var(--mu);font-size:13px;margin:0 0 16px">${tx("Auto-generated from your resume. Edit anything.", "履歴書から自動生成。自由に編集できます。")}</p>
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
        ${field("education", tx("Education", "学歴"), "textarea")}
        ${field("workHistory", tx("Work History Summary", "職歴概要"), "textarea")}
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
      ${nextStep(tx("Save profile, then find real opportunities", "プロフィールを保存して実際の求人を探す"))}
      <button type="button" class="btn primary pulse" id="btnSaveProfile" style="width:100%;min-height:52px;margin-top:8px">
        ${tx("Save Profile & Package", "プロフィールとパッケージを保存")}
      </button>
      <button type="button" class="btn secondary" id="btnFindJobsFromProfile" style="width:100%;min-height:48px;margin-top:10px">
        ⚙️ ${tx("Review Job Preferences", "希望条件を確認")}
      </button>
    </div>`;
  }

  function renderNoResumeGoals() {
    const goals = [
      ["part-time", tx("Part-Time", "パートタイム")],
      ["hourly", tx("Hourly Work", "時給ワーク")],
      ["full-time", tx("Full-Time", "フルタイム")],
      ["executive", tx("Executive", "エグゼクティブ")],
      ["remote", tx("Remote", "リモート")],
      ["any", tx("Any Job", "すべて")]
    ];
    return `<div class="screen-enter" style="padding:16px">
      <h2 style="margin:0 0 4px">${tx("Choose Goal", "目標を選ぶ")}</h2>
      <p style="color:var(--mu);font-size:13px">${tx("Select all that apply", "該当するものをすべて選択")}</p>
      <div class="chk-grid">
        ${goals.map(([v, l]) => chk(STATE.goals, l, v, "goals")).join("")}
      </div>
      ${nextStep(tx("Next: pick categories", "次：カテゴリを選択"))}
      <button type="button" class="btn primary" id="btnGoalsNext" style="width:100%;min-height:52px;margin-top:12px">${tx("Continue", "続ける")}</button>
    </div>`;
  }

  function renderNoResumeCategories() {
    const cats = [
      ["tourism", "Tourism"], ["travel", "Travel"], ["hotel", "Hotel"],
      ["hospitality", "Hospitality"], ["retail", "Retail"], ["restaurant", "Restaurant"],
      ["customer-service", "Customer Service"], ["warehouse", "Warehouse"],
      ["delivery", "Delivery"], ["office", "Office Work"], ["remote-work", "Remote Work"]
    ];
    return `<div class="screen-enter" style="padding:16px">
      <h2 style="margin:0 0 4px">${tx("Categories", "カテゴリ")}</h2>
      <p style="color:var(--mu);font-size:13px">${tx("Select all that apply", "該当するものをすべて選択")}</p>
      <div class="chk-grid">
        ${cats.map(([v, l]) => chk(STATE.categories, l, v, "categories")).join("")}
      </div>
      ${nextStep(tx("Find real opportunities", "実際の求人を探す"))}
      <button type="button" class="btn primary pulse" id="btnFindFromCats" style="width:100%;min-height:52px;margin-top:12px">
        🔍 ${tx("Find Real Opportunities", "実際の求人を探す")}
      </button>
    </div>`;
  }

  function renderHome() {
    const p = STATE.profile;
    const jobCount = STATE.jobs.length;
    const savedCount = Object.values(STATE.tracker).reduce((n, a) => n + (a?.length || 0), 0);
    const sortedJobs = [...(STATE.jobs || [])].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    const topRec = sortedJobs.filter(j => (j.matchScore || 0) >= 80).slice(0, 10);
    const topFallback = topRec.length ? topRec : sortedJobs.slice(0, 10);
    const tokyoJobs = sortedJobs.filter(j => /tokyo|yokohama|東京|横浜/i.test((j.location||"")+" "+(j.title||"")+" "+(j.company||"")) || /remote|anywhere japan/i.test(j.location||"")).slice(0, 10);
    const travelJobs = sortedJobs.filter(j => /travel|tourism|tour|ota|airline|inbound|destination/i.test((j.title||"")+" "+(j.company||"")+" "+(j.description||""))).slice(0, 10);
    const execJobs = sortedJobs.filter(j => /director|manager|executive|head of|country manager|general manager|vp\b|president|managing director/i.test(j.title||"")).slice(0, 10);
    const hospJobs = sortedJobs.filter(j => /hotel|hospitality|resort|guest|fnb|f&b|concierge/i.test((j.title||"")+" "+(j.company||"")+" "+(j.description||""))).slice(0, 10);
    const foreignJobs = sortedJobs.filter(j => /google|microsoft|amazon|apple|meta|cisco|oracle|salesforce|booking|expedia|agoda|airbnb|klook|accenture|deloitte|pwc|ey\b|kpmg|hilton|marriott|hyatt|rakuten/i.test((j.company||"")+" "+(j.title||""))).slice(0, 10);
    const govJobs = sortedJobs.filter(j => /mofa|jetro|jica|jnto|united nations|\bun\b|embassy|government|public sector|国際協力|外務省/i.test((j.company||"")+" "+(j.title||"")+" "+(j.description||""))).slice(0, 10);
    const firstName = (p?.fullName || "You").split(" ")[0];
    const execBadge = STATE.executiveMode ? `<span style="display:inline-block;background:var(--gold,#D4B36A);color:#0B1A2E;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;margin-left:6px">Travel Executive</span>` : "";
    return `<div class="screen-enter" style="padding:16px">
      <h2 style="margin:0 0 4px">${tx("Home", "ホーム")}${execBadge}</h2>
      <p style="color:var(--mu);font-size:14px;margin:0 0 16px">
        ${p?.fullName ? tx(`Welcome back, ${p.fullName.split(" ")[0]}`, `おかえりなさい、${p.fullName.split(" ")[0]}さん`) : tx("Ready to find real jobs", "実際の求人を探す準備ができました")}
      </p>
      <div class="profile-section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-size:12px;color:var(--mu)">${tx("Package status", "パッケージ状態")}</div>
            <div style="font-weight:700;margin-top:4px">
              ${STATE.packageReady ? "✅ " + tx("Ready", "準備完了") : "⬜ " + tx("Incomplete", "未完了")}
            </div>
          </div>
          <div style="text-align:right;font-size:13px">
            <div>${jobCount} ${tx("jobs", "求人")}</div>
            <div>${savedCount} ${tx("tracked", "追跡中")}</div>
          </div>
        </div>
        ${p && (p.preferredRoles || []).length ? `<div style="margin-top:10px;font-size:12px;color:var(--mu)"><strong>${tx("Job targets", "求人ターゲット")}:</strong> ${(p.preferredRoles || []).slice(0, 8).map(esc).join(" · ")}</div>` : ""}
      </div>
      ${currentSearchSettings()}
      ${topFallback.length ? `
      <section class="profile-section" style="margin-bottom:14px">
        <h3 style="margin:0 0 8px">⭐ ${tx("Recommended For", "おすすめ")} ${esc(firstName)} (${topFallback.length})</h3>
        <p style="font-size:12px;color:var(--mu);margin:0 0 10px">${topRec.length ? tx("Top matches from your profile.", "プロフィールに基づくトップマッチ") : tx("Best available matches (sorted by score).", "スコア順の最良マッチ")}</p>
        ${topFallback.map((j,i)=>jobCard(j,i)).join("")}
      </section>` : `<section class="profile-section"><p style="font-size:13px;color:var(--mu)">${tx("Tap Find Real Opportunities to load jobs matched to your profile.", "「実際の求人を探す」でプロフィールに合う求人を読み込みます。")}</p></section>`}
      ${tokyoJobs.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>🗼 ${tx("Top 10 Tokyo Jobs", "東京トップ10")} (${tokyoJobs.length})</h3>${tokyoJobs.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
      ${travelJobs.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>🧳 ${tx("Top 10 Travel Jobs", "旅行トップ10")} (${travelJobs.length})</h3>${travelJobs.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
      ${hospJobs.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>🏨 ${tx("Top 10 Hospitality Jobs", "ホスピタリティトップ10")} (${hospJobs.length})</h3>${hospJobs.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
      ${execJobs.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>👔 ${tx("Top 10 Executive Jobs", "幹部トップ10")} (${execJobs.length})</h3>${execJobs.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
      ${foreignJobs.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>🌐 ${tx("Top 10 Foreign Companies Jobs", "外資系トップ10")} (${foreignJobs.length})</h3>${foreignJobs.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
      ${govJobs.length ? `<section class="profile-section" style="margin-bottom:14px"><h3>🏛️ ${tx("Top 10 Government & International Jobs", "政府・国際機関トップ10")} (${govJobs.length})</h3>${govJobs.map((j,i)=>jobCard(j,i)).join("")}</section>` : ""}
      <section class="profile-section" style="margin-bottom:14px">
        <h3>🌐 ${tx("Travel and Tourism Sources", "旅行・観光ソース")}</h3>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${[
            ["MOFA", "https://www.mofa.go.jp/"],
            ["JETRO", "https://www.jetro.go.jp/"],
            ["JICA", "https://www.jica.go.jp/"],
            ["Tokyo Employment Service Center for Foreigners", "https://jsite.mhlw.go.jp/tokyo-foreigner/"],
            ["HelloWorld Japan", "https://helloworldjapan.com/en/job"],
            ["JNTO", "https://www.japan.travel/en/"],
            ["JTB Careers", "https://www.jtbcorp.jp/jp/recruit/"],
            ["HIS Recruit", "https://www.his.co.jp/company/recruit/"],
            ["Rakuten Travel / Careers", "https://corp.rakuten.co.jp/careers/"],
            ["Booking.com", "https://careers.booking.com/"],
            ["Expedia", "https://careers.expediagroup.com/"],
            ["Agoda", "https://careers.agoda.com/"],
            ["Airbnb", "https://careers.airbnb.com/"],
            ["Klook", "https://www.klook.com/en-US/careers/"],
            ["Hilton", "https://jobs.hilton.com/"],
            ["Marriott", "https://careers.marriott.com/"],
            ["Hyatt", "https://careers.hyatt.com/"],
            ["ANA", "https://www.ana.co.jp/group/en/company/recruit/"],
            ["JAL", "https://www.jal.com/en/employment/"]
          ].map(([n,u]) => `<a class="btn secondary" href="${u}" target="_blank" rel="noopener" style="text-align:left">🔗 ${n}</a>`).join("")}
        </div>
      </section>
      <button type="button" class="btn primary pulse" id="btnFindJobsHome" style="width:100%;min-height:58px;margin-bottom:10px;font-size:16px;font-weight:700">
        🔍 ${tx("Find Real Opportunities", "実際の求人を探す")}
      </button>
      <button type="button" class="btn secondary" id="btnOpenWebsitesHome" style="width:100%;min-height:54px;margin-bottom:12px;font-size:15px;font-weight:600">
        🌐 ${tx("Open Job Websites", "求人サイトを開く")}
      </button>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
        ${[["travel",tx("Travel Focus","旅行重視")],["foreign",tx("Foreign Companies","外資系")],["embassy",tx("Embassy / IO","大使館")],["government",tx("Government","政府")]].map(([id,label]) => { const on=(STATE.discoveryModes||[]).includes(id); return `<button type="button" class="chip ${on?"active":""}" data-discovery="${id}">${on?"✅":"⬜"} ${label} <small>${selectedMark(on)}</small></button>`; }).join("")}
      </div>
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <button type="button" class="btn primary sm" id="btnJapanDeepSearch" style="flex:1">🇯🇵 ${tx("Japan Deep Search", "Japan Deep Search")}</button>
        <button type="button" class="btn secondary sm" id="btnPortalHome" style="flex:1">🧳 ${tx("Travel Portal", "旅行ポータル")}</button>
        <button type="button" class="btn secondary sm" id="btnPrefsHomeQuick" style="flex:1">⚙️ ${tx("Preferences", "希望条件")}</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
        ${["Tokyo","Yokohama","Osaka","Kyoto","Nagoya","Fukuoka","Remote","Anywhere Japan"].map(l => {
          const on = (STATE.locationFilters || []).includes(l);
          return `<button type="button" class="chip ${on?"active":""}" data-loc="${esc(l)}">${on?"✅":"⬜"} ${esc(l)} <small>${selectedMark(on)}</small></button>`;
        }).join("")}
      </div>
      <div class="tools-grid" style="margin-top:8px">
        <button type="button" class="tool-tile" data-go="profile"><span class="ico">👤</span>${tx("Profile", "プロフィール")}</button>
        <button type="button" class="tool-tile" data-go="jobs"><span class="ico">💼</span>${tx("Jobs", "求人")}</button>
        <button type="button" class="tool-tile" data-go="apply"><span class="ico">📨</span>${tx("Apply", "応募")}</button>
        <button type="button" class="tool-tile" data-go="tracker"><span class="ico">📊</span>${tx("Tracker", "トラッカー")}</button>
      </div>
      <div style="margin-top:20px">
        <h3 style="font-size:14px;color:var(--mu);margin:0 0 10px">${tx("Secondary tools", "補助ツール")}</h3>
        <div class="tools-grid">
          <button type="button" class="tool-tile" data-tool="salary"><span class="ico">💰</span>${tx("Salary", "給与目安")}</button>
          <button type="button" class="tool-tile" data-tool="visa"><span class="ico">🛂</span>${tx("Visa Guide", "ビザガイド")}</button>
          <button type="button" class="tool-tile" data-tool="culture"><span class="ico">🇯🇵</span>${tx("Culture Tips", "文化Tips")}</button>
          <button type="button" class="tool-tile" data-tool="jlpt"><span class="ico">📚</span>JLPT</button>
        </div>
      </div>
      ${nextStep(tx("Find jobs → Apply → Track", "求人を探す → 応募 → 追跡"))}
    </div>`;
  }

  function renderJobs() {
    const jobs = STATE.jobs || [];
    const sortedAll = [...jobs].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    // V24.4 Tokyo Priority Jobs — before Recommended
    const tokyoPriority = sortedAll.filter(j => {
      const loc = String(j.location || "").toLowerCase();
      return /tokyo|yokohama|東京|横浜|remote|anywhere japan|anywhere|worldwide/i.test(loc);
    }).slice(0, 12);
    let recommended = sortedAll.filter(j => (j.matchScore || 0) >= 80).slice(0, 12);
    if (!recommended.length) recommended = sortedAll.slice(0, 10); // V24.1 never empty top-10
    const strong = sortedAll.filter(j => (j.matchScore || 0) >= 70 && (j.matchScore || 0) < 80).slice(0, 8);
    const possible = sortedAll.filter(j => (j.matchScore || 0) >= 60 && (j.matchScore || 0) < 70).slice(0, 8);
    const partTime = (STATE.goals || []).includes("part-time");
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div><h2 style="margin:0">${tx("Jobs", "求人")} <span style="font-size:13px;color:var(--mu);font-weight:600">${jobs.length}</span></h2>
        <div style="font-size:12px;color:var(--mu)">${STATE.lastFetch ? tx("Updated", "更新") + ": " + new Date(STATE.lastFetch).toLocaleString() : tx("Not searched yet", "未検索")}</div></div>
        <button type="button" class="btn secondary sm" id="btnJapanDeepSearchJobs" title="Japan Deep Search">🇯🇵</button>
        <button type="button" class="btn secondary sm" id="btnRefreshJobs">🔄</button>
      </div>
      <section class="profile-section fj-filters-used">
        <h3>🔎 ${tx("FILTERS USED", "使用した検索条件")}</h3>
        ${selectedValues((STATE.discoveryModes||[]).map(k => ({travel:"Travel Focus",foreign:"Foreign Companies",embassy:"Embassy / IO",government:"Government"}[k])).concat(STATE.locationFilters||[]).concat(
          (STATE.preferences?.remote?["Remote"]:[]),(STATE.preferences?.hybrid?["Hybrid"]:[]),(STATE.preferences?.onsite?["Onsite"]:[]),
          (STATE.preferences?.executive?["Executive"]:[]),(STATE.preferences?.management?["Management"]:[]),(STATE.preferences?.entryLevel?["Entry Level"]:[]),
          (STATE.preferences?.fullTime?["Full Time"]:[]),(STATE.preferences?.partTime?["Part Time"]:[]),(STATE.preferences?.contract?["Contract"]:[]),(STATE.preferences?.temporary?["Temporary"]:[]),(STATE.preferences?.freelance?["Freelance"]:[])
        ))}
      </section>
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
        <div class="empty-state">
          <div class="ico">💼</div>
          <p>${tx("No jobs yet. Tap Find Real Opportunities.", "まだ求人がありません。「実際の求人を探す」をタップ。")}</p>
          <button type="button" class="btn primary" id="btnFindJobsEmpty" style="margin-top:12px">🔍 ${tx("Find Real Opportunities", "実際の求人を探す")}</button>
        </div>
      `}
    </div>`;
  }

  function renderApply() {
    const job = STATE.jobs.find(j => j.id === STATE.currentJobId) || STATE.jobs[0];
    if (!job) {
      return `<div class="screen-enter empty-state" style="padding:40px 16px">
        <div class="ico">📨</div>
        <p>${tx("Select a job from the Jobs tab first.", "先に求人タブから求人を選んでください。")}</p>
        <button type="button" class="btn primary" data-go="jobs">${tx("Go to Jobs", "求人へ")}</button>
      </div>`;
    }
    const note = (STATE.applicationNote || DEFAULT_NOTE)
      .replace(/\{\{role\}\}/gi, job.title || "")
      .replace(/\{\{company\}\}/gi, job.company || "");
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <h2 style="margin:0 0 12px">${tx("Application Assistant", "応募アシスタント")}</h2>
      <div class="apply-panel">
        <h3 style="margin:0 0 4px;font-size:16px">${esc(job.title)}</h3>
        <div style="color:var(--mu);font-size:14px">${esc(job.company)} · ${esc(job.location || "")}</div>
        <div class="ready-row">
          <span class="ready-chip ${STATE.resumeHash || STATE.profile ? "" : "off"}">${STATE.resumeHash || STATE.profile ? "✅" : "⬜"} ${tx("Resume Ready", "履歴書準備OK")}</span>
          <span class="ready-chip ${STATE.profile ? "" : "off"}">${STATE.profile ? "✅" : "⬜"} ${tx("Profile Ready", "プロフィールOK")}</span>
          <span class="ready-chip">${tx("Note Ready", "応募文OK")}</span>
        </div>
        <div class="profile-section" style="margin-top:12px">
          <h3>${tx("Profile Summary", "プロフィール概要")}</h3>
          <p style="font-size:13px;margin:0">${esc([STATE.profile?.fullName, STATE.profile?.seniority, STATE.profile?.yearsExperience ? STATE.profile.yearsExperience + " years" : "", STATE.profile?.currentLocation, (STATE.profile?.languages || []).join(", ")].filter(Boolean).join(" · ") || tx("Add a profile to personalize applications.", "応募を個別化するにはプロフィールを追加してください。"))}</p>
        </div>
        <div style="margin:12px 0 6px;font-size:12px;color:var(--mu);font-weight:700">${tx("Application Note", "応募文")}</div>
        <textarea id="applyNoteBox" style="width:100%;min-height:140px;border-radius:12px;padding:12px;background:var(--input);border:1px solid var(--bd);color:var(--tx)">${esc(note)}</textarea>
        <div class="job-actions" style="margin-top:12px">
          <button type="button" class="btn secondary" id="btnCopyNote">${tx("Copy Note", "応募文をコピー")}</button>
          <button type="button" class="btn secondary" id="btnDownloadResume">${tx("Download Resume", "履歴書DL")}</button>
        </div>
        <div class="job-actions">
          <a class="btn primary" href="${esc(job.url)}" target="_blank" rel="noopener" id="btnOpenApply">${tx("Open Apply Page", "応募ページを開く")}</a>
          <button type="button" class="btn secondary" data-save-job="${job.id}">${tx("Save & Track", "保存して追跡")}</button>
        </div>
        <p style="font-size:12px;color:var(--mu);margin:12px 0 0">${tx("We never submit applications for you. You stay in control.", "応募は自動送信しません。操作はあなたが行います。")}</p>
      </div>
      ${STATE.profile ? `<div class="profile-section"><h3>${tx("Profile Summary", "プロフィール要約")}</h3>
        <p style="font-size:13px;margin:0">${esc(STATE.profile.fullName || "")} · ${esc(String(STATE.profile.yearsExperience || ""))} yrs · ${esc((STATE.profile.skills || []).slice(0, 6).join(", "))}</p>
      </div>` : ""}
    </div>`;
  }

  function renderTracker() {
    const cols = ["Saved", "Applied", "Interview", "Offer", "Rejected", "Archived"];
    const labels = {
      Saved: tx("Saved", "保存"),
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
    const map = { landing: "home", home: "home", profile: "profile", jobs: "jobs", apply: "apply", tracker: "tracker", goals: "home", categories: "home", upload: "home", tools: "home", preferences: "home", websites: "jobs", portals: "jobs" };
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
      case "landing":
        setProgress(false);
        html = renderLanding();
        break;
      case "upload":
        setProgress(true, "Step 1", tx("Upload", "アップロード"), 20);
        html = renderUploadDone();
        break;
      case "profile":
        setProgress(true, "Step 3", tx("Profile", "プロフィール"), 60);
        html = renderProfileView();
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
      case "websites":
        setProgress(false);
        html = renderOpenWebsites();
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
    // Landing
    document.getElementById("btnUploadResume")?.addEventListener("click", () => {
      document.getElementById("resumeInput")?.click();
    });
    document.getElementById("resumeInput")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await handleResumeUpload(file);
    });
    document.getElementById("btnNoResume")?.addEventListener("click", () => {
      STATE.flow = "noresume";
      STATE.view = "goals";
      persist();
      render();
    });
    document.getElementById("btnLoadProfile")?.addEventListener("click", () => {
      document.getElementById("packageInput")?.click();
    });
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

    document.getElementById("btnFindFromCats")?.addEventListener("click", async () => {
      STATE.view = "jobs";
      persist();
      render();
      await fetchRealOpportunities();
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

    document.getElementById("btnFindJobsHome")?.addEventListener("click", async () => {
      STATE.view = "jobs";
      persist();
      render();
      await fetchRealOpportunities();
      render();
    });
    document.getElementById("btnFindJobsEmpty")?.addEventListener("click", async () => {
      await fetchRealOpportunities();
      render();
    });
    document.getElementById("btnRefreshJobs")?.addEventListener("click", async () => {
      await fetchRealOpportunities();
      render();
    });
    document.getElementById("btnFindJobsRefresh")?.addEventListener("click", async () => {
      await fetchRealOpportunities();
      render();
    });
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
    document.getElementById("btnSavePrefs")?.addEventListener("click", () => {
      const pref = STATE.preferences || {};
      document.querySelectorAll("[data-pref]").forEach(el => {
        pref[el.dataset.pref] = !!el.checked;
      });
      STATE.preferences = pref;
      // Sync legacy goals
      const g = new Set(STATE.goals || []);
      if (pref.partTime) g.add("part-time"); else g.delete("part-time");
      if (pref.fullTime) g.add("full-time"); else g.delete("full-time");
      if (pref.remote) g.add("remote"); else g.delete("remote");
      if (pref.executive) g.add("executive"); else g.delete("executive");
      STATE.goals = Array.from(g);
      STATE.executiveMode = !!document.getElementById("chkExecMode")?.checked || !!pref.executive;
      persist();
      say("✅ Saved", 2);
      navigate("home");
    });
    document.getElementById("btnPrefsToJobs")?.addEventListener("click", () => navigate("jobs"));
    document.getElementById("btnPrefsHomeQuick")?.addEventListener("click", () => navigate("preferences"));
    document.getElementById("btnPortalHome")?.addEventListener("click", () => navigate("portals"));
    document.getElementById("btnJapanDeepSearch")?.addEventListener("click", () => openJapanDeepSearch());
    document.getElementById("btnJapanDeepSearchJobs")?.addEventListener("click", () => openJapanDeepSearch());
    document.getElementById("btnPortalToJobs")?.addEventListener("click", async () => {
      navigate("jobs");
      await fetchRealOpportunities();
      render();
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
        if (id === "upload") navigate(STATE.profile ? "profile" : "landing");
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
        STATE.view = "apply";
        persist();
        render();
      });
    });
    document.querySelectorAll("[data-save-job]").forEach(el => {
      el.addEventListener("click", () => {
        const job = STATE.jobs.find(j => j.id === el.dataset.saveJob);
        if (job) addToTracker(job, "Saved");
      });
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
      const stored = await readStoredResume();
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
    document.querySelectorAll("[data-pf]").forEach(el => {
      const key = el.dataset.pf;
      let val = el.value;
      if (key === "skills" || key === "languages" || key === "preferredRoles" || key === "preferredIndustries") {
        val = val.split(",").map(s => s.trim()).filter(Boolean);
      }
      if (key === "yearsExperience") val = parseInt(val, 10) || 0;
      STATE.profile[key] = val;
    });
    const noteEl = document.getElementById("noteEditor");
    if (noteEl) STATE.applicationNote = noteEl.value;
    persist();
  }

  async function handleResumeUpload(file) {
    try {
      const buf = await file.arrayBuffer();
      const hash = await sha256(buf);

      // Resume memory: same file → load previous profile
      if (STATE.resumeHash === hash && STATE.profile) {
        say(tx("✅ Existing Profile Loaded", "✅ 既存プロフィールを読み込みました"));
        STATE.packageReady = true;
        STATE.view = "profile";
        persist();
        render();
        return;
      }

      STATE.resumeHash = hash;
      STATE.resumeName = file.name;
      STATE.resumeMime = file.type;
      STATE.flow = "resume";
      await storeResumeFile(file, hash);

      STATE.view = "upload";
      persist();
      render();

      // Analyze
      const text = await extractTextFromFile(file);
      const profile = analyseResume(text);
      if (!profile.fullName && /rafat|kotaki/i.test(text)) profile.fullName = "Rafat Kotaki";
      STATE.profile = profile;
      // V25.0 Travel Executive Mode auto-enable
      STATE.executiveMode = !!(profile.executiveLevel || profile.seniority === "Executive" ||
        /managing director|general manager|director|executive|founder|owner|president|vp\b|country manager|business development/i.test(text));
      if (STATE.executiveMode) {
        STATE.preferences = STATE.preferences || {};
        STATE.preferences.executive = true;
        STATE.preferences.management = true;
        STATE.preferences.fullTime = true;
        if (!STATE.goals.includes("executive")) STATE.goals.push("executive");
        if (!STATE.goals.includes("full-time")) STATE.goals.push("full-time");
      }
      STATE.applicationNote = DEFAULT_NOTE;
      STATE.analysisDone = true;
      STATE.packageReady = true;
      persist();

      // Brief pause then show profile
      setTimeout(() => {
        STATE.view = "profile";
        persist();
        render();
        say(tx("Profile generated — review and edit", "プロフィールを生成しました — 確認・編集してください"));
      }, 600);
    } catch (err) {
      console.error(err);
      say(tx("Resume parsing failed: " + (err?.message || "Unknown error"), "履歴書の解析に失敗しました: " + (err?.message || "不明なエラー")), 6);
    }
  }

  // ─── Header actions ────────────────────────────────────────────────
  function startOver() {
    if (!confirm(tx("Clear session data and start over? (Resume file in storage is kept until you clear site data.)", "セッションをクリアして最初から始めますか？"))) return;
    const keepToken = STATE.settings?.apifyToken;
    STATE = defaultState();
    if (keepToken) STATE.settings.apifyToken = keepToken;
    persist();
    render();
  }

  // ─── Init ──────────────────────────────────────────────────────────
  function init() {
    document.getElementById("btnEn")?.addEventListener("click", () => setLang("en"));
    document.getElementById("btnJp")?.addEventListener("click", () => setLang("jp"));
    document.getElementById("btnRestart")?.addEventListener("click", startOver);
    document.getElementById("btnBackup")?.addEventListener("click", () => {
      const choice = confirm(tx("OK = Export package\nCancel = Import package", "OK = エクスポート\nキャンセル = インポート"));
      if (choice) exportPackage();
      else {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = ".fjn,.json,.zip,application/json,application/zip";
        inp.onchange = () => { if (inp.files?.[0]) importPackage(inp.files[0]); };
        inp.click();
      }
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
  }

  document.addEventListener("DOMContentLoaded", init);
})();
