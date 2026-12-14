/*!
 * FindJob Now V23.5.0 — Incremental Upgrade
 * Resume → Profile → Real Jobs → Apply → Track
 * Mobile-first PWA · iPhone / Safari optimized · Local-first
 */
(function () {
  "use strict";

  const APP_VERSION = "23.5.0";
  const STORAGE_KEY = "fj23_state";
  const CV_DB_NAME = "findjobnow-v23-files";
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
      goals: [],                  // part-time, full-time, executive, remote, hourly, any
      categories: [],             // tourism, hotel, ...
      jobs: [],
      bookmarks: [],
      tracker: { Saved: [], Applied: [], Interview: [], Offer: [], Rejected: [], Archived: [] },
      history: [],
      settings: { apifyToken: L("fj_apify_token", "") || "" },
      lastFetch: 0,
      currentJobId: null,
      analysisDone: false,
      packageReady: false
    };
  }

  function migrate(raw) {
    if (!raw || typeof raw !== "object") return defaultState();
    const d = defaultState();
    // Preserve useful data from older versions where possible
    if (raw.profile) d.profile = raw.profile;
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
  function persist() { W(STORAGE_KEY, STATE); }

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
    const m = text.match(/(\d{1,2})\+?\s*(?:years?|yrs?)\s*(?:of\s*)?(?:experience|exp)/i);
    if (m) return parseInt(m[1], 10);
    const years = (text.match(/20\d{2}/g) || []).map(Number);
    if (years.length >= 2) {
      const min = Math.min(...years);
      const max = Math.max(...years);
      return Math.min(40, Math.max(1, max - min));
    }
    return 0;
  }
  function detectSeniority(text, yrs) {
    if (/ceo|cfo|coo|cto|president|managing director|general manager|executive|vp\b|vice president/i.test(text) || yrs >= 15)
      return "Executive";
    if (/manager|director|head of|lead |senior /i.test(text) || yrs >= 8) return "Management";
    if (yrs >= 3) return "Mid-level";
    return "Entry / Junior";
  }
  function detectIndustryFlags(text) {
    return {
      travel: /travel|tourism|tour|airline|hotel|hospitality|resort|cruise|inbound|outbound/i.test(text),
      tourism: /tourism|tour guide|inbound|sightseeing/i.test(text),
      hospitality: /hospitality|hotel|restaurant|fnb|f&b|front desk|concierge/i.test(text),
      technology: /software|developer|engineer|it\b|saas|cloud|data|ai\b|tech /i.test(text)
    };
  }

  function analyseResume(text) {
    const years = estimateYears(text);
    const flags = detectIndustryFlags(text);
    const skills = extractSkills(text);
    const langs = detectLanguages(text);
    return {
      fullName: extractName(text) || "",
      email: extractEmail(text) || "",
      phone: extractPhone(text) || "",
      address: "",
      nationality: "",
      currentLocation: /tokyo|東京/i.test(text) ? "Tokyo" : (/osaka|大阪/i.test(text) ? "Osaka" : ""),
      visaStatus: /permanent resident|永住|spouse visa|work visa|engineer.?humanities|specified skilled/i.test(text) ? "Work-authorized" : "",
      languages: langs,
      skills,
      workHistory: text.split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 18).join("\n").slice(0, 1800),
      yearsExperience: years,
      education: "",
      preferredRoles: flags.travel || flags.tourism
        ? ["Travel Manager", "Business Development", "Tourism Operations", "Partnerships", "Inbound Tourism"]
        : [],
      preferredIndustries: flags.travel || flags.tourism ? ["Travel", "Tourism", "Hospitality"] : [],
      executiveLevel: /executive|director|vp|ceo|general manager/i.test(text),
      managementLevel: /manager|director|lead|head of/i.test(text) || years >= 8,
      travelIndustryExperience: flags.travel,
      tourismExperience: flags.tourism,
      hospitalityExperience: flags.hospitality,
      technologyExperience: flags.technology,
      certifications: [],
      linkedin: (text.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_]+/i) || [""])[0],
      website: "",
      portfolio: "",
      seniority: detectSeniority(text, years),
      rawTextPreview: text.slice(0, 400)
    };
  }

  // ─── Job matching score 0–100 ──────────────────────────────────────
  function scoreJobMatch(job, profile) {
    if (!profile) return 50;
    let score = 40;
    const title = (job.title || "").toLowerCase();
    const desc = (job.description || "").toLowerCase();
    const blob = title + " " + desc + " " + (job.company || "").toLowerCase();

    (profile.skills || []).forEach(s => {
      if (blob.includes(String(s).toLowerCase())) score += 4;
    });
    if (profile.travelIndustryExperience && /travel|tour|hotel|tourism|hospitality/i.test(blob)) score += 12;
    if (profile.hospitalityExperience && /hotel|restaurant|hospitality|front.?desk/i.test(blob)) score += 10;
    if (profile.tourismExperience && /tour|tourism|guide|inbound/i.test(blob)) score += 10;
    if (profile.executiveLevel && /director|manager|executive|head|vp|ceo/i.test(title)) score += 10;
    if (profile.managementLevel && /manager|supervisor|lead|coordinator/i.test(title)) score += 6;
    (profile.preferredRoles || []).forEach(r => {
      if (title.includes(String(r).toLowerCase())) score += 8;
    });
    (STATE.categories || []).forEach(c => {
      if (blob.includes(c.toLowerCase())) score += 5;
    });
    (STATE.goals || []).forEach(g => {
      if (g === "part-time") {
        if (/part.?time|アルバイト|パート|週\d日|シフト|時給|hourly|casual/i.test(blob)) score += 16;
        else if (/full.?time|正社員|annual salary/i.test(blob)) score -= 10;
      }
      if (g === "hourly" && /hourly|時給|per hour|\/h/i.test(blob)) score += 14;
      if (g === "full-time" && /full.?time|正社員|permanent/i.test(blob)) score += 8;
      if (g === "remote" && /remote|remote.?work|在宅|リモート/i.test(blob)) score += 10;
      if (g === "executive") {
        if (/executive|director|general manager|head of|vice president|president/i.test(title)) score += 14;
        else if (/assistant|staff|crew|part.?time|アルバイト/i.test(title)) score -= 12;
      }
    });
    if (profile.currentLocation && (job.location || "").toLowerCase().includes(profile.currentLocation.toLowerCase())) score += 6;
    if (/japan|tokyo|osaka|日本|東京|大阪/i.test(job.location || "")) score += 4;
    if (!job.url || job.url === "#") score -= 20;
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

  const ATS_SLUGS = [
    { ats: "greenhouse", slug: "rakuten" },
    { ats: "greenhouse", slug: "mercari" },
    { ats: "greenhouse", slug: "smartnews" },
    { ats: "greenhouse", slug: "klook" },
    { ats: "greenhouse", slug: "getyourguide" },
    { ats: "greenhouse", slug: "airbnb" },
    { ats: "lever", slug: "line" },
    { ats: "lever", slug: "indeed" },
    { ats: "ashby", slug: "notion" },
    { ats: "greenhouse", slug: "paypay" },
    { ats: "greenhouse", slug: "wise" },
    { ats: "greenhouse", slug: "duolingo" },
    { ats: "lever", slug: "gogoro" }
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
    // Search intent first: preserve part-time/hourly terms even with many selected categories.
    (STATE.goals || []).forEach(g => {
      if (g === "part-time") kws.push("part time", "アルバイト", "パート", "時給");
      if (g === "hourly") kws.push("hourly", "時給", "per hour");
      if (g === "executive") kws.push("business development", "general manager", "director");
      if (g === "full-time") kws.push("full time", "正社員");
      if (g === "remote") kws.push("remote Japan", "在宅");
    });
    (STATE.categories || []).forEach(c => kws.push(c));
    if (STATE.profile) {
      (STATE.profile.preferredRoles || []).forEach(r => kws.push(r));
      if (STATE.profile.travelIndustryExperience) kws.push("travel", "tourism", "inbound");
      if (STATE.profile.hospitalityExperience) kws.push("hotel", "hospitality");
      if (STATE.profile.technologyExperience) kws.push("technology", "software", "IT");
      if (STATE.profile.managementLevel) kws.push("management", "operations manager");
    }
    if (!kws.length) kws.push("Japan jobs", "hotel", "travel");
    return [...new Set(kws.map(k => String(k).toLowerCase()))].slice(0, 12);
  }

  function dedupeJobs(list) {
    const seen = new Set();
    const companyCount = {};
    const out = [];
    for (const j of list) {
      const key = (j.company + "|" + j.title + "|" + j.location).toLowerCase();
      if (seen.has(key)) continue;
      const co = (j.company || "").toLowerCase();
      companyCount[co] = (companyCount[co] || 0) + 1;
      if (companyCount[co] > 2) continue;
      seen.add(key);
      out.push(j);
    }
    return out;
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
    all = dedupeJobs(all);

    // Score against profile
    all.forEach(j => { j.matchScore = scoreJobMatch(j, STATE.profile); });
    all.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

    STATE.jobs = all.slice(0, 120);
    STATE.lastFetch = Date.now();
    persist();
    say(tx(`${STATE.jobs.length} opportunities found`, `${STATE.jobs.length}件の求人が見つかりました`));
    return STATE.jobs;
  }

  // ─── Full ZIP profile package export / import ──────────────────────
  async function exportPackage() {
    const stored = await readStoredResume();
    const pkg = {
      version: APP_VERSION, exportedAt: new Date().toISOString(),
      profile: STATE.profile, applicationNote: STATE.applicationNote,
      settings: STATE.settings, tracker: STATE.tracker, history: STATE.history,
      bookmarks: STATE.bookmarks, goals: STATE.goals, categories: STATE.categories,
      resumeHash: STATE.resumeHash, resumeName: STATE.resumeName,
      jobs: STATE.jobs, lastFetch: STATE.lastFetch
    };
    try {
      await loadLibrary("zip", LIB_URLS.zip);
      const zip = new window.JSZip();
      zip.file("profile.json", JSON.stringify(pkg, null, 2));
      zip.file("apply-note.txt", STATE.applicationNote || DEFAULT_NOTE);
      zip.file("settings.json", JSON.stringify(STATE.settings || {}, null, 2));
      zip.file("tracker.json", JSON.stringify(STATE.tracker || {}, null, 2));
      zip.file("history.json", JSON.stringify(STATE.history || [], null, 2));
      if (stored?.blob) zip.file("resume/" + (stored.name || "resume.pdf"), stored.blob);
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 5 } });
      downloadBlob(blob, "FindJobNow-Profile-Package-V" + APP_VERSION + ".zip");
      say(tx("ZIP profile package exported", "ZIPプロフィールパッケージを出力しました"));
    } catch (err) {
      console.warn("ZIP export unavailable; JSON fallback", err);
      downloadBlob(new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" }), "FindJobNow-package.json");
      say(tx("ZIP library unavailable — JSON backup exported", "ZIP未使用のためJSONバックアップを出力しました"));
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function importPackage(file) {
    try {
      let pkg;
      if ((file.name || "").toLowerCase().endsWith(".zip")) {
        await loadLibrary("zip", LIB_URLS.zip);
        const zip = await window.JSZip.loadAsync(file);
        const profileFile = zip.file("profile.json");
        if (!profileFile) throw new Error("profile.json missing from ZIP");
        pkg = JSON.parse(await profileFile.async("string"));
        const resumeEntry = Object.values(zip.files).find(x => !x.dir && x.name.startsWith("resume/"));
        if (resumeEntry) {
          const blob = await resumeEntry.async("blob");
          const resumeFile = new File([blob], resumeEntry.name.split("/").pop(), { type: blob.type || "application/pdf" });
          const hash = pkg.resumeHash || await sha256(await resumeFile.arrayBuffer());
          await storeResumeFile(resumeFile, hash);
        }
      } else {
        pkg = JSON.parse(await file.text());
      }
      if (pkg.profile) STATE.profile = pkg.profile;
      if (pkg.applicationNote) STATE.applicationNote = pkg.applicationNote;
      if (pkg.settings) STATE.settings = { ...STATE.settings, ...pkg.settings };
      if (pkg.tracker) STATE.tracker = { ...STATE.tracker, ...pkg.tracker };
      if (pkg.history) STATE.history = pkg.history;
      if (pkg.bookmarks) STATE.bookmarks = pkg.bookmarks;
      if (pkg.goals) STATE.goals = pkg.goals;
      if (pkg.categories) STATE.categories = pkg.categories;
      if (pkg.jobs) STATE.jobs = pkg.jobs;
      if (pkg.resumeHash) STATE.resumeHash = pkg.resumeHash;
      if (pkg.resumeName) STATE.resumeName = pkg.resumeName;
      STATE.packageReady = !!STATE.profile;
      STATE.view = "home";
      persist();
      say(tx("Profile package restored", "プロフィールパッケージを復元しました"));
      render();
    } catch (err) {
      console.error(err);
      say(tx("Import failed. Check the JSON or ZIP package.", "インポート失敗。JSONまたはZIPを確認してください。"));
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
    const cls = score >= 75 ? "high" : score >= 50 ? "mid" : "low";
    return `<span class="match-badge ${cls}">${score}%</span>`;
  }

  function jobCard(job) {
    const ready = {
      resume: !!STATE.resumeHash || !!STATE.profile,
      profile: !!STATE.profile,
      note: !!(STATE.applicationNote && STATE.applicationNote.trim())
    };
    return `<article class="job-card" data-job-id="${job.id}">
      ${matchBadge(job.matchScore || 0)}
      <h3>${esc(job.title)}</h3>
      <div class="company">${esc(job.company)}</div>
      <div class="job-meta">
        ${job.location ? `<span class="chip">📍 ${esc(job.location)}</span>` : ""}
        ${job.salary ? `<span class="chip">💰 ${esc(job.salary)}</span>` : ""}
        ${job.workType ? `<span class="chip">${esc(job.workType)}</span>` : ""}
        ${job.visa ? `<span class="chip">🛂 ${esc(job.visa)}</span>` : ""}
        ${job.posted ? `<span class="chip">📅 ${esc(String(job.posted).slice(0, 10))}</span>` : ""}
        <span class="chip">${esc(job.source || "")}</span>
      </div>
      <div class="job-status-row">
        <span>${ready.resume ? "✅" : "⬜"} Resume</span>
        <span>${ready.profile ? "✅" : "⬜"} Profile</span>
        <span>${ready.note ? "✅" : "⬜"} Note</span>
      </div>
      <div class="job-actions">
        <button type="button" class="btn primary sm" data-open-apply="${job.id}">${tx("Apply Assist", "応募アシスト")}</button>
        <button type="button" class="btn secondary sm" data-save-job="${job.id}">${tx("Save", "保存")}</button>
        ${/^https?:\/\//i.test(job.url || "") ? `<a class="btn secondary sm" href="${esc(job.url)}" target="_blank" rel="noopener noreferrer">${tx("Open", "開く")}</a>` : `<span class="chip">${tx("Apply link unavailable", "応募リンクなし")}</span>`}
      </div>
    </article>`;
  }

  function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // ─── Screens ───────────────────────────────────────────────────────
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
      <input type="file" id="packageInput" accept=".json,.zip,application/json,application/zip" class="hidden">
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
        🔍 ${tx("Find Real Opportunities", "実際の求人を探す")}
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
    return `<div class="screen-enter" style="padding:16px">
      <h2 style="margin:0 0 4px">${tx("Home", "ホーム")}</h2>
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
      </div>
      <button type="button" class="btn primary pulse" id="btnFindJobsHome" style="width:100%;min-height:54px;margin-bottom:12px">
        🔍 ${tx("Find Real Opportunities", "実際の求人を探す")}
      </button>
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
    const recommended = jobs.filter(j => (j.matchScore || 0) >= 65).slice(0, 6);
    const partTime = (STATE.goals || []).includes("part-time");
    return `<div class="screen-enter" style="padding:12px 16px 24px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div><h2 style="margin:0">${tx("Jobs", "求人")} <span style="font-size:13px;color:var(--mu);font-weight:600">${jobs.length}</span></h2>
        <div style="font-size:12px;color:var(--mu)">${STATE.lastFetch ? tx("Updated", "更新") + ": " + new Date(STATE.lastFetch).toLocaleString() : tx("Not searched yet", "未検索")}</div></div>
        <button type="button" class="btn secondary sm" id="btnRefreshJobs">🔄</button>
      </div>
      ${jobs.length ? `
        <section class="profile-section" style="margin-bottom:14px">
          <h3>⭐ ${tx("Recommended Jobs", "おすすめ求人")} (${recommended.length})</h3>
          <p style="font-size:12px;color:var(--mu);margin:0 0 10px">${tx("Best available matches based on your profile and selected goals. Scores are relevance estimates, not employer ratings.", "プロフィールと希望条件に基づく関連度の目安です。")}</p>
          ${recommended.length ? recommended.map(jobCard).join("") : `<p style="font-size:13px">${tx("No strong matches yet. Review all results below or broaden your goals.", "高い一致度の求人はまだありません。以下の全結果をご確認ください。")}</p>`}
        </section>
        <h3 style="font-size:15px">${tx("All discovered jobs", "見つかったすべての求人")}</h3>
        ${jobs.map(jobCard).join("")}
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
    const map = { landing: "home", home: "home", profile: "profile", jobs: "jobs", apply: "apply", tracker: "tracker", goals: "home", categories: "home", upload: "home", tools: "home" };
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
    main.innerHTML = html;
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
      STATE.view = "home";
      persist();
      say(tx("Profile & package saved", "プロフィールとパッケージを保存しました"));
      render();
    });

    document.getElementById("btnFindJobsFromProfile")?.addEventListener("click", async () => {
      saveProfileFromForm();
      STATE.packageReady = true;
      STATE.view = "jobs";
      persist();
      render();
      await fetchRealOpportunities();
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
        inp.accept = ".json,.zip,application/json,application/zip";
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
