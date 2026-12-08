/* ============================================================
   Helm, an AI CEO for first-time founders.
   Single-page app. All state lives in localStorage.
   AI layer: pollinations.ai text API (free, keyless) with a
   deterministic local engine underneath every feature, so the
   product works even with the network down.
   ============================================================ */

"use strict";

/* ---------- product config (name swap lives here) ---------- */
const CONFIG = {
  NAME: "Founder Zero",
  TAGLINE: "your AI CEO",
  FOOTER: "a chief executive for founders who are just starting. Built for Dev Winter of Creativity.",
  AI_ENDPOINT: "https://text.pollinations.ai/",
  AI_MODEL: "openai",
  AI_TIMEOUT_MS: 45000
};

/* ---------- state ---------- */
const STORE_KEY = "helm.state.v2";

const state = {
  grill: null,          // {qs:[{q,a,verdict,score}]}
  profile: null,        // venture briefing
  chat: [],             // {role: 'you'|'ceo', text}
  deck: null,           // {slides:[{kicker,title,bullets[]}], generatedAt, ai}
  plan: null,           // {goal, weeks:[{title,focus,tasks[]}], metric, ai}
  runway: null          // last runway inputs
};

function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  if (typeof fzScheduleSync === "function") fzScheduleSync();
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (s && typeof s === "object") Object.assign(state, s);
  } catch (e) {}
}

/* ---------- helpers ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

function esc(s) {
  return String(s == null ? "" : s);
}

/* light markdown for chat/notes: **bold**, ### heads, - lists. Escapes HTML first. */
function mdLite(text) {
  let h = esc(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  h = h.replace(/^####?\s+(.+)$/gm, "<h4>$1</h4>");
  h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  h = h.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  return h;
}

function fmtINR(n) {
  n = Math.round(Number(n) || 0);
  return "₹" + n.toLocaleString("en-IN");
}

function profileBlock() {
  const p = state.profile;
  if (!p) return "The founder has not given a briefing yet. Ask one sharp question at a time to learn the venture.";
  return [
    "VENTURE BRIEFING",
    "Name: " + esc(p.name),
    "One-liner: " + esc(p.oneliner),
    "Problem: " + esc(p.problem),
    "Customer who pays: " + esc(p.customer),
    "Stage: " + esc(p.stage),
    "Hours per week available: " + esc(p.hours),
    "Monthly budget (INR): " + esc(p.budget),
    "Savings available to burn (INR): " + esc(p.savings),
    "Biggest worry: " + esc(p.worry)
  ].join("\n");
}

function ceoSystem(extra) {
  return [
    "You are " + CONFIG.NAME + ", a calm, seasoned chief executive advising a first-time founder one-on-one.",
    "Style: direct, specific, warm but unsentimental. Short sentences. No fluff, no hype, no emojis.",
    "Always be concrete: name exact actions, numbers, days, and order of operations.",
    "Never mention that you are an AI model or a language model. You are the founder's CEO.",
    "The founder is a student builder in India; budgets are in INR and small.",
    "",
    profileBlock(),
    extra ? "\n" + extra : ""
  ].join("\n");
}

/* ---------- AI layer ---------- */
async function aiPollinations(messages) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CONFIG.AI_TIMEOUT_MS);
  try {
    const res = await fetch(CONFIG.AI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messages, model: CONFIG.AI_MODEL }),
      signal: ctrl.signal
    });
    if (!res.ok) {
      let body = ""; try { body = await res.text(); } catch (e) {}
      const w = /wait\s+(\d+)\s+seconds?/i.exec(body);
      if ((res.status === 402 || res.status === 429) && w && Number(w[1]) <= 50 && !messages.__retried) {
        await new Promise(r => setTimeout(r, (Number(w[1]) + 1) * 1000));
        messages.__retried = true;
        clearTimeout(timer);
        return aiPollinations(messages);
      }
      throw new Error("AI HTTP " + res.status);
    }
    const text = await res.text();
    if (!text || !text.trim()) throw new Error("AI empty reply");
    return text.trim();
  } finally {
    clearTimeout(timer);
  }
}


/* ---------- optional backend (Cloudflare Pages Functions) ----------
   Everything here is best effort. If /api is missing or has no keys, the app
   behaves exactly as before: Pollinations first, then the local engine. */
const FZ_API = { ai: false, sync: false, ready: null };
FZ_API.ready = (async () => {
  try {
    if (!/^https?:$/.test(location.protocol)) return;
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch("/api/health", { cache: "no-store", signal: ctrl.signal }); clearTimeout(t);
    if (!res.ok) return;
    const j = await res.json();
    FZ_API.ai = !!(j && j.ok && j.ai); FZ_API.sync = !!(j && j.ok && j.sync);
  } catch (e) {}
})();
function fzClientId() {
  let id = null;
  try { id = localStorage.getItem("fz.cid"); } catch (e) {}
  if (!id || !/^[a-z0-9]{20,40}$/.test(id)) {
    const a = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256);
    id = Array.from(a).map(b => b.toString(36).padStart(2, "0")).join("").slice(0, 28);
    try { localStorage.setItem("fz.cid", id); } catch (e) {}
  }
  return id;
}
async function fzApiAI(messages) {
  await FZ_API.ready;
  if (!FZ_API.ai) throw new Error("no backend ai");
  const clean = messages.map(m => ({ role: m.role === "assistant" || m.role === "system" ? m.role : "user", content: String(m.content || "") }));
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 16000);
  try {
    const res = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: clean }), signal: ctrl.signal });
    if (!res.ok) { if (res.status === 503 || res.status === 403) FZ_API.ai = false; throw new Error("backend ai " + res.status); }
    const text = await res.text();
    if (!text || !text.trim()) throw new Error("backend empty");
    return text.trim();
  } finally { clearTimeout(t); }
}
async function aiRaw(messages) {
  try { return await fzApiAI(messages); } catch (e) { /* fall through to the free public endpoint */ }
  return aiPollinations(messages);
}
let fzSyncTimer = null;
function fzScheduleSync() {
  if (!FZ_API.sync) return;
  clearTimeout(fzSyncTimer);
  fzSyncTimer = setTimeout(fzSyncNow, 2500);
}
async function fzSyncNow() {
  if (!FZ_API.sync) return false;
  try {
    const res = await fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: fzClientId(), data: state }) });
    return res.ok;
  } catch (e) { return false; }
}
async function fzRestore(code) {
  await FZ_API.ready;
  if (!FZ_API.sync) return "Cloud backup is not available right now.";
  code = String(code || "").trim().toLowerCase();
  if (!/^[a-z0-9]{20,40}$/.test(code)) return "That code does not look right.";
  try {
    const res = await fetch("/api/state?id=" + encodeURIComponent(code), { cache: "no-store" });
    if (res.status === 404) return "No backup found for that code.";
    if (!res.ok) return "Could not restore. Try again in a minute.";
    const j = await res.json();
    if (!j || !j.data || typeof j.data !== "object") return "That backup is empty.";
    localStorage.setItem(STORE_KEY, JSON.stringify(j.data));
    try { localStorage.setItem("fz.cid", code); } catch (e) {}
    location.reload();
    return "Restored.";
  } catch (e) { return "Could not restore. Check your connection."; }
}
window.FZ_API = FZ_API; window.fzClientId = fzClientId; window.fzSyncNow = fzSyncNow; window.fzRestore = fzRestore;

/* Ask for strict JSON; parse leniently. Throws on failure. */
async function aiJSON(messages) {
  const wrapped = messages.concat([{
    role: "user",
    content: "Reply with ONLY the JSON object. No markdown fences, no commentary, no trailing text."
  }]);
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await aiRaw(wrapped);
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1 || end <= start) throw new Error("AI did not return JSON");
      return JSON.parse(text.slice(start, end + 1));
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

/* ---------- views / router ---------- */
function showView(name) {
  $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + name));
  $$(".tab").forEach(t => { const on = t.dataset.view === name; t.classList.toggle("active", on); if (on && t.scrollIntoView) { try { t.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {} } });
  try { history.replaceState(null, "", "#" + name); } catch (e) {}
  window.scrollTo({ top: 0 });
}

function initRouter() {
  $("#tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (btn) showView(btn.dataset.view);
  });
  const hash = (location.hash || "").replace("#", "");
  showView(hash && document.getElementById("view-" + hash) ? hash : "venture");
  window.addEventListener("hashchange", () => { const h = (location.hash || "").replace("#", ""); const v = h && document.getElementById("view-" + h); if (v && !v.classList.contains("active")) showView(h); });
  if (hash) setTimeout(() => { if (document.getElementById("view-" + hash) && !document.getElementById("view-" + hash).classList.contains("active")) showView(hash); }, 60);
}

/* ---------- brand ---------- */
function applyBrand() {
  document.title = CONFIG.NAME + ", " + (CONFIG.TAGLINE === "your AI CEO" ? "Your AI CEO" : CONFIG.TAGLINE);
  $("#brandName").textContent = CONFIG.NAME;
  $("#brandSub").textContent = CONFIG.TAGLINE;
  const fl = $("#footerLine"); if (fl) fl.textContent = CONFIG.NAME + ". " + CONFIG.FOOTER;
}

/* ---------- venture intake ---------- */
const SAMPLE_VENTURE = {
  name: "HostelEats",
  oneliner: "Late-night tiffin delivery for hostel students, cooked by home chefs in the same neighbourhood.",
  problem: "Hostel mess food shuts by 9 PM. Students studying late or gaming end up ordering expensive fast food or sleeping hungry. Existing delivery apps have high minimums and 45-minute waits at midnight.",
  customer: "Students in private hostels and PGs, aged 18-24, who spend Rs 60-120 on a late-night meal 3-4 times a week.",
  stage: "idea",
  hours: "15",
  budget: "2000",
  savings: "15000",
  worry: "Home chefs may not stay consistent, and I am one person doing deliveries, tech and sales."
};

function initIntake() {
  const form = $("#intakeForm");
  if (state.profile) {
    Object.keys(state.profile).forEach(k => {
      if (form.elements[k]) form.elements[k].value = state.profile[k];
    });
  }
  renderProfileSummary();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = {};
    ["name","oneliner","problem","customer","stage","hours","budget","savings","worry"].forEach(k => {
      p[k] = (form.elements[k].value || "").trim();
    });
    state.profile = p;
    saveState();
    renderProgress();
    toast("Briefing saved. Your CEO is briefed.");
    renderProfileSummary();
    renderVentureChip();
    const btn = form.querySelector("button[type=submit]");
    btn.textContent = "Briefing saved";
    setTimeout(() => { btn.textContent = "Save briefing"; }, 1600);
  });
  $("#sampleBtn").addEventListener("click", () => {
    Object.keys(SAMPLE_VENTURE).forEach(k => { form.elements[k].value = SAMPLE_VENTURE[k]; });
    form.requestSubmit();
  });
}

function renderProfileSummary() {
  const p = state.profile;
  const n = $("#profileSummary");
  if (!p || !p.name) { n.textContent = ""; return; }
  n.textContent = "Briefing active: " + p.name + " (" + p.stage + "). The Boardroom, Deck, Stress Test, Runway and Plan are all tuned to " + p.name + ".";
}

function renderVentureChip() {
  const chip = $("#ventureChip");
  chip.textContent = state.profile && state.profile.name ? "Venture: " + state.profile.name : "";
}

/* ---------- boardroom ---------- */
function renderChat() {
  const log = $("#chatLog");
  log.innerHTML = "";
  if (!state.chat.length) {
    log.appendChild(el("div", "chat-empty",
      "The room is yours. Bring a decision, a doubt, or a disaster."));
    return;
  }
  state.chat.forEach(m => log.appendChild(chatNode(m.role, m.text)));
  log.scrollTop = log.scrollHeight;
}

function chatNode(role, text) {
  const wrap = el("div", "chat-msg " + role);
  wrap.appendChild(el("div", "chat-who", role === "ceo" ? CONFIG.NAME + " · CEO" : "You"));
  const body = el("div", "chat-body");
  if (role === "ceo") body.innerHTML = mdLite(text);
  else body.textContent = text;
  wrap.appendChild(body);
  return wrap;
}

function localCeoReply(q) {
  const p = state.profile || {};
  const name = p.name || "this venture";
  const lower = q.toLowerCase();
  if (lower.includes("customer") || lower.includes("first ten")) {
    return "Here is how " + name + " gets its first ten customers.\n\n1. Pick the single densest pocket of your customer, one hostel, one class, one community. Ten people you can physically reach this week.\n2. Offer the thing manually before you build for it. Concierge first, software second.\n3. Charge from customer one. Free users tell you what you want to hear; paying ones tell you the truth.\n4. After each sale, ask who else has this problem. Ten becomes twenty through referrals, not marketing.\n\nThis week: list 20 names, message 10, deliver to 3 by hand.";
  }
  if (lower.includes("week")) {
    return "Your week, concretely.\n\nMon–Tue: talk to five people with the problem. Write down their exact words.\nWed: pick the one pain that came up twice. That is your wedge.\nThu–Fri: deliver the smallest possible fix to two of them, by hand if needed.\nSat: ask both to pay something, anything.\nSun: one hour of review. Keep what moved, cut what did not.\n\nThe schedule is light on building on purpose. At this stage your job is learning, not shipping.";
  }
  if (lower.includes("money") || lower.includes("ends meet")) {
    return "Money, specifically.\n\n1. Fix your personal burn first, know the exact monthly number. You cannot extend a runway you have not measured. Use the Runway page.\n2. Keep venture spend under your monthly budget line. Zero-rupee tools only; the Arsenal page has every one you need.\n3. Sell before you build. One paying customer this month changes your runway more than any cost cut.\n4. If savings cover under three months of burn, take one small paid side gig rather than touching venture time with anxiety.\n\nSurvival is a strategy. Everything else waits.";
  }
  return "Understood. My read, briefly.\n\n1. Decide what this changes. If it does not change what you do this week, park it.\n2. Most early problems are distribution problems in disguise, reach more of the right people before changing the product.\n3. Write the decision down with a date. Revisit in seven days, not every hour.\n\nIf you want this worked through properly, tell me the specific decision in front of you and I will walk the options.";
}

async function sendChat(q) {
  q = q.trim();
  if (!q) return;
  state.chat.push({ role: "you", text: q });
  saveState();
  renderChat();

  const log = $("#chatLog");
  const typing = chatNode("ceo", "thinking…");
  typing.querySelector(".chat-body").classList.add("typing");
  log.appendChild(typing);
  log.scrollTop = log.scrollHeight;

  let reply;
  try {
    const msgs = [{ role: "system", content: ceoSystem() }]
      .concat(state.chat.slice(-10).map(m => ({ role: m.role === "ceo" ? "assistant" : "user", content: m.text })));
    reply = await aiRaw(msgs);
  } catch (e) {
    reply = localCeoReply(q);
  }
  state.chat.push({ role: "ceo", text: reply });
  saveState();
  renderChat();
  renderProgress();
}

function initBoardroom() {
  renderChat();
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("#chatInput");
    sendChat(inp.value);
    inp.value = "";
  });
  $("#quickRow").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (chip) sendChat(chip.dataset.q);
  });
}

/* ---------- pitch deck ---------- */
const DECK_KICKERS = ["Problem","Solution","Product","Market","Business model","Go-to-market","Competition","Roadmap","Team","The ask"];

function localDeck() {
  const p = state.profile || {};
  const name = p.name || "This venture";
  const one = p.oneliner || "a new venture";
  const cust = p.customer || "its first customers";
  const prob = p.problem || "a real, recurring pain that nobody has fixed well";
  const slides = [
      { kicker: "Problem", title: prob.length > 90 ? prob.slice(0, 87) + "…" : prob,
        bullets: [
          prob,
          "It happens often, and the current workarounds cost time, money, or both.",
          "Nobody owns this problem yet. It is solved with hacks, not products."
        ] },
      { kicker: "Solution", title: one,
        bullets: [
          one,
          "Built specifically for " + cust + ", not adapted from a generic tool.",
          "Works the moment it is picked up, no setup, no training, no waiting."
        ] },
      { kicker: "Product", title: "What " + name + " does today",
        bullets: [
          "Core flow: from the customer's pain to relief in under five minutes.",
          "Deliberately narrow, one job, done completely.",
          "Every feature exists because a real user asked for it."
        ] },
      { kicker: "Market", title: "A wedge into a large market",
        bullets: [
          "Beachhead: " + cust + ", dense, reachable, and underserved.",
          "Bottom-up math: reachable customers × price they already pay for workarounds.",
          "The wedge expands naturally into adjacent segments with the same pain."
        ] },
      { kicker: "Business model", title: "Simple, honest revenue",
        bullets: [
          "Charge the person who feels the pain, per use or per month.",
          "Priced below the cost of the current workaround.",
          "Margins improve with volume; no expensive inventory or licenses."
        ] },
      { kicker: "Go-to-market", title: "Manual first, scalable second",
        bullets: [
          "First ten customers: found by hand, served personally.",
          "Referrals built into the product, every happy user recruits the next.",
          "Community-led growth where " + cust + " already gather."
        ] },
      { kicker: "Competition", title: "The real competitor is the workaround",
        bullets: [
          "Status quo: spreadsheets, WhatsApp groups, and doing without.",
          "Existing tools are too broad, too expensive, or not built for this user.",
          name + " wins on focus: it is the only option built exactly for this pain."
        ] },
      { kicker: "Roadmap", title: "Ninety days, three milestones",
        bullets: [
          "Days 1–30: ten paying users from the beachhead segment.",
          "Days 31–60: repeat usage proven, retention over downloads.",
          "Days 61–90: a second segment, reached through referrals from the first."
        ] },
      { kicker: "Team", title: "Small, fast, and close to the customer",
        bullets: [
          "Founder-led: the person building it feels the problem personally.",
          "Skills covered in-house: product, build, and direct sales.",
          "Advisors and community fill the gaps until hiring makes sense."
        ] },
      { kicker: "The ask", title: "What we need next",
        bullets: [
          "Introductions to people inside the beachhead segment.",
          "Feedback from operators who have scaled a similar motion.",
          "A small pre-seed cheque to extend the runway past the first hundred customers."
        ] }
  ];
  const NOTES = [
    "Open with the pain. Say who feels it and how often before you say anything about yourself.",
    "One sentence, then stop. Resist listing features here; the product slide does that.",
    "Demo the core flow live if you can. A working minute beats ten slides.",
    "Investors trust bottom-up numbers. Know your reachable count and what they pay today.",
    "Say the price out loud. Founders who dodge the number lose the room.",
    "Name the physical or digital places you will find the first ten. Specifics win.",
    "Never say 'we have no competition'. It signals you have not looked.",
    "Each milestone is provable. Dates plus numbers, nothing else.",
    "Why you, why now. Personal proximity to the problem is the moat at this stage.",
    "End with the ask, then silence. Let them speak first."
  ];
  slides.forEach((s, i) => { s.note = NOTES[i]; });
  return { generatedAt: Date.now(), ai: false, slides: slides };
}

async function generateDeck(statusEl) {
  const p = state.profile;
  if (!p || !p.name) {
    statusEl.textContent = "Save a venture briefing first, the deck is written from it.";
    return;
  }
  statusEl.innerHTML = "<span class='spinner'></span>Writing your deck…";
  let deck = null;
  try {
    const data = await aiJSON([
      { role: "system", content: ceoSystem("You write investor pitch decks. Crisp, honest, specific. No hype words like 'revolutionary' or 'cutting-edge'. Numbers and concrete nouns.") },
      { role: "user", content:
        "Write a 10-slide investor pitch deck for this venture, using the briefing.\n" +
        "Return JSON exactly of the form: {\"slides\":[{\"kicker\":string,\"title\":string,\"bullets\":[string,string,string],\"stats\":[{\"value\":string,\"label\":string}],\"note\":string}]} with exactly 10 slides, in this order of kickers: " + DECK_KICKERS.join(", ") + ".\n" +
        "Each slide: title under 12 words, 3 or 4 bullets under 20 words each, specific to this venture (use its real name, customer, and numbers from the briefing). stats: for the Market, Business model and The ask slides only, give exactly 3 big figures (value is short like '4B', '12%', 'Rs 40L', label under 8 words); for every other slide use an empty array. Never invent precise statistics: use rounded estimates the founder can defend. note: one sentence of speaker advice for delivering that slide. No placeholders, no generic filler."
      }
    ]);
    if (data && Array.isArray(data.slides) && data.slides.length >= 8) {
      deck = { generatedAt: Date.now(), ai: true, slides: data.slides.slice(0, 12).map(s => ({
        kicker: esc(s.kicker || "").slice(0, 40),
        title: esc(s.title || "").slice(0, 140),
        bullets: (Array.isArray(s.bullets) ? s.bullets : []).map(b => esc(b).slice(0, 220)).filter(Boolean).slice(0, 5),
        stats: (Array.isArray(s.stats) ? s.stats : []).filter(x => x && /\d/.test(String(x.value)) && String(x.value).trim().length >= 2 && String(x.label || "").trim().length >= 3).slice(0, 3).map(x => ({ value: esc(x.value).slice(0, 14), label: esc(x.label || "").slice(0, 60) })),
        note: esc(s.note || "").slice(0, 300)
      })).filter(s => s.title) };
      if (!deck.slides.length) deck = null;
    }
  } catch (e) { deck = null; }
  if (!deck) {
    deck = localDeck();
    statusEl.textContent = "Written by the local engine (network slow). Regenerate any time for the AI rewrite.";
  } else {
    statusEl.textContent = "Deck written. Click any text on a slide to edit it. Present or download from the bar above.";
  }
  state.deck = deck;
  saveState();
  renderDeck();
  renderProgress();
}

function renderDeck() { if (window.DeckPro) DeckPro.render(); }
function initDeck() { if (window.DeckPro) DeckPro.init(); }

/* ---------- stress test ---------- */
function localStress(text) {
  const t = text.toLowerCase();
  const risks = [];
  const strengths = [];
  const hasNumber = /\d/.test(text);
  const mentionsCustomer = /customer|user|student|people|client|buyer/.test(t);
  const mentionsMoney = /price|charge|revenue|pay|₹|rs\b|rupee/.test(t);
  const mentionsCompetitor = /competitor|alternative|existing|already/.test(t);
  const mentionsWhen = /week|month|day|deadline|by /.test(t);

  if (mentionsCustomer) strengths.push("It names who it is for, that already beats most first drafts.");
  if (hasNumber) strengths.push("There are real numbers in it. Numbers force honesty and give a CEO something to manage.");
  if (text.length > 300) strengths.push("It is developed enough to attack properly. Thin ideas cannot be stress-tested; this one can.");
  if (!strengths.length) strengths.push("It exists in writing. An idea on paper can be fixed; an idea in your head cannot.");

  if (!mentionsCustomer) risks.push({ risk: "No specific customer", severity: "high", fix: "Name the exact person who pays: their age, situation, and where you find ten of them this week." });
  if (!mentionsMoney) risks.push({ risk: "No way to make money", severity: "high", fix: "Write one line: who pays, how much, how often. If you cannot, that is the first problem to solve." });
  if (!hasNumber) risks.push({ risk: "No numbers anywhere", severity: "medium", fix: "Add three: how many people have this pain, what it costs them, and what you would charge." });
  if (!mentionsCompetitor) risks.push({ risk: "Competition ignored", severity: "medium", fix: "List what people do today instead. The workaround is your real competitor, beat it on one axis." });
  if (!mentionsWhen) risks.push({ risk: "No timeline", severity: "medium", fix: "Attach dates. A plan without a week-1 milestone is a wish, not a plan." });
  if (text.length < 200) risks.push({ risk: "Too thin to defend", severity: "low", fix: "Write the full one-pager: problem, customer, offer, price, first ten customers. Then re-test." });
  risks.push({ risk: "Distribution unproven", severity: "high", fix: "Before building more, get three strangers to commit, a pre-order, a signup with a deposit, a scheduled pilot." });

  const first = (text.split(/(?<=[.!?])\s+/)[0] || text).slice(0, 160);
  const rewrite = "Rebuilt around the one claim that matters.\n\n" +
    first + "\n\n" +
    "Before any further build, three things get written down and tested this week: who exactly pays and where ten of them can be reached, the price and what they pay today for the workaround, and one commitment (a pre-order or a booked pilot) from a stranger. " +
    "Until a stranger commits, every other claim in this plan is a guess.";

  let score = 28;
  if (hasNumber) score += 8;
  if (mentionsCustomer) score += 9;
  if (mentionsMoney) score += 9;
  if (mentionsCompetitor) score += 6;
  if (mentionsWhen) score += 6;
  if (text.length > 300) score += 4;
  score = Math.min(68, score);

  return { score: score, strengths: strengths, risks: risks, rewrite: rewrite, ai: false };
}

async function runStress() {
  const text = $("#stressInput").value.trim();
  const out = $("#stressOut");
  if (!text) { out.innerHTML = ""; out.appendChild(el("div", "empty-hint", "Paste something first, a pitch, a plan, a strategy.")); return; }
  out.innerHTML = "";
  out.appendChild(el("div", "empty-hint", "")).innerHTML = "<span class='spinner'></span>Reading it the way a sceptical investor would…";
  let result = null;
  try {
    const data = await aiJSON([
      { role: "system", content: ceoSystem("You are stress-testing a founder's written plan the way a sceptical but fair investor would. Be specific about this text, never generic. Every risk must cite what is actually in or missing from the text.") },
      { role: "user", content:
        "Stress-test this text:\n---\n" + text.slice(0, 4000) + "\n---\n" +
        "Return JSON exactly: {\"score\":number,\"strengths\":[string],\"risks\":[{\"risk\":string,\"severity\":\"high|medium|low\",\"fix\":string}],\"rewrite\":string}.\n" +
        "score: investor-readiness 0-100, honest (most early plans land 30-55). 3 strengths (short, real), 4-6 risks ordered by severity with a concrete fix each, and a rewrite: the same idea, rebuilt to survive the risks, under 180 words."
      }
    ]);
    if (data && Array.isArray(data.risks) && data.risks.length) {
      result = {
        score: Math.max(0, Math.min(100, Math.round(Number(data.score) || 50))),
        strengths: (data.strengths || []).map(esc).slice(0, 5),
        risks: data.risks.slice(0, 8).map(r => ({
          risk: esc(r.risk), severity: ["high","medium","low"].includes(r.severity) ? r.severity : "medium", fix: esc(r.fix)
        })),
        rewrite: esc(data.rewrite || ""),
        ai: true
      };
    }
  } catch (e) { result = null; }
  if (!result) result = localStress(text);
  renderStress(result);
}

function renderStress(r) {
  const out = $("#stressOut");
  out.innerHTML = "";
  if (typeof r.score === "number") {
    const hero = el("div", "score-hero");
    const num = el("div", "score-num", String(r.score));
    const lab = el("div", "score-label",
      r.score >= 75 ? "investor-ready. Sharpen it, then go pitch." :
      r.score >= 50 ? "promising, but the risks below are real." :
      "early. The risks below are the work.")
    hero.appendChild(num);
    hero.appendChild(lab);
    out.appendChild(hero);
  }
  const b1 = el("div", "verdict-block");
  b1.appendChild(el("h3", null, "What holds up"));
  r.strengths.forEach(s => b1.appendChild(el("div", "strength-item", s)));
  out.appendChild(b1);

  const b2 = el("div", "verdict-block");
  b2.appendChild(el("h3", null, "Where it breaks"));
  r.risks.forEach(risk => {
    const item = el("div", "risk-item sev-" + risk.severity);
    const head = el("div", "risk-head");
    head.appendChild(el("span", "risk-name", risk.risk));
    head.appendChild(el("span", "risk-sev", risk.severity + " risk"));
    item.appendChild(head);
    const fix = el("div", "risk-fix");
    fix.appendChild(el("strong", null, "The fix: "));
    fix.appendChild(document.createTextNode(risk.fix));
    item.appendChild(fix);
    b2.appendChild(item);
  });
  out.appendChild(b2);

  if (r.rewrite) {
    const b3 = el("div", "verdict-block");
    b3.appendChild(el("h3", null, "The rebuilt version"));
    b3.appendChild(el("div", "rewrite-block", r.rewrite));
    out.appendChild(b3);
  }
  if (!r.ai) {
    const note = el("div", "deck-status", "Local analysis (network slow). Run it again for the full AI teardown.");
    note.style.display = "block";
    out.appendChild(note);
  }
}

/* ---------- runway ---------- */
function initRunway() {
  const form = $("#runwayForm");
  if (state.profile) {
    if (state.profile.savings && !form.elements.cash.value) form.elements.cash.value = state.profile.savings;
    if (state.profile.budget && !form.elements.burn.value) form.elements.burn.value = state.profile.budget;
  }
  if (state.runway) {
    Object.keys(state.runway).forEach(k => { if (form.elements[k]) form.elements[k].value = state.runway[k]; });
    computeRunway(state.runway);
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = {
      cash: Number(form.elements.cash.value) || 0,
      burn: Number(form.elements.burn.value) || 0,
      income: Number(form.elements.income.value) || 0,
      onetime: Number(form.elements.onetime.value) || 0
    };
    state.runway = v;
    saveState();
    renderProgress();
    computeRunway(v);
  });
}

function survivalMoves(v, netBurn) {
  const moves = [];
  const cut20 = netBurn * 0.8;
  if (netBurn > 0) {
    moves.push({ head: "Cut burn 20%", body: "drops monthly burn to " + fmtINR(cut20) + " and stretches every remaining month by a quarter." });
    moves.push({ head: "One paying customer", body: "even " + fmtINR(Math.max(500, Math.round(netBurn * 0.25))) + "/month of revenue cuts net burn by a meaningful slice and proves the model." });
  }
  if (v.income > 0 && v.income < v.burn) {
    moves.push({ head: "Grow the income line", body: "closing the " + fmtINR(v.burn - v.income) + " gap makes the runway infinite. Revenue is the only cut that never hurts." });
  }
  if (v.onetime > 0) {
    moves.push({ head: "Defer the one-time cost", body: fmtINR(v.onetime) + " is " + (netBurn > 0 ? (v.onetime / netBurn).toFixed(1) : "several") + " months of survival. Postpone it until revenue covers it." });
  }
  moves.push({ head: "Zero-rupee tools only", body: "everything in the Arsenal page has a free tier. No venture tool should touch this budget before revenue." });
  moves.push({ head: "Sell before you build", body: "a pre-order or deposit is runway you create from nothing. It is also the strongest validation there is." });
  return moves.slice(0, 5);
}

async function computeRunway(v) {
  const out = $("#runwayOut");
  out.innerHTML = "";
  if (v.cash <= 0 && v.burn <= 0) {
    out.appendChild(el("div", "empty-hint", "Enter cash in hand and monthly costs to see how long you survive."));
    return;
  }
  const available = Math.max(0, v.cash - v.onetime);
  const netBurn = Math.max(0, v.burn - v.income);
  const months = netBurn === 0 ? Infinity : available / netBurn;
  const monthsShown = months === Infinity ? "∞" : months.toFixed(1);
  const cls = months === Infinity || months >= 9 ? "ok" : months >= 4 ? "tight" : "critical";

  const hero = el("div", "runway-hero");
  hero.appendChild(el("div", "runway-months " + cls, monthsShown));
  const sub = el("div", "runway-hero-sub",
    months === Infinity
      ? "months, income covers costs. The venture sustains itself."
      : "months of runway after one-time costs. " + fmtINR(available) + " against " + fmtINR(netBurn) + " of net monthly burn.");
  hero.appendChild(sub);
  out.appendChild(hero);

  const bars = el("div", "runway-bars");
  const maxBar = Math.max(v.cash, v.burn * 6, 1);
  [
    ["Cash in hand", v.cash],
    ["After one-time costs", available],
    ["Monthly net burn", netBurn],
    ["6 months of burn", netBurn * 6]
  ].forEach(([label, val]) => {
    const row = el("div", "rbar");
    row.appendChild(el("span", null, label));
    const track = el("div", "rbar-track");
    const fill = el("div", "rbar-fill");
    fill.style.width = Math.min(100, (val / maxBar) * 100) + "%";
    track.appendChild(fill);
    row.appendChild(track);
    row.appendChild(el("span", null, fmtINR(val)));
    bars.appendChild(row);
  });
  out.appendChild(bars);

  const movesTitle = el("div", "verdict-block");
  movesTitle.appendChild(el("h3", null, "Moves that buy months"));
  const list = el("div", "move-list");
  survivalMoves(v, netBurn).forEach(m => {
    const item = el("div", "move-item");
    item.appendChild(el("strong", null, m.head + ", "));
    item.appendChild(document.createTextNode(m.body));
    list.appendChild(item);
  });
  movesTitle.appendChild(list);
  out.appendChild(movesTitle);

  /* CEO note: AI commentary, quietly dropped if the network is slow */
  try {
    const note = el("div", "ceo-note");
    note.appendChild(el("div", "note-who", CONFIG.NAME + " · CEO read"));
    const body = el("div", null, "…");
    note.appendChild(body);
    out.appendChild(note);
    const text = await aiRaw([
      { role: "system", content: ceoSystem("You are giving a blunt CEO read on the founder's personal runway. Two short paragraphs, plain text, no headers, no markdown.") },
      { role: "user", content:
        "Numbers: cash " + fmtINR(v.cash) + ", monthly costs " + fmtINR(v.burn) + ", monthly income " + fmtINR(v.income) + ", one-time costs " + fmtINR(v.onetime) + ". " +
        "Runway: " + (months === Infinity ? "infinite (income covers costs)" : months.toFixed(1) + " months") + ". " +
        "First paragraph: the honest verdict on this position. Second paragraph: the two moves that matter most, in order, and what to ignore. Under 120 words total."
      }
    ]);
    body.textContent = text;
  } catch (e) {
    const noteNode = out.querySelector(".ceo-note");
    if (noteNode) noteNode.remove();
  }
}

/* ---------- 30-day plan ---------- */
function localPlan(goal) {
  const p = state.profile || {};
  const name = p.name || "the venture";
  const stage = p.stage || "idea";
  const g = goal || "get the first real users";
  const week1 = stage === "idea"
    ? ["Write the one-pager: problem, customer, offer, price.", "List 30 people who have the problem. Real names.", "Talk to 10 of them. Record their exact words.", "Pick the pain mentioned most. That is the wedge.", "Decide the smallest manual version of the fix."]
    : ["Pick the single metric for the month.", "List 30 target users in the densest segment.", "Reach 10 directly, message, call, walk in.", "Deliver to 3 personally, by hand if needed.", "Log every objection word for word."];
  return {
    goal: g,
    ai: false,
    metric: "The one number: paying or committed users by day 30. Everything on this plan serves it.",
    weeks: [
      { title: "Week 1: Truth", focus: "Talk before you build", tasks: week1 },
      { title: "Week 2: First delivery", focus: "Serve three people manually", tasks: [
        "Deliver the fix to 3 users by hand for " + name + ".",
        "Watch them use it. Say nothing. Take notes.",
        "Fix only what broke in front of a real user.",
        "Ask each one to pay something, anything.",
        "Collect one referral from each happy user." ] },
      { title: "Week 3: Repeatability", focus: "From favour to system", tasks: [
        "Turn the manual delivery into a checklist.",
        "Automate only the step that ate the most time.",
        "Reach 10 more users from referrals and the same segment.",
        "Raise the price for the next customer by 20%.",
        "Publish one honest progress note where your users gather." ] },
      { title: "Week 4: Decision", focus: "Keep, change, or kill", tasks: [
        "Count: users, payers, repeat users, hours spent.",
        "Compare against the goal: " + g + ".",
        "Double the channel that produced payers.",
        "Cut the activity that produced only compliments.",
        "Write next month's one goal on day 30." ] }
    ]
  };
}

async function buildPlan() {
  const goal = $("#planGoal").value.trim();
  const out = $("#planOut");
  out.innerHTML = "";
  out.appendChild(el("div", "empty-hint", "")).innerHTML = "<span class='spinner'></span>Laying out the month…";
  let plan = null;
  try {
    const data = await aiJSON([
      { role: "system", content: ceoSystem("You write operating plans for a solo founder with very limited time and money. Every task must be doable in under a day by one person with a laptop. No generic advice; use the venture's real name, customer and stage.") },
      { role: "user", content:
        "Build a 30-day plan for this venture. The founder's one goal for the month: " + (goal || "get the first real users") + ".\n" +
        "Return JSON exactly: {\"metric\":string,\"weeks\":[{\"title\":string,\"focus\":string,\"tasks\":[string]}]}.\n" +
        "metric: one sentence naming the single number that matters this month. Exactly 4 weeks, each with a title (Week N: theme), a 4-6 word focus line, and 5 concrete tasks under 15 words each."
      }
    ]);
    if (data && Array.isArray(data.weeks) && data.weeks.length >= 3) {
      plan = {
        goal: goal || "get the first real users",
        ai: true,
        metric: esc(data.metric || ""),
        weeks: data.weeks.slice(0, 4).map(w => ({
          title: esc(w.title || ""), focus: esc(w.focus || ""),
          tasks: (Array.isArray(w.tasks) ? w.tasks : []).map(esc).filter(Boolean).slice(0, 7)
        }))
      };
    }
  } catch (e) { plan = null; }
  if (!plan) plan = localPlan(goal);
  state.plan = plan;
  saveState();
  renderPlan();
  renderProgress();
}

function renderPlan() {
  const out = $("#planOut");
  out.innerHTML = "";
  if (!state.plan) {
    out.appendChild(el("div", "empty-hint", "Name this month's one goal and press Build the plan."));
    return;
  }
  if (state.plan.metric) {
    const band = el("div", "metric-band");
    band.appendChild(el("strong", null, "The one number: "));
    band.appendChild(document.createTextNode(state.plan.metric.replace(/^The one number:\s*/i, "")));
    out.appendChild(band);
  }
  state.plan.weeks.forEach(w => {
    const card = el("div", "week-card");
    const head = el("div", "week-head");
    head.appendChild(el("div", "week-title", w.title));
    head.appendChild(el("div", "week-focus", w.focus));
    card.appendChild(head);
    const ul = el("ul", "week-tasks");
    w.tasks.forEach(t => ul.appendChild(el("li", null, t)));
    card.appendChild(ul);
    out.appendChild(card);
  });
  if (!state.plan.ai) {
    const note = el("div", "deck-status", "Template plan (network slow). Rebuild any time for the AI version tuned to your briefing.");
    note.style.display = "block";
    out.appendChild(note);
  }
}

/* ---------- arsenal ---------- */
const ARSENAL = [
  { cat: "Landing page", name: "Carrd", url: "carrd.co", desc: "A one-page site live in an hour. Free tier carries a real launch." },
  { cat: "Design", name: "Figma", url: "figma.com", desc: "Product mockups and pitch visuals. Free for small teams." },
  { cat: "Pitch deck", name: "Canva", url: "canva.com", desc: "Deck templates that do not look like templates. Free tier suffices." },
  { cat: "Forms & waitlist", name: "Tally", url: "tally.so", desc: "Unlimited forms free. Waitlists, intake, surveys, payments." },
  { cat: "Analytics", name: "PostHog", url: "posthog.com", desc: "Product analytics with a generous free tier. Know what users do." },
  { cat: "Email", name: "Brevo", url: "brevo.com", desc: "300 emails a day free. Enough for your first thousand users." },
  { cat: "Payments", name: "Razorpay", url: "razorpay.com", desc: "UPI and card payment links with no setup fee. Charge from day one." },
  { cat: "Code hosting", name: "GitHub", url: "github.com", desc: "Repos, issues, project boards and free static hosting via Pages." },
  { cat: "Backend", name: "Supabase", url: "supabase.com", desc: "Postgres, auth and storage free. A real backend without a server bill." },
  { cat: "Hosting", name: "Cloudflare Pages", url: "pages.cloudflare.com", desc: "Free static hosting on a global CDN. This very site runs on free hosting." },
  { cat: "Scheduling", name: "Cal.com", url: "cal.com", desc: "Free booking links for user interviews and demos." },
  { cat: "Notes & docs", name: "Notion", url: "notion.so", desc: "Company wiki, roadmap and investor notes in one free workspace." },
  { cat: "User interviews", name: "Google Meet", url: "meet.google.com", desc: "Free calls up to an hour. Record with permission, transcribe later." },
  { cat: "Cold outreach", name: "Apollo.io", url: "apollo.io", desc: "Free tier finds and verifies business emails for early B2B sales." },
  { cat: "Incorporation later", name: "Startup India", url: "startupindia.gov.in", desc: "DPIIT recognition, tax benefits and schemes, when you are ready." }
];

ARSENAL.push(
  { cat: "Design", name: "Excalidraw", url: "excalidraw.com", desc: "Hand-drawn style diagrams and flows. Free, no sign-up, opens in a tab." },
  { cat: "Design", name: "Penpot", url: "penpot.app", desc: "Open-source design and prototyping. Free for individuals and teams." },
  { cat: "Design", name: "Coolors", url: "coolors.co", desc: "Generate a colour palette in seconds. Free to use and export." },
  { cat: "Design", name: "Google Fonts", url: "fonts.google.com", desc: "Free fonts for your site and deck. Pair two and stop." },
  { cat: "Design", name: "Unsplash", url: "unsplash.com", desc: "Free high quality photos for landing pages and slides." },
  { cat: "Design", name: "Lucide", url: "lucide.dev", desc: "A clean open-source icon set for your product." },
  { cat: "Brand", name: "Namecheckr", url: "namecheckr.com", desc: "Check a name across domains and social handles in one go." },
  { cat: "Brand", name: "Looka", url: "looka.com", desc: "Explore logo ideas for free before you decide what you need." },
  { cat: "Landing page", name: "Framer", url: "framer.com", desc: "Design a polished site visually. Free plan includes a framer.website domain." },
  { cat: "Landing page", name: "Webflow", url: "webflow.com", desc: "Visual site builder with a free starter plan." },
  { cat: "Landing page", name: "Google Sites", url: "sites.google.com", desc: "The fastest plain page you can ship. Free with a Google account." },
  { cat: "Forms & waitlist", name: "Google Forms", url: "forms.google.com", desc: "Free surveys and interview sign-ups with responses in Sheets." },
  { cat: "Forms & waitlist", name: "Typeform", url: "typeform.com", desc: "Friendly one-question-at-a-time forms. Free plan for small volume." },
  { cat: "Forms & waitlist", name: "Formspree", url: "formspree.io", desc: "Send a plain HTML form to your email. Free tier for light use." },
  { cat: "Analytics", name: "Google Analytics", url: "analytics.google.com", desc: "Traffic and sources for your site. Free." },
  { cat: "Analytics", name: "Microsoft Clarity", url: "clarity.microsoft.com", desc: "Free heatmaps and session recordings. See where people get stuck." },
  { cat: "Analytics", name: "Umami", url: "umami.is", desc: "Simple privacy-friendly site stats. Free to self-host." },
  { cat: "Research", name: "Google Trends", url: "trends.google.com", desc: "See whether interest in your topic is rising or flat. Free." },
  { cat: "Research", name: "AnswerThePublic", url: "answerthepublic.com", desc: "The questions people actually search about your space. Limited free searches." },
  { cat: "Research", name: "Reddit", url: "reddit.com", desc: "Read the complaints in your customers' own words. Free." },
  { cat: "Research", name: "Product Hunt", url: "producthunt.com", desc: "See what launched in your space and how people reacted." },
  { cat: "Research", name: "Crunchbase", url: "crunchbase.com", desc: "Check who raised money in your space. Basic search is free." },
  { cat: "Research", name: "Similarweb", url: "similarweb.com", desc: "A rough view of a competitor's traffic. Free basic data." },
  { cat: "Research", name: "Statista", url: "statista.com", desc: "Market numbers for your pitch. Some stats are free to view." },
  { cat: "Research", name: "Data.gov.in", url: "data.gov.in", desc: "Open Indian government datasets for market sizing." },
  { cat: "Code hosting", name: "GitLab", url: "gitlab.com", desc: "Repos with built-in CI. Free plan for small teams." },
  { cat: "Hosting", name: "Vercel", url: "vercel.com", desc: "Deploy a web app from a repo. Free hobby plan." },
  { cat: "Hosting", name: "Netlify", url: "netlify.com", desc: "Static sites and forms with a free starter plan." },
  { cat: "Hosting", name: "Render", url: "render.com", desc: "Free web services and static sites for early prototypes." },
  { cat: "Hosting", name: "GitHub Pages", url: "pages.github.com", desc: "Free static hosting straight from a repo." },
  { cat: "Backend", name: "Firebase", url: "firebase.google.com", desc: "Auth, database and hosting with a free Spark plan." },
  { cat: "Backend", name: "Appwrite", url: "appwrite.io", desc: "Open-source backend with a free cloud tier." },
  { cat: "Backend", name: "MongoDB Atlas", url: "mongodb.com/atlas", desc: "A free shared database cluster for a prototype." },
  { cat: "No-code", name: "Airtable", url: "airtable.com", desc: "A spreadsheet that acts like a database. Free plan for small bases." },
  { cat: "No-code", name: "Zapier", url: "zapier.com", desc: "Connect your tools without code. Free plan for simple flows." },
  { cat: "No-code", name: "Make", url: "make.com", desc: "Visual automations with a free plan." },
  { cat: "No-code", name: "Glide", url: "glideapps.com", desc: "Turn a sheet into a simple app. Free tier to start." },
  { cat: "No-code", name: "Bubble", url: "bubble.io", desc: "Build a working web app without code. Free to start building." },
  { cat: "Email", name: "MailerLite", url: "mailerlite.com", desc: "Newsletters and a waitlist list. Free for a small list." },
  { cat: "Email", name: "Substack", url: "substack.com", desc: "Write to your first audience. Free to publish." },
  { cat: "Email", name: "Proton Mail", url: "proton.me/mail", desc: "A clean founder inbox. Free plan." },
  { cat: "Support", name: "Crisp", url: "crisp.chat", desc: "A live chat widget for your site. Free plan." },
  { cat: "Support", name: "WhatsApp Business", url: "business.whatsapp.com", desc: "Catalogue and quick replies for Indian customers. Free app." },
  { cat: "Payments", name: "Stripe", url: "stripe.com", desc: "Take cards online. No monthly fee, you pay per transaction." },
  { cat: "Payments", name: "Cashfree", url: "cashfree.com", desc: "Payment links and gateway with no setup fee." },
  { cat: "Payments", name: "Wave", url: "waveapps.com", desc: "Invoicing and accounting for freelancers. Free to use." },
  { cat: "Productivity", name: "Trello", url: "trello.com", desc: "A simple board for your 30 day plan. Free plan." },
  { cat: "Productivity", name: "Linear", url: "linear.app", desc: "Fast issue tracking for a small team. Free plan." },
  { cat: "Productivity", name: "Google Workspace tools", url: "workspace.google.com", desc: "Docs, Sheets, Slides and Calendar free with a Google account." },
  { cat: "Productivity", name: "Obsidian", url: "obsidian.md", desc: "Private notes that stay on your device. Free for personal use." },
  { cat: "Productivity", name: "Todoist", url: "todoist.com", desc: "A clean task list. Free plan." },
  { cat: "Team", name: "Discord", url: "discord.com", desc: "Free community and team chat. Good for early users." },
  { cat: "Team", name: "Slack", url: "slack.com", desc: "Team chat with a free plan." },
  { cat: "Team", name: "Loom", url: "loom.com", desc: "Record a quick screen demo to send to users. Free for short videos." },
  { cat: "Video", name: "DaVinci Resolve", url: "blackmagicdesign.com", desc: "Pro-grade video editing for your demo video. Free version." },
  { cat: "Video", name: "OBS Studio", url: "obsproject.com", desc: "Free screen and camera recording." },
  { cat: "Video", name: "CapCut", url: "capcut.com", desc: "Quick demo and reel editing. Free to use." },
  { cat: "AI", name: "ChatGPT", url: "chatgpt.com", desc: "Draft, summarise and brainstorm. A free tier is available." },
  { cat: "AI", name: "Google AI Studio", url: "aistudio.google.com", desc: "Try Gemini models with a free tier for prototypes." },
  { cat: "AI", name: "Hugging Face", url: "huggingface.co", desc: "Open models, datasets and free demo spaces." },
  { cat: "AI", name: "NotebookLM", url: "notebooklm.google.com", desc: "Upload your research and ask questions across it. Free." },
  { cat: "Legal & money", name: "Startup India Hub", url: "startupindia.gov.in", desc: "Schemes, mentors and fund information for Indian founders." },
  { cat: "Legal & money", name: "Udyam Registration", url: "udyamregistration.gov.in", desc: "Free MSME registration for a small business in India." },
  { cat: "Learning", name: "Y Combinator Library", url: "ycombinator.com/library", desc: "Free essays and talks from people who have done it." },
  { cat: "Learning", name: "Startup School", url: "startupschool.org", desc: "A free founder course and community." },
  { cat: "Learning", name: "Paul Graham Essays", url: "paulgraham.com", desc: "Short essays on starting up. Free." },
  { cat: "Learning", name: "freeCodeCamp", url: "freecodecamp.org", desc: "Free coding courses if you build the product yourself." },
);

let arsenalCat = "All", arsenalQ = "";
function renderArsenal() {
  const grid = $("#arsenalGrid");
  let bar = $("#arsenalBar");
  if (!bar) {
    bar = el("div", "arsenal-bar"); bar.id = "arsenalBar";
    const s = el("input"); s.type = "search"; s.id = "arsenalSearch"; s.placeholder = "Search " + ARSENAL.length + " free tools"; s.setAttribute("aria-label", "Search tools");
    s.addEventListener("input", () => { arsenalQ = s.value.trim().toLowerCase(); renderArsenal(); });
    const chips = el("div", "arsenal-chips"); chips.id = "arsenalChips";
    bar.append(s, chips); grid.parentNode.insertBefore(bar, grid);
  }
  const cats = ["All"].concat(Array.from(new Set(ARSENAL.map(t => t.cat))).sort());
  const chips = $("#arsenalChips"); chips.innerHTML = "";
  cats.forEach(c => { const b = el("button", "chip" + (c === arsenalCat ? " on" : ""), c); b.type = "button"; b.addEventListener("click", () => { arsenalCat = c; renderArsenal(); }); chips.appendChild(b); });
  grid.innerHTML = "";
  const list = ARSENAL.filter(t => (arsenalCat === "All" || t.cat === arsenalCat) && (!arsenalQ || (t.name + " " + t.cat + " " + t.desc).toLowerCase().indexOf(arsenalQ) >= 0));
  if (!list.length) grid.appendChild(el("p", "hint", "Nothing matches. Try a shorter word."));
  list.forEach(t => {
    const card = el("div", "tool-card");
    card.appendChild(el("div", "tool-cat", t.cat));
    card.appendChild(el("div", "tool-name", t.name));
    card.appendChild(el("div", "tool-desc", t.desc));
    card.appendChild(el("div", "tool-url", t.url));
    card.tabIndex = 0; card.setAttribute("role", "link");
    const go = () => window.open("https://" + t.url, "_blank", "noopener");
    card.addEventListener("click", go);
    card.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    card.style.cursor = "pointer";
    grid.appendChild(card);
  });
}


/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

/* ---------- progress checklist ---------- */
function renderProgress() {
  const box = $("#progressList");
  if (!box) return;
  const steps = [
    ["Briefing saved", !!(state.profile && state.profile.name)],
    ["Talked to your CEO", state.chat.length > 0],
    ["Pitch deck written", !!state.deck],
    ["Investor grill answered", !!(state.grill && state.grill.qs.some(q => q.verdict))],
    ["Runway computed", !!state.runway],
    ["30-day plan built", !!state.plan]
  ];
  box.innerHTML = "";
  steps.forEach(([label, done]) => {
    const row = el("div", "pstep" + (done ? " done" : ""));
    row.appendChild(el("span", "dot"));
    row.appendChild(el("span", null, label));
    box.appendChild(row);
  });
}

/* ---------- investor grill ---------- */
function localGrillQuestions() {
  const p = state.profile || {};
  const n = p.name || "your venture";
  const c = p.customer ? "the customer you described" : "your customer";
  return [
    "Who is the first paying customer of " + n + ", by name or by exact description, and how did you find them?",
    "Why will " + c + " pay, when they already solve this problem some other way today?",
    "What does it cost you to deliver one sale, and what do you charge? Show me the margin.",
    "What is the single most likely reason " + n + " dies in six months, and what are you doing about it this week?",
    "If a larger company copies this in a quarter, what do you still have that they do not?"
  ];
}

async function startGrill() {
  const status = $("#grillStatus");
  if (!state.profile || !state.profile.name) { status.textContent = "Save a venture briefing first."; return; }
  status.innerHTML = "<span class='spinner'></span>Preparing the questions…";
  let qs = null;
  try {
    const data = await aiJSON([
      { role: "system", content: ceoSystem("You are a sharp seed-stage investor preparing to grill a first-time founder. Questions must be specific to this venture, never generic.") },
      { role: "user", content: "Write exactly 5 hard questions this investor would ask this founder, each under 30 words, covering customer, willingness to pay, unit economics, biggest risk, and defensibility. Return JSON exactly: {\"questions\":[string,string,string,string,string]}." }
    ]);
    if (data && Array.isArray(data.questions) && data.questions.length >= 4) qs = data.questions.slice(0, 5).map(esc);
  } catch (e) { qs = null; }
  if (!qs) qs = localGrillQuestions();
  state.grill = { qs: qs.map(q => ({ q: q, a: "", verdict: null, score: null })) };
  saveState();
  status.textContent = "";
  renderGrill();
  renderProgress();
}

function localGrade(answer) {
  const a = answer.toLowerCase();
  let score = 25;
  if (answer.length > 120) score += 15;
  if (/\d/.test(answer)) score += 20;
  if (/customer|student|user|hostel|people/.test(a)) score += 10;
  if (/because|so that|since/.test(a)) score += 8;
  if (/maybe|i think|hopefully|probably/.test(a)) score -= 8;
  score = Math.max(10, Math.min(78, score));
  const text = score >= 55
    ? "Solid. You gave specifics. Next time lead with the number, then explain it."
    : "Too soft for a room. Add one number and one named example, and cut every 'maybe' and 'I think'. Investors fund certainty about small things, not vision about big ones.";
  return { score: score, text: text };
}

async function gradeAnswer(i) {
  const item = state.grill.qs[i];
  const ans = (item.a || "").trim();
  const card = $("#grillList").children[i];
  const out = card.querySelector(".grill-out");
  if (ans.length < 8) { out.innerHTML = ""; toast("Write an answer first."); return; }
  out.innerHTML = "<div class='grill-verdict'><span class='spinner'></span>Weighing it…</div>";
  let res = null;
  try {
    const data = await aiJSON([
      { role: "system", content: "You are a sharp, fair seed investor scoring a founder's answer. Be blunt and specific to what they actually wrote. Venture: " + ((state.venture && (state.venture.name + " - " + (state.venture.pitch||state.venture.idea||""))) || "early-stage startup") },
      { role: "user", content: "Question: " + item.q + "\nFounder's answer: " + ans.slice(0, 1500) + "\nReturn JSON exactly: {\"score\":number,\"verdict\":string}. score 0-100, honest (most first answers are 30-55). verdict: 2 or 3 sentences, then a line starting 'Say instead:' with a tighter version of their answer in the founder's voice, under 50 words." }
    ]);
    if (data && data.verdict) res = { score: Math.max(0, Math.min(100, Math.round(Number(data.score) || 45))), text: esc(data.verdict) };
  } catch (e) { res = null; }
  if (!res) res = localGrade(ans);
  item.verdict = res.text; item.score = res.score;
  saveState();
  renderGrill();
  renderProgress();
}

function renderGrill() {
  const list = $("#grillList");
  list.innerHTML = "";
  if (!state.grill) {
    list.appendChild(el("div", "empty-hint", "Press Start the grilling. Five questions, tailored to your venture."));
    return;
  }
  state.grill.qs.forEach((item, i) => {
    const card = el("div", "grill-card");
    card.appendChild(el("div", "grill-num", "Question " + (i + 1) + " of " + state.grill.qs.length));
    card.appendChild(el("div", "grill-q", item.q));
    const ta = document.createElement("textarea");
    ta.rows = 3; ta.placeholder = "Your answer, as you would say it in the room…";
    ta.value = item.a || "";
    ta.addEventListener("input", () => { item.a = ta.value; saveState(); });
    card.appendChild(ta);
    const actions = el("div", "form-actions");
    const b = el("button", "btn btn-gold", item.verdict ? "Score again" : "Score my answer");
    b.type = "button";
    b.addEventListener("click", () => gradeAnswer(i));
    actions.appendChild(b);
    card.appendChild(actions);
    const out = el("div", "grill-out");
    if (item.verdict) {
      const v = el("div", "grill-verdict");
      v.appendChild(el("span", "gscore", String(item.score)));
      v.appendChild(document.createTextNode(item.verdict));
      out.appendChild(v);
    }
    card.appendChild(out);
    list.appendChild(card);
  });
}

function initGrill() {
  renderGrill();
  $("#grillBtn").addEventListener("click", startGrill);
}

/* ---------- numbers ---------- */
function statRow(label, value, cls) {
  const r = el("div", "stat-row" + (cls ? " " + cls : ""));
  r.appendChild(el("span", null, label));
  r.appendChild(el("strong", null, value));
  return r;
}

function initNumbers() {
  const uf = $("#unitForm"), mf = $("#marketForm");
  uf.addEventListener("submit", (e) => {
    e.preventDefault();
    const g = k => Number(uf.elements[k].value) || 0;
    const price = g("price"), cost = g("cost"), freq = g("freq"), fixed = g("fixed"), cac = g("cac");
    const out = $("#unitOut");
    out.innerHTML = "";
    if (price <= 0) { out.appendChild(el("div", "stat-verdict", "Enter a price per sale.")); return; }
    const unit = price - cost;
    const marginPct = (unit / price) * 100;
    const perCustMonth = unit * freq;
    const breakeven = perCustMonth > 0 ? Math.ceil(fixed / perCustMonth) : null;
    const payback = perCustMonth > 0 && cac > 0 ? cac / perCustMonth : null;
    out.appendChild(statRow("Profit per sale", fmtINR(unit), unit > 0 ? "good" : "bad"));
    out.appendChild(statRow("Margin", marginPct.toFixed(0) + "%", marginPct >= 35 ? "good" : marginPct >= 15 ? "" : "bad"));
    out.appendChild(statRow("Profit per customer per month", fmtINR(perCustMonth)));
    out.appendChild(statRow("Customers to cover fixed costs", breakeven === null ? "never at these numbers" : String(breakeven)));
    if (payback !== null) out.appendChild(statRow("Months to earn back acquisition cost", payback.toFixed(1), payback <= 3 ? "good" : payback <= 6 ? "" : "bad"));
    let verdict;
    if (unit <= 0) verdict = "You lose money on every sale. Raise the price or cut the direct cost before you sell another one.";
    else if (marginPct < 20) verdict = "Margin is thin. One refund or one bad week wipes it out. Aim above 30% before you scale.";
    else if (breakeven !== null && breakeven > 60) verdict = "Healthy margin, but " + breakeven + " customers to break even is a lot for one person. Cut fixed costs first.";
    else verdict = "The unit works. Now the only question is how fast you can find " + (breakeven || "the first") + " customers.";
    out.appendChild(el("div", "stat-verdict", verdict));
  });
  mf.addEventListener("submit", (e) => {
    e.preventDefault();
    const g = k => Number(mf.elements[k].value) || 0;
    const people = g("people"), share = g("share"), arpu = g("arpu"), places = Math.max(1, g("places"));
    const out = $("#marketOut");
    out.innerHTML = "";
    if (people <= 0 || arpu <= 0) { out.appendChild(el("div", "stat-verdict", "Enter the number of people and revenue per customer.")); return; }
    const tam = people * places * arpu;
    const som = tam * (share / 100);
    const cust = Math.round(people * places * (share / 100));
    out.appendChild(statRow("Reachable market per year", fmtINR(tam)));
    out.appendChild(statRow("Year-one customers", String(cust)));
    out.appendChild(statRow("Year-one revenue", fmtINR(som), som > 0 ? "good" : ""));
    out.appendChild(statRow("Monthly revenue at that pace", fmtINR(som / 12)));
    out.appendChild(el("div", "stat-verdict",
      tam < 5e7 ? "A small market. Fine for a first business, but say it plainly. Investors respect honest small numbers more than inflated large ones."
                : "A real market. Defend the 'people who have the problem' number, since that is where investors will push."));
  });
}

/* ---------- export ---------- */
function exportAll() {
  const p = state.profile;
  if (!p || !p.name) { toast("Save a briefing first."); return; }
  const L = [];
  L.push("# " + p.name, "", p.oneliner, "");
  L.push("## Briefing", "", "- Problem: " + p.problem, "- Customer: " + p.customer, "- Stage: " + p.stage, "- Hours per week: " + p.hours, "- Monthly budget: " + p.budget, "- Savings: " + p.savings, "- Biggest worry: " + p.worry, "");
  if (state.deck) {
    L.push("## Pitch deck", "");
    state.deck.slides.forEach((s, i) => {
      L.push("### " + (i + 1) + ". " + s.kicker + ": " + s.title);
      s.bullets.forEach(b => L.push("- " + b));
      if (s.note) L.push("", "_Speaker note: " + s.note + "_");
      L.push("");
    });
  }
  if (state.plan) {
    L.push("## 30-day plan", "", state.plan.metric || "");
    state.plan.weeks.forEach(w => { L.push("", "### " + w.title + " (" + w.focus + ")"); w.tasks.forEach(t => L.push("- " + t)); });
    L.push("");
  }
  if (state.grill && state.grill.qs.some(q => q.a)) {
    L.push("## Investor grill", "");
    state.grill.qs.forEach(q => { L.push("**Q:** " + q.q, "", "**A:** " + (q.a || "(unanswered)"), ""); if (q.verdict) L.push("Score " + q.score + ": " + q.verdict, ""); });
  }
  const blob = new Blob([L.join("\n")], { type: "text/markdown" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = p.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() + "-venture.md";
  document.body.appendChild(a); a.click(); a.remove();
  toast("Exported as Markdown.");
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  applyBrand();
  initRouter();
  initIntake();
  renderVentureChip();
  initBoardroom();
  initDeck();
  initGrill();
  initNumbers();
  $("#exportBtn").addEventListener("click", exportAll);
  renderProgress();
  $("#stressBtn").addEventListener("click", runStress);
  initRunway();
  $("#planBtn").addEventListener("click", buildPlan);
  renderPlan();
  renderArsenal();
});
