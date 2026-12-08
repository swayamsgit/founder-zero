/* Pitch Simulator: one complete investor meeting, start to finish.
   Arrival and intros, the founder's slide-by-slide pitch, Q&A, terms and negotiation, the panel's decision, then feedback.
   Only two AI calls per meeting (after the pitch, and at the end), spaced for the free tier, with full local fallbacks.
   Voice out via the best voices the browser has, voice in via speech recognition where available. Text always works. */
document.addEventListener('DOMContentLoaded', function () {
  const GAP_MS = 46000;
  const PANEL = [
    { id: "maya", name: "Maya Rao", first: "Maya", role: "Angel investor", gender: "f", skin: "#e0b28a", hair: "#1f1a17", cloth: "#2b2f3a", pitch: 0.95, rate: 1.0, long: false, glasses: false, intro: "I'm an angel. Small cheques, fast decisions.", blurb: "Maya Rao (blunt angel, doubts everything)" },
    { id: "dev", name: "Dev Malhotra", first: "Dev", role: "Seed VC, ex-founder", gender: "m", skin: "#c68b5e", hair: "#0f0f10", cloth: "#7a2d20", pitch: 0.92, rate: 1.04, long: false, glasses: true, intro: "I do seed deals, mostly first-time founders.", blurb: "Dev Malhotra (seed VC, ex-founder, cares about unit economics and speed)" },
    { id: "anika", name: "Anika Sen", first: "Anika", role: "Impact investor", gender: "f", skin: "#f0c6a0", hair: "#5a3420", cloth: "#2f5d50", pitch: 1.08, rate: 0.98, long: true, glasses: false, intro: "I back founders working on things that matter.", blurb: "Anika Sen (impact investor, cares how real the problem is)" },
    { id: "vikram", name: "Vikram Shah", first: "Vikram", role: "Operator angel, ex-CTO", gender: "m", skin: "#a9745a", hair: "#3a3a3d", cloth: "#23405c", pitch: 0.85, rate: 1.0, long: false, glasses: false, intro: "I built and sold two companies. Now I back operators.", blurb: "Vikram Shah (operator angel, ex-CTO, digs into whether the thing can actually be built and shipped)" },
    { id: "sarah", name: "Sarah Thomas", first: "Sarah", role: "Incubator and grant panels", gender: "f", skin: "#caa07e", hair: "#6b3f1d", cloth: "#5c2e4f", pitch: 1.12, rate: 1.02, long: true, glasses: false, intro: "I run an incubator, and I sit on grant panels.", blurb: "Sarah Thomas (runs an incubator and grant panels, cares about the team and realistic milestones)" },
    { id: "rohan", name: "Rohan Kapoor", first: "Rohan", role: "Corporate VC", gender: "m", skin: "#d9a075", hair: "#151312", cloth: "#3d3d42", pitch: 0.9, rate: 0.97, long: false, glasses: true, intro: "I invest for a corporate fund.", blurb: "Rohan Kapoor (corporate VC, thinks about strategy, distribution, and whether a big player would just do this themselves)" },
    { id: "ananya", name: "Ananya Iyer", first: "Ananya", role: "Family office, patient capital", gender: "f", skin: "#d8a882", hair: "#241d18", cloth: "#4a3b5c", pitch: 1.0, rate: 0.96, long: true, glasses: false, intro: "I invest family money. I think in decades, not quarters.", blurb: "Ananya Iyer (family office, patient capital, asks about moats, the five-year vision, and what could kill the company)" }
  ];
  const PRESETS = [
    ["classic", "The classic three", ["maya", "dev", "anika"]],
    ["operators", "Operators and angels", ["vikram", "maya", "dev"]],
    ["impact", "Grants and impact", ["sarah", "anika", "maya"]],
    ["fund", "The fund table", ["rohan", "dev", "vikram"]],
    ["patient", "Patient capital", ["ananya", "sarah", "rohan"]],
    ["random", "Surprise me", null]
  ];
  let selPreset = "classic";
  const g = (p, f, m) => (p && p.gender === "f") ? f : m;
  function resolvePanel(key) {
    const pre = PRESETS.find(x => x[0] === key) || PRESETS[0];
    if (!pre[2]) {
      const pool = PANEL.slice();
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      return pool.slice(0, 3);
    }
    return pre[2].map(id => PANEL.find(p => p.id === id));
  }
  const STEPS = [["intro", "Arrival"], ["pitch", "Pitch"], ["qa", "Q&A"], ["terms", "Terms"], ["decision", "Decision"]];
  const FILLERS = /\b(um+|uh+|like|basically|actually|you know|kind of|sort of|literally)\b/gi;
  const hasP = () => !!(state.profile && state.profile.name);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const TTS = "speechSynthesis" in window;
  let M = null, rec = null, recOn = false, tick = null, lastAI = 0, voiceMap = null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const lakh = n => "Rs " + n + " lakh";

  function avatar(p) {
    return '<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="#e8dfcd"/>' +
      '<path d="M10 120c4-28 26-40 50-40s46 12 50 40z" fill="' + p.cloth + '"/><rect x="52" y="66" width="16" height="16" fill="' + p.skin + '"/>' +
      '<ellipse cx="60" cy="48" rx="21" ry="25" fill="' + p.skin + '"/>' +
      (p.long ? '<path d="M36 52c-4-30 14-38 26-38 16 0 28 10 22 40-2-14-8-24-22-24-12 0-22 6-26 22z" fill="' + p.hair + '"/><path d="M36 52c-2 20 0 30 4 36l6-30zM84 52c2 20 0 30-4 36l-6-30z" fill="' + p.hair + '"/>'
        : '<path d="M38 46c-2-24 12-32 24-32 14 0 24 8 22 32-4-10-10-16-22-16-10 0-20 4-24 16z" fill="' + p.hair + '"/>') +
      '<circle cx="51" cy="50" r="2.4" fill="#222"/><circle cx="69" cy="50" r="2.4" fill="#222"/><path d="M52 63q8 5 16 0" stroke="#7a3d2c" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      (p.glasses ? '<rect x="42" y="43" width="16" height="12" rx="3" fill="none" stroke="#222" stroke-width="2"/><rect x="62" y="43" width="16" height="12" rx="3" fill="none" stroke="#222" stroke-width="2"/><path d="M58 48h4" stroke="#222" stroke-width="2"/>' : '') + '</svg>';
  }

  function inject() {
    const nav = $("#tabs");
    const tab = el("button", "tab", "Pitch Simulator"); tab.dataset.view = "sim";
    nav.insertBefore(tab, nav.querySelector('[data-view="compete"]'));
    const sec = el("section", "view"); sec.id = "view-sim";
    sec.innerHTML = '<div class="view-head"><p class="kicker">Live rehearsal</p><h1>Pitch simulator.</h1>' +
      '<p class="lede">One full investor meeting, start to finish: walk in, pitch your slides, take questions, negotiate terms and hear the decision.</p></div>' +
      '<div id="simSetup" class="panel"></div><div id="simRoom" hidden></div>';
    $("main").insertBefore(sec, $("#view-compete"));
    renderSetup();
  }

  /* ---------- setup ---------- */
  function renderSetup() {
    stopAll(); M = null;
    $("#simRoom").hidden = true; $("#simRoom").innerHTML = "";
    const box = $("#simSetup"); box.hidden = false; box.innerHTML = "";
    box.appendChild(el("h3", "panel-title", "Your panel"));
    const psel = el("select");
    PRESETS.forEach(x => { const o = el("option", null, x[1]); o.value = x[0]; if (x[0] === selPreset) o.selected = true; psel.appendChild(o); });
    const row = el("div", "sim-panelist-row");
    function drawCards() {
      row.innerHTML = "";
      const trio = PRESETS.find(x => x[0] === psel.value)[2];
      (trio ? trio.map(id => PANEL.find(p => p.id === id)) : PANEL).forEach(p => { const c = el("div", "sim-pcard"); c.innerHTML = '<div class="sim-av">' + avatar(p) + '</div>'; c.appendChild(el("strong", null, p.name)); c.appendChild(el("span", null, p.role)); row.appendChild(c); });
    }
    psel.addEventListener("change", () => { selPreset = psel.value; drawCards(); });
    drawCards();
    box.appendChild(psel);
    box.appendChild(row);
    const last = state.sim && state.sim.result;
    if (last) box.appendChild(el("p", "hint", "Last meeting: " + last.total + " out of 100" + (last.deal ? ", deal closed." : ".") + " Beat it."));
    box.appendChild(el("p", "hint", "The meeting runs on your pitch deck (" + (state.deck ? "the one you generated" : "a starter deck from your briefing") + "). The panel arrives, you pitch slide by slide, then Q&A, terms and a decision. About ten minutes."));
    const opts = el("div", "sim-opts");
    const len = el("label", null, "Pitch length");
    const sel = el("select"); [["120", "2 minutes"], ["180", "3 minutes"], ["300", "5 minutes"]].forEach((o, i) => { const x = el("option", null, o[1]); x.value = o[0]; if (i === 1) x.selected = true; sel.appendChild(x); }); len.appendChild(sel);
    const v = el("label", "sim-check"); const vc = el("input"); vc.type = "checkbox"; vc.checked = TTS; vc.disabled = !TTS; v.append(vc, document.createTextNode(TTS ? " Panel speaks out loud" : " Voice not supported here (text only)"));
    const m = el("label", "sim-check"); const mc = el("input"); mc.type = "checkbox"; mc.disabled = !SR; m.append(mc, document.createTextNode(SR ? " I will speak (microphone)" : " Microphone not supported here (typing works)"));
    const lv = el("label", null, "Panel mood"); const lsel = el("select"); [["friendly", "Friendly"], ["standard", "Realistic"], ["tough", "Tough, like a real Monday"]].forEach((o, i) => { const x = el("option", null, o[1]); x.value = o[0]; if (i === 1) x.selected = true; lsel.appendChild(x); }); lv.appendChild(lsel);
    opts.append(len, lv, v, m); box.appendChild(opts);
    const go = el("button", "btn btn-gold", "Walk into the meeting"); go.type = "button";
    go.addEventListener("click", () => start({ level: lsel.value, secs: Number(sel.value), voice: vc.checked, mic: mc.checked, panel: psel.value }));
    const r = el("div", "form-actions"); r.appendChild(go); box.appendChild(r);
  }

  /* ---------- meeting shell ---------- */
  function getSlides() {
    let d = state.deck && state.deck.slides && state.deck.slides.length ? state.deck : null;
    if (!d && typeof localDeck === "function") d = localDeck();
    return (d ? d.slides : []).map(s => ({ kicker: s.kicker || "", title: s.title || "", bullets: s.bullets || [] }));
  }
  function start(cfg) {
    const slides = getSlides();
    M = { cfg: cfg, panel: resolvePanel(cfg.panel), phase: "intro", slides: slides, si: 0, slideText: slides.map(() => ""), slideSecs: slides.map(() => 0), slideT0: 0, intro: "", pitchT0: 0, pitchSecs: 0, qIndex: 0, answers: [], log: [], speaker: null, plan: null, offer: null, terms: null, negotiated: null, outcome: null, busy: false, lastTyped: Date.now() };
    $("#simSetup").hidden = true;
    const room = $("#simRoom"); room.hidden = false; room.innerHTML = "";
    const wrap = el("div", "panel meet");
    const tiles = el("div", "meet-tiles");
    M.panel.forEach(p => { const t = el("div", "tile"); t.id = "tile-" + p.id; t.innerHTML = '<div class="tile-av">' + avatar(p) + '<span class="tile-bars"><i></i><i></i><i></i></span></div><div class="tile-meta"><strong>' + p.name + '</strong><span>' + p.role + '</span></div><div class="tile-cue" id="cue-' + p.id + '"></div>'; tiles.appendChild(t); });
    wrap.appendChild(tiles);
    const bar = el("div", "meet-bar");
    const steps = el("div", "steps-bar"); steps.id = "mSteps";
    STEPS.forEach(s => { const i = el("span", null, s[1]); i.dataset.p = s[0]; steps.appendChild(i); });
    bar.appendChild(steps); bar.appendChild(el("span", "clock", "")); bar.lastChild.id = "mClock";
    wrap.appendChild(bar);
    const sub = el("div", "meet-sub"); sub.id = "mSub"; wrap.appendChild(sub);
    const stage = el("div", "meet-stage"); stage.id = "mStage"; wrap.appendChild(stage);
    const foot = el("div", "sim-foot");
    const mute = el("button", "side-link", cfg.voice ? "Mute the panel" : "Unmute the panel"); mute.type = "button"; if (!TTS) mute.hidden = true;
    mute.addEventListener("click", () => { cfg.voice = !cfg.voice; if (!cfg.voice && TTS) speechSynthesis.cancel(); mute.textContent = cfg.voice ? "Mute the panel" : "Unmute the panel"; });
    const leave = el("button", "side-link", "Leave the meeting"); leave.type = "button"; leave.addEventListener("click", renderSetup);
    foot.append(mute, leave); wrap.appendChild(foot);
    room.appendChild(wrap);
    clearInterval(tick); tick = setInterval(onTick, 1000);
    runIntro();
  }
  function setPhase(ph) {
    M.phase = ph;
    const order = STEPS.map(s => s[0]);
    $$("#mSteps span").forEach(s => { const i = order.indexOf(s.dataset.p); s.className = i < order.indexOf(ph) ? "done" : i === order.indexOf(ph) ? "on" : ""; });
  }
  function setCue(p, text) { const c = $("#cue-" + p.id); if (c) c.textContent = text; }
  function allCues(text) { (M ? M.panel : PANEL).forEach(p => setCue(p, text)); }
  function stage() { const s = $("#mStage"); s.innerHTML = ""; return s; }
  function thinking(msg) { const s = $("#mSub"); s.innerHTML = "<span class='spinner'></span>" + esc(msg); }

  /* ---------- voice ---------- */
  function loadVoices() {
    if (!TTS) return;
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    if (!vs.length) return;
    const score = v => (/natural|neural|online/i.test(v.name) ? 6 : 0) + (/premium|enhanced/i.test(v.name) ? 5 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/siri/i.test(v.name) ? 4 : 0) + (/en-(IN|US|GB)/i.test(v.lang) ? 1 : 0) - (/espeak|compact/i.test(v.name) ? 5 : 0);
    const FEM = /(aria|jenny|zira|samantha|karen|moira|tessa|susan|fiona|victoria|female|libby|sonia|neerja|heera|veena|natasha|clara|emma|michelle|ana)/i;
    const MAL = /(guy|david|mark|alex|fred|daniel|george|ryan|male|thomas|prabhat|ravi|davis|eric|brian|christopher|aaron|oliver)/i;
    const sorted = vs.slice().sort((a, b) => score(b) - score(a));
    const f = sorted.filter(v => FEM.test(v.name) && !MAL.test(v.name)), m = sorted.filter(v => MAL.test(v.name));
    const pick = (list, i) => list[i] || list[0] || sorted[i % sorted.length] || sorted[0];
    voiceMap = {}; let fi = 0, mi = 0;
    PANEL.forEach(p => { voiceMap[p.id] = p.gender === "f" ? pick(f, fi++) : pick(m, mi++); });
  }
  if (TTS) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  function speakChunks(p, text) {
    return new Promise(res => {
      let done = false; const end = () => { if (!done) { done = true; res(); } };
      try {
        speechSynthesis.cancel();
        if (!voiceMap) loadVoices();
        const chunks = text.match(/[^.!?…]+[.!?…]*/g) || [text];
        chunks.forEach((c, i) => {
          const u = new SpeechSynthesisUtterance(c.trim());
          if (voiceMap && voiceMap[p.id]) { u.voice = voiceMap[p.id]; u.lang = u.voice.lang; }
          u.pitch = p.pitch; u.rate = p.rate * (/[?]$/.test(c.trim()) ? 0.97 : 1);
          if (i === chunks.length - 1) { u.onend = end; u.onerror = end; }
          speechSynthesis.speak(u);
        });
        setTimeout(end, 5000 + text.length * 90);
      } catch (e) { end(); }
    });
  }
  async function say(p, text, cue) {
    if (!M) return;
    M.log.push({ who: p.name, text: text });
    if (cue) setCue(p, cue);
    const s = $("#mSub"); s.innerHTML = ""; s.appendChild(el("strong", null, p.name)); s.appendChild(el("p", null, text));
    M.panel.forEach(x => { const t = $("#tile-" + x.id); if (t) t.classList.toggle("speaking", x.id === p.id); });
    if (TTS && M.cfg.voice) await speakChunks(p, text); else await sleep(Math.min(6000, 900 + text.length * 45));
    M.panel.forEach(x => { const t = $("#tile-" + x.id); if (t) t.classList.remove("speaking"); });
    await sleep(250);
  }

  /* ---------- 1. arrival ---------- */
  async function runIntro() {
    setPhase("intro"); allCues("settles in"); stage();
    const [maya, dev, anika] = M.panel;
    await say(maya, "Hi, come on in. Grab a seat, there's water on the table. Thanks for making time.", "smiles, gestures to the chair");
    await say(dev, "Hey. I'm " + dev.first + ". " + dev.intro + " I've read the one-liner, but I'd rather hear it from you.", "shakes your hand");
    await say(anika, "And I'm " + anika.first + ". " + anika.intro + " Before we get into slides, tell us a little about you. Who are you, and why this problem?", "leans in, warm");
    if (!M) return;
    const s = stage();
    const ta = el("textarea"); ta.id = "mInput"; ta.rows = 3; ta.placeholder = "Introduce yourself in a few sentences. Who you are, and why you care about this problem.";
    ta.addEventListener("input", () => { M.lastTyped = Date.now(); });
    s.appendChild(ta); micRow(s, "Introduce yourself", async () => {
      const t = ta.value.trim(); if (t.length < 15) { toast("Say a little more about yourself."); return; }
      lowerMic(); M.intro = t; M.log.push({ who: "You", text: t });
      stage(); await say(maya, "Lovely. That helps. Alright, the floor is yours. Slides are up. Take your time, but keep an eye on the clock.", g(maya, "nods, opens her notebook", "nods, opens his notebook"));
      runPitch();
    });
    ta.focus();
  }
  function micRow(parent, label, onGo, extra) {
    const ctl = el("div", "meet-ctl");
    if (SR && M.cfg.mic) { const mic = el("button", "btn btn-ghost", "Speak"); mic.type = "button"; mic.id = "mMic"; mic.addEventListener("click", toggleMic); ctl.appendChild(mic); }
    if (extra) extra.forEach(x => ctl.appendChild(x));
    const go = el("button", "btn btn-gold", label); go.type = "button"; go.id = "mGo"; go.addEventListener("click", onGo); ctl.appendChild(go);
    parent.appendChild(ctl);
  }

  /* ---------- 2. pitch ---------- */
  const SLIDE_CUES = { problem: [2, "nods slowly"], solution: [0, "tilts her head"], product: [1, "leans forward"], market: [0, "raises an eyebrow"], "business model": [1, "takes notes"], "go-to-market": [1, "frowns, thinking"], competition: [1, "folds his arms"], roadmap: [2, "nods"], team: [2, "smiles"], "the ask": [0, "puts down her pen"] };
  function runPitch() {
    setPhase("pitch"); allCues("watches the screen");
    $("#mSub").innerHTML = ""; M.pitchT0 = Date.now(); M.slideT0 = Date.now();
    const s = stage(); s.classList.add("pitching");
    const grid = el("div", "pitch-grid");
    const deckBox = el("div", "pitch-deck"); deckBox.id = "pDeck";
    const side = el("div", "pitch-side");
    const ta = el("textarea"); ta.id = "mInput"; ta.rows = 6;
    ta.addEventListener("input", () => { M.slideText[M.si] = ta.value; M.lastTyped = Date.now(); });
    side.appendChild(el("label", "pitch-lab", "What you are saying on this slide")); side.lastChild.appendChild(ta);
    grid.append(deckBox, side); s.appendChild(grid);
    const prev = el("button", "btn btn-ghost", "Previous"); prev.type = "button"; prev.addEventListener("click", () => gotoSlide(M.si - 1));
    const next = el("button", "btn btn-ghost", "Next slide"); next.type = "button"; next.id = "pNext"; next.addEventListener("click", () => gotoSlide(M.si + 1));
    micRow(s, "Finish pitch", finishPitch, [prev, next]);
    renderSlide();
  }
  function renderSlide() {
    const sl = M.slides[M.si], box = $("#pDeck"); if (!sl) return;
    box.innerHTML = "";
    box.appendChild(el("div", "slide-num", (M.si + 1) + " / " + M.slides.length));
    box.appendChild(el("div", "slide-kicker", sl.kicker)); box.appendChild(el("div", "slide-title", sl.title));
    const ul = el("ul", "slide-bullets"); sl.bullets.forEach(b => ul.appendChild(el("li", null, b))); box.appendChild(ul);
    $("#mInput").value = M.slideText[M.si] || "";
    $("#mInput").placeholder = "Say it out loud, or type what you would say.";
    const nx = $("#pNext"); if (nx) nx.disabled = M.si >= M.slides.length - 1;
    const c = SLIDE_CUES[(sl.kicker || "").toLowerCase()];
    if (c) { M.panel.forEach((p, i) => setCue(p, i === c[0] ? c[1] : "watches")); }
  }
  function gotoSlide(i) {
    if (!M || i < 0 || i >= M.slides.length) return;
    M.slideSecs[M.si] += Math.round((Date.now() - M.slideT0) / 1000); M.slideT0 = Date.now();
    lowerMic(); M.si = i; renderSlide(); $("#mInput").focus();
  }
  async function finishPitch() {
    if (!M || M.busy) return;
    M.slideSecs[M.si] += Math.round((Date.now() - M.slideT0) / 1000);
    M.slideText[M.si] = $("#mInput").value; lowerMic();
    const said = M.slideText.join(" ").trim();
    if (said.length < 40) { toast("Say a bit more about your slides first."); return; }
    M.pitchSecs = Math.round((Date.now() - M.pitchT0) / 1000);
    M.log.push({ who: "You", text: "[pitch] " + M.slides.map((s, i) => s.kicker + ": " + (M.slideText[i] || "")).join(" | ") });
    M.busy = true; stage().classList.remove("pitching");
    await say(M.panel[1], "Okay. Thank you. Give us a second to talk this through.", "glances at the others");
    setPhase("qa"); M.panel[0] && allCues("whispers, comparing notes");
    thinking("The panel is conferring…");
    M.plan = await panelPlan();
    M.busy = false;
    await reactions();
  }

  /* ---------- AI call A: the panel's whole plan ---------- */
  function pitchBlock() { return "Founder intro: " + M.intro + "\n" + M.slides.map((s, i) => "Slide " + (i + 1) + " (" + s.kicker + ", " + s.title + "): " + (M.slideText[i] || "(said nothing)")).join("\n"); }
  async function gate() { const w = lastAI + GAP_MS - Date.now(); if (w > 0) await sleep(Math.min(w, GAP_MS)); lastAI = Date.now(); }
  async function panelPlan() {
    let plan = null;
    try {
      await gate();
      const j = await aiJSON([
        { role: "system", content: "You are three investors in a live pitch meeting (" + (M.cfg.level === "tough" ? "mood: tough, sceptical, interrupt vague claims, hard to impress" : M.cfg.level === "friendly" ? "mood: warm and encouraging but still honest" : "mood: realistic") + ") with a student founder: " + M.panel.map(p => p.blurb).join(", ") + ". Write every line the way people actually talk out loud: contractions, short sentences, an occasional 'Hmm' or 'Right', no lists, no markdown, under 40 words per line. " + (hasP() ? "Venture: " + state.profile.name + ", " + state.profile.oneliner : "") },
        { role: "user", content: pitchBlock().slice(0, 4500) + "\n\nReturn JSON exactly: " + planShape() + ". amount is the cheque in Rs lakh (3 to 25), equity is percent (5 to 15). Be honest: most student pitches are not yet investable, so invest is false unless the pitch showed real evidence." }
      ]);
      const R = (j.reactions || []).filter(x => x && x.line), Q = (j.questions || []).filter(x => x && x.line);
      if (R.length >= 2 && Q.length >= 3) plan = { reactions: R, questions: Q, invest: !!j.invest, amount: Math.max(3, Math.min(25, Math.round(Number(j.amount) || 8))), equity: Math.max(4, Math.min(20, Math.round((Number(j.equity) || 10) * 10) / 10)), condition: String(j.condition || ""), votes: j.votes || {} };
    } catch (e) { plan = null; }
    return plan || localPlan();
  }
  function planShape() {
    const [a, b, c] = M.panel.map(p => p.first);
    return '{"reactions":[{"who":"' + a + '","cue":"2-5 word body language","line":"first reaction to the pitch"},{"who":"' + b + '","cue":"","line":""},{"who":"' + c + '","cue":"","line":""}],"questions":[{"who":"' + b + '","line":"specific question about something they said"},{"who":"' + c + '","line":""},{"who":"' + a + '","line":""},{"who":"' + b + '","line":"closing question about the ask and the next 90 days"}],"invest":boolean,"amount":number,"equity":number,"condition":"one condition they would attach, spoken style","votes":{"' + a + '":"in or out or maybe","' + b + '":"","' + c + '":""}}';
  }
  function localPlan() {
    const t = M.slideText.join(" "), nums = (t.match(/\d/g) || []).length, cust = /(student|customer|interview|spoke|talked|paid|pilot)/i.test(t);
    const invest = nums >= (M.cfg.level === "tough" ? 12 : M.cfg.level === "friendly" ? 5 : 8) && cust && t.length > 300;
    return {
      reactions: [
        { who: M.panel[0].first, cue: nums > 4 ? "writes a number down" : "arms crossed", line: nums > 4 ? "Hm. Okay. There are some real numbers in there, which I like. I want to poke at them." : "Right. I heard a story. I didn't hear much proof yet." },
        { who: M.panel[1].first, cue: "leans back", line: "I like the problem. What I can't tell yet is whether you can actually make money on each order." },
        { who: M.panel[2].first, cue: cust ? "nods slowly" : "tilts head", line: cust ? "I liked that you've spoken to real people. That matters to me." : "The pain sounds real. I'd like to know you've actually talked to the people who have it." }
      ],
      questions: [
        { who: M.panel[1].first, line: "Walk me through one customer. What do they pay you, and what does it cost you to serve them?" },
        { who: M.panel[2].first, line: "How many real people have you spoken to, and what did they actually say? Not what you hoped they'd say." },
        { who: M.panel[0].first, line: "Why you? What do you have that a better funded team doesn't?" },
        { who: M.panel[1].first, line: "Last one. What's the first thing you'd do with the money, and what number proves it worked in ninety days?" }
      ],
      invest: invest, amount: invest ? 10 : 5, equity: invest ? 10 : 8, condition: "We'd want a first customer cohort running within sixty days.", votes: { [M.panel[0].first]: invest ? "in" : "maybe", [M.panel[1].first]: invest ? "in" : "out", [M.panel[2].first]: "in" }, local: true
    };
  }
  const byName = n => M.panel.find(p => p.first.toLowerCase() === String(n || "").toLowerCase().split(" ")[0]) || M.panel[0];

  /* ---------- 3. reactions and Q&A ---------- */
  async function reactions() {
    for (const r of M.plan.reactions.slice(0, 3)) { const p = byName(r.who); await say(p, r.line, r.cue || "listens"); }
    await say(M.panel[0], "Okay. A few questions from us, if that's alright.", g(M.panel[0], "picks up her pen", "picks up his pen"));
    askNext();
  }
  async function askNext() {
    if (!M) return;
    const q = M.plan.questions[M.qIndex]; if (!q) return qaDone();
    const p = byName(q.who); M.lastQ = q.line;
    M.panel.forEach(x => { if (x !== p) setCue(x, "watches " + p.first); });
    await say(p, q.line, "looks right at you");
    if (!M) return;
    const s = stage();
    const ta = el("textarea"); ta.id = "mInput"; ta.rows = 4; ta.placeholder = "Your answer. Be specific. Numbers beat adjectives.";
    ta.addEventListener("input", () => { M.lastTyped = Date.now(); }); s.appendChild(ta);
    M.qT0 = Date.now(); setCue(p, "waits for your answer");
    micRow(s, M.qIndex === M.plan.questions.length - 1 ? "Final answer" : "Answer", async () => {
      const t = ta.value.trim(); if (t.length < 15) { toast("Say a bit more first."); return; }
      lowerMic(); M.answers.push({ q: q.line, a: t, secs: Math.round((Date.now() - M.qT0) / 1000) }); M.log.push({ who: "You", text: t }); M.qIndex += 1;
      stage();
      const strong = /\d/.test(t) && t.length > 90;
      await say(p, strong ? ["Okay, that's helpful.", "Right. That's a real answer.", "Good. Specific. I like that."][M.qIndex % 3] : t.length < 70 ? ["Hm. That was thin.", "Okay. I was hoping for more detail there.", "Right. Not much to hold on to."][M.qIndex % 3] : ["Okay. Fair.", "Mm-hm. Noted.", "Alright, I follow."][M.qIndex % 3], strong ? "nods, makes a note" : "keeps a straight face");
      askNext();
    });
    ta.focus();
  }
  function qaDone() { runTerms(); }

  /* ---------- 4. terms ---------- */
  async function runTerms() {
    setPhase("terms"); stage();
    const pl = M.plan, [maya, dev, anika] = M.panel;
    allCues("heads together");
    await say(maya, "Okay. Thank you. Give us a minute, we're going to talk quietly.", "turns to " + dev.first);
    await sleep(900);
    if (!pl.invest) { await say(dev, "So, honest answer. It's a no for today. I don't want you to hear that as a no forever, though.", g(dev, "shakes her head slowly", "shakes his head slowly")); M.outcome = { deal: false }; return runDecision(); }
    M.terms = { amount: pl.amount, equity: pl.equity };
    await say(dev, "We talked it over, and we're interested. Here's what we'd do. " + lakh(pl.amount) + " for " + pl.equity + " percent of the company.", "slides a paper across");
    if (pl.condition) await say(anika, pl.condition, "nods");
    await say(maya, "That's the offer. What do you think?", g(maya, "folds her hands", "folds his hands"));
    offerUI();
  }
  function offerUI(msg) {
    const s = stage(), t = M.terms;
    const card = el("div", "offer");
    card.innerHTML = "<span>On the table</span><strong>" + lakh(t.amount) + " for " + t.equity + "% equity</strong>";
    s.appendChild(card);
    const row = el("div", "meet-ctl");
    const acc = el("button", "btn btn-gold", "Accept"); acc.type = "button"; acc.addEventListener("click", () => accept());
    const dec = el("button", "btn btn-ghost", "Walk away"); dec.type = "button"; dec.addEventListener("click", () => { stage(); M.outcome = { deal: false, walked: true }; say(M.panel[0], "Understood. We respect that. Thank you for your time.", "nods politely").then(runDecision); });
    row.append(dec);
    if (!M.negotiated) {
      const ctr = el("button", "btn btn-ghost", "Counter"); ctr.type = "button";
      const form = el("div", "counter"); form.hidden = true;
      form.innerHTML = '<label>Amount you want (Rs lakh)<input id="cAmt" type="number" min="1" value="' + t.amount + '"></label><label>Equity you will give (%)<input id="cEq" type="number" min="1" step="0.5" value="' + t.equity + '"></label>';
      const send = el("button", "btn btn-gold", "Send counter"); send.type = "button"; send.addEventListener("click", () => counter(Number($("#cAmt").value), Number($("#cEq").value)));
      form.appendChild(send);
      ctr.addEventListener("click", () => { form.hidden = !form.hidden; });
      row.append(ctr); s.appendChild(form);
    }
    row.append(acc); s.appendChild(row);
  }
  async function counter(a, e) {
    if (!(a > 0) || !(e > 0)) { toast("Enter an amount and an equity percentage."); return; }
    stage(); const O = M.plan.amount, E = M.plan.equity, [maya, dev, anika] = M.panel;
    M.negotiated = { askAmount: a, askEquity: e };
    await say(dev, "Hm. " + lakh(a) + " for " + e + " percent. Let me think about that.", g(dev, "rubs her chin", "rubs his chin"));
    if (a <= O * 1.15 && e >= E * 0.9) { M.terms = { amount: a, equity: e }; M.negotiated.result = "accepted"; await say(maya, "That's reasonable. We can live with that.", "smiles"); }
    else if (a > O * 1.8 || e < E * 0.6) { M.negotiated.result = "refused"; await say(anika, "I'll be straight with you. That's a stretch for where the company is. The original offer is the best we can do.", g(anika, "shakes her head, kindly", "shakes his head, kindly")); }
    else { const na = Math.round((a + O) / 2), ne = Math.round(((e + E) / 2) * 10) / 10; M.terms = { amount: na, equity: ne }; M.negotiated.result = "middle"; await say(maya, "Let's meet in the middle. " + lakh(na) + " for " + ne + " percent. That's where we can go.", "taps the table once"); }
    offerUI();
  }
  async function accept() {
    stage(); M.outcome = { deal: true, terms: M.terms };
    await say(M.panel[1], "Great. Then we have a deal, " + lakh(M.terms.amount) + " for " + M.terms.equity + " percent, subject to paperwork.", "stands and shakes your hand");
    runDecision();
  }

  /* ---------- 5. decision ---------- */
  async function runDecision() {
    setPhase("decision"); stage(); const pl = M.plan, o = M.outcome;
    for (const p of M.panel) {
      const v = String((pl.votes && (pl.votes[p.first] || pl.votes[p.name])) || (o.deal ? "in" : "out")).toLowerCase();
      const line = o.deal ? (v === "out" ? "I was the cautious one in the room, but I'm in. Don't make me regret it." : v === "maybe" ? "I had doubts, honestly. You answered enough of them. I'm in." : "I'm in. Genuinely. I liked how you handled the hard questions.")
        : (v === "in" ? "I wanted to back you, I'll say that. The numbers just weren't there yet." : v === "maybe" ? "Close, but not yet. Come back with proof and I'll listen." : "It's a pass for now. The idea's fine. The evidence isn't there yet.");
      await say(p, line, o.deal ? "smiles" : "looks apologetic");
    }
    await say(M.panel[0], o.deal ? "Welcome aboard. Our team will send the paperwork this week. Go build something people want." : "Thanks for coming in. Go get ten paying customers, and you know where to find us.", o.deal ? "shakes your hand" : "stands, nods");
    conclude();
  }

  /* ---------- feedback ---------- */
  function delivery() {
    const words = s => (s.trim().match(/\S+/g) || []).length, said = M.slideText.join(" "), pw = words(said);
    const all = said + " " + M.intro + " " + M.answers.map(a => a.a).join(" ");
    return { pitchSecs: M.pitchSecs, limit: M.cfg.secs, wpm: M.pitchSecs > 0 ? Math.round(pw / (M.pitchSecs / 60)) : 0, fillers: (all.match(FILLERS) || []).length, numbers: (all.match(/\d[\d,.]*/g) || []).length, avgAns: Math.round(M.answers.reduce((a, x) => a + words(x.a), 0) / Math.max(1, M.answers.length)), slideSecs: M.slideSecs.slice(), slides: M.slides.map(s => s.kicker) };
  }
  function localScore(d) {
    const cl = s => Math.max(8, Math.min(72, Math.round(s)));
    const all = (M.slideText.join(" ") + " " + M.answers.map(a => a.a).join(" ")).toLowerCase(), has = r => r.test(all);
    const sc = { Clarity: cl(28 + Math.min(d.avgAns, 50) * 0.5 - d.fillers * 2), Market: cl(22 + (has(/(student|customer|user|people|hostel|market)/) ? 12 : 0) + d.numbers * 3), Traction: cl(15 + (has(/(paid|pilot|signed|waitlist|interview|sold|revenue)/) ? 16 : 0) + d.numbers * 2), Team: cl(24 + (has(/(i built|i have|experience|worked|shipped|my team|co-?founder)/) ? 16 : 0)), Ask: cl(18 + (has(/(raise|₹|rs |lakh|\$|months?|90 days|milestone)/) ? 20 : 0)) };
    const total = Math.round(Object.values(sc).reduce((a, b) => a + b, 0) / 5);
    const FIX = { Clarity: "Lead every answer with the point. One sentence, then the proof.", Market: "Name the exact customer and a number for how many you can reach.", Traction: "Get proof before the next pitch: ten interviews, a waitlist or one paid pilot. Quote the number.", Team: "Say why you can build this: what you have shipped and who is helping.", Ask: "State how much you need, what it buys and the number that proves it worked in 90 days." };
    return { scores: sc, total: total, verdict: M.outcome && M.outcome.deal ? "You got to a deal. The scores show where a sharper pitch would have got better terms." : "The panel liked parts of it but wanted more evidence than you gave them. The gaps are fixable.", fixes: Object.keys(sc).sort((a, b) => sc[a] - sc[b]).slice(0, 3).map(k => FIX[k]), panel: [{ name: M.panel[0].name, comment: "I heard a story. I need the proof behind it." }, { name: M.panel[1].name, comment: d.numbers > 5 ? "Some numbers, good. Show me the unit economics." : "Too few numbers. Come back with a pilot result." }, { name: M.panel[2].name, comment: "The problem sounds real. Show me you have talked to the people who have it." }], local: true };
  }
  async function conclude() {
    if (!M) return; stopAll(); allCues("gathers papers");
    thinking("Preparing your feedback…");
    const d = delivery(); let res = null;
    try {
      await gate();
      const tr = M.log.map(l => l.who + ": " + l.text).join("\n").slice(0, 6500);
      const j = await aiJSON([
        { role: "system", content: "You are the three-person investor panel (" + M.panel.map(p => p.name).join(", ") + ") giving a student founder honest feedback after a full pitch meeting. Honest scores: most student pitches land 30 to 60. Speak plainly, the way a person would." },
        { role: "user", content: tr + "\nOutcome: " + (M.outcome.deal ? "deal agreed at " + lakh(M.terms.amount) + " for " + M.terms.equity + "%" : "no deal") + '\n\nReturn JSON exactly: {"scores":{"Clarity":n,"Market":n,"Traction":n,"Team":n,"Ask":n},"verdict":string,"fixes":[string,string,string],"panel":[{"name":"' + M.panel[0].name + '","comment":string},{"name":"' + M.panel[1].name + '","comment":string},{"name":"' + M.panel[2].name + '","comment":string}]}. Scores 0-100. verdict: 2 sentences specific to what they said. comment: one sentence each in that person\'s voice. fixes: three concrete things to do before the next pitch.' }
      ]);
      const sc = {}; ["Clarity", "Market", "Traction", "Team", "Ask"].forEach(k => { sc[k] = Math.max(0, Math.min(100, Math.round(Number(j.scores && j.scores[k]) || 0))); });
      if (Object.values(sc).some(v => v > 0) && j.verdict) res = { scores: sc, total: Math.round(Object.values(sc).reduce((a, b) => a + b, 0) / 5), verdict: String(j.verdict), fixes: (j.fixes || []).slice(0, 3).map(String), panel: (j.panel || []).slice(0, 3).map(x => ({ name: String(x.name || ""), comment: String(x.comment || "") })) };
    } catch (e) { res = null; }
    if (!res) res = localScore(d);
    res.delivery = d; res.transcript = M.log.slice(); res.outcome = M.outcome; res.negotiated = M.negotiated; res.terms = M.terms; res.offer = M.plan && M.plan.invest ? { amount: M.plan.amount, equity: M.plan.equity } : null;
    res.answers = M.answers.map(a => ({ q: a.q, a: a.a })); res.level = M.cfg.level; const hist = (state.sim && state.sim.hist) || []; res.prev = hist.slice(-5).map(h => h.total); hist.push({ total: res.total, deal: !!(M.outcome && M.outcome.deal), t: Date.now() }); state.sim = { result: { total: res.total, deal: !!(M.outcome && M.outcome.deal) }, hist: hist.slice(-12) }; saveState();
    renderFeedback(res);
  }
  function renderFeedback(r) {
    stopAll();
    const room = $("#simRoom"); room.innerHTML = ""; room.hidden = false; $("#simSetup").hidden = true;
    const p = el("div", "panel sim-result");
    const head = el("div", "sim-score"); head.appendChild(el("div", "sim-big", String(r.total)));
    const side = el("div"); side.appendChild(el("strong", null, r.outcome && r.outcome.deal ? "Deal: " + lakh(r.terms.amount) + " for " + r.terms.equity + "%" : r.outcome && r.outcome.walked ? "You walked away from the offer" : "No deal this time")); side.appendChild(el("p", null, r.verdict)); head.appendChild(side); p.appendChild(head);
    const bars = el("div", "sim-bars");
    Object.keys(r.scores).forEach(k => { const row = el("div", "sim-bar"); row.appendChild(el("span", null, k)); const t = el("i"), f = el("b"); f.style.width = r.scores[k] + "%"; t.appendChild(f); row.appendChild(t); row.appendChild(el("em", null, String(r.scores[k]))); bars.appendChild(row); });
    p.appendChild(bars);
    p.appendChild(el("h3", "panel-title", "What each of them thought"));
    const pc = el("div", "sim-comments");
    (r.panel || []).forEach((c, i) => { const pp = PANEL.find(x => x.name === c.name) || PANEL[i % 3]; const row = el("div", "sim-comment"); const av = el("div", "sim-av sm"); av.innerHTML = avatar(pp); row.appendChild(av); const t = el("div"); t.appendChild(el("strong", null, pp.name)); t.appendChild(el("p", null, c.comment)); row.appendChild(t); pc.appendChild(row); });
    p.appendChild(pc);
    const d = r.delivery; p.appendChild(el("h3", "panel-title", "How you delivered it"));
    const st = el("div", "sim-stats"), over = d.pitchSecs - d.limit;
    const rows = [["Pitch length", d.pitchSecs + "s of " + d.limit + "s" + (over > 5 ? " (" + over + "s over)" : "")], ["Pace", d.wpm ? d.wpm + " words a minute" : "n/a"], ["Filler words", String(d.fillers)], ["Numbers quoted", String(d.numbers)], ["Average answer", d.avgAns + " words"]];
    const slow = (d.slideSecs || []).map((s, i) => [s, d.slides[i]]).sort((a, b) => b[0] - a[0])[0];
    if (slow && slow[0] > 0) rows.push(["Longest on a slide", slow[1] + " (" + slow[0] + "s)"]);
    if (r.offer) rows.push(["Offer on the table", lakh(r.offer.amount) + " for " + r.offer.equity + "%"]);
    if (r.negotiated) rows.push(["Your counter", lakh(r.negotiated.askAmount) + " for " + r.negotiated.askEquity + "% (" + (r.negotiated.result === "accepted" ? "accepted" : r.negotiated.result === "middle" ? "met in the middle" : "refused") + ")"]);
    rows.forEach(x => st.appendChild(statRow(x[0], x[1]))); p.appendChild(st);
    if (r.answers && r.answers.length) {
      p.appendChild(el("h3", "panel-title", "Your answers, one by one"));
      r.answers.forEach(a => {
        const w = (a.a || "").trim().split(/\s+/).filter(Boolean).length, hasNum = /\d/.test(a.a || ""), hedge = /(maybe|i think|kind of|sort of|probably|i guess)/i.test(a.a || "");
        const tags = []; tags.push(hasNum ? "Has a number" : "No number"); tags.push(w < 12 ? "Too short" : w > 90 ? "Too long" : "Good length"); if (hedge) tags.push("Hedging");
        const b = el("div", "ans-card"); b.appendChild(el("p", "ans-q", a.q)); b.appendChild(el("p", "ans-a", a.a)); const tg = el("div", "ans-tags"); tags.forEach(x => tg.appendChild(el("span", /^(No number|Too|Hedging)/.test(x) ? "bad" : "ok", x))); b.appendChild(tg); p.appendChild(b);
      });
    }
    if (r.prev && r.prev.length) {
      const last = r.prev[r.prev.length - 1], dl = r.total - last;
      p.appendChild(el("h3", "panel-title", "Your progress"));
      p.appendChild(el("p", "hint", "Earlier scores: " + r.prev.join(", ") + ". This one is " + r.total + (dl > 0 ? ", up " + dl + " on last time." : dl < 0 ? ", down " + (-dl) + " on last time." : ", level with last time.")));
    }
    p.appendChild(el("h3", "panel-title", "Fix these before the next pitch"));
    const ol = el("ol", "steps"); (r.fixes || []).forEach(f => ol.appendChild(el("li", null, f))); p.appendChild(ol);
    const row = el("div", "form-actions");
    const again = el("button", "btn btn-gold", "Run the meeting again"); again.type = "button"; again.addEventListener("click", renderSetup);
    const tr = el("button", "btn btn-ghost", "Copy transcript"); tr.type = "button";
    tr.addEventListener("click", () => { const t = (r.transcript || []).map(l => l.who + ": " + l.text).join("\n\n") + "\n\nScore " + r.total + "/100. " + r.verdict; if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast("Transcript copied."), () => toast("Could not copy.")); });
    const dl2 = el("button", "btn btn-ghost", "Download transcript"); dl2.type = "button"; dl2.addEventListener("click", () => { const t = (r.transcript || []).map(l => l.who + ": " + l.text).join("\n\n") + "\n\nScore " + r.total + "/100. " + r.verdict; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/plain" })); a.download = "pitch-meeting.txt"; document.body.appendChild(a); a.click(); a.remove(); });
    row.append(again, tr, dl2); p.appendChild(row); room.appendChild(p); window.scrollTo({ top: 0 });
  }

  /* ---------- timer, mic ---------- */
  function onTick() {
    if (!M) return; const c = $("#mClock"); if (!c) return;
    if (M.phase === "pitch") {
      const left = M.cfg.secs - (Date.now() - M.pitchT0) / 1000, over = left < 0, a = Math.abs(Math.round(left));
      c.textContent = (over ? "+" : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0"); c.classList.toggle("over", over);
      if (over && Math.round(-left) === 1) setCue(M.panel[0], g(M.panel[0], "checks her watch", "checks his watch"));
      const idle = (Date.now() - M.lastTyped) / 1000, txt = ($("#mInput") || {}).value || "";
      if (idle > 14 && txt.length > 0 && !M.speaker) setCue(M.panel[1], g(M.panel[1], "checks her phone", "checks his phone"));
    } else c.textContent = "";
  }
  function lowerMic() { if (recOn) toggleMic(); }
  function toggleMic() {
    const b = $("#mMic");
    if (recOn) { try { rec.stop(); } catch (e) {} recOn = false; if (b) { b.textContent = "Speak"; b.classList.remove("live"); } return; }
    if (!SR) return;
    try {
      rec = new SR(); rec.continuous = true; rec.interimResults = true; rec.lang = "en-IN";
      const inp = $("#mInput"); if (!inp) return; let base = inp.value ? inp.value.trim() + " " : "";
      rec.onresult = ev => { let t = ""; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; inp.value = base + t; if (M) { M.lastTyped = Date.now(); if (M.phase === "pitch") M.slideText[M.si] = inp.value; } };
      rec.onerror = () => { recOn = false; if (b) { b.textContent = "Speak"; b.classList.remove("live"); } toast("Microphone unavailable. Keep typing, it works the same."); };
      rec.onend = () => { if (recOn) { base = inp.value ? inp.value.trim() + " " : ""; try { rec.start(); } catch (e) {} } };
      rec.start(); recOn = true; if (b) { b.textContent = "Stop"; b.classList.add("live"); }
    } catch (e) { toast("Microphone unavailable. Keep typing."); }
  }
  function stopAll() { clearInterval(tick); if (recOn) { try { rec.stop(); } catch (e) {} recOn = false; } if (TTS) { try { speechSynthesis.cancel(); } catch (e) {} } }

  window.__simDebug = { renderFeedback: renderFeedback, start: start, st: () => M };
  inject();
  const h = (location.hash || "").slice(1);
  if (h && document.getElementById("view-" + h)) showView(h);
});
