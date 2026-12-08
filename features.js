/* Extra features: Today card, competitor map, pricing helper, one-page summary, first-run nudges. */
document.addEventListener('DOMContentLoaded', function () {
  const VIEWS_NEED_BRIEF = ["boardroom", "deck", "stress", "grill", "compete", "runway", "plan"];
  const hasProfile = () => !!(state.profile && state.profile.name);

  /* ---- competitor map ---- */
  function injectCompete() {
    const nav = $("#tabs");
    const tab = el("button", "tab", "Competitors");
    tab.dataset.view = "compete";
    nav.insertBefore(tab, nav.querySelector('[data-view="numbers"]'));
    const sec = el("section", "view");
    sec.id = "view-compete";
    sec.innerHTML =
      '<div class="view-head"><p class="kicker">Know the field</p><h1>Competitor map.</h1>' +
      '<p class="lede">Place the alternatives your customer has today. Whoever is not on the map is not the gap. The empty corner is where you stand.</p></div>' +
      '<div class="compete-grid">' +
      '<div class="panel"><h3 class="panel-title">The alternatives</h3><div id="compRows"></div>' +
      '<div class="form-actions"><button class="btn btn-ghost" id="compAdd" type="button">Add one</button>' +
      '<button class="btn btn-gold" id="compAI" type="button">Suggest with AI</button></div><p class="hint" id="compStatus"></p></div>' +
      '<div class="panel"><h3 class="panel-title">Positioning</h3><div class="cmap" id="cmap"></div><div class="stat-verdict" id="compVerdict"></div></div></div>';
    $("main").insertBefore(sec, $("#view-numbers"));
    if (!state.compete) {
      const sample = [{ name: "Mess food", price: 15, focus: 20 }, { name: "Swiggy / Zomato", price: 70, focus: 30 }, { name: "Instagram home chefs", price: 55, focus: 60 }];
      state.compete = { rows: (!hasProfile() || state.profile.name === "HostelEats") ? sample : [] };
    }
    $("#compAdd").addEventListener("click", () => { state.compete.rows.push({ name: "", price: 50, focus: 50 }); saveState(); renderCompete(); });
    $("#compAI").addEventListener("click", suggestCompetitors);
    renderCompete();
  }
  function renderCompete() {
    const rows = state.compete.rows, box = $("#compRows");
    box.innerHTML = "";
    rows.forEach((r, i) => {
      const row = el("div", "comp-row");
      const name = el("input"); name.value = r.name; name.placeholder = "Competitor or workaround";
      name.addEventListener("input", () => { r.name = name.value; saveState(); drawMap(); });
      const mk = (label, key) => {
        const w = el("label", "comp-slider", label); const s = el("input"); s.type = "range"; s.min = 0; s.max = 100; s.value = r[key];
        s.addEventListener("input", () => { r[key] = Number(s.value); saveState(); drawMap(); }); w.appendChild(s); return w;
      };
      const del = el("button", "comp-del", "Remove"); del.type = "button";
      del.addEventListener("click", () => { rows.splice(i, 1); saveState(); renderCompete(); });
      row.append(name, mk("Cheap → Premium", "price"), mk("Generalist → Specialist", "focus"), del);
      box.appendChild(row);
    });
    drawMap();
  }
  function drawMap() {
    const rows = state.compete.rows.filter(r => r.name.trim()), m = $("#cmap");
    m.innerHTML = '<span class="ax ax-l">Cheap</span><span class="ax ax-r">Premium</span><span class="ax ax-t">Specialist</span><span class="ax ax-b">Generalist</span><i class="cross-h"></i><i class="cross-v"></i>';
    rows.forEach(r => {
      const d = el("div", "cdot"); d.style.left = (6 + r.price * 0.88) + "%"; if (r.price > 60) d.classList.add("flip"); d.style.top = (6 + (100 - r.focus) * 0.88) + "%";
      d.appendChild(el("span", null, r.name)); m.appendChild(d);
    });
    // find emptiest quadrant
    const q = { "cheap and specialist": 0, "premium and specialist": 0, "cheap and generalist": 0, "premium and generalist": 0 };
    rows.forEach(r => { q[(r.price < 50 ? "cheap" : "premium") + " and " + (r.focus >= 50 ? "specialist" : "generalist")]++; });
    const best = Object.keys(q).sort((a, b) => q[a] - q[b])[0];
    const pos = { "cheap and specialist": [25, 25], "premium and specialist": [75, 25], "cheap and generalist": [25, 75], "premium and generalist": [75, 75] }[best];
    if (rows.length) {
      const you = el("div", "cdot you"); you.style.left = pos[0] + "%"; you.style.top = pos[1] + "%";
      you.appendChild(el("span", null, (state.profile && state.profile.name) || "You")); m.appendChild(you);
      $("#compVerdict").textContent = q[best] === 0
        ? "Nobody serves the " + best + " corner. That is your opening. Build the pitch around why that corner is real, and who is already asking for it."
        : "Every corner has someone in it. Win by being sharper for a narrow customer, not by being broader.";
    } else $("#compVerdict").textContent = "Add at least one alternative to see the gap.";
  }
  async function suggestCompetitors() {
    const st = $("#compStatus"), btn = $("#compAI");
    if (!hasProfile()) { toast("Brief your CEO first, so the suggestions fit your venture."); showView("venture"); return; }
    btn.disabled = true; st.innerHTML = "<span class='spinner'></span>Looking at the field…";
    try {
      const d = await aiJSON([
        { role: "system", content: "You map competition for early-stage startups. Venture: " + state.profile.name + " - " + state.profile.oneliner + ". Customer: " + state.profile.customer },
        { role: "user", content: 'List 4 to 5 real alternatives or workarounds this customer uses today. Return JSON exactly: {"rows":[{"name":string,"price":number,"focus":number}]}. price 0 (cheapest) to 100 (premium). focus 0 (generalist) to 100 (specialist for this exact customer).' }
      ]);
      const rows = (d.rows || []).filter(r => r && r.name).slice(0, 6).map(r => ({ name: String(r.name).slice(0, 40), price: Math.max(0, Math.min(100, Number(r.price) || 50)), focus: Math.max(0, Math.min(100, Number(r.focus) || 50)) }));
      if (!rows.length) throw new Error("empty");
      state.compete.rows = rows; saveState(); renderCompete(); st.textContent = "Suggested from your briefing. Drag the sliders to match what you actually see.";
    } catch (e) { st.textContent = "The AI did not answer in time. Your rows are untouched, add them by hand or try again."; }
    btn.disabled = false;
  }

  /* ---- pricing helper ---- */
  function injectPricing() {
    const wrap = el("div", "panel pricing");
    wrap.innerHTML =
      '<h3 class="panel-title">Pricing helper</h3><p class="hint">What should you charge? Enter your cost, the margin you need and what the closest rival charges.</p>' +
      '<form id="priceForm" class="price-form" autocomplete="off"><label>Cost per sale (₹)<input name="cost" type="number" min="0" placeholder="55"></label>' +
      '<label>Margin you need (%)<input name="margin" type="number" min="1" max="90" placeholder="35"></label>' +
      '<label>Closest rival\'s price (₹)<input name="rival" type="number" min="0" placeholder="120"></label>' +
      '<label>Sales per month<input name="vol" type="number" min="0" placeholder="400"></label>' +
      '<div class="form-actions"><button class="btn btn-gold" type="submit">Find my price</button></div></form><div id="priceOut" class="stat-out"></div>';
    $("#view-numbers").appendChild(wrap);
    $("#priceForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target.elements, g = k => Number(f[k].value) || 0;
      const cost = g("cost"), m = Math.min(90, g("margin")) / 100, rival = g("rival"), vol = g("vol");
      const out = $("#priceOut"); out.innerHTML = "";
      if (cost <= 0 || m <= 0) { out.appendChild(el("div", "stat-verdict", "Enter your cost per sale and the margin you need.")); return; }
      const floor = Math.ceil(cost / (1 - m));
      const sug = rival > 0 ? Math.max(floor, Math.round(rival * 0.9)) : Math.round(floor * 1.1);
      out.appendChild(statRow("Lowest price that hits your margin", fmtINR(floor)));
      if (rival > 0) out.appendChild(statRow("Closest rival", fmtINR(rival)));
      out.appendChild(statRow("Suggested launch price", fmtINR(sug), "good"));
      if (vol > 0) out.appendChild(statRow("Monthly profit at " + vol + " sales", fmtINR((sug - cost) * vol), sug > cost ? "good" : "bad"));
      let v;
      if (rival > 0 && floor > rival * 1.15) v = "Your costs force a price well above the rival. You need a clear reason a customer pays more, or you need to cut cost per sale.";
      else if (rival > 0 && sug < rival) v = "You can undercut the rival by about " + Math.round((1 - sug / rival) * 100) + "% and still hit your margin. Use the gap to win your first fifty customers, then raise the price.";
      else v = "Launch at " + fmtINR(sug) + ". Test it on ten real customers before you believe it.";
      out.appendChild(el("div", "stat-verdict", v));
    });
  }

  /* ---- today card, summary, nudges ---- */
  function nextMove() {
    if (!hasProfile()) return { t: "Brief your CEO", d: "Fill in the form below, or load the sample to see everything working first.", go: null, cta: "Load the sample venture", fn: () => $("#sampleBtn").click() };
    if (!state.chat || !state.chat.length) return { t: "Ask your CEO the question you are avoiding", d: "One real question in the Boardroom beats an hour of planning.", go: "boardroom", cta: "Open the Boardroom" };
    if (!state.deck) return { t: "Write your pitch deck", d: "Ten slides from your briefing. Edit them, then present.", go: "deck", cta: "Generate the deck" };
    if (!(state.grill && state.grill.qs.some(q => q.verdict))) return { t: "Survive the investor grill", d: "Answer one hard question out loud before a real investor asks it.", go: "grill", cta: "Start the grilling" };
    if (!state.compete || !state.compete.touched) return { t: "Map who you are really up against", d: "Find the empty corner of the market.", go: "compete", cta: "Open the map", mark: true };
    if (!state.runway) return { t: "Check your runway", d: "Know how many months you have before you decide anything else.", go: "runway", cta: "Run the numbers" };
    if (!state.plan) return { t: "Plan the next thirty days", d: "One goal, four weeks, no vague tasks.", go: "plan", cta: "Build the plan" };
    return { t: "You are demo-ready", d: "Export the whole venture, or run the grill again and try to beat your score.", go: "grill", cta: "Back to the grill" };
  }
  function injectToday() {
    const card = el("div", "today"); card.id = "todayCard";
    const head = $("#view-venture .view-head");
    head.parentNode.insertBefore(card, head.nextSibling);
    renderToday();
  }
  function renderToday() {
    const card = $("#todayCard"), n = nextMove();
    const key = n.t + hasProfile();
    if (card.dataset.key === key) return;
    card.dataset.key = key; card.innerHTML = "";
    const left = el("div", "today-text");
    left.appendChild(el("span", "today-k", "Today's one move"));
    left.appendChild(el("strong", null, n.t));
    left.appendChild(el("span", "today-d", n.d));
    const go = el("button", "btn btn-gold", n.cta); go.type = "button";
    go.addEventListener("click", () => { if (n.fn) n.fn(); else if (n.go) showView(n.go); });
    const row = el("div", "today-actions"); row.appendChild(go);
    if (hasProfile()) {
      const cp = el("button", "btn btn-ghost", "Copy one-page summary"); cp.type = "button";
      cp.addEventListener("click", copySummary); row.appendChild(cp);
    }
    card.append(left, row);
  }
  function summaryText() {
    const p = state.profile || {}, L = [];
    L.push(p.name + ": " + p.oneliner, "", "Problem: " + p.problem, "Who pays: " + p.customer, "Stage: " + p.stage + ", " + p.hours + " hrs/week, budget Rs " + p.budget + "/month");
    if (state.deck && state.deck.slides) { L.push("", "Pitch outline:"); state.deck.slides.forEach((s, i) => L.push((i + 1) + ". " + s.title)); }
    if (state.compete) { const r = state.compete.rows.filter(x => x.name.trim()).map(x => x.name); if (r.length) L.push("", "Up against: " + r.join(", ")); }
    if (state.plan && state.plan.metric) L.push("", "30-day goal: " + state.plan.goal, "Metric: " + state.plan.metric);
    L.push("", "Made with " + CONFIG.NAME);
    return L.join("\n");
  }
  function copySummary() {
    const t = summaryText();
    const done = () => toast("One-page summary copied. Paste it anywhere.");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => fallback(t, done)); else fallback(t, done);
  }
  function fallback(t, done) { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Could not copy. Use Export instead."); } a.remove(); }

  function injectNudges() {
    VIEWS_NEED_BRIEF.forEach(v => {
      const head = $("#view-" + v + " .view-head");
      if (!head) return;
      const n = el("div", "nudge");
      n.innerHTML = "<span>Your CEO has not been briefed yet, so answers here will be generic.</span>";
      const b = el("button", "btn btn-ghost", "Brief your CEO"); b.type = "button";
      b.addEventListener("click", () => showView("venture")); n.appendChild(b);
      head.parentNode.insertBefore(n, head.nextSibling);
    });
  }
  function refresh() {
    document.body.classList.toggle("briefed", hasProfile());
    renderToday();
    if (state.compete && !state.compete.touched && $("#view-compete").classList.contains("active")) { state.compete.touched = true; saveState(); }
  }

  injectCompete(); injectPricing(); injectToday(); injectNudges();
  refresh(); setInterval(refresh, 1200);
  document.addEventListener("click", () => setTimeout(refresh, 50));
  const h = (location.hash || "").replace("#", ""); if (h === "compete") showView("compete");
});

/* ---- saved ventures, settings, shortcuts, first-run welcome ---- */
document.addEventListener('DOMContentLoaded', function () {
  const VKEY = "fz.ventures", CKEY = "fz.current", SEEN = "fz.seen";
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); } catch (e) {} };
  let cur = localStorage.getItem(CKEY);
  if (!cur) { cur = "v" + Date.now(); write(CKEY, cur); }
  let lastSnap = "";

  function upsert() {
    if (!(state.profile && state.profile.name)) return;
    const snap = JSON.stringify(state);
    if (snap === lastSnap) return;
    lastSnap = snap;
    const list = read(VKEY, []);
    const i = list.findIndex(v => v.id === cur);
    const row = { id: cur, name: state.profile.name, data: snap, at: Date.now() };
    if (i >= 0) list[i] = row; else list.push(row);
    write(VKEY, list);
    renderSwitcher();
  }
  function go(fn) { upsert(); fn(); location.hash = "venture"; location.reload(); }
  function switchTo(id) {
    const v = read(VKEY, []).find(x => x.id === id); if (!v) return;
    go(() => { write(CKEY, id); write(STORE_KEY, v.data); });
  }
  function newVenture() { go(() => { write(CKEY, "v" + Date.now()); try { localStorage.removeItem(STORE_KEY); } catch (e) {} }); }
  function removeVenture(id) {
    write(VKEY, read(VKEY, []).filter(v => v.id !== id));
    if (id === cur) { try { localStorage.removeItem(STORE_KEY); } catch (e) {} write(CKEY, "v" + Date.now()); location.hash = "venture"; location.reload(); }
    else { renderSwitcher(); renderSettings(); }
  }

  /* sidebar switcher + settings button */
  const bar = $(".topbar");
  const box = el("div", "side-extra");
  bar.appendChild(box);
  function renderSwitcher() {
    box.innerHTML = "";
    const list = read(VKEY, []);
    const lab = el("label", "sw-label", "Ventures");
    const sel = el("select");
    list.forEach(v => { const o = el("option", null, v.name); o.value = v.id; if (v.id === cur) o.selected = true; sel.appendChild(o); });
    if (!list.some(v => v.id === cur)) { const o = el("option", null, "Untitled venture"); o.value = cur; o.selected = true; sel.insertBefore(o, sel.firstChild); }
    const n = el("option", null, "+ New venture"); n.value = "__new"; sel.appendChild(n);
    sel.addEventListener("change", () => { if (sel.value === "__new") newVenture(); else if (sel.value !== cur) switchTo(sel.value); });
    lab.appendChild(sel);
    const st = el("button", "side-link", "Settings and shortcuts"); st.type = "button"; st.addEventListener("click", openSettings);
    const lg = el("div", "side-legal"); [["Privacy", "privacy"], ["Terms", "terms"]].forEach(p => { const b = el("button", "side-link", p[0]); b.type = "button"; b.addEventListener("click", () => showView(p[1])); lg.appendChild(b); });
    box.append(lab, st, lg);
  }

  /* dialogs */
  function dialog(id) {
    let d = document.getElementById(id);
    if (d) return d;
    d = el("div", "modal"); d.id = id; d.hidden = true;
    d.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true"><button class="modal-x" type="button" aria-label="Close">×</button><div class="modal-body"></div></div>';
    d.addEventListener("click", e => { if (e.target === d || e.target.classList.contains("modal-x")) d.hidden = true; });
    document.body.appendChild(d);
    return d;
  }
  const TABS = () => $$(".tab").map(t => t.dataset.view);
  function renderSettings() {
    const d = dialog("settingsModal"), b = $(".modal-body", d);
    b.innerHTML = "<h2>Settings</h2>";
    const h1 = el("h3", null, "Your ventures"); b.appendChild(h1);
    const list = read(VKEY, []);
    if (!list.length) b.appendChild(el("p", "hint", "Ventures you brief are saved here automatically, on this device."));
    list.forEach(v => {
      const r = el("div", "set-row");
      r.appendChild(el("span", null, v.name + (v.id === cur ? "  (open)" : "")));
      const act = el("span", "set-act");
      if (v.id !== cur) { const o = el("button", "btn btn-ghost", "Open"); o.type = "button"; o.onclick = () => switchTo(v.id); act.appendChild(o); }
      const x = el("button", "btn btn-ghost", "Delete"); x.type = "button"; x.onclick = () => { if (confirm("Delete " + v.name + "? This cannot be undone.")) removeVenture(v.id); };
      act.appendChild(x); r.appendChild(act); b.appendChild(r);
    });
    const ex = el("button", "btn btn-gold", "Export everything (Markdown)"); ex.type = "button"; ex.onclick = () => $("#exportBtn").click();
    const row = el("div", "form-actions"); row.appendChild(ex); b.appendChild(row);
    b.appendChild(el("h3", null, "Keyboard shortcuts"));
    const keys = [["1 to 9, 0", "Jump between tabs"], [",", "Open settings"], ["?", "Show shortcuts"], ["Esc", "Close dialogs and presenter"], ["← →", "Slides, in present mode"]];
    keys.forEach(k => { const r = el("div", "set-row"); const kb = el("kbd", null, k[0]); r.append(kb, el("span", null, k[1])); b.appendChild(r); });
    if (window.FZ_API && window.FZ_API.sync) {
      b.appendChild(el("h3", null, "Cloud backup"));
      b.appendChild(el("p", "hint", "Your current venture is backed up under this anonymous code. Keep it to restore your work on another device or browser."));
      const code = el("input"); code.readOnly = true; code.value = window.fzClientId(); code.setAttribute("aria-label", "Backup code"); code.onfocus = () => code.select();
      b.appendChild(code);
      const msg = el("p", "hint", "");
      const now = el("button", "btn btn-ghost", "Back up now"); now.type = "button";
      now.onclick = async () => { msg.textContent = "Saving..."; msg.textContent = (await window.fzSyncNow()) ? "Backed up." : "Could not back up right now."; };
      const inp = el("input"); inp.placeholder = "Paste a backup code to restore"; inp.setAttribute("aria-label", "Restore code");
      const rb = el("button", "btn btn-ghost", "Restore"); rb.type = "button";
      rb.onclick = async () => { if (!inp.value.trim()) return; if (!confirm("This replaces the venture open on this device with the backup. Continue?")) return; msg.textContent = await window.fzRestore(inp.value); };
      const r1 = el("div", "form-actions"); r1.appendChild(now); b.appendChild(r1);
      b.appendChild(inp); const r2 = el("div", "form-actions"); r2.appendChild(rb); b.appendChild(r2); b.appendChild(msg);
    }
    b.appendChild(el("h3", null, "Your data"));
    b.appendChild(el("p", "hint", "Your work is stored in this browser. Nothing leaves it except the text you ask the AI to work on, and the cloud backup if it is shown above."));
    const rs = el("button", "btn btn-ghost", "Clear all data on this device"); rs.type = "button";
    rs.onclick = () => { if (confirm("Clear every venture saved on this device?")) { try { localStorage.clear(); } catch (e) {} location.hash = "venture"; location.reload(); } };
    const r2 = el("div", "form-actions"); r2.appendChild(rs); b.appendChild(r2);
  }
  function openSettings() { renderSettings(); dialog("settingsModal").hidden = false; }

  function welcome() {
    if (localStorage.getItem(SEEN) || (state.profile && state.profile.name)) return;
    const d = dialog("welcomeModal"), b = $(".modal-body", d);
    b.innerHTML = '<p class="kicker">Welcome</p><h2>Meet your AI CEO.</h2><p class="lede">Tell it about your idea once. It then writes your pitch deck, grills you like an investor, maps your competitors, checks your runway and plans your next thirty days.</p>' +
      '<ol class="steps"><li><strong>Brief it.</strong> Two minutes, one form.</li><li><strong>Work the tabs.</strong> Each one uses your briefing.</li><li><strong>Export.</strong> Take the whole venture with you.</li></ol>';
    const a = el("button", "btn btn-gold", "Try it with a sample venture"); a.type = "button";
    a.onclick = () => { write(SEEN, "1"); d.hidden = true; $("#sampleBtn").click(); };
    const c = el("button", "btn btn-ghost", "Start with my own idea"); c.type = "button";
    c.onclick = () => { write(SEEN, "1"); d.hidden = true; const f = $("#intakeForm"); if (f && f.elements.name) f.elements.name.focus(); };
    const r = el("div", "form-actions"); r.append(a, c); b.appendChild(r);
    d.hidden = false;
  }

  document.addEventListener("keydown", e => {
    const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (e.key === "Escape") { $$(".modal").forEach(m => m.hidden = true); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "?" || e.key === ",") { e.preventDefault(); openSettings(); return; }
    if (/^[0-9]$/.test(e.key)) { const tabs = TABS(), i = e.key === "0" ? 9 : Number(e.key) - 1; if (tabs[i]) { e.preventDefault(); showView(tabs[i]); } }
  });

  renderSwitcher();
  setInterval(upsert, 1500);
  window.addEventListener("beforeunload", upsert);
  setTimeout(welcome, 400);
});
