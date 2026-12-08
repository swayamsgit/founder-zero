/* Elevator pitch studio: write the 30/60/90 second version of the venture,
   then practice it out loud with a timer, pace and filler-word scoring. */
document.addEventListener('DOMContentLoaded', function () {
  const hasProfile = () => !!(state.profile && state.profile.name);
  const FILLERS = /\b(um+|uh+|er+|ah+|like|basically|actually|literally|you know|kind of|sort of|stuff like that)\b/gi;
  const TARGET_WPM = [120, 165];
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!state.elevator) state.elevator = { drafts: {}, takes: [] };

  /* ---------- inject view ---------- */
  const nav = $("#tabs"), tab = el("button", "tab", "Elevator");
  tab.dataset.view = "elevator";
  nav.insertBefore(tab, nav.querySelector('[data-view="numbers"]'));
  const sec = el("section", "view");
  sec.id = "view-elevator";
  sec.innerHTML =
    '<div class="view-head"><p class="kicker">Say it fast</p><h1>Elevator pitch.</h1>' +
    '<p class="lede">Nobody hands you ten minutes. You get thirty seconds in a corridor and they decide whether to keep walking. Write the short version here, then say it out loud against the clock.</p></div>' +
    '<div class="elev-grid">' +
    '<div class="panel"><h3 class="panel-title">The pitch</h3>' +
    '<div class="elev-lens" id="elevLens"></div>' +
    '<textarea id="elevText" rows="9" placeholder="Generate one, or write your own."></textarea>' +
    '<div class="form-actions">' +
    '<button class="btn btn-gold" id="elevGen" type="button">Write it for me</button>' +
    '<button class="btn btn-ghost" id="elevSharper" type="button">Make it sharper</button>' +
    '<button class="btn btn-ghost" id="elevCopy" type="button">Copy</button></div>' +
    '<p class="hint" id="elevStatus"></p></div>' +
    '<div class="panel"><h3 class="panel-title">Practice room</h3>' +
    '<div class="elev-clock" id="elevClock">0:00</div>' +
    '<div class="elev-meter"><div class="elev-meter-fill" id="elevMeter"></div></div>' +
    '<div class="form-actions">' +
    '<button class="btn btn-gold" id="elevStart" type="button">Start the clock</button>' +
    '<button class="btn btn-ghost" id="elevStop" type="button" disabled>Done, score me</button></div>' +
    '<p class="hint" id="elevMicNote"></p>' +
    '<div class="elev-transcript" id="elevTranscript" hidden></div>' +
    '<div id="elevResult"></div>' +
    '<div id="elevTakes"></div></div></div>';
  $("main").insertBefore(sec, $("#view-numbers"));

  const st = () => state.elevator;
  const css = document.createElement("style");
  css.textContent =
    ".elev-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}" +
    "@media(max-width:900px){.elev-grid{grid-template-columns:1fr}}" +
    ".elev-lens{display:flex;gap:8px;margin-bottom:10px}" +
    ".elev-len{border:1px solid var(--line,#d6cdb6);background:none;border-radius:999px;padding:5px 14px;font:inherit;cursor:pointer;color:inherit}" +
    ".elev-len.on{background:var(--gold,#c98f2d);border-color:transparent;color:#fff}" +
    "#elevText{width:100%;font:inherit;line-height:1.55;padding:12px;border-radius:10px;border:1px solid var(--line,#d6cdb6);background:var(--panel-2);color:inherit;resize:vertical}" +
    ".elev-clock{font-family:'Bricolage Grotesque',sans-serif;font-size:56px;font-weight:800;text-align:center;letter-spacing:-.02em}" +
    ".elev-clock.over{color:#c53a22}" +
    ".elev-meter{height:6px;border-radius:3px;background:var(--line,#d6cdb6);overflow:hidden;margin:6px 0 14px}" +
    ".elev-meter-fill{height:100%;width:0;background:var(--gold,#c98f2d);transition:width .5s linear}" +
    ".elev-meter-fill.over{background:#c53a22}" +
    ".elev-transcript{font-size:13px;line-height:1.6;padding:10px;border:1px dashed var(--line,#d6cdb6);border-radius:10px;margin:10px 0;max-height:130px;overflow:auto;color:var(--muted)}" +
    ".elev-score{display:flex;gap:18px;align-items:baseline;margin:12px 0 4px}" +
    ".elev-score b{font-family:'Bricolage Grotesque',sans-serif;font-size:44px;font-weight:800}" +
    ".elev-rows{margin-top:8px}" +
    ".elev-row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line,#d6cdb6);font-size:13.5px}" +
    ".elev-row small{color:var(--muted)}" +
    ".elev-row.best small{color:var(--gold,#c98f2d);font-weight:600}";
  document.head.appendChild(css);

  /* ---------- length picker ---------- */
  const LENS = [["30", "30 seconds"], ["60", "60 seconds"], ["90", "90 seconds"]];
  let curLen = "30";
  const lenBox = $("#elevLens");
  LENS.forEach(([v, label], i) => {
    const b = el("button", "elev-len" + (i === 0 ? " on" : ""), label);
    b.type = "button";
    b.addEventListener("click", () => { curLen = v; $$("#elevLens .elev-len").forEach(x => x.classList.toggle("on", x === b)); loadDraft(); });
    lenBox.appendChild(b);
  });

  function loadDraft() {
    $("#elevText").value = st().drafts[curLen] || "";
    renderTakes();
  }
  $("#elevText").addEventListener("input", () => { st().drafts[curLen] = $("#elevText").value; saveState(); });

  /* ---------- generation ---------- */
  function brief() {
    const p = state.profile || {};
    return [
      "Venture: " + (p.name || "(unnamed)"),
      p.oneliner ? "One-liner: " + p.oneliner : "",
      p.problem ? "Problem: " + p.problem : "",
      p.customer ? "Who pays: " + p.customer : "",
      p.stage ? "Stage: " + p.stage : ""
    ].filter(Boolean).join("\n");
  }
  function localPitch(len) {
    const p = state.profile || {};
    const name = p.name || "this venture";
    const one = p.oneliner || "a new product";
    const prob = p.problem ? p.problem.replace(/\.$/, "") : "a real, frequent problem nobody has fixed properly";
    const cust = p.customer || "the people who feel it most";
    const core = "We are building " + name + ": " + one.replace(/\.$/, "") + ". " +
      "The problem is simple: " + prob + ". " +
      cust.charAt(0).toUpperCase() + cust.slice(1) + " pay for this, because the alternative today is doing without.";
    if (len === "30") return core + " We are starting small, proving it this month, and we would love to show you.";
    if (len === "60") return core + " Nobody else is doing this for " + cust + " at a price that works. We are a small team, we ship fast, and we are already testing with real users. The next step is ten paying customers this month. If you know " + cust + ", an introduction is worth more to us than money right now.";
    return core + " Here is why now: the tools to build this are finally free, the audience is already online, and nobody has bothered to serve " + cust + " properly. We are starting with one narrow wedge, one city, one community, and growing from what we learn. The plan for the next thirty days is specific: talk to twenty users, ship the smallest useful version, and get the first ten to pay. Give us a season and this becomes the obvious way " + cust + " handle this. Try it, and tell us what is missing.";
  }
  async function generate(sharper) {
    const status = $("#elevStatus");
    const existing = $("#elevText").value.trim();
    if (sharper && !existing) { status.textContent = "Write or generate a pitch first."; return; }
    status.textContent = "Working on it...";
    const words = { "30": "about 75 words", "60": "about 150 words", "90": "about 220 words" }[curLen];
    try {
      const text = await aiRaw([
        { role: "system", content: ceoSystem("You write elevator pitches that sound like a confident person talking, not a brochure. Plain words. No jargon, no adjectives stacked up, no 'revolutionary'. End with one concrete ask.") },
        { role: "user", content: (sharper
          ? "Here is a " + curLen + "-second elevator pitch. Make it sharper: cut dead words, make the problem land in the first sentence, keep it " + words + ".\n\nPitch:\n" + existing + "\n\nVenture briefing:\n" + brief()
          : "Write a " + curLen + "-second elevator pitch (" + words + ") for this venture. Spoken, first person, confident.\n\n" + brief()) }
      ]);
      const clean = text.replace(/^["']|["']$/g, "").trim();
      $("#elevText").value = clean;
      st().drafts[curLen] = clean; saveState();
      status.textContent = "Done. Edit it until it sounds like you.";
    } catch (e) {
      const clean = localPitch(curLen);
      $("#elevText").value = clean;
      st().drafts[curLen] = clean; saveState();
      status.textContent = "Offline draft, tune it yourself.";
    }
  }
  $("#elevGen").addEventListener("click", () => generate(false));
  $("#elevSharper").addEventListener("click", () => generate(true));
  $("#elevCopy").addEventListener("click", () => {
    const t = $("#elevText").value.trim();
    if (!t) { $("#elevStatus").textContent = "Nothing to copy yet."; return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => toast("Pitch copied."), () => toast("Could not copy."));
    else toast("Could not copy.");
  });

  /* ---------- practice ---------- */
  let rec = null, t0 = 0, tick = null, transcript = "";
  const target = () => Number(curLen);
  function fmt(s) { return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); }
  function onTick() {
    const s = (Date.now() - t0) / 1000, tgt = target();
    const clock = $("#elevClock");
    clock.textContent = fmt(s);
    clock.classList.toggle("over", s > tgt + 5);
    const fill = $("#elevMeter");
    fill.style.width = Math.min(100, (s / tgt) * 100) + "%";
    fill.classList.toggle("over", s > tgt);
  }
  $("#elevMicNote").textContent = SR
    ? "Microphone on: it counts your pace and filler words as you speak."
    : "No speech recognition in this browser, so the clock still works; count fillers yourself.";
  function startPractice() {
    transcript = "";
    t0 = Date.now();
    $("#elevResult").innerHTML = "";
    const tr = $("#elevTranscript");
    tr.hidden = !SR; tr.textContent = "";
    $("#elevStart").disabled = true; $("#elevStop").disabled = false;
    if (SR) {
      try {
        rec = new SR();
        rec.continuous = true; rec.interimResults = true; rec.lang = "en-IN";
        rec.onresult = (e) => {
          let fin = "", interim = "";
          for (let i = 0; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) fin += r[0].transcript + " "; else interim += r[0].transcript + " ";
          }
          transcript = fin;
          tr.textContent = fin + interim;
        };
        rec.onerror = () => {};
        rec.start();
      } catch (e) { rec = null; }
    }
    clearInterval(tick); tick = setInterval(onTick, 250); onTick();
  }
  function scoreTake(secs, text) {
    const words = (text.match(/\S+/g) || []).length;
    const fillers = (text.match(FILLERS) || []).length;
    const wpm = secs > 3 ? Math.round(words / (secs / 60)) : 0;
    const tgt = target();
    let sDuration = 40 * Math.max(0, 1 - Math.abs(secs - tgt) / tgt);
    let sPace = 30;
    if (wpm > 0) {
      if (wpm < TARGET_WPM[0]) sPace = 30 * Math.max(0, wpm / TARGET_WPM[0]);
      else if (wpm > TARGET_WPM[1]) sPace = 30 * Math.max(0, 1 - (wpm - TARGET_WPM[1]) / 80);
    }
    const sFillers = words ? 30 * Math.max(0, 1 - fillers / Math.max(1, words / 20)) : 15;
    return { secs: Math.round(secs), words, wpm, fillers, score: Math.round(sDuration + sPace + sFillers) };
  }
  function stopPractice() {
    clearInterval(tick);
    if (rec) { try { rec.stop(); } catch (e) {} rec = null; }
    const secs = (Date.now() - t0) / 1000;
    $("#elevStart").disabled = false; $("#elevStop").disabled = true;
    const r = scoreTake(secs, transcript);
    const take = Object.assign({ len: curLen, at: Date.now() }, r);
    st().takes.unshift(take); st().takes = st().takes.slice(0, 10); saveState();
    const notes = [];
    if (Math.abs(r.secs - target()) > 6) notes.push(r.secs > target() ? "Ran long, cut a sentence." : "Too short, slow down and land the problem.");
    if (r.wpm > 0 && r.wpm < TARGET_WPM[0]) notes.push("Pace was slow, pick it up.");
    if (r.wpm > TARGET_WPM[1]) notes.push("Too fast, breathe between sentences.");
    if (r.fillers > 2) notes.push(r.fillers + " filler words. Pause instead of saying um.");
    if (!transcript.trim()) notes.push(SR ? "Nothing heard, check the microphone." : "Unscored on pace, no transcript in this browser.");
    $("#elevResult").innerHTML =
      '<div class="elev-score"><b>' + r.score + '</b><span>out of 100' +
      (r.wpm ? ' &middot; ' + r.wpm + ' words a minute &middot; ' + r.fillers + ' fillers &middot; ' + fmt(r.secs) : ' &middot; ' + fmt(r.secs)) +
      '</span></div>' + (notes.length ? '<p class="hint">' + notes.join(" ") + '</p>' : '<p class="hint">Clean take. Beat the score.</p>');
    renderTakes();
  }
  $("#elevStart").addEventListener("click", startPractice);
  $("#elevStop").addEventListener("click", stopPractice);

  function renderTakes() {
    const box = $("#elevTakes");
    const takes = st().takes.filter(t => t.len === curLen);
    if (!takes.length) { box.innerHTML = ""; return; }
    const best = Math.max.apply(null, takes.map(t => t.score));
    box.innerHTML = '<h3 class="panel-title" style="margin-top:14px">Takes at ' + curLen + ' seconds</h3><div class="elev-rows">' +
      takes.map(t =>
        '<div class="elev-row' + (t.score === best ? " best" : "") + '"><span>' + fmt(t.secs) + ' actual' +
        (t.wpm ? ' &middot; ' + t.wpm + ' wpm &middot; ' + t.fillers + ' fillers' : '') +
        '</span><small>' + t.score + (t.score === best ? " · best" : "") + '</small></div>').join("") + '</div>';
  }
  loadDraft();
});
