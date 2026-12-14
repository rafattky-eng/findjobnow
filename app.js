// FindJob Now V22.4.0 — Professional mode: industry detected from resume, role+industry matching, one-tap market searches, employer directory, redesigned Apply screen.
// FindJob Now V22.3.2 — Relevance guard on every screen (fast-path + Apply), stale saved results purged, cache revalidation.
// FindJob Now V22.3.1 — Role-relevance filter: only jobs matching the selected role are shown; role-specific JP keywords; template card demoted.
// FindJob Now V22.3.0 — Real Japan job fetcher (Apify + ATS + Remotive/Jobicy), pool up to 120, max 2 roles per company; resume + no-resume both land on Jobs → Apply.
// FindJob Now V22.2.3 — Best-fit up to 25, one company each; no-resume part-time merges Apify + feeds into real openings first; search links second.
// FindJob Now V22.2.2 — Restore Find Jobs auto-recommendations (resume + no-resume → Apply now); search links second; soften part-time filter so feeds are not emptied.
// FindJob Now V22.2.1 — Fix NaN% match/ready scores; A1 best-fit up to 15; bilingual JP+EN keyword chips with per-keyword / copy-all.
// FindJob Now V22.2.0 — Japanese-job-first: JP_JOB_MAP multi-keyword generation, tiered JP boards (Indeed/Baitoru/TownWork first), location-appended keywords, urgency boost (急募/未経験歓迎), keyword display + copy.
// FindJob Now V22.1.0 — Apify Baitoru + Indeed JP real part-time jobs, Japanese keyword mapping, settings token, results order (live first / search fallback).
// FindJob Now V22.0.0 — Role→industry suggestions, part-time/hourly cards & filters, no-resume fast path, shift jobs tracker column, trial-shift checklist.
// FindJob Now V21.1.0 — Auto-created, editable Default Application Note reused for every job ({{role}}/{{company}} placeholders); readiness note credit fixed.
// FindJob Now V21.0.1 — Fix const-TDZ crash in buildJobRecommendations, keep senior Current Identity, Arabic pack embassy queries, jump-to-note button.
// FindJob Now V21.0.0 — Executive ranking: Travel Executive / Executive Leader archetype, junior hard-filter, institutional priority, Arabic/OTA scoring boosts.
// FindJob Now V20.0.0 — Jobs redesign: Apply now (live openings + institutional) vs Search & check; next-step rail; never auto-submit.
// FindJob Now V19.4.0 — Jobs redesign: Apply now (resume matches + online CV upload) vs Search & check (browse-only sites).
// FindJob Now V19.3.0 — Arabic language keyword pack + Japan Arabic search panel + language-aware fit boost.
// FindJob Now V19.2.0 — Sparse-role mode, travel employer directory, EN+JP keyword packs, add job by URL.
// FindJob Now V19.1.0 — Selected-role ranking without empty results: domain filter (no tech under Travel), soft travel-family match, priority official links.
// FindJob Now V19.0.0 — Smart Apply Helper (Chrome/Edge extension) + PWA bridge. Local profile sync, form fill assist, never auto-submit.
// FindJob Now V17.0.2 — Smart Apply reliability and job-source accuracy: Master Application Profile, Default Application Note, Apply Readiness Score, enhanced Apply Kit. Local-only, never auto-submit.
// FindJob Now V16.0.0 — Easy Apply evidence, freshness, ranking, visa signals, filters, funnel analytics
// FindJob Now V9.9.0 — Real-job-first ranking + foreigner-focused filters
const APP_VERSION = "22.4.0";
const DNA_ENGINE_VERSION = 7;
const STORAGE_KEY = "fj2_state";

const L = (k, d) => { try { const v = localStorage.getItem(k); return v != null ? JSON.parse(v) : d; } catch { return d; } };
const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function defaultState() {
  return {
    profile: null,
    // V17 Master Application Profile (editable contact + preferences)
    masterProfile: {
      name: "",
      email: "",
      phone: "",
      currentLocation: "",
      nationality: "",
      visaStatus: "",
      currentCountry: "",
      linkedin: "",
      portfolio: "",
      website: "",
      preferredLocations: [],
      preferredIndustries: [],
      preferredRoles: []
    },
    // V17 Default / Master Application Note (base for job-specific notes)
    masterNote: "",
    _jobsSection: "apply",
    _lastLiveOpenings: [],
    _lastLiveOpeningsAt: 0,
    _indSel: null,
    _qSel: 0,
    _activeRole: null,
    scores: null,
    matches: null,
    dna: null,
    targetDNA: null,
    cvText: "",
    jobs: [],
    applications: { saved: [], applied: [], interview: [], offer: [], rejected: [] },
    preferences: { visaOnly: false, workType: "any", jlptMin: "", englishOnly: false, remoteOnly: false },
    settings: { lang: "en", theme: "dark" },
    view: "landing",
    onboarding: {
      step: 1, // 1=resume, 2=wizard
      wizardStep: 1, // 1-6
      hasResume: false,
      desiredRole: "",
      desiredRoles: [], // multi-select support (V7.2+)
      desiredIndustry: "", // joined string of desiredIndustries
      desiredIndustries: [], // multi-select (V7.6.0)
      experience: null,
      japanese: 0,
      visaStatus: null,
      location: "" // Tokyo | Osaka | Nagoya | Fukuoka | Remote | Any
    },
    targetJobs: { industries: [], titles: [], careerGoal: "" },
    targetCompanies: [], // company ids or names the user is tracking
    selectedRoles: null,
    journey: { goal: null, fastMode: false },
    history: {}, // { "YYYY-MM-DD": count } applications per day (V7.4)
    reported: {}, // reported/hidden source links (V7.4)
    reportedJobs: {}, // job cards hidden locally by the user (V9.2.0)
    daily: null, // { date, count } daily application counter (V7.3)
    tier: "free" // free | pro | premium (placeholder)
  };
}

function migrate(raw) {
  const s = { ...defaultState(), ...(raw || {}) };
  if (!s.onboarding) s.onboarding = defaultState().onboarding;
  if (!s.targetJobs) s.targetJobs = { industries: [], titles: [], careerGoal: "" };
  if (!s.applications) s.applications = defaultState().applications;
  if (!s.settings) s.settings = { lang: "en", theme: "dark" };
  if (!s.journey) s.journey = { goal: null, fastMode: false };
  if (!s.tier) s.tier = "free";
  if (!s.targetCompanies) s.targetCompanies = [];
  if (!s.reportedJobs || typeof s.reportedJobs !== "object") s.reportedJobs = {};
  if (s.onboarding && s.onboarding.location === undefined) s.onboarding.location = "";
  if (s.onboarding && !Array.isArray(s.onboarding.locations)) s.onboarding.locations = s.onboarding.location ? [s.onboarding.location] : [];
  if (s.onboarding && !Array.isArray(s.onboarding.workTypes)) s.onboarding.workTypes = [];
  if (s.onboarding && !Array.isArray(s.onboarding.desiredRoles)) {
    s.onboarding.desiredRoles = s.onboarding.desiredRole ? [s.onboarding.desiredRole] : [];
  }
  if (s.onboarding && !Array.isArray(s.onboarding.desiredIndustries)) {
    s.onboarding.desiredIndustries = s.onboarding.desiredIndustry ? [s.onboarding.desiredIndustry] : [];
  }
  if (Array.isArray(s.jobs)) s.jobs = s.jobs.filter(j => j && j.source !== "Seed"); // V7.5: removed fake seed jobs
  // Migrate V6 fields
  if (s.onboarding.experience && !["entry","1-3","3-5","5-10","10+"].includes(s.onboarding.experience)) {
    if (s.onboarding.experience === "experienced") s.onboarding.experience = "3-5";
  }
  // V17 Master Profile + Default Note migration
  if (!s.masterProfile || typeof s.masterProfile !== "object") {
    s.masterProfile = defaultState().masterProfile;
  } else {
    const d = defaultState().masterProfile;
    for (const k of Object.keys(d)) {
      if (s.masterProfile[k] === undefined) s.masterProfile[k] = d[k];
    }
  }
  if (typeof s.masterNote !== "string") s.masterNote = "";
  if (!s._jobsSection) s._jobsSection = "apply";
  if (!Array.isArray(s._lastLiveOpenings)) s._lastLiveOpenings = [];
  // V22.3.2: old versions saved unrelated jobs — drop stale fetched results once per version so a fresh, role-filtered list is fetched
  if (!Array.isArray(s._indSel)) s._indSel = null;
  if (s._listVersion !== "22.4.0") {
    s._lastLiveOpenings = [];
    s._apifyJobs = [];
    s._lastLiveOpeningsAt = 0;
    if (Array.isArray(s.jobs)) s.jobs = s.jobs.filter(j => j && !/greenhouse|lever|ashby|smartrecruiters|remotive|jobicy|バイトル|indeed|apify/i.test(String(j.source || "")));
    s._listVersion = "22.4.0";
  }
  if (s._lastLiveOpeningsAt == null) s._lastLiveOpeningsAt = 0;
  // Seed masterProfile name from existing profile / onboarding when empty
  if (!s.masterProfile.name && s.profile?.name) s.masterProfile.name = s.profile.name;
  if (!s.masterProfile.visaStatus && s.onboarding?.visaStatus) s.masterProfile.visaStatus = s.onboarding.visaStatus;
  if (!s.masterProfile.preferredRoles?.length && s.onboarding?.desiredRoles?.length) {
    s.masterProfile.preferredRoles = [...s.onboarding.desiredRoles];
  }
  if (!s.masterProfile.preferredLocations?.length && s.onboarding?.locations?.length) {
    s.masterProfile.preferredLocations = [...s.onboarding.locations];
  }
  return s;
}

let STATE = migrate(L(STORAGE_KEY, null));

function persist() { W(STORAGE_KEY, STATE); }

/* ---------- V17 Smart Apply: Master Profile + Readiness ---------- */
function getMasterProfile() {
  return STATE.masterProfile || defaultState().masterProfile;
}


/* ---------- V21.1 Default Application Note: auto-create, edit, reuse for any job ---------- */
const NOTE_JP_RE = /[\u3040-\u30ff\u4e00-\u9fff]/;
function generateDefaultNote(lang) {
  if (!STATE.cvText && STATE.onboarding && STATE.onboarding.hasResume === false && typeof v22PartTimeNote === "function") return v22PartTimeNote(lang);
  const p = STATE.profile || {}, mp = getMasterProfile(), o = STATE.onboarding || {};
  const name = String(mp.name || p.name || "").trim();
  const yrs = Math.max(Number(STATE.dna?.yrs) || 0, Number(p.yrs) || 0);
  const cv = String(STATE.cvText || "");
  const arch = STATE.dna?.archetype || {};
  const isFounder = /founder|co-?founder|創業/i.test(cv);
  const isMD = /managing director|代表取締役|社長/i.test(cv);
  const travel = /travel|tourism|\bota\b|旅行|観光/i.test(cv) || arch.id === "travel_executive";
  const senior = yrs >= 10 || /executive_leader|travel_executive/.test(arch.id || "");
  const national = o.visaStatus === "national" || mp.visaStatus === "national";
  const langs = (p.languages || []).filter(l => l.rank >= 3);
  const JPN = { Japanese: "日本語", English: "英語", Arabic: "アラビア語", Chinese: "中国語", Korean: "韓国語", French: "フランス語", Spanish: "スペイン語" };
  if (lang === "jp") {
    const id = isFounder && isMD ? "創業者兼代表取締役" : isFounder ? "創業者" : isMD ? "代表取締役" : (senior ? "経営者" : "実務経験者");
    const lg = langs.map(l => (JPN[l.lang] || l.lang) + (l.rank === 5 ? "（ネイティブ）" : "")).join("・");
    return ["採用ご担当者様", "",
      "{{company}}の{{role}}の募集を拝見し、応募いたします。",
      `${id}として${yrs ? yrs + "年以上" : "長年"}にわたり${travel ? "旅行・観光業界で" : ""}事業運営、損益管理（P&L）、戦略立案、B2Bパートナーシップ${travel ? "、OTA・オンライン販売" : ""}を牽引してまいりました。`,
      lg ? `語学力：${lg}。${national ? "日本国籍のため就労ビザは不要です。" : ""}` : (national ? "日本国籍のため就労ビザは不要です。" : ""),
      "これまでの経営経験を活かし、貴社に貢献できると確信しております。履歴書を添付いたしますので、ぜひ面談の機会をいただけますと幸いです。",
      "", "何卒よろしくお願い申し上げます。", name].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n");
  }
  const id = isFounder && isMD ? "founder and Managing Director" : isFounder ? "founder" : isMD ? "Managing Director" : (senior ? "senior executive" : "experienced professional");
  const lg = langs.map(l => l.lang + (l.rank === 5 ? " (native)" : "")).join(", ");
  return ["Dear Hiring Team,", "",
    "I am writing to apply for the {{role}} role at {{company}}.",
    `As a ${id}${travel ? " in the travel and tourism industry" : ""} with ${yrs ? yrs + "+ years" : "decades"} of experience, I have led P&L, strategic planning, B2B partnerships${travel ? " and OTA / online distribution" : ""} at the executive level.`,
    (lg ? `I speak ${lg}.` : "") + (national ? " As a Japanese national I require no visa sponsorship." : ""),
    "I would welcome the opportunity to discuss how I can contribute at a leadership level. My CV is attached.",
    "", "Kind regards,", name].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n");
}

/** Fill {{role}} / {{company}} so one default note works for any job. Unknown values get natural fallbacks. */
function personalizeNote(note, job) {
  const jp = NOTE_JP_RE.test(note || "");
  const role = String(job?.title || job?.role || "").trim();
  const company = String(job?.company || "").trim();
  return String(note || "")
    .replace(/\{\{\s*role\s*\}\}/gi, role || (jp ? "募集職種" : "advertised"))
    .replace(/\{\{\s*company\s*\}\}/gi, company || (jp ? "貴社" : "your organization"))
    .replace(/\{\{\s*name\s*\}\}/gi, String(getMasterProfile().name || STATE.profile?.name || ""));
}

/** One place to get the note for a job (used by Copy, Open apply page, Apply Kit). */
function noteForJob(job) { return personalizeNote((STATE.masterNote || "").trim(), job); }

/** Create the default note once, from the CV/profile, so the user never starts from a blank box. Always editable. */
function ensureDefaultNote() {
  if ((STATE.masterNote || "").trim()) return;
  if (!(STATE.cvText || STATE.profile?.name || STATE.cvFileMeta || STATE.onboarding?.fastDone)) return;
  STATE.masterNote = generateDefaultNote(STATE.settings?.lang === "jp" ? "jp" : "en").slice(0, 4000);
  STATE.masterNoteAuto = true;
  persist();
}

function profileCompletionScore() {
  const mp = getMasterProfile();
  const fields = [
    !!mp.name,
    !!mp.email,
    !!mp.phone,
    !!mp.currentLocation || !!mp.currentCountry,
    !!mp.nationality,
    !!mp.visaStatus,
    !!mp.linkedin || !!mp.portfolio || !!mp.website,
    (mp.preferredLocations && mp.preferredLocations.length > 0) || !!STATE.onboarding?.location,
    (mp.preferredRoles && mp.preferredRoles.length > 0) || !!STATE.onboarding?.desiredRole,
    !!STATE.cvText || !!STATE.cvFileMeta,
    !!STATE.masterNote || !!(STATE.profile && STATE.profile.name)
  ];
  const filled = fields.filter(Boolean).length;
  return Math.round((filled / fields.length) * 100);
}

function applyReadinessScore(job) {
  let score = 0;
  const hasResume = !!(STATE.cvFileMeta || STATE.cvText);
  const hasName = !!(getMasterProfile().name || STATE.profile?.name);
  const hasContact = !!(getMasterProfile().email || getMasterProfile().phone);
  const hasNote = !!(STATE.masterNote && STATE.masterNote.trim());
  let match = 0;
  if (job) {
    const m = job.matchScore;
    if (typeof m === "number" && Number.isFinite(m)) match = m;
    else if (m && typeof m === "object" && Number.isFinite(Number(m.score))) match = Number(m.score);
  }
  const completion = Number(profileCompletionScore()) || 0;

  if (hasResume) score += 30;
  if (hasName) score += 15;
  if (hasContact) score += 15;
  if (hasNote) score += 15;
  score += Math.round(Math.min(100, completion) * 0.15);
  score += Math.round(Math.min(100, match) * 0.1);
  const out = Math.min(100, Math.round(score));
  return Number.isFinite(out) ? out : 40;
}

function readinessLabel(score) {
  if (score >= 85) return { en: "Ready to Apply", jp: "応募準備完了", cls: "ok" };
  if (score >= 65) return { en: "Almost ready", jp: "ほぼ準備完了", cls: "warn" };
  return { en: "Missing information", jp: "情報不足", cls: "bad" };
}

/* ---------- Resume file storage (IndexedDB; V9.2.0) ---------- */
const CV_DB_NAME = "findjobnow-private-files";
const CV_DB_VERSION = 1;
const CV_STORE = "documents";

function openCVDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
    const request = indexedDB.open(CV_DB_NAME, CV_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CV_STORE)) db.createObjectStore(CV_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open resume storage"));
  });
}

async function storeResumeFile(file) {
  const db = await openCVDatabase();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CV_STORE, "readwrite");
      tx.objectStore(CV_STORE).put({
        id: "resume",
        blob: file,
        name: file.name || "resume.pdf",
        type: file.type || "application/pdf",
        size: file.size || 0,
        updatedAt: Date.now()
      });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Could not save resume"));
      tx.onabort = () => reject(tx.error || new Error("Resume save was cancelled"));
    });
  } finally {
    db.close();
  }
}

async function readStoredResume() {
  const db = await openCVDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(CV_STORE, "readonly");
      const request = tx.objectStore(CV_STORE).get("resume");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Could not read resume"));
    });
  } finally {
    db.close();
  }
}

async function deleteStoredResume() {
  const db = await openCVDatabase();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(CV_STORE, "readwrite");
      tx.objectStore(CV_STORE).delete("resume");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Could not delete resume"));
      tx.onabort = () => reject(tx.error || new Error("Resume deletion was cancelled"));
    });
  } finally {
    db.close();
  }
}

async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + step, bytes.length)));
  }
  return btoa(binary);
}

async function migrateLegacyResumeToIndexedDB() {
  if (!STATE.cvFileB64 || !STATE.cvFileMeta) return;
  try {
    const bin = atob(STATE.cvFileB64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: STATE.cvFileMeta.type || "application/pdf" });
    await storeResumeFile(blob);
    STATE.cvFileMeta.stored = true;
    delete STATE.cvFileB64;
    persist();
  } catch (err) {
    // Keep the legacy copy until a successful migration; download still has a fallback.
    console.warn("Resume migration to IndexedDB was not completed", err);
  }
}

function startOver() {
  const lang = STATE.settings?.lang || "en";
  STATE = defaultState();
  STATE.settings.lang = lang;
  deleteStoredResume().catch(() => {});
  clearTimeout(window._toastTimer);
  document.getElementById("toast")?.classList.remove("show");
  persist();
  render();
}

async function downloadBackup() {
  try {
    const data = JSON.parse(JSON.stringify(STATE));
    let includesOriginalCV = !!data.cvFileB64;
    if (data.cvFileMeta && !data.cvFileB64 && data.cvFileMeta.stored !== false) {
      try {
        const record = await readStoredResume();
        if (record?.blob) {
          data.cvFileB64 = await blobToBase64(record.blob);
          data.cvFileMeta = { ...data.cvFileMeta, name: record.name || data.cvFileMeta.name, type: record.type || data.cvFileMeta.type, size: record.size || data.cvFileMeta.size, stored: true };
          includesOriginalCV = true;
        }
      } catch (_) {}
    }
    if (data.cvFileMeta && !includesOriginalCV) data.cvFileMeta.stored = false;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `findjobnow-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    say(includesOriginalCV
      ? tx("Backup downloaded, including your original CV file.", "元の履歴書ファイルを含むバックアップをダウンロードしました。")
      : tx("Backup downloaded. The original CV file was unavailable; download it separately with My CV.", "バックアップをダウンロードしました。元の履歴書ファイルを取得できなかったため、My CVから別途ダウンロードしてください。"), 1);
  } catch (_) {
    say(tx("Backup could not be created. Please try again.", "バックアップを作成できませんでした。もう一度お試しください。"), 0);
  }
}

function restoreBackup(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      STATE = migrate(data);
      if (STATE.cvFileB64 && STATE.cvFileMeta) {
        try {
          const bin = atob(STATE.cvFileB64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const restoredBlob = new Blob([bytes], { type: STATE.cvFileMeta.type || "application/pdf" });
          await storeResumeFile(restoredBlob);
          STATE.cvFileMeta.stored = true;
          delete STATE.cvFileB64;
        } catch (_) {
          // Remove an older stored file so download fallback cannot return the wrong CV.
          await deleteStoredResume().catch(() => {});
          STATE.cvFileMeta.stored = true;
        }
      } else {
        // A backup without the original file must not leave an unrelated older CV in IndexedDB.
        await deleteStoredResume().catch(() => {});
        if (STATE.cvFileMeta) STATE.cvFileMeta.stored = false;
      }
      persist();
      say(t("restored"), 1);
      render();
    } catch {
      say(t("restore_fail"), 0);
    }
  };
  reader.readAsText(file);
}
// FindJob Now V19.0.0 — EN / JP i18n
const I18N = {
  en: {
    nav_home: "Home", nav_jobs: "Jobs", nav_tools: "Tools", nav_tracker: "Tracker",
    start_here: "START HERE",
    upload_cv: "Upload Resume",
    paste_cv: "Paste Resume Text",
    skip_cv: "Continue without resume",
    or: "or",
    hero_sub: "Find Japan job listings and prepare applications. Private. No sign-up.",
    honesty: "Public job feeds · Prepare applications manually · Data stays on this device",
    step_resume: "Resume",
    step_target: "Career Target",
    wizard_role: "What role do you want?",
    wizard_role_ph: "e.g. Travel Operations Manager",
    wizard_industry: "Which industry?",
    wizard_exp: "Experience level",
    wizard_ja: "Japanese level",
    wizard_visa: "Visa status",
    wizard_location: "Where do you want to work?",
    next: "Next →",
    back: "← Back",
    see_results: "See my results →",
    find_jobs: "Find Jobs",
    improve_resume: "Improve Resume",
    interview_practice: "Interview Practice",
    strengths: "Strengths",
    skill_gaps: "Skill Gaps",
    next_action: "Next Action",
    current: "Current",
    target: "Target",
    match: "Match",
    readiness: "Readiness",
    japan_fit: "Japan Fit",
    immediate: "Immediate",
    growth: "Growth",
    stretch: "Stretch",
    avoid: "Avoid",
    why_match: "Why this match?",
    good_match: "Good match",
    missing: "Missing",
    apply: "Apply",
    save: "Save",
    view_details: "View details",
    edit_target: "Edit target",
    ats_score: "Resume keyword check",
    missing_kw: "Missing keywords",
    rewrite: "Rewrite suggestions",
    achievement: "Achievement builder",
    backup_ok: "Backup downloaded",
    restored: "Progress restored",
    restore_fail: "Could not restore file",
    reading: "Reading resume…",
    analysis_done: "Resume checklist ready",
    pick_role: "Please select or enter at least one desired role",
    pick_industry: "Please select an industry",
    pick_exp: "Please select experience level",
    pick_ja: "Please select Japanese level",
    pick_visa: "Please select visa status",
    pick_location: "Please select a location preference",
    no_jobs: "No matches yet. Tap “Refresh live matches” or open Japan Boards to search & apply.",
    japan_ready: "Japan Ready",
    needs_n3: "Needs N3+",
    visa_challenge: "Visa Challenge",
    days_ago: "d ago",
    follow_up: "Follow up",
    install_title: "Install FindJob Now",
    install_1: "Tap Safari Share (square with ↑)",
    install_2: "Tap “Add to Home Screen”",
    install_3: "Open it like an app",
    free_tier: "Free",
    pro_tier: "Pro",
    premium_tier: "Premium",
    coming_soon: "Coming soon",
    company_directory: "Company Directory",
    foreign_friendly: "International employer leads",
    japanese_companies: "Japanese companies",
    target_companies: "Target Companies",
    add_target: "Add to targets",
    remove_target: "Remove",
    culture_tips: "Business Culture",
    visa_deep: "Visa Deep-dive",
    jp_resume: "Japanese Resume",
    jlpt_resources: "JLPT Resources",
    interview_prep: "Interview Prep",
    salary_benchmarks: "Salary Benchmarks",
    tokyo_filter: "Tokyo focus",
    interview_countdown: "Interview countdown",
    follow_up_template: "Follow-up template",
    days_until: "days until interview",
    copy_template: "Copy template",
    companies_tracked: "companies tracked",
    tokyo_areas: "Tokyo areas",
    location_pref: "Location preference"
  },
  jp: {
    nav_home: "ホーム", nav_jobs: "求人", nav_tools: "ツール", nav_tracker: "管理",
    start_here: "ここから開始",
    upload_cv: "履歴書をアップロード",
    paste_cv: "テキストを貼り付け",
    skip_cv: "履歴書なしで続ける",
    or: "または",
    hero_sub: "日本の求人情報を探して、応募を準備。プライベート。登録不要。",
    honesty: "ルールベース照合 · クラウドAIなし · データはこの端末のみ",
    step_resume: "履歴書",
    step_target: "キャリア目標",
    wizard_role: "希望の職種は？",
    wizard_role_ph: "例: 旅行オペレーションマネージャー",
    wizard_industry: "希望の業界は？",
    wizard_exp: "経験レベル",
    wizard_ja: "日本語レベル",
    wizard_visa: "ビザ状況",
    wizard_location: "希望の勤務地は？",
    next: "次へ →",
    back: "← 戻る",
    see_results: "結果を見る →",
    find_jobs: "求人を探す",
    improve_resume: "履歴書を改善",
    interview_practice: "面接練習",
    strengths: "強み",
    skill_gaps: "スキルギャップ",
    next_action: "次のアクション",
    current: "現在",
    target: "目標",
    match: "マッチ",
    readiness: "準備度",
    japan_fit: "日本適合",
    immediate: "今すぐ",
    growth: "成長",
    stretch: "ストレッチ",
    avoid: "避ける",
    why_match: "マッチ理由",
    good_match: "良い点",
    missing: "不足",
    apply: "応募",
    save: "保存",
    view_details: "詳細を見る",
    edit_target: "目標を編集",
    ats_score: "履歴書キーワード照合",
    missing_kw: "不足キーワード",
    rewrite: "書き換え提案",
    achievement: "実績ビルダー",
    backup_ok: "バックアップを保存しました",
    restored: "復元しました",
    restore_fail: "復元に失敗しました",
    reading: "読み込み中…",
    analysis_done: "履歴書チェック完了",
    pick_role: "希望職種を1つ以上選択または入力してください",
    pick_industry: "業界を選択してください",
    pick_exp: "経験レベルを選択してください",
    pick_ja: "日本語レベルを選択してください",
    pick_visa: "ビザ状況を選択してください",
    pick_location: "勤務地を選択してください",
    no_jobs: "一致する求人情報はありません。「フィード結果を更新」を押すか、日本の求人サイトから検索してください。",
    japan_ready: "日本準備OK",
    needs_n3: "N3以上が必要",
    visa_challenge: "ビザ要確認",
    days_ago: "日前",
    follow_up: "フォローアップ",
    install_title: "FindJob Nowをインストール",
    install_1: "Safariの共有ボタンをタップ",
    install_2: "「ホーム画面に追加」をタップ",
    install_3: "アプリアイコンから起動",
    free_tier: "無料",
    pro_tier: "Pro",
    premium_tier: "Premium",
    coming_soon: "近日公開",
    company_directory: "企業ディレクトリ",
    foreign_friendly: "国際企業の候補",
    japanese_companies: "日系企業",
    target_companies: "ターゲット企業",
    add_target: "ターゲットに追加",
    remove_target: "削除",
    culture_tips: "ビジネス文化",
    visa_deep: "ビザ詳細",
    jp_resume: "日本語履歴書",
    jlpt_resources: "JLPTリソース",
    interview_prep: "面接準備",
    salary_benchmarks: "年収ベンチマーク",
    tokyo_filter: "東京フォーカス",
    interview_countdown: "面接カウントダウン",
    follow_up_template: "フォローアップテンプレート",
    days_until: "日後に面接",
    copy_template: "テンプレートをコピー",
    companies_tracked: "社を追跡中",
    tokyo_areas: "東京エリア",
    location_pref: "勤務地希望"
  }
};

function t(key) {
  const lang = (STATE?.settings?.lang) || "en";
  return (I18N[lang] && I18N[lang][key]) || (I18N.en[key]) || key;
}

function tx(en, jp) {
  return ((STATE?.settings?.lang) === "jp") ? jp : en;
}

function setLang(lang) {
  STATE.settings.lang = lang;
  persist();
  document.documentElement.lang = lang === "jp" ? "ja" : "en";
  render();
}
// FindJob Now V7.1 — Japan-centric data (Tokyo + foreigner focus)

const FOREIGNER_FRIENDLY_COMPANIES = [
  { id: "rakuten", name: "Rakuten", type: "foreign-friendly", industry: "E-commerce / Tech", tokyo: true, note: "English-friendly HQ, global teams" },
  { id: "mercari", name: "Mercari", type: "foreign-friendly", industry: "Marketplace / Tech", tokyo: true, note: "Strong English culture, international hires" },
  { id: "google_jp", name: "Google Japan", type: "foreign-friendly", industry: "Tech", tokyo: true, note: "Tokyo office, sponsorship common" },
  { id: "amazon_jp", name: "Amazon Japan", type: "foreign-friendly", industry: "E-commerce / Tech", tokyo: true, note: "Large ops & tech roles, visa support" },
  { id: "microsoft_jp", name: "Microsoft Japan", type: "foreign-friendly", industry: "Tech", tokyo: true, note: "Enterprise & cloud roles" },
  { id: "apple_jp", name: "Apple Japan", type: "foreign-friendly", industry: "Tech / Retail", tokyo: true, note: "Retail + corporate positions" },
  { id: "ibm_jp", name: "IBM Japan", type: "foreign-friendly", industry: "Tech / Consulting", tokyo: true, note: "Consulting and tech services" },
  { id: "accenture_jp", name: "Accenture Japan", type: "foreign-friendly", industry: "Consulting", tokyo: true, note: "Global consulting, English projects" },
  { id: "deloitte_jp", name: "Deloitte Japan", type: "foreign-friendly", industry: "Consulting", tokyo: true, note: "Audit, consulting, tech" },
  { id: "pwc_jp", name: "PwC Japan", type: "foreign-friendly", industry: "Consulting", tokyo: true, note: "Professional services" },
  { id: "ey_jp", name: "EY Japan", type: "foreign-friendly", industry: "Consulting", tokyo: true, note: "Assurance & advisory" },
  { id: "kpmg_jp", name: "KPMG Japan", type: "foreign-friendly", industry: "Consulting", tokyo: true, note: "Audit and advisory" },
  { id: "line", name: "LINE / LY Corporation", type: "foreign-friendly", industry: "Tech / Messaging", tokyo: true, note: "Communication platform, tech roles" },
  { id: "smartnews", name: "SmartNews", type: "foreign-friendly", industry: "Tech / Media", tokyo: true, note: "News app, English-friendly" },
  { id: "indeed_jp", name: "Indeed Japan", type: "foreign-friendly", industry: "HR Tech", tokyo: true, note: "Job platform, sales & tech" },
  { id: "recruit", name: "Recruit Holdings", type: "japanese", industry: "HR / Media", tokyo: true, note: "Large HR group, some English roles" },
  { id: "softbank", name: "SoftBank", type: "japanese", industry: "Telecom / Tech", tokyo: true, note: "Telecom and investment" },
  { id: "sony", name: "Sony", type: "japanese", industry: "Electronics / Entertainment", tokyo: true, note: "Global brand, mixed English" },
  { id: "toyota", name: "Toyota", type: "japanese", industry: "Automotive", tokyo: false, note: "HQ Aichi; Tokyo offices exist" },
  { id: "honda", name: "Honda", type: "japanese", industry: "Automotive", tokyo: true, note: "Engineering and sales" },
  { id: "panasonic", name: "Panasonic", type: "japanese", industry: "Electronics", tokyo: true, note: "Consumer electronics" },
  { id: "hitachi", name: "Hitachi", type: "japanese", industry: "Conglomerate / Tech", tokyo: true, note: "IT and infrastructure" },
  { id: "fujitsu", name: "Fujitsu", type: "japanese", industry: "Tech / IT Services", tokyo: true, note: "IT services, some English teams" },
  { id: "nec", name: "NEC", type: "japanese", industry: "Tech", tokyo: true, note: "IT and network solutions" },
  { id: "jtb", name: "JTB", type: "japanese", industry: "Travel", tokyo: true, note: "Major travel agency, inbound focus" },
  { id: "his", name: "HIS", type: "japanese", industry: "Travel", tokyo: true, note: "Travel and tourism, international" },
  { id: "jal", name: "Japan Airlines (JAL)", type: "japanese", industry: "Airline", tokyo: true, note: "Airline operations & customer roles" },
  { id: "ana", name: "ANA", type: "japanese", industry: "Airline", tokyo: true, note: "Airline, bilingual opportunities" },
  { id: "hilton_jp", name: "Hilton Japan", type: "foreign-friendly", industry: "Hospitality", tokyo: true, note: "Hotel management, English OK" },
  { id: "marriott_jp", name: "Marriott Japan", type: "foreign-friendly", industry: "Hospitality", tokyo: true, note: "International hotel brand" },
  { id: "hyatt_jp", name: "Hyatt Japan", type: "foreign-friendly", industry: "Hospitality", tokyo: true, note: "Luxury hotels, bilingual staff" },
  { id: "airbnb_jp", name: "Airbnb Japan", type: "foreign-friendly", industry: "Travel / Tech", tokyo: true, note: "Platform operations" },
  { id: "booking_jp", name: "Booking.com Japan", type: "foreign-friendly", industry: "Travel / Tech", tokyo: true, note: "Travel tech, sales & CS" },
  { id: "expedia_jp", name: "Expedia Japan", type: "foreign-friendly", industry: "Travel / Tech", tokyo: true, note: "OTA operations" },
  { id: "unilever_jp", name: "Unilever Japan", type: "foreign-friendly", industry: "FMCG", tokyo: true, note: "Consumer goods, marketing" },
  { id: "p&g_jp", name: "P&G Japan", type: "foreign-friendly", industry: "FMCG", tokyo: true, note: "Marketing & sales roles" },
  { id: "nestle_jp", name: "Nestlé Japan", type: "foreign-friendly", industry: "FMCG", tokyo: true, note: "Food & beverage" },
  { id: "cisco_jp", name: "Cisco Japan", type: "foreign-friendly", industry: "Tech / Networking", tokyo: true, note: "Networking and sales" },
  { id: "oracle_jp", name: "Oracle Japan", type: "foreign-friendly", industry: "Tech / Enterprise", tokyo: true, note: "Enterprise software" },
  { id: "salesforce_jp", name: "Salesforce Japan", type: "foreign-friendly", industry: "SaaS / CRM", tokyo: true, note: "CRM, strong English culture" }
];

const TOKYO_AREAS = [
  { id: "chiyoda", en: "Chiyoda", jp: "千代田区", type: "ward" },
  { id: "chuo", en: "Chūō", jp: "中央区", type: "ward" },
  { id: "minato", en: "Minato", jp: "港区", type: "ward" },
  { id: "shinjuku", en: "Shinjuku", jp: "新宿区", type: "ward" },
  { id: "bunkyo", en: "Bunkyō", jp: "文京区", type: "ward" },
  { id: "shibuya", en: "Shibuya", jp: "渋谷区", type: "ward" },
  { id: "shinagawa", en: "Shinagawa", jp: "品川区", type: "ward" },
  { id: "meguro", en: "Meguro", jp: "目黒区", type: "ward" },
  { id: "ota", en: "Ōta", jp: "大田区", type: "ward" },
  { id: "setagaya", en: "Setagaya", jp: "世田谷区", type: "ward" },
  { id: "nakano", en: "Nakano", jp: "中野区", type: "ward" },
  { id: "suginami", en: "Suginami", jp: "杉並区", type: "ward" },
  { id: "toshima", en: "Toshima", jp: "豊島区", type: "ward" },
  { id: "kita", en: "Kita", jp: "北区", type: "ward" },
  { id: "itabashi", en: "Itabashi", jp: "板橋区", type: "ward" },
  { id: "nerima", en: "Nerima", jp: "練馬区", type: "ward" },
  { id: "yokohama", en: "Yokohama", jp: "横浜", type: "commutable" },
  { id: "kawasaki", en: "Kawasaki", jp: "川崎", type: "commutable" },
  { id: "saitama", en: "Saitama City", jp: "さいたま市", type: "commutable" },
  { id: "chiba", en: "Chiba City", jp: "千葉市", type: "commutable" }
];

const LOCATION_OPTS = [
  { id: "Tokyo", en: "Tokyo", jp: "東京" },
  { id: "Osaka", en: "Osaka", jp: "大阪" },
  { id: "Nagoya", en: "Nagoya", jp: "名古屋" },
  { id: "Fukuoka", en: "Fukuoka", jp: "福岡" },
  { id: "Remote", en: "Remote", jp: "リモート" },
  { id: "Overseas", en: "Overseas", jp: "海外" },
  { id: "Any", en: "Any in Japan", jp: "日本国内どこでも" }
];
const WORKTYPE_OPTS = [
  { id: "full", en: "Full time", jp: "フルタイム・正社員" },
  { id: "part", en: "Part time", jp: "パート・アルバイト" }
];
function selectedLocations() {
  const o = STATE.onboarding || {};
  const a = Array.isArray(o.locations) ? o.locations.filter(Boolean) : [];
  return a.length ? a : (o.location ? [o.location] : []);
}
function locationLabel(ids) {
  return (ids || []).map(id => { const l = LOCATION_OPTS.find(x => x.id === id); return l ? tx(l.en, l.jp) : id; }).join(", ");
}
function workTypeLabel(ids) {
  return (ids || []).map(id => { const l = WORKTYPE_OPTS.find(x => x.id === id); return l ? tx(l.en, l.jp) : id; }).join(", ");
}

const SALARY_BENCHMARKS = {
  "Travel Consultant": { entry: [280, 350], mid: [350, 480], senior: [480, 650], unit: "万円" },
  "Tour Coordinator": { entry: [300, 380], mid: [380, 520], senior: [520, 700], unit: "万円" },
  "Travel Operations Manager": { entry: [400, 500], mid: [500, 700], senior: [700, 950], unit: "万円" },
  "Customer Success Manager": { entry: [400, 520], mid: [520, 720], senior: [720, 1000], unit: "万円" },
  "Hospitality Manager": { entry: [350, 450], mid: [450, 620], senior: [620, 850], unit: "万円" },
  "Project Manager": { entry: [450, 580], mid: [580, 800], senior: [800, 1100], unit: "万円" },
  "Software Engineer": { entry: [450, 600], mid: [600, 900], senior: [900, 1400], unit: "万円" },
  "Marketing Manager": { entry: [400, 520], mid: [520, 750], senior: [750, 1050], unit: "万円" },
  "Sales Manager": { entry: [400, 550], mid: [550, 800], senior: [800, 1200], unit: "万円" },
  "HR / Recruiter": { entry: [350, 450], mid: [450, 650], senior: [650, 900], unit: "万円" },
  "default": { entry: [320, 420], mid: [420, 600], senior: [600, 850], unit: "万円" }
};

const BUSINESS_CULTURE_TIPS = [
  {
    id: "hou-ren-sou",
    en: "Hō-Ren-Sō (報連相)",
    jp: "報連相",
    tip_en: "Report, Contact, Consult. Keep managers informed proactively — never let them hear news from someone else first.",
    tip_jp: "報告・連絡・相談。上司に先に知らせる習慣を。他の人から聞くことがないように。"
  },
  {
    id: "nemawashi",
    en: "Nemawashi (根回し)",
    jp: "根回し",
    tip_en: "Lay the groundwork before formal meetings. Talk to stakeholders one-by-one so the meeting becomes confirmation, not debate.",
    tip_jp: "正式な会議の前に関係者と個別に根回し。会議は確認の場にする。"
  },
  {
    id: "meishi",
    en: "Meishi exchange (名刺交換)",
    jp: "名刺交換",
    tip_en: "Receive the card with both hands, read it carefully, place it on the table during the meeting. Never write on or put a card in your back pocket.",
    tip_jp: "両手で受け取り、丁寧に読み、会議中はテーブルに。裏面に書き込んだり後ろポケットに入れない。"
  },
  {
    id: "punctuality",
    en: "Punctuality & time",
    jp: "時間厳守",
    tip_en: "Arrive 5–10 minutes early. Being on time is late. Cancel or reschedule as early as possible if needed.",
    tip_jp: "5〜10分前到着が基本。「時間通り」は遅い。変更はできるだけ早く。"
  },
  {
    id: "hierarchy",
    en: "Hierarchy & titles",
    jp: "上下関係と役職",
    tip_en: "Address people by family name + san (or title). Seniority and title matter in seating, speaking order, and decision flow.",
    tip_jp: "姓＋さん（または役職）で呼ぶ。席順・発言順・意思決定に上下関係が影響する。"
  },
  {
    id: "group_harmony",
    en: "Wa (和) — group harmony",
    jp: "和",
    tip_en: "Direct confrontation is avoided. Disagreement is often soft or indirect. Read the air (空気を読む) and protect group face.",
    tip_jp: "直接の対立は避ける。反対意見は柔らかく。空気を読み、場の面子を守る。"
  },
  {
    id: "after_work",
    en: "Nomikai & after-work",
    jp: "飲み会",
    tip_en: "Informal drinking gatherings build trust. Participation is valued; you do not need to drink alcohol, but showing up matters.",
    tip_jp: "飲み会は信頼構築の場。参加が重視される。飲まなくても出席は大事。"
  },
  {
    id: "apology",
    en: "Apology culture",
    jp: "謝罪の文化",
    tip_en: "A sincere apology (sumimasen / moushiwake arimasen) often resets a situation faster than long explanations. Own the issue first.",
    tip_jp: "誠実な謝罪が説明より早く状況をリセットする。まず責任を認める。"
  }
];

const JLPT_RESOURCES = [
  { level: "N5–N4", items: ["Genki I & II", "Minna no Nihongo", "Tae Kim Guide", "Anki core decks", "NHK Easy News (simple)"] },
  { level: "N3", items: ["Tobira", "Sou Matome N3 series", "Try! N3", "NHK News Web Easy", "Shadowing practice"] },
  { level: "N2", items: ["Shin Kanzen Master N2", "Sou Matome N2", "Japanese podcasts (News, Bilingual)", "Business Japanese texts"] },
  { level: "N1", items: ["Shin Kanzen Master N1", "Authentic news (Asahi, NHK)", "Novels / business reports", "JLPT official practice"] },
  { level: "General", items: ["jlpt.jp (official)", "Wanikani / Anki", "Italki / HelloTalk for speaking", "JapanesePod101"] }
];

const JP_RESUME_GUIDE = [
  { title_en: "Rirekisho (履歴書)", title_jp: "履歴書", body_en: "Standard 1–2 page form. Use the official template. Photo (suit, neutral background), education & work history in reverse chronological order, certifications, reason for applying.", body_jp: "1〜2枚の定型用紙。写真（スーツ・無地背景）、学歴・職歴は新しい順、資格、志望動機。" },
  { title_en: "Shokumu keirekisho (職務経歴書)", title_jp: "職務経歴書", body_en: "Free-format career summary (2–3 pages). Achievements with numbers, skills, projects. More important for mid-career hires than the rirekisho.", body_jp: "自由形式の職務要約（2〜3枚）。数値付き実績、スキル、プロジェクト。中途採用では履歴書より重要。" },
  { title_en: "Photo & format", title_jp: "写真と形式", body_en: "Color photo, upper body, plain background, taken within 3 months. Handwritten is traditional but typed is widely accepted for foreign applicants.", body_jp: "カラー・上半身・無地背景・3ヶ月以内。手書きが伝統だが外国人はPC作成も広く受け入れられる。" },
  { title_en: "Dates & seals", title_jp: "日付と印", body_en: "Use Japanese era or Western year consistently. Hanko (name stamp) is still common on paper submissions; digital applications often skip it.", body_jp: "和暦か西暦で統一。紙提出ではハンコが一般的。デジタル応募では省略されることが多い。" }
];

const VISA_DEEP_DIVE = [
  { id: "engineer", en: "Engineer / Specialist in Humanities / International Services", jp: "技術・人文知識・国際業務", body_en: "Most common work visa for office, tech, marketing, tourism coordination, language-related roles. Requires relevant degree or 10+ years experience. Sponsorship by employer.", body_jp: "オフィス・技術・マーケ・観光・語学関連で最も一般的。関連学位または10年以上の経験。雇用主のスポンサーが必要。" },
  { id: "highly_skilled", en: "Highly Skilled Professional", jp: "高度専門職", body_en: "Points-based (70+). Faster path to permanent residency (1–3 years). Attractive for senior talent; salary and education weigh heavily.", body_jp: "ポイント制（70点以上）。永住への近道（1〜3年）。シニア人材向け。年収と学歴が大きく影響。" },
  { id: "specified", en: "Specified Skilled Worker", jp: "特定技能", body_en: "For designated industries (hospitality, caregiving, construction, etc.). Skills test + Japanese test. Route for practical roles.", body_jp: "特定産業（宿泊・介護・建設など）。技能試験＋日本語試験。実務職向けルート。" },
  { id: "student_change", en: "Student → Work change", jp: "留学からの変更", body_en: "Job offer required before graduation. Apply for status change. Timing and company sponsorship are critical.", body_jp: "卒業前に内定が必要。在留資格変更を申請。タイミングとスポンサーが重要。" },
  { id: "dependent", en: "Dependent / Spouse", jp: "家族滞在・配偶者", body_en: "Spouse of Japanese or work-visa holder may work with permission. Dependent of student has limits.", body_jp: "日本人・就労ビザ配偶者は許可を得て就労可。留学生の家族は制限あり。" }
];
// FindJob Now V7 — Career DNA & analysis engine (rule-based, on-device)

const INDUSTRIES = [
  "Travel","Tourism","Hospitality","Airline","Hotel","Customer Service",
  "Sales","Marketing","Operations","Management","Technology","Education",
  "Recruitment","Finance","E-commerce","Customer Success","International Business",
  "Retail","Food & Beverage","Logistics","Manufacturing","Healthcare & Care","Translation","Entertainment"
];

const EXP_LEVELS = [
  { id: "entry", en: "Entry Level", jp: "新卒・未経験", yrs: 0 },
  { id: "1-3", en: "1–3 Years", jp: "1–3年", yrs: 2 },
  { id: "3-5", en: "3–5 Years", jp: "3–5年", yrs: 4 },
  { id: "5-10", en: "5–10 Years", jp: "5–10年", yrs: 7 },
  { id: "10+", en: "10+ Years", jp: "10年以上", yrs: 12 }
];

const VISA_OPTS = [
  { id: "need_sponsorship", en: "Need Sponsorship", jp: "スポンサー必要" },
  { id: "work_visa", en: "Work Visa", jp: "就労ビザ" },
  { id: "student", en: "Student Visa", jp: "学生ビザ" },
  { id: "wh", en: "Working Holiday", jp: "ワーキングホリデー" },
  { id: "pr", en: "Permanent Resident", jp: "永住者" },
  { id: "spouse", en: "Spouse Visa", jp: "配偶者ビザ" },
  { id: "national", en: "Japanese National", jp: "日本国籍" }
];

const JA_LABELS = { 1: "N5", 2: "N4", 3: "N3", 4: "N2", 5: "N1" };

const ARCHETYPES = [
  { id: "travel_product", en: "Travel Product Builder", jp: "旅行プロダクトビルダー", keys: /travel|tour|tourism|ota|package/i },
  { id: "ops_strategist", en: "Operations Strategist", jp: "オペレーション戦略家", keys: /operations|ops|logistics|vendor|process/i },
  { id: "cs_expert", en: "Customer Success Expert", jp: "カスタマーサクセス専門家", keys: /customer success|client success|account manag|cs\b/i },
  { id: "growth_builder", en: "Business Growth Builder", jp: "ビジネス成長ビルダー", keys: /sales|business development|growth|bd\b/i },
  { id: "tech_leader", en: "Technical Project Leader", jp: "テクニカルプロジェクトリーダー", keys: /project|scrum|agile|software|engineer|developer/i },
  { id: "hospitality_lead", en: "Hospitality Leader", jp: "ホスピタリティリーダー", keys: /hotel|hospitality|guest|front desk|fnb|f&b/i },
  { id: "marketing_creator", en: "Marketing Creator", jp: "マーケティングクリエイター", keys: /marketing|content|social|seo|campaign/i },
  { id: "people_partner", en: "People & Talent Partner", jp: "人材パートナー", keys: /hr|recruit|talent|people ops|hiring/i }
];

function _rx(s) { try { return new RegExp(s, "gi"); } catch { return /$^/; } }
function _count(re, text) { const m = String(text || "").match(re); return m ? m.length : 0; }

function estimateYears(text) {
  const t = String(text || "");
  const cur = new Date().getFullYear();
  let explicit = 0;
  [/(\d+)\+?\s*years?\s+(?:of\s+)?experience/gi, /experience[:\s]+(\d+)\+?\s*years?/gi, /(\d+)\+?\s*years?\s+(?:in|of)\s+(?:management|software|sales|business|the industry)/gi, /(\d+)\s*年以上/g, /経験\s*(\d+)\s*年/g]
    .forEach(re => { let m; while ((m = re.exec(t))) { const n = parseInt(m[1], 10) || 0; if (n <= 50) explicit = Math.max(explicit, n); } });
  // Union of work date ranges (education / study lines excluded; overlapping jobs not double-counted)
  const skip = /universit|college|school|degree|bachelor|master|diploma|education|studies|course|institute|academy|certificat|training|trainee|licen[sc]e/i;
  const spans = [];
  t.split(/\n/).forEach(line => {
    if (skip.test(line)) return;
    const re = /\b(19[6-9]\d|20[0-4]\d)\s*(?:–|—|-|~|to)\s*(19[6-9]\d|20[0-4]\d|present|current|now|today|現在)/gi;
    let m;
    while ((m = re.exec(line))) {
      const a = +m[1], b = /^\d/.test(m[2]) ? +m[2] : cur;
      if (b >= a) spans.push([a, Math.min(b, cur + 1)]);
    }
  });
  spans.sort((x, y) => x[0] - y[0]);
  let union = 0, ce = null, cs = null;
  spans.forEach(([a, b]) => { if (ce === null || a > ce) { if (ce !== null) union += Math.max(1, ce - cs); cs = a; ce = b; } else ce = Math.max(ce, b); });
  if (ce !== null) union += Math.max(1, ce - cs);
  let span = 0;
  if (!union) {
    const ys = (t.match(/\b(19[6-9]\d|20[0-4]\d)\b/g) || []).map(Number).filter(y => y <= cur);
    if (ys.length >= 2) span = Math.max(...ys) - Math.min(...ys);
  }
  return Math.min(50, Math.max(explicit, union, span));
}

const LANG_NAMES = ["Arabic","English","Japanese","Chinese","Mandarin","Korean","Spanish","French","German","Portuguese","Italian","Russian","Thai","Vietnamese","Indonesian","Hindi","Tagalog","Turkish","Persian","Urdu","Nepali","Burmese"];
const LANG_LVL = "native|mother tongue|bilingual|fluent|proficient|professional|business|advanced|upper[- ]?intermediate|intermediate|conversational|working|basic|elementary|beginner|N[1-5]";
function langRank(l) {
  l = String(l).toLowerCase();
  if (/^n[1-5]$/.test(l)) return { n1: 5, n2: 4, n3: 3, n4: 2, n5: 1 }[l];
  if (/native|mother|bilingual/.test(l)) return 5;
  if (/fluent|proficient|professional|business|advanced/.test(l)) return 4;
  if (/intermediate|conversational|working/.test(l)) return 3;
  if (/basic|elementary/.test(l)) return 2;
  return 1;
}
function detectLanguages(text) {
  const t = String(text || ""), out = {};
  LANG_NAMES.forEach(n => {
    const res = [
      new RegExp(n + "\\W{0,4}[:\\-–(]?\\s*(?:level\\s*)?(" + LANG_LVL + ")\\b", "gi"),
      new RegExp("\\b(" + LANG_LVL + ")\\s+(?:level\\s+)?" + n + "(?!\\s+(?:language\\s+)?(?:program|course|class|school|studies|lesson|center|centre))", "gi")
    ];
    res.forEach(re => { let m; while ((m = re.exec(t))) { const r = langRank(m[1]); if (!out[n] || r > out[n].rank) out[n] = { lang: n, rank: r, label: m[1].replace(/^./, c => c.toUpperCase()) }; } });
  });
  return Object.values(out).sort((a, b) => b.rank - a.rank);
}
function detectResidency(text) {
  const t = String(text || "");
  if (/naturali[sz]ed|japanese\s+(national|citizen)|nationality[:\s]+japanese|日本国籍|国籍[:：]?\s*日本/i.test(t)) return "national";
  if (/permanent\s+resident|永住/i.test(t)) return "pr";
  if (/spouse\s+(of|visa)|日本人の配偶者|配偶者ビザ/i.test(t)) return "spouse";
  return "";
}
function detectSeniority(text, yrs) {
  if (/\b(president|ceo|coo|cfo|chief|managing director|general manager|vice president|vp of|country manager|director|head of|founder|co-?founder|owner)\b|代表取締役|取締役|部長|本部長/i.test(text)) return "executive";
  return yrs >= 10 ? "senior" : yrs >= 5 ? "mid" : yrs >= 1 ? "junior" : "entry";
}

function extractSignals(text) {
  const t = String(text || "").toLowerCase();
  const signals = {
    travel: _count(/\b(travel|tourism|tour|ota|airline|hotel|hospitality|guest|inbound|outbound|itinerary|booking)\b|旅行|観光|ホテル|航空/, t),
    sales: _count(/\b(sales|revenue|quota|pipeline|crm|closing|account)\b|営業|売上/, t),
    marketing: _count(/\b(marketing|campaign|seo|sem|content|social media|brand)\b|マーケ|広告/, t),
    operations: _count(/\b(operations|ops|logistics|process|vendor|supply|workflow)\b|運営|オペレーション/, t),
    management: _count(/\b(manager|management|led |managed |supervised|director|head of)\b|管理|マネージャー|責任者/, t),
    leadership: _count(/\b(led |lead |leadership|mentor|coach|team of|supervised)\b|リーダー|指導/, t),
    customer: _count(/\b(customer service|customer success|client|support|helpdesk|inquiry)\b|顧客|お客様|サポート/, t),
    tech: _count(/\b(software|developer|engineer|python|javascript|sql|api|saas|system)\b|システム|開発/, t),
    product: _count(/\b(product manager|product owner|roadmap|backlog|feature)\b|プロダクト/, t),
    hr: _count(/\b(recruit|talent|hiring|hr |human resources|onboarding)\b|人事|採用/, t),
    finance: _count(/\b(finance|accounting|budget|forecast|p&l|revenue analysis)\b|財務|会計/, t),
    language: _count(/\b(english|japanese|jlpt|n1|n2|n3|bilingual|fluent)\b|英語|日本語|jlpt/, t)
  };
  // Normalize to 0-100
  Object.keys(signals).forEach(k => { signals[k] = Math.min(100, signals[k] * 12); });
  return signals;
}

function extractSkills(text) {
  const t = String(text || "");
  const pool = ["Excel","PowerPoint","Word","Salesforce","HubSpot","Slack","Notion","Jira","SQL","Python","JavaScript","TypeScript","Java","C++","C#","UNIX","Linux","Windows","Visual Basic","Assembly","React","Node.js","AWS","Azure","Docker","Git","SAP","Oracle","QuickBooks","GDS","Amadeus","Sabre","Customer Service","Project Management","Agile","Scrum","SEO","SEM","Google Ads","Meta Ads","Google Analytics","Social Media","Content Marketing","Email Marketing","Negotiation","Vendor Management","Stakeholder Management","Budgeting","Forecasting","Accounting","Financial Analysis","CRM","ERP","Tableau","Power BI","Looker","Figma","Photoshop","Zendesk","OTA","Tourism","Travel Agency","Inbound","Hospitality","Logistics","Supply Chain","Procurement","Recruitment","Training","Translation","Interpretation","Teaching","Quality Control","Business Development","Strategic Planning","P&L","Leadership","Networking","Website Development","Artificial Intelligence","Machine Learning","Data Analysis"];
  const found = pool.filter(sk => new RegExp("(^|[^\\w+#])" + sk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^\\w+#])", "i").test(t));
  // Skills section: pull the CV's own competency lines (works for any resume)
  const lines = t.split(/\n/).map(l => l.trim());
  const hdr = /^(core competencies|key skills|technical skills|skills|competencies|expertise|areas of expertise|スキル|得意分野)\b/i;
  const stop = /^(education|languages?|licen[sc]es?|interests|certifications?|experience|professional experience|references|projects|awards|学歴|職歴|資格)\b/i;
  const own = [];
  let on = false;
  lines.forEach(l => {
    if (hdr.test(l)) { on = true; return; }
    if (on && (stop.test(l) || !l)) { if (stop.test(l)) on = false; return; }
    if (on) {
      const it = l.replace(/^[•\-\u2022*·▪◦]+\s*/, "").trim();
      if (it.length >= 3 && it.length <= 42 && it.split(/\s+/).length <= 5 && (it.match(/&/g) || []).length < 2 && !/:$/.test(it)) own.push(it);
    }
  });
  const all = [...own, ...found], seen = new Set(), out = [];
  all.forEach(x => {
    const k = x.toLowerCase();
    if (seen.has(k)) return;
    // keep the longer, more specific phrase ("Travel Agency Operations" beats "Travel Agency")
    if (all.some(y => y.length > x.length + 2 && y.toLowerCase().includes(k))) return;
    seen.add(k); out.push(x);
  });
  return out.slice(0, 16);
}

function extractName(text) {
  const lines = String(text || "").split(/\n/).map(l => l.trim()).filter(Boolean);
  for (const l of lines.slice(0, 8)) {
    if (/curriculum|vitae|resume|résumé|\bcv\b|profile|履歴書|職務経歴書/i.test(l)) continue;
    if (/^[A-Z][a-z]+(\s+[A-Z][a-z]+){1,3}$/.test(l) && l.length < 40) return l;
    if (/^[\u3040-\u30ff\u4e00-\u9faf\s]{2,20}$/.test(l)) return l;
  }
  return "";
}

function detectJlpt(text) {
  const t = String(text || "");
  if (/\bN1\b|JLPT\s*N1|日本語能力試験\s*N1/i.test(t)) return 5;
  if (/\bN2\b|JLPT\s*N2/i.test(t)) return 4;
  if (/\bN3\b|JLPT\s*N3/i.test(t)) return 3;
  if (/\bN4\b|JLPT\s*N4/i.test(t)) return 2;
  if (/\bN5\b|JLPT\s*N5/i.test(t)) return 1;
  if (/native\s*japanese|日本語\s*ネイティブ|bilingual.*japanese/i.test(t)) return 5;
  if (/business\s*japanese|ビジネス日本語|fluent\s*japanese/i.test(t)) return 4;
  return 0;
}

function inferArchetype(signals, role, industry, goal) {
  // V21: Prefer CV text + profile signals for senior / travel executive classification
  const cv = String(STATE.cvText || STATE.profile?.summary || "");
  const blob = [role, industry, goal, cv.slice(0, 8000),
    ...Object.entries(signals || {}).filter(([,v]) => v >= 20).map(([k]) => k)].join(" ");
  const isExecTitle = /managing director|\bpresident\b|\bfounder\b|co-?founder|general manager|\bceo\b|\bcoo\b|executive director|代表取締役|社長|創業者|専務/i.test(blob);
  const isTravelHeavy = /travel|tourism|\bota\b|touris[mt]|hospitality|inbound|旅行|観光|ツーリズム/i.test(blob);
  const isMgmt = /management|director|executive|operations|leadership|経営|管理|統括/i.test(blob);
  // Travel + senior management → Travel Executive (never "Career Generalist")
  if (isTravelHeavy && (isExecTitle || isMgmt || (signals && (signals.travel >= 25 || signals.management >= 25 || signals.leadership >= 20)))) {
    return { id: "travel_executive", en: "Travel Executive", jp: "旅行エグゼクティブ", keys: /travel|tourism|ota/i };
  }
  if (isExecTitle || (STATE.dna && STATE.dna.yrs >= 20 && (signals?.leadership >= 25 || signals?.management >= 30))) {
    return { id: "executive_leader", en: "Executive Leader", jp: "エグゼクティブリーダー", keys: /director|founder|president/i };
  }
  for (const a of ARCHETYPES) {
    if (a.keys.test(blob)) return a;
  }
  const top = Object.entries(signals || {}).sort((a,b) => b[1]-a[1])[0];
  if (top && top[1] >= 25) {
    const map = {
      travel: ARCHETYPES[0], operations: ARCHETYPES[1], customer: ARCHETYPES[2],
      sales: ARCHETYPES[3], tech: ARCHETYPES[4], marketing: ARCHETYPES[6], hr: ARCHETYPES[7]
    };
    if (map[top[0]]) return map[top[0]];
  }
  // Long career still defaults to executive, not generalist
  if ((STATE.dna && STATE.dna.yrs >= 15) || /director|manager|executive/i.test(blob)) {
    return { id: "executive_leader", en: "Executive Leader", jp: "エグゼクティブリーダー", keys: /./ };
  }
  return { id: "generalist", en: "Career Generalist", jp: "キャリアジェネラリスト", keys: /./ };
}

function analyse(text) {
  const t = String(text || "");
  const yrs = estimateYears(t);
  const signals = extractSignals(t);
  const skills = extractSkills(t);
  const name = extractName(t);
  const jlptFromCv = detectJlpt(t);
  const o = STATE.onboarding || {};
  const languages = detectLanguages(t);
  const jaLang = languages.find(x => x.lang === "Japanese");
  const ja = Math.max(jlptFromCv, jaLang ? jaLang.rank : 0, o.japanese || 0);
  const jaLabel = jlptFromCv ? JA_LABELS[jlptFromCv] : (jaLang ? jaLang.label : (JA_LABELS[ja] || ""));
  const residency = detectResidency(t);
  const vstatus = o.visaStatus || residency || undefined;
  const seniority = detectSeniority(t, yrs);
  const expMap = { entry: 0, "1-3": 2, "3-5": 4, "5-10": 7, "10+": 12 };
  const effectiveYrs = Math.max(yrs, expMap[o.experience] || 0);

  // Resume score (0-100)
  let resume = 30;
  if (name) resume += 6;
  if (skills.length >= 3) resume += 12;
  if (skills.length >= 6) resume += 6;
  if (effectiveYrs >= 1) resume += 10;
  if (effectiveYrs >= 3) resume += 8;
  if (/\d+%|\d+\+|increased|improved|led |managed |達成|改善/i.test(t)) resume += 12;
  if (/summary|objective|profile|職務要約|自己pr/i.test(t)) resume += 6;
  if (ja >= 3) resume += 5;
  if (ja >= 4) resume += 5;
  resume = Math.min(98, resume);

  const langScore = Math.min(100, (ja * 15) + (/english|英語|fluent/i.test(t) ? 25 : 15) + (o.english || 0) * 5);
  const expScore = Math.min(100, 30 + effectiveYrs * 6);
  const visaScore = ({ national: 100, pr: 95, spouse: 90, work_visa: 80, wh: 55, student: 40, need_sponsorship: 35 }[vstatus]) || 50;
  const japan = Math.round(langScore * 0.35 + expScore * 0.25 + resume * 0.2 + visaScore * 0.2);

  const archetype = inferArchetype(signals, o.desiredRole, o.desiredIndustry, STATE.targetJobs?.careerGoal);

  // Strengths & missing
  const strengths = [];
  const missing = [];
  if (signals.travel >= 30 || /travel|tourism|tour/i.test(o.desiredIndustry || "")) strengths.push(tx("Travel / tourism background", "旅行・観光の経験"));
  if (signals.leadership >= 25 || signals.management >= 30) strengths.push(tx("Leadership / management signals", "リーダーシップ・管理経験"));
  if (signals.customer >= 30) strengths.push(tx("Customer-facing experience", "顧客対応経験"));
  if (ja >= 3) strengths.push(tx(`Japanese ${jaLabel || JA_LABELS[ja] || ja}`, `日本語 ${jaLabel || JA_LABELS[ja] || ja}`));
  if (skills.length >= 4) strengths.push(tx("Solid tool / skill set", "実務ツール・スキル"));
  if (seniority === "executive") strengths.push(tx("Executive / business-owner experience", "経営・事業責任者の経験"));
  if (effectiveYrs >= 15) strengths.push(tx(`${effectiveYrs}+ years of experience`, `${effectiveYrs}年以上の職務経験`));
  if (languages.filter(x => x.rank >= 4).length >= 2) strengths.push(tx("Multilingual (" + languages.filter(x => x.rank >= 4).map(x => x.lang).join(" · ") + ")", "多言語対応（" + languages.filter(x => x.rank >= 4).map(x => x.lang).join("・") + "）"));
  if (/\b(founded|founder|co-?founder|own(ed)? business|started (a|the) company)\b|創業|起業/i.test(t)) strengths.push(tx("Entrepreneurship — built a business", "創業・事業立ち上げの経験"));
  if (!strengths.length) strengths.push(tx("Transferable professional experience", "汎用的な職務経験"));

  if (ja < 3 && (o.desiredIndustry || "").match(/travel|tourism|hospitality|hotel/i)) missing.push(tx("Japanese N3+ recommended", "日本語N3以上推奨"));
  if (signals.leadership < 20 && /manager|lead|director|ops/i.test(o.desiredRole || "")) missing.push(tx("Leadership examples on resume", "履歴書のリーダーシップ実績"));
  if (signals.product < 15 && /product/i.test(o.desiredRole || "")) missing.push(tx("Product ownership experience", "プロダクトオーナー経験"));
  if (skills.length < 3) missing.push(tx("More concrete skills & tools", "具体的なスキル・ツール"));
  if (resume < 60) missing.push(tx("Quantified achievements", "数値化された実績"));

  const dna = {
    signals,
    yrs: effectiveYrs,
    ja,
    jlpt: JA_LABELS[ja] || "",
    skills,
    archetype,
    level: effectiveYrs >= 10 ? 5 : effectiveYrs >= 5 ? 4 : effectiveYrs >= 3 ? 3 : effectiveYrs >= 1 ? 2 : 1,
    locationPref: null,
    visaNeeded: ["need_sponsorship","student","wh"].includes(vstatus),
    visaStatus: vstatus,
    seniority,
    languages
  };

  return {
    name,
    yrs: effectiveYrs,
    jlpt: JA_LABELS[ja] || "",
    jaLabel,
    languages,
    seniority,
    jaLabel,
    languages,
    seniority,
    skills,
    strengths,
    missing,
    dna,
    scores: {
      resume,
      japan,
      language: Math.round(langScore),
      experience: Math.round(expScore),
      visa: visaScore,
      readiness: Math.round(resume * 0.4 + langScore * 0.3 + expScore * 0.3)
    }
  };
}

/* ============================================================
   V22.3.0 — Real Japan job fetcher: parallel, Japan-first,
   large pool, company-deduped. Used by BOTH resume and
   no-resume flows.
   (Existing normalizeFeedJob() is kept untouched for the legacy
   ATS pipeline; this module uses normalizeFeedJobV22().)
   ============================================================ */

const JP_PRIMARY_BOARDS   = ["indeed_jp","baitoru","townwork","mynavi_baito","kyujinbox"];
const JP_SECONDARY_BOARDS = ["yolo_japan","gaijinpot","jobs_in_japan","nippon_job"];
const GLOBAL_ATS          = ["greenhouse","lever","ashby","smartrecruiters"];

/* ============================================================
   V22.3.1 — Role relevance engine: only jobs that actually match
   the selected role(s) are shown (title match for ATS/remote feeds,
   title-or-description match for keyword-searched job boards).
   ============================================================ */
const V22_NONSERVICE_EXCLUDE = /engineer|developer|devops|software|scientist|\bsre\b|accountant|counsel|attorney|recruit(er|ing)|enablement|data analyst|security|legal|finance|payroll|tax\b/i;
const V22_FAMILIES = {
  travel: {
    roleRe: /travel|tour|tourism|inbound|airline|旅行|ツアー|観光|添乗/i,
    title: /travel|tour\b|tours\b|tourism|tourist|inbound|itinerar|concierge|reservation|ticketing|airline|cabin crew|ground staff|guest relations|destination|sightseeing|\bguide\b|trip planner|vacation|旅行|ツアー|添乗|観光|ガイド|インバウンド|航空|通訳|案内|トラベル|予約|ホテル|宿泊|フロント/i,
    exclude: V22_NONSERVICE_EXCLUDE,
    en: ["travel", "tour", "tourism", "hospitality"],
    jp: ["ツアーガイド", "通訳ガイド", "添乗員", "旅行会社 スタッフ", "観光 案内 スタッフ", "インバウンド 接客", "旅行カウンター", "旅行 アルバイト"]
  },
  hotel: {
    roleRe: /hotel|front desk|concierge|hospitality|ホテル|フロント/i,
    title: /hotel|front desk|front office|concierge|hospitality|housekeep|bell ?(man|staff|boy)|guest (service|relations)|reception|resort|ryokan|旅館|ホテル|フロント|客室|宿泊|ベル|コンシェルジュ|ハウスキーピング/i,
    exclude: V22_NONSERVICE_EXCLUDE,
    en: ["hotel", "hospitality", "front desk"],
    jp: ["ホテル フロント", "ホテルスタッフ", "客室清掃", "ベルスタッフ", "コンシェルジュ", "旅館 スタッフ"]
  },
  restaurant: {
    roleRe: /restaurant|caf[eé]|coffee|barista|kitchen|chef|\bcook\b|waiter|waitress|\bserver\b|food|izakaya|飲食|レストラン|カフェ|ホール|キッチン/i,
    title: /restaurant|caf[eé]|coffee|barista|kitchen|chef|\bcook\b|waiter|waitress|\bserver\b|bartender|dining|food|hall staff|izakaya|飲食|レストラン|カフェ|ホール|キッチン|調理|居酒屋|バリスタ|ファミレス/i,
    exclude: V22_NONSERVICE_EXCLUDE,
    en: ["restaurant", "barista", "kitchen"],
    jp: ["ホールスタッフ", "キッチンスタッフ", "カフェスタッフ", "調理補助", "飲食店スタッフ", "居酒屋 スタッフ"]
  },
  retail: {
    roleRe: /retail|cashier|convenience|\bshop\b|\bstore\b|sales floor|販売|レジ|コンビニ|店員/i,
    title: /retail|\bstore\b|\bshop\b|cashier|sales associate|sales floor|convenience|merchandis|販売|レジ|コンビニ|店舗|店員|接客/i,
    exclude: V22_NONSERVICE_EXCLUDE,
    en: ["retail", "store", "sales associate"],
    jp: ["コンビニ スタッフ", "販売スタッフ", "レジ打ち", "店舗スタッフ", "アパレル 販売", "接客 スタッフ"]
  },
  warehouse: {
    roleRe: /warehouse|logistic|picker|delivery|\bdriver\b|倉庫|物流|軽作業|配送/i,
    title: /warehouse|logistic|picker|picking|packing|delivery|driver|courier|fulfil|forklift|倉庫|物流|軽作業|仕分|配送|ピッキング|梱包|フォークリフト/i,
    exclude: V22_NONSERVICE_EXCLUDE,
    en: ["warehouse", "logistics", "delivery"],
    jp: ["倉庫 軽作業", "仕分け", "ピッキング", "物流スタッフ", "梱包", "配送 ドライバー"]
  },
  cleaning: {
    roleRe: /clean|janitor|housekeep|清掃|掃除/i,
    title: /clean|janitor|housekeep|custodian|sanitation|清掃|掃除|ハウスキーピング|美装/i,
    exclude: V22_NONSERVICE_EXCLUDE,
    en: ["cleaning", "housekeeping"],
    jp: ["清掃スタッフ", "ビル清掃", "客室清掃", "ハウスキーピング", "清掃 短時間"]
  },
  teacher: {
    roleRe: /teacher|eikaiwa|\balt\b|instructor|tutor|英会話|講師|教師/i,
    title: /teacher|instructor|tutor|eikaiwa|\bALT\b|lecturer|educator|english|英会話|講師|教師|先生|英語|インストラクター/i,
    exclude: null,
    en: ["english teacher", "teacher", "instructor"],
    jp: ["英会話 講師", "英語講師", "ALT 英語", "外国人講師", "英語 インストラクター"]
  },
  caregiver: {
    roleRe: /care ?giver|caregiv|care worker|nurse|nursing|介護|看護/i,
    title: /care ?giver|caregiv|care worker|nurse|nursing|helper|介護|看護|ヘルパー|ケアスタッフ/i,
    exclude: null,
    en: ["caregiver", "nurse", "care worker"],
    jp: ["介護スタッフ", "介護職員", "看護助手", "ヘルパー", "デイサービス スタッフ"]
  },
  engineer: {
    roleRe: /software|developer|engineer|programmer|devops|data analyst|エンジニア/i,
    title: /engineer|developer|programmer|software|devops|\bsre\b|backend|frontend|full.?stack|data|machine learning|\bqa\b|エンジニア|開発|プログラマ/i,
    exclude: null,
    en: ["software engineer", "developer"],
    jp: ["ソフトウェアエンジニア", "システムエンジニア", "Webエンジニア", "バックエンドエンジニア"]
  },
  office: {
    roleRe: /office|admin|clerk|secretary|receptionist|事務|アシスタント/i,
    title: /office|admin|assistant|clerk|secretary|receptionist|data entry|coordinator|operations|事務|アシスタント|受付|秘書|総務/i,
    exclude: null,
    en: ["administrative assistant", "office"],
    jp: ["一般事務", "事務 アシスタント", "英語 事務", "受付", "データ入力"]
  }
};
const V22_GENERIC_WORDS = /^(senior|junior|lead|staff|manager|specialist|assistant|associate|coordinator|officer|executive|part|time|full|japan|the|and|for|jobs|job|work)$/i;

/** Relevance profile for one role label (family match, else token match). null = no role chosen. */
function v22RoleProfile(role) {
  const r = String(role || "").trim();
  if (!r || r === "jobs in Japan") return null;
  for (const [id, f] of Object.entries(V22_FAMILIES)) {
    if (f.roleRe.test(r)) return { id, role: r, title: f.title, exclude: f.exclude, en: f.en, jp: f.jp, custom: false };
  }
  const tokens = r.toLowerCase().split(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/).filter(t => t.length >= 3 && !V22_GENERIC_WORDS.test(t));
  if (!tokens.length) return null;
  const re = new RegExp(tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "i");
  return { id: "custom", role: r, title: re, exclude: null, en: [r], jp: [], custom: true };
}

/**
 * 2 = title matches the selected role; 1 = job-board result whose description matches;
 * 0 = unrelated. ATS / remote feeds need a title match (tier 2).
 */
function v22RelevanceTier(job, profiles, isBoard) {
  if (!profiles || !profiles.length) return 2; // no role chosen → nothing to filter on
  const title = String(job.title || ""), desc = String(job.description || "");
  let best = 0;
  for (const p of profiles) {
    if (p.kind === "pro") {
      // Professional / executive: role fit + industry fit (a shared word like "Director" is NOT enough)
      const company = String(job.company || "");
      const indFit = !p.indRe ? true : (p.indRe.test(title) || (p.indCo && p.indCo.test(company)) || v22CountMatches(p.indRe, desc) >= 3);
      const roleT = p.roleFit.test(title);
      let t = 0;
      if (roleT && indFit) t = 3;
      else if (p.indRe && indFit && (V22_SENIOR_TITLE.test(title) || (p.fnRe && p.fnRe.test(title)))) t = 2;
      else if (roleT) t = 1; // transferable leadership role in another industry
      best = Math.max(best, t);
      continue;
    }
    if (p.exclude && p.exclude.test(title)) continue;
    if (p.title.test(title)) return 2;
    if (isBoard && (desc || job.company) && p.title.test(desc + " " + String(job.company || ""))) best = Math.max(best, 1);
    if (p.custom && !isBoard) {
      try {
        if (typeof jobMatchesSelectedRole === "function" && roleDomain(p.role) !== "other" && jobMatchesSelectedRole(job, p.role)) best = Math.max(best, 1);
      } catch (_) {}
    }
  }
  return best;
}

/* ============================================================
   V22.4.0 — Profile intelligence (professional / executive mode)
   Detects industry + seniority from the resume, then matches jobs on
   ROLE + INDUSTRY (not just a shared word like "Director").
   ============================================================ */
const V22_INDUSTRIES = {
  travel: {
    en: "Travel, Tourism & Hospitality", jp: "旅行・観光・ホテル", q: ["travel", "tourism", "hospitality"], qjp: ["旅行", "観光", "インバウンド"],
    re: /\btravel|tourism|\btours?\b|\bota\b|inbound|itinerar|airline|aviation|airport|cruise|resort|hotel|hospitality|ryokan|\bmice\b|destination|vacation|旅行|観光|ホテル|宿泊|航空|インバウンド|トラベル|ツアー/i,
    co: /airbnb|expedia|booking\.com|agoda|trip\.com|tripadvisor|klook|getyourguide|viator|skyscanner|rakuten travel|楽天トラベル|jalan|じゃらん|ikyu|一休|\bjtb\b|エイチ・アイ・エス|^h\.?i\.?s\.?(\b|$)|kintetsu|近畿日本ツーリスト|日本旅行|\bana\b|\bjal\b|全日空|日本航空|hoshino|星野リゾート|marriott|hilton|hyatt|\bihg\b|accor|four seasons|kayak|trivago|hopper|amadeus|sabre|travelport|ctrip|soho house|peninsula/i
  },
  tech: { en: "Technology & Software", jp: "IT・ソフトウェア", q: ["software", "SaaS", "technology"], qjp: ["IT", "ソフトウェア"],
    re: /software|\bsaas\b|\bcloud\b|\bai\b|artificial intelligence|cyber|semiconductor|developer platform|ソフトウェア|クラウド|情報システム|システム開発/i },
  ecommerce: { en: "E-commerce & Retail", jp: "EC・小売", q: ["e-commerce", "retail", "marketplace"], qjp: ["EC", "小売"],
    re: /e-?commerce|marketplace|\bretail|consumer goods|\bd2c\b|通販|小売|ＥＣ|ネット販売/i },
  finance: { en: "Finance & Insurance", jp: "金融・保険", q: ["finance", "banking", "insurance"], qjp: ["金融", "保険"],
    re: /\bbank|banking|fintech|insurance|asset management|investment|securities|wealth|payments?\b|銀行|金融|保険|証券|決済/i },
  healthcare: { en: "Healthcare & Pharma", jp: "医療・製薬", q: ["healthcare", "pharma", "medical"], qjp: ["医療", "製薬"],
    re: /healthcare|medical|pharma|biotech|clinical|hospital|医療|製薬|ヘルスケア|病院/i },
  marketing: { en: "Marketing, Media & Advertising", jp: "マーケ・広告", q: ["marketing", "advertising", "media"], qjp: ["マーケティング", "広告"],
    re: /marketing|advertis|\bmedia\b|\bpr\b|public relations|広告|マーケティング|広報/i },
  education: { en: "Education & Training", jp: "教育", q: ["education", "training"], qjp: ["教育"],
    re: /education|\bschool|university|edtech|curriculum|教育|学校|大学/i },
  logistics: { en: "Logistics & Supply Chain", jp: "物流", q: ["logistics", "supply chain"], qjp: ["物流"],
    re: /logistic|supply chain|freight|shipping|warehouse|3pl|物流|倉庫|貨物/i },
  manufacturing: { en: "Manufacturing & Automotive", jp: "製造・自動車", q: ["manufacturing", "automotive"], qjp: ["製造", "自動車"],
    re: /manufactur|automotive|industrial|machinery|製造|自動車|機械/i },
  consulting: { en: "Consulting & Advisory", jp: "コンサル", q: ["consulting", "advisory"], qjp: ["コンサルタント"],
    re: /consult|advisory|strategy firm|コンサル/i },
  realestate: { en: "Real Estate", jp: "不動産", q: ["real estate", "property"], qjp: ["不動産"],
    re: /real estate|\bproperty\b|leasing|不動産/i },
  fnb: { en: "Food & Beverage", jp: "飲食・フード", q: ["restaurant", "food and beverage"], qjp: ["飲食"],
    re: /restaurant|food service|food and beverage|\bf&b\b|beverage|飲食|フード|外食/i }
};

const V22_EXEC_TITLE = /director|head of|\bhead\b|chief|\bvp\b|vice president|president|general manager|managing|country|executive|\bmanager\b|\blead\b|部長|責任者|統括|本部長|代表|取締役|マネージャー/i;
const V22_SENIOR_TITLE = /manager|head|lead|director|principal|senior|chief|\bvp\b|president|supervisor|責任者|マネージャー|部長|リーダー|統括/i;
const V22_FN_TERMS = [
  [/operation|オペレーション|運営/i, "operations|オペレーション|運営"],
  [/business development|\bbd\b|alliance|partnership|事業開発|アライアンス/i, "business development|\\bbd\\b|partner|alliance|事業開発|アライアンス|提携"],
  [/sales|営業/i, "sales|営業"],
  [/marketing|マーケ/i, "marketing|マーケ"],
  [/product|プロダクト/i, "product|プロダクト"],
  [/customer|support|サポート/i, "customer|support|サポート|顧客"],
  [/finance|財務/i, "finance|財務|経理"],
  [/hr|people|人事/i, "\\bhr\\b|people|talent|人事"]
];
const V22_ROLE_JP = [[/country manager/i, "カントリーマネージャー"], [/operations director/i, "オペレーション ディレクター"], [/general manager/i, "ゼネラルマネージャー"], [/director/i, "ディレクター"], [/head of/i, "責任者"], [/business development/i, "事業開発"], [/manager/i, "マネージャー"]];

function v22CountMatches(re, text) {
  if (!re || !text) return 0;
  const m = String(text).match(new RegExp(re.source, "gi"));
  return m ? m.length : 0;
}

/** Industries inferred from resume text + profile fields (unless the user has overridden them). */
function v22DetectIndustries() {
  const score = {};
  const add = (id, n) => { score[id] = (score[id] || 0) + n; };
  const cv = String(STATE.cvText || "");
  const explicit = [].concat(STATE.onboarding?.desiredIndustries || [], STATE.onboarding?.desiredIndustry || [], STATE.targetJobs?.industries || [], STATE.masterProfile?.preferredIndustries || []).map(x => String(x || "")).filter(Boolean);
  const fields = [].concat(STATE.dna?.archetype?.en || "", STATE.targetDNA?.currentIdentity || "", STATE.targetDNA?.targetIdentity || "", STATE.profile?.skills || [], STATE.masterProfile?.preferredRoles || [], STATE.targetJobs?.titles || [], STATE.onboarding?.desiredRole || "").join(" \n ");
  for (const [id, ind] of Object.entries(V22_INDUSTRIES)) {
    add(id, v22CountMatches(ind.re, cv));
    add(id, 4 * v22CountMatches(ind.re, fields));
    explicit.forEach(e => { if (ind.re.test(e) || e.toLowerCase().includes(id)) add(id, 10); });
  }
  const ranked = Object.entries(score).filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return [];
  const top = ranked[0][1];
  return ranked.filter(([, n]) => n >= Math.max(4, top * 0.5)).slice(0, 2).map(([id]) => id);
}
/** Industries in use: the user's override (chips) or the detected ones. */
function v22Industries() {
  const sel = Array.isArray(STATE._indSel) ? STATE._indSel : v22DetectIndustries();
  return sel.filter(id => V22_INDUSTRIES[id]);
}

/** Professional / executive mode: resume present, not a part-time search, and senior or non-service targets. */
function v22IsProMode() {
  if (!(STATE.cvText || STATE.cvFileMeta)) return false;
  const wts = STATE.onboarding?.workTypes || [];
  let tfType = ""; try { tfType = typeof v22tf === "function" ? v22tf().type : ""; } catch (_) {}
  if ((wts.includes("part") && !wts.includes("full")) || tfType === "part") return false;
  const titles = [...(STATE.targetJobs?.titles || []), STATE.onboarding?.desiredRole].filter(Boolean);
  if (titles.some(t => V22_EXEC_TITLE.test(t))) return true;
  const yrs = Number(STATE.profile?.yrs) || 0;
  const allService = titles.length > 0 && titles.every(t => { const p = v22RoleProfile(t); return p && !p.custom; });
  return yrs >= 8 && !allService;
}

/** Title-level "role fit" regex for one target title (e.g. Country Manager → country manager / GM / MD / regional head). */
function v22RoleFitRe(title) {
  const t = String(title || "").toLowerCase();
  if (!t.trim()) return null;
  const parts = [];
  if (/country/.test(t)) parts.push("country (manager|head|director|lead|representative)", "general manager", "managing director", "regional (director|manager|head)", "head of");
  if (/director|head|chief|\bvp\b|president/.test(t)) parts.push("director", "head of", "\\bvp\\b", "vice president", "chief", "president", "general manager", "managing director", "部長", "本部長", "事業部長", "統括", "代表", "取締役", "執行役員");
  if (!/country/.test(t) && !/director|head|chief|\bvp\b|president/.test(t) && /manager|lead|supervisor/.test(t)) parts.push("manager", "\\blead\\b", "マネージャー", "責任者", "リーダー");
  const stop = /^(country|director|head|chief|manager|lead|operations|executive|management|senior|junior)$/;
  t.split(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/).filter(x => x.length >= 3 && !V22_GENERIC_WORDS.test(x) && !stop.test(x)).forEach(x => parts.push(x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  return parts.length ? parts.join("|") : null;
}

/** The professional search profile used for fetching, matching and the UI. */
function v22ProProfile() {
  const all = [...new Set([...(STATE.targetJobs?.titles || []), STATE.onboarding?.desiredRole].map(x => String(x || "").trim()).filter(Boolean))];
  const picked = STATE._jobRole && all.includes(STATE._jobRole) ? [STATE._jobRole] : all;
  const roles = picked.slice(0, 4);
  const soft = [...new Set((STATE.masterProfile?.preferredRoles || []).map(x => String(x || "").trim()).filter(Boolean))].filter(r => !all.includes(r)).slice(0, 3);
  const fitSrc = roles.map(v22RoleFitRe).filter(Boolean).join("|");
  const roleFit = new RegExp(fitSrc || "$^", "i");
  const industries = v22Industries();
  const defs = industries.map(id => V22_INDUSTRIES[id]);
  const indRe = defs.length ? new RegExp(defs.map(d => d.re.source).join("|"), "i") : null;
  const coSrc = defs.filter(d => d.co).map(d => d.co.source).join("|");
  const indCo = coSrc ? new RegExp(coSrc, "i") : null;
  const fnText = [...roles, ...soft].join(" ");
  const fnSrc = V22_FN_TERMS.filter(([re]) => re.test(fnText)).map(([, src]) => src).join("|");
  const fnRe = fnSrc ? new RegExp(fnSrc, "i") : null;
  return { kind: "pro", id: "pro", role: roles[0] || "", roles, soft, industries, title: roleFit, roleFit, indRe, indCo, fnRe, exclude: null, custom: false, en: [], jp: [] };
}

/** Search queries for the professional profile: role × industry, English + Japanese. */
function v22ProQueries(p) {
  const defs = (p.industries || []).map(id => V22_INDUSTRIES[id]).filter(Boolean);
  const en = [], jp = [];
  const roles = (p.roles || []).slice(0, 3);
  if (defs.length) {
    defs.slice(0, 2).forEach(d => roles.forEach(r => en.push(`${r} ${d.q[0]}`)));
    (p.soft || []).slice(0, 2).forEach(r => en.push(defs.some(d => d.re.test(r)) ? r : `${r} ${defs[0].q[0]}`));
    defs.slice(0, 2).forEach(d => en.push(`head ${d.q[0]} Japan`));
  } else {
    roles.forEach(r => en.push(r));
    (p.soft || []).forEach(r => en.push(r));
  }
  const jpRole = r => { for (const [re, jpw] of V22_ROLE_JP) if (re.test(r)) return jpw; return ""; };
  defs.slice(0, 2).forEach(d => roles.forEach(r => { const j = jpRole(r); if (j) jp.push(`${j} ${d.qjp[0]}`); }));
  defs.slice(0, 2).forEach(d => { jp.push(`${d.qjp[0]} 事業部長`); jp.push(`${d.qjp[0]} マネージャー`); });
  if (!defs.length) roles.forEach(r => { const j = jpRole(r); if (j) jp.push(j); });
  const uniq = a => [...new Set(a.map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean))];
  return { en: uniq(en).slice(0, 8), jp: uniq(jp).slice(0, 4) };
}

/** Profiles used for relevance: professional profile, or one profile per selected service/entry role. */
function v22ActiveProfiles() {
  if (v22IsProMode()) return [v22ProProfile()];
  return v22SelectedRoles().map(v22RoleProfile).filter(Boolean);
}

const V22_EMPLOYERS = {
  travel: ["HIS", "JTB", "Klook", "Tripadvisor", "Expedia", "Booking.com", "Agoda", "Trip.com", "Rakuten Travel", "Airbnb", "Skyscanner", "GetYourGuide", "Viator", "Kintetsu International", "ANA", "JAL", "Hoshino Resorts", "Marriott", "Hilton", "Hyatt", "IHG", "Accor"],
  tech: ["Google", "Amazon", "Microsoft", "Salesforce", "Rakuten", "Mercari", "LINE Yahoo", "SmartNews", "Indeed"],
  finance: ["Goldman Sachs", "JPMorgan", "Morgan Stanley", "Citi", "Rakuten Group", "SBI", "PayPay", "Stripe"],
  ecommerce: ["Amazon Japan", "Rakuten", "Mercari", "ZOZO", "Shopify", "Uniqlo"],
  healthcare: ["Pfizer", "Novartis", "Takeda", "Johnson & Johnson", "Roche", "MSD"]
};

/** Roles currently selected by the user (active role first). */
function v22SelectedRoles() {
  const out = [];
  try { const a = typeof getActiveRole === "function" ? getActiveRole() : ""; if (a) out.push(a); } catch (_) {}
  try { (typeof getSearchRoles === "function" ? getSearchRoles() : []).forEach(r => { if (r && !out.includes(r)) out.push(r); }); } catch (_) {}
  return out.filter(r => r && r !== "jobs in Japan");
}
/**
 * Display-time safety net: whatever is stored (older versions, other code paths),
 * only jobs that really match the selected role(s) are ever shown. Templates / seeds are never listed.
 */
function v22VisibleOpenings(list) {
  const profs = v22ActiveProfiles();
  const pro = profs.length && profs[0].kind === "pro";
  return (list || []).filter(j => {
    if (!j || !j.title || j.isTemplate || j.source === "Seed" || j.source === "Search link") return false;
    if (!profs.length) return true;
    const board = /バイトル|baitoru|indeed|apify/i.test(String(j.source || ""));
    return v22RelevanceTier(j, profs, board) >= (pro ? 2 : (board ? 1 : 2));
  });
}
/** Professional mode only: leadership roles in Japan whose INDUSTRY differs (shown collapsed, clearly labelled). */
function v22TransferOpenings(list) {
  const profs = v22ActiveProfiles();
  if (!profs.length || profs[0].kind !== "pro") return [];
  return (list || []).filter(j => j && j.title && !j.isTemplate && j.region === "japan" && v22RelevanceTier(j, profs, false) === 1).slice(0, 15);
}

/** Build the JP keyword list (multi-variant) for role+workType+location. */
function buildJpKeywords(role, workType, location) {
  let base = [];
  try {
    if (typeof generateJpKeywords === "function") {
      const gen = generateJpKeywords(role, workType === "part" ? "part" : "full", location);
      // generateJpKeywords returns an object { keywords, pairs, ... } (array also accepted)
      base = Array.isArray(gen) ? gen : (gen && gen.keywords) || [];
    }
  } catch (_) {}
  if (!Array.isArray(base)) base = [];
  base = base.map(k => (k && typeof k === "object" ? (k.jp || k.en || "") : k)).map(String).map(s => s.trim()).filter(Boolean);
  try { const pr = v22RoleProfile(role); if (pr && pr.jp.length) base = base.concat(pr.jp); } catch (_) {}
  if (!base.length && role && role !== "jobs in Japan") base = [String(role)];
  if (workType === "part") {
    let locJp = "";
    try { locJp = location && typeof locToJapanese === "function" ? locToJapanese(location) : String(location || ""); } catch (_) {}
    if (locJp) { base.push("アルバイト " + locJp); base.push("パート " + locJp); }
    else { base.push("アルバイト"); }
  }
  return [...new Set(base)];
}

/** Normalize any feed item to the internal job shape (superset of what the cards need). */
function normalizeFeedJobV22(raw, source) {
  if (!raw) return null;
  const title   = String(raw.title || raw.position || raw.job_title || "").trim();
  const company = String(raw.company || raw.company_name || raw.employer || raw.organization || "").trim();
  if (!title || !company) return null;
  const url = raw.url || raw.apply_url || raw.link || "";
  const wt = String(raw.workType || raw.work_type || "").trim().toLowerCase();
  return {
    id: "v22-" + String(source).replace(/\W+/g, "") + "-" + String(raw.id || raw.job_id || url || (company + title)).replace(/\W+/g, "").slice(0, 48) + "-" + Math.abs(hashStr(title + company + url) % 1e9),
    source,
    title: title.slice(0, 200),
    company: company.slice(0, 120),
    location: String(raw.location || raw.city || raw.area || "").trim().slice(0, 160),
    url,
    applyUrl: url,
    description: String(raw.description || raw.summary || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 1500),
    salary: raw.salary || raw.wage || "",
    workType: wt || "unknown",
    postedAt: raw.postedAt || raw.date_posted || raw.created_at || 0,
    region: "other",
    visaStatus: "unknown",
    roles: []
  };
}

/** Fetch one Apify actor (run-sync). Returns [] on failure or missing token, never throws. */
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
  } catch (_) { return []; }
  finally { clearTimeout(timer); }
}

/** Fetch connected ATS feeds for given slugs (parallel, 9 s timeout each). Never throws. */
async function fetchAtsFeeds(slugs) {
  const jobs = [];
  const pretty = s => String(s || "").replace(/[-_]+/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  await Promise.all((slugs || []).map(async ({ ats, slug }) => {
    try {
      if (ats === "greenhouse") {
        const d = await jget(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`, 9000);
        ((d && d.jobs) || []).forEach(j => jobs.push(normalizeFeedJobV22({
          id: j.id, title: j.title, company: j.company_name || pretty(slug), location: j.location?.name,
          url: j.absolute_url, description: j.content || (j.departments || []).map(x => x.name).join(" ")
        }, "Greenhouse · " + slug)));
      } else if (ats === "lever") {
        const d = await jget(`https://api.lever.co/v0/postings/${slug}?mode=json`, 9000);
        (Array.isArray(d) ? d : []).forEach(j => jobs.push(normalizeFeedJobV22({
          id: j.id, title: j.text, company: pretty(slug), location: j.categories?.location,
          url: j.hostedUrl || j.applyUrl, description: j.descriptionPlain, workType: j.categories?.commitment
        }, "Lever · " + slug)));
      } else if (ats === "ashby") {
        const d = await jget(`https://api.ashbyhq.com/posting-api/job-board/${slug}`, 9000);
        ((d && d.jobs) || []).forEach(j => jobs.push(normalizeFeedJobV22({
          id: j.id, title: j.title, company: pretty(slug), location: j.location,
          url: j.jobUrl || j.applyUrl, description: j.descriptionPlain || j.descriptionHtml
        }, "Ashby · " + slug)));
      } else if (ats === "smartrecruiters") {
        const d = await jget(`https://api.smartrecruiters.com/v1/companies/${slug}/postings`, 9000);
        ((d && d.content) || []).forEach(j => jobs.push(normalizeFeedJobV22({
          id: j.id, title: j.name, company: (j.company && j.company.name) || pretty(slug),
          location: [j.location?.city, j.location?.country].filter(Boolean).join(", "),
          url: j.ref, description: j.jobAd?.sections?.jobDescription?.text
        }, "SmartRecruiters · " + slug)));
      }
    } catch (_) {}
  }));
  return jobs.filter(Boolean);
}

/** Score a fetched job like the legacy pipeline does (so cards never show NaN). */
function v22ScoreFetchedJob(job, boost) {
  let safe = 50;
  try {
    const scored = scoreJobMatch(job, STATE.profile, STATE.targetDNA, STATE.onboarding);
    const n = (scored && typeof scored === "object" && scored.score != null) ? Number(scored.score) : (typeof scored === "number" ? scored : 50);
    safe = Number.isFinite(n) ? Math.min(98, Math.max(0, Math.round(n))) : 50;
    if (scored && typeof scored === "object") { job.matchGood = scored.good; job.matchMiss = scored.miss; job.japanReady = scored.japanReady; }
  } catch (_) {}
  safe = Math.min(98, safe + (boost || 0));
  job.matchScore = safe;
  job.fit = safe;
  return job;
}

/** True for results that came from a keyword-searched Japanese board (already relevant). */
function v22IsBoardSource(src) { return /バイトル|baitoru|indeed|apify/i.test(String(src || "")); }

/**
 * MAIN ENTRY: fetch a LARGE pool of real Japan jobs that MATCH the selected role(s).
 * Runs every source in parallel, drops unrelated jobs, returns the deduped pool.
 */
async function fetchRealJapanJobs({ role, roles, workType, location, atsSlugs = [] } = {}) {
  const token = (typeof getApifyToken === "function" ? getApifyToken() : "") || L("fj_apify_token", "") || STATE.settings?.apifyToken || "";
  const roleList = [...new Set([role, ...(Array.isArray(roles) ? roles : [])].map(r => String(r || "").trim()).filter(r => r && r !== "jobs in Japan"))].slice(0, 3);
  const pro = v22IsProMode();
  const proProfile = pro ? v22ProProfile() : null;
  const profiles = pro ? [proProfile] : roleList.map(v22RoleProfile).filter(Boolean);
  const proQ = pro ? v22ProQueries(proProfile) : null;

  // Keywords: every selected role contributes its own JP keywords (round-robin), up to 6 variants
  const perRole = roleList.length ? roleList.map(r => buildJpKeywords(r, workType, location)) : [buildJpKeywords("", workType, location)];
  const kwList = [];
  if (pro) {
    // Professional: role × industry queries in English and Japanese (no part-time words)
    [...proQ.en.slice(0, 4), ...proQ.jp.slice(0, 2)].forEach(k => { if (k && !kwList.includes(k)) kwList.push(k); });
  } else {
    for (let i = 0; kwList.length < 6 && i < 8; i++) perRole.forEach(arr => { if (arr[i] && !kwList.includes(arr[i]) && kwList.length < 6) kwList.push(arr[i]); });
  }
  if (!kwList.length) kwList.push(pro ? "manager" : "アルバイト");

  let locJp = "";
  try { locJp = location && !/^(any|overseas)$/i.test(location) && typeof locToJapanese === "function" ? locToJapanese(location) : ""; } catch (_) {}
  const baseBody = { location: locJp || "東京", country: "JP", maxItems: 60, sortBy: "date" };
  if (workType === "part" && !pro) baseBody.jobType = "part-time";

  const wantsOverseas = (typeof selectedLocations === "function" ? selectedLocations() : []).includes("Overseas");

  // --- Japan boards via Apify (primary): every actor x every keyword variant, all in parallel ---
  const actors = pro
    ? [{ id: "cloud9_ai~japan-jobs-scraper", label: "Indeed JP" }] // Baitoru is a part-time board — skipped for professional searches
    : [
        { id: "cloud9_ai~japan-jobs-scraper",   label: "Indeed JP" },
        { id: "scrapeai~baitoru-jobs-scraper",  label: "バイトル" }
      ];
  const apifyRuns = [];
  for (const a of actors) {
    for (const kw of kwList) {
      apifyRuns.push(
        fetchApifyActor(a.id, { ...baseBody, keyword: kw }, token)
          .then(items => items.map(it => {
            const j = (typeof mapApifyItem === "function" ? mapApifyItem(it, a.label) : null) || normalizeFeedJobV22(it, a.label);
            if (j) { j.region = "japan"; j._board = true; if (!j.workType || j.workType === "part") j.workType = workType === "full" ? "unknown" : (j.workType || "part"); }
            return j;
          }))
          .catch(() => [])
      );
    }
  }

  // --- ATS feeds + public remote feeds (searched with the role's English terms), in parallel ---
  const atsP = fetchAtsFeeds(atsSlugs && atsSlugs.length ? atsSlugs : defaultAtsSlugs()).catch(() => []);
  const enTerms = pro
    ? [...new Set([...proQ.en.slice(0, 3), ...proProfile.industries.flatMap(id => V22_INDUSTRIES[id].q.slice(0, 2))])].slice(0, 6)
    : [...new Set(profiles.flatMap(p => p.en || []).concat(roleList))].slice(0, 4);
  const feedsP = (async () => {
    const out = [];
    try {
      const terms = enTerms.length ? enTerms : [""];
      const reqs = [];
      terms.forEach(t => {
        reqs.push(jget("https://remotive.com/api/remote-jobs?search=" + encodeURIComponent(t), 9000).then(rem => ((rem && rem.jobs) || []).forEach(j => out.push(normalizeFeedJobV22({ id: j.id, title: j.title, company: j.company_name, location: j.candidate_required_location || "Remote", url: j.url, description: j.description, workType: j.job_type }, "Remotive")))));
        reqs.push(jget("https://jobicy.com/api/v2/remote-jobs?count=50&geo=japan&tag=" + encodeURIComponent(t), 9000).then(jb => ((jb && jb.jobs) || []).forEach(j => out.push(normalizeFeedJobV22({ id: j.id, title: j.jobTitle, company: j.companyName, location: j.jobGeo || "Remote", url: j.url, description: j.jobDescription, workType: Array.isArray(j.jobType) ? j.jobType.join(" ") : j.jobType }, "Jobicy")))));
      });
      await Promise.all(reqs);
    } catch (_) {}
    return out.filter(Boolean);
  })();

  const [apifyBatches, atsJobs, feedJobs] = await Promise.all([Promise.all(apifyRuns), atsP, feedsP]);
  const boardJobs = [];
  apifyBatches.forEach(b => boardJobs.push(...b.filter(Boolean)));

  // --- Qualify: work type, Japan eligibility, and — above all — relevance to the selected role ---
  const accept = (job, isBoard, isRemoteFeed) => {
    if (!job || !job.title) return null;
    if (!passesWorkTypeFilter(job, workType)) return null;
    const tier = v22RelevanceTier(job, profiles, isBoard);
    if (tier < (pro ? 1 : (isBoard ? 1 : 2))) return null; // ATS/remote must match by title; boards by title or description
    job._tier = tier;
    job._pro = pro;
    if (!isBoard) {
      let jp = true;
      try { jp = typeof isJapanEligibleListing === "function" ? isJapanEligibleListing(job) : (typeof isJapanListing === "function" ? isJapanListing(job) : true); } catch (_) {}
      job.region = jp ? "japan" : "overseas";
      if (!jp && !wantsOverseas && !isRemoteFeed) return null;
    }
    return job;
  };

  const all = [];
  boardJobs.forEach(j => { const q = accept(j, true, false); if (q) all.push(q); });
  atsJobs.forEach(j => { const q = accept(j, false, false); if (q) all.push(q); });
  const feedQ = feedJobs.map(j => accept(j, false, true)).filter(Boolean);
  const feedJp = feedQ.filter(j => j.region === "japan");
  const feedOther = feedQ.filter(j => j.region !== "japan");
  all.push(...feedJp);
  if (all.length < 15) all.push(...feedOther.slice(0, 15 - all.length)); // relevant remote roles only as a fallback

  // Professional mode: tier-1 (other-industry leadership) roles must be in Japan and are limited to 15
  let pool = all;
  if (pro) {
    const transfer = all.filter(j => j._tier === 1 && j.region === "japan").slice(0, 15);
    pool = all.filter(j => j._tier >= 2).concat(transfer);
  }
  pool.forEach(j => v22ScoreFetchedJob(j, (j._board ? 8 : 0) + (j._tier === 3 ? 20 : j._tier === 2 ? 10 : 0)));
  return dedupeAndRank(pool);
}

/** Normalise a company name so "株式会社ABC", "ABC Co., Ltd." and "abc" count as one company. */
function v22CompanyKey(name) {
  return String(name || "").toLowerCase()
    .replace(/株式会社|\(株\)|（株）|有限会社|合同会社/g, "")
    .replace(/\b(co\.?,?\s*ltd\.?|inc\.?|k\.k\.?|llc|corp\.?|corporation|limited)\b/g, "")
    .replace(/[\s,.\-_・]+/g, " ").trim();
}

/**
 * DEDUPE:
 *   1) remove exact (company+title+location) duplicates
 *   2) cap at 2 roles per company
 *   3) hard cap 120 items
 */
function dedupeAndRank(jobs) {
  const valid = (jobs || []).filter(j => j && j.title && j.company);
  const prio = src => {
    const s = String(src || "");
    if (/indeed/i.test(s)) return 1;
    if (/バイトル|baitoru/i.test(s)) return 2;
    if (/greenhouse|lever|ashby|smartrecruiters/i.test(s)) return 3;
    if (/remotive|jobicy/i.test(s)) return 9;
    return 5;
  };
  valid.sort((a, b) => ((b._tier || 0) - (a._tier || 0)) || (prio(a.source) - prio(b.source)) || ((b.matchScore || 0) - (a.matchScore || 0)));

  const seenKey = new Set();
  const exact = [];
  for (const j of valid) {
    const key = `${v22CompanyKey(j.company) || j.company.toLowerCase()}|${j.title.toLowerCase().trim()}|${(j.location || "").toLowerCase().trim()}`;
    if (seenKey.has(key)) continue;
    seenKey.add(key);
    exact.push(j);
  }

  const perCompany = {};
  const result = [];
  for (const j of exact) {
    const c = v22CompanyKey(j.company) || j.company.toLowerCase();
    perCompany[c] = (perCompany[c] || 0) + 1;
    if (perCompany[c] <= 2) result.push(j);
  }
  return result.slice(0, 120);
}

/**
 * Soft work-type filter: jobs with an unknown / empty work type are KEPT
 * (fixes the empty part-time feed). Only explicitly mismatched jobs are dropped.
 */
function passesWorkTypeFilter(job, wanted) {
  if (!wanted || wanted === "any") return true;
  const jt = String((job && (job.workType || job.type)) || "").toLowerCase().trim();
  if (!jt || jt === "unknown" || jt === "n/a") return true; // unknown type → keep
  if (jt === "other") return wanted === "part";             // contract / intern: allowed for part-time seekers only
  if (wanted === "part") return /part|バイト|パート|アルバイト|casual|hourly/.test(jt);
  if (wanted === "full") return /full|正社員|fulltime|full-time|permanent/.test(jt);
  return true;
}

/** Fetch + publish the real-jobs pool. Used by resume upload, no-resume fast path and the Refresh button. */
let _v22LoadPromise = null;
async function loadJobsAfterSetup(opts = {}) {
  if (_v22LoadPromise) return _v22LoadPromise;
  const navigate = opts.navigate !== false;
  _v22LoadPromise = (async () => {
    const o = STATE.onboarding || {};
    let role = "";
    try { role = (typeof getActiveRole === "function" && getActiveRole()) || ""; } catch (_) {}
    if (!role || role === "jobs in Japan") role = (o.desiredRoles && o.desiredRoles[0]) || o.desiredRole || "";
    const wts = Array.isArray(o.workTypes) ? o.workTypes : [];
    let workType = wts.length === 1 ? wts[0] : (o.workType && o.workType !== "any" ? o.workType : "any");
    try { if (workType === "any" && typeof v22tf === "function" && v22tf().type === "part") workType = "part"; } catch (_) {}
    if (workType !== "part" && workType !== "full") workType = "any";
    if (v22IsProMode()) workType = "full";
    const location = ((typeof selectedLocations === "function" ? selectedLocations() : []).find(l => l && !/^(any|overseas)$/i.test(l))) || o.location || "";

    STATE._liveBusy = true;
    if (navigate) { STATE.view = "jobs"; STATE._jobsSection = "apply"; }
    render();
    say(tx("Fetching real Japan openings…", "日本の求人を取得中…"), 0);

    let jobs = [];
    try {
      let roles = [];
      try { roles = typeof getSearchRoles === "function" ? getSearchRoles() : []; } catch (_) {}
      jobs = await fetchRealJapanJobs({ role, roles, workType, location, atsSlugs: STATE.atsSlugs || defaultAtsSlugs() });
      if (!jobs.length && typeof recommendLiveOpenings === "function") {
        try {
          // legacy fallback — but ONLY keep jobs that really match the selected role
          const profs = v22ActiveProfiles();
          jobs = ((await recommendLiveOpenings()) || []).filter(j => v22RelevanceTier(j, profs, false) >= 2);
        } catch (_) {}
      }
    } catch (e) {
      console.warn("loadJobsAfterSetup", e);
    }

    STATE._lastLiveOpenings = jobs;
    STATE._lastLiveOpeningsAt = Date.now();
    STATE._apifyJobs = jobs.filter(j => v22IsBoardSource(j.source));
    STATE._liveBusy = false;
    persist();

    if (navigate) { STATE.view = "jobs"; STATE._jobsSection = "apply"; }
    render();

    if (!jobs.length) {
      say(tx("No live openings right now — showing board search links instead.",
             "現在ライブ求人がありません — 検索リンクを表示します。"), 0);
    } else {
      say(tx(`${jobs.length} live openings loaded.`,
             `${jobs.length}件のライブ求人を読み込みました。`), 1);
    }
    return jobs;
  })();
  try { return await _v22LoadPromise; }
  finally { _v22LoadPromise = null; STATE._liveBusy = false; }
}

/** ATS slug list: the spec's seed list plus every board the app already tracks. */
function defaultAtsSlugs() {
  const list = [
    { ats: "greenhouse", slug: "rakuten" },
    { ats: "greenhouse", slug: "mercari" },
    { ats: "greenhouse", slug: "smartnews" },
    { ats: "lever",      slug: "line" },
    { ats: "lever",      slug: "indeed" },
    { ats: "ashby",      slug: "notion" }
  ];
  try { (V20_GH_BOARDS || []).forEach(s => list.push({ ats: "greenhouse", slug: s })); } catch (_) {}
  try { (V20_LEVER || []).forEach(s => list.push({ ats: "lever", slug: s })); } catch (_) {}
  try { (V20_ASHBY || []).forEach(s => list.push({ ats: "ashby", slug: s })); } catch (_) {}
  try { (V20_SMARTREC || []).forEach(s => list.push({ ats: "smartrecruiters", slug: s })); } catch (_) {}
  // Role-specific employers with public ATS boards (best effort — unknown slugs fail silently)
  try {
    const profs = (typeof v22SelectedRoles === "function" ? v22SelectedRoles() : []).map(v22RoleProfile).filter(Boolean);
    if (profs.some(p => p.id === "travel" || p.id === "hotel")) {
      ["klook", "getyourguide", "tripadvisor", "skyscanner", "airbnb", "viator", "tiqets", "hopper", "fareharbor", "tourradar", "vacasa", "sonder"].forEach(sl => list.push({ ats: "greenhouse", slug: sl }));
    }
  } catch (_) {}
  const seen = new Set();
  return list.filter(x => { const k = x.ats + ":" + x.slug; if (seen.has(k)) return false; seen.add(k); return true; });
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeAttr(s) { return escapeHtml(s); }

/* ============================================================
   V22.4.0 — Professional-mode UI blocks
   ============================================================ */
function v22ProfileSummary() {
  if (!v22IsProMode()) return "";
  const prof = v22ProProfile();
  const inds = prof.industries;
  const rest = Object.keys(V22_INDUSTRIES).filter(id => !inds.includes(id));
  const label = id => tx(V22_INDUSTRIES[id].en, V22_INDUSTRIES[id].jp);
  return `<div class="card" style="margin:8px 0;padding:10px;border:1px solid rgba(245,180,0,.35)">
    <div style="font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--ac)">${tx("YOUR SEARCH PROFILE · PROFESSIONAL", "検索プロフィール・プロフェッショナル")}</div>
    <p class="sub" style="margin:4px 0">${tx("Jobs must match your role AND industry — a shared word like “Director” is not enough.", "職種と業界の両方に一致する求人のみ表示します（「ディレクター」だけでは不十分）。")}</p>
    <div class="sub" style="margin:6px 0 4px">${tx("Industry (detected from your resume — tap to remove)", "業界（履歴書から検出・タップで削除）")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">
      ${inds.map(id => `<button type="button" class="chip on" data-ind-toggle="${id}">${esc(label(id))} ✕</button>`).join("")}
      ${rest.length ? `<select data-ind-add style="padding:6px 10px;border-radius:999px;border:1px solid var(--line,#2b3a55);background:transparent;color:inherit;font-size:13px">
        <option value="">＋ ${tx("Add industry", "業界を追加")}</option>
        ${rest.map(id => `<option value="${id}">${esc(label(id))}</option>`).join("")}
      </select>` : ""}
    </div>
    ${inds.length ? "" : `<p class="sub" style="margin:6px 0 0">${tx("No industry detected — matching on role only. Add one to sharpen results.", "業界が検出されませんでした（職種のみで照合）。業界を追加すると精度が上がります。")}</p>`}
  </div>`;
}

function v22TransferBlock() {
  const list = v22TransferOpenings(STATE._lastLiveOpenings || []);
  if (!list.length) return "";
  return `<details style="margin-top:12px">
    <summary style="font-size:13px;font-weight:800;cursor:pointer">↗ ${tx(`Leadership roles in other industries (${list.length}) — transferable`, `他業界のリーダー職（${list.length}件）— 転用可能`)}</summary>
    <p class="sub" style="margin:6px 0">${tx("Same seniority, different industry. Shown separately so they never mix with your industry matches.", "同じ役職レベルで業界が異なる求人です。業界一致の求人とは分けて表示します。")}</p>
    ${list.map(renderOpeningCard).join("")}
  </details>`;
}

function v22MarketSearch() {
  if (!v22IsProMode()) return "";
  const prof = v22ProProfile();
  const q = v22ProQueries(prof);
  const all = [...q.en, ...q.jp];
  if (!all.length) return "";
  const sel = Math.min(Math.max(Number(STATE._qSel) || 0, 0), all.length - 1);
  const query = all[sel];
  const e = encodeURIComponent;
  const boards = [
    { name: "Google Jobs", url: `https://www.google.com/search?q=${e(query + " Japan")}&ibp=htl;jobs` },
    { name: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${e(query)}&location=${e("Japan")}` },
    { name: "Indeed Japan", url: `https://jp.indeed.com/jobs?q=${e(query)}&l=${e("日本")}` },
    { name: "GaijinPot", url: `https://jobs.gaijinpot.com/en/job?keywords=${e(query)}` },
    { name: "CareerCross", url: `https://www.careercross.com/en/job-search?keywords=${e(query)}` },
    { name: "Daijob", url: `https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=${e(query)}` },
    { name: "Jobs in Japan", url: `https://jobsinjapan.com/?s=${e(query)}` }
  ];
  const agencies = [
    ["JAC Recruitment", "jac-recruitment.jp"], ["Robert Walters", "robertwalters.co.jp"], ["Michael Page", "michaelpage.co.jp"],
    ["Hays", "hays.co.jp"], ["Randstad", "randstad.co.jp"], ["en Japan", "en-japan.com"]
  ].map(([name, dom]) => ({ name, url: `https://www.google.com/search?q=${e(query)}+site%3A${dom}` }));
  const link = b => `<a class="chip board-chip" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(b.name)}</a>`;
  return `<div class="card" style="margin-top:12px;padding:12px">
    <div style="font-size:14px;font-weight:800">🔎 ${tx("Search the whole market — one tap", "市場全体を検索 — ワンタップ")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx("These searches are built from your role + industry. Pick one, then open it on the sites below. Found a job? Paste its link under “Add a job by link” — the app scores it and prepares your CV note.", "職種＋業界から作成した検索です。1つ選び、下のサイトで開いてください。見つけた求人は「リンクから追加」に貼り付けると、スコア表示と応募文の準備ができます。")}</p>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${all.map((x, i) => `<button type="button" class="chip ${i === sel ? "on" : ""}" data-qsel="${i}">${esc(x)}</button>`).join("")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${boards.map(link).join("")}</div>
    <div class="sub" style="margin:10px 0 4px;font-weight:700">${tx("Executive recruiters (search on their site)", "エグゼクティブ向けエージェント（各社サイト内検索）")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${agencies.map(link).join("")}</div>
  </div>`;
}

function v22EmployerDirectory() {
  if (!v22IsProMode()) return "";
  const names = [];
  v22Industries().forEach(id => (V22_EMPLOYERS[id] || []).forEach(n => { if (!names.includes(n)) names.push(n); }));
  if (!names.length) return "";
  const e = encodeURIComponent;
  return `<details class="card" style="margin-top:10px;padding:12px">
    <summary style="font-size:13px;font-weight:800;cursor:pointer">🏢 ${tx(`Approach employers directly (${names.length})`, `企業に直接アプローチ（${names.length}社）`)}</summary>
    <p class="sub" style="margin:6px 0 8px">${tx("Senior roles are often filled by direct approach. Each chip searches that company’s Japan careers page.", "上位職は直接アプローチで決まることも多いです。各チップでその企業の日本の採用ページを検索します。")}</p>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${names.map(n => `<a class="chip board-chip" href="https://www.google.com/search?q=${e(n + " careers Japan")}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(n)}</a>`).join("")}</div>
  </details>`;
}

/** Live openings block: header "N jobs · M companies" + the full deduped pool (no cap below 120). */
function renderLiveOpenings(list) {
  const jobs = Array.isArray(list) ? list : (STATE._lastLiveOpenings || []);
  const companies = [...new Set(jobs.map(j => v22CompanyKey(j.company) || String(j.company || "").toLowerCase()))];
  const hasToken = typeof getApifyToken === "function" && !!getApifyToken();
  let roleLabel = "";
  const proMode = v22IsProMode();
  try { roleLabel = (typeof getActiveRole === "function" && getActiveRole()) || ""; if (roleLabel === "jobs in Japan") roleLabel = ""; } catch (_) {}
  if (proMode) { try { const pp = v22ProProfile(); roleLabel = [pp.roles[0], pp.industries[0] ? V22_INDUSTRIES[pp.industries[0]].q[0] : ""].filter(Boolean).join(" · "); } catch (_) {} }
  const tip = (!hasToken || jobs.length < 10) ? `
    <div class="card" style="margin:6px 0 10px;padding:12px;border:1px dashed var(--ac,#F5B400)">
      <div style="font-weight:800;font-size:13px">💡 ${jobs.length
        ? tx(`Only ${jobs.length} real opening${jobs.length === 1 ? "" : "s"} matched${roleLabel ? " “" + roleLabel + "”" : ""} — unrelated jobs are hidden on purpose.`, `${roleLabel ? "「" + roleLabel + "」に一致する" : "一致する"}実際の求人は${jobs.length}件のみ — 無関係な求人は意図的に非表示です。`)
        : tx("No real openings matched your selection from the free feeds.", "無料フィードでは選択条件に合う求人が見つかりませんでした。")}</div>
      <p class="sub" style="margin:6px 0 0">${proMode ? tx("Free public feeds carry few senior roles for Japan. Use “Search the whole market” below — it opens Google Jobs, LinkedIn, Indeed and recruiter sites with your role + industry already typed in." + (hasToken ? "" : " Adding an Apify token (Tools → Apify) also pulls Indeed Japan listings into this list."), "無料の公開フィードには日本の上位職がほとんどありません。下の「市場全体を検索」から、職種＋業界を入力済みのGoogle求人・LinkedIn・Indeed・エージェントを開けます。" + (hasToken ? "" : "Apifyトークン（ツール→Apify）を追加するとIndeed Japanの求人もこの一覧に表示されます。")) : hasToken
        ? tx("Try another keyword/role, or open the Japanese boards below (keywords pre-filled).", "別の職種を試すか、下の日本の求人サイトを開いてください（キーワード入力済み）。")
        : tx("For many more real listings, add a free Apify token in Tools → Apify. That turns on Indeed JP and Baitoru searches with role-specific Japanese keywords (the free public feeds rarely carry Japan service / travel jobs).", "もっと多くの実際の求人を表示するには、ツール→Apifyで無料トークンを追加してください。職種別の日本語キーワードでIndeed JP・バイトルを検索します（無料の公開フィードには日本のサービス・旅行系求人が少ないため）。")}</p>
      <button type="button" class="btn secondary sm" data-open-apify-settings style="margin-top:8px">⚙ ${tx("Open Apify settings", "Apify設定を開く")}</button>
    </div>` : "";
  return `
    <div class="rec-tier-head" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0 6px">
      <span style="font-size:14px;font-weight:800">🎯 ${tx("Live openings", "ライブ求人")}${roleLabel ? " · " + esc(roleLabel) : ""}</span>
      <span class="muted sub">${jobs.length} ${tx("jobs", "件")} · ${companies.length} ${tx("companies", "社")} · v${APP_VERSION}</span>
    </div>
    ${tip}
    ${jobs.map(renderOpeningCard).join("")}`;
}

function buildTargetDNA(ana) {
  const o = STATE.onboarding || {};
  const role = (o.desiredRole || "").trim() || "Target Role";
  const industry = o.desiredIndustry || "";
  const current = ana?.dna?.archetype
    ? (STATE.settings.lang === "jp" ? ana.dna.archetype.jp : ana.dna.archetype.en)
    : (ana?.name || "Professional");

  // Infer a more specific current identity from CV signals
  let currentIdentity = current;
  const sig = ana?.dna?.signals || {};
  const seniorArch = /executive_leader|travel_executive/i.test(ana?.dna?.archetype?.id || "");
  if (seniorArch) currentIdentity = current; // V21.0.1: keep Executive Leader / Travel Executive on the dashboard
  else if (sig.travel >= 40) currentIdentity = tx("Travel Specialist", "旅行スペシャリスト");
  else if (sig.operations >= 40) currentIdentity = tx("Operations Coordinator", "オペレーションコーディネーター");
  else if (sig.customer >= 40) currentIdentity = tx("Customer Success Associate", "カスタマーサクセス担当");
  else if (sig.sales >= 40) currentIdentity = tx("Sales Professional", "営業プロフェッショナル");
  else if (sig.management >= 40) currentIdentity = tx("Team Lead", "チームリーダー");

  const gaps = [...(ana?.missing || [])];
  if (o.japanese < 4 && /japan|tokyo|client/i.test(role + industry)) {
    if (!gaps.some(g => /N2|N3|Japanese/i.test(g))) gaps.push(tx("Japanese N2 for client-facing roles", "顧客対応には日本語N2"));
  }

  const learning = [];
  if (gaps.some(g => /Japanese|N2|N3/i.test(g))) learning.push(tx("JLPT study plan (N3→N2)", "JLPT学習計画（N3→N2）"));
  if (gaps.some(g => /Leadership|leader/i.test(g))) learning.push(tx("Lead a small project end-to-end", "小規模プロジェクトを主導"));
  if (gaps.some(g => /Product/i.test(g))) learning.push(tx("Product management fundamentals", "プロダクトマネジメント基礎"));
  if (!learning.length) learning.push(tx("Domain depth in target industry", "目標業界での専門性強化"));

  const certs = [];
  if (/travel|tourism|tour/i.test(industry + role)) certs.push("IATA / GDS basics");
  if (/project|scrum|agile/i.test(role)) certs.push("PMP or Scrum Master");
  if (/sales|crm/i.test(role)) certs.push("Salesforce Admin");
  if (o.japanese >= 1 && o.japanese < 4) certs.push("JLPT " + (JA_LABELS[Math.min(5, (o.japanese || 1) + 1)] || "N3"));

  const yearsToTransition = gaps.length >= 3 ? "2–3 years" : gaps.length >= 1 ? "6–18 months" : "Ready now";

  // Role buckets
  const immediate = [role];
  const growth = [];
  const stretch = [];
  const avoid = [];

  if (/consultant|coordinator|specialist|associate/i.test(role)) {
    growth.push(role.replace(/consultant|coordinator|specialist|associate/i, "Manager").replace(/\s+/g, " ").trim());
  } else if (/manager/i.test(role)) {
    growth.push(role);
    stretch.push(role.replace(/manager/i, "Director"));
  } else {
    growth.push("Senior " + role);
    stretch.push(role + " Lead");
  }

  if (/call.?cent|telemarket/i.test(STATE.targetJobs?.careerGoal || "")) {
    avoid.push("Call Center Agent");
  }
  if (/no coding|don't like coding|pure coding/i.test(STATE.targetJobs?.careerGoal || "")) {
    avoid.push("Pure Software Engineer");
  }
  if (!avoid.length) avoid.push("Roles far outside " + (industry || "your domain"));

  const targetMatch = Math.min(98, 50
    + (role ? 15 : 0)
    + (industry ? 10 : 0)
    + (ana?.scores?.resume || 0) * 0.15
    + (o.japanese || 0) * 3
  );

  STATE.targetDNA = {
    currentIdentity,
    targetIdentity: role,
    archetype: ana?.dna?.archetype,
    gaps: gaps.slice(0, 5),
    learning: learning.slice(0, 4),
    certifications: certs.slice(0, 3),
    timeToTransition: yearsToTransition,
    roles: {
      immediate: [...new Set(immediate)].slice(0, 4),
      growth: [...new Set(growth)].slice(0, 4),
      stretch: [...new Set(stretch)].slice(0, 3),
      avoid: [...new Set(avoid)].slice(0, 3)
    },
    targetMatch: Math.round(targetMatch),
    version: DNA_ENGINE_VERSION
  };
  return STATE.targetDNA;
}

/** V7 scoring weights */

/* ---------- Resume → Japan job recommendations (High / Medium / Low) ---------- */
/* Honest model: we do not invent vacancies. We recommend searchable role titles
   matched to the resume, each linked to real Japan job-board search pages. */

const JP_BOARD_SEARCH = [
  { id: "gaijinpot", name: "GaijinPot", q: "https://jobs.gaijinpot.com/en/job?keywords=" },
  { id: "careercross", name: "CareerCross", q: "https://www.careercross.com/en/job-search?keywords=" },
  { id: "daijob", name: "Daijob", q: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=" },
  { id: "jobsinjapan", name: "Jobs in Japan", q: "https://jobsinjapan.com/?s=" },
  { id: "linkedin", name: "LinkedIn Japan", q: "https://www.linkedin.com/jobs/search/?location=Japan&keywords=" },
  { id: "indeed", name: "Indeed Japan", q: "https://jp.indeed.com/jobs?q=" }
];

// Role catalog: keyword patterns from resume → recommended Japan-searchable titles
const ROLE_CATALOG = [
  { generic: true, keys: /\b(president|ceo|managing director|general manager|country manager|founder|co-?founder|owner|director|head of)\b|代表取締役|取締役|部長/i,
    high: ["Country Manager (Japan)", "General Manager", "Business Development Director", "Head of Japan Operations", "Managing Consultant"],
    med: ["Operations Director", "Senior Business Consultant", "Partnership Manager", "Advisor (顧問)"] },
  { generic: true, keys: /(arabic|chinese|mandarin|korean|spanish|portuguese|french|german|thai|vietnamese|indonesian|hindi|russian|turkish)\W{0,12}(native|fluent|bilingual|advanced)|(native|fluent|bilingual)\W{0,12}(arabic|chinese|mandarin|korean|spanish|portuguese|french|german|thai|vietnamese|indonesian|hindi|russian|turkish)/i,
    high: ["Overseas Market Development Manager", "Inbound Market Specialist (Foreign Language)", "Bilingual Account Manager", "Localization / Market Entry Manager"],
    med: ["Interpreter / Translator", "International Partnerships Coordinator"] },
  // High-fit patterns (strong skill overlap typical for foreigners in Japan)
  { keys: /customer success|client success|account manag|cs manager|retention/i, high: ["Customer Success Manager", "Customer Success Specialist", "Account Manager (SaaS)", "Client Success Associate", "Customer Support Lead", "Onboarding Specialist", "Technical Account Manager", "Customer Experience Manager", "Renewals Manager", "Implementation Specialist"], med: ["Sales Support Specialist", "Business Operations Coordinator", "CRM Administrator", "Support Engineer (Customer-facing)", "Partner Success Manager"], low: ["Inside Sales Representative", "Call Center Supervisor", "Office Administrator", "Reception / Front Desk", "General Affairs Assistant"] },
  { keys: /sales|business development|bd\b|account executive|hunter|closer/i, high: ["Sales Representative (English)", "Business Development Representative", "Account Executive", "Sales Manager", "Enterprise Sales", "Inside Sales (B2B)", "Channel Sales Manager", "Partnership Manager", "Key Account Manager", "SDR / BDR"], med: ["Sales Coordinator", "Pre-Sales Consultant", "Sales Operations Analyst", "Retail Store Manager", "Field Sales"], low: ["Telemarketing", "Door-to-door Sales", "Commission-only Sales", "Event Promoter", "Cashier"] },
  { keys: /marketing|content|seo|sem|social media|campaign|brand|growth marketing/i, high: ["Digital Marketing Specialist", "Content Marketing Manager", "SEO Specialist", "Social Media Manager", "Growth Marketing Manager", "Marketing Coordinator", "Performance Marketing Specialist", "Brand Manager", "Product Marketing Manager", "Email Marketing Specialist"], med: ["Marketing Assistant", "Campaign Coordinator", "Community Manager", "Copywriter (English)", "Event Marketing Coordinator"], low: ["Flyer Distribution", "Street Promoter", "Unpaid Internship Marketing", "General Office Clerk", "Data Entry"] },
  { keys: /software|developer|engineer|frontend|backend|full.?stack|react|python|java|typescript|node/i, high: ["Software Engineer", "Full Stack Developer", "Frontend Engineer", "Backend Engineer", "Mobile Engineer", "DevOps Engineer", "QA Engineer", "SRE", "Platform Engineer", "Engineering Manager"], med: ["Technical Support Engineer", "IT Support Specialist", "Systems Administrator", "Data Analyst", "Scrum Master"], low: ["Help Desk (L1 only)", "Manual Tester (no automation)", "IT Intern", "Hardware Assembly", "Cable Technician"] },
  { keys: /project manager|scrum|agile|pmo|program manager|delivery manager/i, high: ["Project Manager", "Technical Project Manager", "Agile Project Manager", "Scrum Master", "Delivery Manager", "Program Manager", "PMO Analyst", "Implementation Project Manager", "IT Project Coordinator", "Product Delivery Lead"], med: ["Business Analyst", "Operations Project Lead", "Change Manager", "Vendor Manager", "Process Improvement Specialist"], low: ["Administrative Assistant", "Meeting Scheduler only", "Document Controller", "Reception", "General Coordinator"] },
  { keys: /hospitality|hotel|guest|front desk|fnb|f&b|restaurant|concierge|resort/i, high: ["Hotel Front Desk (English)", "Guest Relations Officer", "Hotel Operations Supervisor", "Restaurant Manager", "Concierge", "Duty Manager", "Food & Beverage Supervisor", "Reservations Agent", "Guest Experience Manager", "Banquet Coordinator"], med: ["Hotel Sales Coordinator", "Housekeeping Supervisor", "Event Coordinator", "Tour Desk Staff", "Spa Reception"], low: ["Room Attendant only", "Dishwasher", "Bellhop only", "Night Auditor (no English path)", "Kitchen Helper"] },
  { keys: /travel|tour|tourism|ota|tour guide|airline|flight attendant|ticketing/i, high: ["Travel Consultant", "Tour Coordinator", "Travel Product Specialist", "Airline Ground Staff", "Ticketing Agent", "Tour Guide (English)", "OTA Operations Specialist", "Travel Sales Consultant", "Destination Specialist", "Group Tour Coordinator"], med: ["Travel Agency Staff", "Visa Support Desk", "Customer Support (Travel)", "Operations Assistant (Tourism)", "Reservation Clerk"], low: ["Luggage Handler only", "Airport Cleaner", "Unpaid Tour Assistant", "Flyer Handout", "Seasonal Event Staff only"] },
  { keys: /hr|recruit|talent|people ops|hiring|sourcer|recruiter/i, high: ["Recruiter", "Talent Acquisition Specialist", "HR Generalist", "HR Coordinator", "Technical Recruiter", "People Operations Specialist", "HR Business Partner", "Sourcing Specialist", "Recruitment Consultant", "Onboarding Specialist (HR)"], med: ["HR Assistant", "Payroll Assistant", "Training Coordinator", "Employee Relations Associate", "HRIS Administrator"], low: ["Office Receptionist only", "Filing Clerk", "Temp Dispatch Admin", "Event Staff", "Survey Caller"] },
  { keys: /finance|accounting|bookkeep|controller|fp&a|audit|tax/i, high: ["Accountant", "Financial Analyst", "FP&A Analyst", "Staff Accountant", "Accounts Payable / Receivable", "Management Accountant", "Audit Associate", "Finance Manager", "Treasury Analyst", "Tax Associate"], med: ["Bookkeeper", "Billing Specialist", "Finance Coordinator", "Credit Analyst", "Payroll Specialist"], low: ["Cash Counter", "Invoice Scanner only", "Unskilled Admin", "Reception", "Data Entry Clerk"] },
  { keys: /teacher|instructor|eikaiwa|english teacher|esl|efl|tutor|education/i, high: ["English Teacher (Eikaiwa)", "ALT / Assistant Language Teacher", "Corporate English Trainer", "IELTS / TOEFL Instructor", "Private Tutor (English)", "Curriculum Developer (English)", "Online English Teacher", "Kindergarten English Teacher", "Business English Trainer", "Academic Advisor"], med: ["Teaching Assistant", "School Administrator", "Education Coordinator", "Student Support Staff", "Test Prep Coach"], low: ["Unpaid Teaching Intern", "Babysitter only", "School Cleaner", "Cafeteria Staff", "Crossing Guard"] },
  { keys: /design|ui|ux|figma|graphic|product design|visual design/i, high: ["UI/UX Designer", "Product Designer", "Graphic Designer", "Visual Designer", "Interaction Designer", "Design System Designer", "Web Designer", "Brand Designer", "Motion Designer", "UX Researcher"], med: ["Design Intern (paid)", "Presentation Designer", "Marketing Designer", "Illustrator", "Production Designer"], low: ["Print Shop Operator", "Sign Maker only", "Unpaid Design Intern", "Photo Booth Staff", "Flyer Folder"] },
  { keys: /data|analyst|sql|tableau|power bi|analytics|business intelligence/i, high: ["Data Analyst", "Business Analyst", "BI Analyst", "Data Engineer", "Analytics Engineer", "Marketing Analyst", "Product Analyst", "Operations Analyst", "Reporting Analyst", "Insights Analyst"], med: ["Junior Data Analyst", "Excel Specialist", "Reporting Coordinator", "CRM Data Specialist", "Research Assistant"], low: ["Data Entry Clerk", "Survey Coder", "Filing", "Scanner Operator", "Reception"] },
  { keys: /operations|ops|logistics|supply chain|vendor|process improvement|warehouse/i, high: ["Operations Manager", "Operations Coordinator", "Supply Chain Coordinator", "Logistics Specialist", "Process Improvement Analyst", "Vendor Manager", "Operations Analyst", "Fulfillment Manager", "Inventory Controller", "Business Operations Manager"], med: ["Ops Assistant", "Warehouse Supervisor", "Procurement Assistant", "Shipping Coordinator", "Quality Control Staff"], low: ["Picker / Packer only", "Loader", "Janitor", "Security Guard", "Unskilled Labor"] },
  { keys: /translator|interpreter|localization|bilingual|japanese.?english/i, high: ["Translator (EN/JP)", "Interpreter", "Localization Specialist", "Bilingual Customer Support", "Bilingual Coordinator", "Localization Project Manager", "Bilingual Sales Support", "Document Translator", "Conference Interpreter", "Content Localizer"], med: ["Bilingual Admin", "Language Checker", "Subtitle Editor", "Bilingual Reception", "Language School Staff"], low: ["Unpaid Translation Intern", "Flyer Translator only", "Casual Interpreter", "Street Survey", "Event Helper"] },
  { keys: /nurse|care|caregiver|介護|healthcare|medical|clinic/i, high: ["Care Worker", "Caregiver", "Nurse (if licensed)", "Clinic Reception (English)", "Healthcare Coordinator", "Medical Interpreter", "Patient Support Staff", "Elder Care Specialist", "Home Care Worker", "Healthcare Admin"], med: ["Care Assistant", "Hospital Guide", "Medical Billing", "Pharmacy Assistant", "Health Check Staff"], low: ["Facility Cleaner", "Meal Delivery only", "Unskilled Helper", "Laundry Staff", "Driver only"] }
];

const DEFAULT_HIGH = [
  "Customer Success Specialist", "English Teacher (Eikaiwa)", "Sales Representative (English)",
  "Hotel Front Desk (English)", "Marketing Coordinator", "Recruitment Consultant",
  "Business Development Representative", "Project Coordinator", "Bilingual Customer Support",
  "Operations Coordinator", "Travel Consultant", "Account Manager"
];
const DEFAULT_MED = [
  "Office Administrator", "HR Assistant", "Sales Support", "Content Writer (English)",
  "Event Coordinator", "Data Entry Specialist", "Reception (English-friendly)",
  "Logistics Coordinator", "Junior Accountant", "IT Support Specialist",
  "Tour Desk Staff", "Community Manager"
];
const DEFAULT_LOW = [
  "General Office Clerk", "Retail Sales Associate", "Restaurant Hall Staff",
  "Warehouse Staff", "Cleaning Staff", "Security Guard",
  "Delivery Driver", "Factory Line Worker", "Call Center Agent (JP-only)",
  "Kitchen Assistant", "Parking Attendant", "Seasonal Event Staff"
];

function buildJobRecommendations() {
  const profile = STATE.profile || {};
  const skills = (profile.skills || []).join(" ");
  const cv = String(STATE.cvText || "");
  const roleHint = String(STATE.onboarding?.desiredRole || STATE.targetDNA?.targetIdentity || "");
  const blob = (skills + " " + cv + " " + roleHint).slice(0, 12000);

  const high = [];
  const med = [];
  const low = [];
  const seen = new Set();

  const add = (arr, title) => {
    const k = title.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    arr.push(title);
  };

  // V21.0.1: declared BEFORE first use (const TDZ previously threw a ReferenceError)
  // Fill from defaults only if thin, and never with entry-level roles for experienced candidates
  const yrsX = STATE.dna?.yrs || profile.yrs || 0;
  const seniorX = yrsX >= 10 || STATE.dna?.seniority === "executive" || STATE.dna?.yrs >= 15
    || /executive_leader|travel_executive/i.test(STATE.dna?.archetype?.id || "");
  // V21: aggressive junior/clerical block for senior executives
  const JUNIOR_RE = /front desk|clerk|cleaning|warehouse|factory|parking|delivery|kitchen|retail sales associate|hall staff|data entry|security guard|seasonal|reception|\bassistant\b|\bjunior\b|eikaiwa|ALT\b|office administrator|\bcoordinator\b|\bspecialist\b|\brepresentative\b|receptionist|support agent|customer support agent|entry[- ]level|intern\b|trainee|part[- ]time staff|shop staff|ticket agent|call center/i;
  const okDefault = t => !(seniorX && JUNIOR_RE.test(t));
  const EXEC_HIGH = ["Country Manager", "Director", "Operations Director", "Head of Partnerships", "Managing Consultant", "Bilingual Executive", "General Manager", "Managing Director", "Head of Travel", "Director of Operations", "Regional Director", "Business Development Director"];

  // Match catalog patterns against resume
  // Round-robin across matching categories so one category (e.g. "executive") cannot crowd out the domain roles
  // Score each category by how often the resume mentions it (section headers removed), keep the strongest 4
  const clean = blob.replace(/^\s*(education|experience|skills|languages?|summary|profile|interests|licen[sc]es?)\s*$/gim, " ");
  const score = cat => (clean.match(new RegExp(cat.keys.source, "gi")) || []).length;
  const domainFirst = ROLE_CATALOG.map(c => ({ c, n: score(c) })).filter(x => x.n >= (x.c.generic ? 1 : 2))
    .sort((a, b) => b.n - a.n).slice(0, 4).map(x => x.c);
  const rr = (key, arr) => { for (let i = 0; i < 8; i++) domainFirst.forEach(c => { if ((c[key] || [])[i]) add(arr, c[key][i]); }); };
  rr("high", high); rr("med", med);
  if (seniorX) {
    // Executive titles lead the High Match list; catalog roles follow
    const prior = high.splice(0);
    EXEC_HIGH.forEach(t => { seen.add(t.toLowerCase()); high.push(t); });
    prior.forEach(t => { if (!high.some(h => h.toLowerCase() === t.toLowerCase())) high.push(t); });
    // Drop any junior titles that slipped into high/med
    const scrub = arr => { for (let i = arr.length - 1; i >= 0; i--) if (JUNIOR_RE.test(arr[i])) arr.splice(i, 1); };
    scrub(high); scrub(med); scrub(low);
  }


  // Always include user's chosen role at top of high if set
  if (roleHint && roleHint !== "jobs in Japan") add(high, roleHint);

  DEFAULT_HIGH.forEach(t => { if (high.length < 4 && okDefault(t)) add(high, t); });
  DEFAULT_MED.forEach(t => { if (med.length < 4 && okDefault(t)) add(med, t); });
  // Backup tier: flexible work in the same field (never unrelated entry-level jobs)
  (seniorX ? ["Freelance / Contract Consultant", "Advisor (顧問)", "Board / Strategic Advisor", "Corporate Trainer / Instructor", "Project-based Contract Work"]
           : ["Contract / Temporary role in your field", "Part-time role in your field", "Freelance projects", "Internship / trainee (paid)"]).forEach(t => add(low, t));

  // Language / visa awareness: if low Japanese, prefer English-friendly titles in high
  const ja = STATE.dna?.ja || STATE.onboarding?.japanese || 0;
  if (ja < 3 && !high.length && !seniorX) {
    const engBoost = ["English Teacher (Eikaiwa)", "Customer Success Specialist", "Bilingual Customer Support",
      "Hotel Front Desk (English)", "Sales Representative (English)", "Technical Support Engineer"];
    engBoost.reverse().forEach(t => {
      if (!seen.has(t.toLowerCase())) high.unshift(t);
      seen.add(t.toLowerCase());
    });
  }

  return {
    high: high.filter(t => !/unpaid|flyer|street promo/i.test(t)).slice(0, 8),
    medium: med.filter(t => !(seniorX && JUNIOR_RE.test(t)) && !/unpaid|flyer|street promo/i.test(t)).slice(0, 8),
    low: low.filter(t => !/unpaid|flyer|street promo/i.test(t)).slice(0, 6),
    boards: JP_BOARD_SEARCH
  };
}

/* ---------- V10 link registry: never show the same link twice; remember what was opened ---------- */
let SEEN_LINKS = new Set();
const OPENED_KEY = "fj_opened_links";
const OPENED_TTL = 7 * 24 * 60 * 60 * 1000;
function canonLink(u) { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, "") + x.search).toLowerCase(); } catch { return String(u || "").toLowerCase(); } }
function openedMap() { const m = L(OPENED_KEY, {}); const now = Date.now(); Object.keys(m).forEach(k => { if (now - m[k] > OPENED_TTL) delete m[k]; }); return m; }
function wasOpened(u) { return !!openedMap()[canonLink(u)]; }
function markOpened(u) { const m = openedMap(); m[canonLink(u)] = Date.now(); W(OPENED_KEY, m); }
function claimLink(u) { const k = canonLink(u); if (SEEN_LINKS.has(k)) return false; SEEN_LINKS.add(k); return true; }
function linkChip(name, url, cls) {
  const done = wasOpened(url);
  return `<a class="chip ${cls || ""}" data-track-link href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer" style="text-decoration:none${done ? ";opacity:.55" : ""}">${done ? "✓ " : ""}${esc(name)}</a>`;
}

function boardSearchLinks(title, only) {
  const senior = (STATE.dna?.seniority || "") === "executive" || (STATE.dna?.yrs || 0) >= 15;
  const order = only || (senior ? ["linkedin", "careercross", "daijob"] : ["gaijinpot", "linkedin", "indeed"]);
  const out = [];
  order.forEach(id => {
    const b = JP_BOARD_SEARCH.find(x => x.id === id); if (!b) return;
    const url = b.q + encodeURIComponent(b.id === "indeed" ? title + " 東京" : title);
    if (claimLink(url)) out.push(linkChip(b.name, url, "board-chip"));
  });
  return out.join("");
}

function renderJobRecommendations(opts) {
  const rec = buildJobRecommendations();
  const compact = !!(opts && opts.compact);
  const row = title => `<div class="rec-item"><div class="rec-title">${esc(title)}</div><div class="chip-row rec-boards">${boardSearchLinks(title)}</div></div>`;
  const titlesOnly = list => list.map(x => `<span class="chip">${esc(x)}</span>`).join("");
  const top = rec.high.slice(0, 5);
  return `
  <div class="card rec-card" style="margin-top:12px">
    <div style="font-size:15px;font-weight:800">🎯 ${tx("Your best-fit roles", "あなたに合う職種")}</div>
    <p class="sub" style="margin:4px 0 10px">${tx("Top roles from your resume. Each opens 3 targeted searches — no repeated links. Search links are not vacancies; check the employer page.", "履歴書から選んだ上位職種です。各職種で3つの検索を開きます（重複リンクなし）。検索リンクは求人ではありません。")}</p>
    <div class="rec-list">${top.map(row).join("")}</div>
    ${!compact && rec.high.length > 5 ? `<details style="margin-top:10px"><summary class="sub" style="cursor:pointer">${tx("More roles to try", "他の候補職種")} (${rec.high.length - 5 + rec.medium.length})</summary><div class="chip-row" style="margin-top:8px">${titlesOnly([...rec.high.slice(5), ...rec.medium])}</div><p class="sub" style="margin-top:6px;font-size:11px">${tx("Tap Jobs → role picker to search any of these.", "Jobsの職種選択から検索できます。")}</p></details>` : ""}
    ${!compact && rec.low.length ? `<details style="margin-top:8px"><summary class="sub" style="cursor:pointer">${tx("Backup options", "予備の選択肢")}</summary><div class="chip-row" style="margin-top:8px">${titlesOnly(rec.low)}</div></details>` : ""}
  </div>`;
}

function scoreJobMatch(job, profile, targetDNA, onboarding) {
  const text = `${job.title || ""} ${job.company || ""} ${job.description || ""}`.toLowerCase();
  const skills = profile?.skills || [];
  const o = onboarding || {};

  // Resume experience 35%
  let exp = 40;
  if (STATE.dna?.yrs >= 3) exp += 20;
  if (STATE.dna?.yrs >= 5) exp += 15;
  if (STATE.dna?.yrs >= 15) exp += 10;
  if (STATE.dna?.signals) {
    const top = Object.entries(STATE.dna.signals).sort((a,b) => b[1]-a[1]).slice(0, 3);
    top.forEach(([k, v]) => { if (v >= 25 && text.includes(k.slice(0, 5))) exp += 8; });
  }
  // V21: executive title on the job → experience bucket boost
  if (/\bdirector\b|\bmanager\b|\bhead\b|\bvp\b|vice president|\bexecutive\b|general manager|country manager/i.test(job.title || "")) {
    exp += 20;
  }
  exp = Math.min(100, exp);

  // Skills 25%
  let sk = 30;
  skills.forEach(s => { if (text.includes(String(s).toLowerCase())) sk += 12; });
  // V21: OTA / B2B / revenue / strategic planning / P&L
  if (/\bota\b|\bb2b\b|revenue|strategic planning|\bp&l\b|profit and loss|profitability/i.test(text)) {
    sk += 15;
  }
  sk = Math.min(100, sk);

  // Target role 15% (supports multi-role titles)
  let role = 30;
  const titles = (STATE.targetJobs?.titles || []).length
    ? STATE.targetJobs.titles
    : (Array.isArray(o.desiredRoles) && o.desiredRoles.length ? o.desiredRoles : [o.desiredRole || ""]);
  titles.forEach(t0 => {
    const desired = String(t0 || "").toLowerCase();
    if (!desired) return;
    desired.split(/\s+/).forEach(w => { if (w.length > 3 && text.includes(w)) role += 14; });
    if (text.includes(desired.slice(0, 18))) role += 10;
  });
  if ((o.desiredIndustries || []).some(x => text.includes(x.toLowerCase()))) role += 15;
  // V21: Arabic / Middle East is a major competitive advantage for this profile
  if (/arab|middle east|\bmena\b|\bgulf\b|アラビア|中東/i.test(text)) {
    role += 25;
  }
  role = Math.min(100, role);

  // Language 10%
  let lang = 50;
  if (o.japanese >= 4) lang = 90;
  else if (o.japanese >= 3) lang = 75;
  else if (o.japanese >= 2) lang = 55;
  if (/japanese required|jlpt|日本語必須/i.test(text) && o.japanese < 3) lang = Math.min(lang, 35);

  // Visa 5%
  let visa = 60;
  if (["national","pr","spouse","work_visa"].includes(o.visaStatus)) visa = 95;
  else if (o.visaStatus === "need_sponsorship") visa = job.visa ? 70 : 30;
  else if (o.visaStatus === "student" || o.visaStatus === "wh") visa = 45;

  // Location 5%
  let loc = 70;
  if (/tokyo|東京/i.test(text)) loc = 90;
  if (/remote|リモート/i.test(text)) loc = 85;

  // Goals 5%
  let goals = 60;
  if (targetDNA?.targetIdentity && text.includes(String(targetDNA.targetIdentity).toLowerCase().split(" ")[0])) goals = 85;

  const total = Math.round(
    exp * 0.35 + sk * 0.25 + role * 0.15 + lang * 0.10 + visa * 0.05 + loc * 0.05 + goals * 0.05
  );

  // Why match
  const good = [];
  const miss = [];
  if (exp >= 60) good.push(tx("Relevant experience", "関連経験あり"));
  if (sk >= 55) good.push(tx("Skills overlap", "スキル一致"));
  if (role >= 55) good.push(tx("Fits target role", "希望職種に近い"));
  if (lang >= 70) good.push(tx("Language fit", "語学フィット"));
  if (exp < 45) miss.push(tx("Limited domain experience shown", "領域経験が少ない"));
  if (lang < 50) miss.push(tx("Japanese level may be low for this role", "日本語レベルが不足の可能性"));
  if (visa < 50) miss.push(tx("Visa sponsorship may be needed", "ビザサポートが必要な可能性"));

  return {
    score: Math.min(98, Math.max(20, total)),
    targetScore: Math.round(role * 0.6 + goals * 0.4),
    good: good.slice(0, 3),
    miss: miss.slice(0, 3),
    japanReady: o.japanese >= 3 && ["national","pr","spouse","work_visa"].includes(o.visaStatus)
      ? "ready"
      : o.japanese >= 2 ? "needs" : "risk"
  };
}

function runAnalysis(text, goWizard) {
  const ana = analyse(text);
  STATE.profile = {
    name: ana.name,
    skills: ana.skills,
    yrs: ana.yrs,
    jlpt: ana.jlpt,
    jaLabel: ana.jaLabel,
    languages: ana.languages,
    seniority: ana.seniority,
    strengths: ana.strengths,
    missing: ana.missing
  };
  STATE.scores = ana.scores;
  STATE.dna = ana.dna;
  STATE.cvText = String(text).slice(0, 20000);
  STATE.onboarding = STATE.onboarding || defaultState().onboarding;
  STATE.onboarding.hasResume = !!(text && text.trim().length > 40);
  // Auto-set top recommended role from resume so job search can start without the wizard
  try {
    const rec = buildJobRecommendations();
    const top = (rec.high && rec.high[0]) || "";
    if (top) {
      if (!STATE.onboarding.desiredRole) STATE.onboarding.desiredRole = top;
      STATE.targetJobs = STATE.targetJobs || { titles: [], careerGoal: "" };
      STATE.targetJobs.titles = (rec.high || []).slice(0, 3);
    }
    try { buildTargetDNA({ dna: STATE.dna, scores: STATE.scores, missing: STATE.profile?.missing, name: STATE.profile?.name }); } catch (_) {}
  } catch (_) {}
  // JF-972: show Resume Results immediately (wizard is optional)
  STATE.view = "jobs";
  STATE._jobsSection = "apply";
  STATE._showResumeResults = true;
  STATE._jobRole = null;
  setTimeout(() => { try { loadJobsAfterSetup({ navigate: goWizard !== "force-wizard" }); } catch (_) {} }, 300);
  if (goWizard === "force-wizard") {
    STATE.onboarding.step = 2;
    STATE.onboarding.wizardStep = 1;
    STATE.view = "onboarding";
  }
  persist();
  say(t("analysis_done"), 1);
  render();
}

function finalizeWizard() {
  // Re-run analysis with onboarding context if we have CV
  if (STATE.cvText) {
    const ana = analyse(STATE.cvText);
    STATE.profile = {
      name: ana.name || STATE.profile?.name,
      skills: ana.skills,
      yrs: ana.yrs,
      jlpt: ana.jlpt,
      strengths: ana.strengths,
      missing: ana.missing
    };
    STATE.scores = ana.scores;
    STATE.dna = ana.dna;
  } else {
    // Minimal profile from wizard only
    const ana = analyse(" ");
    STATE.profile = STATE.profile || {
      name: "",
      skills: [],
      yrs: EXP_LEVELS.find(e => e.id === STATE.onboarding.experience)?.yrs || 0,
      jlpt: JA_LABELS[STATE.onboarding.japanese] || "",
      strengths: [tx("Target role defined", "希望職種を設定済み")],
      missing: [tx("Upload a resume for deeper analysis", "詳細分析には履歴書をアップロード")]
    };
    STATE.scores = ana.scores;
    STATE.dna = ana.dna;
  }
  // Ensure multi-role titles are set
  const o = STATE.onboarding || {};
  if (Array.isArray(o.desiredRoles) && o.desiredRoles.length) {
    STATE.targetJobs.titles = o.desiredRoles.slice(0, MAX_ROLES);
    o.desiredRole = o.desiredRoles[0];
  } else if (o.desiredRole) {
    STATE.targetJobs.titles = [o.desiredRole];
  }
  buildTargetDNA({ dna: STATE.dna, scores: STATE.scores, missing: STATE.profile?.missing, name: STATE.profile?.name });
  // Auto-add foreigner-friendly companies into targets
  if (typeof autoSuggestTargetCompanies === "function") autoSuggestTargetCompanies();
  // Always land on Find Jobs → Apply now with automatic recommendations
  STATE.view = "jobs";
  STATE._jobsSection = "apply";
  persist();
  say(t("analysis_done"), 1);
  render();
  // Auto-fetch real openings (ATS feeds) + broader live search
  setTimeout(() => { try { loadJobsAfterSetup({ navigate: true }); } catch (_) {} }, 250);
}
// FindJob Now V7.2 — Japan-focused job discovery + company directory + multi-role + richer live matches

const JAPAN_BOARDS = [
  { id: "careercross", name: "CareerCross", url: "https://www.careercross.com/en/", q: "https://www.careercross.com/en/job-search?keywords=" },
  { id: "daijob", name: "Daijob", url: "https://www.daijob.com/en/", q: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=" },
  { id: "gaijinpot", name: "GaijinPot", url: "https://jobs.gaijinpot.com/en/", q: "https://jobs.gaijinpot.com/en/job?keywords=" },
  { id: "tokyodev", name: "TokyoDev", url: "https://www.tokyodev.com/", q: "https://www.tokyodev.com/jobs?q=" },
  { id: "japandev", name: "Japan Dev", url: "https://japan-dev.com/", q: "https://japan-dev.com/jobs?query=" },
  { id: "linkedin", name: "LinkedIn Japan", url: "https://www.linkedin.com/jobs/", q: "https://www.linkedin.com/jobs/search/?location=Japan&keywords=" },
  { id: "indeed", name: "Indeed Japan", url: "https://jp.indeed.com/", q: "https://jp.indeed.com/jobs?q=" },
  { id: "robertwalters", name: "Robert Walters", url: "https://www.robertwalters.co.jp/en/", q: "https://www.robertwalters.co.jp/en/jobs.html?keywords=" },
  { id: "michaelpage", name: "Michael Page", url: "https://www.michaelpage.co.jp/en", q: "https://www.michaelpage.co.jp/jobs?keywords=" },
  { id: "jac", name: "JAC Recruitment", url: "https://www.jac-recruitment.jp/en/", q: "https://www.jac-recruitment.jp/en/job-search/?keyword=" },
  { id: "hellowork", name: "Hello Work (official)", url: "https://www.hellowork.mhlw.go.jp/", linkOnly: true },
  { id: "jetro", name: "JETRO HR Portal", url: "https://www.jetro.go.jp/en/hrportal/", linkOnly: true },
  { id: "wantedly", name: "Wantedly", url: "https://www.wantedly.com/", q: "https://www.wantedly.com/projects?q=" },
  { id: "skillhouse", name: "Skillhouse (agency)", url: "https://www.skillhouse.co.jp/en/", linkOnly: true }
];

async function jget(url, ms = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error("http " + r.status);
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function isJapanListing(job) {
  return JP_PLACE_RE.test(String(job?.location || "")) || (/(remote|リモート|anywhere|worldwide)/i.test(String(job?.location || "")) && JP_PLACE_RE.test(`${job?.title || ""} ${job?.description || ""}`));
}
function locationAllowed(job) {
  const locs = selectedLocations().map(x => x.toLowerCase());
  if (!locs.length) return true;
  const wantsOverseas = locs.includes("overseas");
  const inJapan = isJapanListing(job);
  if (!inJapan) return wantsOverseas;               // outside Japan: only when Overseas is chosen
  const jpLocs = locs.filter(x => x !== "overseas");
  if (!jpLocs.length) return false;                  // only Overseas chosen
  if (jpLocs.includes("any")) return true;
  const jl = (job.location || "").toLowerCase();
  const rules = {
    remote: () => !!job.remote || /remote|リモート|work from home/i.test(jl),
    tokyo: () => /tokyo|東京|kanto|関東|yokohama|横浜|kawasaki|saitama|chiba/i.test(jl) || jl === "japan" || !jl || /remote/i.test(jl),
    osaka: () => /osaka|大阪|kansai|関西|kyoto|京都|kobe|神戸/i.test(jl) || jl === "japan",
    nagoya: () => /nagoya|名古屋|aichi|愛知/i.test(jl) || jl === "japan",
    fukuoka: () => /fukuoka|福岡|kyushu|九州/i.test(jl) || jl === "japan"
  };
  return jpLocs.some(l => rules[l] ? rules[l]() : true);
}
function detectWorkType(text, hint) {
  const h = String(hint || "").toLowerCase();
  if (/part[\s_-]?time|parttime/.test(h)) return "part";
  if (/full[\s_-]?time|fulltime|permanent/.test(h)) return "full";
  if (/contract|intern|temporary|freelance/.test(h)) return "other";
  const t = String(text || "");
  if (/part[\s-]?time|パート|アルバイト|短時間勤務|時給/i.test(t)) return "part";
  if (/full[\s-]?time|正社員|フルタイム|常勤/i.test(t)) return "full";
  return "unknown";
}
function workTypeAllowed(job) {
  const o = STATE.onboarding || {};
  const w = Array.isArray(o.workTypes) ? o.workTypes : [];
  if (!w.length || w.length >= 2) return true;
  const t = job.workType || "unknown";
  // Part preference: keep explicit part + unknown (many ATS posts omit type). Full posts still allowed so recommendations are not empty.
  // V22.3.0: unified soft filter (unknown work type is always kept)
  return passesWorkTypeFilter(job, w[0] === "part" ? "part" : "full");
}
function workTypeJobLabel(t) {
  if (t === "part") return tx("Work type: Part-time (stated)", "勤務形態：パート・アルバイト（記載あり）");
  if (t === "full") return tx("Work type: Full-time (stated)", "勤務形態：フルタイム（記載あり）");
  if (t === "other") return tx("Work type: Contract / intern (stated)", "勤務形態：契約・インターン（記載あり）");
  return tx("Work type: Not stated", "勤務形態：記載なし");
}

function getSearchRoles() {
  const titles = (STATE.targetJobs?.titles || []).filter(Boolean);
  if (titles.length) return titles;
  const single = (STATE.onboarding?.desiredRole || "").trim();
  if (single) return [single];
  return ["jobs in Japan"];
}

function roleDomain(role) {
  const r = String(role || "").toLowerCase();
  if (/software|engineer|developer|devops|sre|programmer|full.?stack|backend|frontend|observability|logging|data engineer/i.test(r)) return "tech";
  if (/travel|tour|tourism|hospitality|hotel|airline|inbound|ota|ticketing|reservation/i.test(r)) return "travel";
  if (/market|seo|content|brand|growth|digital marketing/i.test(r)) return "marketing";
  if (/sales|account manager|business development|customer success/i.test(r)) return "sales";
  if (/support|customer service|help.?desk/i.test(r)) return "support";
  if (/hr|recruit|talent/i.test(r)) return "hr";
  if (/translat|interpret|locali/i.test(r)) return "language";
  if (/design|\bux\b|\bui\b/i.test(r)) return "design";
  return "other";
}
function jobDomain(job) {
  const t = `${job?.title || ""} ${job?.description || ""}`;
  if (/software|engineer|developer|devops|sre|programmer|full.?stack|backend|frontend|observability|logging|infrastructure engineer/i.test(t)) return "tech";
  if (/travel|tour|tourism|hospitality|hotel|airline|inbound|\bota\b|ticketing|reservation|旅行|観光|ホテル/i.test(t)) return "travel";
  if (/marketing|\bseo\b|content marketing|brand manager|growth/i.test(t)) return "marketing";
  if (/\bsales\b|account executive|business development/i.test(t)) return "sales";
  if (/customer support|customer service|help.?desk/i.test(t)) return "support";
  if (/translat|interpret|locali[sz]|english to /i.test(t)) return "language";
  return "other";
}
function domainsCompatible(roleDom, jobDom) {
  if (roleDom === "other" || jobDom === "other") return true;
  if (roleDom === jobDom) return true;
  if (roleDom === "travel" && (jobDom === "support" || jobDom === "sales")) return true;
  if (roleDom === "sales" && jobDom === "support") return true;
  return false;
}
function jobMatchesSelectedRole(job, active) {
  if (!active || active === "jobs in Japan") return true;
  if (Array.isArray(job.roles) && job.roles.includes(active)) return true;
  if (typeof jobRelevantTo === "function" && jobRelevantTo(job, active)) return true;
  const rd = roleDomain(active);
  const jd = jobDomain(job);
  if (rd !== "other" && rd === jd) return true;
  const blob = `${job.title || ""} ${job.description || ""}`;
  const a = String(active).toLowerCase();
  // Travel / hospitality family
  if (rd === "travel" || /travel|tour|hotel|hospitality/.test(a)) {
    if (/travel|tour|tourism|hospitality|hotel|airline|inbound|guest relation|concierge|itinerary|destination|旅行|観光|ホテル|インバウンド/i.test(blob)) return true;
  }
  // Restaurant / café / F&B
  if (/restaurant|café|cafe|barista|kitchen|hall|server|飲食|ホール|カフェ/.test(a)) {
    if (/restaurant|café|cafe|food|beverage|kitchen|server|waiter|barista|hospitality|飲食|ホール|カフェ|キッチン|調理/i.test(blob)) return true;
  }
  // Retail
  if (/retail|convenience|sales floor|販売|コンビニ/.test(a)) {
    if (/retail|store|shop|cashier|convenience|販売|コンビニ|レジ|店舗/i.test(blob)) return true;
  }
  // Warehouse
  if (/warehouse|logistic|倉庫|物流/.test(a)) {
    if (/warehouse|logistic|picker|delivery|倉庫|物流|軽作業|仕分/i.test(blob)) return true;
  }
  return false;
}

/* ========== V19.2 discovery expansion ========== */
const ROLE_KEYWORD_PACKS = {
  "travel consultant": {
    en: ["Travel Consultant", "Tour Coordinator", "Tourism", "Inbound Tourism", "Travel Desk", "Guest Relations", "Reservation", "Travel Advisor", "OTA", "Hospitality"],
    jp: ["旅行コンサルタント", "ツアーコーディネーター", "観光", "インバウンド", "旅行デスク", "ゲストリレーション", "予約", "旅行", "ホテル"]
  },
  "tour coordinator": {
    en: ["Tour Coordinator", "Tour Operator", "Group Tour", "Travel Operations", "Inbound"],
    jp: ["ツアーコーディネーター", "ツアーオペレーター", "団体旅行", "旅行業務", "インバウンド"]
  },
  "software engineer": {
    en: ["Software Engineer", "Developer", "Backend", "Frontend", "Full Stack"],
    jp: ["ソフトウェアエンジニア", "開発者", "エンジニア"]
  },
  "digital marketing specialist": {
    en: ["Digital Marketing", "Marketing Specialist", "SEO", "Growth Marketing", "Content Marketing"],
    jp: ["デジタルマーケティング", "マーケティング", "SEO", "コンテンツマーケティング"]
  }
};

function keywordPackFor(role) {
  const key = String(role || "").toLowerCase().trim();
  if (ROLE_KEYWORD_PACKS[key]) return ROLE_KEYWORD_PACKS[key];
  // fuzzy: travel family
  if (/travel|tour|tourism|hospitality|hotel|inbound/i.test(key)) return ROLE_KEYWORD_PACKS["travel consultant"];
  if (/arab|middle east|mena|interpreter|translator|通訳|翻訳/i.test(key)) return ROLE_KEYWORD_PACKS["arabic speaker"] || ARABIC_LANG_PACK;
  return { en: [role].filter(Boolean), jp: [] };
}

/** Arabic (and Middle East) search power for Japan — language-first, not only job title */
const ARABIC_LANG_PACK = {
  en: [
    "Arabic", "Arabic speaker", "Arabic speaking", "Arabic interpreter", "Arabic translator",
    "Middle East", "MENA", "Gulf", "Arabic customer service", "Arabic travel", "Arabic tourism",
    "Embassy", "Middle East Trade", "Government Relations", "Bilingual Executive Arabic"
  ],
  jp: [
    "アラビア語", "アラビア語 通訳", "アラビア語 翻訳", "アラビア語 話せる",
    "中東", "中東 営業", "中東 ビジネス", "インバウンド 中東", "大使館", "アラビア語 ホテル", "政府関係"
  ],
  combined: [
    "Arabic OR Middle East",
    "Arabic interpreter OR translator",
    "Embassy OR Middle East Trade OR Government Relations",
    "アラビア語 OR 中東 OR 大使館",
    "中東 ビジネス",
    "Arabic AND (travel OR hotel OR tourism OR embassy)"
  ]
};

ROLE_KEYWORD_PACKS["arabic speaker"] = {
  en: [...ARABIC_LANG_PACK.en.slice(0, 8), "Embassy", "Middle East Trade", "Government Relations"],
  jp: [...ARABIC_LANG_PACK.jp.slice(0, 8), "大使館", "中東 ビジネス"]
};
ROLE_KEYWORD_PACKS["arabic interpreter"] = ROLE_KEYWORD_PACKS["arabic speaker"];
ROLE_KEYWORD_PACKS["interpreter"] = {
  en: ["Interpreter", "Arabic interpreter", "Translator", "Arabic translator", "Language specialist"],
  jp: ["通訳", "アラビア語 通訳", "翻訳", "語学"]
};

function profileHasArabic() {
  const langs = (STATE.profile && STATE.profile.languages) || [];
  if (langs.some(l => /arab/i.test(l.lang || l.name || l || ""))) return true;
  const blob = `${(STATE.masterProfile && STATE.masterProfile.summary) || ""} ${(STATE.onboarding && STATE.onboarding.skills) || ""} ${JSON.stringify(STATE.profile || {})}`;
  return /arab|アラビア/i.test(blob);
}

function arabicBoardLinks() {
  const items = [
    { n: "GaijinPot · Arabic", u: "https://jobs.gaijinpot.com/en/job?keywords=" + encodeURIComponent("Arabic") },
    { n: "GaijinPot · Middle East", u: "https://jobs.gaijinpot.com/en/job?keywords=" + encodeURIComponent("Middle East OR Arabic") },
    { n: "CareerCross · Arabic", u: "https://www.careercross.com/en/job-search?keywords=" + encodeURIComponent("Arabic") },
    { n: "Daijob · Arabic", u: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=" + encodeURIComponent("Arabic") },
    { n: "LinkedIn Tokyo · Arabic", u: "https://www.linkedin.com/jobs/search/?location=Tokyo%2C%20Japan&keywords=" + encodeURIComponent("Arabic") },
    { n: "LinkedIn · Arabic interpreter", u: "https://www.linkedin.com/jobs/search/?location=Japan&keywords=" + encodeURIComponent("Arabic interpreter OR Arabic translator") },
    { n: "Indeed Tokyo · Arabic", u: "https://jp.indeed.com/jobs?q=" + encodeURIComponent("Arabic") + "&l=Tokyo" },
    { n: "Indeed · アラビア語", u: "https://jp.indeed.com/jobs?q=" + encodeURIComponent("アラビア語") + "&l=" + encodeURIComponent("東京") },
    { n: "Indeed · アラビア語 通訳", u: "https://jp.indeed.com/jobs?q=" + encodeURIComponent("アラビア語 通訳") + "&l=" + encodeURIComponent("東京") },
    { n: "Indeed · 中東", u: "https://jp.indeed.com/jobs?q=" + encodeURIComponent("中東") + "&l=" + encodeURIComponent("東京") },
    { n: "Jobs in Japan · Arabic", u: "https://jobsinjapan.com/?s=" + encodeURIComponent("Arabic") },
    { n: "Wantedly · Arabic", u: "https://www.wantedly.com/projects?q=" + encodeURIComponent("Arabic") },
    { n: "MOFA recruitment", u: "https://www.mofa.go.jp/mofaj/annai/saiyo/index.html" },
    { n: "Tokyo embassies list", u: "https://www.mofa.go.jp/about/emb_cons/protocol.html" },
    { n: "JICA careers", u: "https://www.jica.go.jp/recruit/" },
    { n: "Tokyo Foreigners Employment Center", u: "https://jsite.jil.go.jp/tokyo-foreigner/" },
    { n: "Indeed · Embassy", u: "https://jp.indeed.com/jobs?q=" + encodeURIComponent("Embassy OR 大使館") + "&l=Tokyo" },
    { n: "Indeed · 中東 ビジネス", u: "https://jp.indeed.com/jobs?q=" + encodeURIComponent("中東 ビジネス") + "&l=" + encodeURIComponent("東京") },
    { n: "LinkedIn · Government Relations", u: "https://www.linkedin.com/jobs/search/?location=Tokyo%2C%20Japan&keywords=" + encodeURIComponent("Government Relations OR Middle East") },
    { n: "CareerCross · Middle East", u: "https://www.careercross.com/en/job-search?keywords=" + encodeURIComponent("Middle East OR Arabic OR Embassy") }
  ];
  return items;
}

function renderArabicJapanSearchCard() {
  const show = profileHasArabic() || true; // always available; Arabic natives benefit most
  if (!show) return "";
  const en = ARABIC_LANG_PACK.en.slice(0, 6).map(esc).join(" · ");
  const jp = ARABIC_LANG_PACK.jp.slice(0, 6).map(esc).join(" · ");
  return `<div class="card accent" style="margin:10px 0;padding:12px;border:1px solid rgba(212,179,106,.4)">
    <div style="font-size:14px;font-weight:800">🇸🇦 ${tx("Arabic language · Japan search pack", "アラビア語 · 日本での求人検索")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx(
      "Arabic roles in Japan rarely appear in free tech feeds. Use these EN + JP searches on bilingual boards, Indeed, LinkedIn, embassies, and public services.",
      "日本のアラビア語関連求人は無料テックフィードにほとんど出ません。バイリンガル求人サイト・Indeed・LinkedIn・大使館・公的窓口で英日キーワード検索してください。"
    )}</p>
    <div class="sub" style="margin:0 0 2px"><strong>EN:</strong> ${en}</div>
    <div class="sub" style="margin:0 0 8px"><strong>JP:</strong> ${jp}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${arabicBoardLinks().map(b =>
      `<a class="chip" href="${esc(safeUrl(b.u))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(b.n)}</a>`
    ).join("")}</div>
    <p class="sub" style="margin:8px 0 0">${tx("Tip: combine with Travel Consultant — Guest Relations / hotel / inbound Middle East often need Arabic.", "ヒント：Travel Consultant と併用 — ホテル・ゲストリレーション・中東インバウンドでアラビア語需要あり。")}</p>
  </div>`;
}

function jobMentionsArabic(job) {
  const t = `${job?.title || ""} ${job?.description || ""} ${job?.company || ""}`;
  return /arab|middle east|\bmena\b|\bgulf\b|アラビア|中東/i.test(t);
}


const TRAVEL_EMPLOYERS_JP = [
  { name: "JTB", url: "https://www.jtbcorp.jp/jp/recruit/", note: "Major travel agency" },
  { name: "HIS", url: "https://www.his.co.jp/recruit/", note: "Travel & tourism" },
  { name: "Rakuten Travel", url: "https://corporation.rakuten.co.jp/careers/", note: "Travel tech / OTA" },
  { name: "Booking.com Japan", url: "https://careers.booking.com/", note: "OTA" },
  { name: "Expedia Group", url: "https://careers.expediagroup.com/", note: "OTA" },
  { name: "Klook", url: "https://www.klook.com/careers/", note: "Experiences / travel" },
  { name: "Airbnb", url: "https://careers.airbnb.com/", note: "Platform ops" },
  { name: "Trip.com Group", url: "https://careers.ctrip.com/", note: "OTA" },
  { name: "Marriott International", url: "https://careers.marriott.com/", note: "Hotels" },
  { name: "Hilton", url: "https://jobs.hilton.com/", note: "Hotels" },
  { name: "IHG Hotels", url: "https://careers.ihg.com/", note: "Hotels" },
  { name: "Accor", url: "https://careers.accor.com/", note: "Hotels" },
  { name: "Hoshino Resorts", url: "https://www.hoshinoresorts.com/recruit/", note: "Japan resorts" },
  { name: "ANA Group", url: "https://www.ana.co.jp/group/en/company/recruit/", note: "Airline" },
  { name: "JAL Group", url: "https://www.jal.com/en/employment/", note: "Airline" },
  { name: "Narita Airport (NAA)", url: "https://www.naa.jp/jp/employ/", note: "Airport" },
  { name: "Japan Tourism Agency links", url: "https://www.mlit.go.jp/kankocho/", note: "Policy / tourism" },
  { name: "JNTO", url: "https://www.jnto.go.jp/", note: "National tourism org" }
];

function boardSearchLinks(role) {
  const pack = keywordPackFor(role);
  const primary = encodeURIComponent(pack.en[0] || role || "jobs Japan");
  const jpQ = encodeURIComponent((pack.jp[0] || pack.en[0] || role || "") + " 東京");
  const items = [
    { n: "GaijinPot", u: "https://jobs.gaijinpot.com/en/job?keywords=" + primary },
    { n: "CareerCross", u: "https://www.careercross.com/en/job-search?keywords=" + primary },
    { n: "Daijob", u: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=" + primary },
    { n: "Jobs in Japan", u: "https://jobsinjapan.com/?s=" + primary },
    { n: "LinkedIn Tokyo", u: "https://www.linkedin.com/jobs/search/?location=Tokyo%2C%20Japan&keywords=" + primary },
    { n: "Indeed Tokyo EN", u: "https://jp.indeed.com/jobs?q=" + primary + "&l=Tokyo" },
    { n: "Indeed 東京 JP", u: "https://jp.indeed.com/jobs?q=" + jpQ + "&l=%E6%9D%B1%E4%BA%AC" },
    { n: "Wantedly", u: "https://www.wantedly.com/projects?q=" + primary },
    { n: "GaijinPot · tourism", u: "https://jobs.gaijinpot.com/en/job?keywords=" + encodeURIComponent("tourism OR travel OR hospitality") },
    { n: "CareerCross · hotel", u: "https://www.careercross.com/en/job-search?keywords=" + encodeURIComponent("hotel OR hospitality OR travel") }
  ];
  return items;
}

function renderKeywordPackCard(role) {
  const pack = keywordPackFor(role);
  const en = (pack.en || []).slice(0, 8);
  const jp = (pack.jp || []).slice(0, 8);
  if (!en.length && !jp.length) return "";
  return `<div class="card" style="margin:10px 0;padding:12px">
    <div style="font-size:13px;font-weight:800">🔑 ${tx("Search keywords for this role (EN + JP)", "この職種の検索キーワード（英・日）")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx("Tap a board below — keywords are pre-filled. Try JP terms on Indeed for more local posts.", "下のボードをタップ（キーワード入力済み）。日本語キーワードでIndeedの求人が増えます。")}</p>
    <div class="sub" style="margin:0 0 4px"><strong>EN:</strong> ${en.map(esc).join(" · ")}</div>
    ${jp.length ? `<div class="sub" style="margin:0 0 8px"><strong>JP:</strong> ${jp.map(esc).join(" · ")}</div>` : ""}
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${boardSearchLinks(role).map(b =>
      `<a class="chip" href="${esc(safeUrl(b.u))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(b.n)}</a>`
    ).join("")}</div>
  </div>`;
}

function renderTravelEmployerDirectory(role) {
  const rd = roleDomain(role);
  // Show for travel family or when sparse
  if (rd !== "travel" && !/travel|tour|tourism|hospitality|hotel/i.test(String(role || ""))) {
    // still show compact for all users? only travel-focused pack when travel
    return "";
  }
  return `<div class="card" style="margin:10px 0;padding:12px">
    <div style="font-size:13px;font-weight:800">🧳 ${tx("Travel & hospitality employers (Japan)", "旅行・ホスピタリティ企業（日本）")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx("Open career pages and search your role. These are real employer destinations, not API feed rows.", "採用ページを開いて職種を検索。APIフィードではなく実際の企業採用ページです。")}</p>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${TRAVEL_EMPLOYERS_JP.map(e =>
      `<a class="chip" href="${esc(safeUrl(e.url))}" target="_blank" rel="noopener" data-track-link title="${esc(e.note || "")}" style="text-decoration:none">${esc(e.name)}</a>`
    ).join("")}</div>
  </div>`;
}

function renderSparseRoleMode(role, feedCount) {
  const sparse = feedCount < 3;
  if (!sparse && roleDomain(role) !== "travel") return "";
  const pack = keywordPackFor(role);
  const tips = (pack.en || []).slice(0, 4).concat((pack.jp || []).slice(0, 3));
  return `<div class="card accent" style="margin:10px 0;padding:12px;border:1px solid rgba(212,179,106,.45)">
    <div style="font-size:14px;font-weight:800">📡 ${tx("Sparse feed mode — more ways to find openings", "フィードが少ない時の探し方")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx(
      `Only ${feedCount} feed hit(s) for “${role || "this role"}”. Japan travel/government jobs are rarely in free APIs — use boards + official pages + employers below.`,
      `「${role || "この職種"}」のフィード一致は ${feedCount} 件です。旅行・公的機関の求人は無料APIに少ないため、求人ボード・公式ページ・企業採用を併用してください。`
    )}</p>
    <div class="sub" style="margin:0 0 6px"><strong>${tx("Try these keywords", "試すキーワード")}:</strong> ${tips.map(esc).join(" · ")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px;margin-bottom:6px">${boardSearchLinks(role).slice(0, 8).map(b =>
      `<a class="chip" href="${esc(safeUrl(b.u))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(b.n)}</a>`
    ).join("")}</div>
  </div>`;
}

function renderAddJobByUrlCard() {
  return `<div class="card" style="margin:10px 0;padding:12px">
    <div style="font-size:13px;font-weight:800">🔗 ${tx("Add any job by URL", "求人URLを追加")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx("Found a role on MOFA, JETRO, GaijinPot, or a company site? Paste the link — prepare CV + note and save to Tracker.", "外務省・ジェトロ・GaijinPot・企業サイトで見つけた求人URLを貼り付け。履歴書＋応募文を準備しトラッカーに保存。")}</p>
    <input class="input" id="manualJobTitle" placeholder="${tx("Job title", "職種名")}" style="margin-bottom:6px">
    <input class="input" id="manualJobCompany" placeholder="${tx("Company (optional)", "会社名（任意）")}" style="margin-bottom:6px">
    <input class="input" id="manualJobUrl" inputmode="url" placeholder="https://…" style="margin-bottom:8px">
    <div class="btn-row" style="gap:6px">
      <button type="button" class="btn primary" id="btnManualApply" style="flex:1">📋 ${tx("Prepare apply kit", "応募キットを準備")}</button>
      <button type="button" class="btn secondary" id="btnManualSave" style="flex:1">💾 ${tx("Save to Tracker", "トラッカーに保存")}</button>
    </div>
  </div>`;
}

function parseManualJobFromForm() {
  const title = ($("manualJobTitle")?.value || "").trim().slice(0, 160) || tx("Job", "求人");
  const company = ($("manualJobCompany")?.value || "").trim().slice(0, 120);
  let url = ($("manualJobUrl")?.value || "").trim();
  if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
  const safe = url ? safeUrl(url) : "";
  if (!safe || safe === "#") return null;
  return {
    id: "manual-" + Date.now(),
    title,
    company,
    url: safe,
    location: "Japan",
    source: "Added by you",
    workType: "unknown",
    roles: [getActiveRole()].filter(r => r && r !== "jobs in Japan"),
    fit: 70,
    matchScore: 70,
    visaStatus: "unknown",
    region: "japan"
  };
}

function wireDiscoveryExtras() {
  $("btnManualApply")?.addEventListener("click", () => {
    const job = parseManualJobFromForm();
    if (!job) { say(tx("Paste a valid job URL first", "先に有効な求人URLを貼り付けてください"), 0); return; }
    copyApplicationNoteForJob(job).then(copied => showApplySheet(job, copied));
  });
  $("btnManualSave")?.addEventListener("click", () => {
    const job = parseManualJobFromForm();
    if (!job) { say(tx("Paste a valid job URL first", "先に有効な求人URLを貼り付けてください"), 0); return; }
    STATE.applications = STATE.applications || { saved: [], applied: [], interview: [], offer: [], rejected: [] };
    const col = STATE.applications.saved;
    if (!col.some(x => x.url === job.url)) {
      col.unshift({ ...job, savedAt: (typeof today === "function" ? today() : new Date().toISOString().slice(0, 10)), status: "saved", notes: "" });
      persist();
      say(tx("Saved to Tracker", "トラッカーに保存しました"), 1);
    } else {
      say(tx("Already in Tracker", "すでにトラッカーにあります"), 1);
    }
  });
}

function detectVisaSupport(value) {
  const text = String(value || "");
  const negative = /no visa sponsorship|visa sponsorship (?:is )?(?:not available|not provided|not offered)|visa support (?:is )?(?:not available|not provided|not offered)|(?:do not|does not|don.t|doesn.t) (?:provide|offer|support) (?:any )?(?:work )?visa sponsorship|(?:do not|does not|don.t|doesn.t) sponsor (?:work )?visas?|unable to (?:provide|offer|support|sponsor) (?:a |any )?(?:work )?visa sponsorship|cannot (?:provide|offer|sponsor) (?:a |any )?(?:work )?visa sponsorship|not able to sponsor|visa support (?:is )?not available|ビザ支援なし|ビザサポートなし|在留資格サポートなし|就労ビザ支援なし/i;
  // A bare mention of "visa sponsorship" is not proof of a positive offer.
  const positive = /visa sponsorship (?:is )?(?:available|provided|offered)|visa support (?:is )?(?:available|provided|offered)|work visa support (?:is )?(?:available|provided|offered)|(?:we|the company|the employer) (?:can|will|do) sponsor (?:a |the )?(?:work )?visas?|(?:we|the company|the employer) sponsor(?:s)? (?:a |the )?(?:work )?visas?|(?:will|can) sponsor (?:a |the )?(?:work )?visas?|ビザ支援あり|ビザサポートあり|在留資格サポートあり|就労ビザ支援あり/i;
  if (negative.test(text)) return "no";
  if (positive.test(text)) return "yes";
  return "unknown";
}

function detectJapaneseRequirement(value) {
  const text = String(value || "");
  if (/japanese (?:is )?not required|no japanese (?:is )?(?:required|needed)|english only|english.?speaking (?:environment|team|company)|without japanese|日本語不要|日本語不問|日本語力不問|英語のみ/i.test(text)) return "not_required";
  if (/native[- ]level japanese|native japanese|日本語ネイティブ|母語レベル/i.test(text)) return "native";
  if (/business[- ]level japanese|fluent japanese|Japanese fluency|日本語ビジネスレベル|日本語堪能|ビジネス日本語/i.test(text)) return "business_or_fluent";
  const n = text.match(/(?:jlpt\s*)?n\s*([1-5])\s*(?:or above|or higher|minimum|required|and above|preferred|desirable|以上|レベル|必須|歓迎|尚可)/i)
    || text.match(/(?:requires?|required at|minimum of)\s*(?:jlpt\s*)?n\s*([1-5])/i)
    || text.match(/日本語能力試験\s*n\s*([1-5])\s*(?:以上|必須)/i);
  if (n) {
    const level = "N" + n[1];
    const around = text.slice(Math.max(0, n.index - 40), Math.min(text.length, n.index + 90));
    return /preferred|desirable|歓迎|尚可|あれば望ましい/i.test(around) ? level + "_preferred" : level;
  }
  if (/basic japanese|beginner japanese|日本語基礎|簡単な日本語/i.test(text)) return "basic";
  if (/intermediate japanese|conversational japanese|日常会話レベル/i.test(text)) return "conversational";
  return "unknown";
}

function visaStatusLabel(status) {
  if (status === "yes") return tx("Visa: Yes (stated)", "ビザ支援：あり（記載あり）");
  if (status === "no") return tx("Visa: No (stated)", "ビザ支援：なし（記載あり）");
  return tx("Visa: Unknown", "ビザ支援：不明");
}

function japaneseRequirementLabel(level) {
  if (level === "not_required") return tx("Japanese: Not required (stated)", "日本語：不要（記載あり）");
  if (level === "english_only") return tx("Japanese: English only / not required", "日本語：英語のみ／不要");
  if (level === "basic") return tx("Japanese: Basic stated", "日本語：基礎レベル記載あり");
  if (level === "business_or_fluent") return tx("Japanese: Business / fluent stated", "日本語：ビジネス／流暢レベルの記載あり");
  if (level === "native") return tx("Japanese: Native stated", "日本語：ネイティブレベルの記載あり");
  if (level === "conversational") return tx("Japanese: Conversational stated", "日本語：日常会話レベルの記載あり");
  if (/^N[1-5]$/.test(level || "")) return tx("Japanese: " + level + " stated", "日本語：" + level + "の記載あり");
  if (/^N[1-5]_preferred$/.test(level || "")) return tx("Japanese: " + level.slice(0,2) + " preferred", "日本語：" + level.slice(0,2) + "が望ましい");
  return tx("Japanese: Not stated", "日本語要件：記載なし");
}

/* ---------- V9.9.0 scoring: Easy Apply, Freshness, Company Quality, Interview Chance ---------- */
function computeEasyApplyScore(job) {
  // Only label Easy Apply when the listing itself explicitly identifies that workflow.
  const text = `${job.title || ""} ${job.description || ""} ${job.url || ""}`;
  if (/linkedin\.com\/jobs\/view|easy apply|簡単応募|ワンクリック応募/i.test(text) && /easy apply|簡単応募|ワンクリック応募/i.test(text)) return 100;
  return 0; // ATS brand/domain alone does not prove a short application.
}

function computeFreshnessScore(job) {
  const posted = job.posted || job.publication_date || "";
  if (!posted) return 0;
  const d = new Date(String(posted).slice(0, 10) + (String(posted).length === 10 ? "T00:00:00" : ""));
  if (isNaN(d.getTime())) return 0;
  const days = Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
  if (days <= 1) return 100;
  if (days <= 3) return 90;
  if (days <= 7) return 80;
  if (days <= 14) return 60;
  if (days <= 30) return 40;
  return 10;
}

function computeCompanyQualityScore(job) {
  // This is a listing-evidence score, not a factual employer reputation rating.
  const url = String(job.url || "");
  const source = String(job.source || "").toLowerCase();
  let score = 35;
  if (/greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com/.test(url)) score += 25;
  else if (/jobicy|remotive/.test(source)) score += 10;
  if (/^https:\/\//i.test(url)) score += 10;
  if (job.company && job.title) score += 10;
  if (/commission only|unpaid internship|no salary|volunteer only|pay to apply/i.test(`${job.title} ${job.description}`)) score -= 35;
  return Math.max(0, Math.min(100, score));
}

function computeInterviewChance(job, matchScore) {
  // Heuristic fit index, not a statistically validated probability of interview.
  const resume = Math.max(0, Math.min(100, Number(matchScore || job.matchScore || 0)));
  const profile = STATE.profile || {};
  const years = parseInt(profile.yrs, 10) || 0;
  const title = String(job.title || "");
  const seniorRole = /manager|director|head|lead|chief|senior|マネージャー|部長/i.test(title);
  const juniorRole = /intern|junior|assistant|entry|trainee|インターン|アシスタント/i.test(title);
  const experience = seniorRole ? (years >= 5 ? 100 : years >= 2 ? 65 : 35) : juniorRole ? (years <= 5 ? 85 : 60) : (years >= 2 ? 85 : 60);
  const visaNeeded = !!(STATE.dna && STATE.dna.visaNeeded);
  const visa = !visaNeeded ? 100 : job.visaStatus === "yes" ? 100 : job.visaStatus === "no" ? 0 : 50;
  const langs = Array.isArray(profile.languages) ? profile.languages : [];
  const ja = (langs.find(x => /japanese|日本語/i.test(String(x.lang || ""))) || {}).rank || Number(STATE.onboarding?.japanese || 0);
  const jr = job.japaneseRequirement || "unknown";
  let language = 50;
  if (["not_required", "english_only"].includes(jr)) language = 100;
  else if (jr === "unknown") language = 50;
  else if (/N1|N2|native|business_or_fluent/.test(jr)) language = ja >= 4 ? 100 : ja >= 3 ? 65 : 25;
  else if (/N3/.test(jr)) language = ja >= 3 ? 100 : ja >= 2 ? 65 : 30;
  else language = ja >= 2 ? 85 : 45;
  const roles = getSearchRoles();
  const industry = roles.some(r => jobRelevantTo({ title: job.title, description: job.description }, r)) ? 100 : 50;
  const prefs = selectedLocations();
  const location = !prefs.length || prefs.includes("Any") || (job.region === "japan" && prefs.includes("Japan")) ? 100 : job.region === "japan" ? 75 : 25;
  return Math.round(resume * .35 + experience * .20 + visa * .15 + language * .15 + industry * .10 + location * .05);
}

function applicationDifficulty(job) {
  const text = String(job.description || "").toLowerCase();
  let points = 0;
  if (/assessment|aptitude test|coding test|case study|課題|適性検査/.test(text)) points += 2;
  if (/cover letter|required documents|portfolio|職務経歴書|志望動機/.test(text)) points += 1;
  if (/create an account|register|profile required|アカウント登録/.test(text)) points += 1;
  if (/multiple interview|three rounds|4 rounds|複数回面接/.test(text)) points += 1;
  return points >= 3 ? "Long" : points >= 1 ? "Moderate" : "Unknown";
}

function computeFinalRankScore(job) {
  // V17.0.1: role/fit match is the dominant signal so unrelated remote gigs cannot outrank real matches.
  const fit = Number(job.fit != null ? job.fit : job.matchScore || 0);
  const interview = Number(job.interviewChance || 0);
  const quality = Number(job.jobQualityScore || 0);
  const freshness = Number(job.freshnessScore || 0);
  const visa = job.visaStatus === "yes" ? 100 : job.visaStatus === "no" ? 0 : 35;
  const easy = job.easyApply === true ? 100 : (Number(job.easyApplyScore || 0) >= 80 ? 70 : 0);
  const trust = Number(job.employerTrustScore || 0);
  const location = job.region === "japan" ? 100 : 0;
  return Math.round(
    fit * 0.40 +
    interview * 0.12 +
    quality * 0.10 +
    freshness * 0.12 +
    visa * 0.08 +
    easy * 0.10 +
    trust * 0.03 +
    location * 0.05
  );
}

function interviewChanceLabel(pct) {
  if (pct >= 90) return { en: "Excellent fit", jp: "非常に高い適合", cls: "excellent" };
  if (pct >= 75) return { en: "Strong fit", jp: "高い適合", cls: "good" };
  if (pct >= 60) return { en: "Good fit", jp: "適合", cls: "ok" };
  if (pct >= 40) return { en: "Stretch fit", jp: "挑戦的な適合", cls: "risk" };
  return { en: "Low fit", jp: "適合度低", cls: "risk" };
}

function isLowValueJob(job) {
  const text = `${job.title || ""} ${job.description || ""}`.toLowerCase();
  if (/commission only|100% commission|unpaid internship|no pay|volunteer position|fake job|scam/i.test(text)) return true;
  if ((job.freshnessScore || 100) <= 10 && job.posted) return true; // very old
  return false;
}

function enrichJob(raw, source) {
  const fullDescription = typeof stripHtml === "function"
    ? stripHtml(raw.description || raw.description_text || "")
    : String(raw.description || raw.description_text || "");
  const scanText = `${raw.title || ""} ${fullDescription}`;
  const job = {
    id: raw.id || (source + "-" + Math.random().toString(36).slice(2, 9)),
    title: (typeof stripHtml === "function" ? stripHtml(raw.title || raw.name || "Role") : (raw.title || "Role")),
    company: raw.company || raw.company_name || raw.organization || "",
    url: raw.url || raw.job_url || raw.apply_url || "#",
    location: raw.location || raw.candidate_required_location || "Not specified",
    description: fullDescription.slice(0, 600),
    source,
    visaStatus: detectVisaSupport(scanText),
    japaneseRequirement: detectJapaneseRequirement(scanText),
    remote: /remote|リモート|work from home/i.test(`${raw.title || ""} ${raw.location || ""} ${fullDescription}`),
    posted: raw.publication_date || raw.published || raw.date || "",
    workType: detectWorkType(`${raw.title || ""} ${fullDescription}`, raw.employmentType || "")
  };
  job.region = isJapanListing(job) ? "japan" : "overseas";
  job.visa = job.visaStatus === "yes"; // backwards compatibility for existing filters
  job.easyApply = computeEasyApplyScore(job) === 100;
  job.easyApplyStatus = job.easyApply ? "confirmed_signal" : "not_confirmed";
  job.applicationDifficulty = applicationDifficulty(job);
  job.employerTrustScore = computeCompanyQualityScore(job);
  job.listingTrustLabel = job.employerTrustScore >= 75 ? "Stronger source evidence" : job.employerTrustScore >= 50 ? "Some source evidence" : "Verify employer";
  job.jobQualityScore = Math.round((job.url && /^https:\/\//i.test(job.url) ? 25 : 0) + (job.title && job.company ? 20 : 0) + (job.description && job.description.length > 250 ? 20 : 0) + (job.posted || job.publication_date ? 20 : 0) + (job.location && job.location !== "Not specified" ? 15 : 0));
  job.visaSupport = job.visaStatus === "yes" ? true : job.visaStatus === "no" ? false : "unknown";
  const scored = scoreJobMatch(job, STATE.profile, STATE.targetDNA, STATE.onboarding);
  job.matchScore = scored.score;
  job.targetScore = scored.targetScore;
  job.good = scored.good;
  job.miss = scored.miss;
  job.japanReady = scored.japanReady;
  // V9.9.0 multi-factor scores
  job.easyApplyScore = computeEasyApplyScore(job);
  job.freshnessScore = computeFreshnessScore(job);
  job.companyQualityScore = computeCompanyQualityScore(job);
  job.interviewChance = computeInterviewChance(job, job.matchScore);
  job.interviewChanceScore = job.interviewChance;
  job.finalRankScore = computeFinalRankScore(job);
  job.daysPosted = (() => {
    const p = job.posted || "";
    if (!p) return null;
    const d = new Date(String(p).slice(0, 10));
    if (isNaN(d.getTime())) return null;
    return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
  })();
  return job;
}

const CAREER_PAGES = [
  { name: "JTB", url: "https://www.jtbcorp.jp/en/" },
  { name: "HIS", url: "https://www.his-j.com/" },
  { name: "Rakuten", url: "https://corp.rakuten.co.jp/careers/" },
  { name: "Mercari", url: "https://careers.mercari.com/" },
  { name: "Hilton Japan", url: "https://jobs.hilton.com/" },
  { name: "Salesforce Japan", url: "https://www.salesforce.com/jp/company/careers/" },
  { name: "Google Japan", url: "https://careers.google.com/locations/tokyo/" },
  { name: "Airbnb Japan", url: "https://careers.airbnb.com/" },
  { name: "Amazon Japan", url: "https://www.amazon.jobs/en/locations/tokyo-japan" },
  { name: "LINE / LY Corporation", url: "https://linecorp.com/en/career/position" },
  { name: "Japan Airlines (JAL)", url: "https://www.jal.com/en/employment/" },
  { name: "Booking.com Japan", url: "https://careers.booking.com/" },
  { name: "SoftBank", url: "https://www.softbank.jp/en/corp/careers/" },
  { name: "Unilever Japan", url: "https://www.unilever.co.jp/careers/" },
  { name: "SmartNews", url: "https://about.smartnews.com/en/careers/" },
  { name: "Marriott Japan", url: "https://careers.marriott.com/" },
  { name: "Accenture Japan", url: "https://www.accenture.com/jp-en/careers" },
  { name: "ANA", url: "https://www.ana.co.jp/group/en/company/recruit/" },
  { name: "Microsoft Japan", url: "https://careers.microsoft.com/" },
  { name: "Oracle Japan", url: "https://www.oracle.com/jp/careers/" },
  { name: "Hyatt Japan", url: "https://careers.hyatt.com/" },
  { name: "Panasonic", url: "https://www.panasonic.com/global/corporate/careers.html" },
  { name: "Deloitte Japan", url: "https://www2.deloitte.com/jp/en/careers.html" },
  { name: "Expedia Japan", url: "https://careers.expediagroup.com/" },
  { name: "IBM Japan", url: "https://www.ibm.com/careers/japan" },
  { name: "P&G Japan", url: "https://www.pgcareers.com/" },
  { name: "Cisco Japan", url: "https://www.cisco.com/c/en_jp/about/careers.html" }
];

function jobSay(msg, ok) { if (STATE.view === "jobs") say(msg, ok); }

function japanReadyBadge(level) {
  if (level === "ready") return `<span class="badge ready">🟢 ${t("japan_ready")}</span>`;
  if (level === "needs") return `<span class="badge needs">🟡 ${t("needs_n3")}</span>`;
  return `<span class="badge risk">🔴 ${t("visa_challenge")}</span>`;
}


/* ---------- CV download + Apply helpers (V9.1) ---------- */
async function getCvBlob() {
  if (!STATE.cvFileMeta) return null;
  let blob = null;
  if (STATE.cvFileMeta.stored !== false) {
    try { const record = await readStoredResume(); if (record?.blob) blob = record.blob; } catch (_) {}
  }
  if (!blob && STATE.cvFileB64) {
    try {
      const bin = atob(STATE.cvFileB64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      blob = new Blob([arr], { type: STATE.cvFileMeta.type || "application/pdf" });
    } catch (_) {}
  }
  return blob;
}
function saveBlobAs(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function downloadMyCV() {
  if (!STATE.cvFileMeta) {
    say(tx("Upload a resume first", "先に履歴書をアップロードしてください"), 0);
    return;
  }
  try {
    let blob = null;
    if (STATE.cvFileMeta.stored !== false) {
      try {
        const record = await readStoredResume();
        if (record?.blob) blob = record.blob;
      } catch (_) {}
    }
    // Compatibility for older installs where the file is still stored as Base64.
    if (!blob && STATE.cvFileB64) {
      const bin = atob(STATE.cvFileB64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      blob = new Blob([arr], { type: STATE.cvFileMeta.type || "application/pdf" });
    }
    if (!blob) throw new Error("Resume file is not available in this browser");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = STATE.cvFileMeta.name || "resume.pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    say(tx("CV downloaded — upload it on the job page", "履歴書をダウンロードしました。求人ページでアップロードしてください"), 1);
  } catch (e) {
    say(tx("CV file is not available. Please upload it again on this device.", "履歴書ファイルがありません。この端末で再アップロードしてください。"), 0);
  }
}
function jobNoteContext(job) {
  if (!job) return {};
  const text = `${job.title || ""} ${job.description || ""} ${job.company || ""}`;
  let jlpt = job.jlptLevel || "";
  if (!jlpt && typeof detectJlpt === "function") {
    const n = detectJlpt(text);
    if (n && n >= 1 && n <= 5) jlpt = "N" + n;
  }
  const visaRaw = typeof detectVisaSupport === "function" ? detectVisaSupport(text) : "";
  const visa = job.visaSupport === true || visaRaw === "yes" || visaRaw === true;
  const engOnly = job.englishOnly === true || /no japanese (required|needed)|english only|japanese not required|日本語不要/i.test(text);
  return { jlptLevel: jlpt, visaSupport: !!visa, englishOnly: !!engOnly };
}
function copyApplicationNoteForJob(job) {
  const role = job?.title || (STATE.onboarding?.desiredRole || "");
  const company = job?.company || "";
  const name = STATE.profile?.name || "";
  const lang = STATE.settings?.lang === "jp" ? "jp" : "en";
  const text = buildApplicationNote(lang, role, company, name, jobNoteContext(job));
  STATE._noteRole = role;
  STATE._noteCo = company;
  STATE._noteLang = lang;
  if (!navigator.clipboard?.writeText) return Promise.resolve(false);
  return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
}
function emailApplyForJob(job) {
  const role = job?.title || "";
  const company = job?.company || "";
  const name = STATE.profile?.name || "";
  const lang = STATE.settings?.lang === "jp" ? "jp" : "en";
  const body = buildApplicationNote(lang, role, company, name, jobNoteContext(job));
  const subject = lang === "jp"
    ? (role ? `【応募】${role}${company ? " / " + company : ""}` : "求人への応募")
    : (role ? `Application: ${role}${company ? " at " + company : ""}` : "Job application");
  const mailto = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  say(tx("Email draft opened. Add the employer’s email address and send it yourself.", "メールの下書きを開きました。雇用主のメールアドレスを入力し、ご自身で送信してください。"), 1);
  window.location.href = mailto;
}

function markJobApplied(job) {
  if (!job) return;
  const A = STATE.applications || (STATE.applications = { saved: [], applied: [], interview: [], offer: [], rejected: [] });
  // remove from saved if present
  A.saved = (A.saved || []).filter(x => x.id !== job.id);
  if (!(A.applied || []).some(x => x.id === job.id)) {
    A.applied = A.applied || [];
    A.applied.unshift({
      ...job,
      appliedAt: today(),
      status: "applied",
      notes: "",
      salary: "",
      followUp: "",
      interviewDate: ""
    });
  }
  // daily counter
  try {
    const d = getDaily();
    d.count = (d.count || 0) + 1;
  } catch (_) {}
  persist();
  say(tx("Marked as applied", "応募済みに記録しました"), 1);
}


/* ---------- V9.3.0: application checklist sheet ---------- */
function closeApplySheet() { document.getElementById("applySheet")?.remove(); }
function showApplySheet(job, copied) {
  closeApplySheet();
  const lang = STATE.settings?.lang === "jp" ? "jp" : "en";
  const role = job?.title || "";
  const company = job?.company || "";
  let name = getMasterProfile().name || STATE.profile?.name || STATE.applicantName || "";
  const url = (job.url && job.url !== "#") ? safeUrl(job.url) : "";
  const el = document.createElement("div");
  el.id = "applySheet";
  el.className = "sheet-back";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  const canShareFiles = !!(navigator.canShare && navigator.share);
  const hasCv = !!(STATE.cvFileMeta && (STATE.cvFileMeta.stored === true || !!STATE.cvFileB64));
  const readyScore = applyReadinessScore(job);
  const readyLbl = readinessLabel(readyScore);
  // Guided 7-step Apply Wizard (visual progress, one primary action per step area)
  el.innerHTML = `
  <div class="sheet apply-wizard">
    <div class="sheet-title">📋 ${tx("Apply Wizard", "応募ウィザード")}</div>
    <p class="sub" style="margin:2px 0 6px"><strong>${esc(role || tx("Your application", "応募"))}</strong>${company ? " · " + esc(company) : ""}</p>
    <div class="card" style="margin:6px 0 10px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div>
        <div style="font-size:12px;font-weight:700">${tx("Apply Readiness", "応募準備度")}: <span style="color:var(--ac)">${readyScore}%</span></div>
        <div class="sub" style="margin:0">${tx(readyLbl.en, readyLbl.jp)}</div>
      </div>
      <div class="progress-track" style="width:80px;height:6px"><i style="width:${readyScore}%;background:var(--ac)"></i></div>
    </div>
    <p class="honesty-line">${tx("Nothing is sent by this app. You complete the employer’s form yourself.", "このアプリから送信はしません。応募は雇用主のページで行います。")}</p>

    <div class="wiz-progress" aria-hidden="true">
      <span class="wiz-dot on"></span><span class="wiz-dot on"></span><span class="wiz-dot"></span><span class="wiz-dot"></span><span class="wiz-dot"></span><span class="wiz-dot"></span><span class="wiz-dot"></span>
    </div>

    <div class="wiz-step">
      <div class="wiz-n">1</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Review application note", "応募文を確認")}</div>
        ${name ? "" : `<input class="input" id="kitName" placeholder="${tx("Your name (added to the note)", "お名前（応募文に入ります）")}" autocomplete="name" style="margin-bottom:6px">`}
        <textarea class="input" id="applyNoteBox" rows="5" style="font-size:13px"></textarea>
        <div class="btn-row" style="margin-top:6px;gap:6px">
          <button type="button" class="btn primary sm" style="flex:1" id="sheetCopy">📋 ${tx("Copy note", "応募文をコピー")}</button>
          <button type="button" class="btn secondary sm" style="flex:1" id="sheetNoteFile">📝 ${tx("Save as file", "ファイル保存")}</button>
        </div>
        ${copied ? `<p class="sub ok-line" style="margin:4px 0 0">✓ ${tx("Note copied to clipboard", "応募文をコピーしました")}</p>` : ""}
      </div>
    </div>

    <div class="wiz-step">
      <div class="wiz-n">2</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Download your resume", "履歴書をダウンロード")}</div>
        <div id="kitCvBox"></div>
      </div>
    </div>

    <div class="wiz-step">
      <div class="wiz-n">3</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Open employer website", "雇用主のページを開く")}</div>
        ${url
          ? `<a class="btn primary" style="display:block;text-align:center;text-decoration:none" href="${esc(url)}" target="_blank" rel="noopener noreferrer" id="sheetOpenUrl">🔗 ${tx("Open vacancy page", "求人ページを開く")}</a>`
          : `<p class="sub" style="margin:0">${tx("Open the job page on the site where you found it, then come back here.", "求人を見つけたサイトで応募ページを開き、ここに戻ってください。")}</p>`}
      </div>
    </div>

    <div class="wiz-step muted-step">
      <div class="wiz-n">4</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Upload resume on their form", "先方のフォームに履歴書をアップロード")}</div>
        <p class="sub" style="margin:0">${tx("On the employer page, use the file upload field and choose your CV from Downloads / Files.", "雇用主のページのアップロード欄から、ダウンロード／ファイルの履歴書を選びます。")}</p>
      </div>
    </div>

    <div class="wiz-step muted-step">
      <div class="wiz-n">5</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Paste application note", "応募文を貼り付け")}</div>
        <p class="sub" style="margin:0">${tx("Paste the note into the message / cover-letter box on the employer form.", "メッセージまたはカバーレター欄に応募文を貼り付けます。")}</p>
      </div>
    </div>

    <div class="wiz-step muted-step">
      <div class="wiz-n">6</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Submit on their website", "先方のサイトで送信")}</div>
        <p class="sub" style="margin:0">${tx("Complete any remaining fields and submit the form yourself. This app never sends applications.", "残りの項目を入力し、ご自身で送信してください。このアプリは応募を送信しません。")}</p>
      </div>
    </div>

    <div class="wiz-step">
      <div class="wiz-n">7</div>
      <div class="wiz-body">
        <div class="wiz-title">${tx("Mark as applied", "応募済みにする")}</div>
        <button type="button" class="btn primary" style="width:100%" id="sheetApplied">✅ ${tx("I submitted — mark applied", "送信したので応募済みにする")}</button>
      </div>
    </div>

    ${v22TrialChecklist(job)}
    <button type="button" class="btn ghost sm" id="sheetClose" style="margin-top:10px;width:100%">${tx("Close", "閉じる")}</button>
  </div>`;
  document.body.appendChild(el);
  v22WireSheet(el);
  const box = document.getElementById("applyNoteBox");
  let dirty = false;
  const rebuild = () => { if (!dirty) box.value = buildApplicationNote(lang, role, company, name, jobNoteContext(job)); };
  rebuild();
  box.addEventListener("input", () => { dirty = true; });
  document.getElementById("kitName")?.addEventListener("input", e => {
    name = e.target.value.trim().slice(0, 80);
    STATE.applicantName = name; persist(); rebuild();
  });
  const noteText = () => box.value;

  async function drawCvBox() {
    const host = document.getElementById("kitCvBox");
    if (!host) return;
    const m = STATE.cvFileMeta;
    if (m) {
      host.innerHTML = `<p class="sub" style="margin:0 0 6px">📄 ${esc(m.name || "resume")} · ${tx("saved on this device", "この端末に保存済み")}</p>
        <div class="btn-row" style="gap:6px">
          ${canShareFiles ? `<button type="button" class="btn secondary sm" style="flex:1" id="kitShare">📤 ${tx("Share CV + note", "履歴書＋応募文を共有")}</button>` : ""}
          <button type="button" class="btn primary sm" style="flex:1" id="kitDl">⬇️ ${tx("Download CV", "履歴書をダウンロード")}</button>
        </div>`;
      document.getElementById("kitDl")?.addEventListener("click", () => downloadMyCV());
      document.getElementById("kitShare")?.addEventListener("click", async () => {
        try {
          const files = [];
          if (STATE.cvFileMeta?.stored) {
            const blob = await getCvBlob();
            if (blob) files.push(new File([blob], STATE.cvFileMeta.name || "resume.pdf", { type: STATE.cvFileMeta.type || "application/pdf" }));
          }
          const noteBlob = new Blob([noteText()], { type: "text/plain" });
          files.push(new File([noteBlob], "application-note.txt", { type: "text/plain" }));
          if (navigator.canShare && navigator.canShare({ files })) {
            await navigator.share({ files, title: "Application", text: role });
          } else {
            downloadMyCV();
            saveBlobAs(noteBlob, "application-note.txt");
          }
        } catch (_) { downloadMyCV(); }
      });
    } else {
      host.innerHTML = `<p class="sub" style="margin:0 0 6px;color:var(--warn)">⚠ ${tx("No resume file on this device yet.", "この端末に履歴書ファイルがありません。")}</p>
        <button type="button" class="btn secondary sm" id="kitGoUpload">${tx("Upload resume first", "先に履歴書をアップロード")}</button>`;
      document.getElementById("kitGoUpload")?.addEventListener("click", () => { closeApplySheet(); setView("landing"); });
    }
  }
  drawCvBox();

  document.getElementById("sheetClose")?.addEventListener("click", closeApplySheet);
  el.addEventListener("click", e => { if (e.target === el) closeApplySheet(); });
  document.getElementById("sheetCopy").addEventListener("click", () => {
    const t = noteText();
    if (!navigator.clipboard?.writeText) { say(tx("Copy not available — select the text manually", "コピー不可。テキストを手動選択してください"), 0); return; }
    navigator.clipboard.writeText(t).then(() => say(tx("Note copied", "応募文をコピーしました"), 1)).catch(() => say(tx("Could not copy", "コピーできませんでした"), 0));
  });
  document.getElementById("sheetNoteFile").addEventListener("click", () => {
    saveBlobAs(new Blob([noteText()], { type: "text/plain;charset=utf-8" }), "application-note.txt");
    say(tx("Note saved as application-note.txt", "application-note.txt として保存しました"), 1);
  });
  document.getElementById("sheetApplied").addEventListener("click", () => { markJobApplied(job); closeApplySheet(); });
}

/* ---------- V9.4.0: apply kit for ANY job (found anywhere online) ---------- */
function renderApplyKitCard() {
  const role = getActiveRole() === "jobs in Japan" ? "" : getActiveRole();
  const ready = applyReadinessScore(null);
  const lbl = readinessLabel(ready);
  return `<div class="card accent" style="margin:10px 0">
    <div style="font-size:14px;font-weight:800">✍️ ${tx("Smart Apply Kit", "スマート応募キット")}</div>
    <p class="sub" style="margin:2px 0 6px">${tx("Get your CV and a ready note in one place, then paste and upload on the employer’s page.", "履歴書と応募文を1か所で準備し、雇用主のページで貼り付け・アップロードします。")}</p>
    <div class="sub" style="margin:0 0 8px">${tx("Apply Readiness", "応募準備度")}: <strong>${ready}%</strong> · ${tx(lbl.en, lbl.jp)} · <a href="#" data-tool="masterprofile" style="color:var(--ac)">${tx("Edit profile", "プロフィール編集")}</a></div>
    <input class="input" id="kitTitle" value="${esc(role)}" placeholder="${tx("Job title", "職種名")}" style="margin-bottom:6px">
    <input class="input" id="kitCompany" placeholder="${tx("Company (optional)", "会社名（任意）")}" style="margin-bottom:6px">
    <input class="input" id="kitUrl" inputmode="url" placeholder="${tx("Job page link (optional)", "求人ページのリンク（任意）")}" style="margin-bottom:8px">
    <button type="button" class="btn primary" id="btnKit" style="width:100%">📋 ${tx("Prepare CV + note", "履歴書＋応募文を準備")}</button>
  </div>`;
}
function wireApplyKit() {
  $("btnKit")?.addEventListener("click", () => {
    const title = ($("kitTitle")?.value || "").trim().slice(0, 120);
    const company = ($("kitCompany")?.value || "").trim().slice(0, 120);
    let url = ($("kitUrl")?.value || "").trim();
    if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
    const safe = url ? safeUrl(url) : "";
    const job = { id: "manual-" + Date.now(), title: title || tx("Job", "求人"), company, url: safe && safe !== "#" ? safe : "", location: "", source: "Added by you", workType: "unknown", roles: [] };
    copyApplicationNoteForJob(job).then(copied => showApplySheet(job, copied));
  });
}

function applyNowFlow(job) {
  if (!job) return;
  const url = safeUrl(job.url);
  // Open during the original tap so iOS Safari is less likely to block the new tab.
  if (url && url !== "#") window.open(url, "_blank", "noopener,noreferrer");
  copyApplicationNoteForJob(job).then(copied => {
    showApplySheet(job, copied);
  });
}
function applicationRouteLabel(job) {
  const url = String(job?.url || "");
  const source = String(job?.source || "").toLowerCase();
  if (/boards\.greenhouse\.io|greenhouse\.io\//i.test(url) ||
      /jobs\.lever\.co|lever\.co\//i.test(url) ||
      /ashbyhq\.com/i.test(url) ||
      /jobs\.smartrecruiters\.com/i.test(url)) {
    return tx("Employer ATS application page", "雇用主ATS応募ページ");
  }
  if (/jobicy|remotive/i.test(source) || /jobicy\.com|remotive\.com/i.test(url)) {
    return tx("External listing — employer apply route not confirmed", "外部求人掲載 — 雇用主の応募先未確認");
  }
  return tx("Employer page — verify application route", "雇用主ページ — 応募方法を確認");
}

function renderJobCard(job) {
  const score = job.matchScore || 0;
  const visaStatus = job.visaStatus || (job.visa ? "yes" : "unknown");
  const japanLanguage = job.japaneseRequirement || "unknown";
  const postedDate = job.posted ? String(job.posted).slice(0, 10) : "";
  const days = job.daysPosted != null ? job.daysPosted : null;
  const isJapan = /japan|日本|tokyo|東京|osaka|大阪/i.test(String(job.location || "") + " " + String(job.title || ""));
  const engFriendly = japanLanguage === "not_required" || japanLanguage === "english_only" || /no japanese|english only|日本語不要/i.test(String(job.description || ""));
  const easy = job.easyApply === true ? 100 : 0;
  const interview = job.interviewChance != null ? job.interviewChance : computeInterviewChance(job, score);
  const icLabel = interviewChanceLabel(interview);
  const rank = job.finalRankScore != null ? job.finalRankScore : computeFinalRankScore(job);
  const trust = [];
  trust.push(`<span class="trust live">${tx("Public feed", "公開求人フィード")}</span>`);
  trust.push(`<span class="trust verify">${tx("Verify on site", "サイトで要確認")}</span>`);
  if (visaStatus === "yes") trust.push(`<span class="trust good">${tx("Visa signal", "ビザ記載あり")}</span>`);
  else if (visaStatus === "no") trust.push(`<span class="trust risk">${tx("No visa signal", "ビザ支援なし")}</span>`);
  else trust.push(`<span class="trust muted">${tx("Visa unknown", "ビザ不明")}</span>`);
  if (engFriendly) trust.push(`<span class="trust good">${tx("English-friendly", "英語可")}</span>`);
  if (job.easyApply === true) trust.push(`<span class="trust good">${tx("Easy Apply signal", "簡単応募の記載")}</span>`);
  if (job.remote) trust.push(`<span class="trust good">${tx("Remote", "リモート")}</span>`);
  if (isJapan) trust.push(`<span class="trust good">${tx("Japan-based", "日本拠点")}</span>`);
  return `
  <article class="job-card">
    <div class="job-title">${esc(job.title)}</div>
    <div class="job-company">${esc(job.company)} · ${esc(job.location || "")}</div>
    <div class="trust-row">${trust.join("")}</div>
    <div class="score-grid" style="margin:10px 0 6px;grid-template-columns:repeat(4,1fr);gap:6px">
      <div class="score-card" style="padding:8px 4px"><div class="score-val" style="font-size:16px;color:var(--ac)">${score}%</div><div class="score-lbl" style="font-size:10px">${tx("Match", "適合")}</div></div>
      <div class="score-card" style="padding:8px 4px"><div class="score-val" style="font-size:16px">${interview}%</div><div class="score-lbl" style="font-size:10px">${tx("Fit estimate", "適合目安")}</div></div>
      <div class="score-card" style="padding:8px 4px"><div class="score-val" style="font-size:16px">${easy}</div><div class="score-lbl" style="font-size:10px">${tx("Easy Apply", "簡単応募")}</div></div>
      <div class="score-card" style="padding:8px 4px"><div class="score-val" style="font-size:16px">${rank}</div><div class="score-lbl" style="font-size:10px">${tx("Rank", "総合")}</div></div>
    </div>
    <div style="font-size:11px;margin:2px 0 6px;color:var(--mu)">
      <strong class="${icLabel.cls === "excellent" || icLabel.cls === "good" ? "good" : ""}">${tx("Profile fit estimate", "プロフィール適合目安")}</strong>
      ${days != null ? ` · ${days === 0 ? tx("Today", "本日") : days + tx("d ago", "日前")}` : (postedDate ? ` · ${esc(postedDate)}` : "")}
    </div>
    <div class="job-meta">
      <span class="badge source">${esc(job.source || "Web")}</span>
      <span class="badge ${visaStatus === "yes" ? "visa" : visaStatus === "no" ? "risk" : "source"}">${esc(visaStatusLabel(visaStatus))}</span>
      <span class="badge source">${esc(japaneseRequirementLabel(japanLanguage))}</span>
      ${job.easyApply === true ? `<span class="badge visa">${tx("Easy Apply signal", "簡単応募シグナル")}</span>` : `<span class="badge source">${esc(applicationRouteLabel(job))}</span>`}
    </div>
    <p class="sub" style="margin:6px 0">${tx("Application difficulty", "応募の難易度")}: <strong>${esc(job.applicationDifficulty || applicationDifficulty(job))}</strong> · ${tx("Listing evidence", "掲載情報の信頼度")}: ${esc(job.listingTrustLabel || "Verify employer")}</p>
    <p class="sub" style="margin:6px 0">${tx("Feed result, not a guaranteed active vacancy. Open the employer page to confirm it is still accepting applications. An ATS page is a direct application destination, not an API-based auto-apply integration.", "フィードの求人情報であり、募集中を保証するものではありません。応募受付中か雇用主ページで確認してください。ATSページは直接応募先ですが、APIによる自動応募連携ではありません。")}</p>
    ${job.language === "Japanese" || job.language === "English / Unknown" ? `<p class="sub" style="margin:6px 0">${tx("Listing language is not the same as the required working language. Use the job description to confirm.", "掲載ページの言語と必要な業務言語は別です。求人内容で確認してください。")}</p><a class="chip" href="${esc(safeUrl("https://translate.google.com/translate?sl=auto&tl=" + (STATE.settings.lang === "jp" ? "ja" : "en") + "&u=" + encodeURIComponent(job.url)))}" target="_blank" rel="noopener noreferrer">${STATE.settings.lang === "jp" ? "日本語に翻訳（外部）" : "Translate page (external)"}</a>` : ""}
    <div class="match-bar" style="margin-top:6px"><i style="width:${Math.min(100, rank)}%"></i></div>
    <p class="sub" style="margin:4px 0">${tx("Scores are local profile-fit and listing-evidence estimates, not a real interview probability, employer endorsement, or hiring guarantee.", "スコアは端末内ルールによる目安です。AI予測や採用保証ではありません。")}</p>
    <ul class="why-list" style="margin-top:8px"><li class="${job.workType === "part" || job.workType === "full" ? "good" : "miss"}">${job.workType === "part" || job.workType === "full" ? "✓" : "•"} ${esc(workTypeJobLabel(job.workType))}</li>${job.region === "overseas" ? `<li class="miss">🌏 ${tx("Outside Japan / overseas listing. Check where you may work and whether you are eligible.", "日本国外（海外）の求人です。勤務地と応募資格を確認してください。")}</li>` : ""}</ul>
    ${renderJobFlags(job)}
    ${(job.good?.length || job.miss?.length) ? `
    <div style="font-size:12px;font-weight:700;margin-top:8px;color:var(--mu)">${t("why_match")}</div>
    <ul class="why-list">
      ${(job.good||[]).map(g => `<li class="good">✓ ${esc(g)}</li>`).join("")}
      ${(job.miss||[]).map(m => `<li class="miss">• ${esc(m)}</li>`).join("")}
    </ul>` : ""}
    <div class="btn-row" style="margin-top:10px;gap:6px">
      <button type="button" class="btn primary sm" style="flex:1.4" data-apply-now="${esc(job.id)}">📋 ${tx("Prepare application", "応募準備")}</button>
      <button type="button" class="btn secondary sm" style="flex:1" data-email-apply="${esc(job.id)}">✉️ ${tx("Prepare email", "メールを準備")}</button>
    </div>
    <div class="btn-row cols-3" style="margin-top:6px;gap:6px">
      <button type="button" class="btn ghost sm" data-dl-cv>📄 ${tx("My CV", "履歴書")}</button>
      <button type="button" class="btn ghost sm" data-save-job="${esc(job.id)}">${t("save")}</button>
      <button type="button" class="btn ghost sm" data-job-applied="${esc(job.id)}">✅ ${tx("Mark applied", "応募済みにする")}</button>
    </div>
    <div class="btn-row" style="margin-top:6px">
      <button type="button" class="btn ghost sm" data-report-job="${esc(job.id)}" style="min-height:30px;font-size:11px">⚠ ${tx("Hide / flag on this device", "この端末で非表示／要確認にする")}</button>
    </div>
    <p class="sub" style="margin-top:6px;font-size:11px">${tx("Prepare application copies a note (when clipboard access is allowed) and opens the vacancy page. You must complete and submit the employer’s form yourself. Prepare email opens a draft with no employer address; add the recipient and send it yourself. Neither action marks the job as applied.", "応募準備は応募文をコピー（クリップボード利用が許可されている場合）して求人ページを開きます。応募フォームの入力と送信はご自身で行ってください。メール準備では宛先は入力されません。宛先を追加して送信してください。どちらの操作でも応募済みにはなりません。")}</p>
  </article>`;
}
function renderCompanyCard(c) {
  const tracked = (STATE.targetCompanies || []).includes(c.id);
  return `
  <article class="job-card" style="padding:12px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div>
        <div class="job-title" style="font-size:15px">${esc(c.name)}</div>
        <div class="job-company">${esc(c.industry)}</div>
      </div>
      <button type="button" class="btn sm ${tracked ? "ghost" : "secondary"}" data-target-co="${esc(c.id)}" style="min-height:32px;font-size:11px;flex-shrink:0">
        ${tracked ? t("remove_target") : t("add_target")}
      </button>
    </div>
    <div class="job-meta" style="margin-top:6px">
      ${c.tokyo ? `<span class="badge source">Tokyo</span>` : ""}
      <span class="badge source">${c.type === "foreign-friendly" ? t("foreign_friendly") : t("japanese_companies")}</span>
    </div>
  </article>`;
}

function renderJobsLegacy() {
  const jobs = STATE.jobs || [];
  const roles = getSearchRoles();
  const q = encodeURIComponent(roles[0] || "jobs");
  const tab = STATE._jobsTab || "matches";
  const coTab = STATE._coTab || "foreign";

  const foreign = FOREIGNER_FRIENDLY_COMPANIES.filter(c => c.type === "foreign-friendly");
  const japanese = FOREIGNER_FRIENDLY_COMPANIES.filter(c => c.type === "japanese");
  const list = coTab === "japanese" ? japanese : foreign;

  return `
  ${renderNextPointer(true)}
  <h2 style="margin-top:10px">${t("find_jobs")}</h2>
  <p class="sub">${tx("Public job feeds · Japan job boards · Application preparation · Tracker", "公開求人フィード · 日本の求人サイト · 応募準備 · トラッカー")}</p>

  ${tab === "easy" || tab === "matches" ? renderApplyKitCard() : ""}
  <div class="tabs-wrap" id="jobTabsWrap">
  <div class="tabs scroll" id="jobTabs" style="margin-bottom:0">
    <button type="button" class="tab ${tab === "easy" ? "on" : ""}" data-jtab="easy">${tx("🔎 Job boards", "🔎 求人サイト")}</button>
    <button type="button" class="tab ${tab === "matches" ? "on" : ""}" data-jtab="matches">${tx("Feed matches", "フィード結果")}</button>
    <button type="button" class="tab ${tab === "agency" ? "on" : ""}" data-jtab="agency">${tx("🤝 Agencies", "🤝 エージェント")}</button>
    <button type="button" class="tab ${tab === "sme" ? "on" : ""}" data-jtab="sme">${tx("🏢 SME", "🏢 中小企業")}</button>
    <button type="button" class="tab ${tab === "plan" ? "on" : ""}" data-jtab="plan">${tx("🎯 Plan", "🎯 計画")}</button>
    <button type="button" class="tab ${tab === "prep" ? "on" : ""}" data-jtab="prep">${tx("🎤 Prep", "🎤 面接準備")}</button>
    <button type="button" class="tab ${tab === "tokyo" ? "on" : ""}" data-jtab="tokyo">${tx("🏛️ Tokyo Public", "🏛️ 東京公的機関")}</button>
    <button type="button" class="tab ${tab === "boards" ? "on" : ""}" data-jtab="boards">${tx("Japan Boards", "日本ボード")}</button>
    <button type="button" class="tab ${tab === "companies" ? "on" : ""}" data-jtab="companies">${t("company_directory")}</button>
  </div>
  <div class="swipe-fade l" aria-hidden="true">‹</div>
  <div class="swipe-fade r" aria-hidden="true">›</div>
  <div class="swipe-hint" id="swipeHint" aria-hidden="true"><span class="finger">👉</span><span>${tx("Swipe for more", "スワイプで他も表示")}</span></div>
  </div>

  ${tab === "matches" ? renderMatchesTab()
  : tab === "easy" ? renderEasyTab()
  : tab === "agency" ? renderAgencyTab()
  : tab === "sme" ? renderSmeTab()
  : tab === "plan" ? renderPlanTab()
  : tab === "prep" ? renderPrepTab()
  : tab === "tokyo" ? renderTokyoPublicTab()
  : tab === "boards" ? renderBoardsTab()
  : `
  <div class="tabs" style="margin-bottom:10px">
    <button type="button" class="tab ${coTab === "foreign" ? "on" : ""}" data-cotab="foreign">${t("foreign_friendly")} (${foreign.length})</button>
    <button type="button" class="tab ${coTab === "japanese" ? "on" : ""}" data-cotab="japanese">${t("japanese_companies")} (${japanese.length})</button>
  </div>
  <p class="sub">${tx("This is an employer research list, not a list of current vacancies. It does not confirm that a company is hiring, offers visa sponsorship, or uses English at work. Check each individual vacancy.", "企業研究用のリストで、現在募集中の求人一覧ではありません。採用中か、ビザ支援があるか、英語で働けるかは保証されません。個々の求人を確認してください。")}</p>
  ${list.map(renderCompanyCard).join("")}
  `}
  `;
}

const CHECK_EXTRA = [
  { id: "gjobs", name: "Google Jobs (many sites at once)", q: "https://www.google.com/search?ibp=htl;jobs&hl=en&gl=jp&q=", suffix: "%20Japan", url: "https://www.google.com/", en: "Collects listings from many sites; each result links to the employer or board.", jp: "多数のサイトの求人をまとめて表示。各結果は雇用主・求人サイトへ。" }
];
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }

function renderJobLite(job) {
  const fit = job.fit || 0, days = job.daysPosted;
  const col = fit >= 70 ? "var(--ok)" : "var(--ac)";
  return `<article class="job-card" style="padding:12px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
      <div style="min-width:0"><div class="job-title" style="font-size:15px">${esc(job.title)}</div>
        <div class="job-company">${esc(job.company)} · ${esc(job.location || "")}</div></div>
      <div style="text-align:center;flex-shrink:0"><div style="font-size:20px;font-weight:800;color:${col}">${fit}%</div><div class="sub" style="font-size:10px;margin:0">${tx("Fit", "適合")}</div></div>
    </div>
    ${(job.fitWhy || []).length ? `<ul class="why-list" style="margin:6px 0">${job.fitWhy.slice(0, 2).map(w => `<li class="good">✓ ${esc(w)}</li>`).join("")}</ul>` : ""}
    <div class="job-meta" style="margin-bottom:8px"><span class="badge source">${esc(job.source || "Feed")}</span>${days != null ? `<span class="badge source">${days === 0 ? tx("Today", "本日") : days + tx("d ago", "日前")}</span>` : ""}<span class="badge source">${esc(job.visaStatus === "yes" ? "Visa signal found" : job.visaStatus === "no" ? "No visa support stated" : "Visa: unknown")}</span>${job.easyApply ? `<span class="badge visa">⚡ Easy Apply</span>` : ""}</div>
    <button type="button" class="btn primary" style="width:100%" data-apply-now="${esc(job.id)}">${job.easyApply === true ? "⚡ " + tx("Open confirmed Easy Apply", "確認済みの簡単応募を開く") : "↗ " + tx("Open listing & check application", "求人ページを開いて応募方法を確認")}</button>
    <div class="btn-row" style="margin-top:6px;gap:6px">
      <button type="button" class="btn ghost sm" data-save-job="${esc(job.id)}">${t("save")}</button>
      <button type="button" class="btn ghost sm" data-job-applied="${esc(job.id)}">✅ ${tx("Applied", "応募済み")}</button>
      <button type="button" class="btn ghost sm" data-report-job="${esc(job.id)}">🚫 ${tx("Not relevant", "不要")}</button>
    </div>
  </article>`;
}

/* ========== V20.0 Jobs: Apply now + Search & check + next-step rail ========== */
const INSTITUTIONAL_APPLY = [
  { id: "mofa", flag: "🇯🇵", name: "Ministry of Foreign Affairs (MOFA)",
    applyUrl: "https://www.mofa.go.jp/mofaj/annai/saiyo/index.html",
    note_en: "MOFA 採用情報 — submit via official form / email.",
    note_jp: "外務省 採用情報 — 公式フォームまたはメールで応募。",
    channels: ["official form", "email"] },
  { id: "jetro", flag: "🌏", name: "JETRO",
    applyUrl: "https://www.jetro.go.jp/recruit/",
    note_en: "JETRO recruitment portal.", note_jp: "ジェトロ採用ページ。",
    channels: ["portal"] },
  { id: "jica", flag: "🌍", name: "JICA",
    applyUrl: "https://www.jica.go.jp/recruit/",
    note_en: "JICA mid-career recruitment.", note_jp: "JICA 中途採用。",
    channels: ["portal"] },
  { id: "tokyo_foreigner", flag: "🇯🇵", name: "Tokyo Employment Service Center for Foreigners",
    applyUrl: "https://jsite.jil.go.jp/tokyo-foreigner/",
    note_en: "Public service: counseling + job matching for foreign residents.",
    note_jp: "外国人向け公共職業相談・求人紹介。",
    channels: ["in-person", "phone"] },
  { id: "embassies", flag: "🏛️", name: "Foreign embassies in Tokyo",
    applyUrl: "https://www.mofa.go.jp/about/emb_cons/protocol.html",
    note_en: "Directory of embassies — each publishes its own vacancies.",
    note_jp: "在京大使館一覧 — 各館の求人ページを確認。",
    channels: ["per-embassy"] },
  { id: "foreign_companies", flag: "🏙️", name: "Foreign companies in Tokyo",
    applyUrl: "https://www.tokyodev.com/companies",
    note_en: "Directory of international employers (TokyoDev index as entry).",
    note_jp: "外資系企業ディレクトリ（TokyoDev ほか）。",
    channels: ["per-company"] }
];

const V20_GH_BOARDS = ["mercari", "rakuten", "smartnews", "lycorp", "freee", "moneyforward", "airbnb", "stripe", "figma", "tripadvisor", "klook", "getyourguide", "skyscanner"];
const V20_LEVER = ["smartnews", "spotify", "netflix", "shopify"];
const V20_ASHBY = ["notion", "supabase", "ramp", "linear"];
const V20_SMARTREC = ["rakuten"];

function renderNextStepRail() {
  const NEXT_RAIL = [
    { id: "resume", label: () => tx("1 · Resume & Profile Ready", "1 · 履歴書・プロフィール準備"),
      done: () => !!(STATE.cvText || STATE.cvFileMeta),
      hint: () => tx("Upload resume in Tools → My CV (keep senior identity)", "ツール → 履歴書（シニアのまま維持）") },
    { id: "openings", label: () => tx("2 · Review Top Executive Openings", "2 · エグゼクティブ求人を確認"),
      done: () => !!(STATE._lastLiveOpenings && STATE._lastLiveOpenings.length),
      hint: () => tx("Tap Refresh live openings (Director / GM / partnerships)", "ライブ求人を更新（Director / GM 等）") },
    { id: "apply", label: () => tx("3 · Apply with Note", "3 · 応募文で応募"),
      done: () => !!(STATE.masterNote && (STATE.cvFileMeta || STATE.cvText)),
      hint: () => STATE.masterNote
        ? tx("Use Attach CV + Open apply page on a match", "一致求人で履歴書添付＋応募ページ")
        : tx("Missing default note — write it in A3 below or in Tools to reach 100% readiness", "応募文が未設定 — 下のA3またはツールで書いて準備度100%へ") },
    { id: "inst", label: () => tx("4 · Direct Institutional Apply", "4 · 公的機関へ直接応募"),
      done: () => {
        const a = STATE.applications || {};
        return Object.values(a).some(x => Array.isArray(x) && x.length);
      },
      hint: () => tx("MOFA · JETRO · JICA · Embassies — section A2 below", "外務省・ジェトロ・JICA・大使館 — 下のA2") }
  ];
  let current = NEXT_RAIL.findIndex(s => !s.done());
  if (current < 0) current = NEXT_RAIL.length - 1;
  const dots = NEXT_RAIL.map((s, i) => {
    const done = s.done();
    const on = i === current;
    const cls = done ? "ok" : on ? "on" : "";
    return `<span class="next-dot ${cls}" title="${esc(s.label())}">${done ? "✓" : (i + 1)}</span>`;
  }).join('<span class="next-line"></span>');
  return `<div class="card next-rail" style="margin:8px 0;padding:12px">
    <div class="next-dots" style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:8px">${dots}</div>
    <div style="font-size:13px;font-weight:700">${NEXT_RAIL[current].label()}</div>
    <p class="sub" style="margin:2px 0 0">${NEXT_RAIL[current].hint()}</p>
  </div>`;
}

function normalizeFeedJob(raw, source) {
  if (!raw) return null;
  const title = raw.title || raw.text || raw.name || "";
  if (!title) return null;
  const company = raw.company || raw.companyName || raw.company_name || source || "";
  const loc = raw.location || raw.locations || raw.city || (Array.isArray(raw.categories) ? "" : "") || "";
  const locStr = typeof loc === "string" ? loc : (Array.isArray(loc) ? loc.map(x => x.name || x).join(", ") : (loc.name || ""));
  const url = raw.absolute_url || raw.hostedUrl || raw.applyUrl || raw.url || raw.jobUrl || raw.absoluteUrl || "";
  const desc = raw.description || raw.content || raw.fullDescription || raw.jobDescription || "";
  const job = {
    id: "v20-" + source + "-" + (raw.id || raw.guid || title).toString().slice(0, 40) + "-" + Math.abs(hashStr(title + company + url) % 1e9),
    title: String(title).slice(0, 200),
    company: String(company).slice(0, 120),
    location: String(locStr).slice(0, 160),
    description: String(desc).slice(0, 2000),
    url: url,
    applyUrl: url,
    source: source,
    workType: raw.workplaceType || raw.type || "unknown",
    region: /japan|tokyo|osaka|remote.*japan|日本|東京/i.test(locStr + " " + title + " " + desc) ? "japan" : "other",
    visaStatus: "unknown",
    roles: []
  };
  return job;
}
function hashStr(s) {
  let h = 0;
  const t = String(s || "");
  for (let i = 0; i < t.length; i++) h = ((h << 5) - h) + t.charCodeAt(i) | 0;
  return h;
}

async function recommendLiveOpenings() {
  const active = getActiveRole();
  const kw = encodeURIComponent((active && active !== "jobs in Japan") ? active : "Japan");
  const requests = [];
  V20_GH_BOARDS.forEach(board => {
    requests.push({
      name: "GH:" + board,
      url: "https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs",
      map: (d) => {
        const jobs = (d && d.jobs) || (Array.isArray(d) ? d : []) || [];
        return jobs.map(j => {
          const x = normalizeFeedJob({
            id: j.id, title: j.title, location: j.location?.name || "",
            absolute_url: j.absolute_url, description: (j.departments || []).map(x => x.name).join(" ")
          }, "Greenhouse · " + board);
          return x;
        }).filter(Boolean);
      }
    });
  });
  V20_LEVER.forEach(site => {
    requests.push({
      name: "Lever:" + site,
      url: "https://api.lever.co/v0/postings/" + site + "?mode=json",
      map: (d) => (Array.isArray(d) ? d : []).map(j => normalizeFeedJob({
        id: j.id, title: j.text, location: (j.categories && j.categories.location) || "",
        absolute_url: j.hostedUrl || j.applyUrl, description: j.descriptionPlain || "",
        company: site, workplaceType: j.categories && j.categories.commitment
      }, "Lever · " + site)).filter(Boolean)
    });
  });
  V20_ASHBY.forEach(org => {
    requests.push({
      name: "Ashby:" + org,
      url: "https://api.ashbyhq.com/posting-api/job-board/" + org,
      map: (d) => {
        const jobs = (d && d.jobs) || [];
        return jobs.map(j => normalizeFeedJob({
          id: j.id, title: j.title, location: j.location || (j.address && j.address.postalAddress) || "",
          absolute_url: j.jobUrl || j.applyUrl, description: j.descriptionPlain || "",
          company: org
        }, "Ashby · " + org)).filter(Boolean);
      }
    });
  });
  requests.push({
    name: "Jobicy",
    url: "https://jobicy.com/api/v2/remote-jobs?count=50&geo=japan",
    map: (d) => {
      const jobs = (d && d.jobs) || [];
      return jobs.map(j => normalizeFeedJob({
        id: j.id, title: j.jobTitle, company: j.companyName, location: j.jobGeo || "Japan",
        absolute_url: j.url, description: j.jobDescription || "", workplaceType: j.jobType
      }, "Jobicy")).filter(Boolean);
    }
  });
  requests.push({
    name: "Remotive",
    url: "https://remotive.com/api/remote-jobs?search=" + kw,
    map: (d) => {
      const jobs = (d && d.jobs) || [];
      return jobs.map(j => normalizeFeedJob({
        id: j.id, title: j.title, company: j.company_name, location: j.candidate_required_location || "",
        absolute_url: j.url, description: j.description || "", workplaceType: j.job_type
      }, "Remotive")).filter(Boolean);
    }
  });

  const settled = await Promise.allSettled(requests.map(async r => {
    const data = await jget(r.url, 9000);
    if (!data) return [];
    try { return r.map(data) || []; } catch { return []; }
  }));

  let raw = [];
  settled.forEach(s => { if (s.status === "fulfilled" && Array.isArray(s.value)) raw = raw.concat(s.value); });

  const activeRole = getActiveRole();
  const wantsPart = (STATE.onboarding?.workTypes || []).includes("part") || (typeof v22tf === "function" && v22tf().type === "part");
  const noResume = !STATE.cvText && !STATE.cvFileMeta;
  const serviceRole = /restaurant|café|cafe|retail|hotel|warehouse|cleaning|staff|アルバイト|ホール|コンビニ|清掃|倉庫/i.test(String(activeRole || ""));
  const seenUrl = new Set();
  const seenCompany = new Set();
  const filtered = [];
  for (const job of raw) {
    if (!job || !job.title) continue;
    const urlKey = (job.url || job.applyUrl || job.title).toString().split("?")[0].toLowerCase();
    if (seenUrl.has(urlKey)) continue;
    seenUrl.add(urlKey);
    const japanOk = typeof isJapanEligibleListing === "function" ? isJapanEligibleListing(job) : (typeof isJapanListing === "function" ? isJapanListing(job) : true);
    if (!japanOk && !(selectedLocations().includes("Overseas"))) continue;
    if (typeof locationAllowed === "function" && !locationAllowed(job)) continue;
    if (typeof workTypeAllowed === "function" && !workTypeAllowed(job)) continue;
    // Role filter: strict for professional resume path; soft for part-time / no-resume / service roles
    if (activeRole && activeRole !== "jobs in Japan" && !wantsPart && !noResume && !serviceRole) {
      if (typeof jobMatchesSelectedRole === "function" && !jobMatchesSelectedRole(job, activeRole)) {
        const rd = roleDomain(activeRole);
        const jd = jobDomain(job);
        if (!domainsCompatible(rd, jd)) continue;
      }
    }
    // Soft boost for service keywords when user wants restaurant/retail/etc.
    if ((wantsPart || serviceRole) && activeRole) {
      const blob = `${job.title || ""} ${job.description || ""}`.toLowerCase();
      const roleL = String(activeRole).toLowerCase();
      if (/restaurant|café|cafe|ホール|飲食/.test(roleL) && /restaurant|café|cafe|food|hospitality|hall|server|kitchen|飲食|ホール|カフェ/.test(blob)) job._softBoost = 12;
      else if (/retail|convenience|販売|コンビニ/.test(roleL) && /retail|store|shop|cashier|convenience|販売|コンビニ|レジ/.test(blob)) job._softBoost = 12;
      else if (/hotel|front/.test(roleL) && /hotel|front desk|hospitality|guest|ホテル|フロント/.test(blob)) job._softBoost = 12;
      else if (/warehouse|物流|倉庫/.test(roleL) && /warehouse|logistic|picker|倉庫|物流|軽作業/.test(blob)) job._softBoost = 12;
    }
    const yrs = STATE.dna?.yrs || 0;
    const senior = !wantsPart && !noResume && (yrs >= 10 || STATE.dna?.seniority === "executive" || /executive_leader|travel_executive/i.test(STATE.dna?.archetype?.id || ""));
    if (senior && /\bassistant\b|\bjunior\b|\bclerk\b|receptionist|\bcoordinator\b|\bspecialist\b|\brepresentative\b|support agent|entry[- ]level|intern\b|trainee|front desk/i.test(job.title || "")) continue;

    const scored = scoreJobMatch(job, STATE.profile, STATE.targetDNA, STATE.onboarding);
    const score = (scored && typeof scored === "object" && scored.score != null)
      ? Number(scored.score)
      : (typeof scored === "number" ? scored : 50);
    let safeScore = Number.isFinite(score) ? Math.min(98, Math.max(0, Math.round(score))) : 50;
    if (job._softBoost) safeScore = Math.min(98, safeScore + job._softBoost);
    job.matchScore = safeScore;
    job.fit = safeScore;
    if (scored && typeof scored === "object") {
      job.matchGood = scored.good;
      job.matchMiss = scored.miss;
      job.japanReady = scored.japanReady;
    }
    job.applyUrl = job.applyUrl || job.url;
    filtered.push(job);
  }
  filtered.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
  // One job per company, then cap at 25
  const unique = [];
  for (const job of filtered) {
    const co = String(job.company || job.source || "unknown").trim().toLowerCase();
    if (co && seenCompany.has(co)) continue;
    if (co) seenCompany.add(co);
    unique.push(job);
    if (unique.length >= 25) break;
  }
  return unique;
}

function renderOpeningCard(job) {
  const rawScore = job.matchScore != null ? job.matchScore : (job.fit || 0);
  const score = Number.isFinite(Number(rawScore)) ? Math.round(Number(rawScore)) : 50;
  const readyRaw = applyReadinessScore(job);
  const ready = Number.isFinite(Number(readyRaw)) ? Math.round(Number(readyRaw)) : 40;
  const lab = readinessLabel(ready);
  const visa = job.visaStatus === "yes" ? tx("Visa signal", "ビザ記載") : job.visaStatus === "no" ? tx("No visa stated", "ビザ支援なし") : tx("Visa: unknown", "ビザ：不明");
  const readyText = tx(lab.en, lab.jp);
  return `<article class="card rec-card" style="margin:8px 0;padding:12px">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
      <div>
        <div style="font-weight:800;font-size:14px">${esc(job.title)}</div>
        <div class="sub">${esc(job.company || "")}${job.location ? " · " + esc(job.location) : ""}</div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:800;color:var(--ac)">${score}%</div>
        <div class="sub">${tx("Match", "一致")}</div>
      </div>
    </div>
    <div class="chip-row" style="margin:8px 0;gap:6px">
      ${job._pro && job._tier === 3 ? `<span class="chip" style="border-color:var(--ac,#F5B400);color:var(--ac,#F5B400)">★ ${tx("Role + industry match", "職種・業界一致")}</span>` : job._pro && job._tier === 2 ? `<span class="chip">${tx("Industry match", "業界一致")}</span>` : ""}
      <span class="chip">${esc(!job.workType || job.workType === "unknown" ? tx("Type not stated", "勤務形態：記載なし") : job.workType)}</span>
      ${job.hourlyWage ? `<span class="chip">¥${Number(job.hourlyWage).toLocaleString("en-US")}${job.wageMax && job.wageMax !== job.hourlyWage ? "–¥" + Number(job.wageMax).toLocaleString("en-US") : ""}/h</span>` : ""}
      <span class="chip">${esc(visa)}</span>
      <span class="chip ${lab.cls}">${tx("Ready", "準備")} ${ready}% · ${esc(readyText)}</span>
      <span class="chip source">${esc(job.source || "")}</span>
    </div>
    <div class="btn-row" style="gap:6px;flex-wrap:wrap">
      <button type="button" class="btn secondary sm" data-attach-cv="${esc(job.id)}">📎 ${tx("Attach my CV", "履歴書を付ける")}</button>
      <button type="button" class="btn secondary sm" data-use-note="${esc(job.id)}">✍ ${tx("Use my default note", "応募文を使う")}</button>
      <button type="button" class="btn primary sm" data-open-apply="${esc(job.id)}">🚀 ${tx("Open apply page", "応募ページを開く")}</button>
    </div>
    <p class="sub" style="margin:8px 0 0;font-size:11px">${tx("Openings are refreshed from public ATS feeds. Apply on the employer page — FindJob Now never auto-submits.", "公開ATSフィードから更新。応募は雇用主ページで行います — 自動送信はしません。")}</p>
  </article>`;
}

function renderInstitutionalTrack() {
  const arabic = typeof profileHasArabic === "function" && profileHasArabic();
  const title = arabic
    ? tx("A2 · Institutional & Embassy Direct (Arabic priority)", "A2 · 公的機関・大使館ダイレクト（アラビア語優先）")
    : tx("A2 · Institutional direct-apply", "A2 · 公的・機関の直接応募");
  const blurb = arabic
    ? tx("Native Arabic is a strong fit for embassies, MOFA-related paths, JETRO/JICA, and Middle East trade. Prepare CV + note here; submit on the official site.", "ネイティブのアラビア語は大使館・外務省関連・ジェトロ/JICA・中東ビジネスで強みです。履歴書と応募文を準備し、公式サイトで提出してください。")
    : tx("These portals require a form or email. The app prepares your CV + note; you submit on the official site.", "フォームまたはメールが必要です。アプリは履歴書と応募文を準備し、送信は公式サイトで行います。");
  return `<div style="margin-top:14px" class="${arabic ? "card accent" : ""}">
    <div style="font-size:14px;font-weight:800;padding:${arabic ? "12px 12px 0" : "0"}">🏛️ ${title}</div>
    <p class="sub" style="margin:4px ${arabic ? "12px" : "0"} 8px">${blurb}</p>
    <div class="chip-row" style="flex-wrap:nowrap;overflow-x:auto;gap:8px;padding-bottom:6px">
      ${INSTITUTIONAL_APPLY.map(inst => `
        <div class="card" style="min-width:220px;max-width:260px;padding:10px;flex:0 0 auto">
          <div style="font-weight:700;font-size:13px">${inst.flag} ${esc(inst.name)}</div>
          <p class="sub" style="margin:4px 0 8px;font-size:11px">${esc(tx(inst.note_en, inst.note_jp))}</p>
          <div class="btn-row" style="gap:4px;flex-wrap:wrap">
            ${inst.channels.includes("email") ? `<button type="button" class="btn secondary sm" data-inst-mailto="${esc(inst.id)}">📎 ${tx("Attach CV + note to email", "メール用にCV+メモ")}</button>` : ""}
            <a class="btn primary sm" href="${esc(safeUrl(inst.applyUrl))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">↗ ${tx("Open page", "ページを開く")}</a>
          </div>
        </div>`).join("")}
    </div>
  </div>`;
}

function renderMasterNoteEditor() {
  const note = STATE.masterNote || "";
  return `<details class="card" style="margin-top:12px" open>
    <summary style="font-weight:700;cursor:pointer">✍ ${tx("A3 · Default application note", "A3 · 標準の応募文")}</summary>
    <div style="padding-top:8px">
      <p class="sub" style="margin:0 0 6px">${tx("This note is used for every job. {{role}} and {{company}} are replaced automatically on each application.", "この応募文はすべての求人に使われます。{{role}}と{{company}}は応募ごとに自動で置き換わります。")}</p>
      <div class="btn-row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">
        <button type="button" class="btn secondary sm" id="btnNoteGenEn">✨ ${tx("Generate English", "英語で作成")}</button>
        <button type="button" class="btn secondary sm" id="btnNoteGenJp">✨ ${tx("Generate 日本語", "日本語で作成")}</button>
        <button type="button" class="btn secondary sm" id="btnNoteCopy">📋 ${tx("Copy", "コピー")}</button>
      </div>
      <textarea class="input" id="v20MasterNote" rows="9" style="width:100%;resize:vertical">${esc(note)}</textarea>
      <div class="sub" style="display:flex;justify-content:space-between;margin-top:4px">
        <span id="v20NoteCount">${note.length}</span>
        <span class="chip">${tx("Saved on this device", "この端末に保存")}</span>
      </div>
    </div>
  </details>`;
}

function renderApplySection() {
  ensureDefaultNote();
  const active = getActiveRole();
  const openingsAll = STATE._lastLiveOpenings || [];
  const openings = filteredJobs(v22VisibleOpenings(openingsAll));
  const at = STATE._lastLiveOpeningsAt ? new Date(STATE._lastLiveOpeningsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const p = STATE.profile || {};
  const langs = (p.languages || []).filter(l => l.rank >= 3).map(l => l.lang + (l.rank === 5 ? " (native)" : "")).join(" · ");
  const wantsPart = (STATE.onboarding?.workTypes || []).includes("part") || (typeof v22tf === "function" && v22tf().type === "part");
  const loc = (selectedLocations()[0] || STATE.onboarding?.location || "Tokyo");
  const gen = typeof generateJpKeywords === "function" ? generateJpKeywords(active, wantsPart ? "part" : "full", loc) : null;
  const pro = v22IsProMode();
  const tierBoards = (gen && typeof buildTieredBoardLinks === "function")
    ? buildTieredBoardLinks(gen.primary, gen.locJp, wantsPart).filter(b => b.tier === 1).slice(0, 5)
    : [];
  return `
  ${renderNextStepRail()}
  ${!(STATE.masterNote || "").trim() ? `<div class="card accent" id="v21NoteWarn" style="margin:8px 0;padding:16px;border:3px solid var(--ac,#F5B400)">
    <div style="font-size:20px;font-weight:900;line-height:1.3;color:var(--ac,#F5B400)">⚠ ${tx("Missing Default Note! Write it in Tools to hit 100% Readiness.", "標準の応募文がありません！ツールで書いて準備度100%を目指しましょう。")}</div>
    <p class="sub" style="margin:8px 0 10px">${tx("A short default note helps every application. Write it here (A3) or in Tools.", "短い標準の応募文があると毎回の応募がスムーズです。A3またはツールで作成できます。")}</p>
    <button type="button" class="btn primary" id="btnJumpNote" style="width:100%">✍ ${tx("Create my default note now", "標準の応募文を今すぐ作成")}</button>
  </div>` : ""}
  ${STATE.masterNoteAuto && (STATE.masterNote || "").trim() ? `<div class="card" style="margin:8px 0;padding:12px;border:2px solid #3FB68B">
    <div style="font-weight:800;color:#3FB68B">✓ ${tx("Default note ready — used for every job", "標準の応募文を作成済み — すべての求人に使用")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx("Auto-created from your CV. Review and edit it in A3; role and company are filled in per job.", "CVから自動作成しました。A3で確認・編集できます。職種と会社名は求人ごとに自動入力されます。")}</p>
    <button type="button" class="btn secondary sm" id="btnJumpNote2">✍ ${tx("Review / edit note", "応募文を確認・編集")}</button>
  </div>` : ""}
  <div class="card" style="margin:8px 0;padding:12px">
    <div style="font-size:14px;font-weight:800">⚡ ${tx("Apply now — real openings", "今すぐ応募 — 実際の求人")}</div>
    <p class="sub" style="margin:4px 0 8px">${tx("Automatic recommendations from public job feeds. Ranked for your role. You always submit on the employer site.", "公開フィードから自動おすすめ。職種に合わせて並べ替え。送信は常に雇用主サイトで行います。")}</p>
    <div style="font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--ac)">${STATE.cvText || STATE.cvFileMeta ? tx("FROM YOUR RESUME", "履歴書から") : tx("FROM YOUR SELECTIONS", "選択条件から")}</div>
    <p class="sub" style="margin:4px 0 8px">${p.yrs ? `<strong>${p.yrs}+ ${tx("yrs", "年")}</strong>` : ""}${langs ? " · " + esc(langs) : ""}${active ? " · " + esc(active) : ""}${p.seniority ? " · " + esc(p.seniority) : ""}</p>
    ${renderRolePicker(false)}
    ${v22ProfileSummary()}
    <button type="button" class="btn primary" id="btnSearchJobs" style="width:100%" ${STATE._liveBusy ? "disabled" : ""}>
      ${STATE._liveBusy ? tx("Refreshing live openings…", "ライブ求人を更新中…") : tx("🔄 Refresh live openings", "🔄 ライブ求人を更新")}
    </button>
    ${at ? `<p class="sub" style="margin:6px 0 0;font-size:11px">${tx("Updated", "更新")}: ${at} · ${openings.length} ${tx("shown", "件表示")}</p>` : ""}
  </div>

  ${v22FilterBar()}
  <div style="margin-top:12px">
    ${STATE._liveBusy ? `<p class="sub">${tx("Fetching real Japan openings (job boards + ATS + remote feeds)…", "日本の求人を取得中（求人サイト＋ATS＋リモートフィード）…")}</p>` : ""}
    ${openings.length ? renderLiveOpenings(openings) : openingsAll.length ? `<div class="card" style="padding:14px;margin-top:8px"><p class="sub" style="margin:0">${tx("No opening matches the current filters — change the chips above.", "現在の条件に合う求人がありません。上のチップを変更してください。")}</p></div>` : (STATE._lastLiveOpeningsAt && !STATE._liveBusy) ? `${renderLiveOpenings([])}<button type="button" class="btn primary sm" id="btnSearchJobsEmpty">🔄 ${tx("Fetch real openings now", "実際の求人を取得")}</button>` : `<div class="card" style="padding:14px;margin-top:8px"><p class="sub" style="margin:0 0 8px">${tx("Loading recommendations… or tap Refresh. Public feeds cover part of the market — Japanese boards below help for part-time and local roles.", "おすすめを読み込み中…または「更新」をタップ。公開フィードは市場の一部です。パート・地元求人は下の日本語サイトが有効です。")}</p>
      <button type="button" class="btn primary sm" id="btnSearchJobsEmpty" ${STATE._liveBusy ? "disabled" : ""}>🔄 ${tx("Fetch real openings now", "実際の求人を取得")}</button>
    </div>`}
  </div>

  ${v22TransferBlock()}
  ${v22MarketSearch()}
  ${v22EmployerDirectory()}
  ${pro ? "" : v22PartTimeBlock()}
  ${!pro && gen ? renderJpKeywordBar(gen.pairs || gen.keywordsWithLoc, gen.primary) : ""}
  ${!pro && tierBoards.length ? `<div class="card" style="margin-top:10px;padding:12px">
    <div style="font-size:13px;font-weight:800">② ${tx("Search Japanese boards (second option)", "日本語求人サイトで検索（2番目の方法）")}</div>
    <p class="sub" style="margin:4px 0 8px;font-size:11px">${tx("Open a board with your Japanese keywords pre-filled when feeds have few matches.", "フィードが少ないときは、日本語キーワード入りで求人サイトを開いてください。")}</p>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px">${tierBoards.map(b =>
      `<a class="chip board-chip" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(b.name)}</a>`
    ).join("")}</div>
  </div>` : ""}

  ${renderInstitutionalTrack()}
  ${renderMasterNoteEditor()}
  ${typeof renderAddJobByUrlCard === "function" ? renderAddJobByUrlCard() : ""}
  <p class="sub" style="margin:12px 0 0">${tx("More boards, agencies, and keyword search:", "他の求人ボード・エージェント・キーワード検索：")}
    <button type="button" class="btn secondary sm" data-jsec="check">🔎 ${tx("Search & check", "探して確認")}</button>
  </p>`;
}

function renderCheckSection() {
  const active = getActiveRole();
  return `
  ${renderNextStepRail()}
  <div class="card" style="margin:8px 0;padding:12px;background:rgba(128,128,128,.08)">
    <div style="font-size:14px;font-weight:800">🔎 ${tx("Search & check", "探して確認")}</div>
    <p class="sub" style="margin:4px 0 0">${tx("Search-only. These sites do not accept one-click CV + note from FindJob Now.", "検索専用。これらのサイトはFindJob Nowからのワンクリック履歴書＋メモ応募に対応していません。")}</p>
  </div>
  ${v22FilterBar()}
  ${v22PartTimeBlock()}
  ${renderRolePicker(false)}
  ${typeof renderArabicJapanSearchCard === "function" ? renderArabicJapanSearchCard() : ""}
  ${typeof renderKeywordPackCard === "function" ? renderKeywordPackCard(active) : ""}
  ${typeof renderTravelEmployerDirectory === "function" ? renderTravelEmployerDirectory(active) : ""}
  <div class="card" style="margin-top:10px;padding:12px">
    <div style="font-size:13px;font-weight:800">${tx("Japan job boards (open & search)", "日本の求人ボード（開いて検索）")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px;margin-top:8px">${(typeof boardSearchLinks === "function" ? boardSearchLinks(active) : []).map(b =>
      `<a class="chip board-chip" href="${esc(safeUrl(b.u))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${esc(b.n)}</a>`
    ).join("")}</div>
  </div>
  <div class="card accent" style="margin-top:10px;padding:12px">
    <strong>🏛️ ${tx("Official & public", "公的機関")}</strong>
    <div class="chip-row" style="flex-wrap:wrap;gap:6px;margin-top:8px">
      ${INSTITUTIONAL_APPLY.map(i => `<a class="chip" href="${esc(safeUrl(i.applyUrl))}" target="_blank" rel="noopener" data-track-link style="text-decoration:none">${i.flag} ${esc(i.name)}</a>`).join("")}
    </div>
  </div>
  <button type="button" class="btn primary" data-jsec="apply" style="width:100%;margin-top:12px">⚡ ${tx("Back to Apply now", "今すぐ応募に戻る")}</button>`;
}

function renderJobs() {
  const sec = STATE._jobsSection || "apply";
  const n = v22VisibleOpenings(STATE._lastLiveOpenings || []).length;
  return `
  <h2 style="margin-top:10px">${t("find_jobs")}</h2>
  <div class="tabs" style="margin:6px 0 4px">
    <button type="button" class="tab ${sec === "apply" ? "on" : ""}" data-jsec="apply">⚡ ${tx("Apply now", "今すぐ応募")}${n ? ` (${n})` : ""}</button>
    <button type="button" class="tab ${sec === "check" ? "on" : ""}" data-jsec="check">🔎 ${tx("Search & check", "探して確認")}</button>
  </div>
  ${sec === "check" ? renderCheckSection() : renderApplySection()}`;
}

async function refreshLiveOpeningsV20() {
  // V22.3.0: delegate to the new real-Japan-jobs pipeline (no forced navigation on manual refresh)
  return loadJobsAfterSetup({ navigate: false });
}
/** Legacy (v22.2.x) refresh, kept for reference / emergency fallback. */
async function refreshLiveOpeningsLegacyV22() {
  if (STATE._liveBusy) return;
  STATE._liveBusy = true;
  render();
  try {
    const list = await recommendLiveOpenings();
    let merged = list.slice();
    // Part-time / no-resume: pull real JP listings (Baitoru / Indeed) when Apify token is set
    const wantsPart = (STATE.onboarding?.workTypes || []).includes("part") || (typeof v22tf === "function" && v22tf().type === "part");
    const noResume = !STATE.cvText && !STATE.cvFileMeta;
    if ((wantsPart || noResume) && typeof fetchApifyPartTimeJobs === "function" && typeof getApifyToken === "function" && getApifyToken()) {
      try {
        const role = (typeof getActiveRole === "function" ? getActiveRole() : "") || STATE.onboarding?.desiredRole || "アルバイト";
        const loc = (typeof selectedLocations === "function" && selectedLocations()[0]) || STATE.onboarding?.location || "Tokyo";
        const gen = typeof generateJpKeywords === "function" ? generateJpKeywords(role, "part", loc) : null;
        const kw = (gen && gen.keywords[0]) || (typeof roleToJapanese === "function" ? roleToJapanese(role) : role);
        const locJp = (gen && gen.locJp) || (typeof locToJapanese === "function" ? locToJapanese(loc) : "東京");
        const apify = await fetchApifyPartTimeJobs(kw, locJp);
        const seenUrl = new Set(merged.map(j => (j.url || j.applyUrl || "").split("?")[0].toLowerCase()));
        const seenCo = new Set(merged.map(j => String(j.company || "").toLowerCase()).filter(Boolean));
        for (const j of apify) {
          const u = (j.url || j.applyUrl || "").split("?")[0].toLowerCase();
          const co = String(j.company || "").toLowerCase();
          if (u && seenUrl.has(u)) continue;
          if (co && seenCo.has(co)) continue;
          if (u) seenUrl.add(u);
          if (co) seenCo.add(co);
          j.matchScore = j.matchScore || 72;
          j.fit = j.fit || j.matchScore;
          j.workType = j.workType || "part";
          merged.push(j);
        }
      } catch (e) { console.warn("apify merge", e); }
    }
    // Company uniqueness + cap 25 (Apify items first when part-time so real local jobs surface)
    if (wantsPart || noResume) {
      merged.sort((a, b) => {
        const ap = /バイトル|Indeed|baitoru|apify/i.test(String(a.source || "")) ? 1 : 0;
        const bp = /バイトル|Indeed|baitoru|apify/i.test(String(b.source || "")) ? 1 : 0;
        if (bp !== ap) return bp - ap;
        return (b.matchScore || 0) - (a.matchScore || 0);
      });
    } else {
      merged.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    }
    const seenCo2 = new Set();
    const final = [];
    for (const j of merged) {
      const co = String(j.company || j.source || "unknown").trim().toLowerCase();
      if (co && seenCo2.has(co)) continue;
      if (co) seenCo2.add(co);
      final.push(j);
      if (final.length >= 25) break;
    }
    STATE._lastLiveOpenings = final;
    STATE._lastLiveOpeningsAt = Date.now();
    STATE._apifyJobs = final.filter(j => /バイトル|Indeed|apify/i.test(String(j.source || "")));
    const byId = new Map((STATE.jobs || []).map(j => [j.id, j]));
    final.forEach(j => byId.set(j.id, j));
    STATE.jobs = [...byId.values()];
    persist();
    jobSay(tx(`${final.length} best-fit openings ready`, `おすすめ求人 ${final.length}件`), 1);
  } catch (e) {
    jobSay(tx("Could not refresh openings. Try again.", "求人を更新できませんでした。再試行してください。"), 0);
  } finally {
    STATE._liveBusy = false;
    render();
  }
}

function wireV20ApplyCards() {
  $$("[data-attach-cv]").forEach(btn => {
    btn.addEventListener("click", async () => {
      try {
        const rec = typeof readStoredResume === "function" ? await readStoredResume() : null;
        if (rec && rec.blob) {
          say(tx("✓ Resume attached on this device (" + (rec.name || "resume") + ")", "✓ この端末に履歴書あり（" + (rec.name || "resume") + "）"), 1);
        } else {
          say(tx("No resume file yet — upload in Tools → My CV", "履歴書がありません — ツール → 履歴書でアップロード"), 0);
          STATE.view = "tools";
          persist();
          render();
        }
      } catch {
        say(tx("Could not read resume storage", "履歴書ストレージを読めません"), 0);
      }
    });
  });
  $$("[data-use-note]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const jobU = (STATE._lastLiveOpenings || []).find(j => j.id === btn.dataset.useNote) || (STATE.jobs || []).find(j => j.id === btn.dataset.useNote);
      const note = noteForJob(jobU);
      if (!note) {
        say(tx("Write your default note in section A3 first", "先にA3で応募文を書いてください"), 0);
        return;
      }
      try {
        await navigator.clipboard.writeText(note);
        say(tx("Default note copied — paste on the apply form", "応募文をコピーしました — 応募フォームに貼り付け"), 1);
      } catch {
        say(tx("Copy failed — select the note below manually", "コピー失敗 — 下の応募文を手動選択"), 0);
      }
    });
  });
  $$("[data-open-apply]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.openApply;
      const job = (STATE._lastLiveOpenings || []).find(j => j.id === id) || (STATE.jobs || []).find(j => j.id === id);
      if (!job) return;
      const note = noteForJob(job);
      if (note) {
        try { await navigator.clipboard.writeText(note); } catch (_) {}
      }
      const url = safeUrl(job.applyUrl || job.url);
      if (url && url !== "#") {
        window.open(url, "_blank", "noopener");
        markOpened(url);
      }
      say(tx("Apply page opened. Paste your note on the form — we never auto-submit.", "応募ページを開きました。メモを貼り付けてください — 自動送信しません。"), 1);
    });
  });
  $$("[data-inst-mailto]").forEach(btn => {
    btn.addEventListener("click", () => {
      const inst = INSTITUTIONAL_APPLY.find(x => x.id === btn.dataset.instMailto);
      if (!inst) return;
      const mp = getMasterProfile();
      const name = mp.name || STATE.profile?.name || "";
      const body = [
        tx("Dear Hiring Team,", "採用ご担当者様"),
        "",
        noteForJob(null) || tx("[Your application note]", "[応募文]"),
        "",
        tx("[Attach resume.pdf manually]", "[履歴書.pdfを手動添付]"),
        "",
        name
      ].join("\n");
      const mailto = "mailto:?subject=" + encodeURIComponent((inst.name) + " — application") +
        "&body=" + encodeURIComponent(body);
      window.location.href = mailto;
      say(tx("Email draft opened — attach resume.pdf manually before send.", "メール下書きを開きました — 送信前に履歴書を添付してください。"), 1);
    });
  });
  const ta = $("v20MasterNote");
  if (ta) {
    ta.addEventListener("input", () => {
      STATE.masterNote = (ta.value || "").slice(0, 4000);
      STATE.masterNoteAuto = false;
      const c = $("v20NoteCount");
      if (c) c.textContent = String(STATE.masterNote.length);
      const w = $("v21NoteWarn");
      if (w) w.style.display = STATE.masterNote.trim() ? "none" : "";
      persist();
    });
  }
  const fillNote = (lang) => {
    const box = $("v20MasterNote"); if (!box) return;
    box.value = generateDefaultNote(lang).slice(0, 4000);
    STATE.masterNote = box.value; STATE.masterNoteAuto = true; persist();
    const c = $("v20NoteCount"); if (c) c.textContent = String(box.value.length);
    const w = $("v21NoteWarn"); if (w) w.style.display = "none";
    say(tx("Default note created — edit freely", "標準の応募文を作成しました — 自由に編集できます"), 1);
  };
  $("btnNoteGenEn")?.addEventListener("click", () => fillNote("en"));
  $("btnNoteGenJp")?.addEventListener("click", () => fillNote("jp"));
  $("btnNoteCopy")?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(noteForJob(null)); say(tx("Note copied", "コピーしました"), 1); }
    catch { say(tx("Copy failed — select the text manually", "コピー失敗 — 手動で選択してください"), 0); }
  });
  $("btnJumpNote2")?.addEventListener("click", () => $("btnJumpNote")?.click() || ($("v20MasterNote")?.scrollIntoView({ behavior: "smooth", block: "center" })));
  $("btnJumpNote")?.addEventListener("click", () => {
    if (!(STATE.masterNote || "").trim()) fillNote(STATE.settings?.lang === "jp" ? "jp" : "en");
    const box = $("v20MasterNote");
    if (!box) return;
    const det = box.closest("details");
    if (det) det.open = true;
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => box.focus(), 350);
  });
}

function wireJobs() {
  $$("[data-jsec]").forEach(b => b.addEventListener("click", () => { STATE._jobsSection = b.dataset.jsec; render(); window.scrollTo(0, 0); }));
  $("btnMoreList")?.addEventListener("click", () => { STATE._moreList = true; render(); });
  wireApplyKit();
  $$("[data-jtab]").forEach(b => b.addEventListener("click", () => {
    STATE._jobsTab = b.dataset.jtab;
    render();
  }));
  $$("[data-cotab]").forEach(b => b.addEventListener("click", () => {
    STATE._coTab = b.dataset.cotab;
    render();
  }));
  wireSwipeTabs();
  if (typeof wireBoost === "function") wireBoost();
  if (typeof wireSources === "function") wireSources();
  const doRefresh = () => {
    if (typeof refreshLiveOpeningsV20 === "function") refreshLiveOpeningsV20();
    else if (typeof searchLiveJobs === "function") searchLiveJobs();
  };
  $("btnSearchJobs")?.addEventListener("click", doRefresh);
  $("btnSearchJobsEmpty")?.addEventListener("click", doRefresh);
  // V22.4.0 professional profile controls
  $$("[data-ind-toggle]").forEach(b => b.addEventListener("click", () => {
    STATE._indSel = v22Industries().filter(x => x !== b.dataset.indToggle);
    STATE._lastLiveOpeningsAt = 0; persist(); render();
  }));
  $$("[data-ind-add]").forEach(sel => sel.addEventListener("change", () => {
    if (!sel.value) return;
    const cur = v22Industries(); if (!cur.includes(sel.value)) cur.push(sel.value);
    STATE._indSel = cur; STATE._lastLiveOpeningsAt = 0; persist(); render();
  }));
  $$("[data-qsel]").forEach(b => b.addEventListener("click", () => { STATE._qSel = Number(b.dataset.qsel) || 0; persist(); render(); }));
  // Auto-recommend when opening Find Jobs with empty / stale list
  const stale = !STATE._lastLiveOpeningsAt || (Date.now() - STATE._lastLiveOpeningsAt > 10 * 60 * 1000);
  if (stale && !STATE._liveBusy) { // V22.3.0: stale/never-fetched only (an empty-but-fresh result must not loop)
    setTimeout(doRefresh, 200);
  }
  if (typeof wireV20ApplyCards === "function") wireV20ApplyCards();
  if (typeof wireDiscoveryExtras === "function") wireDiscoveryExtras();
  if (typeof wireLive === "function") wireLive();
  $$("[data-apply-now]").forEach(btn => {
    btn.addEventListener("click", () => {
      const job = (STATE.jobs || []).find(j => j.id === btn.dataset.applyNow);
      if (job) applyNowFlow(job);
    });
  });
  $$("[data-email-apply]").forEach(btn => {
    btn.addEventListener("click", () => {
      const job = (STATE.jobs || []).find(j => j.id === btn.dataset.emailApply);
      if (job) emailApplyForJob(job);
    });
  });
  $$("[data-dl-cv]").forEach(btn => btn.addEventListener("click", () => downloadMyCV()));
  $("btnDismissVerify")?.addEventListener("click", () => {
    STATE.settings = STATE.settings || {};
    STATE.settings.verifyBannerDismissed = true;
    persist(); render();
  });
  $("btnMoreOthers")?.addEventListener("click", () => { STATE._moreOthers = true; render(); });
  $("btnShowAllWork")?.addEventListener("click", () => {
    if (STATE.onboarding) { STATE.onboarding.workTypes = []; persist(); }
    searchLiveJobs();
  });
  $("btnClearFilters")?.addEventListener("click", () => {
    STATE._jf = { visa: false, noJa: false, remote: false, easy: false, min: 0, week: false, tokyo: false };
    render();
  });
  $("btnAllFilters")?.addEventListener("click", () => {
    STATE._jf = { visa: true, noJa: true, remote: true, easy: true, min: 60, week: true, tokyo: true };
    render();
  });
  $$("[data-save-job]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.saveJob;
      const job = (STATE.jobs || []).find(j => j.id === id);
      if (!job) return;
      const col = STATE.applications.saved;
      if (!col.some(x => x.id === id)) {
        col.unshift({
          ...job,
          savedAt: today(),
          status: "saved",
          notes: "",
          salary: "",
          followUp: "",
          interviewDate: ""
        });
        persist();
        say(tx("Saved to tracker", "トラッカーに保存"), 1);
      } else {
        say(tx("Already saved", "保存済み"), 1);
      }
    });
  });
  $$("[data-job-applied]").forEach(btn => {
    btn.addEventListener("click", () => {
      const job = (STATE.jobs || []).find(j => j.id === btn.dataset.jobApplied);
      if (job) markJobApplied(job);
    });
  });
  $$("[data-report-job]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.reportJob;
      if (!id) return;
      if (!STATE.reportedJobs) STATE.reportedJobs = {};
      STATE.reportedJobs[id] = today();
      persist();
      render();
      say(tx("Hidden on this device. No report was sent to the source or developer.", "この端末で非表示にしました。求人サイトや開発者には報告を送信していません。"), 1);
    });
  });
  $$("[data-restore-job-reports]").forEach(btn => btn.addEventListener("click", () => {
    STATE.reportedJobs = {};
    persist();
    render();
  }));
  $$("[data-target-co]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.targetCo;
      if (!STATE.targetCompanies) STATE.targetCompanies = [];
      const idx = STATE.targetCompanies.indexOf(id);
      if (idx >= 0) STATE.targetCompanies.splice(idx, 1);
      else STATE.targetCompanies.push(id);
      persist();
      render();
    });
  });
}

function safeUrl(u) {
  try {
    const x = new URL(String(u || ""), location.href);
    if (x.protocol === "https:" || x.protocol === "http:") return x.href;
  } catch {}
  return "#";
}

function today() { return new Date().toISOString().slice(0, 10); }

/** Auto-add top foreigner-friendly companies into targets after wizard (non-destructive). */
function autoSuggestTargetCompanies() {
  if (!STATE.targetCompanies) STATE.targetCompanies = [];
  if (STATE.targetCompanies.length >= 5) return;
  const preferred = ["rakuten", "mercari", "google_jp", "amazon_jp", "salesforce_jp", "hilton_jp", "jtb", "his", "microsoft_jp", "line"];
  preferred.forEach(id => {
    if (STATE.targetCompanies.length >= 6) return;
    if (!STATE.targetCompanies.includes(id) && FOREIGNER_FRIENDLY_COMPANIES.some(c => c.id === id)) {
      STATE.targetCompanies.push(id);
    }
  });
}

/** Swipe indicator for horizontally scrollable tab bars. */
function wireSwipeTabs() {
  const bar = $("jobTabs"), wrap = $("jobTabsWrap");
  if (!bar || !wrap) return;
  const on = bar.querySelector(".tab.on");
  if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2);
  const update = () => {
    const max = bar.scrollWidth - bar.clientWidth;
    wrap.classList.toggle("can-l", bar.scrollLeft > 8);
    wrap.classList.toggle("can-r", bar.scrollLeft < max - 8);
    if (max <= 8) wrap.classList.remove("can-l", "can-r");
  };
  update();
  const seen = L("fj_swipe_seen", 0);
  const hint = $("swipeHint");
  if (hint && (seen >= 3 || bar.scrollWidth - bar.clientWidth <= 8)) hint.remove();
  else if (hint) {
    W("fj_swipe_seen", seen + 1);
    setTimeout(() => hint.classList.add("hide"), 6000);
  }
  bar.addEventListener("scroll", () => { update(); if (hint) { hint.classList.add("hide"); W("fj_swipe_seen", 3); } }, { passive: true });
}
// FindJob Now V7.5 — Real live listings (Jobicy + Remotive, filtered per role), per-role search shortcuts,
// role picker, link-only sections. No fake/seed jobs.

const GENERIC_WORDS = ["manager", "specialist", "senior", "junior", "lead", "coordinator", "officer", "assistant", "executive", "staff", "associate", "head", "director", "engineer", "developer", "analyst", "consultant", "representative", "japan", "tokyo", "and", "the", "for"];
const TECH_RE = /engineer|developer|software|devops|data|backend|frontend|full.?stack|qa|\bit\b|product|designer|ux|cloud|ai\b|ml\b|security/i;

/* ---------- text helpers ---------- */
function stripHtml(s) {
  let x = String(s || "");
  const dec = v => v.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  x = dec(x); x = x.replace(/<[^>]*>/g, " "); x = dec(x); x = x.replace(/<[^>]*>/g, " ");
  return x.replace(/\s+/g, " ").trim();
}
const ROLE_SYNONYMS = {
  "business development manager": ["partnerships manager","international business development","strategic partnerships","commercial manager","market development manager"],
  "travel operations manager": ["travel manager","tour operations","travel product manager","destination manager","operations manager tourism","tour operations manager","destination operations manager","travel coordinator","tour product specialist"],
  "tourism manager": ["inbound tourism","destination management","travel trade","tourism business development"],
  "inbound tourism manager": ["inbound tourism","destination management","travel trade","tourism business development"],
  "travel consultant": ["travel coordinator","tour operator","travel product specialist","destination specialist","tour manager","travel operations"],
  "account manager": ["key account manager","client success","partner manager","customer success manager","onboarding specialist","partner success"],
  "customer success manager": ["client success","account manager","partner success","customer experience manager","onboarding specialist"],
  "software engineer": ["systems analyst","software developer","business systems","application engineer","developer","programmer","full stack engineer","front end engineer","backend engineer"],
  "english teacher": ["english instructor","eikaiwa","assistant language teacher","alt","esl teacher","english conversation"],
  "customer support": ["customer service","support specialist","customer care","helpdesk","contact center"],
  "restaurant staff": ["server","waiter","waitress","kitchen staff","cook","barista","food service"],
  "hotel staff": ["front desk","receptionist","housekeeping","concierge","hotel clerk"],
  "retail staff": ["sales associate","store staff","shop assistant","store clerk","cashier"],
  "warehouse staff": ["logistics staff","picking","warehouse operator","fulfillment","forklift"],
  "translator": ["interpreter","translation","localization","bilingual"],
  "sales representative": ["sales associate","account executive","inside sales","sales specialist"],
  "tour guide": ["guide","tour leader","interpreter guide"],
  "caregiver": ["care worker","nursing care","kaigo","care staff"],
  "cleaner": ["cleaning staff","housekeeping","janitor"],
  "driver": ["delivery driver","courier","chauffeur"],
  "administrative assistant": ["office assistant","admin","secretary","office staff"],
  "data analyst": ["business analyst","analytics","bi analyst"],
  "designer": ["ui designer","graphic designer","ux designer","product designer"],
  "content writer": ["copywriter","editor","content creator"],
  "international sales manager": ["global sales","international business development","export sales","sales partnerships"]
};
function normalizeWords(v) {
  return String(v || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9+#]+/g, " ").trim().replace(/\s+/g, " ");
}
function roleTerms(role) {
  const key = normalizeWords(role);
  const synonyms = ROLE_SYNONYMS[key] || [];
  const core = key.split(" ").filter(w => w.length >= 3 && !GENERIC_WORDS.includes(w));
  return [...new Set([key, ...synonyms, ...core].filter(Boolean))];
}
function roleTokens(role) {
  return normalizeWords(role).split(" ").filter(w => w.length >= 3 && !GENERIC_WORDS.includes(w));
}
function jobRelevantTo(job, role) {
  const title = normalizeWords(job.title);
  const desc = normalizeWords(job.description);
  const blob = title + " " + desc;
  const terms = roleTerms(role);
  // Full-phrase / synonym hit in TITLE is strong signal
  if (terms.some(term => {
    const t = normalizeWords(term);
    return t.length >= 4 && title.includes(t);
  })) return true;
  const tokens = roleTokens(role);
  if (!tokens.length) return false;
  // Single short token roles (e.g. "Travel") must hit title with field context,
  // not a random description mention or unrelated domain.
  if (tokens.length === 1) {
    const w = tokens[0];
    if (!title.includes(w)) return false;
    // Reject pure language/localization/content-review titles when role is travel/ops/hospitality
    if (/travel|tour|hospitality|hotel|inbound|tourism|operations|customer|sales/i.test(role)) {
      if (/english to |review lead|locali[sz]|translat|interpret|subtitle|proofread|content review|ui,? marketing/i.test(job.title || "")) return false;
    }
    return true;
  }
  const titleHits = tokens.filter(w => title.includes(w)).length;
  const descHits = tokens.filter(w => desc.includes(w)).length;
  return titleHits >= 1 || (tokens.length >= 2 && descHits >= Math.max(2, Math.ceil(tokens.length * 0.6)));
}
/* ---------- active role ---------- */
function getActiveRole() {
  const roles = getSearchRoles();
  return STATE._jobRole && roles.includes(STATE._jobRole) ? STATE._jobRole : roles[0];
}

/* ---------- cache (protects free APIs) ---------- */
function lcGet(k, ttl) { try { const c = JSON.parse(localStorage.getItem("fj_lc_" + k)); if (c && Date.now() - c.t < ttl) return c.v; } catch (_) {} return null; }
function lcSet(k, v) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith("fj_lc_")) { try { if (Date.now() - JSON.parse(localStorage.getItem(key)).t > 86400000) localStorage.removeItem(key); } catch (_) { localStorage.removeItem(key); } }
    }
    localStorage.setItem("fj_lc_" + k, JSON.stringify({ t: Date.now(), v }));
  } catch (_) {}
}
async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const count = Math.max(1, Math.min(Number(limit) || 1, items.length || 1));
  await Promise.all(Array.from({ length: count }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  }));
  return results;
}

async function fetchCached(url, ttl, mapper) {
  const hit = lcGet(url, ttl);
  if (hit) return { list: hit, ok: true, cached: true, error: "" };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const response = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (data && data.success === false) throw new Error(data.error || "Provider returned an error");
      const list = mapper(data);
      lcSet(url, list);
      return { list, ok: true, cached: false, error: "" };
    } finally { clearTimeout(timer); }
  } catch (err) {
    return { list: [], ok: false, cached: false, error: err?.name === "AbortError" ? "Timed out" : (err?.message || "Network/CORS error") };
  }
}

/* ---------- permitted public feeds ---------- */
const JP_SCOPE = /japan|日本|asia|apac|worldwide|anywhere|global|international|^$/i;
const mapJobicy = d => (d.jobs || []).map(j => ({
  id: "jcy-" + j.id, title: j.jobTitle, company: j.companyName, url: j.url,
  location: j.jobGeo || "Not specified", description: String(j.jobDescription || j.jobExcerpt || "").slice(0, 2200),
  publication_date: String(j.pubDate || "").slice(0, 10), source: "Jobicy"
}));
const mapRemotive = d => (d.jobs || []).map(j => ({
  id: "rem-" + j.id, title: j.title, company: j.company_name, url: j.url,
  location: j.candidate_required_location || "Not specified", description: String(j.description || "").slice(0, 2200),
  publication_date: String(j.publication_date || "").slice(0, 10), source: "Remotive"
}));
const mapSmartRecruiters = (d, co) => (d.content || []).map(j => {
  const loc = j.location || {};
  return {
    id: "sr-" + co + "-" + j.id,
    title: j.name,
    company: (j.company && j.company.name) || co,
    url: "https://jobs.smartrecruiters.com/" + co + "/" + j.id,
    location: [loc.city, loc.region, (loc.country || "").toUpperCase() === "JP" ? "Japan" : loc.country].filter(Boolean).join(", ") || "Not specified",
    description: String(j.name || "") + " " + String((j.department && j.department.label) || ""),
    publication_date: String(j.releasedDate || "").slice(0, 10),
    employmentType: (j.typeOfEmployment && j.typeOfEmployment.label) || "",
    source: "SmartRecruiters · " + co
  };
});
const SMARTRECRUITERS_COS = ["Visa","BoschGroup","Ubisoft2","LVMH","Sodexo","Equinix"];
const mapGreenhouse = (d, board) => (d.jobs || []).map(j => {
  const loc = (j.location && j.location.name) || "Not specified";
  return {
    id: "gh-" + board + "-" + j.id,
    title: j.title,
    company: greenhouseCompanyName(board),
    url: j.absolute_url || ("https://boards.greenhouse.io/" + board + "/jobs/" + j.id),
    location: loc,
    description: String((j.metadata || []).map(m => m.value).join(" ") || "").slice(0, 500),
    publication_date: String(j.updated_at || j.created_at || "").slice(0, 10),
    source: "Greenhouse · " + board
  };
});
const GREENHOUSE_BOARDS = ["getyourguide","viator","tourradar","hostelworld","cloudbeds","mews","sevenrooms","fareharbor","peek","trivago","skyscanner","hopper","moon","thenewyorktimes","klook","tablecheck","anthropic","databricks","mongodb","elastic","okta","pinterest","reddit","discord","robinhood","fastly","grafanalabs","amplitude","mixpanel","sentry","airbnb","stripe","figma","dropbox","gitlab","intercom","asana","remotecom","tripadvisor","lyft","coinbase","brex","ramp","gusto","lattice","cultureamp","webflow","contentful","datadog","twilio","smartsheet","airtable","vercel","netlify","cloudflare","nintendo","mercari","smartnews","preferred","sakana","lycorp","rakuten","cybozu","dena","gmo","freee","moneyforward","layerx","bitkey","andpad","smartbank"];
const mapLever = (d, site) => (Array.isArray(d) ? d : []).map(j => {
  const cat = j.categories || {};
  const locs = [cat.location].concat(cat.allLocations || []).filter(Boolean);
  return {
    id: "lv-" + site + "-" + j.id,
    title: j.text,
    company: leverCompanyName(site),
    url: j.hostedUrl || j.applyUrl,
    location: [...new Set(locs)].join(" / ") || j.country || "Not specified",
    description: String(j.descriptionPlain || "").slice(0, 2200),
    publication_date: j.createdAt ? new Date(j.createdAt).toISOString().slice(0, 10) : "",
    employmentType: cat.commitment || "",
    source: "Lever · " + site
  };
});
const mapAshby = (d, site) => (d.jobs || []).filter(j => j.isListed !== false).map(j => ({
  id: "ab-" + site + "-" + j.id,
  title: j.title,
  company: ashbyCompanyName(site),
  url: j.jobUrl || j.applyUrl,
  location: [j.location].concat((j.secondaryLocations || []).map(x => x.location)).filter(Boolean).join(" / ") || "Not specified",
  description: String(j.descriptionPlain || "").slice(0, 2200),
  publication_date: String(j.publishedAt || "").slice(0, 10),
  employmentType: j.employmentType || "",
  source: "Ashby · " + site
}));
const LEVER_SITES = ["palantir","spotify","wealthsimple","mujin","kinto","netflix","shopify","atlassian","smartnews"];
const ASHBY_SITES = ["openai","notion","ramp","linear","cohere","supabase","replit","vanta","mercury","cursor","anthropic","perplexity"];
function leverCompanyName(s) { return ({ palantir: "Palantir", spotify: "Spotify", wealthsimple: "Wealthsimple", mujin: "Mujin", kinto: "KINTO", netflix: "Netflix", shopify: "Shopify", atlassian: "Atlassian" })[s] || s; }
function ashbyCompanyName(s) { return ({ openai: "OpenAI", notion: "Notion", ramp: "Ramp", linear: "Linear", cohere: "Cohere", supabase: "Supabase", replit: "Replit", vanta: "Vanta", mercury: "Mercury", cursor: "Cursor", anthropic: "Anthropic", perplexity: "Perplexity" })[s] || s; }
const JOBICY_TTL = 6 * 60 * 60 * 1000; // refresh far less often than once/hour
const REMOTIVE_TTL = 6 * 60 * 60 * 1000; // Remotive advises no more than 4 requests/day

const JP_PLACE_RE = /japan|日本|tokyo|東京|osaka|大阪|kyoto|京都|nagoya|名古屋|fukuoka|福岡|yokohama|横浜|kawasaki|川崎|sapporo|札幌|kobe|神戸|hiroshima|広島|sendai|仙台|chiba|千葉|saitama|埼玉|okinawa|沖縄|aichi|愛知|kanagawa|神奈川|hyogo|兵庫|shizuoka|静岡|hokkaido|北海道|ibaraki|茨城|tochigi|栃木|gunma|群馬|niigata|新潟|nagano|長野|gifu|岐阜|mie|三重|shiga|滋賀|nara|奈良|wakayama|和歌山|okayama|岡山|yamaguchi|山口|kumamoto|熊本|kagoshima|鹿児島|nagasaki|長崎|oita|大分|miyazaki|宮崎|aomori|青森|iwate|岩手|akita|秋田|yamagata|山形|fukushima|福島|toyama|富山|ishikawa|石川|fukui|福井|tottori|鳥取|shimane|島根|tokushima|徳島|kagawa|香川|ehime|愛媛|kochi|高知|saga|佐賀/i;
function isJapanEligibleListing(job) {
  const location = String(job?.location || "").trim();
  const detail = `${job?.title || ""} ${job?.description || ""}`;
  // Reject mega multi-country lists (e.g. Welo-style "Argentina, Australia, … Japan, … Vietnam") —
  // these are global remote gigs, not Japan-focused roles.
  const countryLike = (location.match(/,/g) || []).length;
  if (countryLike >= 4 && /argentina|australia|brazil|canada|germany|india|mexico|philippines|poland|spain|turkey|vietnam|worldwide/i.test(location)) {
    const japanFirst = /^(japan|日本|tokyo|東京)/i.test(location.replace(/^\s*remote[:\s-]*/i, ""));
    if (!japanFirst) return false;
  }
  if (JP_PLACE_RE.test(location)) {
    if (countryLike <= 2) return true;
    if (/^(japan|日本|tokyo|東京)/i.test(location) || /japan\s*(remote|only)|remote\s*(in\s*)?japan|日本国内|日本在住/i.test(location + " " + detail)) return true;
    return false;
  }
  // Remote / worldwide alone is NOT proof Japan applicants are eligible.
  if (/(remote|リモート|work from anywhere|worldwide|anywhere)/i.test(location)) {
    return /japan\s*(based|remote|only|eligible|applicants)|remote\s*(from\s*)?japan|日本在住|日本国内|東京(勤務|リモート)|candidates?\s*(in|from)\s*japan/i.test(detail);
  }
  return false;
}
function greenhouseCompanyName(slug) {
  const names = {
    airbnb: "Airbnb", stripe: "Stripe", figma: "Figma", dropbox: "Dropbox",
    gitlab: "GitLab", intercom: "Intercom", asana: "Asana",
    remotecom: "Remote", tripadvisor: "Tripadvisor", mercari: "Mercari",
    smartnews: "SmartNews", preferred: "Preferred Networks", sakana: "Sakana AI",
    lycorp: "LY Corporation", rakuten: "Rakuten", cybozu: "Cybozu",
    dena: "DeNA", gmo: "GMO", freee: "freee", moneyforward: "Money Forward",
    layerx: "LayerX", bitkey: "Bitkey", andpad: "ANDPAD", smartbank: "SmartBank",
    nintendo: "Nintendo", klook: "Klook", tablecheck: "TableCheck"
  };
  return names[slug] || slug;
}
/* ---------- V11 resume-fit engine: ranks every feed job against THIS resume (any field) ---------- */
const FIT_FAMILIES = [
  { id: "travel", re: /inbound|touris|travel|\btours?\b|hospitality|hotel|ryokan|resort|destination|visitor|guest|\bdmc\b|airline|cruise|concierge|itinerar|\bota\b|booking|reservation|旅行|観光|ホテル|インバウンド/i },
  { id: "tech", re: /software|developer|engineer|programmer|devops|backend|frontend|full[- ]?stack|\bqa\b|sre|mobile|firmware|embedded|システム|エンジニア/i },
  { id: "data", re: /\bdata\b|analyst|analytics|machine learning|\bai\b|\bbi\b|データ/i },
  { id: "marketing", re: /marketing|\bseo\b|content|brand|social media|growth|campaign|advertis|\bpr\b|マーケ/i },
  { id: "sales", re: /\bsales\b|account (manager|executive)|business development|partnership|revenue|customer success|営業/i },
  { id: "finance", re: /financ|account(ing|ant)|audit|\btax\b|controller|treasury|derivativ|経理|財務/i },
  { id: "ops", re: /operations|logistic|supply chain|procurement|project manage|program manage|プロジェクト/i },
  { id: "support", re: /customer (support|service)|help ?desk|technical support|サポート|カスタマー/i },
  { id: "hr", re: /recruit|talent|human resources|\bhr\b|people (ops|partner)|人事|採用/i },
  { id: "design", re: /design|\bux\b|\bui\b|creative|illustrat|デザイン/i },
  { id: "education", re: /teach|instruct|tutor|trainer|educat|lecturer|講師|教育/i },
  { id: "language", re: /translat|interpret|locali[sz]|bilingual|通訳|翻訳/i },
  { id: "health", re: /nurs|care ?giver|medical|clinic|pharma|health|介護|看護/i }
];
const FIT_GENERIC = new Set(["manager","senior","junior","lead","specialist","officer","staff","assistant","director","head","associate","coordinator","executive","japan","japanese","english","bilingual","general","consultant","advisor","representative","jobs"]);
function buildFitContext(roleOverride) {
  const roles = (Array.isArray(roleOverride) ? roleOverride : getSearchRoles()).filter(r => r && r !== "jobs in Japan");
  const skills = (STATE.profile?.skills || []);
  const text = (roles.join(" ") + " " + skills.join(" ") + " " + (STATE.onboarding?.desiredRole || "")).toLowerCase();
  const words = str => [...new Set(String(str).toLowerCase().split(/[^a-z0-9+#]+/).filter(w => w.length >= 4 && !FIT_GENERIC.has(w)))];
  return {
    roles,
    // earlier roles = better fit for this resume, so they weigh more
    info: roles.map((r, i) => ({ r, w: [1, 0.7, 0.5][i] || 0.4, bonus: i === 0 ? 10 : 0, toks: words(r), fams: FIT_FAMILIES.filter(f => f.re.test(r)) })),
    fams: FIT_FAMILIES.filter(f => f.re.test(text)),
    skillToks: words(skills.join(" ")).slice(0, 24),
    senior: (STATE.dna?.seniority === "executive") || (STATE.dna?.yrs || 0) >= 12,
    ja: STATE.dna?.ja || 0
  };
}
function jobFit(job, ctx) {
  const title = normalizeWords(job.title), desc = normalizeWords(job.description);
  const rawT = String(job.title || ""), rawD = String(job.description || ""), rawC = String(job.company || "");
  let best = 0, bestRole = "", fieldHit = false;
  ctx.info.forEach(ri => {
    const hit = jobRelevantTo({ title: job.title, description: job.description }, ri.r);
    const tok = Math.min(16, ri.toks.filter(w => title.includes(w)).length * 8);
    const fam = ri.fams.some(f => f.re.test(rawT));
    const raw = (hit ? 40 : 0) + tok + (fam ? 45 : 0);
    if (!raw) return;
    const v = raw * ri.w + ri.bonus;
    if (v > best) { best = v; bestRole = hit ? ri.r : ""; fieldHit = fam; }
  });
  let sc = best; const why = [];
  if (bestRole) why.push(tx("Matches your target role: ", "希望職種に一致：") + bestRole);
  else if (fieldHit) why.push(tx("Same field as your resume", "履歴書と同じ分野"));
  // Weak description-only family hits should not inflate fit for unrelated titles
  if (!best && ctx.fams.some(f => f.re.test(rawT))) sc += 10;
  const sk = ctx.skillToks.filter(w => desc.includes(w) || title.includes(w));
  if (sk.length) { sc += Math.min(12, sk.length * 4); why.push(tx("Uses your skills: ", "あなたのスキル：") + sk.slice(0, 3).join(", ")); }
  if (ctx.senior && /manager|director|head|lead|chief|principal|senior|general manager|部長|マネージャー/i.test(rawT)) { sc += 8; why.push(tx("Senior-level role", "シニア向けポジション")); }
  else if (ctx.senior && /intern|junior|assistant|entry|part[- ]?time|clerk|trainee/i.test(rawT)) sc -= 20;
  if (job.language === "Japanese" && ctx.ja < 3) sc -= 25;
  if (job.daysPosted != null && job.daysPosted <= 14) sc += 4;
  // Domain mismatch: localization / language-pair review roles vs travel/ops targets
  const targetTravelOps = ctx.fams.some(f => f.id === "travel" || f.id === "ops" || f.id === "support" || f.id === "sales");
  const isLangPair = /english to |to (ukrainian|german|french|spanish|portuguese|japanese|korean|chinese)|locali[sz]ation|translat|interpret|subtitle|proofread|content review|review lead for ui/i.test(rawT + " " + rawD);
  if (targetTravelOps && isLangPair) {
    sc -= 55;
    why.push(tx("Different domain (language / localization)", "別分野（言語・ローカライズ）"));
  }
  // Pure marketing/UI content roles when target is travel
  if (targetTravelOps && /\b(ui|ux)\b.*content|marketing & product content|product content/i.test(rawT) && !/travel|tour|hotel|hospitality|inbound/i.test(rawT)) {
    sc -= 25;
  }
  // V19.3: language boost when resume has Arabic and job mentions Arabic / Middle East
  try {
    if (typeof profileHasArabic === "function" && profileHasArabic() && /arab|middle east|\bmena\b|アラビア|中東/i.test(rawT + " " + rawD)) {
      sc += 18;
      why.push(tx("Matches your Arabic language skills", "アラビア語スキルに一致"));
    }
  } catch (_) {}
  return { fit: Math.max(0, Math.min(100, Math.round(sc))), why };
}

async function searchLiveJobs() {
  if (STATE._liveBusy) return;
  STATE._liveBusy = true;
  STATE._liveProgress = { done: 0, total: 0 };
  if (STATE.view === "jobs") render();

  const previousJobs = Array.isArray(STATE.jobs) ? [...STATE.jobs] : [];
  const previous = new Set(previousJobs.map(j => j.id));
  const raw = [];
  const failures = [];
  const sourceResults = [];
  let requests = [];

  try {
    const roles = getSearchRoles().filter(r => r && r !== "jobs in Japan");
    const GH_TTL = 6 * 60 * 60 * 1000;
    requests = [
      { name: "Jobicy · APAC", url: "https://jobicy.com/api/jobs?count=100&geo=apac", ttl: JOBICY_TTL, mapper: mapJobicy, filter: isJapanEligibleListing },
      { name: "Jobicy · Japan", url: "https://jobicy.com/api/jobs?count=100&geo=japan", ttl: JOBICY_TTL, mapper: mapJobicy, filter: isJapanEligibleListing },
      { name: "Jobicy · Anywhere", url: "https://jobicy.com/api/jobs?count=100&geo=anywhere", ttl: JOBICY_TTL, mapper: mapJobicy, filter: isJapanEligibleListing },
      { name: "Remotive", url: "https://remotive.com/api/remote-jobs?limit=100", ttl: REMOTIVE_TTL, mapper: mapRemotive, filter: isJapanEligibleListing }
    ];

    // Public Greenhouse boards. Only listings with a clear Japan location qualify.
    GREENHOUSE_BOARDS.forEach(board => {
      requests.push({
        name: "Greenhouse · " + greenhouseCompanyName(board),
        url: "https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs",
        ttl: GH_TTL,
        mapper: d => mapGreenhouse(d, board),
        filter: isJapanEligibleListing
      });
    });

    SMARTRECRUITERS_COS.forEach(co => requests.push({
      name: "SmartRecruiters · " + co,
      url: "https://api.smartrecruiters.com/v1/companies/" + co + "/postings?limit=100&country=jp",
      ttl: GH_TTL, mapper: d => mapSmartRecruiters(d, co), filter: isJapanEligibleListing
    }));
    LEVER_SITES.forEach(site => requests.push({
      name: "Lever · " + leverCompanyName(site),
      url: "https://api.lever.co/v0/postings/" + site + "?mode=json",
      ttl: GH_TTL, mapper: d => mapLever(d, site), filter: isJapanEligibleListing
    }));
    ASHBY_SITES.forEach(site => requests.push({
      name: "Ashby · " + ashbyCompanyName(site),
      url: "https://api.ashbyhq.com/posting-api/job-board/" + site,
      ttl: GH_TTL, mapper: d => mapAshby(d, site), filter: isJapanEligibleListing
    }));
    // Overseas option: also accept listings outside Japan (labelled Overseas on each card).
    if (selectedLocations().includes("Overseas")) {
      requests.forEach(r => { r.filter = () => true; });
    }

    STATE._liveProgress.total = requests.length;
    if (STATE.view === "jobs") render();

    // Each source has its own timeout; one unavailable feed must never block the others.
    const settled = await runWithConcurrency(requests, 16, async source => {
      try {
        const r = await fetchCached(source.url, source.ttl, source.mapper);
        const accepted = (r.list || []).filter(source.filter);
        sourceResults.push({
          name: source.name, ok: !!r.ok, cached: !!r.cached,
          count: accepted.length, error: r.error || ""
        });
        if (!r.ok) failures.push(source.name + ": " + (r.error || "Unavailable"));
        accepted.forEach(x => raw.push({ x, src: x.source || source.name }));
        return r;
      } catch (err) {
        sourceResults.push({ name: source.name, ok: false, cached: false, count: 0, error: err?.message || "Source error" });
        failures.push(source.name + ": " + (err?.message || "Source error"));
        return { list: [], ok: false };
      } finally {
        STATE._liveProgress.done += 1;
        if (STATE.view === "jobs") {
          if (STATE._liveProgress.done === STATE._liveProgress.total || STATE._liveProgress.done % 3 === 0) render();
          const label = tx(
            `Checking job sources… ${STATE._liveProgress.done}/${STATE._liveProgress.total}`,
            `求人ソースを確認中… ${STATE._liveProgress.done}/${STATE._liveProgress.total}`
          );
          jobSay(label, 1);
        }
      }
    });

    // V19.1: score & tag against the selected role chip first
    const activeRole = (STATE._jobRole && STATE._jobRole !== "__all" && roles.includes(STATE._jobRole))
      ? STATE._jobRole
      : (roles[0] || "");
    const FITCTX = buildFitContext(activeRole ? [activeRole] : roles);
    const targetRoles = activeRole ? [activeRole] : (roles.length ? roles : [""]);
    const byKey = new Map();
    raw.forEach(({ x, src }) => {
      const clean = { title: stripHtml(x.title), description: stripHtml(x.description) };
      const matched = targetRoles.filter(role => !role || jobRelevantTo(clean, role));
      const canonical = String(x.url || "").split("?")[0].replace(/\/$/, "");
      const key = [String(x.company || "").toLowerCase().replace(/[^a-z0-9]/g,""), String(clean.title || "").toLowerCase().replace(/[^a-z0-9]/g,""), String(x.location || "").toLowerCase().replace(/[^a-z0-9]/g,"")].join("|") || canonical.toLowerCase();
      if (byKey.has(key)) {
        const existing = byKey.get(key);
        const oldDate = new Date(existing.publication_date || existing.posted || 0).getTime() || 0;
        const newDate = new Date(x.publication_date || x.posted || 0).getTime() || 0;
        if (newDate > oldDate) { const rolesKeep = [...new Set([...(existing.roles || []), ...matched.filter(Boolean)])]; const replacement = { ...x, roles: rolesKeep }; byKey.set(key, replacement); }
        else matched.forEach(m => { if (m && !existing.roles.includes(m)) existing.roles.push(m); });
        return;
      }
      if (!x.title || !x.company || !/^https?:\/\//i.test(String(x.url || ""))) return;
      const job = enrichJob(x, src);
      job.roles = matched.filter(Boolean);
      job.url = x.url;
      job.location = x.location || "Not specified";
      job.language = /[\u3000-\u30ff\u3400-\u9fff]/.test((x.title || "") + " " + (x.description || "")) ? "Japanese" : "English / Unknown";
      job.applicationMethod = "Application method not verified";
      { const ft = jobFit(job, FITCTX); job.fit = ft.fit; job.fitWhy = ft.why;
        // Keep only genuine matches; allow soft family tag for travel domain
        if (!job.roles.length && activeRole && typeof jobMatchesSelectedRole === "function" && jobMatchesSelectedRole(job, activeRole) && domainsCompatible(roleDomain(activeRole), jobDomain(job))) {
          if (jobRelevantTo(job, activeRole) || roleDomain(activeRole) === jobDomain(job)) job.roles = [activeRole];
        }
        if (ft.fit < 22 && !(job.roles || []).length) { /* leave untagged low-fit */ }
      }
      byKey.set(key, job);
    });

    // Strict Japan eligibility is checked again after normalization.
    const wantsOverseas = selectedLocations().includes("Overseas");
    const eligible = [...byKey.values()].filter(j => wantsOverseas || isJapanEligibleListing(j));
    const afterLocation = eligible.filter(j => locationAllowed(j));
    let list = afterLocation.filter(j => workTypeAllowed(j));
    const diag = {
      japanFound: eligible.filter(j => j.region === "japan").length,
      afterLocation: afterLocation.length,
      afterWorkType: list.length,
      roleMatched: list.filter(j => (j.roles || []).length).length,
      rawTotal: raw.length
    };
    // V9.9.0 / V17.0.1: drop low-value / scam / very old jobs, then rank by final multi-factor score
    list = list.filter(j => !isLowValueJob(j));
    // Drop clear domain mismatches and very low fit so localization gigs never dominate a Travel search
    const minFit = wantsOverseas ? 30 : 42;
    list = list.filter(j => {
      const f = Number(j.fit != null ? j.fit : j.matchScore || 0);
      if (f >= minFit) return true;
      // Keep explicit Easy Apply + Japan jobs even if fit is moderate, but never pure lang-pair roles for travel users
      if (j.easyApply === true && j.region === "japan" && f >= 28) return true;
      return false;
    });
    list.forEach(j => { if (j.finalRankScore == null) j.finalRankScore = computeFinalRankScore(j); });
    list.sort((a, b) => (b.finalRankScore || 0) - (a.finalRankScore || 0) || (b.fit || 0) - (a.fit || 0) || (b.freshnessScore || 0) - (a.freshnessScore || 0));
    // Japan listings first, then overseas, so a big overseas pool cannot bury Japan results.
    list.sort((a, b) => (a.region === "japan" ? 0 : 1) - (b.region === "japan" ? 0 : 1));
    {
      const matchedList = list.filter(j => (j.roles || []).length || (j.fit || 0) >= 55).slice(0, 100);
      const otherList = list.filter(j => !(j.roles || []).length && (j.fit || 0) < 55).slice(0, wantsOverseas ? 40 : 30);
      list = matchedList.concat(otherList);
    }

    const stat = {};
    list.forEach(j => { stat[j.source] = (stat[j.source] || 0) + 1; });
    const fresh = list.filter(j => !previous.has(j.id)).length;
    const successCount = sourceResults.filter(x => x.ok).length;
    const allSourcesFailed = successCount === 0;
    const keepPrevious = allSourcesFailed && previousJobs.length > 0;
    STATE.jobs = keepPrevious ? previousJobs : list;
    STATE._liveInfo = {
      at: Date.now(), total: STATE.jobs.length, fresh: keepPrevious ? 0 : fresh, stat: keepPrevious ? {} : stat,
      failures, hadPrev: previous.size > 0, stale: keepPrevious,
      diag, sources: sourceResults, sourceCount: requests.length, successCount,
      cached: sourceResults.some(x => x.cached), searchLinks: SEARCH_SITES.length
    };
    persist();

    if (keepPrevious) {
      jobSay(tx("Sources are unavailable. Previous results are retained; check each employer page before applying.", "ソースに接続できません。前回の結果を保持しています。応募前に雇用主のページを確認してください。"), 0);
    } else if (list.length) {
      jobSay(tx(`${list.length} feed jobs kept · ${diag.roleMatched} role-tagged · use Apply online boards for more`, `フィード ${list.length}件 · 職種タグ ${diag.roleMatched} · 追加はオンライン応募ボード`), 1);
    } else if (!successCount) {
      jobSay(tx("Job feeds could not be reached. Check the source errors below and try again.", "求人フィードに接続できませんでした。下のエラーを確認して再試行してください。"), 0);
    } else {
      jobSay(tx("No jobs found in the feeds for your filters. Try the job-board links below.", "フィードに該当なし。下の求人サイトリンクをお試しください。"), 0);
    }
  } catch (err) {
    STATE._liveInfo = {
      at: Date.now(), total: 0, fresh: 0, stat: {},
      failures: [...failures, "Search error: " + (err?.message || "Unexpected error")],
      sources: sourceResults, sourceCount: requests.length,
      successCount: sourceResults.filter(x => x.ok).length, cached: false,
      searchLinks: SEARCH_SITES.length
    };
    jobSay(tx("Search stopped safely. Please try again; the error is shown in Feed status.", "検索を安全に停止しました。再試行してください。エラーはフィード状況に表示されます。"), 0);
  } finally {
    STATE._liveBusy = false;
    STATE._liveProgress = null;
    try { persist(); } catch (_) {}
    if (STATE.view === "jobs") render();
  }
}
/* ---------- per-role search shortcuts (real result pages) ---------- */
const SEARCH_SITES = [
  // GaijinPot first — most relevant for foreigners needing visa sponsorship
  { n: "GaijinPot Jobs", q: "https://jobs.gaijinpot.com/en/job?keywords=", main: true, foreign: true },
  { n: "Jobs in Japan", q: "https://jobsinjapan.com/?s=", main: true, foreign: true },
  { n: "CareerCross", q: "https://www.careercross.com/en/job-search?keywords=", main: true, foreign: true },
  { n: "Daijob", q: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=", main: true, foreign: true },
  { n: "WeXpats Jobs", q: "https://we-xpats.com/en/job/as/jp/?occupation=", main: true, foreign: true },
  { n: "LinkedIn Easy Apply (filter)", q: "https://www.linkedin.com/jobs/search/?location=Japan&f_AL=true&keywords=", main: true },
  { n: "Indeed Japan", q: "https://jp.indeed.com/jobs?q=", main: true },
  { n: "Wantedly", q: "https://www.wantedly.com/projects?q=", main: true },
  { n: "Green Japan", q: "https://www.green-japan.com/search_key/1?key=", main: true },
  { n: "BizReach", q: "https://www.bizreach.jp/job/?keyword=", main: true },
  { n: "doda", q: "https://doda.jp/DodaFront/View/JobSearchList.action?kw=", main: true },
  { n: "Hello Work", q: "https://www.hellowork.mhlw.go.jp/", main: true, siteOnly: true },
  { n: "JAC Recruitment", q: "https://www.jac-recruitment.jp/en/job-search/?keyword=" },
  { n: "Robert Walters", q: "https://www.robertwalters.co.jp/en/jobs.html?keywords=" },
  { n: "Michael Page", q: "https://www.michaelpage.co.jp/jobs?keywords=" },
  { n: "Hays Japan", q: "https://www.hays.co.jp/" , siteOnly: true },
  { n: "en world Japan", q: "https://www.enworld.com/" , siteOnly: true },
  { n: "RGF Professional", q: "https://www.rgf-professional.jp/" , siteOnly: true },
  { n: "Japan Dev (tech)", q: "https://japan-dev.com/jobs?query=", tech: true },
  { n: "TokyoDev (tech)", q: "https://www.tokyodev.com/jobs?q=", tech: true }
];
function searchButtons(role, full) {
  const enc = encodeURIComponent(role);
  const senior = (STATE.dna?.seniority || "") === "executive" || (STATE.dna?.yrs || 0) >= 15;
  const list = SEARCH_SITES.filter(sx => (full ? (!sx.tech || TECH_RE.test(role)) : sx.main))
    .filter(sx => !(senior && /gaijinpot|wexpats|jobs in japan/i.test(sx.n) && false));
  const fresh = [], done = [];
  list.forEach(sx => {
    const url = sx.siteOnly ? sx.q : sx.q + enc;
    if (!claimLink(url)) return;
    (wasOpened(url) ? done : fresh).push(linkChip(sx.n, url));
  });
  return fresh.join("") + (done.length ? `<details style="width:100%;margin-top:6px"><summary class="sub" style="cursor:pointer">✓ ${tx("Already opened this week", "今週すでに開いた")} (${done.length})</summary><div class="chip-row" style="margin-top:6px">${done.join("")}</div></details>` : "");
}

/* ---------- role picker ---------- */
function renderRolePicker(withAll) {
  const roles = getSearchRoles();
  if (roles.length < 2 && !withAll) return `<p class="sub" style="margin:0 0 8px">${tx("Searching for", "検索職種")}: <strong>${esc(roles[0])}</strong></p>`;
  const cur = withAll && STATE._jobRole === "__all" ? "__all" : getActiveRole();
  return `<div class="chip-row" style="margin-bottom:10px">
    ${withAll ? `<button type="button" class="chip ${cur === "__all" ? "on" : ""}" data-pickrole="__all">${tx("All selected roles", "選択したすべての職種")}</button>` : ""}
    ${roles.map(r => `<button type="button" class="chip ${cur === r ? "on" : ""}" data-pickrole="${esc(r)}">${esc(r)}</button>`).join("")}
  </div>`;
}

/* ---------- Matches tab ---------- */
function liveInfoLine() {
  const i = STATE._liveInfo;
  if (STATE._liveBusy) {
    const p = STATE._liveProgress || { done: 0, total: 0 };
    return `<p class="sub">⏳ ${tx(`Checking job sources… ${p.done}/${p.total}`, `求人ソースを確認中… ${p.done}/${p.total}`)}</p>`;
  }
  if (!i) return `<p class="sub">${tx("Refresh searches the connected public feeds. Japan job-board links are separate and open the provider’s search page.", "更新すると接続済み公開フィードを検索します。日本の求人サイトへのリンクは別で、各サイトの検索ページを開きます。")}</p>`;
  const time = new Date(i.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const status = (i.sources || []).map(x => `<div class="sub" style="margin:3px 0">${x.ok ? "✓" : "⚠"} ${esc(x.name)} · ${x.ok ? (x.cached ? tx("Cached", "キャッシュ") : tx("Responded", "応答")) + " · " + x.count : esc(x.error)}</div>`).join("");
  return `<div class="card" style="padding:12px;margin:8px 0">
    <strong>${tx("Feed status", "フィード状況")}</strong>
    <p class="sub" style="margin:4px 0">${tx("Sources with usable data (including cache)", "キャッシュを含む利用可能なソース")}: <strong>${i.successCount || 0}/${i.sourceCount || 0}</strong> · ${tx("Feed results", "フィードの結果")}: <strong>${i.total}</strong></p>
    <p class="sub" style="margin:2px 0">${tx("Updated", "更新")}: ${time}${i.cached ? " · " + tx("Some results cached", "一部キャッシュ") : ""}</p>
    ${i.diag ? `<p class="sub" style="margin:2px 0">${tx(`Japan jobs found in feeds: ${i.diag.japanFound} · after your location: ${i.diag.afterLocation} · after work type: ${i.diag.afterWorkType} · matching your roles: ${i.diag.roleMatched}`, `フィード内の日本の求人：${i.diag.japanFound} · 勤務地適用後：${i.diag.afterLocation} · 勤務形態適用後：${i.diag.afterWorkType} · 希望職種に一致：${i.diag.roleMatched}`)}</p>
    ${i.diag.afterLocation > i.diag.afterWorkType ? `<p class="sub" style="color:var(--warn)">${tx("Your work-type choice hid some jobs.", "勤務形態の選択で一部の求人が非表示です。")} <button type="button" class="btn ghost sm" id="btnShowAllWork">${tx("Show all work types", "すべての勤務形態を表示")}</button></p>` : ""}` : ""}
    ${i.stale ? `<p class="sub" style="color:var(--warn)">${tx("Showing previous results because all sources failed this time.", "今回すべてのソースに失敗したため、前回の結果を表示しています。")}</p>` : ""}
    <details><summary class="sub" style="cursor:pointer">${tx("Source details", "ソースの詳細")} (${(i.sources || []).length})</summary>${status}</details>
    <p class="sub" style="margin:5px 0 0">${tx("Board search links are separate from public-feed results.", "求人サイトの検索リンクは、公開フィードの結果とは別です。")}</p>
  </div>`;
}

/* ---------- V9.3.0: CV status, verify banner, broaden search ---------- */
function renderCvStatus() {
  const m = STATE.cvFileMeta;
  if (m && m.stored !== false) {
    return `<div class="card" style="margin-bottom:12px;padding:10px 12px">
      <div style="font-size:13px;font-weight:700">📄 ${tx("CV saved on this device", "履歴書をこの端末に保存済み")}</div>
      <p class="sub" style="margin:2px 0 6px">${esc(m.name || "resume")} · ${tx("You can download it from any job card (My CV).", "各求人カードの「履歴書」から保存できます。")}</p>
      <button type="button" class="btn ghost sm" data-dl-cv>📄 ${tx("Download my CV", "履歴書を保存")}</button>
    </div>`;
  }
  return `<div class="card" style="margin-bottom:12px;padding:10px 12px">
    <div style="font-size:13px;font-weight:700">📄 ${tx("No CV saved yet", "履歴書は未保存です")}</div>
    <p class="sub" style="margin:2px 0 0">${tx("Upload your CV once from Start over / Home. It stays on this device.", "ホームから一度アップロードすると、この端末内に保存されます。")}</p>
  </div>`;
}
function renderVerifyBanner() {
  if (STATE.settings?.verifyBannerDismissed) return "";
  return `<div class="card accent" style="margin:10px 0;padding:10px 12px;display:flex;gap:8px;align-items:flex-start">
    <span aria-hidden="true">ℹ️</span>
    <div style="flex:1;font-size:12px">${tx("Results are from public feeds. Always verify the vacancy on the employer’s page.", "結果は公開フィードからのものです。必ず雇用主のページで求人を確認してください。")}</div>
    <button type="button" class="btn ghost sm" id="btnDismissVerify" aria-label="${tx("Dismiss", "閉じる")}" style="min-height:28px">✕</button>
  </div>`;
}
function renderBroadenCard(role, count) {
  const title = role && role !== "jobs in Japan" ? role : (STATE.profile?.skills?.[0] ? STATE.profile.skills[0] + " jobs" : "jobs");
  const links = boardSearchLinks(title);
  return `<div class="card accent" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700">🔭 ${tx("Search Japan job boards now", "今すぐ日本の求人サイトを検索")}</div>
    <p class="sub" style="margin:2px 0 6px">${count === 0
      ? tx(`No Japan-eligible feed results for “${title}”. Open a board below — each link searches that site for this role.`, `「${title}」の公開フィード結果はありません。下のリンクで各サイトを検索します。`)
      : tx(`Only ${count} feed result${count === 1 ? "" : "s"}. Search Japan boards directly for more openings.`, `フィード結果は${count}件のみです。日本の求人サイトで直接検索してください。`)}</p>
    <div class="chip-row">${links}</div>
    <p class="sub" style="margin:4px 0 0;font-size:11px">${tx("Search pages are not vacancy records. Check each listing and apply on the employer site.", "検索ページは求人情報ではありません。各求人を確認し、雇用主サイトで応募してください。")}</p>
  </div>`;
}

function renderExtraBoards(role) {
  const o = STATE.onboarding || {};
  const part = (o.workTypes || []).includes("part");
  const overseas = selectedLocations().includes("Overseas");
  if (!part && !overseas) return "";
  const jp = roleToJapanese(role) || role || "jobs";
  const q = encodeURIComponent(jp);
  const chip = (name, href) => `<a class="chip" href="${esc(safeUrl(href))}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${esc(name)}</a>`;
  let html = "";
  if (part) {
    html += `<div class="card accent" style="margin-bottom:12px"><div style="font-size:13px;font-weight:700">🕒 ${tx("Part-time job sites (Japan)", "パート・アルバイト求人サイト（日本）")}</div>
    <p class="sub" style="margin:2px 0 6px">${tx("Most part-time jobs are not in public feeds. These sites list them. Check each listing yourself.", "パート・アルバイト求人は公開フィードにほとんどありません。以下のサイトで探せます。各求人はご自身で確認してください。")}</p>
    <div class="chip-row">${chip("Indeed Japan", "https://jp.indeed.com/jobs?q=" + q + "+%E3%82%A2%E3%83%AB%E3%83%90%E3%82%A4%E3%83%88")}${chip("GaijinPot", "https://jobs.gaijinpot.com/en/job?keywords=" + q)}${chip("Hello Work (official)", "https://www.hellowork.mhlw.go.jp/")}${chip("Baitoru", "https://www.baitoru.com/")}${chip("Townwork", "https://townwork.net/")}${chip("Mynavi Baito", "https://baito.mynavi.jp/")}${chip("Timee", "https://timee.co.jp/")}</div></div>`;
  }
  if (overseas) {
    html += `<div class="card accent" style="margin-bottom:12px"><div style="font-size:13px;font-weight:700">🌏 ${tx("Overseas job search", "海外の求人検索")}</div>
    <p class="sub" style="margin:2px 0 6px">${tx("These search outside Japan with your role filled in. Check visa and work rules for each country.", "日本国外の求人を職種で検索します。国ごとのビザ・就労条件を確認してください。")}</p>
    <div class="chip-row">${chip("LinkedIn", "https://www.linkedin.com/jobs/search/?keywords=" + q)}${chip("Indeed", "https://www.indeed.com/jobs?q=" + q)}${chip("Jooble", "https://jooble.org/SearchResult?ukw=" + q)}${chip("Glassdoor", "https://www.glassdoor.com/Job/jobs.htm?sc.keyword=" + q)}</div></div>`;
  }
  return html;
}
function renderMatchesTab() {
  const roles = getSearchRoles();
  const all = (STATE.jobs || []).filter(j => j.source !== "Seed" && !(STATE.reportedJobs || {})[j.id]);
  const sel = STATE._jobRole;
  const showAll = sel === "__all" || roles.length < 2;
  const active = getActiveRole();
  const matchedAll = all.filter(j => (j.roles || []).length);
  const othersAll = all.filter(j => !(j.roles || []).length);
  const byRole = showAll ? matchedAll : matchedAll.filter(j => (j.roles || []).includes(active));
  const list = filteredJobs(byRole);
  const others = filteredJobs(othersAll);
  const othersShown = STATE._moreOthers ? others : others.slice(0, 5);

  const shortcuts = (STATE._jobRole === "__all" && roles.length > 1)
    ? roles.map(r => `<div style="margin-bottom:10px"><div style="font-size:12px;font-weight:700;margin-bottom:4px">${esc(r)}</div><div class="chip-row">${searchButtons(r, false)}</div></div>`).join("")
    : `<div class="chip-row">${searchButtons(active, true)}</div>`;

  return `
  ${renderCvStatus()}
  ${renderExtraBoards(active)}
  <div class="card" style="margin-bottom:12px">
    <div style="font-size:12px;font-weight:700;color:var(--mu);margin-bottom:6px">${tx("Your target roles", "希望職種")}</div>
    ${renderRolePicker(true)}
    ${selectedLocations().length ? `<p class="sub">${t("location_pref")}: <strong>${esc(locationLabel(selectedLocations()))}</strong>${(STATE.onboarding.workTypes || []).length ? " · " + esc(workTypeLabel(STATE.onboarding.workTypes)) : ""}</p>` : ""}
  </div>

  <div class="card accent" style="margin-bottom:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:2px">🔎 ${tx("Search jobs on Japan job boards", "日本の求人サイトで検索")}</div>
    <p class="sub" style="margin-bottom:8px">${tx("These open each provider’s search page. Application methods differ by vacancy; check the employer page.", "あなたの職種の各サイトの検索結果を開きます。応募方法は求人ごとに確認してください。")}</p>
    ${shortcuts}
  </div>

  <div class="btn-row">
    <button type="button" class="btn primary" id="btnSearchJobs" ${STATE._liveBusy ? "disabled" : ""}>${STATE._liveBusy ? tx("Searching…", "検索中…") : tx("Refresh live matches", "ライブマッチを更新")}</button>
  </div>
  ${liveInfoLine()}
  ${renderVerifyBanner()}
  ${v22FilterBar()}
  ${v22PartTimeBlock()}
  ${renderJobFilters()}
  ${list.length ? `
    <p class="sub" style="margin:10px 0 6px">${tx("Results returned by connected public feeds — check each employer page", "接続した公開フィードの結果 — 各雇用主のページで確認してください")} · ${list.length}${list.length !== byRole.length ? "/" + byRole.length : ""}</p>
    ${(STATE._moreList ? list : list.slice(0, 10)).map(renderJobCard).join("")}
    ${list.length > 10 && !STATE._moreList ? `<button type="button" class="btn secondary" id="btnMoreList" style="width:100%;margin-top:6px">${tx("Show all", "すべて表示")} (${list.length})</button>` : ""}
`
  : `<div class="card" style="text-align:center;padding:20px">
      <p class="muted">${byRole.length ? tx("No jobs match the current filters. Try broadening the filters.", "現在の条件に一致する求人はありません。条件を広げてください。") : tx("Public feeds returned no Japan-eligible hits for these roles. That does not mean Japan has no openings — use the recommendations and job-board searches below.", "公開フィードでは条件に合う日本対象の求人がありませんでした。求人がないという意味ではありません。下のおすすめと求人サイト検索を使ってください。")}</p>
      ${!byRole.length ? renderJobRecommendations({ compact: true }) : ""}
      <p class="sub" style="margin-top:8px">${tx("Try related titles or search Japan job boards directly below. Search links are not counted as vacancy listings.", "関連職種で検索するか、下の日本求人サイトを直接検索してください。検索リンクは求人件数に含みません。")}</p>
      <div class="chip-row">${searchButtons(active, true)}</div>
    </div>`}
  ${others.length ? `
    <h3 style="margin:16px 0 4px;font-size:15px">${tx("More jobs in Japan from the feeds", "フィードにある日本のその他の求人")} (${others.length})</h3>
    <p class="sub" style="margin:0 0 6px">${tx("Real listings that do not match your selected roles. They may still suit you. Check each employer page.", "希望職種には一致しませんが、実際の求人です。各雇用主のページで確認してください。")}</p>
    ${othersShown.map(renderJobCard).join("")}
    ${others.length > othersShown.length ? `<button type="button" class="btn secondary" id="btnMoreOthers" style="width:100%;margin-top:6px">${tx("Show more", "もっと見る")} (${others.length - othersShown.length})</button>` : ""}` : ""}
  ${!STATE._liveBusy && (list.length + others.length) < 5 ? renderBroadenCard(active, list.length + others.length) : ""}
  ${Object.keys(STATE.reportedJobs || {}).length ? `<p class="sub" style="margin-top:10px;text-align:center">${tx("Some job cards are hidden on this device.", "この端末では一部の求人を非表示にしています。")} <button type="button" class="btn ghost sm" data-restore-job-reports>${tx("Restore hidden jobs", "非表示の求人を戻す")}</button></p>` : ""}
  <p class="sub" style="margin-top:10px">${tx("Connected data: selected Greenhouse employer boards, Jobicy and Remotive. Japan job-board links are separate. The connected feeds do not cover the whole Japan market.", "接続データ：一部のGreenhouse企業ボード、Jobicy、Remotive。日本の求人サイトへのリンクは別です。接続済みフィードは日本の求人市場全体を網羅していません。")}</p>`;
}

/* ---------- Boards tab ---------- */
function renderBoardsTab() {
  const active = getActiveRole();
  const o = STATE.onboarding || {};
  const part = (o.workTypes || []).includes("part");
  const loc = (selectedLocations()[0] || o.location || "Tokyo");
  const gen = generateJpKeywords(active, part ? "part" : "full", loc);
  const boards = buildTieredBoardLinks(gen.primary, gen.locJp, part);
  const links = JAPAN_BOARDS.filter(b => b.linkOnly);
  return `
  <div class="card">
    <div style="font-size:13px;font-weight:700;margin-bottom:4px">${tx("Japan job boards — Japanese keywords first", "日本の求人ボード — 日本語キーワード優先")}</div>
    ${renderRolePicker(false)}
    ${renderJpKeywordBar(gen.pairs || gen.keywordsWithLoc, gen.primary)}
    <div class="sub" style="margin:8px 0 4px;font-size:12px;font-weight:700">① ${tx("Japanese boards", "日本語求人サイト")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:8px">
      ${boards.filter(b => b.tier === 1).map(b => `<a class="chip" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener" style="text-decoration:none;min-width:120px;justify-content:center">${esc(b.name)}</a>`).join("")}
    </div>
    <div class="sub" style="margin:10px 0 4px;font-size:12px;font-weight:700">② ${tx("Foreigner-friendly", "外国人向け")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:8px">
      ${boards.filter(b => b.tier === 2).map(b => `<a class="chip" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener" style="text-decoration:none;min-width:120px;justify-content:center">${esc(b.name)}</a>`).join("")}
    </div>
    <div class="sub" style="margin:10px 0 4px;font-size:12px;font-weight:700">③ ${tx("Professional", "プロ向け")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:8px">
      ${boards.filter(b => b.tier === 3).map(b => `<a class="chip" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener" style="text-decoration:none;min-width:120px;justify-content:center">${esc(b.name)}</a>`).join("")}
    </div>
  </div>
  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:4px">🔗 ${tx("Website links only (no direct job search)", "ウェブサイトリンクのみ（直接検索なし）")}</div>
    <div class="chip-row" style="flex-wrap:wrap;gap:8px">
      ${links.map(b => `<a class="chip" href="${esc(safeUrl(b.url))}" target="_blank" rel="noopener" style="text-decoration:none">${esc(b.name)}</a>`).join("")}
    </div>
  </div>
  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:2px">🏢 ${tx("Company career pages (website links only)", "企業採用ページ（リンクのみ）")}</div>
    <p class="sub" style="margin-bottom:8px">${tx("Open the company’s own careers site, then search for roles there.", "企業の採用サイトを開いて職種を検索。")}</p>
    <div class="chip-row" style="flex-wrap:wrap;gap:8px">
      ${CAREER_PAGES.map(c => `<a class="chip" href="${esc(safeUrl(c.url))}" target="_blank" rel="noopener" style="text-decoration:none">${esc(c.name)}</a>`).join("")}
    </div>
  </div>`;
}

/* ---------- wiring ---------- */
function wireLive() {
  $$("[data-pickrole]").forEach(b => b.addEventListener("click", () => {
    STATE._jobRole = b.dataset.pickrole;
    persist();
    render();
    try { searchLiveJobs(); } catch (_) {}
  }));
  $$("[data-copy-jp-kw]").forEach(b => b.addEventListener("click", () => {
    const text = b.getAttribute("data-copy-jp-kw") || "";
    if (!text) return;
    (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => {
      say(tx("Copied: ", "コピーしました：") + text, 1);
    }).catch(() => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        document.execCommand("copy"); document.body.removeChild(ta);
        say(tx("Copied: ", "コピーしました：") + text, 1);
      } catch { say(tx("Copy failed", "コピー失敗"), 0); }
    });
  }));
}
// FindJob Now V9.2.0 — Job boards / employer links / application-note preparation
// q = search URL prefix (role appended). Where no reliable search URL exists, q is omitted and the site home opens.

const JAPAN_JOB_BOARD_SOURCES = [
  { id: "linkedin", name: "LinkedIn Easy Apply", url: "https://www.linkedin.com/jobs/", q: "https://www.linkedin.com/jobs/search/?location=Japan&f_AL=true&keywords=", tags: ["easy", "upload"], en: "Use the Easy Apply filter to find roles that offer this option. Review each vacancy and complete submission on LinkedIn.", jp: "Easy Applyフィルターを使用。応募方法は求人ごとに異なります。各求人の応募条件を確認してください。" },
  { id: "indeed", name: "Indeed Japan", url: "https://jp.indeed.com/", q: "https://jp.indeed.com/jobs?q=", tags: ["easy", "upload"], en: "Search Japan vacancies. Application options vary by listing; check the vacancy page.", jp: "日本の求人を検索できます。応募方法は求人ごとに異なるため、求人ページで確認してください。" },
  { id: "careercross", name: "CareerCross", url: "https://www.careercross.com/en/", q: "https://www.careercross.com/en/job-search?keywords=", tags: ["upload", "bilingual"], en: "Search bilingual and international roles. Profile, recruiter contact and application options vary.", jp: "バイリンガル・国際系の求人を検索できます。プロフィールや応募方法は求人ごとに異なります。" },
  { id: "daijob", name: "Daijob", url: "https://www.daijob.com/en/", q: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=", tags: ["upload", "bilingual"], en: "Search bilingual and international roles. Check the current vacancy and profile options.", jp: "バイリンガル・国際系の求人を検索できます。求人内容とプロフィール登録方法を確認してください。" },
  { id: "gaijinpot", name: "GaijinPot Jobs", url: "https://jobs.gaijinpot.com/en/", q: "https://jobs.gaijinpot.com/en/job?keywords=", tags: ["upload", "foreign", "easy"], en: "Japan job listings for international applicants. Check each vacancy’s language, visa and application conditions.", jp: "外国人向けの日本の求人サイトです。言語・ビザ・応募条件は求人ごとに確認してください。" },
  { id: "jobsinjapan", name: "Jobs in Japan", url: "https://jobsinjapan.com/", tags: ["easy", "upload", "foreign"], en: "Japan vacancies for international applicants. Application and CV options vary by listing.", jp: "外国人向けの日本の求人を掲載。応募方法や履歴書の提出方法は求人ごとに異なります。" },
  { id: "wexpats", name: "WeXpats Jobs", url: "https://we-xpats.com/en/job/as/jp/", tags: ["upload", "foreign"], en: "Job-search service for foreign residents. Check each vacancy’s requirements and application route.", jp: "外国人向けの求人サービスです。求人条件と応募方法を確認してください。" },
  { id: "green", name: "Green (IT / startup)", url: "https://www.green-japan.com/", tags: ["upload", "sme"], en: "IT and startup listings. Check each vacancy’s work language and application route.", jp: "IT・スタートアップ関連の求人。業務言語と応募方法は求人ごとに確認してください。" },
  { id: "wantedly", name: "Wantedly", url: "https://www.wantedly.com/", q: "https://www.wantedly.com/projects?q=", tags: ["sme", "easy"], en: "Startup and team listings. The initial contact and application method vary by project.", jp: "スタートアップやチームの求人。最初の連絡方法や応募方法は案件ごとに異なります。" },
  { id: "tokyodev", name: "TokyoDev", url: "https://www.tokyodev.com/", q: "https://www.tokyodev.com/jobs?q=", tags: ["upload", "foreign"], en: "Developer vacancies in Japan. Confirm the role’s language, visa and application requirements.", jp: "日本の開発職求人。業務言語・ビザ・応募条件を求人ごとに確認してください。" },
  { id: "japandev", name: "Japan Dev", url: "https://japan-dev.com/", q: "https://japan-dev.com/jobs?q=", tags: ["upload", "foreign"], en: "Developer vacancies in Japan. Check each employer’s application instructions.", jp: "日本の開発職求人。雇用主の応募手順を求人ごとに確認してください。" },
  { id: "workjapan", name: "WORK JAPAN", url: "https://workjapan.jp/", tags: ["upload", "foreign"], en: "Japan job board. Confirm eligibility, language and submission details on each listing.", jp: "日本の求人サイトです。応募資格・言語・提出方法を求人ごとに確認してください。" },
  { id: "careerjet", name: "Careerjet Japan", url: "https://www.careerjet.jp/", q: "https://www.careerjet.jp/search/jobs?s=", tags: ["upload"], en: "Job-search aggregator. Follow the original employer link and confirm the vacancy there.", jp: "求人検索の集約サイトです。元の雇用主リンクを開いて求人内容を確認してください。" },
  { id: "glassdoor", name: "Glassdoor Japan", url: "https://www.glassdoor.com/Job/japan-jobs-SRCH_IL.0,5_IN123.htm", tags: ["easy", "upload"], en: "Application methods and CV upload options vary by vacancy; check the employer page.", jp: "応募方法と履歴書の提出方法は求人ごとに異なります。個別の求人ページを確認してください。" },
  { id: "reed", name: "Reed Japan (if available)", url: "https://www.reedglobal.com/en-jp", tags: ["upload"], en: "Recruiter-led search. Check whether Japan roles are currently available.", jp: "リクルーター経由の求人検索です。日本の求人が現在あるか確認してください。" }
];

const AGENCY_SOURCES = [
  { id: "ragent", name: "Recruit Agent", url: "https://www.r-agent.com/", tags: ["top", "japanese"], en: "Large Japan recruitment agency. Service and language requirements depend on the role.", jp: "日本の大手人材紹介会社です。サービス内容や必要言語は求人ごとに異なります。" },
  { id: "jac", name: "JAC Recruitment", url: "https://www.jac-recruitment.jp/en/", q: "https://www.jac-recruitment.jp/en/job-search/?keyword=", tags: ["top", "bilingual"], en: "Bilingual & global roles. Priority agency.", jp: "バイリンガル・外資系に強い。優先エージェント。" },
  { id: "robertwalters", name: "Robert Walters", url: "https://www.robertwalters.co.jp/en/", q: "https://www.robertwalters.co.jp/en/jobs.html?keywords=", tags: ["top", "bilingual"], en: "Professional roles; check the language requirement on each vacancy.", jp: "専門職、英語対応。" },
  { id: "hays", name: "Hays Japan", url: "https://www.hays.co.jp/", tags: ["top", "bilingual"], en: "Specialist recruiter for IT, finance, engineering.", jp: "IT・金融・エンジニア等の専門エージェント。" },
  { id: "michaelpage", name: "Michael Page", url: "https://www.michaelpage.co.jp/en", q: "https://www.michaelpage.co.jp/jobs?keywords=", tags: ["top", "bilingual"], en: "Mid–senior professional placements.", jp: "ミドル〜シニア層の人材紹介。" },
  { id: "enworld", name: "en world Japan", url: "https://www.enworld.com/", tags: ["bilingual"], en: "Search roles at international employers; language and requirements vary by vacancy.", jp: "外資系・バイリンガル求人。" },
  { id: "randstad", name: "Randstad Japan", url: "https://www.randstad.co.jp/", tags: ["staffing"], en: "Staffing + permanent placement.", jp: "派遣・人材紹介。" },
  { id: "persol", name: "PERSOL Career", url: "https://persol-career.co.jp/", tags: ["japanese"], en: "Large Japanese agency, many SME clients.", jp: "大手エージェント。中小企業の求人も多い。" },
  { id: "rgf", name: "RGF Professional", url: "https://www.rgf-professional.jp/", tags: ["bilingual"], en: "Recruit Group’s professional recruiter.", jp: "リクルートグループの専門エージェント。" },
  { id: "adecco", name: "Adecco Japan", url: "https://www.adecco.co.jp/", tags: ["staffing"], en: "Temp-to-perm & staffing — quick entry.", jp: "派遣・紹介予定派遣。早く入社しやすい。" },
  { id: "manpower", name: "ManpowerGroup Japan", url: "https://www.manpowergroup.jp/", tags: ["staffing"], en: "Staffing agency with wide SME coverage. (Added)", jp: "中小企業にも強い派遣会社。（追加）" },
  { id: "pasona", name: "Pasona", url: "https://www.pasona.co.jp/", tags: ["staffing"], en: "Staffing & placement. (Added)", jp: "派遣・人材紹介。（追加）" },
  { id: "bizreach", name: "BizReach", url: "https://www.bizreach.jp/", tags: ["japanese"], en: "Headhunters contact you. Good for experienced pros. (Added)", jp: "ヘッドハンターからスカウト。経験者向け。（追加）" }
];

const SME_SOURCES = [
  { id: "wantedly2", name: "Wantedly", url: "https://www.wantedly.com/", q: "https://www.wantedly.com/projects?q=", en: "Startups & small teams, casual first contact.", jp: "スタートアップ・小規模チーム。気軽な応募。" },
  { id: "green2", name: "Green Japan", url: "https://www.green-japan.com/", en: "IT / startup / growth SMEs.", jp: "IT・スタートアップ・成長中の中小企業。" },
  { id: "tokyodev2", name: "TokyoDev", url: "https://www.tokyodev.com/", q: "https://www.tokyodev.com/jobs?q=", en: "Developer job listings. Confirm Japanese level and visa support for each employer and role.", jp: "エンジニア向け。ビザ支援と応募資格は求人ごとに確認してください。サイト名だけでは判断できません。" },
  { id: "japandev2", name: "Japan Dev", url: "https://japan-dev.com/", q: "https://japan-dev.com/jobs?query=", en: "Developer vacancies in Japan. Check each employer’s language and application requirements.", jp: "英語対応のテック企業（規模問わず）。" },
  { id: "hellowork", name: "Hello Work", url: "https://www.hellowork.mhlw.go.jp/", en: "Government board. Mostly small & regional employers.", jp: "公共職業安定所。中小・地方企業が中心。" },
  { id: "engage", name: "Engage (en-japan)", url: "https://en-gage.net/", en: "Free for SMEs to post, so lots of small employers.", jp: "中小企業が無料で掲載。小規模企業が多い。" },
  { id: "wexpats", name: "WeXpats Jobs", url: "https://we-xpats.com/en/job/as/jp/", tags: ["foreign"], en: "Job listings for foreign residents. Check availability and conditions on the original vacancy page.", jp: "外国人向けの求人を掲載。募集状況と条件は元の求人ページで確認してください。" },
  { id: "indeed2", name: "Indeed Japan", url: "https://jp.indeed.com/", q: "https://jp.indeed.com/jobs?q=", en: "Filter by small company / region in the site.", jp: "サイト内で中小企業・地域を絞り込み。" },
  { id: "doda", name: "doda", url: "https://doda.jp/", en: "Large board with many mid-size firms. (Added)", jp: "中堅企業の求人が多い。（追加）" },
  { id: "mynavi", name: "Mynavi Global", url: "https://global.mynavi.jp/", en: "Mid-size Japanese firms hiring foreigners. (Added)", jp: "外国人採用に積極的な中堅企業。（追加）" }
];

const TAG_LABEL = {
  easy: ["⚡ Online apply may be available", "⚡ オンライン応募対応の場合あり"], upload: ["📄 CV upload may be available", "📄 履歴書アップロード対応の場合あり"],
  bilingual: ["🌐 Bilingual", "🌐 バイリンガル"], foreign: ["🧑‍💼 International applicant focus", "🧑‍💼 外国人向け"],
  sme: ["🏢 SME/Startup", "🏢 中小/スタートアップ"], top: ["⭐ Priority", "⭐ 優先"],
  staffing: ["🧑‍🔧 Staffing", "🧑‍🔧 派遣"], japanese: ["🇯🇵 Japanese-heavy", "🇯🇵 日本語中心"]
};

const PRIORITY_ORDER = [
  ["Job-board applications", "求人サイトからの応募"], ["Resume-upload jobs", "履歴書アップロード求人"],
  ["Recruiter-submitted jobs", "エージェント経由の求人"], ["SME companies", "中小企業"],
  ["Startups", "スタートアップ"], ["Regional companies", "地方企業"]
];

const STEPS = [
  ["1 · Upload your CV once (stays on this device). Roles are chosen for you from the resume.", "1 · 履歴書を一度アップロード（端末内のみ）。職種は履歴書から自動選択。"],
  ["2 · Apply now: open your best-matched real openings and tap Apply — your CV and note are ready.", "2 · 今すぐ応募：最適な実際の募集を開き「応募」をタップ。履歴書と応募文は準備済み。"],
  ["3 · Apply online: use the sites where you upload your CV and paste the note.", "3 · オンライン応募：履歴書をアップロードし応募文を貼り付けられるサイトを利用。"],
  ["4 · Search & check: open agencies, company and public sites for openings.", "4 · 探して確認：エージェント・企業・公的サイトを開いて募集を確認。"],
  ["5 · Mark applied, then follow up after 5–7 days in Tracker.", "5 · 応募済みにして、5〜7日後にTrackerでフォロー。"]
];

/* ---------- Application note ---------- */
function buildApplicationNote(lang, role, company, name, jobCtx) {
  const r = (role || "").trim(), co = (company || "").trim();
  const mp = getMasterProfile();
  const n = (name || mp.name || STATE.profile?.name || "").trim();
  const ctx = jobCtx || {};
  const userJlpt = (STATE.profile && STATE.profile.jlpt) || (STATE.onboarding && STATE.onboarding.japanese) || "";
  const reqLevel = ctx.jlptLevel || ""; // e.g. "N2", "N3"
  const needsVisa = ctx.visaSupport === true;
  const englishOnly = ctx.englishOnly === true;

  // Prefer user-authored master note as base when present and role is generic
  const master = (STATE.masterNote || "").trim();
  if (master && master.length > 40) {
    // V21.1: the user's default note is used for ANY job; {{role}}/{{company}} are filled in
    const out = personalizeNote(master, { title: r, company: co });
    if (n && !out.includes(n)) return out + "\n\n" + n;
    return out;
  }

  // Extra lines that adapt to the job + user profile
  let extraEn = [];
  let extraJp = [];

  if (reqLevel && /N[1-5]/i.test(String(reqLevel))) {
    const need = parseInt(String(reqLevel).replace(/\D/g, ""), 10) || 0;
    const have = parseInt(String(userJlpt).replace(/\D/g, ""), 10) || 0;
    if (have && have <= need) {
      extraEn.push(`I am currently studying for JLPT ${reqLevel} and am committed to reaching the required level.`);
      extraJp.push(`現在JLPT ${reqLevel}の取得に向けて学習を進めており、必要なレベル到達に向けて取り組んでおります。`);
    } else if (!have && need) {
      extraEn.push(`I am actively studying Japanese and aiming for JLPT ${reqLevel}.`);
      extraJp.push(`日本語を積極的に学習中で、JLPT ${reqLevel}の取得を目指しております。`);
    }
  }
  if (englishOnly) {
    extraEn.push("I am comfortable working in a fully English-speaking environment.");
    extraJp.push("英語のみの環境での業務に問題なく対応できます。");
  }
  if (needsVisa || /need_sponsorship|student|wh/i.test(mp.visaStatus || STATE.onboarding?.visaStatus || "")) {
    extraEn.push("I would be grateful for any visa sponsorship support available for this role.");
    extraJp.push("就労ビザのスポンサーシップについてご支援いただけますと幸いです。");
  }

  // Light personalization from master note if present
  if (master && master.length > 40 && r) {
    // Use first meaningful paragraph of master note as skill summary
    const firstPara = master.split(/\n\n+/)[0].replace(/^Dear[^\n]+/i, "").trim().slice(0, 280);
    if (firstPara.length > 30) {
      extraEn.unshift(firstPara);
    }
  }

  if (lang === "jp") {
    const bodyExtra = extraJp.length ? "\n" + extraJp.join("\n") + "\n" : "";
    return `採用ご担当者様

${co ? co + "の" : "貴社の"}${r ? "「" + r + "」" : "求人"}に応募させていただきたく、ご連絡いたしました。
これまでの経験とスキルを活かし、貴社の事業に貢献できると考えております。
${bodyExtra}
履歴書を添付いたしました。ご都合のよい日時に面接の機会をいただけますと幸いです。

ご検討のほど、よろしくお願いいたします。

${n}`;
  }
  const bodyExtra = extraEn.length ? "\n" + extraEn.join(" ") + "\n" : "";
  return `Dear Hiring Manager,

I am writing to apply for ${r ? "the " + r + " position" : "this position"}${co ? " at " + co : ""}.
${bodyExtra}
Please find my resume attached. I would welcome the opportunity to discuss how my experience can contribute to your team.

I am available for an interview at your convenience.

Thank you for your consideration.

Best regards,
${n}`;
}

/* ---------- Daily counter ---------- */
const DAILY_GOAL = 5; // V10: quality over volume
function getDaily() {
  const d = new Date().toISOString().slice(0, 10);
  if (!STATE.daily || STATE.daily.date !== d) STATE.daily = { date: d, count: 0, easy: 0, agency: 0, sme: 0, large: 0 };
  return STATE.daily;
}

/* ---------- Rendering ---------- */
function srcQuery() { return encodeURIComponent((typeof getActiveRole === "function" ? getActiveRole() : "") || "jobs"); }


function sortedEasySources() {
  const rank = s => {
    const t = s.tags || [];
    let r = 0;
    if (t.includes("easy")) r += 3;
    if (t.includes("upload")) r += 2;
    if (t.includes("foreign") || t.includes("bilingual")) r += 1;
    return -r;
  };
  return [...JAPAN_JOB_BOARD_SOURCES].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

function cvReadyBar() {
  const has = !!(STATE.cvFileMeta && (STATE.cvFileMeta.stored === true || !!STATE.cvFileB64));
  const name = STATE.cvFileMeta?.name || "";
  if (has) {
    return `<div class="card" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-color:rgba(74,222,128,0.35)">
      <div style="min-width:0"><div style="font-size:12px;font-weight:700;color:var(--ok)">✅ ${tx("CV ready", "履歴書準備完了")}</div>
      <div class="sub" style="margin:0;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</div></div>
      <button type="button" class="btn secondary sm" data-dl-cv style="flex-shrink:0">${tx("Download CV", "履歴書DL")}</button>
    </div>`;
  }
  return `<div class="card" style="padding:10px 12px">
    <div style="font-size:12px;font-weight:700">${tx("No CV stored yet", "履歴書未保存")}</div>
    <p class="sub" style="margin:4px 0 8px;font-size:11px">${tx("Upload a PDF on Home so you can download it in one tap when applying.", "ホームでPDFをアップロードすると、応募時にワンタップでダウンロードできます。")}</p>
    <button type="button" class="btn secondary sm" data-go-upload>${tx("Upload resume", "履歴書をアップロード")}</button>
  </div>`;
}

function renderSourceCard(s, kind) {
  const href = s.q ? s.q + srcQuery() + (s.suffix || "") : s.url;
  const tags = (s.tags || []).map(k => `<span class="badge ${k === "top" ? "ready" : "source"}">${tx(TAG_LABEL[k][0], TAG_LABEL[k][1])}</span>`).join("");
  return `
  <article class="job-card" style="padding:12px">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
      <div style="min-width:0">
        <div class="job-title" style="font-size:15px">${esc(s.name)}</div>
        <p class="sub" style="margin-top:4px;font-size:12px">${esc(tx(s.en, s.jp))}</p>
      </div>
      <a class="btn primary sm" href="${esc(safeUrl(href))}" target="_blank" rel="noopener" data-src-open="${kind}" style="flex-shrink:0;min-height:36px">${kind === "easy" ? tx("Open board", "求人サイトを開く") : (s.q ? tx("Search", "検索") : (kind === "agency" ? tx("Register", "登録") : tx("Website", "サイト")))}</a>
    </div>
    ${tags ? `<div class="job-meta" style="margin-top:6px">${tags}</div>` : ""}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px">
      <span class="sub">${tx("External site · check its current vacancies", "外部サイト・最新の求人情報を確認してください")}</span>
      <button type="button" class="btn ghost sm" data-report="${esc(s.id)}" style="min-height:28px;font-size:11px;padding:2px 8px">${tx("Hide link on this device", "この端末でリンクを非表示")}</button>
    </div>
  </article>`;
}

function renderSourceGroups(list, kind, noPicker) {
  const vis = visibleSources(list);
  const hrefOf = x => x.q ? x.q + srcQuery() + (x.suffix || "") : x.url;
  const todo = [], done = [];
  vis.forEach(x => { const h = hrefOf(x); if (!claimLink(h)) return; (wasOpened(h) ? done : todo).push(x); });
  const withQ = todo.filter(x => x.q), noQ = todo.filter(x => !x.q);
  const head = (t0) => `<p class="sub" style="margin:14px 0 6px;font-weight:700">${t0}</p>`;
  return `${noPicker ? "" : renderRolePicker(false)}
  ${withQ.length ? head(tx("🔎 Search with your role", "🔎 職種で検索")) + withQ.map(x => renderSourceCard(x, kind)).join("") : ""}
  ${noQ.length ? head(tx("🔗 Website links only", "🔗 ウェブサイトリンクのみ")) + noQ.map(x => renderSourceCard(x, kind)).join("") : ""}
  ${done.length ? `<details style="margin-top:12px"><summary class="sub" style="cursor:pointer">✓ ${tx("Already opened this week", "今週すでに開いた")} (${done.length})</summary>${done.map(x => renderSourceCard(x, kind)).join("")}</details>` : ""}
  ${!todo.length && !done.length ? `<p class="sub" style="margin-top:10px">${tx("No new links here — these were already shown on this screen.", "この画面では新しいリンクはありません（表示済み）。")}</p>` : ""}
  ${renderRestoreRow(list)}`;
}

function renderNoteCard() {
  const lang = STATE._noteLang || "en";
  const role = (typeof getSearchRoles === "function" ? getSearchRoles()[0] : "") || "";
  const name = STATE.profile?.name || "";
  const text = buildApplicationNote(lang, STATE._noteRole ?? (role === "jobs in Japan" ? "" : role), STATE._noteCo || "", name);
  return `
  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:6px">${tx("✉️ Ready-to-use application note", "✉️ すぐ使える応募文")}</div>
    <div class="tabs" style="margin-bottom:8px">
      <button type="button" class="tab ${lang === "en" ? "on" : ""}" data-notelang="en">English</button>
      <button type="button" class="tab ${lang === "jp" ? "on" : ""}" data-notelang="jp">日本語</button>
    </div>
    <input id="noteRole" class="input" type="text" placeholder="${tx("Role", "職種")}" value="${esc(STATE._noteRole ?? (role === "jobs in Japan" ? "" : role))}" style="width:100%;margin-bottom:6px">
    <input id="noteCo" class="input" type="text" placeholder="${tx("Company (optional)", "会社名（任意）")}" value="${esc(STATE._noteCo || "")}" style="width:100%;margin-bottom:8px">
    <textarea id="noteText" class="textarea" rows="9" style="width:100%">${esc(text)}</textarea>
    <button type="button" class="btn secondary sm" id="copyNote" style="margin-top:8px">${tx("Copy note", "コピー")}</button>
  </div>`;
}


/* ---------- Tokyo Public & Institutional (official sources) ---------- */
const TOKYO_PUBLIC_SOURCES = [
  {
    id: "mofa",
    name: "Ministry of Foreign Affairs (MOFA)",
    nameJp: "外務省（採用情報）",
    url: "https://www.mofa.go.jp/mofaj/annai/saiyo/index.html",
    en: "Official recruitment page for permanent staff, mid-career / experienced hires, and fixed-term posts. Open the page to see currently open positions and apply through the MOFA application process (often via their my-page system).",
    jp: "総合職・専門職・一般職、社会人経験者採用、任期付職員などの公式採用ページ。現在の募集はサイトで確認し、外務省の応募手続き（マイページ等）で応募してください。",
    tags: ["public", "tokyo", "midcareer"]
  },
  {
    id: "jetro",
    name: "JETRO (Japan External Trade Organization)",
    nameJp: "ジェトロ（採用情報）",
    url: "https://www.jetro.go.jp/recruit/",
    en: "Current recruitment includes Tokyo headquarters posts in export support platform operations and digital marketing / overseas content business operations, plus regional posts. Open each vacancy notice to confirm duties and eligibility; application documents are accepted by email as stated on the page.",
    jp: "正規職員・常勤嘱託・非常勤・アドバイザー・専門家などの採用情報。公式採用ページで募集中のポストを確認し、各募集要項の方法で応募してください。",
    tags: ["public", "tokyo", "midcareer", "foreign"]
  },
  {
    id: "jica",
    name: "JICA — Mid-career / Career Recruitment",
    nameJp: "JICA（社会人採用）",
    url: "https://www.jica.go.jp/recruit/shokuin/mid-career/recruit02.html",
    en: "JICA's fixed-term mid-career system advertises around 30 positions monthly. Roles, location, language requirements and eligibility vary by vacancy; register on the recruitment My Page and check the individual current vacancy details. The permanent generalist winter recruitment has a separate selection timetable.",
    jp: "国際協力機構の社会人採用（総合職・有期雇用職制）。採用マイページに登録し、募集中のポストを確認してオンラインで応募します。",
    tags: ["public", "tokyo", "midcareer", "foreign"]
  },
  {
    id: "embassies",
    name: "Foreign Embassies in Tokyo",
    nameJp: "駐日外国公館（大使館）",
    url: "https://www.mofa.go.jp/about/emb_cons/protocol/",
    en: "Official list of foreign missions in Japan (MOFA protocol pages). Many embassies post local staff and specialist vacancies on their own websites or LinkedIn. Use this directory to find the embassy, then open its careers / recruitment page to check openings and apply.",
    jp: "外務省の駐日外国公館リスト。多くの大使館は自国サイトやLinkedInで現地スタッフ・専門職を募集します。リストから大使館を探し、各公館の採用ページで募集を確認して応募してください。",
    tags: ["public", "tokyo", "foreign"]
  },
  {
    id: "tokyo_foreigner_center",
    name: "Tokyo Employment Service Center for Foreigners",
    nameJp: "東京外国人雇用サービスセンター",
    url: "https://jsite.mhlw.go.jp/tokyo-foreigner/",
    en: "Public employment service (Hello Work system) for foreign residents and international students seeking full-time work in professional categories. Visit in person (Yotsuya / FRESC) or use the centre’s guidance pages; job counselling and placement are free. English support available by appointment.",
    jp: "専門的・技術的分野での就職を目指す外国人・留学生向けの公的職業紹介（ハローワーク系統）。四ツ谷のセンター（FRESC）で無料の職業相談・紹介を利用できます。英語対応は予約制。",
    tags: ["public", "tokyo", "foreign", "free"]
  }
];

function renderTokyoPublicTab() {
  const role = (typeof getActiveRole === "function" ? getActiveRole() : "") || "";
  return `
  <div class="card" style="border-color:rgba(212,179,106,0.45)">
    <div style="font-size:14px;font-weight:700">🏛️ ${tx("Tokyo Public & Institutional", "東京の公的・国際機関")}</div>
    <p class="sub" style="margin-top:6px">${tx(
      "These are official recruitment channels (not third-party job boards). Open each site to see currently open positions and complete the application on that organisation’s page. FindJob Now does not submit applications for you.",
      "第三者の求人サイトではなく、各機関の公式採用窓口です。サイトを開いて募集中のポストを確認し、各機関の手続きで応募してください。FindJob Nowは代理応募しません。"
    )}</p>
  </div>
  ${TOKYO_PUBLIC_SOURCES.map(s => {
    const title = STATE.settings?.lang === "jp" ? (s.nameJp || s.name) : s.name;
    const desc = STATE.settings?.lang === "jp" ? s.jp : s.en;
    const tagHtml = (s.tags || []).map(t => {
      const map = {
        public: ["🏛️ Official", "🏛️ 公式"],
        tokyo: ["📍 Tokyo", "📍 東京"],
        midcareer: ["🧑‍💼 Mid-career", "🧑‍💼 社会人"],
        foreign: ["🌐 Foreigner-friendly path", "🌐 外国人向けルート"],
        free: ["🆓 Free service", "🆓 無料"]
      };
      const lab = map[t] || [t, t];
      return `<span class="chip" style="font-size:10px;padding:2px 6px">${STATE.settings?.lang === "jp" ? lab[1] : lab[0]}</span>`;
    }).join("");
    return `
    <div class="card" style="margin-top:10px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div style="font-weight:700;font-size:14px">${esc(title)}</div>
      </div>
      <div class="chip-row" style="margin:6px 0">${tagHtml}</div>
      <p class="sub" style="margin:0 0 10px">${esc(desc)}</p>
      <a class="btn primary sm" style="display:inline-block;text-decoration:none" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
        🔗 ${tx("Open official page · check openings · apply there", "公式ページを開く · 募集を確認 · そこで応募")}
      </a>
    </div>`;
  }).join("")}
  <div class="card" style="margin-top:12px;padding:12px;border-style:dashed">
    <div style="font-size:13px;font-weight:700">${tx("How to use this section", "このセクションの使い方")}</div>
    <ol style="margin:8px 0 0 18px;font-size:13px;color:var(--mu);line-height:1.55">
      <li>${tx("Open the official page for the organisation that interests you.", "興味のある機関の公式ページを開く。")}</li>
      <li>${tx("Check whether any positions are currently open (recruitment windows open and close).", "現在募集中のポストがあるか確認する（募集期間は限られます）。")}</li>
      <li>${tx("Follow that organisation’s application instructions (often a my-page or email).", "各機関の応募方法（マイページやメールなど）に従う。")}</li>
      <li>${tx("After you apply, mark it in the Tracker tab and set a follow-up reminder.", "応募後はTrackerタブに記録し、フォローアップを設定する。")}</li>
    </ol>
  </div>
  ${typeof renderNoteCard === "function" ? renderNoteCard() : ""}
  `;
}

function renderEasyTab() {
  return `
  ${cvReadyBar()}
  <div class="card">
    <div style="font-size:13px;font-weight:700">${tx("🔎 Job boards (open → find a vacancy → apply on the provider site)", "🔎 求人サイト（開く→求人を選ぶ→各サイトで応募）")}</div>
    <p class="sub" style="margin-top:4px">${tx("These links open external job boards. Application methods vary by vacancy; complete the employer or job-board application yourself. You can prepare a note and download your CV from this app.", "外部の求人サイトを開きます。応募方法は求人ごとに異なります。雇用主または求人サイトでご自身で応募してください。このアプリでは応募文の準備と履歴書のダウンロードができます。")}</p>
  </div>
  <div class="card" style="padding:12px;border-color:rgba(244,180,0,0.4)">
    <p class="sub" style="margin:0;font-weight:600">${tx("Want matching results from connected feeds?", "接続済みフィードから一致する求人を探す")}</p>
    <p class="sub" style="margin:6px 0 0">${tx("Use the “Feed matches” tab. It shows public-feed results; you still complete the employer’s application process on its website.", "「フィード結果」タブでは公開フィードの結果を表示します。応募手続きは雇用主のウェブサイトで行ってください。")}</p>
  </div>
  <div style="margin-top:10px">${renderSourceGroups(sortedEasySources(), "easy")}</div>
  ${renderNoteCard()}`;
}

function renderAgencyTab() {
  return `
  <div class="card">
    <div style="font-size:13px;font-weight:700">${tx("🤝 Recruitment & Staffing Agencies", "🤝 人材紹介・派遣会社")}</div>
    <p class="sub" style="margin-top:4px">${tx("Some agencies may introduce candidates to employers after screening. Services and language requirements vary; check each agency’s process.", "選考後に企業を紹介するエージェントもあります。サービス内容や必要言語は会社ごとに異なるため、各社の手続きを確認してください。")}</p>
  </div>
  <div style="margin-top:10px">${renderSourceGroups(AGENCY_SOURCES, "agency")}</div>
  <div class="card" style="margin-top:12px"><p class="sub">${tx("Tip: use the application note in the Job boards tab when emailing recruiters. Staffing (haken) agencies may be one route into Japan-based work.", "ヒント: エージェントへのメールには求人サイトタブの応募文を利用。派遣会社は外国人にとって最短の入口になることも。")}</p></div>`;
}

function renderSmeTab() {
  return `
  <div class="card">
    <div style="font-size:13px;font-weight:700">${tx("🏢 SME & Startup Jobs", "🏢 中小企業・スタートアップ求人")}</div>
    <p class="sub" style="margin-top:4px">${tx("Smaller companies mean less competition.", "小さな会社ほど競争が少ない。")}</p>
    <ul class="why-list">
      <li class="good">✓ ${tx("Fewer applicants", "応募者が少ない")}</li>
      <li class="good">✓ ${tx("Faster hiring", "採用が早い")}</li>
      <li class="good">✓ ${tx("Higher response rate", "返信率が高い")}</li>
      <li class="good">✓ ${tx("Better interview chances", "面接の可能性が高い")}</li>
      <li class="good">✓ ${tx("More willing to sponsor visas", "ビザ支援に前向き")}</li>
    </ul>
  </div>
  <div style="margin-top:10px">${renderSourceGroups(SME_SOURCES, "sme")}</div>`;
}

function renderPlanTab() {
  const d = getDaily();
  const pct = Math.min(100, Math.round(d.count / DAILY_GOAL * 100));
  const mix = [["Job boards", "求人サイト", 40], ["Agencies", "エージェント", 30], ["SME", "中小企業", 20], ["Large companies", "大企業", 10]];
  return `
  <div class="card accent">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:13px;font-weight:700">${tx("🎯 Today’s applications", "🎯 今日の応募数")}</div>
      <strong style="color:var(--ac)">${d.count} / ${DAILY_GOAL}</strong>
    </div>
    <div class="match-bar" style="margin:8px 0"><i style="width:${pct}%"></i></div>
    <div class="btn-row cols-2">
      <button type="button" class="btn primary sm" data-daily="+1" style="width:100%">+ ${tx("Applied", "応募した")}</button>
      <button type="button" class="btn ghost sm" data-daily="-1" style="width:100%">− ${tx("Undo", "取消")}</button>
    </div>
    <p class="sub" style="margin-top:8px">${tx("Target: 3–5 well-matched applications per day. Resets daily.", "目標：1日3〜5件の厳選応募。毎日リセット。")}</p>
  </div>

  ${renderFollowUpCard()}
  ${renderProgressCard()}

  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:6px">${tx("The winning mix", "おすすめ配分")}</div>
    ${mix.map(m => `
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-top:6px"><span>${tx(m[0], m[1])}</span><strong>${m[2]}% · ~${Math.round(DAILY_GOAL * m[2] / 100)}/${tx("day", "日")}</strong></div>
      <div class="match-bar"><i style="width:${m[2]}%"></i></div>`).join("")}
  </div>

  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:6px">${tx("Apply in this priority", "応募の優先順位")}</div>
    <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.7">${PRIORITY_ORDER.map(p => `<li>${tx(p[0], p[1])}</li>`).join("")}</ol>
    <p class="sub" style="margin-top:8px">${tx("Don’t focus only on famous companies.", "有名企業だけに絞らない。")}</p>
  </div>

  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:6px">${tx("Best job types to prioritize", "優先すべき求人タイプ")}</div>
    <div class="chip-row">
      ${[["Job boards", "求人サイト"], ["CV upload option (check listing)", "履歴書提出方法を求人ごとに確認"], ["No cover letter", "カバーレター不要"], ["International applicant roles", "外国人応募可能な求人"], ["Recruiter submission", "エージェント推薦"], ["Immediate hiring", "急募"], ["Visa sponsorship (confirm per vacancy)", "ビザ支援（求人ごとに確認）"]].map(c => `<span class="chip on" style="cursor:default">✅ ${tx(c[0], c[1])}</span>`).join("")}
    </div>
  </div>

  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:6px">${tx("5-step strategy", "5ステップ戦略")}</div>
    <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.7">${STEPS.map(s => `<li>${tx(s[0], s[1])}</li>`).join("")}</ol>
  </div>
  <div class="card" style="margin-top:12px"><p class="sub"><strong>${tx("Top 10 to start:", "まず登録する10サイト:")}</strong> Recruit Agent · LinkedIn Easy Apply · Indeed · CareerCross · Daijob · JAC · Wantedly · Green · TokyoDev · SME/Startups</p></div>
  ${renderPrivacyCard()}`;
}

function wireSources() {
  $$("[data-notelang]").forEach(b => b.addEventListener("click", () => { STATE._noteLang = b.dataset.notelang; render(); }));
  const refresh = () => {
    const ta = $("noteText"); if (!ta) return;
    STATE._noteRole = $("noteRole").value; STATE._noteCo = $("noteCo").value;
    ta.value = buildApplicationNote(STATE._noteLang || "en", STATE._noteRole, STATE._noteCo, STATE.profile?.name || "");
  };
  $("noteRole")?.addEventListener("input", refresh);
  $("noteCo")?.addEventListener("input", refresh);
  $("copyNote")?.addEventListener("click", () => {
    const text = $("noteText")?.value || "";
    (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => say(tx("Copied", "コピーしました"), 1)).catch(() => { $("noteText")?.select(); say(tx("Press copy on selected text", "選択したテキストをコピーしてください"), 0); });
  });
  $$("[data-src-open]").forEach(a => a.addEventListener("click", () => {
    // Opening a source never counts as an application; no state change.
  }));
  $$("[data-dl-cv]").forEach(b => b.addEventListener("click", () => downloadMyCV()));
  $$("[data-go-upload]").forEach(b => b.addEventListener("click", () => { setView("landing"); }));
  $$("[data-daily]").forEach(b => b.addEventListener("click", () => {
    const c = bumpDaily(b.dataset.daily === "+1" ? 1 : -1);
    render();
    if (b.dataset.daily === "+1" && c === DAILY_GOAL) say(tx("🎉 Daily goal reached!", "🎉 今日の目標達成！"), 1);
  }));
}
// FindJob Now V7.4 — Smart job filters/flags, quick "Applied", follow-ups, streak & weekly summary,
// interview prep + keigo email templates, link health (verified / report), privacy.


function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

/* ---------- Daily counter + history + streak ---------- */
function bumpDaily(delta) {
  const d = getDaily();
  d.count = Math.max(0, d.count + delta);
  if (!STATE.history) STATE.history = {};
  STATE.history[d.date] = d.count;
  persist();
  return d.count;
}
function lastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) { const k = addDays(-i); out.push({ k, v: (STATE.history || {})[k] || 0 }); }
  return out;
}
function currentStreak() {
  const h = STATE.history || {};
  let s = 0, i = (h[addDays(0)] || 0) > 0 ? 0 : 1;
  while ((h[addDays(-i)] || 0) > 0) { s++; i++; }
  return s;
}

/* ---------- Follow-ups due ---------- */
function followUpsDue() {
  const t0 = today();
  return (STATE.applications?.applied || []).filter(i => {
    if (i.followUp) return i.followUp <= t0;
    const d = daysSince(i.appliedAt || i.savedAt);
    return d != null && d >= 7;
  });
}

/* ---------- Job flags + filters ---------- */
function jobFlags(job) {
  const o = STATE.onboarding || {};
  const text = `${job.title || ""} ${job.company || ""} ${job.description || job.desc || ""}`;
  const out = [];
  const needsJa = /japanese (is )?(required|fluent|fluency|business)|business[- ]level japanese|jlpt|\bn[1-2]\b|日本語(必須|堪能|ビジネス)/i.test(text);
  const enOk = /english (only|ok|speaking)|no japanese|without japanese|japanese not required|英語/i.test(text);
  if (needsJa && (o.japanese || 0) < 4) out.push(["warn", tx("Japanese likely required — your level is below N2", "日本語が必要な可能性 — あなたのレベルはN2未満")]);
  else if (enOk) out.push(["good", tx("English may be usable in this role — confirm the working-language requirement in the listing", "英語で働ける可能性")]);
  const visaStatus = job.visaStatus || (job.visa ? "yes" : "unknown");
  if (visaStatus === "yes") out.push(["good", tx("Visa sponsorship explicitly mentioned — confirm for this role", "ビザ支援の明記あり — この職種で利用可能か確認")]);
  else if (visaStatus === "no") out.push(["warn", tx("The listing says visa sponsorship is not available", "求人にビザ支援なしと記載")]);
  else if (o.visaStatus === "need_sponsorship") out.push(["warn", tx("Visa support is not stated — ask the employer", "ビザ支援の記載なし — 雇用主に確認")]);
  if (job.remote) out.push(["good", tx("Remote possible", "リモート可")]);
  return out;
}
function jobFilterState() { if (!STATE._jf) STATE._jf = { visa: false, noJa: false, remote: false, easy: false, min: 0, week: false, tokyo: false }; return STATE._jf; }
function filteredJobs(jobs) {
  const f = jobFilterState();
  return jobs.filter(j => {
    if (!v22TypeOk(j)) return false;
    if (f.visa && (j.visaStatus || (j.visa ? "yes" : "unknown")) !== "yes") return false;
    if (f.remote && !j.remote) return false;
    const jr = j.japaneseRequirement || detectJapaneseRequirement(`${j.title || ""} ${j.description || ""}`);
    if (f.noJa && jr !== "not_required" && jr !== "english_only") return false;
    if (f.easy && j.easyApply !== true) return false;
    if (f.week && (j.daysPosted == null || j.daysPosted > 7)) return false;
    if (f.tokyo && !/tokyo|東京/i.test(String(j.location || ""))) return false;
    if (f.min && (j.matchScore || 0) < f.min) return false;
    return true;
  });
}
function renderJobFilters() {
  const f = jobFilterState();
  const chip = (k, label, on) => `<button type="button" class="chip ${on ? "on" : ""}" data-jf="${k}">${label}</button>`;
  return `<div class="chip-row" style="margin:10px 0 4px">
    ${chip("easy", "⚡ " + tx("Easy Apply confirmed", "簡単応募確認済み"), f.easy)}
    ${chip("week", "🆕 " + tx("This week", "今週掲載"), f.week)}
    ${chip("tokyo", "📍 Tokyo", f.tokyo)}
    ${chip("visa", "🛂 " + tx("Visa support", "ビザ支援"), f.visa)}
    ${chip("noJa", "🇬🇧 " + tx("No Japanese needed", "日本語不要"), f.noJa)}
    ${chip("remote", "🏠 " + tx("Remote", "リモート"), f.remote)}
    ${chip("min", "⭐ 60%+", f.min === 60)}
    <button type="button" class="chip" id="btnAllFilters">${tx("All", "すべて")}</button>
    <button type="button" class="chip" id="btnClearFilters">${tx("Clear", "クリア")}</button>
  </div>`;
}
function renderJobFlags(job) {
  const fl = jobFlags(job);
  return fl.length ? `<ul class="why-list" style="margin-top:8px">${fl.map(x => `<li class="${x[0] === "good" ? "good" : "miss"}">${x[0] === "good" ? "✓" : "⚠"} ${esc(x[1])}</li>`).join("")}</ul>` : "";
}

/* ---------- Progress card (Plan tab) ---------- */
function renderProgressCard() {
  const days = lastDays(7), max = Math.max(DAILY_GOAL, ...days.map(d => d.v));
  const total7 = days.reduce((a, d) => a + d.v, 0);
  const A = STATE.applications || {};
  const nApplied = (A.applied || []).length, nInt = (A.interview || []).length, nOff = (A.offer || []).length, nRej = (A.rejected || []).length;
  const sent = nApplied + nInt + nOff + nRej;
  const saved = (A.saved || []).length;
  const viewed = Number(STATE.jobsViewed || 0);
  const reply = sent ? Math.round((nInt + nOff + nRej) / sent * 100) : 0;
  const interviewRate = sent ? Math.round(nInt / sent * 100) : 0;
  const offerRate = sent ? Math.round(nOff / sent * 100) : 0;
  const rejectionRate = sent ? Math.round(nRej / sent * 100) : 0;
  const streak = currentStreak();
  const wd = ["S", "M", "T", "W", "T", "F", "S"];
  return `
  <div class="card" style="margin-top:12px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-size:13px;font-weight:700">${tx("📈 This week", "📈 今週")}</div>
      <strong style="color:var(--ac)">🔥 ${streak} ${tx("day streak", "日連続")}</strong>
    </div>
    <div style="display:flex;align-items:flex-end;gap:6px;height:70px;margin:10px 0 4px">
      ${days.map(d => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">
        <div style="width:100%;border-radius:4px 4px 0 0;background:${d.v >= DAILY_GOAL ? "var(--ok)" : "var(--ac)"};opacity:${d.v ? 1 : .2};height:${Math.max(4, Math.round(d.v / max * 100))}%"></div>
        <span class="sub" style="font-size:10px;margin-top:2px">${wd[new Date(d.k).getDay()]}</span></div>`).join("")}
    </div>
    <div style="display:flex;justify-content:space-between;font-size:12px;margin-top:6px">
      <span>${tx("Applications (7d)", "応募数(7日)")}: <strong>${total7}</strong></span>
      <span>${tx("Saved", "保存")}: <strong>${saved}</strong></span>
      <span>${tx("Interviews", "面接")}: <strong>${nInt}</strong></span>
      <span>${tx("Interview rate", "面接率")}: <strong>${interviewRate}%</strong></span>
    </div>
    <div class="sub" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px">${tx("Offers", "内定")}: <strong>${nOff}</strong> · ${tx("Offer rate", "内定率")}: <strong>${offerRate}%</strong> · ${tx("Rejections", "不採用")}: <strong>${nRej}</strong> · ${tx("Rejection rate", "不採用率")}: <strong>${rejectionRate}%</strong></div>
    ${sent >= 10 && reply < 10 ? `<p class="sub" style="margin-top:8px">💡 ${tx("Low replies: try SME/Startup + agencies, and tailor your note per job.", "返信が少ない場合: 中小企業・エージェントを増やし、応募文を求人ごとに調整。")}</p>` : ""}
  </div>`;
}
function renderFollowUpCard() {
  const due = followUpsDue();
  if (!due.length) return "";
  return `
  <div class="card" style="margin-top:12px;border-color:var(--ac)">
    <div style="font-size:13px;font-weight:700;color:var(--ac);margin-bottom:6px">⏰ ${tx("Follow up today", "今日フォローする")} (${due.length})</div>
    ${due.slice(0, 5).map(i => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;padding:5px 0">
      <span style="min-width:0">${esc(i.title || "Role")} · ${esc(i.company || "")}</span>
      <span style="display:flex;gap:4px;flex-shrink:0"><button type="button" class="btn sm secondary" data-fu-note="${esc(i.id)}" style="min-height:32px;font-size:11px">✉️ ${tx("Email", "メール")}</button><button type="button" class="btn sm ghost" data-fu-snooze="${esc(i.id)}" style="min-height:32px;font-size:11px">+3d</button></span>
    </div>`).join("")}
  </div>`;
}

/* ---------- Link health ---------- */
function visibleSources(list) { return list.filter(s => !(STATE.reported || {})[s.id]); }
function renderRestoreRow(list) {
  const n = list.filter(s => (STATE.reported || {})[s.id]).length;
  return n ? `<p class="sub" style="margin-top:10px;text-align:center">${tx(`${n} reported link(s) hidden.`, `報告済みリンク${n}件を非表示中。`)} <a href="#" data-restore-links style="color:var(--ac)">${tx("Restore", "元に戻す")}</a></p>` : "";
}

/* ---------- Prep tab ---------- */
const PREP_QS = [
  ["Please introduce yourself.", "自己紹介をお願いします。", "60 seconds: background → strengths → why this role."],
  ["Why do you want to work in Japan?", "なぜ日本で働きたいのですか。", "Give a long-term reason, not just “I like Japan”."],
  ["Why our company?", "志望動機を教えてください。", "Name 1–2 specific things about the company."],
  ["What are your strengths and weaknesses?", "長所と短所を教えてください。", "Weakness + how you are improving it."],
  ["What is your Japanese level?", "日本語のレベルを教えてください。", "Be honest: JLPT level + how you use it daily."],
  ["What is your visa status?", "在留資格は何ですか。", "State type and expiry; say if you need sponsorship."],
  ["Where do you see yourself in 3–5 years?", "3〜5年後のキャリアプランは？", "Link your goal to the company’s growth."],
  ["Tell us about a difficulty you overcame.", "困難を乗り越えた経験は？", "Use situation → action → result."],
  ["What salary do you expect?", "希望年収はいくらですか。", "Give a range based on market; say you are flexible."],
  ["When can you start?", "入社可能時期はいつですか。", "Include notice period / visa change time."],
  ["Do you have any questions for us?", "何か質問はありますか。（逆質問）", "Always ask 1–2: team, onboarding, expectations."]
];
function prepTemplates(lang, role, co, name) {
  const r = role || (lang === "jp" ? "【職種】" : "[Role]"), c = co || (lang === "jp" ? "【会社名】" : "[Company]"), n = name || (lang === "jp" ? "【氏名】" : "[Your name]");
  if (lang === "jp") return [
    ["📧 応募メール", `件名：【応募】${r}の件（${n}）\n\n${c}\n採用ご担当者様\n\nはじめてご連絡いたします。${n}と申します。\n貴社の${r}の求人を拝見し、応募させていただきたくご連絡いたしました。\n履歴書・職務経歴書を添付いたしますので、ご確認いただけますと幸いです。\n\nご多忙のところ恐れ入りますが、ご検討のほど、何卒よろしくお願い申し上げます。\n\n${n}`],
    ["⏰ 選考状況の確認", `件名：【ご確認のお願い】${r}応募の件（${n}）\n\n${c}\n採用ご担当者様\n\nお世話になっております。先日${r}に応募いたしました${n}と申します。\nその後の選考状況につきまして、ご教示いただけますと幸いです。\nお忙しいところ恐縮ですが、何卒よろしくお願い申し上げます。\n\n${n}`],
    ["📅 面接日程の返信", `件名：Re: 面接日程のご連絡（${n}）\n\n${c}\n採用ご担当者様\n\nお世話になっております。${n}です。\n面接日程のご連絡をいただき、誠にありがとうございます。\n【日時】に伺います。当日はどうぞよろしくお願いいたします。\n\n${n}`],
    ["🙏 面接のお礼", `件名：面接のお礼（${n}）\n\n${c}\n採用ご担当者様\n\n本日はお忙しい中、面接のお時間をいただき、誠にありがとうございました。\nお話を伺い、貴社で${r}として貢献したいという思いがさらに強くなりました。\n引き続き、何卒よろしくお願い申し上げます。\n\n${n}`],
    ["🚪 内定辞退", `件名：内定辞退のご連絡（${n}）\n\n${c}\n採用ご担当者様\n\nこの度は内定のご連絡をいただき、誠にありがとうございます。\n慎重に検討を重ねた結果、誠に勝手ながら、今回は辞退させていただきたく存じます。\nご期待に沿えず、深くお詫び申し上げます。\n\n${n}`]
  ];
  return [
    ["📧 Application email", `Subject: Application for ${r} – ${n}\n\nDear Hiring Manager at ${c},\n\nI am writing to apply for the ${r} position. Please find my resume attached.\nI would welcome the chance to discuss how I can contribute to your team.\n\nThank you for your time and consideration.\n\nBest regards,\n${n}`],
    ["⏰ Status follow-up", `Subject: Following up – ${r} application (${n})\n\nDear Hiring Team at ${c},\n\nI applied for the ${r} position recently and wanted to follow up on the status of my application. I remain very interested and am happy to provide anything further.\n\nThank you for your time.\n\nBest regards,\n${n}`],
    ["📅 Reply to interview invite", `Subject: Re: Interview schedule – ${n}\n\nDear Hiring Team at ${c},\n\nThank you for the invitation. I confirm my availability on [date/time] and look forward to meeting you.\n\nBest regards,\n${n}`],
    ["🙏 Interview thank-you", `Subject: Thank you – ${r} interview\n\nDear Hiring Team at ${c},\n\nThank you for taking the time to interview me today. Our conversation strengthened my interest in the ${r} role and in contributing to your team.\n\nBest regards,\n${n}`],
    ["🚪 Decline an offer", `Subject: Regarding your offer – ${n}\n\nDear Hiring Team at ${c},\n\nThank you very much for the offer. After careful consideration, I must respectfully decline. I sincerely appreciate your time and wish you every success.\n\nBest regards,\n${n}`]
  ];
}
function renderPrepTab() {
  const lang = STATE._noteLang || "en";
  const role = STATE._noteRole || "", co = STATE._noteCo || "", name = STATE.profile?.name || "";
  const tpls = prepTemplates(lang, role, co, name);
  return `
  <div class="card">
    <div style="font-size:13px;font-weight:700">${tx("🎤 Interview prep & email templates", "🎤 面接準備・メールテンプレート")}</div>
    <p class="sub" style="margin-top:4px">${tx("Polite (keigo) Japanese emails and English versions. Fill role & company, then copy.", "敬語の日本語メールと英語版。職種・会社名を入力してコピー。")}</p>
  </div>
  <div class="card" style="margin-top:12px">
    <div class="tabs" style="margin-bottom:8px">
      <button type="button" class="tab ${lang === "en" ? "on" : ""}" data-notelang="en">English</button>
      <button type="button" class="tab ${lang === "jp" ? "on" : ""}" data-notelang="jp">日本語</button>
    </div>
    <input id="prepRole" class="input" type="text" placeholder="${tx("Role", "職種")}" value="${esc(role)}" style="width:100%;margin-bottom:6px">
    <input id="prepCo" class="input" type="text" placeholder="${tx("Company", "会社名")}" value="${esc(co)}" style="width:100%">
  </div>
  ${tpls.map((x, i) => `
  <div class="card" style="margin-top:10px">
    <div style="font-size:13px;font-weight:700;margin-bottom:6px">${x[0]}</div>
    <textarea class="textarea" rows="7" style="width:100%" readonly id="tpl${i}">${esc(x[1])}</textarea>
    <button type="button" class="btn secondary sm" data-copy-tpl="tpl${i}" style="margin-top:6px">${tx("Copy", "コピー")}</button>
  </div>`).join("")}
  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:8px">${tx("Common interview questions", "よくある面接質問")}</div>
    ${PREP_QS.map(q => `<div style="padding:8px 0;border-top:1px solid var(--bd)"><div style="font-size:13px;font-weight:600">${esc(q[0])}</div><div class="sub" style="font-size:12px">${esc(q[1])}</div><div style="font-size:12px;color:var(--ac);margin-top:2px">💡 ${esc(q[2])}</div></div>`).join("")}
  </div>`;
}

function renderPrivacyCard() {
  return `<div class="card" style="margin-top:12px"><div style="font-size:13px;font-weight:700;margin-bottom:4px">🔒 ${tx("Privacy", "プライバシー")}</div>
  <p class="sub">${tx("Your resume, profile and tracker stay on this device only — nothing is uploaded to our servers. Job searches send only your role keywords to public job sources. Use 💾 Backup to keep a copy; clearing browser data deletes your data. Site links open third-party websites with their own privacy policies.", "履歴書・プロフィール・トラッカーはこの端末内のみに保存され、サーバーには送信されません。求人検索は職種キーワードのみを公開求人ソースに送信します。💾バックアップでコピーを保存してください。ブラウザデータを消すとデータも消えます。外部サイトはそれぞれのプライバシーポリシーに従います。")}</p></div>`;
}

/* ---------- Wiring ---------- */
function wireBoost() {
  $$("[data-jf]").forEach(b => b.addEventListener("click", () => {
    const f = jobFilterState(), k = b.dataset.jf;
    if (k === "min") f.min = f.min === 60 ? 0 : 60; else f[k] = !f[k];
    render();
  }));
  $$("[data-job-applied]").forEach(b => b.addEventListener("click", () => {
    const job = (STATE.jobs || []).find(j => j.id === b.dataset.jobApplied);
    if (!job) return;
    const A = STATE.applications;
    if ((A.applied || []).some(x => x.id === job.id)) { say(tx("Already marked applied", "応募済みです"), 1); return; }
    for (const col of ["saved", "interview", "offer", "rejected"]) { const i = (A[col] || []).findIndex(x => x.id === job.id); if (i >= 0) A[col].splice(i, 1); }
    A.applied = A.applied || [];
    A.applied.unshift({ ...job, status: "applied", savedAt: today(), appliedAt: today(), followUp: addDays(5), notes: "", salary: "", interviewDate: "" });
    const c = bumpDaily(1);
    say(tx(`Marked applied · today ${c}/${DAILY_GOAL}`, `応募済みに記録 · 今日 ${c}/${DAILY_GOAL}`), 1);
    render();
  }));
  $$("[data-job-note]").forEach(b => b.addEventListener("click", () => {
    const job = (STATE.jobs || []).find(j => j.id === b.dataset.jobNote);
    if (!job) return;
    STATE._noteRole = job.title; STATE._noteCo = job.company; STATE._jobsTab = "easy";
    render(); window.scrollTo(0, 0);
    say(tx("Note filled for this job — edit and copy", "この求人の応募文を作成しました"), 1);
  }));
  $$("[data-report]").forEach(b => b.addEventListener("click", () => {
    if (!STATE.reported) STATE.reported = {};
    STATE.reported[b.dataset.report] = today(); persist(); render();
    say(tx("Hidden on this device. No report was sent to the provider.", "この端末で非表示にしました。提供元には報告を送信していません。"), 1);
  }));
  $$("[data-restore-links]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); STATE.reported = {}; persist(); render(); }));
  $$("[data-fu-snooze]").forEach(b => b.addEventListener("click", () => {
    const it = findApp(b.dataset.fuSnooze); if (!it) return;
    it.followUp = addDays(3); persist(); render();
  }));
  $$("[data-fu-note]").forEach(b => b.addEventListener("click", () => {
    const it = findApp(b.dataset.fuNote); if (!it) return;
    STATE._noteRole = it.title; STATE._noteCo = it.company; STATE._jobsTab = "prep"; render(); window.scrollTo(0, 0);
  }));
  ["prepRole", "prepCo"].forEach(id => $(id)?.addEventListener("change", () => {
    STATE._noteRole = $("prepRole").value; STATE._noteCo = $("prepCo").value; render();
  }));
  $$("[data-copy-tpl]").forEach(b => b.addEventListener("click", () => {
    const ta = $(b.dataset.copyTpl); if (!ta) return;
    (navigator.clipboard?.writeText(ta.value) || Promise.reject()).then(() => say(tx("Copied", "コピーしました"), 1)).catch(() => { ta.select(); say(tx("Select & copy manually", "選択してコピーしてください"), 0); });
  }));
}
// FindJob Now V7.1 — Resume Intelligence + Interview + Japan tools

function renderTools() {
  const tool = STATE._tool || null;
  const comp = profileCompletionScore();
  return `
  ${renderNextPointer(true)}
  <h2 style="margin-top:10px">${tx("Toolkit", "ツールキット")}</h2>
  <p class="sub">${tx("Profile, resume tools, interview, culture, visa, JLPT & more", "プロフィール・履歴書・面接・文化・ビザ・JLPTなど")}</p>
  <div class="card accent" style="margin:8px 0 12px;padding:10px 12px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <div>
        <div style="font-weight:800;font-size:14px">📋 ${tx("Master Application Profile", "マスター応募プロフィール")}</div>
        <div class="sub" style="margin:2px 0 0">${tx("Completion", "完成度")}: <strong>${comp}%</strong> · ${tx("Local only", "端末内のみ")}</div>
      </div>
      <button type="button" class="btn primary sm" data-tool="masterprofile">${tx("Edit", "編集")}</button>
    </div>
  </div>
  <div class="card" style="margin:0 0 12px;padding:10px 12px;border:1px solid rgba(212,179,106,.35)">
    <div style="font-weight:800;font-size:14px">🧩 ${tx("Chrome / Edge Helper (V18)", "Chrome / Edge ヘルパー（V18）")}</div>
    <p class="sub" style="margin:4px 0 0">${tx("Install the FindJob Now Helper extension, open this page, tap Sync to Helper, then on employer apply pages use Fill form + note. You always press Submit.", "FindJob Now Helper拡張を入れ、このページで「Sync to Helper」→雇用主の応募ページで「Fill form + note」。送信は必ずあなたが行います。")}</p>
  </div>
  <div class="tool-grid">
    <button type="button" class="tool-card" data-tool="masterprofile"><span class="icon">👤</span><span class="label">${tx("Profile & Note", "プロフィール・応募文")}</span></button>
    <button type="button" class="tool-card" data-tool="ats"><span class="icon">📊</span><span class="label">${t("ats_score")}</span></button>
    <button type="button" class="tool-card" data-tool="rewrite"><span class="icon">✍️</span><span class="label">${t("rewrite")}</span></button>
    <button type="button" class="tool-card" data-tool="achieve"><span class="icon">🏆</span><span class="label">${t("achievement")}</span></button>
    <button type="button" class="tool-card" data-tool="interview"><span class="icon">🎤</span><span class="label">${t("interview_practice")}</span></button>
    <button type="button" class="tool-card" data-tool="interviewprep"><span class="icon">📋</span><span class="label">${t("interview_prep")}</span></button>
    <button type="button" class="tool-card" data-tool="salary"><span class="icon">💰</span><span class="label">${t("salary_benchmarks")}</span></button>
    <button type="button" class="tool-card" data-tool="visa"><span class="icon">🛂</span><span class="label">${t("visa_deep")}</span></button>
    <button type="button" class="tool-card" data-tool="culture"><span class="icon">🏯</span><span class="label">${t("culture_tips")}</span></button>
    <button type="button" class="tool-card" data-tool="jpresume"><span class="icon">📝</span><span class="label">${t("jp_resume")}</span></button>
    <button type="button" class="tool-card" data-tool="jlpt"><span class="icon">📚</span><span class="label">${t("jlpt_resources")}</span></button>
    <button type="button" class="tool-card" data-tool="areas"><span class="icon">🗺</span><span class="label">${t("tokyo_areas")}</span></button>
    <button type="button" class="tool-card" data-tool="apify"><span class="icon">⚙</span><span class="label">${tx("Apify settings", "Apify設定")}</span></button>
  </div>
  <div id="toolPanel" class="tool-panel ${tool ? "" : "hidden"}"></div>
  ${renderTierNote()}
  `;
}

function renderTierNote() {
  return `
  <div class="card" style="margin-top:16px;opacity:0.85">
    <div style="font-size:12px;font-weight:700;color:var(--mu)">${tx("Plan", "プラン")}: <span style="color:var(--ac)">${t(STATE.tier + "_tier")}</span></div>
    <p class="sub" style="margin-top:6px">${tx("Pro & Premium tiers coming later — structure is ready.", "Pro・Premiumは今後対応予定。枠組みのみ準備済み。")}</p>
  </div>`;
}

function wireTools() {
  $$("[data-tool]").forEach(el => {
    el.addEventListener("click", () => {
      STATE._tool = el.dataset.tool;
      const panel = $("toolPanel");
      if (!panel) return;
      panel.classList.remove("hidden");
      panel.innerHTML = renderToolPanel(el.dataset.tool);
      wireToolPanel(el.dataset.tool);
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function renderToolPanel(tool) {
  if (tool === "masterprofile") return renderMasterProfile();
  if (tool === "ats") return renderAts();
  if (tool === "rewrite") return renderRewrite();
  if (tool === "achieve") return renderAchieve();
  if (tool === "interview") return renderInterview();
  if (tool === "interviewprep") return renderInterviewPrep();
  if (tool === "salary") return renderSalary();
  if (tool === "visa") return renderVisaDeep();
  if (tool === "culture") return renderCulture();
  if (tool === "jpresume") return renderJpResume();
  if (tool === "jlpt") return renderJlpt();
  if (tool === "areas") return renderTokyoAreas();
  if (tool === "apify") return renderApifySettings();
  return "";
}
function renderApifySettings() {
  const token = getApifyToken();
  const masked = token ? (token.slice(0, 6) + "…" + token.slice(-4)) : "";
  return `
  <h3>⚙ ${tx("Apify settings", "Apify設定")}</h3>
  <p class="sub">${tx("Optional. Your personal Apify API token lets the app fetch real Japanese part-time listings (Baitoru / Indeed JP). Stored only in this browser — never sent to our servers.", "任意。個人のApify APIトークンを設定すると、実際の日本語パート求人（バイトル / Indeed JP）を取得できます。このブラウザのみに保存され、当方サーバーには送信されません。")}</p>
  <div class="card" style="margin:10px 0;padding:12px">
    <label class="sub" style="display:block;margin-bottom:6px">${tx("Apify API token", "Apify APIトークン")}</label>
    <input type="password" class="input" id="apifyTokenInput" value="${esc(token)}" placeholder="apify_api_…" autocomplete="off" style="width:100%">
    ${token ? `<p class="sub" style="margin:6px 0 0;font-size:11px">${tx("Saved", "保存済み")}: ${esc(masked)}</p>` : ""}
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
      <button type="button" class="btn primary sm" id="apifyTokenSave">${tx("Save token", "トークンを保存")}</button>
      <button type="button" class="btn ghost sm" id="apifyTokenClear">${tx("Clear", "削除")}</button>
    </div>
    <p class="sub" style="margin:10px 0 0;font-size:11px">🔒 ${tx("Privacy: token stays on this device (localStorage key fj_apify_token). The app only calls api.apify.com with your token when you search part-time jobs.", "プライバシー：トークンはこの端末（localStorageキー fj_apify_token）にのみ保存。パート検索時のみ api.apify.com に送信されます。")}</p>
  </div>
  <p class="sub" style="font-size:12px">${tx("Get a free token at", "無料トークンの取得先")}: <a href="https://console.apify.com/account/integrations" target="_blank" rel="noopener">console.apify.com</a></p>
  `;
}

function renderMasterProfile() {
  const mp = getMasterProfile();
  const comp = profileCompletionScore();
  const note = STATE.masterNote || "";
  const visaOpts = [
    ["", tx("Select…", "選択…")],
    ["national", "Japanese national"],
    ["pr", "Permanent Resident"],
    ["spouse", "Spouse visa"],
    ["work_visa", "Work visa (Engineer/Specialist etc.)"],
    ["wh", "Working Holiday"],
    ["student", "Student"],
    ["need_sponsorship", "Need sponsorship"]
  ];
  return `
  <h3>👤 ${tx("Master Application Profile", "マスター応募プロフィール")}</h3>
  <p class="sub">${tx("Fill once. Used to pre-fill notes and track readiness. Stored only on this device.", "一度入力。応募文と準備度に使用。この端末のみに保存。")}</p>
  <div class="card" style="margin:8px 0 12px;padding:10px">
    <div style="font-size:13px;font-weight:700">${tx("Profile completion", "プロフィール完成度")}: <span style="color:var(--ac)">${comp}%</span></div>
    <div class="progress-track" style="margin-top:6px;height:6px"><i style="width:${comp}%;background:var(--ac)"></i></div>
  </div>
  <div class="form-grid" style="display:grid;gap:8px">
    <label class="sub">${tx("Full name", "氏名")}<input class="input" id="mpName" value="${esc(mp.name)}" placeholder="Rafat Kotaki"></label>
    <label class="sub">${tx("Email", "メール")}<input class="input" id="mpEmail" type="email" value="${esc(mp.email)}" placeholder="you@example.com"></label>
    <label class="sub">${tx("Phone", "電話")}<input class="input" id="mpPhone" value="${esc(mp.phone)}" placeholder="+81..."></label>
    <label class="sub">${tx("Current location", "現在地")}<input class="input" id="mpLoc" value="${esc(mp.currentLocation)}" placeholder="Tokyo"></label>
    <label class="sub">${tx("Nationality", "国籍")}<input class="input" id="mpNat" value="${esc(mp.nationality)}" placeholder="e.g. Egyptian / Japanese"></label>
    <label class="sub">${tx("Visa status", "ビザ状況")}
      <select class="input" id="mpVisa">
        ${visaOpts.map(([v,l]) => `<option value="${v}" ${mp.visaStatus===v?"selected":""}>${esc(l)}</option>`).join("")}
      </select>
    </label>
    <label class="sub">${tx("LinkedIn URL", "LinkedIn")}<input class="input" id="mpLi" value="${esc(mp.linkedin)}" placeholder="https://linkedin.com/in/..."></label>
    <label class="sub">${tx("Portfolio / Website", "ポートフォリオ / サイト")}<input class="input" id="mpPort" value="${esc(mp.portfolio || mp.website)}" placeholder="https://..."></label>
    <label class="sub">${tx("Preferred locations (comma)", "希望勤務地（カンマ区切り）")}<input class="input" id="mpPrefsLoc" value="${esc((mp.preferredLocations||[]).join(", "))}" placeholder="Tokyo, Remote"></label>
    <label class="sub">${tx("Preferred roles (comma)", "希望職種（カンマ区切り）")}<input class="input" id="mpPrefsRole" value="${esc((mp.preferredRoles||[]).join(", "))}" placeholder="Travel Operations, Customer Success"></label>
  </div>
  <h4 style="margin:16px 0 6px">${tx("Default Application Note / Master Cover Letter", "デフォルト応募文 / マスターカバーレター")}</h4>
  <p class="sub">${tx("Optional base text. Job-specific notes will adapt from this when helpful.", "任意の基本文。求人別の応募文はこの文を参考にします。")}</p>
  <textarea class="textarea" id="mpNote" rows="7" placeholder="Dear Hiring Team,&#10;&#10;I am interested in opportunities that match my background in travel operations, management, customer service, and international business.&#10;&#10;Best regards,&#10;Your Name">${esc(note)}</textarea>
  <button type="button" class="btn primary" id="mpSave" style="width:100%;margin-top:12px">${tx("Save Profile & Note", "プロフィールと応募文を保存")}</button>
  <p class="sub" style="margin-top:8px">${tx("Never submitted automatically. You always review and submit on the employer site.", "自動送信はしません。必ず雇用主サイトで確認して送信してください。")}</p>`;
}

function wireToolPanel(tool) {
  if (tool === "masterprofile") {
    $("mpSave")?.addEventListener("click", () => {
      const mp = getMasterProfile();
      mp.name = ($("mpName")?.value || "").trim().slice(0, 120);
      mp.email = ($("mpEmail")?.value || "").trim().slice(0, 160);
      mp.phone = ($("mpPhone")?.value || "").trim().slice(0, 40);
      mp.currentLocation = ($("mpLoc")?.value || "").trim().slice(0, 80);
      mp.nationality = ($("mpNat")?.value || "").trim().slice(0, 80);
      mp.visaStatus = ($("mpVisa")?.value || "").trim();
      mp.linkedin = ($("mpLi")?.value || "").trim().slice(0, 200);
      const port = ($("mpPort")?.value || "").trim().slice(0, 200);
      mp.portfolio = port;
      mp.website = port;
      mp.preferredLocations = ($("mpPrefsLoc")?.value || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 8);
      mp.preferredRoles = ($("mpPrefsRole")?.value || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 8);
      STATE.masterProfile = mp;
      STATE.masterNote = ($("mpNote")?.value || "").trim().slice(0, 4000);
      STATE.masterNoteAuto = false;
      // Keep legacy profile name in sync
      if (mp.name) {
        STATE.profile = STATE.profile || {};
        STATE.profile.name = mp.name;
      }
      if (mp.visaStatus && STATE.onboarding) STATE.onboarding.visaStatus = mp.visaStatus;
      persist();
      say(tx("Profile & note saved on this device", "プロフィールと応募文をこの端末に保存しました"), 1);
      // Refresh panel so completion updates
      const p = $("toolPanel");
      if (p) { p.innerHTML = renderMasterProfile(); wireToolPanel("masterprofile"); }
    });
  }
  if (tool === "ats") {
    $("atsGo")?.addEventListener("click", () => {
      const jd = $("atsJd")?.value || "";
      const r = atsCheck(jd);
      $("atsOut").innerHTML = `
        <div class="score-grid">
          <div class="score-card"><div class="score-val">${r.score}</div><div class="score-lbl">${tx("Keyword fit", "キーワード適合")}</div></div>
          <div class="score-card"><div class="score-val">${r.kwS}</div><div class="score-lbl">${tx("Keywords", "キーワード")}</div></div>
        </div>
        <h3 style="margin-top:12px">${t("missing_kw")}</h3>
        <div class="chip-row">${r.miss.slice(0, 14).map(k => `<span class="chip" style="cursor:default">${esc(k)}</span>`).join("") || "—"}</div>
        <p class="sub">${tx("Add only what is true for you.", "事実に基づくものだけ追加してください。")}</p>`;
    });
  }
  if (tool === "rewrite") {
    $("rwGo")?.addEventListener("click", () => {
      const bullet = $("rwIn")?.value || "";
      $("rwOut").innerHTML = rewriteBullet(bullet).map(b => `<div class="card" style="margin:8px 0;font-size:14px">${esc(b)}</div>`).join("");
    });
  }
  if (tool === "achieve") {
    $("achGo")?.addEventListener("click", () => {
      const raw = $("achIn")?.value || "";
      $("achOut").innerHTML = buildAchievements(raw).map(b => `<div class="card" style="margin:8px 0;font-size:14px">${esc(b)}</div>`).join("");
    });
  }
  if (tool === "interview") {
    $$("[data-iq]").forEach(btn => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.iq;
        $("iqList").innerHTML = interviewQuestions(cat).map((q, i) => `
          <div class="card" style="margin:8px 0">
            <div style="font-weight:700;margin-bottom:6px">${i + 1}. ${esc(q.q)}</div>
            <p class="sub">${esc(q.tip)}</p>
            <textarea class="textarea iq-ans" data-qi="${i}" rows="3" placeholder="${tx("Type your answer…", "回答を入力…")}"></textarea>
            <button type="button" class="btn secondary sm" style="margin-top:8px" data-score-iq="${i}">${tx("Score answer", "回答を採点")}</button>
            <div class="iq-score hidden" id="iqScore${i}"></div>
          </div>`).join("");
        $$("[data-score-iq]").forEach(b => {
          b.addEventListener("click", () => {
            const i = b.dataset.scoreIq;
            const ans = document.querySelector(`.iq-ans[data-qi="${i}"]`)?.value || "";
            const s = scoreAnswer(ans);
            const el = $("iqScore" + i);
            if (el) {
              el.classList.remove("hidden");
              el.innerHTML = `
                <div class="score-grid" style="margin-top:8px">
                  <div class="score-card"><div class="score-val">${s.communication}</div><div class="score-lbl">Comm</div></div>
                  <div class="score-card"><div class="score-val">${s.structure}</div><div class="score-lbl">Structure</div></div>
                  <div class="score-card"><div class="score-val">${s.confidence}</div><div class="score-lbl">Confidence</div></div>
                  <div class="score-card"><div class="score-val">${s.results}</div><div class="score-lbl">Results</div></div>
                  <div class="score-card"><div class="score-val">${s.overall}</div><div class="score-lbl">Overall</div></div>
                </div>
                <p class="sub">${esc(s.tip)}</p>`;
            }
          });
        });
      });
    });
  }
  if (tool === "interviewprep") {
    $("copyFollowUp")?.addEventListener("click", () => {
      const text = $("fuTemplate")?.textContent || "";
      navigator.clipboard?.writeText(text).then(() => say(tx("Copied", "コピーしました"), 1)).catch(() => say(tx("Copy failed", "コピー失敗"), 0));
    });
  }
  if (tool === "apify") {
    $("apifyTokenSave")?.addEventListener("click", () => {
      const v = ($("apifyTokenInput")?.value || "").trim();
      setApifyToken(v);
      say(v ? tx("Apify token saved on this device", "Apifyトークンをこの端末に保存しました") : tx("Token cleared", "トークンを削除しました"), 1);
      const p = $("toolPanel");
      if (p) { p.innerHTML = renderApifySettings(); wireToolPanel("apify"); }
    });
    $("apifyTokenClear")?.addEventListener("click", () => {
      setApifyToken("");
      say(tx("Token cleared", "トークンを削除しました"), 1);
      const p = $("toolPanel");
      if (p) { p.innerHTML = renderApifySettings(); wireToolPanel("apify"); }
    });
  }
}

function renderAts() {
  return `
  <h3>${t("ats_score")}</h3>
  <p class="sub">${tx("Paste a job description to compare keywords with your resume. This is a simple on-device estimate, not a test by the employer’s actual ATS.", "求人票を貼り付けて履歴書とのキーワード一致を確認します。端末内の簡易的な目安であり、雇用主が使用するATSの実際の判定ではありません。")}</p>
  <textarea class="textarea" id="atsJd" rows="5" placeholder="${tx("Paste job description…", "求人票を貼り付け…")}"></textarea>
  <button type="button" class="btn primary" id="atsGo" style="margin-top:10px">${tx("Check keywords", "キーワードを確認")}</button>
  <div id="atsOut" style="margin-top:12px"></div>`;
}

function atsCheck(jd) {
  const cv = (STATE.cvText || "").toLowerCase();
  const words = String(jd || "").toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf\s+#.]/g, " ")
    .split(/\s+/)
    .filter(w => w.length > 3);
  const freq = {};
  words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  const top = Object.entries(freq).sort((a,b) => b[1]-a[1]).slice(0, 40).map(([w]) => w);
  const hit = top.filter(w => cv.includes(w));
  const miss = top.filter(w => !cv.includes(w));
  const kwS = top.length ? Math.round((hit.length / top.length) * 100) : 50;
  const score = Math.min(98, Math.round(kwS * 0.7 + (STATE.scores?.resume || 40) * 0.3));
  return { score, kwS, miss, hit };
}

function renderRewrite() {
  return `
  <h3>${t("rewrite")}</h3>
  <p class="sub">${tx("Paste a weak bullet — get stronger versions.", "弱い箇条書きを貼り付けて、強い表現に変換。")}</p>
  <textarea class="textarea" id="rwIn" rows="3" placeholder="${tx("e.g. Responsible for customer inquiries", "例: 顧客対応を担当")}"></textarea>
  <button type="button" class="btn primary" id="rwGo" style="margin-top:10px">${tx("Rewrite", "書き換え")}</button>
  <div id="rwOut" style="margin-top:12px"></div>`;
}

function rewriteBullet(b) {
  let s = String(b || "").trim().replace(/^[-•*\s]+/, "").replace(/\.$/, "");
  if (!s) return [tx("Paste a bullet first.", "まず箇条書きを貼り付けてください。")];
  const out = [];
  if (/responsible for|担当/i.test(s)) {
    out.push(s.replace(/responsible for/i, "Owned").replace(/担当し(た|ていました)?/, "主導した"));
    out.push("Delivered results while " + s.charAt(0).toLowerCase() + s.slice(1));
  }
  out.push("Improved outcomes by focusing on " + s.charAt(0).toLowerCase() + s.slice(1));
  out.push(s + " — resulting in measurable impact for the team.");
  if (out.length < 3) out.push("Led initiatives related to " + s);
  return [...new Set(out)].slice(0, 4);
}

function renderAchieve() {
  return `
  <h3>${t("achievement")}</h3>
  <p class="sub">${tx("Turn duties into quantified achievements.", "業務内容を数値化された実績に変換。")}</p>
  <textarea class="textarea" id="achIn" rows="3" placeholder="${tx("e.g. Handled customer inquiries", "例: 顧客からの問い合わせ対応")}"></textarea>
  <button type="button" class="btn primary" id="achGo" style="margin-top:10px">${tx("Generate", "生成")}</button>
  <div id="achOut" style="margin-top:12px"></div>`;
}

function buildAchievements(raw) {
  const s = String(raw || "").trim();
  if (!s) return [tx("Describe a duty first.", "まず業務内容を書いてください。")];
  return [
    `Handled 100+ ${s.toLowerCase().replace(/^handled |^managed |^responsible for /i, "")} weekly while maintaining 95% satisfaction.`,
    `Streamlined ${s.toLowerCase()} processes, reducing response time by ~30%.`,
    `Partnered with cross-functional teams to improve ${s.toLowerCase()}, supporting team KPIs.`,
    `Trained peers on best practices for ${s.toLowerCase()}, raising team consistency.`
  ];
}

const IQ = {
  behavioral: [
    { q: "Tell me about yourself.", tip: "Present → Past → Future in 60–90s." },
    { q: "Describe a challenge you overcame.", tip: "Use STAR: Situation, Task, Action, Result." },
    { q: "Tell me about a time you failed.", tip: "Own it, show learning, end with improvement." }
  ],
  leadership: [
    { q: "Describe a time you led a team.", tip: "Focus on influence, not just title." },
    { q: "How do you handle underperformance?", tip: "Clarity, coaching, accountability." }
  ],
  customer: [
    { q: "Tell me about a difficult customer.", tip: "Empathy → diagnosis → resolution → follow-up." },
    { q: "How do you measure customer success?", tip: "Retention, NPS, expansion — pick 1–2 metrics." }
  ],
  japan: [
    { q: "Why Japan, and why now?", tip: "Real ties + long-term plan. Show you intend to stay." },
    { q: "Why our company?", tip: "Name 1 product/value + 1 skill of yours that serves it." }
  ],
  visa: [
    { q: "Do you need visa sponsorship?", tip: "Be direct about status and timeline; show 3+ year commitment." },
    { q: "When can you start?", tip: "Notice period + realistic relocation date." }
  ],
  english: [
    { q: "Practice: Introduce your current role in English.", tip: "60 seconds, clear structure, one proof point." }
  ],
  japanese: [
    { q: "自己紹介をお願いします。", tip: "現在→過去→志望動機を60秒で。" }
  ]
};

function interviewQuestions(cat) {
  return IQ[cat] || IQ.behavioral;
}

function renderInterview() {
  const cats = [
    ["behavioral", "Behavioral"], ["leadership", "Leadership"], ["customer", "Customer Service"],
    ["japan", "Japan-Specific"], ["visa", "Visa"], ["english", "English Practice"], ["japanese", "Japanese Practice"]
  ];
  return `
  <h3>${t("interview_practice")}</h3>
  <p class="sub">${tx("Pick a category, answer, and get a simple score.", "カテゴリを選び、回答して簡易スコアを取得。")}</p>
  <div class="chip-row">
    ${cats.map(([id, label]) => `<button type="button" class="chip" data-iq="${id}">${label}</button>`).join("")}
  </div>
  <div id="iqList" style="margin-top:12px"></div>`;
}

function scoreAnswer(ans) {
  const w = String(ans || "").trim().split(/\s+/).filter(Boolean).length;
  const hasNumber = /\d+/.test(ans);
  const hasStar = /situation|task|action|result|まず|次に|結果/i.test(ans);
  const communication = Math.min(95, 40 + Math.min(w, 80));
  const structure = hasStar ? 85 : (w > 40 ? 60 : 40);
  const confidence = Math.min(90, 50 + Math.floor(w / 3));
  const results = hasNumber ? 80 : 45;
  const overall = Math.round((communication + structure + confidence + results) / 4);
  let tip = tx("Add a concrete result with a number.", "数値を含む具体的な結果を追加。");
  if (overall >= 75) tip = tx("Strong answer — keep this structure.", "良い回答です。この構成を維持。");
  else if (w < 20) tip = tx("Too short — expand with STAR.", "短すぎます。STARで広げて。");
  return { communication, structure, confidence, results, overall, tip };
}

function japanInterviewQuestions(company, role) {
  const co = (company || "the company").trim() || "the company";
  const r = (role || "this role").trim() || "this role";
  // Generic Japan-culture + role-aware questions (no invented company facts)
  return [
    {
      en: `Why do you want to work at ${co}, and what do you know about our business in Japan?`,
      jp: `${co}で働きたい理由と、日本での事業について知っていることを教えてください。`
    },
    {
      en: `Tell us about a time you adapted to a new culture or communication style. How would you work with a Japanese team on ${r}?`,
      jp: `新しい文化やコミュニケーションスタイルに適応した経験を教えてください。${r}で日本のチームとどう協働しますか？`
    },
    {
      en: `What is your Japanese level, and how do you plan to keep improving it while working full-time?`,
      jp: `日本語レベルと、フルタイム勤務しながらどう上達させる計画ですか？`
    }
  ];
}

function renderInterviewPrep() {
  const role = STATE.onboarding?.desiredRole || STATE._noteRole || "the role";
  let company = STATE._noteCo || "";
  if (!company && (STATE.targetCompanies || [])[0]) {
    company = (typeof FOREIGNER_FRIENDLY_COMPANIES !== "undefined"
      ? FOREIGNER_FRIENDLY_COMPANIES.find(c => c.id === STATE.targetCompanies[0])?.name
      : null) || "the company";
  }
  if (!company) company = "the company";
  const qs = japanInterviewQuestions(company, role);
  const template = `Dear [Hiring Manager],

Thank you for the opportunity to interview for the ${role} position at ${company}.

I enjoyed learning more about the team and the role. I remain very interested and believe my experience aligns well with what you are looking for.

Please let me know if you need any additional information. I look forward to hearing from you.

Best regards,
[Your Name]`;
  return `
  <h3>${t("interview_prep")}</h3>
  <p class="sub">${tx("Checklist, likely questions, and follow-up template for Japan interviews.", "日本の面接向けチェックリスト・想定質問・フォローアップメール。")}</p>
  <div class="card">
    <strong>${tx("Before the interview", "面接前")}</strong>
    <ul style="margin:8px 0 0 18px;font-size:13px;color:var(--mu)">
      <li>${tx("Research company products, recent news, and values", "会社の製品・ニュース・理念を調べる")}</li>
      <li>${tx("Prepare 2–3 STAR stories with numbers", "数値付きSTAR事例を2〜3用意")}</li>
      <li>${tx("Practice self-intro in English and simple Japanese", "英語と簡単な日本語で自己紹介練習")}</li>
      <li>${tx("Arrive 10 minutes early; bring extra copies of resume", "10分前到着、履歴書の予備を持参")}</li>
      <li>${tx("Have questions ready (role, team, next steps)", "質問を用意（役割・チーム・次のステップ）")}</li>
    </ul>
  </div>
  <div class="card" style="margin-top:10px">
    <strong>${tx("3 questions likely asked at", "想定される3つの質問")} ${esc(company)}</strong>
    <p class="sub" style="margin:4px 0 8px">${tx("Based on common Japan interview culture. Adapt to the real job description.", "日本の面接文化に基づく一般例。実際の求人に合わせて調整してください。")}</p>
    <ol style="margin:0 0 0 18px;font-size:13px;color:var(--tx);line-height:1.5">
      ${qs.map(q => `<li style="margin-bottom:10px"><div>${esc(q.en)}</div><div class="sub" style="margin-top:2px">${esc(q.jp)}</div></li>`).join("")}
    </ol>
  </div>
  <div class="card" style="margin-top:10px">
    <strong>${t("follow_up_template")}</strong>
    <pre id="fuTemplate" style="white-space:pre-wrap;font-size:12px;margin-top:8px;color:var(--tx)">${esc(template)}</pre>
    <button type="button" class="btn secondary sm" id="copyFollowUp" style="margin-top:8px">${t("copy_template")}</button>
  </div>`;
}

function renderSalary() {
  const role = STATE.onboarding?.desiredRole || "";
  const key = Object.keys(SALARY_BENCHMARKS).find(k => role && role.toLowerCase().includes(k.toLowerCase().split(" ")[0])) || "default";
  const b = SALARY_BENCHMARKS[key] || SALARY_BENCHMARKS.default;
  const exp = STATE.onboarding?.experience || "1-3";
  const band = exp === "entry" || exp === "1-3" ? b.entry : (exp === "3-5" || exp === "5-10" ? b.mid : b.senior);
  return `
  <h3>${t("salary_benchmarks")}</h3>
  <p class="sub">${tx("Tokyo mid-market ranges for foreign professionals (万円 / year). Not an offer.", "東京の外国人向け中間相場（万円/年）。オファーではありません。")}</p>
  <p class="sub">${tx("Role basis", "職種基準")}: <strong>${esc(key === "default" ? (role || "General") : key)}</strong></p>
  <div class="score-grid">
    <div class="score-card"><div class="score-val" style="font-size:16px">¥${band[0]}–${band[1]}万</div><div class="score-lbl">${tx("Your band", "あなたの帯")}</div></div>
  </div>
  <div class="card" style="margin-top:12px">
    <div style="font-size:12px;font-weight:700;margin-bottom:6px">${tx("Full benchmarks (Tokyo)", "東京フルベンチマーク")}</div>
    ${Object.entries(SALARY_BENCHMARKS).filter(([k]) => k !== "default").map(([name, v]) =>
      `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid var(--bd)">
        <span>${esc(name)}</span>
        <span class="muted">${v.entry[0]}–${v.senior[1]}万</span>
      </div>`
    ).join("")}
  </div>
  <p class="sub">${tx("Adjust for Japanese level, company size, and visa needs.", "日本語レベル・企業規模・ビザで調整。")}</p>`;
}

function renderVisaDeep() {
  const v = STATE.onboarding?.visaStatus || "need_sponsorship";
  return `
  <h3>${t("visa_deep")}</h3>
  <p class="sub">${tx("Status", "状況")}: <strong>${esc(v)}</strong> · ${tx("General information only, not legal advice.", "一般情報のみ。法的助言ではありません。")}</p>
  ${VISA_DEEP_DIVE.map(item => `
    <div class="card" style="margin:8px 0">
      <div style="font-weight:700">${tx(item.en, item.jp)}</div>
      <p class="sub" style="margin-top:4px">${tx(item.body_en, item.body_jp)}</p>
    </div>
  `).join("")}`;
}

function renderCulture() {
  return `
  <h3>${t("culture_tips")}</h3>
  <p class="sub">${tx("Eight practical tips for Japanese business culture.", "日本のビジネス文化のための8つの実践ヒント。")}</p>
  ${BUSINESS_CULTURE_TIPS.map(tip => `
    <div class="card" style="margin:8px 0">
      <div style="font-weight:700">${tx(tip.en, tip.jp)}</div>
      <p class="sub" style="margin-top:4px">${tx(tip.tip_en, tip.tip_jp)}</p>
    </div>
  `).join("")}`;
}

function renderJpResume() {
  return `
  <h3>${t("jp_resume")}</h3>
  <p class="sub">${tx("What Japanese employers expect beyond a Western CV.", "日本企業が欧米式CV以外に期待するもの。")}</p>
  ${JP_RESUME_GUIDE.map(g => `
    <div class="card" style="margin:8px 0">
      <div style="font-weight:700">${tx(g.title_en, g.title_jp)}</div>
      <p class="sub" style="margin-top:4px">${tx(g.body_en, g.body_jp)}</p>
    </div>
  `).join("")}`;
}

function renderJlpt() {
  return `
  <h3>${t("jlpt_resources")}</h3>
  <p class="sub">${tx("Study paths by level. Official site: jlpt.jp", "レベル別学習パス。公式: jlpt.jp")}</p>
  ${JLPT_RESOURCES.map(r => `
    <div class="card" style="margin:8px 0">
      <div style="font-weight:700">${esc(r.level)}</div>
      <div class="chip-row" style="margin-top:6px">${r.items.map(i => `<span class="chip" style="cursor:default">${esc(i)}</span>`).join("")}</div>
    </div>
  `).join("")}`;
}

function renderTokyoAreas() {
  const wards = TOKYO_AREAS.filter(a => a.type === "ward");
  const commute = TOKYO_AREAS.filter(a => a.type === "commutable");
  return `
  <h3>${t("tokyo_areas")}</h3>
  <p class="sub">${tx("23 wards focus + common commuting cities from the greater Tokyo area.", "23区中心 + 首都圏の通勤圏都市。")}</p>
  <div class="card">
    <div style="font-size:12px;font-weight:700;margin-bottom:6px">${tx("Key wards (selection)", "主要区（抜粋）")}</div>
    <div class="chip-row">${wards.map(a => `<span class="chip" style="cursor:default">${tx(a.en, a.jp)}</span>`).join("")}</div>
  </div>
  <div class="card" style="margin-top:10px">
    <div style="font-size:12px;font-weight:700;margin-bottom:6px">${tx("Commutable cities", "通勤圏")}</div>
    <div class="chip-row">${commute.map(a => `<span class="chip" style="cursor:default">${tx(a.en, a.jp)}</span>`).join("")}</div>
  </div>`;
}
// FindJob Now V7.1 — Application tracker with interview countdown + follow-up

const COLS = [
  { id: "saved", en: "Saved", jp: "保存" },
  { id: "applied", en: "Applied", jp: "応募済" },
  { id: "interview", en: "Interview", jp: "面接" },
  { id: "offer", en: "Offer", jp: "内定" },
  { id: "rejected", en: "Rejected", jp: "不採用" }
];

function daysSince(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d)) return null;
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d)) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

function renderTracker() {
  const apps = STATE.applications || {};
  const interviewItems = (apps.interview || []).filter(i => i.interviewDate);
  return `
  ${renderNextPointer(true)}
  <h2 style="margin-top:10px">${tx("Application Tracker", "応募管理")}</h2>
  <p class="sub">${tx("Local only. Status buttons move items. Interview dates show countdown. Follow-up is suggested after 7 days; this app does not send reminders in the background.", "端末内のみ。ステータスボタンで移動。面接日を表示。7日後のフォローを提案しますが、バックグラウンド通知は送信しません。")}</p>

  ${interviewItems.length ? `
  <div class="card" style="margin-bottom:12px;border-color:var(--ac)">
    <div style="font-size:12px;font-weight:700;color:var(--ac);margin-bottom:6px">⏱ ${t("interview_countdown")}</div>
    ${interviewItems.map(item => {
      const left = daysUntil(item.interviewDate);
      const label = left == null ? "—" : (left < 0 ? tx("Past", "終了") : (left === 0 ? tx("Today", "今日") : `${left} ${t("days_until")}`));
      return `<div style="display:flex;justify-content:space-between;font-size:13px;padding:4px 0">
        <span>${esc(item.title)} · ${esc(item.company || "")}</span>
        <strong style="color:var(--ac)">${label}</strong>
      </div>`;
    }).join("")}
  </div>` : ""}

  <div class="kanban">
    ${COLS.map(col => {
      const items = (apps[col.id] || []).filter(i => !v22IsPartItem(i));
      return `
      <div class="kanban-col" data-col="${col.id}">
        <h4>${tx(col.en, col.jp)} (${items.length})</h4>
        ${items.length ? items.map(item => renderTrackerItem(item, col.id)).join("") : `<p class="muted" style="font-size:12px">${tx("Empty", "なし")}</p>`}
      </div>`;
    }).join("")}
    ${v22ShiftColumn(apps)}
  </div>
  <button type="button" class="btn secondary" id="btnAddManual" style="margin-top:12px">${tx("+ Add manually", "+ 手動追加")}</button>
  <div id="manualForm" class="card hidden" style="margin-top:10px">
    <input class="input" id="mfTitle" placeholder="${tx("Job title", "職種")}" style="margin-bottom:8px">
    <input class="input" id="mfCompany" placeholder="${tx("Company", "会社")}" style="margin-bottom:8px">
    <input class="input" id="mfUrl" placeholder="URL" style="margin-bottom:8px">
    <button type="button" class="btn primary" id="mfSave">${tx("Save", "保存")}</button>
  </div>
  `;
}

function renderTrackerItem(item, colId) {
  const applied = item.appliedAt || item.savedAt || "";
  const days = daysSince(applied);
  const alert = (colId === "applied" && days != null && days >= 7);
  const left = item.interviewDate ? daysUntil(item.interviewDate) : null;
  return `
  <div class="kanban-item" data-id="${esc(item.id)}">
    <div style="font-weight:700">${esc(item.title || "Role")}</div>
    <div class="meta">${esc(item.company || "")}</div>
    ${applied ? `<div class="meta">${tx("Applied", "応募")}: ${esc(applied)}${days != null ? ` · ${days}${t("days_ago")}` : ""}${alert ? ` <span class="alert-dot">⚠ ${t("follow_up")}</span>` : ""}</div>` : ""}
    ${item.interviewDate ? `<div class="meta" style="color:var(--ac)">📅 ${esc(item.interviewDate)}${left != null && left >= 0 ? ` · ${left}d` : ""}</div>` : ""}
    ${item.salary ? `<div class="meta">¥ ${esc(item.salary)}</div>` : ""}
    ${item.notes ? `<div class="meta">${esc(item.notes).slice(0, 80)}</div>` : ""}
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
      ${COLS.filter(c => c.id !== colId).map(c =>
        `<button type="button" class="btn sm secondary" data-move="${esc(item.id)}" data-to="${c.id}" style="min-height:32px;font-size:11px;padding:4px 8px">${tx(c.en, c.jp)}</button>`
      ).join("")}
      <button type="button" class="btn sm ghost" data-edit="${esc(item.id)}" style="min-height:32px;font-size:11px">Edit</button>
      ${colId === "applied" || colId === "interview" ? `<button type="button" class="btn sm ghost" data-fu="${esc(item.id)}" style="min-height:32px;font-size:11px">${t("follow_up")}</button>` : ""}
    </div>
  </div>`;
}

function wireTracker() {
  $$("[data-move]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.move;
      const to = btn.dataset.to;
      moveApplication(id, to);
      render();
    });
  });
  $$("[data-edit]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.edit;
      const item = findApp(id);
      if (!item) return;
      const notes = prompt(tx("Notes", "メモ"), item.notes || "") ?? item.notes;
      const salary = prompt(tx("Salary", "年収・給与"), item.salary || "") ?? item.salary;
      const followUp = prompt(tx("Follow-up date (YYYY-MM-DD)", "フォロー日"), item.followUp || "") ?? item.followUp;
      const interviewDate = prompt(tx("Interview date (YYYY-MM-DD)", "面接日"), item.interviewDate || "") ?? item.interviewDate;
      item.notes = notes;
      item.salary = salary;
      item.followUp = followUp;
      item.interviewDate = interviewDate;
      persist();
      render();
    });
  });
  $$("[data-fu]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.fu;
      const item = findApp(id);
      if (!item) return;
      const template = `Dear Hiring Team,

I hope this message finds you well. I interviewed for the ${item.title || "role"} position${item.company ? ` at ${item.company}` : ""} and remain very interested.

Please let me know if any further information would be helpful. Thank you for your time.

Best regards`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(template).then(() => say(tx("Follow-up template copied", "フォローアップをコピー"), 1));
      } else {
        prompt(tx("Copy this follow-up", "この文をコピー"), template);
      }
    });
  });
  $("btnAddManual")?.addEventListener("click", () => $("manualForm")?.classList.toggle("hidden"));
  $("mfSave")?.addEventListener("click", () => {
    const title = $("mfTitle")?.value?.trim();
    if (!title) return;
    STATE.applications.saved.unshift({
      id: "manual-" + Date.now(),
      title,
      company: $("mfCompany")?.value?.trim() || "",
      url: $("mfUrl")?.value?.trim() || "",
      savedAt: today(),
      status: "saved",
      notes: "",
      salary: "",
      followUp: "",
      interviewDate: ""
    });
    persist();
    render();
  });
}

function findApp(id) {
  for (const col of COLS) {
    const arr = STATE.applications[col.id] || [];
    const found = arr.find(x => x.id === id);
    if (found) return found;
  }
  return null;
}

function moveApplication(id, toCol) {
  let item = null;
  for (const col of COLS) {
    const arr = STATE.applications[col.id] || [];
    const idx = arr.findIndex(x => x.id === id);
    if (idx >= 0) {
      item = arr.splice(idx, 1)[0];
      break;
    }
  }
  if (!item) return;
  item.status = toCol;
  if (toCol === "applied" && !item.appliedAt) item.appliedAt = today();
  if (toCol === "applied" && !item.followUp) item.followUp = addDays(5);
  if (toCol === "interview" && !item.interviewDate) item.interviewDate = today();
  if (!STATE.applications[toCol]) STATE.applications[toCol] = [];
  STATE.applications[toCol].unshift(item);
  persist();
}
// FindJob Now V7.1 — Main application controller (Tokyo + foreigner focus)

const $ = id => document.getElementById(id);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const ROLE_GROUPS = [
  { en: "Popular for newcomers", jp: "初めての方に人気", roles: ["English Teacher","Customer Support","Restaurant Staff","Hotel Staff","Retail Staff","Warehouse Staff","Translator","Sales Representative"] },
  { en: "Service, travel & care", jp: "サービス・観光・介護", roles: ["Tour Guide","Travel Consultant","Tour Coordinator","Inbound Tourism Manager","Hospitality Manager","Caregiver","Cleaner","Driver"] },
  { en: "Office & business", jp: "オフィス・ビジネス", roles: ["Business Development Manager","International Sales Manager","Partnerships Manager","Account Manager","Customer Success Manager","Operations Manager","Project Manager","Marketing Manager","Product Manager","General Manager","Administrative Assistant","Accountant"] },
  { en: "Tech & creative", jp: "IT・クリエイティブ", roles: ["Software Engineer","Data Analyst","Designer","Content Writer"] }
];
const ROLE_SUGGESTIONS = ROLE_GROUPS.flatMap(g => g.roles);
const MAX_ROLES = 8;


function say(msg, ok) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "toast show " + (ok ? "ok" : "err");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => { el.classList.remove("show"); }, 2800);
}

function setView(v) {
  STATE.view = v;
  persist();
  render();
  window.scrollTo(0, 0);
}

/* ========== LANDING ========== */
function renderLanding() {
  return `
  <div class="card hero" style="text-align:center;padding:28px 20px">
    <div class="step-badge">${t("start_here")}</div>
    <h1 class="hero-title">FindJob Now</h1>
    <p class="sub">${t("hero_sub")}</p>
    <div class="btn-row" style="margin-top:20px">
      <button type="button" class="btn primary btn-lg" id="btnUpload">📄 ${t("upload_cv")}</button>
      <input type="file" id="cvFile" class="hidden" accept=".pdf,.doc,.docx,.txt,application/pdf,text/plain">
      <button type="button" class="btn secondary" id="btnPaste">📋 ${t("paste_cv")}</button>
      <button type="button" class="btn ghost" id="btnSkip">${t("skip_cv")}</button>
    </div>
    <div id="pasteModal" class="hidden" style="margin-top:14px;text-align:left">
      <textarea class="textarea" id="pasteText" rows="7" placeholder="${tx("Paste your resume text…", "履歴書テキストを貼り付け…")}"></textarea>
      <button type="button" class="btn primary" id="btnPasteGo" style="margin-top:10px">${tx("Analyze", "分析")}</button>
    </div>
  </div>
  <p class="honesty">${t("honesty")}</p>
  <details class="more">
    <summary>📤 ${t("install_title")}</summary>
    <ol style="color:var(--mu);font-size:13px;padding-left:20px">
      <li>${t("install_1")}</li>
      <li>${t("install_2")}</li>
      <li>${t("install_3")}</li>
    </ol>
  </details>
  `;
}

function wireLanding() {
  $("btnUpload")?.addEventListener("click", () => $("cvFile")?.click());
  $("cvFile")?.addEventListener("change", async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = "";
    await handleFile(f);
  });
  $("btnPaste")?.addEventListener("click", () => $("pasteModal")?.classList.toggle("hidden"));
  $("btnPasteGo")?.addEventListener("click", () => {
    const text = $("pasteText")?.value || "";
    if (text.trim().length < 40) { say(tx("Please paste more text", "もっとテキストを貼り付けてください"), 0); return; }
    runAnalysis(text, true);
  });
  $("btnSkip")?.addEventListener("click", () => {
    if (typeof v22StartFastPath === "function") { v22StartFastPath(); return; }
    STATE.onboarding.hasResume = false;
    STATE.onboarding.step = 2;
    STATE.onboarding.wizardStep = 1;
    STATE.view = "onboarding";
    STATE.profile = STATE.profile || { name: "", skills: [], yrs: 0, jlpt: "", strengths: [], missing: [tx("Upload a resume for full analysis", "詳細分析には履歴書を")] };
    STATE.scores = STATE.scores || { resume: 40, japan: 40, language: 30, experience: 30, visa: 50, readiness: 40 };
    persist();
    render();
  });
}

async function handleFile(f) {
  if (!f) return;
  if (f.size > 10 * 1024 * 1024) {
    say(tx("Please use a resume file smaller than 10 MB.", "履歴書ファイルは10 MB未満にしてください。"), 0);
    return;
  }
  say(t("reading"), 1);
  try {
    const meta = { name: f.name || "resume.pdf", type: f.type || "application/pdf", size: f.size, stored: false };
    try {
      await storeResumeFile(f);
      meta.stored = true;
      delete STATE.cvFileB64;
    } catch (storageError) {
      // Fallback for older browsers with no IndexedDB support, limited to the previous safe size.
      if (f.size < 1800000) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        let binary = "";
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        STATE.cvFileB64 = btoa(binary);
        meta.stored = true;
      } else {
        delete STATE.cvFileB64;
        await deleteStoredResume().catch(() => {});
        say(tx("Resume text can still be analysed, but this browser could not store the original file. Keep your own copy.", "履歴書テキストは分析できますが、このブラウザでは元ファイルを保存できませんでした。元ファイルはご自身で保管してください。"), 0);
      }
    }
    STATE.cvFileMeta = meta;
    persist();
    if (meta.stored) say(tx("CV saved on this device. Download it from any job card.", "履歴書をこの端末に保存しました。各求人カードから保存できます。"), 1);

    let text = "";
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) text = await extractPdfText(f);
    else text = await f.text();
    if (text.trim().length < 40) {
      say(tx("Could not extract text. Please paste instead.", "抽出できませんでした。貼り付けてください。"), 0);
      $("pasteModal")?.classList.remove("hidden");
      return;
    }
    runAnalysis(text, true);
  } catch (err) {
    console.error(err);
    say(tx("Read failed — try paste", "読み込み失敗 — 貼り付けてください"), 0);
    $("pasteModal")?.classList.remove("hidden");
  }
}
/* ========== PDF ========== */
let pdfJsPromise = null;
async function ensurePdfJs() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    return window.pdfjsLib;
  }
  if (!pdfJsPromise) {
    pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      const timer = setTimeout(() => reject(new Error("timeout")), 12000);
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      s.async = true;
      s.onload = () => { clearTimeout(timer); window.pdfjsLib ? resolve(window.pdfjsLib) : reject(new Error("no lib")); };
      s.onerror = () => { clearTimeout(timer); reject(new Error("load fail")); };
      document.head.appendChild(s);
    }).then(lib => {
      lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      return lib;
    }).catch(err => { pdfJsPromise = null; throw err; });
  }
  return pdfJsPromise;
}

async function extractPdfText(file) {
  const pdfjs = await ensurePdfJs();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = "";
  for (let i = 1; i <= Math.min(pdf.numPages, 12); i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(it => it.str).join(" ") + "\n";
  }
  if (text.trim().length < 40) throw new Error("No text");
  return text.trim();
}

/* ========== V22.2.0 — Japanese-job-first: JP_JOB_MAP + tiered boards + urgency ========== */
/** Central map: industry/role keys → Japanese hiring keyword variants by work type */
const JP_JOB_MAP = {
  restaurant: {
    en: ["Restaurant / Café", "Restaurant Staff", "Café", "Barista"],
    part: [
      { jp: "ホールスタッフ アルバイト", en: "Hall / floor staff (part-time)" },
      { jp: "キッチンスタッフ アルバイト", en: "Kitchen staff (part-time)" },
      { jp: "カフェスタッフ アルバイト", en: "Café staff (part-time)" },
      { jp: "バリスタ アルバイト", en: "Barista (part-time)" },
      { jp: "調理補助 アルバイト", en: "Kitchen assistant (part-time)" },
      { jp: "飲食店スタッフ アルバイト", en: "Restaurant staff (part-time)" }
    ],
    full: [
      { jp: "ホールスタッフ 正社員", en: "Hall / floor staff (full-time)" },
      { jp: "飲食店スタッフ 正社員", en: "Restaurant staff (full-time)" },
      { jp: "キッチンスタッフ 正社員", en: "Kitchen staff (full-time)" },
      { jp: "カフェスタッフ", en: "Café staff" }
    ]
  },
  retail: {
    en: ["Retail / Convenience", "Retail Staff", "Convenience"],
    part: [
      { jp: "コンビニ スタッフ アルバイト", en: "Convenience store staff (part-time)" },
      { jp: "販売スタッフ アルバイト", en: "Sales floor staff (part-time)" },
      { jp: "レジ打ち アルバイト", en: "Cashier (part-time)" },
      { jp: "店舗スタッフ アルバイト", en: "Store staff (part-time)" }
    ],
    full: [
      { jp: "販売スタッフ 正社員", en: "Sales staff (full-time)" },
      { jp: "コンビニ スタッフ", en: "Convenience store staff" },
      { jp: "店舗スタッフ", en: "Store staff" }
    ]
  },
  hotel: {
    en: ["Hotel / Front desk", "Hotel Staff", "Front desk"],
    part: [
      { jp: "ホテル フロント アルバイト", en: "Hotel front desk (part-time)" },
      { jp: "ホテルスタッフ アルバイト", en: "Hotel staff (part-time)" },
      { jp: "客室清掃 アルバイト", en: "Room cleaning (part-time)" },
      { jp: "ベルスタッフ アルバイト", en: "Bell staff (part-time)" }
    ],
    full: [
      { jp: "ホテル フロント 正社員", en: "Hotel front desk (full-time)" },
      { jp: "ホテルスタッフ", en: "Hotel staff" },
      { jp: "フロントスタッフ", en: "Front desk staff" }
    ]
  },
  travel: {
    en: ["Travel / Tour", "Tour Guide", "Travel Staff"],
    part: [
      { jp: "旅行 観光 スタッフ アルバイト", en: "Travel / tourism staff (part-time)" },
      { jp: "ツアーガイド アルバイト", en: "Tour guide (part-time)" },
      { jp: "旅行カウンター アルバイト", en: "Travel counter (part-time)" }
    ],
    full: [
      { jp: "旅行会社 スタッフ", en: "Travel agency staff" },
      { jp: "ツアーガイド", en: "Tour guide" },
      { jp: "旅行カウンター", en: "Travel counter" }
    ]
  },
  warehouse: {
    en: ["Warehouse / Logistics", "Warehouse Staff"],
    part: [
      { jp: "倉庫 軽作業 アルバイト", en: "Warehouse light work (part-time)" },
      { jp: "仕分け アルバイト", en: "Sorting (part-time)" },
      { jp: "ピッキング アルバイト", en: "Picking (part-time)" },
      { jp: "物流 アルバイト", en: "Logistics (part-time)" }
    ],
    full: [
      { jp: "倉庫スタッフ", en: "Warehouse staff" },
      { jp: "物流スタッフ", en: "Logistics staff" },
      { jp: "軽作業 正社員", en: "Light work (full-time)" }
    ]
  },
  cleaning: {
    en: ["Cleaning / Facility", "Cleaning", "Cleaner"],
    part: [
      { jp: "清掃 スタッフ アルバイト", en: "Cleaning staff (part-time)" },
      { jp: "ビル清掃 アルバイト", en: "Building cleaning (part-time)" },
      { jp: "客室清掃 アルバイト", en: "Room cleaning (part-time)" }
    ],
    full: [
      { jp: "清掃スタッフ", en: "Cleaning staff" },
      { jp: "ビル清掃", en: "Building cleaning" }
    ]
  },
  teacher: {
    en: ["English teacher", "English Teacher"],
    part: [
      { jp: "英会話 講師 アルバイト", en: "English conversation teacher (part-time)" },
      { jp: "英語講師 パート", en: "English teacher (part-time)" },
      { jp: "塾講師 アルバイト", en: "Cram-school tutor (part-time)" }
    ],
    full: [
      { jp: "英会話 講師", en: "English conversation teacher" },
      { jp: "英語講師", en: "English teacher" }
    ]
  },
  office: {
    en: ["Office / IT", "Administrative Assistant", "Office"],
    part: [
      { jp: "事務 アルバイト", en: "Office admin (part-time)" },
      { jp: "データ入力 アルバイト", en: "Data entry (part-time)" },
      { jp: "一般事務 パート", en: "General office (part-time)" }
    ],
    full: [
      { jp: "一般事務", en: "General office admin" },
      { jp: "事務スタッフ", en: "Office staff" },
      { jp: "オフィスワーク", en: "Office work" }
    ]
  },
  caregiver: {
    en: ["Caregiver", "Care staff"],
    part: [
      { jp: "介護 スタッフ アルバイト", en: "Care staff (part-time)" },
      { jp: "介護助手 アルバイト", en: "Care assistant (part-time)" },
      { jp: "ヘルパー パート", en: "Helper (part-time)" }
    ],
    full: [
      { jp: "介護スタッフ", en: "Care staff" },
      { jp: "介護福祉士", en: "Certified care worker" }
    ]
  },
  engineer: {
    en: ["Software Engineer", "Engineer", "Developer"],
    part: [
      { jp: "エンジニア アルバイト", en: "Engineer (part-time)" },
      { jp: "プログラマー パート", en: "Programmer (part-time)" }
    ],
    full: [
      { jp: "エンジニア", en: "Engineer" },
      { jp: "ソフトウェアエンジニア", en: "Software engineer" },
      { jp: "プログラマー", en: "Programmer" }
    ]
  },
  other: {
    en: ["Other", "Part-time role"],
    part: [
      { jp: "アルバイト", en: "Part-time job" },
      { jp: "パートスタッフ", en: "Part-time staff" }
    ],
    full: [
      { jp: "正社員", en: "Full-time employee" },
      { jp: "スタッフ", en: "Staff" }
    ]
  }
};
const JP_URGENCY_RE = /急募|積極採用|大量募集|即日勤務|未経験歓迎|経験不問|週[1-7]日から|シフト自由|即勤務可/;
const LOC_JP = { Tokyo: "東京", Osaka: "大阪", Nagoya: "名古屋", Fukuoka: "福岡", Any: "東京", Remote: "リモート", Overseas: "海外",
  Shinjuku: "新宿", Shibuya: "渋谷", Ikebukuro: "池袋", Yokohama: "横浜", Kawasaki: "川崎", Saitama: "さいたま", Chiba: "千葉" };
function locToJapanese(loc) {
  if (!loc) return "東京";
  const s = String(loc).trim();
  if (LOC_JP[s]) return LOC_JP[s];
  if (/東京|大阪|名古屋|福岡|新宿|渋谷|池袋|横浜/.test(s)) return s;
  return s;
}
function resolveJpMapKey(roleOrIndustry) {
  const s = String(roleOrIndustry || "").toLowerCase();
  for (const [key, entry] of Object.entries(JP_JOB_MAP)) {
    if (key !== "other" && entry.en.some(e => s.includes(e.toLowerCase().split("/")[0].trim()) || e.toLowerCase().includes(s))) return key;
  }
  if (typeof v22PresetIdFor === "function") {
    const pid = v22PresetIdFor(roleOrIndustry);
    if (pid && JP_JOB_MAP[pid]) return pid;
  }
  if (/restaurant|caf|飲食|ホール|キッチン|バリスタ/.test(s)) return "restaurant";
  if (/retail|convenien|販売|コンビニ/.test(s)) return "retail";
  if (/hotel|front|ホテル|フロント/.test(s)) return "hotel";
  if (/travel|tour|旅行|観光/.test(s)) return "travel";
  if (/warehouse|logistic|倉庫|軽作業|物流/.test(s)) return "warehouse";
  if (/clean|清掃/.test(s)) return "cleaning";
  if (/teacher|eikaiwa|英会話|講師/.test(s)) return "teacher";
  if (/office|admin|事務/.test(s)) return "office";
  if (/care|介護/.test(s)) return "caregiver";
  if (/engineer|software|エンジニア/.test(s)) return "engineer";
  return "other";
}
/** Normalize map entries to { jp, en } pairs */
function normalizeKwEntry(item) {
  if (!item) return { jp: "", en: "" };
  if (typeof item === "string") return { jp: item, en: item };
  return { jp: item.jp || "", en: item.en || item.jp || "" };
}
/** Generate Japanese hiring keywords from role + work type; optionally append location */
function generateJpKeywords(role, workType, location) {
  const key = resolveJpMapKey(role);
  const entry = JP_JOB_MAP[key] || JP_JOB_MAP.other;
  const isPart = workType === "part" || workType === "part-time" || /part|hourly|アルバイト|パート/i.test(String(workType || ""));
  const raw = (isPart ? entry.part : entry.full).slice();
  const pairs = raw.map(normalizeKwEntry);
  const locJp = location ? locToJapanese(location) : "";
  const pairsWithLoc = pairs.map(p => ({
    jp: locJp && p.jp && !p.jp.includes(locJp) ? p.jp + " " + locJp : p.jp,
    en: locJp && p.en ? p.en + " · " + (location || locJp) : p.en
  }));
  const keywords = pairs.map(p => p.jp);
  const keywordsWithLoc = pairsWithLoc.map(p => p.jp);
  return {
    key,
    pairs: pairsWithLoc,
    keywords,
    keywordsWithLoc,
    primary: keywordsWithLoc[0] || keywords[0] || String(role || ""),
    primaryEn: pairsWithLoc[0]?.en || pairs[0]?.en || "",
    locJp,
    isPart
  };
}
/** Legacy single-string helper (kept for call sites) */
function roleToJapanese(role) {
  if (!role) return "";
  const g = generateJpKeywords(role, "part", "");
  return g.keywords[0] || String(role).trim();
}
/** Tiered Japanese-first job board search URLs */
function buildTieredBoardLinks(primaryKw, locJp, isPart) {
  const q = encodeURIComponent(primaryKw || "");
  const qBare = encodeURIComponent((primaryKw || "").replace(/\s+/g, " ").trim());
  const l = encodeURIComponent(locJp || "東京");
  const baitoruQ = encodeURIComponent((primaryKw || "").split(/\s+/).slice(0, 3).join(" "));
  // Tier 1 — Japanese mass part-time / hourly boards
  const tier1 = [
    { id: "indeed_jp", tier: 1, name: "Indeed Japan", url: "https://jp.indeed.com/jobs?q=" + q + "&l=" + l },
    { id: "baitoru", tier: 1, name: "バイトル", url: "https://www.baitoru.com/kanto/jlist/" + (isPart ? "?freeword=" + baitoruQ : "?freeword=" + baitoruQ) },
    { id: "townwork", tier: 1, name: "タウンワーク", url: "https://townwork.net/joSSR/?fc=" + qBare },
    { id: "mynavi_baito", tier: 1, name: "マイナビバイト", url: "https://baito.mynavi.jp/kansai/search/result/?kw=" + q },
    { id: "kyujinbox", tier: 1, name: "求人ボックス", url: "https://xn--pckua2a7gp15o89zb.com/search?q=" + q + "&l=" + l }
  ];
  // Tier 2 — Foreigner-friendly Japan boards
  const tier2 = [
    { id: "yolo", tier: 2, name: "Yolo Japan", url: "https://www.yolo-japan.com/ja/jobs?keyword=" + q },
    { id: "gaijinpot", tier: 2, name: "GaijinPot", url: "https://jobs.gaijinpot.com/en/job?keywords=" + encodeURIComponent(primaryKw || "") },
    { id: "jobsinjapan", tier: 2, name: "Jobs in Japan", url: "https://jobsinjapan.com/?s=" + q },
    { id: "nipponjob", tier: 2, name: "Nippon Job", url: "https://www.nippon-job.com/jobs?q=" + q }
  ];
  // Tier 3 — Professional / bilingual boards
  const tier3 = [
    { id: "linkedin", tier: 3, name: "LinkedIn Japan", url: "https://www.linkedin.com/jobs/search/?keywords=" + q + "&location=" + encodeURIComponent((locJp || "Tokyo") + ", Japan") },
    { id: "careercross", tier: 3, name: "CareerCross", url: "https://www.careercross.com/en/job-search?keywords=" + q },
    { id: "daijob", tier: 3, name: "Daijob", url: "https://www.daijob.com/jobs/search?job_search_form_with_keyword%5Bkeyword%5D=" + q }
  ];
  return [...tier1, ...tier2, ...tier3];
}
function urgencyScore(job) {
  const blob = `${job.title || ""} ${job.company || ""} ${job.urgency || ""} ${job.description || ""} ${ (job.conditions || []).join(" ") }`;
  return JP_URGENCY_RE.test(blob) ? 1 : 0;
}
function sortJobsByUrgency(list) {
  return (list || []).slice().sort((a, b) => urgencyScore(b) - urgencyScore(a));
}
function renderJpKeywordBar(keywordsOrPairs, primary) {
  // Accept either string[] or {jp,en}[] from generateJpKeywords
  let pairs = [];
  if (Array.isArray(keywordsOrPairs) && keywordsOrPairs.length) {
    if (typeof keywordsOrPairs[0] === "object" && keywordsOrPairs[0].jp != null) {
      pairs = keywordsOrPairs.slice(0, 8);
    } else {
      pairs = keywordsOrPairs.slice(0, 8).map(k => ({ jp: String(k), en: String(k) }));
    }
  }
  if (!pairs.length) return "";
  const primaryJp = primary || pairs[0].jp;
  const allJp = pairs.map(p => p.jp).join(" / ");
  return `<div class="card jp-kw-bar" style="margin:8px 0;padding:10px 12px">
    <div style="font-size:12px;font-weight:800;margin-bottom:6px">🇯🇵 ${tx("Search keywords (JP + EN)", "検索キーワード（日英）")}</div>
    <p class="sub" style="margin:0 0 8px;font-size:11px">${tx("Tap a chip to copy that keyword. Use Japanese on local boards for more hits.", "チップをタップでコピー。地元の求人サイトは日本語キーワードが効果的です。")}</p>
    <div class="chip-row" style="margin-bottom:8px;flex-direction:column;align-items:stretch;gap:6px">
      ${pairs.map(p => `
        <button type="button" class="chip jp-kw-chip" data-copy-jp-kw="${esc(p.jp)}" style="cursor:pointer;text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 12px;width:100%;max-width:100%">
          <span style="font-size:13px;font-weight:700">${esc(p.jp)}</span>
          <span class="sub" style="margin:0;font-size:11px">${esc(p.en || "")}</span>
        </button>`).join("")}
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn secondary sm" data-copy-jp-kw="${esc(primaryJp)}">📋 ${tx("Copy primary (JP)", "メインをコピー（日本語）")}</button>
      <button type="button" class="btn ghost sm" data-copy-jp-kw="${esc(allJp)}">📋 ${tx("Copy all (JP)", "すべてコピー（日本語）")}</button>
    </div>
  </div>`;
}
function getApifyToken() {
  try { return (localStorage.getItem("fj_apify_token") || "").trim(); } catch { return ""; }
}
function setApifyToken(t) {
  try {
    const v = String(t || "").trim();
    if (v) localStorage.setItem("fj_apify_token", v);
    else localStorage.removeItem("fj_apify_token");
  } catch {}
}
function mapApifyItem(item, sourceLabel) {
  if (!item) return null;
  const applyUrl = item.applyUrl || item.url || item.jobUrl || item.link || item.detailUrl || "";
  if (!applyUrl) return null;
  const wageRaw = item.hourlyWage ?? item.wage ?? item.salary ?? item.pay ?? item.hourly ?? null;
  let hourlyWage = 0, wageMax = 0;
  if (typeof wageRaw === "number") hourlyWage = wageRaw;
  else if (typeof wageRaw === "string") {
    const nums = wageRaw.replace(/,/g, "").match(/\d{3,5}/g);
    if (nums && nums.length) { hourlyWage = parseInt(nums[0], 10); if (nums[1]) wageMax = parseInt(nums[1], 10); }
  } else if (item.wageMin || item.minWage) {
    hourlyWage = Number(item.wageMin || item.minWage) || 0;
    wageMax = Number(item.wageMax || item.maxWage) || 0;
  }
  const id = "apify-" + (item.id || item.jobId || applyUrl).toString().replace(/\W+/g, "").slice(0, 40);
  return {
    id,
    title: item.title || item.jobTitle || item.name || tx("Part-time role", "アルバイト"),
    company: item.company || item.companyName || item.employer || "",
    hourlyWage,
    wageMax: wageMax || hourlyWage,
    wageSource: hourlyWage ? "feed" : "typical",
    location: item.location || item.area || item.address || item.city || "",
    nearestStation: item.station || item.nearestStation || "",
    applyUrl,
    url: applyUrl,
    source: sourceLabel || "バイトル/Indeedより取得",
    type: "part",
    workType: "part",
    roles: [],
    isTemplate: false,
    daysPerWeek: item.daysPerWeek || item.days || "",
    shift: item.shift || item.shifts || "",
    conditions: Array.isArray(item.conditions) ? item.conditions : [],
    languageFit: item.languageFit || "bilingual",
    urgency: item.urgency || ""
  };
}
async function fetchBaitoruJobs(keywordJp, locationJp) {
  const token = getApifyToken();
  if (!token) return [];
  const body = {
    keyword: keywordJp || "",
    location: locationJp || "東京",
    country: "JP",
    jobType: "part-time",
    maxItems: 20,
    sortBy: "date"
  };
  try {
    const r = await fetch(
      "https://api.apify.com/v2/acts/scrapeai~baitoru-jobs-scraper/run-sync-get-dataset-items?token=" + encodeURIComponent(token),
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    );
    if (!r.ok) return [];
    const data = await r.json();
    const arr = Array.isArray(data) ? data : (data.items || data.results || []);
    return arr.map(it => mapApifyItem(it, "バイトル")).filter(Boolean);
  } catch (e) {
    console.warn("fetchBaitoruJobs", e);
    return [];
  }
}
async function fetchIndeedJpJobs(keywordJp, locationJp) {
  const token = getApifyToken();
  if (!token) return [];
  const body = {
    keyword: keywordJp || "",
    location: locationJp || "東京",
    country: "JP",
    jobType: "part-time",
    maxItems: 15,
    sortBy: "date"
  };
  try {
    const r = await fetch(
      "https://api.apify.com/v2/acts/cloud9_ai~japan-jobs-scraper/run-sync-get-dataset-items?token=" + encodeURIComponent(token),
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    );
    if (!r.ok) return [];
    const data = await r.json();
    const arr = Array.isArray(data) ? data : (data.items || data.results || []);
    return arr.map(it => mapApifyItem(it, "Indeed JP")).filter(Boolean);
  } catch (e) {
    console.warn("fetchIndeedJpJobs", e);
    return [];
  }
}
async function fetchApifyPartTimeJobs(keywordJp, locationJp) {
  const [a, b] = await Promise.all([
    fetchBaitoruJobs(keywordJp, locationJp),
    fetchIndeedJpJobs(keywordJp, locationJp)
  ]);
  const seen = new Set();
  const out = [];
  for (const j of [...a, ...b]) {
    const key = (j.applyUrl || j.url || "").split("?")[0];
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(j);
  }
  return out;
}

/* ========== V22.0.0 — Role→Industry, Part-time/hourly, No-resume fast path, UX polish ========== */
const ROLE_INDUSTRY_MAP = [
  { re: /restaurant|caf[eé]|coffee|barista|kitchen|chef|\bcook\b|waiter|waitress|\bserver\b|food|izakaya|bakery|飲食|レストラン|カフェ|居酒屋|キッチン|ホールスタッフ/i, ind: ["Food & Beverage", "Hospitality"] },
  { re: /hotel|front desk|reception|concierge|bellhop|hospitality|ホテル|フロント|宿泊/i, ind: ["Hospitality", "Hotel"] },
  { re: /travel|\btour|airline|cabin crew|ground staff|inbound|旅行|ツアー|観光|航空/i, ind: ["Travel", "Tourism", "Airline"] },
  { re: /retail|cashier|convenience|\bshop\b|store staff|sales floor|販売|レジ|コンビニ|店員/i, ind: ["Retail", "Customer Service"] },
  { re: /warehouse|delivery|\bdriver\b|logistic|picker|courier|forklift|倉庫|配送|物流|ドライバー/i, ind: ["Logistics", "Manufacturing"] },
  { re: /clean|janitor|housekeep|清掃|掃除/i, ind: ["Hospitality", "Operations"] },
  { re: /english teacher|eikaiwa|\balt\b|teacher|instructor|tutor|英会話|講師|教師/i, ind: ["Education"] },
  { re: /care ?giver|caregiv|care worker|nurse|nursing|介護|看護/i, ind: ["Healthcare & Care"] },
  { re: /software|developer|engineer|programmer|data analyst|devops|\bit\b|web dev|システム|エンジニア/i, ind: ["Technology"] },
  { re: /translat|interpret|localiz|翻訳|通訳/i, ind: ["Translation", "International Business"] },
  { re: /recruit|talent|\bhr\b|human resources|人事|採用/i, ind: ["Recruitment"] },
  { re: /\bfinanc|accountant|accounting|auditor|bookkeep|経理|財務|会計/i, ind: ["Finance"] },
  // extras (never override the rows above)
  { re: /customer success/i, ind: ["Customer Success"] },
  { re: /customer (support|service)|help ?desk|call cent|カスタマー|サポート/i, ind: ["Customer Service"] },
  { re: /sales|account manager|business development|営業/i, ind: ["Sales"] },
  { re: /marketing|content writer|designer|マーケ/i, ind: ["Marketing"] },
  { re: /product manager|product owner/i, ind: ["Technology"] },
  { re: /operations|administrative|office|事務|アシスタント/i, ind: ["Operations"] },
  { re: /partnership|international/i, ind: ["International Business"] },
  { re: /manager|director|executive|head of|部長|マネージャー/i, ind: ["Management"] }
];

/** Returns de-duplicated industry names (valid INDUSTRIES entries only), in priority order. */
function suggestIndustriesForRole(roleText) {
  const roles = Array.isArray(roleText) ? roleText : [roleText];
  const out = [];
  roles.map(r => String(r || "")).filter(Boolean).forEach(r => {
    ROLE_INDUSTRY_MAP.forEach(m => {
      if (m.re.test(r)) m.ind.forEach(i => { if (INDUSTRIES.includes(i) && !out.includes(i)) out.push(i); });
    });
  });
  return out;
}

/** Pre-selects the top 2 suggested industries unless the user already chose their own for this role set. */
function v22ApplyIndustrySuggestion() {
  const o = STATE.onboarding; if (!o) return;
  const roles = (Array.isArray(o.desiredRoles) ? o.desiredRoles : (o.desiredRole ? [o.desiredRole] : [])).filter(Boolean);
  const key = roles.join("|");
  if (o._indKey !== key) { o._indKey = key; o._indManual = false; o._indOfferHidden = false; }
  if (o._indManual || !roles.length) return;
  const all = suggestIndustriesForRole(roles);
  if (!all.length) return;
  const top = all.slice(0, 2);
  o.desiredIndustries = top;
  o.desiredIndustry = top.join(" / ");
  STATE.targetJobs = STATE.targetJobs || {};
  STATE.targetJobs.industries = top;
  persist();
}

function v22IndustryHint() {
  const o = STATE.onboarding || {};
  const roles = (Array.isArray(o.desiredRoles) ? o.desiredRoles : []).filter(Boolean);
  const all = suggestIndustriesForRole(roles);
  if (!all.length) return "";
  const shown = all.slice(0, 2).join(", ");
  const roleLabel = roles.slice(0, 2).join(", ") + (roles.length > 2 ? "…" : "");
  const single = all.length === 1 && !o._indOfferHidden && (o.desiredIndustries || []).includes(all[0]);
  return `<div class="card accent v22-hint" style="margin:8px 0;padding:10px 12px">
    <div style="font-size:13px">💡 ${tx("Suggested for", "おすすめ：")} <strong>${esc(roleLabel)}</strong>: ${esc(shown)} — ${tx("tap to change.", "タップで変更できます。")}</div>
    ${single ? `<div class="btn-row" style="margin-top:8px;gap:8px">
      <button type="button" class="btn primary sm" id="btnUseInd" style="flex:1">${tx("Use", "使う：")} ${esc(all[0])} →</button>
      <button type="button" class="btn ghost sm" id="btnDiffInd" style="flex:1">${tx("Choose different industry", "別の業界を選ぶ")}</button>
    </div>` : ""}
  </div>`;
}

/* ---------- Part-time / hourly ---------- */
const V22_SHIFTS = [
  { id: "morning", en: "Morning", jp: "朝", ico: "🌅" },
  { id: "afternoon", en: "Afternoon", jp: "昼", ico: "☀️" },
  { id: "evening", en: "Evening", jp: "夕方", ico: "🌆" },
  { id: "night", en: "Night", jp: "夜勤", ico: "🌙" },
  { id: "weekend", en: "Weekend", jp: "週末", ico: "📅" }
];
const V22_LANGFIT = {
  "en-ok": { en: "English OK", jp: "英語OK" },
  "jp-required": { en: "Japanese required", jp: "日本語必須" },
  "bilingual": { en: "Bilingual", jp: "バイリンガル" }
};
// Typical ranges only — these are NOT live vacancies and are always labelled as such.
const V22_PRESETS = {
  restaurant: { en: "Restaurant / Café staff", jp: "飲食・カフェスタッフ", wage: [1200, 1400], days: "3–5", shifts: ["afternoon", "evening", "weekend"], lang: "bilingual", kw: "restaurant staff", kwjp: "飲食 ホール", match: /restaurant|caf[eé]|coffee|barista|kitchen|chef|cook|waiter|server|food|izakaya|飲食|カフェ/i,
    conds: [["Often no experience needed", "未経験歓迎の店も多い"], ["Staff meals (まかない) at many shops — confirm", "まかない付きの店も多い（要確認）"], ["Uniform usually provided — confirm", "制服貸与が一般的（要確認）"], ["Evening & weekend shifts are common", "夕方・週末シフトが多い"]] },
  retail: { en: "Retail / Convenience store", jp: "販売・コンビニスタッフ", wage: [1150, 1350], days: "3–5", shifts: ["morning", "afternoon", "evening", "night"], lang: "jp-required", kw: "retail staff", kwjp: "コンビニ 販売", match: /retail|cashier|convenience|shop|store|販売|コンビニ|レジ/i,
    conds: [["Training provided at most chains — confirm", "多くのチェーンで研修あり（要確認）"], ["Basic Japanese usually needed with customers", "接客に基本的な日本語が必要なことが多い"], ["Shift-based weekly schedule", "週ごとのシフト制"], ["Uniform provided — confirm", "制服貸与（要確認）"]] },
  hotel: { en: "Hotel / Front desk", jp: "ホテル・フロント", wage: [1200, 1500], days: "3–5", shifts: ["morning", "afternoon", "night", "weekend"], lang: "bilingual", kw: "hotel front desk", kwjp: "ホテル フロント", match: /hotel|front desk|reception|concierge|hospitality|ホテル|フロント/i,
    conds: [["English is valued in tourist areas", "観光エリアでは英語が歓迎される"], ["Early-morning or night shifts may apply — confirm", "早朝・夜勤の可能性あり（要確認）"], ["Uniform provided — confirm", "制服貸与（要確認）"], ["Basic Japanese helps with coworkers", "同僚との会話に基本的な日本語が役立つ"]] },
  travel: { en: "Travel / Tour staff", jp: "旅行・ツアースタッフ", wage: [1200, 1600], days: "2–5", shifts: ["morning", "afternoon", "weekend"], lang: "bilingual", kw: "tour guide travel", kwjp: "旅行 ツアー", match: /travel|tour|airline|inbound|旅行|ツアー|観光/i,
    conds: [["Foreign-language skills are valued for inbound tourists", "訪日客対応で外国語が歓迎される"], ["Weekend & holiday work is common", "土日祝の勤務が多い"], ["Seasonal / short-term roles exist — confirm", "季節・短期の求人もあり（要確認）"]] },
  warehouse: { en: "Warehouse / Logistics", jp: "倉庫・軽作業", wage: [1250, 1600], days: "3–5", shifts: ["morning", "afternoon", "night"], lang: "en-ok", kw: "warehouse staff", kwjp: "倉庫 軽作業", match: /warehouse|logistic|delivery|picker|driver|倉庫|軽作業|配送/i,
    conds: [["Picking / packing — experience usually not required", "ピッキング・梱包が中心、未経験可が多い"], ["Night work (22:00–5:00) carries a legal premium", "深夜（22〜5時）は法定の割増あり"], ["Safety shoes may be required — confirm", "安全靴が必要な場合あり（要確認）"], ["Shuttle bus at some sites — confirm", "送迎バスがある現場も（要確認）"]] },
  cleaning: { en: "Cleaning staff", jp: "清掃スタッフ", wage: [1150, 1400], days: "2–5", shifts: ["morning", "afternoon"], lang: "en-ok", kw: "cleaning staff", kwjp: "清掃", match: /clean|janitor|housekeep|清掃|掃除/i,
    conds: [["Short shifts (2–4 h) possible", "2〜4時間の短時間勤務も可能"], ["Early-morning or daytime shifts", "早朝または日中のシフト"], ["Limited Japanese needed at many sites — confirm", "日本語が少なくて済む現場も多い（要確認）"]] },
  teacher: { en: "English teacher (part-time)", jp: "英語講師（パート）", wage: [1500, 3000], days: "2–5", shifts: ["evening", "weekend"], lang: "en-ok", kw: "English teacher", kwjp: "英会話 講師", match: /teacher|eikaiwa|instructor|tutor|英会話|講師/i,
    conds: [["Native-level English is usually required", "ネイティブレベルの英語が求められることが多い"], ["Lessons mostly evenings & weekends", "レッスンは夕方・週末が中心"], ["Check whether pay is per lesson or per hour", "レッスン単位か時給かを確認"]] },
  office: { en: "Office / IT assistant", jp: "事務・ITアシスタント", wage: [1200, 1800], days: "3–5", shifts: ["morning", "afternoon"], lang: "bilingual", kw: "office assistant", kwjp: "事務 アシスタント", match: /office|admin|assistant|clerk|data entry|\bit\b|事務|アシスタント/i,
    conds: [["Basic PC skills (Word / Excel)", "基本的なPCスキル（Word/Excel）"], ["Japanese level varies by company — check", "日本語レベルは会社により異なる（要確認）"], ["Weekday daytime shifts", "平日の日中シフト"]] },
  other: { en: "Part-time role", jp: "アルバイト・パート", wage: [1150, 1500], days: "2–5", shifts: ["morning", "afternoon", "evening"], lang: "bilingual", kw: "", kwjp: "", match: /$^/,
    conds: [["Requirements vary — read the listing", "条件は求人ごとに異なります"], ["Ask about trial shift and transport allowance", "体験シフトと交通費の有無を確認"]] }
};
function v22PresetIdFor(text) {
  const s = String(text || "");
  for (const id of Object.keys(V22_PRESETS)) { if (id !== "other" && V22_PRESETS[id].match.test(s)) return id; }
  return "other";
}
function v22tf() {
  if (!STATE._tf || typeof STATE._tf !== "object") STATE._tf = { type: "all", firstJob: false, shifts: [], area: "" };
  if (!Array.isArray(STATE._tf.shifts)) STATE._tf.shifts = [];
  return STATE._tf;
}
function v22JobType(job) {
  if (!job) return "full";
  if (job.type === "part" || job.type === "full") return job.type;
  if (job.workType === "part") return "part";
  if (/part[- ]?time|arubaito|アルバイト|パート|hourly|時給/i.test(`${job.title || ""} ${String(job.description || "").slice(0, 600)}`)) return "part";
  return "full";
}
function v22IsPartItem(item) { return v22JobType(item) === "part"; }
function v22AreaObj() { const a = v22tf().area; return a ? TOKYO_AREAS.find(x => x.id === a) : null; }
function v22TypeOk(j) {
  const tf = v22tf(), ty = v22JobType(j);
  if (tf.type === "full" && ty !== "full") return false;
  if (tf.type === "part" && ty !== "part" && !passesWorkTypeFilter(j, "part")) return false; // V22.3.0: keep unknown-type jobs
  if (tf.type === "remote" && !j.remote) return false;
  if (tf.type === "visa" && (j.visaStatus || (j.visa ? "yes" : "unknown")) !== "yes") return false;
  const ar = v22AreaObj();
  if (ar && j.location && !(String(j.location).toLowerCase().includes(ar.en.toLowerCase().replace(/ō/g, "o").replace(/ū/g, "u")) || String(j.location).includes(ar.jp.replace(/[区市]$/, "")))) return false;
  if (tf.shifts.length && ty === "part" && Array.isArray(j.shifts) && j.shifts.length && !j.shifts.some(s => tf.shifts.includes(s))) return false;
  return true;
}
const V22_PT_CACHE = Object.create(null);
function v22Yen(n) { return "¥" + Number(n).toLocaleString("en-US"); }
function v22City() {
  const l = selectedLocations()[0] || "Tokyo";
  return l === "Any" || l === "Remote" || l === "Overseas" ? "Tokyo" : l;
}
function v22CityJp(city) { return ({ Tokyo: "東京", Osaka: "大阪", Nagoya: "名古屋", Fukuoka: "福岡" })[city] || city; }
function v22BoardLinks(kw, kwjp, city, part) {
  const locJp = typeof locToJapanese === "function" ? locToJapanese(city || "Tokyo") : (v22CityJp(city || "Tokyo") || "東京");
  const primary = (kwjp || (typeof roleToJapanese === "function" ? roleToJapanese(kw) : "") || kw || "").trim();
  const withLoc = primary && locJp && !primary.includes(locJp) ? primary + " " + locJp : primary;
  if (typeof buildTieredBoardLinks === "function") {
    return buildTieredBoardLinks(withLoc || primary, locJp, !!part).map(b => ({ id: b.id, name: b.name, url: b.url, tier: b.tier }));
  }
  // fallback
  const jq = encodeURIComponent(withLoc || primary);
  return [{ id: "indeed", name: "Indeed JP", url: "https://jp.indeed.com/jobs?q=" + jq + "&l=" + encodeURIComponent(locJp) }];
}
function v22TemplateJob(presetId, roleLabel, city) {
  const p = V22_PRESETS[presetId] || V22_PRESETS.other;
  const ar = v22AreaObj();
  const place = ar ? `${tx(ar.en, ar.jp)}, ${tx("Tokyo", "東京")}` : tx(city, v22CityJp(city));
  const kw = p.kw || roleLabel || "";
  const links = v22BoardLinks(kw, p.kwjp || roleLabel, ar ? "Tokyo" : city, true);
  const job = {
    id: `pt-typ-${presetId}-${(ar ? ar.id : city).toLowerCase()}`,
    title: roleLabel || tx(p.en, p.jp), company: "", source: "Typical example", url: links[5].url, // Indeed JP search page
    type: "part", workType: "part", roles: [],
    hourlyWage: p.wage[0], wageMax: p.wage[1], wageSource: "typical", wageNote: "typical range",
    daysPerWeek: p.days, shift: p.shifts.map(s => { const o = V22_SHIFTS.find(x => x.id === s); return tx(o.en, o.jp); }).join(" / "), shifts: p.shifts.slice(),
    location: place, nearestStation: "", conditions: p.conds.map(c => tx(c[0], c[1])),
    languageFit: p.lang, urgency: "typical", isTemplate: true
  };
  V22_PT_CACHE[job.id] = job;
  return job;
}
function renderPartTimeCard(job) {
  V22_PT_CACHE[job.id] = V22_PT_CACHE[job.id] || job;
  const typical = job.wageSource !== "feed";
  const hasWage = Number(job.hourlyWage) > 0;
  const wage = hasWage
    ? (job.wageMax && job.wageMax !== job.hourlyWage ? `${v22Yen(job.hourlyWage)}–${v22Yen(job.wageMax)}` : v22Yen(job.hourlyWage))
    : tx("Wage not stated", "時給の記載なし");
  const lf = V22_LANGFIT[job.languageFit];
  const conds = (job.conditions || []).slice(0, 5);
  return `<div class="card pt-card" data-ptid="${esc(job.id)}">
    <div class="pt-head">
      <div class="pt-title">${esc(job.title || tx("Part-time role", "アルバイト"))}</div>
      <div class="pt-tags"><span class="chip on">⏱ ${tx("Part-time", "パート")}</span>${typical ? `<span class="chip pt-typical">${tx("Typical range", "目安")}</span>` : ""}${lf ? `<span class="chip">${tx(lf.en, lf.jp)}</span>` : ""}</div>
    </div>
    ${job.company ? `<div class="sub" style="margin:0">${esc(job.company)}${job.source ? " · " + esc(job.source) : ""}</div>` : ""}
    <div class="pt-wage">${esc(wage)}${hasWage ? ` <small>/ ${tx("hour", "時間")}</small>` : ""}</div>
    ${typical ? `<p class="sub pt-honest">${tx("Typical range for this role in this area — open live listing to confirm.", "この地域・職種の一般的な目安です — 実際の求人ページで必ず確認してください。")}${job.isTemplate ? " " + tx("Not a live vacancy.", "実際の求人ではありません。") : ""}</p>` : ""}
    <div class="pt-facts">
      <div><span>${tx("Days", "週")}</span><strong>${esc(job.daysPerWeek ? job.daysPerWeek + " " + tx("days/wk", "日") : "—")}</strong></div>
      <div><span>${tx("Shift", "シフト")}</span><strong>${esc(job.shift || "—")}</strong></div>
      <div><span>${tx("Place", "場所")}</span><strong>${esc(job.location || "—")}</strong></div>
      <div><span>${tx("Access", "アクセス")}</span><strong>${esc(job.nearestStation || tx("Check listing", "求人で確認"))}</strong></div>
    </div>
    ${conds.length ? `<ul class="pt-conds">${conds.map(c => `<li>✓ ${esc(c)}</li>`).join("")}</ul>` : ""}
    ${job.urgency && job.urgency !== "typical" ? `<div class="sub" style="margin:4px 0">🔥 ${esc(job.urgency)}</div>` : ""}
    <div class="pt-actions">
      <button type="button" class="btn primary" data-pt-apply="${esc(job.id)}">⚡ ${tx("Apply", "応募")}</button>
      <button type="button" class="btn secondary" data-pt-save="${esc(job.id)}">🔖 ${tx("Save", "保存")}</button>
    </div>
  </div>`;
}
function v22ActiveRoleText() {
  const o = STATE.onboarding || {};
  const r = (Array.isArray(o.desiredRoles) && o.desiredRoles[0]) || o.desiredRole || "";
  return r || (typeof getActiveRole === "function" ? (getActiveRole() === "jobs in Japan" ? "" : getActiveRole()) : "");
}
function v22LivePartJobs() {
  const seen = new Set();
  return v22VisibleOpenings([...(STATE._lastLiveOpenings || []), ...(STATE.jobs || [])]).filter(j => {
    if (!j || seen.has(j.id) || j.source === "Seed" || j.isTemplate) return false;
    seen.add(j.id); return v22JobType(j) === "part";
  }).slice(0, 8);
}
function v22PartTimeBlock() {
  const tf = v22tf();
  if (tf.type !== "part") return "";
  const role = v22ActiveRoleText(), city = v22City();
  const pid = v22PresetIdFor(role);
  const tpl = v22TemplateJob(pid, role, city);
  const showTpl = !tf.shifts.length || tpl.shifts.some(s => tf.shifts.includes(s));
  // V22.3.1: live jobs are listed once in "Live openings"; the typical-range example is collapsed and labelled as NOT a vacancy
  return `<details class="v22-ptblock" style="margin-top:12px">
    <summary style="font-size:13px;font-weight:800;cursor:pointer">⏱ ${tx("Typical hourly range for this role (example — not a live vacancy)", "この職種の時給の目安（例・実際の求人ではありません）")}</summary>
    ${showTpl ? renderPartTimeCard(tpl) : `<p class="sub">${tx("No template matches your shift choice — clear a shift chip.", "選んだシフトに合う目安カードがありません。シフトの選択を外してください。")}</p>`}
  </details>`;
}
function v22FilterBar() {
  const tf = v22tf(), f = jobFilterState();
  const tab = (id, label) => `<button type="button" class="chip ${tf.type === id ? "on" : ""}" data-tf-type="${id}">${label}</button>`;
  const shifts = V22_SHIFTS.map(s => `<button type="button" class="chip ${tf.shifts.includes(s.id) ? "on" : ""}" data-tf-shift="${s.id}">${s.ico} ${tx(s.en, s.jp)}</button>`).join("");
  return `<div class="card v22-filter" style="margin:8px 0;padding:10px">
    <div class="chip-row">${tab("all", tx("All", "すべて"))}${tab("full", tx("Full-time", "フルタイム"))}${tab("part", tx("Part-time (hourly)", "パート（時給）"))}${tab("remote", tx("Remote", "リモート"))}${tab("visa", tx("Visa support", "ビザ支援"))}</div>
    <div class="sub" style="margin:6px 0 2px;font-size:11px">${tx("Shift availability", "勤務可能シフト")}</div>
    <div class="chip-row">${shifts}</div>
    <div class="v22-row">
      <select class="input" id="tfArea" aria-label="${tx("Near me (Tokyo area)", "近くのエリア（東京）")}">
        <option value="">📍 ${tx("Near me: all areas", "近く：すべてのエリア")}</option>
        ${TOKYO_AREAS.map(a => `<option value="${a.id}" ${tf.area === a.id ? "selected" : ""}>${esc(tx(a.en, a.jp))}</option>`).join("")}
      </select>
      <button type="button" class="chip ${tf.firstJob ? "on" : ""}" data-tf-first="1">🆕 ${tx("First job in Japan?", "日本で初めての仕事？")}</button>
    </div>
    ${tf.firstJob ? `<div class="v22-first">
      <div class="chip-row">
        <button type="button" class="chip ${f.visa ? "on" : ""}" data-tf-flag="visa">🛂 ${tx("Visa-friendly", "ビザ支援あり")}</button>
        <button type="button" class="chip ${f.noJa ? "on" : ""}" data-tf-flag="noJa">🇬🇧 ${tx("No Japanese needed", "日本語不要")}</button>
      </div>
      <ol class="v22-guide">
        <li>${tx("Check your residence card allows work — student / dependent visas need 資格外活動許可 (usually max 28 h/week).", "在留カードで就労可否を確認 — 留学・家族滞在は資格外活動許可が必要（原則週28時間まで）。")}</li>
        <li>${tx("Prepare: residence card, bank account, My Number and health insurance.", "準備：在留カード・銀行口座・マイナンバー・健康保険証。")}</li>
        <li>${tx("Apply with a short note, then ask for a trial shift — many shops reply within days.", "短い応募文で応募し、体験シフトを依頼 — 数日で返事が来る店が多いです。")}</li>
      </ol>
    </div>` : ""}
  </div>`;
}

/* ---------- No-resume fast path ---------- */
const V22_FP_ROLES = [
  { id: "restaurant", ico: "🍽", en: "Restaurant / Café", jp: "飲食・カフェ", role: "Restaurant Staff", match: V22_PRESETS.restaurant.match },
  { id: "retail", ico: "🏪", en: "Retail / Convenience", jp: "販売・コンビニ", role: "Retail Staff", match: V22_PRESETS.retail.match },
  { id: "hotel", ico: "🏨", en: "Hotel / Front desk", jp: "ホテル・フロント", role: "Hotel Staff", match: V22_PRESETS.hotel.match },
  { id: "travel", ico: "🧳", en: "Travel / Tour", jp: "旅行・ツアー", role: "Tour Guide", match: V22_PRESETS.travel.match },
  { id: "warehouse", ico: "📦", en: "Warehouse / Logistics", jp: "倉庫・物流", role: "Warehouse Staff", match: V22_PRESETS.warehouse.match },
  { id: "cleaning", ico: "🧹", en: "Cleaning", jp: "清掃", role: "Cleaner", match: V22_PRESETS.cleaning.match },
  { id: "teacher", ico: "🎓", en: "English teacher", jp: "英語講師", role: "English Teacher", match: V22_PRESETS.teacher.match },
  { id: "office", ico: "💻", en: "Office / IT", jp: "事務・IT", role: "Administrative Assistant", match: V22_PRESETS.office.match },
  { id: "other", ico: "✏️", en: "Other…", jp: "その他…", role: "", match: /$^/ }
];
const V22_JA = [{ id: "none", en: "None yet", jp: "まだ無し" }, { id: "N5", en: "N5", jp: "N5" }, { id: "N4", en: "N4", jp: "N4" }, { id: "N3", en: "N3", jp: "N3" }, { id: "N2", en: "N2", jp: "N2" }, { id: "N1", en: "N1", jp: "N1" }];
const V22_FP_LOCS = ["Tokyo", "Osaka", "Nagoya", "Fukuoka", "Any"];
function v22Fp() { if (!STATE._fp || typeof STATE._fp !== "object") STATE._fp = { step: 1, roleId: "", other: "", work: "", loc: "", ja: "" }; return STATE._fp; }
function v22FpRole(fp) {
  const r = V22_FP_ROLES.find(x => x.id === fp.roleId) || V22_FP_ROLES[V22_FP_ROLES.length - 1];
  const label = r.id === "other" ? (fp.other || "").trim() : r.role;
  const pid = r.id === "other" ? v22PresetIdFor(label) : r.id;
  const p = V22_PRESETS[pid] || V22_PRESETS.other;
  return { label: label || tx("Part-time role", "アルバイト"), pid, kw: p.kw || label, kwjp: p.kwjp || label, match: r.id === "other" ? new RegExp((label || "x").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : r.match };
}
function v22StartFastPath() {
  const o = STATE.onboarding;
  o.hasResume = false; o.step = 2;
  STATE._fp = { step: 1, roleId: "", other: "", work: "", loc: "", ja: "" };
  STATE.view = "fastpath";
  persist(); render(); window.scrollTo(0, 0);
}
function v22FpCommit() {
  const fp = v22Fp(), o = STATE.onboarding, r = v22FpRole(fp);
  o.hasResume = false; o.step = 2; o.fastDone = true;
  o.desiredRoles = [r.label]; o.desiredRole = r.label;
  STATE.targetJobs = STATE.targetJobs || {}; STATE.targetJobs.titles = [r.label];
  o.workTypes = fp.work ? [fp.work] : [];
  o.locations = [fp.loc || "Tokyo"]; o.location = fp.loc || "Tokyo";
  o.japanese = ({ none: 1, N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 })[fp.ja] || 1; o.jaNone = fp.ja === "none";
  o._indManual = false; o._indKey = ""; v22ApplyIndustrySuggestion();
  STATE.profile = STATE.profile || { name: "", skills: [], yrs: 0, jlpt: fp.ja && fp.ja !== "none" ? fp.ja : "", strengths: [], missing: [tx("Upload a resume for full analysis", "詳細分析には履歴書を")] };
  STATE.scores = STATE.scores || { resume: 40, japan: 40, language: 30, experience: 30, visa: 50, readiness: 40 };
  const tf = v22tf(); tf.type = fp.work === "part" ? "part" : "full";
  persist();
}
function renderFastPath() {
  const fp = v22Fp(), step = fp.step || 1;
  const chip = (attr, val, on, label) => `<button type="button" class="chip fp-chip ${on ? "on" : ""}" ${attr}="${esc(val)}">${label}</button>`;
  let body = "";
  if (step === 1) {
    body = `<h2>${tx("What kind of job?", "どんな仕事を探しますか？")}</h2>
      <p class="sub">${tx("Easiest-to-get-hired first. No resume needed.", "採用されやすい順に表示。履歴書は不要です。")}</p>
      <div class="fp-grid">${V22_FP_ROLES.map(r => `<button type="button" class="fp-tile ${fp.roleId === r.id ? "on" : ""}" data-fp-role="${r.id}"><span class="fp-ico">${r.ico}</span><span>${tx(r.en, r.jp)}</span></button>`).join("")}</div>
      ${fp.roleId === "other" ? `<input class="input" id="fpOther" value="${esc(fp.other)}" maxlength="60" placeholder="${tx("Type the job, e.g. Barista", "職種を入力（例：バリスタ）")}" style="margin-top:10px">
      <button type="button" class="btn primary" id="fpOtherGo" style="width:100%;margin-top:8px">${tx("Next", "次へ")}</button>` : ""}`;
  } else if (step === 2) {
    body = `<h2>${tx("Work type", "勤務形態")}</h2>
      <div class="fp-grid fp-grid-2">
        <button type="button" class="fp-tile fp-hot ${fp.work === "part" ? "on" : ""}" data-fp-work="part"><span class="fp-ico">⏱</span><span>${tx("Hourly / Part-time", "アルバイト・パート")}</span><span class="fp-badge">⚡ ${tx("fast hire", "採用が早い")}</span></button>
        <button type="button" class="fp-tile ${fp.work === "full" ? "on" : ""}" data-fp-work="full"><span class="fp-ico">🏢</span><span>${tx("Full-time", "フルタイム")}</span></button>
      </div>`;
  } else if (step === 3) {
    body = `<h2>${tx("Where and Japanese level", "場所と日本語レベル")}</h2>
      <div class="sub" style="margin-top:6px">${tx("Location", "勤務地")}</div>
      <div class="chip-row">${V22_FP_LOCS.map(l => { const o = LOCATION_OPTS.find(x => x.id === l); return chip("data-fp-loc", l, fp.loc === l, tx(o.en, o.jp)); }).join("")}</div>
      <div class="sub" style="margin-top:10px">${tx("Japanese level (JLPT)", "日本語レベル（JLPT）")}</div>
      <div class="chip-row">${V22_JA.map(j => chip("data-fp-ja", j.id, fp.ja === j.id, tx(j.en, j.jp))).join("")}</div>
      <button type="button" class="btn primary btn-lg" id="fpShow" style="width:100%;margin-top:12px" ${fp.loc && fp.ja ? "" : "disabled"}>${tx("Show my results", "結果を見る")}</button>`;
  } else {
    body = v22FpResults();
  }
  return `<div class="card">
    <div class="step-badge">${tx("No resume · quick start", "履歴書なし・クイックスタート")} · ${Math.min(step, 4)}/4</div>
    <div class="wizard-progress">${[1, 2, 3, 4].map(i => `<div class="wizard-dot ${i === step ? "on" : i < step ? "done" : ""}"></div>`).join("")}</div>
    ${body}
  </div>
  <div class="sticky-cta">${step > 1 ? `<button type="button" class="btn ghost" id="fpBack">${tx("Back", "戻る")}</button>` : `<button type="button" class="btn ghost" id="fpBack">${tx("← Upload a resume instead", "← 履歴書をアップロードする")}</button>`}</div>`;
}
function v22FpResults() {
  const fp = v22Fp(), r = v22FpRole(fp), city = fp.loc === "Any" ? "Tokyo" : fp.loc, part = fp.work === "part";
  const gen = generateJpKeywords(r.label || r.pid, part ? "part" : "full", city);
  const kwJp = gen.primary;
  const locJp = gen.locJp || v22CityJp(city);
  const boards = v22BoardLinks(r.kw, gen.keywords[0] || kwJp, city, part);
  boards.forEach(b => { V22_PT_CACHE["fp-board-" + b.id] = { id: "fp-board-" + b.id, title: r.label, company: b.name, source: "Search link", url: b.url, location: tx(city, locJp), type: part ? "part" : "full", workType: part ? "part" : "unknown", roles: [] }; });
  const tpl = part ? v22TemplateJob(r.pid, r.label, city) : null;
  const token = getApifyToken();
  const loading = !!(STATE._apifyBusy || STATE._liveBusy);
  // Best-fit list: company-unique, up to 25 (Apify + feeds already merged in refresh)
  const openingsRaw = (STATE._lastLiveOpenings && STATE._lastLiveOpenings.length)
    ? STATE._lastLiveOpenings
    : (STATE._apifyJobs || []);
  // V22.3.2: only jobs matching the selected role; up to 120 (max 2 per company, already deduped)
  const openings = v22VisibleOpenings(openingsRaw);
  openings.forEach(j => { V22_PT_CACHE[j.id] = j; });

  let realBlock = "";
  if (loading) {
    realBlock = `<div class="card" style="padding:16px;text-align:center"><div class="sub">⏳ ${tx("Loading real jobs…", "実際の求人を読み込み中…")}</div></div>`;
  } else if (openings.length) {
    realBlock = (openings.length < 10 || !token ? `<div class="card" style="padding:10px;margin-bottom:8px;border:1px dashed rgba(212,179,106,.45)"><p class="sub" style="margin:0">💡 ${tx("Unrelated jobs are hidden on purpose, so this list only has real matches for your choice. For many more Japanese listings add an Apify token (Tools → Apify) or use the board searches below.", "無関係な求人は意図的に非表示にしています。日本の求人をもっと表示するにはApifyトークンを追加（ツール→Apify）するか、下の求人サイト検索を使ってください。")}</p>${token ? "" : `<button type="button" class="btn secondary sm" data-open-apify-settings="1" style="margin-top:6px">⚙ ${tx("Open Apify settings", "Apify設定を開く")}</button>`}</div>` : "") + openings.map(j => {
      if (part || v22JobType(j) === "part") {
        return renderPartTimeCard(Object.assign({}, j, {
          wageSource: j.hourlyWage ? "feed" : (j.wageSource || "typical"),
          source: j.source || "Live"
        }));
      }
      return typeof renderOpeningCard === "function" ? renderOpeningCard(j) : renderJobCard(j);
    }).join("");
  } else if (part && !token) {
    realBlock = `<div class="card" style="padding:12px;border:1px dashed rgba(212,179,106,.45)">
      <p class="sub" style="margin:0 0 8px">${tx("Set an Apify token to load real Japanese part-time listings (Baitoru / Indeed JP). Public ATS feeds rarely list hourly café / shop roles.", "Apifyトークンを設定すると実際の日本語パート求人（バイトル/Indeed）が読み込まれます。公開ATSには時給の飲食・店舗求人はほとんどありません。")}</p>
      <button type="button" class="btn secondary sm" data-open-apify-settings="1">⚙ ${tx("Open settings", "設定を開く")}</button>
      <button type="button" class="btn primary sm" data-fp-apify="1" style="margin-left:6px">🔄 ${tx("Try public feeds", "公開フィードを試す")}</button>
    </div>`;
  } else {
    realBlock = `<p class="sub">${tx("No live openings matched yet. Use Refresh, or the Japanese board links below (second option).", "一致する求人がまだありません。「更新」か、下の日本語求人サイト（2番目の方法）を使ってください。")}</p>`;
  }

  const t1 = boards.filter(b => b.tier === 1 || !b.tier);
  const t2 = boards.filter(b => b.tier === 2);
  const t3 = boards.filter(b => b.tier === 3);
  const boardCard = (b) => `<div class="card fp-board"><strong>${esc(b.name)}</strong><span class="sub" style="margin:0">${esc(kwJp)} · ${esc(locJp)}</span><button type="button" class="btn primary sm" data-fp-board="fp-board-${b.id}">🔎 ${tx("Search & prepare note", "検索＋応募文を準備")}</button></div>`;
  const nReady = openings.length;

  return `<h2>${tx("Your instant results", "すぐに使える結果")}</h2>
    <p class="sub">${esc(r.label)} · ${esc(tx(city, locJp))} · ${part ? tx("Hourly / Part-time", "アルバイト") : tx("Full-time", "フルタイム")}${nReady ? ` · <strong>${nReady} ${tx("best-fit openings ready", "件のおすすめ求人")}</strong>` : ""}</p>
    ${renderJpKeywordBar(gen.pairs && gen.pairs.length ? gen.pairs : (gen.keywordsWithLoc.length ? gen.keywordsWithLoc : gen.keywords), kwJp)}
    ${v22FilterBar()}
    <h3 class="v22-h">1 · ${tx("Real openings for", "実際の求人：")} ${esc(r.label)} <span class="muted" style="font-weight:400">· ${openings.length} ${tx("jobs", "件")} · ${new Set(openings.map(j => v22CompanyKey(j.company))).size} ${tx("companies", "社")}</span></h3>
    <p class="sub" style="margin:0 0 8px;font-size:11px">${tx("Real apply links first. Search websites are listed after these results.", "実際の応募リンクを先に表示。求人サイト検索は結果の後です。")}</p>
    ${realBlock}
    <button type="button" class="btn secondary sm" data-fp-apify="1" ${loading ? "disabled" : ""} style="margin-top:8px">🔄 ${tx("Refresh real jobs", "実際の求人を更新")}</button>
    <h3 class="v22-h">2 · ${tx("Search websites (second option)", "求人サイトで検索（2番目の方法）")}</h3>
    <div class="fp-boards">${(t1.length ? t1 : boards.slice(0, 5)).map(boardCard).join("")}</div>
    ${t2.length ? `<h3 class="v22-h">3 · ${tx("Foreigner-friendly boards", "外国人向け求人サイト")}</h3><div class="fp-boards">${t2.map(boardCard).join("")}</div>` : ""}
    ${t3.length ? `<h3 class="v22-h">4 · ${tx("Professional boards", "プロ向け求人サイト")}</h3><div class="fp-boards">${t3.map(boardCard).join("")}</div>` : ""}
    <p class="sub" style="font-size:11px">${tx("Search pages are not vacancy records. Always check the listing on the employer / board page.", "検索ページは求人情報ではありません。必ず求人ページで内容を確認してください。")}</p>
    ${part && tpl ? `<h3 class="v22-h">5 · ${tx("Typical part-time conditions", "パートの一般的な条件（目安）")}</h3>${renderPartTimeCard(tpl)}` : ""}
    <button type="button" class="btn secondary" id="fpFull" style="width:100%;margin-top:12px">${tx("Open the full app → Find Jobs", "アプリ全体を開く → 求人")}</button>`;
}

/* ---------- Tracker: Shift jobs column ---------- */
function v22ShiftColumn(apps) {
  const rows = [];
  COLS.forEach(col => (apps[col.id] || []).forEach(it => { if (v22IsPartItem(it)) rows.push({ it, col }); }));
  return `<div class="kanban-col v22-shiftcol" data-col="shift">
    <h4>⏱ ${tx("Shift jobs", "シフトの仕事")} (${rows.length})</h4>
    ${rows.length ? rows.map(({ it, col }) => `<div class="v22-stat">${tx(col.en, col.jp)}</div>${renderTrackerItem(it, col.id)}`).join("") : `<p class="muted" style="font-size:12px">${tx("Part-time applications appear here", "パートの応募はここに表示されます")}</p>`}
  </div>`;
}

/* ---------- Apply Kit: Trial shift checklist ---------- */
const V22_TRIAL = [
  ["residence", "Residence card (在留カード) — check it allows work", "在留カード — 就労可否を確認"],
  ["insurance", "Health insurance card", "健康保険証"],
  ["bank", "Bank account (for wage payment)", "銀行口座（給与振込用）"],
  ["mynumber", "My Number (card or notice)", "マイナンバー（カードまたは通知書）"],
  ["uniform", "Uniform / shoes (ask what to bring)", "制服・靴（持ち物を確認）"]
];
function v22TrialChecklist(job) {
  if (v22JobType(job) !== "part") return "";
  const c = STATE.trialChecks || {};
  return `<div class="wiz-step v22-trial"><div class="wiz-n">✓</div><div class="wiz-body">
    <div class="wiz-title">${tx("Trial shift ready", "体験シフトの準備")}</div>
    ${V22_TRIAL.map(([id, en, jp]) => `<label class="v22-check"><input type="checkbox" data-trial="${id}" ${c[id] ? "checked" : ""}> <span>${tx(en, jp)}</span></label>`).join("")}
  </div></div>`;
}
function v22WireSheet(el) {
  el.querySelectorAll("[data-trial]").forEach(cb => cb.addEventListener("change", () => {
    STATE.trialChecks = STATE.trialChecks || {};
    STATE.trialChecks[cb.dataset.trial] = cb.checked; persist();
  }));
}

/* ---------- Default note for the no-resume path ---------- */
function v22PartTimeNote(lang) {
  const o = STATE.onboarding || {}, ja = (STATE._fp && STATE._fp.ja) || "";
  const lv = ja && ja !== "none" ? ja : (o.japanese >= 1 && !o.jaNone ? JA_LABELS[o.japanese] : "");
  if (lang === "jp") return ["ご担当者様", "", "{{company}}の{{role}}（アルバイト）に応募いたします。", "シフトに柔軟に対応でき、時間厳守で責任を持って働きます。" + (lv ? `日本語レベルはJLPT ${lv}です。` : ""), "面接・体験シフトにもすぐに対応できます。", "", "よろしくお願いいたします。", "{{name}}"].join("\n");
  return ["Hello,", "", "I would like to apply for the {{role}} part-time position at {{company}}.", "I am reliable and punctual, and flexible with shifts." + (lv ? ` My Japanese level is JLPT ${lv}.` : "") + " I can attend an interview or a trial shift at short notice.", "", "Thank you for your time.", "{{name}}"].join("\n");
}

/* ---------- Wiring (idempotent per render) ---------- */
function wireV22() {
  const re = () => { persist(); render(); };
  $$("[data-tf-type]").forEach(b => b.addEventListener("click", () => { v22tf().type = b.dataset.tfType; re(); }));
  $$("[data-tf-shift]").forEach(b => b.addEventListener("click", () => {
    const tf = v22tf(), id = b.dataset.tfShift, i = tf.shifts.indexOf(id);
    if (i >= 0) tf.shifts.splice(i, 1); else tf.shifts.push(id); re();
  }));
  $$("[data-tf-first]").forEach(b => b.addEventListener("click", () => { const tf = v22tf(); tf.firstJob = !tf.firstJob; re(); }));
  $$("[data-tf-flag]").forEach(b => b.addEventListener("click", () => { const f = jobFilterState(); f[b.dataset.tfFlag] = !f[b.dataset.tfFlag]; re(); }));
  $("tfArea")?.addEventListener("change", e => { v22tf().area = e.target.value; re(); });
  $$("[data-pt-apply]").forEach(b => b.addEventListener("click", () => {
    const job = V22_PT_CACHE[b.dataset.ptApply] || (STATE.jobs || []).find(j => j.id === b.dataset.ptApply);
    if (job) applyNowFlow(job);
  }));
  $$("[data-pt-save]").forEach(b => b.addEventListener("click", () => {
    const job = V22_PT_CACHE[b.dataset.ptSave] || (STATE.jobs || []).find(j => j.id === b.dataset.ptSave);
    if (!job) return;
    const A = STATE.applications || (STATE.applications = { saved: [], applied: [], interview: [], offer: [], rejected: [] });
    if (COLS.some(c => (A[c.id] || []).some(x => x.id === job.id))) { say(tx("Already in your tracker", "すでにトラッカーにあります"), 1); return; }
    A.saved = A.saved || [];
    A.saved.unshift(Object.assign({}, job, { type: "part", workType: "part", status: "saved", savedAt: today(), notes: job.isTemplate ? tx("Typical-range example — confirm on the live listing", "目安の例 — 実際の求人で確認") : "", salary: "", followUp: "", interviewDate: "" }));
    persist(); say(tx("Saved under Tracker → Shift jobs", "トラッカーの「シフトの仕事」に保存しました"), 1);
  }));
  // onboarding industry hint
  $("btnUseInd")?.addEventListener("click", () => { STATE.onboarding.wizardStep = 3; re(); window.scrollTo(0, 0); });
  $("btnDiffInd")?.addEventListener("click", () => { const o = STATE.onboarding; o._indManual = true; o._indOfferHidden = true; o.desiredIndustries = []; o.desiredIndustry = ""; STATE.targetJobs.industries = []; re(); });
  // fast path
  $$("[data-fp-role]").forEach(b => b.addEventListener("click", () => { const f = v22Fp(); f.roleId = b.dataset.fpRole; if (f.roleId !== "other") f.step = 2; re(); }));
  $("fpOther")?.addEventListener("input", e => { v22Fp().other = e.target.value.slice(0, 60); persist(); });
  $("fpOtherGo")?.addEventListener("click", () => { const f = v22Fp(); f.other = ($("fpOther")?.value || "").trim().slice(0, 60); if (!f.other) { say(tx("Type a job first", "職種を入力してください"), 0); return; } f.step = 2; re(); });
  $$("[data-fp-work]").forEach(b => b.addEventListener("click", () => { const f = v22Fp(); f.work = b.dataset.fpWork; f.step = 3; re(); }));
  $$("[data-fp-loc]").forEach(b => b.addEventListener("click", () => { v22Fp().loc = b.dataset.fpLoc; re(); }));
  $$("[data-fp-ja]").forEach(b => b.addEventListener("click", () => { v22Fp().ja = b.dataset.fpJa; re(); }));
  $("fpShow")?.addEventListener("click", async () => {
    const f = v22Fp();
    if (!f.loc || !f.ja) return;
    f.step = 4;
    v22FpCommit();
    ensureDefaultNote();
    STATE._apifyBusy = true;
    STATE._apifyJobs = [];
    STATE._liveBusy = true;
    render();
    window.scrollTo(0, 0);
    try {
      // V22.3.0: same real-jobs pipeline as the resume flow (Apify + ATS + Remotive/Jobicy), then land on Jobs → Apply
      STATE._liveBusy = false; // loadJobsAfterSetup manages the busy flag itself
      await loadJobsAfterSetup({ navigate: true });
    } catch (_) {
      STATE._apifyJobs = STATE._apifyJobs || [];
    } finally {
      STATE._apifyBusy = false;
      STATE._liveBusy = false;
      // Prefer showing real Apify jobs first on the fast-path card list
      if (STATE._apifyJobs && STATE._apifyJobs.length && (!STATE._lastLiveOpenings || !STATE._lastLiveOpenings.length)) {
        const seenCo = new Set();
        const list = [];
        for (const j of STATE._apifyJobs) {
          const co = String(j.company || "").toLowerCase();
          if (co && seenCo.has(co)) continue;
          if (co) seenCo.add(co);
          j.matchScore = j.matchScore || 72;
          list.push(j);
          if (list.length >= 25) break;
        }
        STATE._lastLiveOpenings = list;
        STATE._lastLiveOpeningsAt = Date.now();
      }
      render();
    }
  });
  $("fpBack")?.addEventListener("click", () => { const f = v22Fp(); if (f.step > 1) { f.step--; re(); } else { STATE.view = "landing"; re(); } window.scrollTo(0, 0); });
  $$("[data-fp-board]").forEach(b => b.addEventListener("click", () => { const job = V22_PT_CACHE[b.dataset.fpBoard]; if (job) { ensureDefaultNote(); applyNowFlow(job); } }));
  $$("[data-fp-live]").forEach(b => b.addEventListener("click", async () => {
    try { if (typeof searchLiveJobs === "function") await searchLiveJobs(); } catch (_) {}
    render();
  }));
  $$("[data-fp-apify]").forEach(b => b.addEventListener("click", async () => {
    const f = v22Fp();
    STATE._apifyBusy = true;
    render();
    try {
      // V22.3.0: refresh already runs Apify (Indeed JP + Baitoru) in parallel — no separate pre-fetch (avoids double Apify usage)
      STATE._apifyBusy = false;
      if (typeof refreshLiveOpeningsV20 === "function") await refreshLiveOpeningsV20();
      else if (STATE._apifyJobs && STATE._apifyJobs.length) {
        const seenCo = new Set();
        const list = [];
        for (const j of STATE._apifyJobs) {
          const co = String(j.company || "").toLowerCase();
          if (co && seenCo.has(co)) continue;
          if (co) seenCo.add(co);
          j.matchScore = j.matchScore || 72;
          list.push(j);
          if (list.length >= 25) break;
        }
        STATE._lastLiveOpenings = list;
        STATE._lastLiveOpeningsAt = Date.now();
        say(tx(`${list.length} best-fit openings ready`, `おすすめ求人 ${list.length}件`), 1);
      }
    } catch (_) { STATE._apifyJobs = STATE._apifyJobs || []; }
    finally { STATE._apifyBusy = false; STATE._liveBusy = false; render(); }
  }));
  $$("[data-open-apify-settings]").forEach(b => b.addEventListener("click", () => {
    STATE.view = "tools";
    STATE._tool = "apify";
    render();
    window.scrollTo(0, 0);
  }));
  $$("[data-copy-jp-kw]").forEach(b => b.addEventListener("click", () => {
    const text = b.getAttribute("data-copy-jp-kw") || "";
    if (!text) return;
    (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => {
      say(tx("Copied: ", "コピーしました：") + text, 1);
    }).catch(() => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        document.execCommand("copy"); document.body.removeChild(ta);
        say(tx("Copied: ", "コピーしました：") + text, 1);
      } catch { say(tx("Copy failed", "コピー失敗"), 0); }
    });
  }));
  $("fpFull")?.addEventListener("click", () => { v22FpCommit(); finalizeWizard(); });
}

/* ========== ONBOARDING WIZARD (6 questions) ========== */
function renderOnboarding() {
  const o = STATE.onboarding || {};
  if (o.step === 1) {
    return renderLanding();
  }
  const ws = o.wizardStep || 1;
  const total = 6;
  const dots = [1, 2, 3, 4, 5, 6].map(i =>
    `<div class="wizard-dot ${i === ws ? "on" : i < ws ? "done" : ""}"></div>`
  ).join("");

  let body = "";
  if (ws === 1) {
    const selected = Array.isArray(o.desiredRoles) ? o.desiredRoles : (o.desiredRole ? [o.desiredRole] : []);

    body = `
      <h2>${t("wizard_role")}</h2>
      <p class="sub">${tx("Anyone can use this. Pick one or more roles, or type your own. Up to 8 roles are searched.", "どなたでも使えます。職種を選ぶか入力してください（最大8件を検索）。")}</p>
      <input class="input" id="wRole" value="${esc(selected.join(", "))}" placeholder="${tx("Type a role or pick below…", "職種を入力、または下から選択…")}" autocomplete="off">
      ${ROLE_GROUPS.map((g, gi) => `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px">
          <div style="font-size:12px;font-weight:700;color:var(--mu)">${tx(g.en, g.jp)}</div>
          <button type="button" class="btn ghost sm" data-roleall="${gi}" style="min-height:28px;font-size:11px">${tx("Select group", "グループ全選択")}</button>
        </div>
        <div class="chip-row">${g.roles.map(r => `<button type="button" class="chip ${selected.includes(r) ? "on" : ""}" data-role="${esc(r)}">${esc(r)}</button>`).join("")}</div>`).join("")}
      <div class="btn-row" style="margin-top:8px;gap:8px">
        <button type="button" class="btn ghost" id="btnClearRoles" style="flex:1">${tx("Clear all", "すべてクリア")}</button>
      </div>
      <p class="sub" style="margin-top:8px">${tx("Selected:", "選択中:")} <strong id="roleCount">${selected.length || 0}</strong></p>
      <button type="button" class="btn secondary" id="btnQuickStart" style="width:100%;margin-top:6px">⚡ ${tx("Quick start: show jobs now", "クイックスタート：今すぐ求人を見る")}</button>
      <p class="sub" style="margin-top:4px;font-size:11px">${tx("Skips the other questions. You can add visa and Japanese level later to refine results.", "他の質問を省略します。ビザや日本語レベルは後から追加できます。")}</p>`;
  } else if (ws === 2) {
    body = `
      <h2>${t("wizard_industry")}</h2>
      ${v22IndustryHint()}
      <div class="chip-row">
        ${INDUSTRIES.map(ind =>
          `<button type="button" class="chip ${(o.desiredIndustries || []).includes(ind) ? "on" : ""}" data-ind="${esc(ind)}">${esc(ind)}</button>`
        ).join("")}
      </div>
      <div class="btn-row" style="margin-top:8px;gap:8px">
        <button type="button" class="btn secondary" id="btnSelectAllInd" style="flex:1">${tx("Select All", "すべて選択")}</button>
        <button type="button" class="btn ghost" id="btnClearInd" style="flex:1">${tx("Clear", "クリア")}</button>
      </div>
      <p class="sub" style="margin-top:8px">${tx("Tap to select one or more.", "複数選択できます。")} ${tx("Selected:", "選択中:")} <strong>${(o.desiredIndustries || []).length}</strong></p>`;
  } else if (ws === 3) {
    body = `
      <h2>${t("wizard_exp")}</h2>
      <div class="chip-row">
        ${EXP_LEVELS.map(e =>
          `<button type="button" class="chip ${o.experience === e.id ? "on" : ""}" data-exp="${e.id}">${tx(e.en, e.jp)}</button>`
        ).join("")}
      </div>`;
  } else if (ws === 4) {
    body = `
      <h2>${t("wizard_ja")}</h2>
      <p class="sub">1 = N5 · 2 = N4 · 3 = N3 · 4 = N2 · 5 = N1</p>
      <div class="chip-row">
        ${[1, 2, 3, 4, 5].map(n =>
          `<button type="button" class="chip ${o.japanese === n ? "on" : ""}" data-ja="${n}">${n} (${JA_LABELS[n]})</button>`
        ).join("")}
      </div>`;
  } else if (ws === 5) {
    body = `
      <h2>${t("wizard_visa")}</h2>
      <div class="chip-row">
        ${VISA_OPTS.map(v =>
          `<button type="button" class="chip ${o.visaStatus === v.id ? "on" : ""}" data-visa="${v.id}">${tx(v.en, v.jp)}</button>`
        ).join("")}
      </div>`;
  } else {
    body = `
      <h2>${t("wizard_location")}</h2>
      <p class="sub">${tx("Select one or more. Overseas also shows jobs outside Japan.", "複数選択できます。「海外」を選ぶと日本国外の求人も表示します。")}</p>
      <div class="chip-row">
        ${LOCATION_OPTS.map(loc =>
          `<button type="button" class="chip ${selectedLocations().includes(loc.id) ? "on" : ""}" data-loc="${loc.id}">${tx(loc.en, loc.jp)}</button>`
        ).join("")}
      </div>
      <div class="btn-row" style="margin-top:6px;gap:8px">
        <button type="button" class="btn ghost" id="btnClearLoc" style="flex:1">${tx("Clear", "クリア")}</button>
      </div>
      <h3 style="margin:14px 0 4px;font-size:15px">${tx("Work type", "勤務形態")}</h3>
      <p class="sub">${tx("Optional. Choose none to see everything. Part time shows jobs that say so.", "任意。未選択ならすべて表示。パートは記載のある求人のみ表示します。")}</p>
      <div class="chip-row">
        ${WORKTYPE_OPTS.map(w =>
          `<button type="button" class="chip ${(o.workTypes || []).includes(w.id) ? "on" : ""}" data-wt="${w.id}">${tx(w.en, w.jp)}</button>`
        ).join("")}
      </div>`;
  }

  return `
  <div class="card">
    <div class="step-badge">${t("step_target")} · ${ws}/${total}</div>
    <div class="wizard-progress">${dots}</div>
    ${body}
  </div>
  <div class="sticky-cta">
    <button type="button" class="btn primary btn-lg" id="wNext">${ws < total ? t("next") : t("see_results")}</button>
    ${ws > 1 ? `<button type="button" class="btn ghost" id="wBack" style="margin-top:8px">${t("back")}</button>` : ""}
  </div>
  `;
}

function wireOnboarding() {
  const o = STATE.onboarding;
  if (!Array.isArray(o.desiredRoles)) {
    o.desiredRoles = o.desiredRole ? [o.desiredRole] : [];
  }

  $$("[data-role]").forEach(b => b.addEventListener("click", () => {
    const role = b.dataset.role;
    const idx = o.desiredRoles.indexOf(role);
    if (idx >= 0) o.desiredRoles.splice(idx, 1);
    else o.desiredRoles.push(role);
    o.desiredRole = o.desiredRoles[0] || "";
    if ($("wRole")) $("wRole").value = o.desiredRoles.join(", ");
    const rc = $("roleCount");
    if (rc) rc.textContent = String(o.desiredRoles.length);
    persist(); render();
  }));
  $$("[data-roleall]").forEach(b => b.addEventListener("click", () => {
    const g = ROLE_GROUPS[parseInt(b.dataset.roleall, 10)];
    if (!g) return;
    const set = new Set(o.desiredRoles);
    g.roles.forEach(r => set.add(r));
    o.desiredRoles = [...set].slice(0, MAX_ROLES);
    o.desiredRole = o.desiredRoles[0] || "";
    if ($("wRole")) $("wRole").value = o.desiredRoles.join(", ");
    persist(); render();
  }));
  $("btnSelectAllRolesLegacy")?.addEventListener("click", () => {
    o.desiredRoles = [...ROLE_SUGGESTIONS];
    o.desiredRole = o.desiredRoles[0] || "";
    if ($("wRole")) $("wRole").value = o.desiredRoles.join(", ");
    persist(); render();
  });
  $("btnClearRoles")?.addEventListener("click", () => {
    o.desiredRoles = [];
    o.desiredRole = "";
    if ($("wRole")) $("wRole").value = "";
    persist(); render();
  });
  $("wRole")?.addEventListener("input", e => {
    const raw = e.target.value.slice(0, 160);
    const parts = raw.split(/[,/|]+/).map(s => s.trim()).filter(Boolean);
    o.desiredRoles = parts.length ? parts : [];
    o.desiredRole = o.desiredRoles[0] || "";
    const rc = $("roleCount");
    if (rc) rc.textContent = String(o.desiredRoles.length);
    persist();
  });
  $$("[data-ind]").forEach(b => b.addEventListener("click", () => {
    const list = Array.isArray(o.desiredIndustries) ? o.desiredIndustries.slice() : [];
    const i = list.indexOf(b.dataset.ind);
    if (i >= 0) list.splice(i, 1); else list.push(b.dataset.ind);
    o._indManual = true;
    o.desiredIndustries = list;
    o.desiredIndustry = list.join(" / ");
    STATE.targetJobs.industries = list;
    persist(); render();
  }));
  $("btnSelectAllInd")?.addEventListener("click", () => {
    o._indManual = true;
    o.desiredIndustries = [...INDUSTRIES];
    o.desiredIndustry = o.desiredIndustries.join(" / ");
    STATE.targetJobs.industries = o.desiredIndustries;
    persist(); render();
  });
  $("btnClearInd")?.addEventListener("click", () => {
    o._indManual = true;
    o.desiredIndustries = [];
    o.desiredIndustry = "";
    STATE.targetJobs.industries = [];
    persist(); render();
  });
  $("btnQuickStart")?.addEventListener("click", () => {
    let roles = Array.isArray(o.desiredRoles) ? o.desiredRoles.filter(Boolean) : [];
    const typed = ($("wRole")?.value || "").trim();
    if (typed) { const parts = typed.split(/[,/|]+/).map(x => x.trim()).filter(Boolean); if (parts.length) roles = parts; }
    if (!roles.length) { say(t("pick_role"), 0); return; }
    o.desiredRoles = roles; o.desiredRole = roles[0];
    STATE.targetJobs.titles = roles.slice(0, MAX_ROLES);
    if (!selectedLocations().length) { o.locations = ["Tokyo"]; o.location = "Tokyo"; }
    o.wizardStep = 3; // “Continue” later resumes at experience; visa and Japanese level are never guessed
    persist();
    finalizeWizard();
  });
  $$("[data-exp]").forEach(b => b.addEventListener("click", () => {
    o.experience = b.dataset.exp;
    persist(); render();
  }));
  $$("[data-ja]").forEach(b => b.addEventListener("click", () => {
    o.japanese = parseInt(b.dataset.ja, 10);
    persist(); render();
  }));
  $$("[data-visa]").forEach(b => b.addEventListener("click", () => {
    o.visaStatus = b.dataset.visa;
    persist(); render();
  }));
  $$("[data-loc]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.loc;
    let list = Array.isArray(o.locations) ? o.locations.slice() : (o.location ? [o.location] : []);
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else {
      if (id === "Any") list = list.filter(x => x === "Overseas");   // "Any in Japan" replaces specific cities
      else list = list.filter(x => x !== "Any");
      list.push(id);
    }
    o.locations = list;
    o.location = list[0] || "";
    persist(); render();
  }));
  $("btnClearLoc")?.addEventListener("click", () => { o.locations = []; o.location = ""; persist(); render(); });
  $$("[data-wt]").forEach(b => b.addEventListener("click", () => {
    const list = Array.isArray(o.workTypes) ? o.workTypes.slice() : [];
    const i = list.indexOf(b.dataset.wt);
    if (i >= 0) list.splice(i, 1); else list.push(b.dataset.wt);
    o.workTypes = list;
    persist(); render();
  }));

  $("wBack")?.addEventListener("click", () => {
    o.wizardStep = Math.max(1, (o.wizardStep || 1) - 1);
    persist(); render();
  });
  $("wNext")?.addEventListener("click", () => {
    const ws = o.wizardStep || 1;
    if (ws === 1) {
      let roles = Array.isArray(o.desiredRoles) ? o.desiredRoles.filter(Boolean) : [];
      const typed = ($("wRole")?.value || "").trim();
      if (typed) {
        const parts = typed.split(/[,/|]+/).map(s => s.trim()).filter(Boolean);
        if (parts.length) roles = parts;
      }
      if (!roles.length) { say(t("pick_role"), 0); return; }
      o.desiredRoles = roles;
      o.desiredRole = roles[0];
      STATE.targetJobs.titles = roles.slice(0, MAX_ROLES);
    }
    if (ws === 2 && !(o.desiredIndustries || []).length) { say(t("pick_industry"), 0); return; }
    if (ws === 3 && !o.experience) { say(t("pick_exp"), 0); return; }
    if (ws === 4 && !(o.japanese >= 1)) { say(t("pick_ja"), 0); return; }
    if (ws === 5 && !o.visaStatus) { say(t("pick_visa"), 0); return; }
    if (ws === 6 && !selectedLocations().length) { say(t("pick_location"), 0); return; }

    if (ws < 6) {
      o.wizardStep = ws + 1;
      persist();
      render();
      window.scrollTo(0, 0);
    } else {
      finalizeWizard();
    }
  });
}

/* ========== DASHBOARD ========== */

/* ========== Next-to-do pointer (all pages) ========== */
function getNextStep() {
  const o = STATE.onboarding || {};
  const hasCV = !!(STATE.cvText || STATE.cvFileMeta);
  const hasRoles = !!(o.desiredRole || (o.desiredRoles && o.desiredRoles.length));
  const hasWizard = !!(o.experience && o.japanese >= 1 && o.visaStatus);
  const jobs = STATE.jobs || [];
  const apps = STATE.applications || {};
  const applied = (apps.applied || []).length;
  const saved = (apps.saved || []).length;
  const lang = STATE.settings?.lang === "jp";

  // Priority order
  if (!hasCV) {
    return {
      id: "upload",
      icon: "📄",
      title: lang ? "次：履歴書をアップロード" : "Next: Upload your resume",
      detail: lang ? "PDFを1回アップロードすると、応募時にすぐ使えます。" : "Upload a PDF once so you can download it when applying.",
      cta: lang ? "アップロード" : "Upload resume",
      view: "landing",
      tool: null
    };
  }
  if (!hasRoles) {
    return {
      id: "roles",
      icon: "🎯",
      title: lang ? "次：希望職種を選ぶ" : "Next: Choose your target roles",
      detail: lang ? "1つ以上の職種を選ぶと求人検索が始まります。" : "Select one or more roles to start job search.",
      cta: lang ? "職種を選ぶ" : "Select roles",
      view: "onboarding",
      tool: null
    };
  }
  if (!hasWizard) {
    return {
      id: "wizard",
      icon: "🧭",
      title: lang ? "次：キャリア目標を完了" : "Next: Finish career target",
      detail: lang ? "経験・日本語・ビザ・勤務地を設定してください。" : "Set experience, Japanese, visa and location.",
      cta: lang ? "続ける" : "Continue",
      view: "onboarding",
      tool: null
    };
  }
  if (applied === 0 && jobs.length === 0) {
    return {
      id: "search",
      icon: "🚀",
      title: lang ? "次：日本の求人サイトを開く" : "Next: Open Japan job boards",
      detail: lang ? "求人サイトタブから外部サイトを開き、各求人の応募手続きを行ってください。" : "Open Japan job boards, find a job, upload your CV.",
      cta: lang ? "求人へ" : "Go to Jobs",
      view: "jobs",
      tool: null,
      jobsTab: "easy"
    };
  }
  if (applied === 0) {
    return {
      id: "apply",
      icon: "✍️",
      title: lang ? "次：1件応募する" : "Next: Prepare one application",
      detail: lang ? "求人カードから応募文を準備し、雇用主のサイトで送信。" : "Prepare an application from a Live job card, then submit it on the employer’s website.",
      cta: lang ? "応募する" : "Prepare application",
      view: "jobs",
      tool: null,
      jobsTab: jobs.length ? "matches" : "easy"
    };
  }
  if (applied > 0 && applied < 5) {
    return {
      id: "more",
      icon: "📈",
      title: lang ? `次：あと${Math.max(1, 5 - applied)}件応募` : `Next: Apply to ${Math.max(1, 5 - applied)} more`,
      detail: lang ? "1日3〜5件の厳選応募が目標。Trackerに記録しましょう。" : "Aim for 3–5 well-matched applications a day. Record each in Tracker.",
      cta: lang ? "求人を続ける" : "Keep applying",
      view: "jobs",
      tool: null,
      jobsTab: "easy"
    };
  }
  return {
    id: "track",
    icon: "🗂",
    title: lang ? "次：応募をフォローアップ" : "Next: Follow up applications",
    detail: lang ? "Trackerで面接・返信を記録し、未返信にフォロー。" : "Check Tracker for interviews and follow up on no-replies.",
    cta: lang ? "Trackerを開く" : "Open Tracker",
    view: "tracker",
    tool: null
  };
}

function renderNextPointer(compact) {
  const n = getNextStep();
  if (!n) return "";
  // Always show a clear "YOUR NEXT STEP" label so a new user knows what to do in <5s
  const label = tx("YOUR NEXT STEP", "次にやること");
  if (compact) {
    return `<div class="next-pointer compact next-engine" data-next-go="${esc(n.view)}" data-next-tab="${esc(n.jobsTab || "")}" data-next-tool="${esc(n.tool || "")}">
      <div class="next-label">${esc(label)}</div>
      <div class="next-row">
        <span class="next-finger">${esc(n.icon || "👉")}</span>
        <span class="next-text"><strong>${esc(n.title.replace(/^Next:\s*/i, "").replace(/^次：/, ""))}</strong></span>
        <button type="button" class="btn primary sm next-cta">${esc(n.cta)}</button>
      </div>
    </div>`;
  }
  return `<div class="next-pointer next-engine" data-next-go="${esc(n.view)}" data-next-tab="${esc(n.jobsTab || "")}" data-next-tool="${esc(n.tool || "")}">
    <div class="next-label">${esc(label)}</div>
    <div class="next-body">
      <div class="next-left">
        <span class="next-finger">${esc(n.icon || "👉")}</span>
        <div>
          <div class="next-title">${esc(n.title.replace(/^Next:\s*/i, "").replace(/^次：/, ""))}</div>
          <div class="next-detail">${esc(n.detail)}</div>
        </div>
      </div>
      <button type="button" class="btn primary next-cta">${esc(n.cta)}</button>
    </div>
  </div>`;
}

function wireNextPointer() {
  $$(".next-pointer, .next-cta").forEach(el => {
    const root = el.classList.contains("next-pointer") ? el : el.closest(".next-pointer");
    if (!root || root._wired) return;
    root._wired = true;
    const go = () => {
      const view = root.dataset.nextGo;
      const tab = root.dataset.nextTab;
      const tool = root.dataset.nextTool;
      if (tab) STATE._jobsTab = tab;
      if (tool) STATE._tool = tool;
      if (view === "landing") {
        setView("landing");
      } else if (view === "onboarding") {
        STATE.onboarding = STATE.onboarding || {};
        if (!STATE.onboarding.step || STATE.onboarding.step < 2) STATE.onboarding.step = 2;
        setView("onboarding");
      } else if (view) {
        setView(view);
      }
    };
    root.addEventListener("click", e => {
      if (e.target.closest(".next-cta") || e.currentTarget.classList.contains("next-pointer")) go();
    });
  });
}


function renderDashboard() {
  const p = STATE.profile || {};
  const s = STATE.scores || {};
  const td = STATE.targetDNA;
  const o = STATE.onboarding || {};

  if (!td && (o.desiredRole || o.desiredIndustry)) {
    try { buildTargetDNA({ dna: STATE.dna, scores: s, missing: p.missing, name: p.name }); } catch (_) {}
  }
  const dna = STATE.targetDNA;

  const match = dna?.targetMatch || s.readiness || 0;
  const ready = s.readiness || s.resume || 0;
  const japan = s.japan || 0;

  const targets = (STATE.targetCompanies || [])
    .map(id => FOREIGNER_FRIENDLY_COMPANIES.find(c => c.id === id))
    .filter(Boolean);

  return `
  ${renderNextPointer(false)}
  <!-- Local resume and role-fit checklist -->
  <div class="card hero" style="margin-top:12px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="step-badge">${tx("Resume & Role Fit", "履歴書・職種適合チェック")}</span>
      <span class="muted" style="font-size:11px">V${APP_VERSION}</span>
    </div>
    ${dna ? `
    <div class="dna-path">
      <div class="dna-current">${t("current")}: ${esc(dna.currentIdentity)}</div>
      <div class="dna-arrow">↓</div>
      <div class="dna-target">${esc(dna.targetIdentity)}</div>
      ${dna.archetype ? `<div class="archetype-badge">${esc(STATE.settings.lang === "jp" ? dna.archetype.jp : dna.archetype.en)}</div>` : ""}
    </div>
    <div class="score-grid">
      <div class="score-card"><div class="score-val">${match}</div><div class="score-lbl">${t("match")} %</div></div>
      <div class="score-card"><div class="score-val">${ready}</div><div class="score-lbl">${t("readiness")} %</div></div>
      <div class="score-card"><div class="score-val">${japan}</div><div class="score-lbl">${t("japan_fit")} %</div></div>
    </div>
    <p class="sub" style="margin-top:8px">${tx("These scores are local rule-based guidance based on your resume text and selected roles. They are not AI results or a prediction of hiring success.", "スコアは履歴書テキストと希望職種に基づく端末内ルールの目安です。AIによる評価や採用成功の予測ではありません。")}</p>
    ${selectedLocations().length ? `<p class="sub" style="margin-top:8px">${t("location_pref")}: <strong>${esc(locationLabel(selectedLocations()))}</strong>${(o.workTypes || []).length ? " · " + esc(workTypeLabel(o.workTypes)) : ""}</p>` : ""}
    ` : `
    <p class="sub" style="margin-top:12px">${tx("Complete the career target wizard to unlock your DNA.", "キャリア目標ウィザードを完了するとDNAが表示されます。")}</p>
    <button type="button" class="btn primary" data-go="onboarding">${tx("Start wizard", "ウィザード開始")}</button>
    `}
  </div>

  <!-- Target Companies -->
  <div class="card" style="margin-top:14px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h3 style="margin:0">${t("target_companies")}</h3>
      <span class="muted" style="font-size:12px">${targets.length} ${t("companies_tracked")}</span>
    </div>
    ${targets.length ? `
      <div class="chip-row" style="margin-top:8px">
        ${targets.map(c => `<span class="chip on" style="cursor:default">${esc(c.name)}</span>`).join("")}
      </div>
      <button type="button" class="btn secondary sm" data-go="jobs" style="margin-top:8px">${tx("Manage in Jobs tab", "求人タブで管理")}</button>
    ` : `
      <p class="sub" style="margin-top:8px">${tx("Add employer research leads from the Jobs → Company Directory tab.", "求人 → 企業ディレクトリから企業候補を追加できます。")}</p>
      <button type="button" class="btn secondary sm" data-go="jobs" style="margin-top:6px">${t("company_directory")}</button>
    `}
  </div>

  <!-- Section 1: YOUR NEXT STEP (always primary) -->
  ${renderNextPointer(false)}

  <!-- Section 2: Application funnel at a glance -->
  <div class="funnel-row" style="margin-top:12px">
    <div class="funnel-cell"><div class="funnel-n">${(STATE.jobs||[]).length}</div><div class="funnel-l">${tx("Found", "発見")}</div></div>
    <div class="funnel-cell"><div class="funnel-n">${(STATE.applications?.saved||[]).length}</div><div class="funnel-l">${tx("Saved", "保存")}</div></div>
    <div class="funnel-cell"><div class="funnel-n">${(STATE.applications?.applied||[]).length}</div><div class="funnel-l">${tx("Applied", "応募")}</div></div>
    <div class="funnel-cell"><div class="funnel-n">${(STATE.applications?.interview||[]).length}</div><div class="funnel-l">${tx("Interview", "面接")}</div></div>
    <div class="funnel-cell"><div class="funnel-n">${(STATE.applications?.offer||[]).length}</div><div class="funnel-l">${tx("Offer", "内定")}</div></div>
  </div>
  <p class="sub" style="margin:6px 0 0;text-align:center">${tx("You submit applications on employer sites. This app only helps you prepare and track.", "応募の送信は雇用主サイトで行います。このアプリは準備と記録を支援します。")}</p>

  <!-- V9.9.0 Smart discovery sections -->
  ${(() => {
    const jobs = STATE.jobs || [];
    const top = [...jobs].sort((a,b) => (b.finalRankScore||0) - (a.finalRankScore||0)).slice(0, 3);
    const easy = jobs.filter(j => (j.easyApplyScore||0) >= 80).slice(0, 3);
    const visa = jobs.filter(j => (j.visaStatus || (j.visa ? "yes" : "unknown")) === "yes").slice(0, 3);
    const cardMini = j => `<div style="padding:8px 0;border-bottom:1px solid var(--bd)"><strong style="font-size:13px">${esc(j.title)}</strong><div class="sub" style="font-size:11px">${esc(j.company)} · Match ${j.matchScore||0}% · Interview ${j.interviewChance||"—"}%</div></div>`;
    if (!jobs.length) return "";
    return `
    <div class="card" style="margin-top:14px">
      <h3 style="margin:0 0 8px;font-size:15px">${tx("Recommended jobs", "おすすめ求人")}</h3>
      ${top.length ? top.map(cardMini).join("") : `<p class="sub">${tx("Run a live search from the Jobs tab.", "求人タブでライブ検索を実行してください。")}</p>`}
      <button type="button" class="btn secondary sm" data-go="jobs" style="margin-top:8px">${tx("See all jobs", "すべての求人を見る")}</button>
    </div>
    <div class="card" style="margin-top:12px">
      <h3 style="margin:0 0 8px;font-size:15px">⚡ ${tx("Easy Apply jobs", "簡単応募の求人")}</h3>
      ${easy.length ? easy.map(cardMini).join("") : `<p class="sub">${tx("No Easy Apply signals in current results. Greenhouse / Lever / Ashby boards often qualify.", "現在の結果に簡単応募シグナルはありません。Greenhouse / Lever / Ashby が多いです。")}</p>`}
      <button type="button" class="btn secondary sm" data-go="jobs" style="margin-top:8px">${tx("Filter Easy Apply", "簡単応募で絞る")}</button>
    </div>
    <div class="card" style="margin-top:12px">
      <h3 style="margin:0 0 8px;font-size:15px">🛂 ${tx("Visa sponsorship signals", "ビザ支援シグナル")}</h3>
      ${visa.length ? visa.map(cardMini).join("") : `<p class="sub">${tx("No explicit visa-sponsorship wording in current feed results. Always confirm with the employer.", "現在のフィードにビザ支援の明記はありません。必ず雇用主に確認してください。")}</p>`}
    </div>`;
  })()}

  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:700;margin-bottom:8px">${tx("Your path", "あなたの流れ")}</div>
    <ol class="flow-steps">
      <li class="${(STATE.cvText || STATE.cvFileMeta) ? "done" : "todo"}"><span class="flow-n">1</span> ${tx("Upload CV", "履歴書アップロード")}</li>
      <li class="${(STATE.onboarding?.desiredRole || (STATE.onboarding?.desiredRoles||[]).length) ? "done" : "todo"}"><span class="flow-n">2</span> ${tx("Select roles", "職種を選ぶ")}</li>
      <li class="${(STATE.onboarding?.experience && STATE.onboarding?.visaStatus) ? "done" : "todo"}"><span class="flow-n">3</span> ${tx("Set target (exp / visa / location)", "目標設定（経験・ビザ・勤務地）")}</li>
      <li class="${((STATE.applications?.applied||[]).length > 0) ? "done" : "todo"}"><span class="flow-n">4</span> ${tx("Prepare application (submit on employer site)", "応募準備（雇用主サイトで送信）")}</li>
      <li class="${((STATE.applications?.applied||[]).length >= 3) ? "done" : "todo"}"><span class="flow-n">5</span> ${tx("Track & follow up", "記録とフォローアップ")}</li>
    </ol>
  </div>

  ${(STATE.cvText || STATE.profile?.skills?.length) ? renderJobRecommendations({ compact: false }) : ""}

  <!-- Primary actions -->
  <h3 style="margin:16px 0 8px">${tx("Go", "進む")}</h3>
  <div class="action-grid">
    <button type="button" class="action-card" data-go="jobs">
      <div class="action-icon">🚀</div>
      <div><div class="action-title">${tx("Find & apply", "求人・応募")}</div><div class="action-sub">${tx("Job boards · Prepare application", "求人サイト · 応募準備")}</div></div>
    </button>
    <button type="button" class="action-card" data-go="tracker">
      <div class="action-icon">🗂</div>
      <div><div class="action-title">${tx("Tracker", "管理")}</div><div class="action-sub">${tx("Applied · Interviews", "応募済 · 面接")}</div></div>
    </button>
    <button type="button" class="action-card" data-go="tools" data-tool="ats">
      <div class="action-icon">📄</div>
      <div><div class="action-title">${t("improve_resume")}</div><div class="action-sub">Keyword check · Rewrite</div></div>
    </button>
  </div>

  <!-- Quick Insights -->
  <div class="card" style="margin-top:14px">
    <h3 style="margin-bottom:4px">${tx("Quick Insights", "クイックインサイト")}</h3>
    <div class="insight-row">
      <span class="insight-icon">✅</span>
      <div><strong>${t("strengths")}</strong><br><span class="muted">${esc((p.strengths || []).slice(0, 2).join(" · ") || "—")}</span></div>
    </div>
    <div class="insight-row">
      <span class="insight-icon">⚠️</span>
      <div><strong>${t("skill_gaps")}</strong><br><span class="muted">${esc((dna?.gaps || p.missing || []).slice(0, 2).join(" · ") || "—")}</span></div>
    </div>
  </div>

  <!-- Opportunity Center -->
  ${dna ? renderOpportunity(dna) : ""}

  <div class="btn-row cols-2" style="margin-top:8px">
    <button type="button" class="btn secondary" data-go="onboarding">${t("edit_target")}</button>
    <button type="button" class="btn secondary" data-go="tracker">${tx("Tracker", "管理")}</button>
  </div>
  `;
}

function nextActionText() {
  const o = STATE.onboarding || {};
  const s = STATE.scores || {};
  if ((s.resume || 0) < 55) return tx("Use the resume keyword check", "履歴書のキーワード照合を確認");
  if ((o.japanese || 0) < 3) return tx("Plan Japanese study toward N3", "日本語N3に向けた学習計画");
  if (!(STATE.targetCompanies || []).length) return tx("Add 3 target companies from the directory", "企業ディレクトリから3社追加");
  if (!(STATE.jobs || []).length) return tx("Search jobs on Japan boards", "日本の求人ボードで検索");
  return tx("Apply to top 3 matched roles this week", "今週マッチ上位3件に応募");
}

function renderOpportunity(dna) {
  const tab = STATE._oppTab || "immediate";
  const roles = dna.roles || {};
  const tabs = [
    ["immediate", t("immediate"), roles.immediate],
    ["growth", t("growth"), roles.growth],
    ["stretch", t("stretch"), roles.stretch],
    ["avoid", t("avoid"), roles.avoid]
  ];
  const active = tabs.find(x => x[0] === tab) || tabs[0];
  return `
  <div class="card" style="margin-top:14px">
    <h3>${tx("Opportunity Center", "オポチュニティセンター")}</h3>
    <div class="tabs">
      ${tabs.map(([id, label]) =>
        `<button type="button" class="tab ${id === tab ? "on" : ""}" data-opp="${id}">${label}</button>`
      ).join("")}
    </div>
    <div class="chip-row">
      ${(active[2] || []).map(r => `<span class="chip on" style="cursor:default">${esc(r)}</span>`).join("") || `<span class="muted">${tx("None", "なし")}</span>`}
    </div>
    ${dna.timeToTransition ? `<p class="sub" style="margin-top:8px">${tx("Expected transition", "移行目安")}: <strong>${esc(dna.timeToTransition)}</strong></p>` : ""}
    ${dna.learning?.length ? `<p class="sub">${tx("Learn", "学習")}: ${esc(dna.learning.slice(0, 2).join(" · "))}</p>` : ""}
  </div>`;
}

/* ========== RENDER ORCHESTRATOR ========== */

/* ---------- Resume Results (post-upload, wizard optional) ---------- */
function renderResumeResults() {
  const p = STATE.profile || {};
  const s = STATE.scores || {};
  const skills = (p.skills || []).slice(0, 12);
  const strengths = (p.strengths || []).slice(0, 4);
  const yrs = p.yrs || 0;
  const jlpt = p.jaLabel || p.jlpt || (STATE.onboarding?.japanese ? (JA_LABELS[STATE.onboarding.japanese] || "") : "");
  const topRole = (buildJobRecommendations().high || [])[0] || STATE.onboarding?.desiredRole || "";
  return `
  <div class="card hero" style="padding:18px 16px;margin-top:8px">
    <div class="step-badge">${tx("RESUME RESULTS", "履歴書分析結果")}</div>
    <h1 class="hero-title" style="font-size:22px;margin:6px 0 4px">${tx("Your profile is ready", "プロフィール準備完了")}</h1>
    <p class="sub" style="margin:0">${tx("Built from your resume only. Next: confirm 3 target roles, then review your Top 10 picks — quality over quantity.", "履歴書のみに基づきます。条件設定なしで、下の職種から日本の求人サイトで応募できます。")}</p>
  </div>

  <div class="card" style="margin-top:12px">
    <div style="font-size:13px;font-weight:800;margin-bottom:8px">📊 ${tx("Analysis summary", "分析サマリー")}</div>
    <div class="score-grid" style="margin-bottom:8px">
      <div class="score-card"><div class="score-val" style="font-size:18px">${yrs ? yrs + (yrs >= 30 ? "+" : "") : "—"}</div><div class="score-lbl">${tx("Years exp.", "経験年数")}</div></div>
      <div class="score-card"><div class="score-val" style="font-size:18px">${esc(jlpt || "—")}</div><div class="score-lbl">${tx("Japanese", "日本語")}</div></div>
      <div class="score-card"><div class="score-val" style="font-size:18px">${s.resume || "—"}</div><div class="score-lbl">${tx("Resume score", "履歴書スコア")}</div></div>
    </div>
    ${p.name ? `<p class="sub" style="margin:0 0 6px"><strong>${tx("Name", "氏名")}:</strong> ${esc(p.name)}</p>` : ""}
    ${skills.length ? `<div style="margin-top:6px"><div class="sub" style="font-weight:700;margin-bottom:4px">${tx("Top skills", "主なスキル")}</div><div class="chip-row">${skills.map(x => `<span class="chip" style="cursor:default">${esc(x)}</span>`).join("")}</div></div>` : ""}
    ${strengths.length ? `<div style="margin-top:8px"><div class="sub" style="font-weight:700;margin-bottom:4px">${tx("Strengths", "強み")}</div><div class="chip-row">${strengths.map(x => `<span class="chip" style="cursor:default">${esc(x)}</span>`).join("")}</div></div>` : ""}
  </div>

  ${renderJobRecommendations({ compact: false })}

  <div class="card accent" style="margin-top:12px">
    <div style="font-size:14px;font-weight:800">🚀 ${tx("Apply online now", "今すぐオンライン応募")}</div>
    <p class="sub" style="margin:4px 0 10px">${tx(
      topRole
        ? `Top match from your resume: “${topRole}”. Search live feeds or open Japan job boards with this role pre-filled.`
        : "Search live feeds or open Japan job boards using roles recommended from your resume.",
      topRole
        ? `履歴書からの最有力候補：「${topRole}」。ライブフィード検索、またはこの職種で日本の求人サイトを開きます。`
        : "履歴書のおすすめ職種でライブフィード検索、または日本の求人サイトを開きます。"
    )}</p>
    <button type="button" class="btn primary btn-lg" id="btnSearchFromResume" style="width:100%;margin-bottom:8px">
      🔎 ${tx("See matching jobs now", "マッチする求人を見る")}
    </button>
    <div class="chip-row" style="margin-bottom:8px">${boardSearchLinks(topRole || "jobs in Japan")}</div>
    <p class="sub" style="margin:0;font-size:11px">${tx("Board links open real searchable listings. You apply on those sites.", "求人サイトのリンクは実際の検索結果を開きます。応募は各サイトで行います。")}</p>
  </div>

  <div class="btn-row" style="margin-top:12px">
    <button type="button" class="btn secondary" id="btnRefineWizard" style="width:100%">
      🧭 ${tx("Refine with career target (optional)", "キャリア目標で絞り込み（任意）")}
    </button>
    <button type="button" class="btn ghost" id="btnResumeToDash" style="width:100%">
      ${tx("Go to Home", "ホームへ")}
    </button>
  </div>
  <p class="honesty" style="margin-top:12px">${tx("FindJob Now prepares notes and tracks applications. You submit applications yourself on employer websites.", "FindJob Nowは応募文の準備と記録を支援します。応募の送信は雇用主のサイトでご自身が行います。")}</p>
  `;
}

function wireResumeResults() {
  $("btnSearchFromResume")?.addEventListener("click", () => {
    const rec = buildJobRecommendations();
    const topRole = (rec.high && rec.high[0]) || STATE.onboarding?.desiredRole || "jobs in Japan";
    STATE.onboarding = STATE.onboarding || {};
    STATE.onboarding.desiredRole = topRole;
    STATE.targetJobs = STATE.targetJobs || { titles: [], careerGoal: "" };
    STATE.targetJobs.titles = [topRole];
    STATE._jobsTab = "matches";
    setView("jobs");
    // Kick off live search after navigation paints
    setTimeout(() => { try { searchLiveJobs(); } catch (_) {} }, 50);
  });
  $("btnRefineWizard")?.addEventListener("click", () => {
    STATE.onboarding = STATE.onboarding || {};
    STATE.onboarding.step = 2;
    STATE.onboarding.wizardStep = STATE.onboarding.wizardStep || 1;
    setView("onboarding");
  });
  $("btnResumeToDash")?.addEventListener("click", () => setView("dashboard"));
}

function render() {
  SEEN_LINKS = new Set();
  const main = $("main");
  if (!main) return;
  const v = STATE.view || "landing";
  const nav = $("bottomNav");
  const progress = $("progressWrap");

  $("btnEn")?.classList.toggle("active", STATE.settings.lang !== "jp");
  const backButton = $("btnBack");
  if (backButton) {
    backButton.classList.toggle("hidden", !["jobs", "tools", "tracker", "onboarding", "resume-results", "fastpath"].includes(v));
    backButton.setAttribute("aria-label", STATE.settings.lang === "jp" ? "戻る" : "Back");
    backButton.title = STATE.settings.lang === "jp" ? "戻る" : "Back";
  }
  $("btnJp")?.classList.toggle("active", STATE.settings.lang === "jp");
  const pl = $("privacyLine");
  if (pl) pl.textContent = STATE.settings.lang === "jp" ? "🔒 アカウント不要 · 履歴書はこの端末内に保存" : "🔒 No account · CV stored on this device";

  if (v === "landing" || (v === "onboarding" && STATE.onboarding?.step === 1 && !STATE.profile && !STATE.cvText)) {
    main.innerHTML = renderLanding();
    if (nav) nav.style.display = "none";
    document.body.classList.add("no-nav");
    if (progress) progress.classList.add("hidden");
    wireLanding();
  } else if (v === "fastpath") {
    main.innerHTML = renderFastPath();
    if (nav) nav.style.display = "none";
    document.body.classList.add("no-nav");
    if (progress) progress.classList.add("hidden");
  } else if (v === "onboarding") {
    try { v22ApplyIndustrySuggestion(); } catch (_) {}
    main.innerHTML = renderOnboarding();
    if (nav) nav.style.display = "none";
    document.body.classList.add("no-nav");
    if (progress) {
      progress.classList.remove("hidden");
      const ws = STATE.onboarding?.wizardStep || 1;
      if ($("stepLabel")) $("stepLabel").textContent = `Step ${ws} of 6`;
      if ($("stepName")) $("stepName").textContent = t("step_target");
      if ($("progressFill")) $("progressFill").style.width = Math.round((ws / 6) * 100) + "%";
    }
    wireOnboarding();
  } else if (v === "resume-results") {
    if (nav) nav.style.display = "";
    document.body.classList.remove("no-nav");
    if (progress) progress.classList.add("hidden");
    main.innerHTML = renderResumeResults();
    wireResumeResults();
    wireCommon();
    wireNextPointer();
  } else {
    if (nav) nav.style.display = "";
    document.body.classList.remove("no-nav");
    if (progress) progress.classList.add("hidden");
    if (v === "dashboard") main.innerHTML = renderDashboard();
    else if (v === "jobs") { main.innerHTML = renderJobs(); wireJobs(); }
    else if (v === "tools") { main.innerHTML = renderTools(); wireTools(); if (STATE._tool) { const p = $("toolPanel"); if (p) { p.classList.remove("hidden"); p.innerHTML = renderToolPanel(STATE._tool); wireToolPanel(STATE._tool); } } }
    else if (v === "tracker") { main.innerHTML = renderTracker(); wireTracker(); }
    else main.innerHTML = renderDashboard();
    wireCommon();
    wireNextPointer();
  }

  try { wireV22(); } catch (e) { console.error("wireV22", e); }
  $$("#bottomNav button").forEach(b => {
    b.classList.toggle("active", b.dataset.view === v);
  });
  const foot = $("appFooter");
  if (foot) {
    foot.innerHTML = `<div>© 2026 Rafat Kotaki. All rights reserved.</div><div>FindJob Now · v${APP_VERSION}</div>`;
  }
}

function wireCommon() {
  $$("[data-go]").forEach(el => {
    el.addEventListener("click", () => {
      const go = el.dataset.go;
      if (el.dataset.tool) STATE._tool = el.dataset.tool;
      if (go === "onboarding") {
        STATE.onboarding.step = 2;
        STATE.onboarding.wizardStep = STATE.onboarding.wizardStep || 1;
      }
      if (go === "jobs") STATE._jobsTab = STATE._jobsTab || "easy";
      setView(go);
    });
  });
  $$("[data-opp]").forEach(b => {
    b.addEventListener("click", () => {
      STATE._oppTab = b.dataset.opp;
      render();
    });
  });
}

function wireChrome() {
  if (!window.__fjTrack) {
    window.__fjTrack = true;
    document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[data-track-link],a[data-src-open]"); if (a && a.href) { markOpened(a.href); STATE.jobsViewed = (STATE.jobsViewed || 0) + 1; persist(); } }, true);
  }
  $("btnBack")?.addEventListener("click", () => {
    if (STATE.view === "fastpath") { $("fpBack")?.click(); return; }
    if (STATE.view === "onboarding") {
      const step = STATE.onboarding?.wizardStep || 1;
      if (step > 1) STATE.onboarding.wizardStep = step - 1;
      else STATE.view = "dashboard";
      persist(); render(); window.scrollTo(0, 0);
      return;
    }
    if (STATE.view !== "dashboard" && STATE.view !== "landing") setView("dashboard");
    else setView("jobs");
  });
  $("btnEn")?.addEventListener("click", () => setLang("en"));
  $("btnJp")?.addEventListener("click", () => setLang("jp"));
  $("btnRestart")?.addEventListener("click", () => {
    if (confirm(tx("Start over? Your local data will be cleared.", "最初からやり直しますか？ローカルデータは消去されます。"))) startOver();
  });
  $("btnBackup")?.addEventListener("click", downloadBackup);
  $("logoHome")?.addEventListener("click", () => setView(STATE.profile || STATE.cvText || STATE.onboarding?.desiredRole ? "dashboard" : "landing"));
  $$("#bottomNav button").forEach(b => {
    b.addEventListener("click", () => setView(b.dataset.view));
  });
  let restoreInput = $("restoreFile");
  if (!restoreInput) {
    restoreInput = document.createElement("input");
    restoreInput.type = "file";
    restoreInput.id = "restoreFile";
    restoreInput.accept = "application/json";
    restoreInput.className = "hidden";
    document.body.appendChild(restoreInput);
  }
  restoreInput.addEventListener("change", e => {
    const f = e.target.files?.[0];
    if (f) restoreBackup(f);
    e.target.value = "";
  });
  let pressTimer;
  $("btnBackup")?.addEventListener("touchstart", () => {
    pressTimer = setTimeout(() => $("restoreFile")?.click(), 800);
  });
  $("btnBackup")?.addEventListener("touchend", () => clearTimeout(pressTimer));
}

/* ========== INIT ========== */
function init() {
  document.documentElement.lang = STATE.settings.lang === "jp" ? "ja" : "en";
  wireChrome();

  try {
    const params = new URLSearchParams(location.search);
    const tool = params.get("tool");
    if (tool) { STATE.view = "tools"; STATE._tool = tool; }
  } catch (_) {}

  if (STATE.onboarding?.step === 2 && STATE.onboarding?.wizardStep < 6 && !STATE.targetDNA) {
    if (STATE.view !== "tools" && STATE.view !== "tracker") {
      STATE.view = "onboarding";
    }
  }

  if ("serviceWorker" in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || refreshing) return;
      const accept = window.confirm(tx(
        "A new FindJob Now version is ready. Reload this page now?",
        "FindJob Nowの新しいバージョンが利用できます。今すぐページを再読み込みしますか？"
      ));
      if (accept) {
        refreshing = true;
        location.reload();
      } else {
        say(tx("Update ready. Reload this page when convenient.", "更新準備完了。都合のよいときに再読み込みしてください。"), 1);
      }
    });
    navigator.serviceWorker.register("./sw.js").then(reg => reg.update()).catch(() => {});
  }

  migrateLegacyResumeToIndexedDB().catch(() => {});
  render();
}

document.addEventListener("DOMContentLoaded", init);
