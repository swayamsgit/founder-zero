/* SWOT, cap table and customer interview script. */
document.addEventListener('DOMContentLoaded', function () {
  const hasProfile = () => !!(state.profile && state.profile.name);
  const addTab = (id, label, before, kicker, title, lede, html) => {
    const nav = $("#tabs"), tab = el("button", "tab", label); tab.dataset.view = id;
    nav.insertBefore(tab, nav.querySelector('[data-view="' + before + '"]'));
    const sec = el("section", "view"); sec.id = "view-" + id;
    sec.innerHTML = '<div class="view-head"><p class="kicker">' + kicker + '</p><h1>' + title + '</h1><p class="lede">' + lede + '</p></div>' + html;
    $("main").insertBefore(sec, $("#view-numbers"));
    return sec;
  };
  const copy = (t, msg) => { const ok = () => toast(msg); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, () => toast("Could not copy.")); else toast("Could not copy."); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- SWOT ---------- */
  const Q = [["s", "Strengths", "What you do better than anyone starting today. Inside your control."], ["w", "Weaknesses", "Where you are thin: skills, money, time, proof."], ["o", "Opportunities", "Shifts in the market you can ride."], ["t", "Threats", "What could hurt you from outside."]];
  function injectSwot() {
    const sec = addTab("swot", "SWOT", "compete", "Think it through", "SWOT analysis.",
      "Four honest lists. Strengths and weaknesses are about you. Opportunities and threats are about the world. Fill them in, or let your CEO draft them from your briefing.",
      '<div class="swot-grid" id="swotGrid"></div><div class="form-actions"><button class="btn btn-gold" id="swotAI" type="button">Draft with AI</button><button class="btn btn-ghost" id="swotCopy" type="button">Copy as text</button><button class="btn btn-ghost" id="swotClear" type="button">Clear</button></div><p class="hint" id="swotStatus"></p><div class="panel" id="swotRead" hidden></div>');
    if (!state.swot) state.swot = { s: [], w: [], o: [], t: [] };
    renderSwot();
    $("#swotAI").addEventListener("click", draftSwot);
    $("#swotClear").addEventListener("click", () => { state.swot = { s: [], w: [], o: [], t: [] }; saveState(); renderSwot(); });
    $("#swotCopy").addEventListener("click", () => {
      const t = Q.map(q => q[1].toUpperCase() + "\n" + (state.swot[q[0]].map(x => "- " + x).join("\n") || "- (empty)")).join("\n\n");
      copy((hasProfile() ? state.profile.name + ": SWOT\n\n" : "SWOT\n\n") + t, "SWOT copied.");
    });
  }
  function renderSwot() {
    const g = $("#swotGrid"); g.innerHTML = "";
    Q.forEach(q => {
      const k = q[0], card = el("div", "panel swot-card swot-" + k);
      card.appendChild(el("h3", "panel-title", q[1])); card.appendChild(el("p", "hint", q[2]));
      const ul = el("ul", "swot-list");
      state.swot[k].forEach((txt, i) => {
        const li = el("li"); const s = el("span", null, txt); const x = el("button", "swot-x", "Remove"); x.type = "button"; x.setAttribute("aria-label", "Remove " + txt);
        x.addEventListener("click", () => { state.swot[k].splice(i, 1); saveState(); renderSwot(); });
        li.append(s, x); ul.appendChild(li);
      });
      if (!state.swot[k].length) ul.appendChild(el("li", "swot-empty", "Nothing yet."));
      card.appendChild(ul);
      const f = el("form", "swot-add"); const inp = el("input"); inp.placeholder = "Add one, press Enter"; inp.maxLength = 140; inp.setAttribute("aria-label", "Add to " + q[1]);
      f.appendChild(inp); f.addEventListener("submit", e => { e.preventDefault(); const v = inp.value.trim(); if (!v) return; state.swot[k].push(v); saveState(); renderSwot(); const n = $("#swotGrid .swot-" + k + " input"); if (n) n.focus(); });
      card.appendChild(f); g.appendChild(card);
    });
    const r = $("#swotRead"), n = x => state.swot[x].length;
    if (n("s") + n("w") + n("o") + n("t") < 4) { r.hidden = true; return; }
    r.hidden = false; r.innerHTML = "<h3 class='panel-title'>What it says</h3>";
    const p = el("p");
    const msgs = [];
    if (n("w") > n("s")) msgs.push("You list more weaknesses than strengths. That is normal this early, but pick the one weakness that could kill the idea and fix it first.");
    else msgs.push("Your strengths outweigh your weaknesses on paper. Check each strength is something a stranger could verify.");
    if (n("t") > n("o")) msgs.push("Threats outnumber opportunities, so test demand cheaply before you spend anything.");
    else if (n("o")) msgs.push("There is room to move. Turn your best opportunity into one experiment this week.");
    if (!n("o") || !n("t")) msgs.push("The outside half is thin. Ask five people in your market what is changing.");
    p.textContent = msgs.join(" "); r.appendChild(p);
  }
  async function draftSwot() {
    const st = $("#swotStatus"), b = $("#swotAI");
    if (!hasProfile()) { toast("Brief your CEO first, so the SWOT fits your venture."); showView("venture"); return; }
    b.disabled = true; st.innerHTML = "<span class='spinner'></span>Drafting from your briefing…";
    try {
      const d = await aiJSON([
        { role: "system", content: "You are a blunt startup advisor. Venture: " + state.profile.name + ", " + state.profile.oneliner + ". Customer: " + state.profile.customer + ". Problem: " + state.profile.problem + ". Stage: " + state.profile.stage + ". Hours a week: " + state.profile.hours + ". Budget: " + state.profile.budget + ". Write short, specific, plain points. No jargon." },
        { role: "user", content: 'Return JSON exactly: {"s":[3 strings],"w":[3 strings],"o":[3 strings],"t":[3 strings]}. Each under 14 words. Tie each to this venture. s = things this founder already has or does well (skills, access, insight), not the need of the customer. w = the gaps this founder has. o = outside trends or openings to ride, not to-do items. t = outside risks: competitors, rules, costs, habits.' }
      ]);
      const out = {}; Q.forEach(q => { out[q[0]] = (Array.isArray(d[q[0]]) ? d[q[0]] : []).map(x => String(x).slice(0, 140)).filter(Boolean).slice(0, 5); });
      if (Q.some(q => !out[q[0]].length)) throw new Error("empty");
      Q.forEach(q => { state.swot[q[0]] = state.swot[q[0]].concat(out[q[0]].filter(x => state.swot[q[0]].indexOf(x) < 0)); });
      saveState(); renderSwot(); st.textContent = "Drafted. Edit anything that is not true for you.";
    } catch (e) {
      st.textContent = "The AI is busy right now, so here is a starter list from your briefing. Edit it to fit.";
      const pf = state.profile, low = Number(pf.budget) <= 5000;
      const add = (k, t) => { if (state.swot[k].indexOf(t) < 0) state.swot[k].push(t); };
      add("s", "You live the problem and know the customer first-hand."); add("s", "Low cost to start, so you can test fast.");
      add("w", "No paying customers yet, so demand is a guess."); add("w", "Limited hours each week (" + (pf.hours || "few") + ") and " + (low ? "a very small budget." : "a limited budget."));
      add("o", "Customers are already using workarounds, so the need exists."); add("o", "Cheap tools make a first version possible in weeks.");
      add("t", "Bigger players can copy a working idea quickly."); add("t", "Customers may not switch from habits that are good enough.");
      saveState(); renderSwot();
    }
    b.disabled = false;
  }

  /* ---------- cap table ---------- */
  function injectCap() {
    addTab("cap", "Cap table", "compete", "Know what you give away", "Cap table.",
      "See who owns what after each round. Add founders, an option pool and a raise, and watch your share move.",
      '<div class="compete-grid"><div class="panel"><h3 class="panel-title">Today</h3><div id="capHolders"></div><div class="form-actions"><button class="btn btn-ghost" id="capAdd" type="button">Add a holder</button></div>' +
      '<h3 class="panel-title" style="margin-top:22px">The raise</h3><form id="capForm" class="price-form" autocomplete="off">' +
      '<label>Option pool to reserve (%)<input name="pool" type="number" min="0" max="30" value="10"></label>' +
      '<label>Money raised (Rs lakh)<input name="amt" type="number" min="0" value="10"></label>' +
      '<label>Equity given for it (%)<input name="eq" type="number" min="0" max="80" value="10"></label>' +
      '<div class="form-actions"><button class="btn btn-gold" type="submit">Show the table</button></div></form></div>' +
      '<div class="panel"><h3 class="panel-title">After the round</h3><div id="capOut"></div></div></div>');
    if (!state.cap) state.cap = { holders: [{ name: "You", pct: 70 }, { name: "Co-founder", pct: 30 }] };
    $("#capAdd").addEventListener("click", () => { state.cap.holders.push({ name: "", pct: 0 }); saveState(); renderHolders(); });
    $("#capForm").addEventListener("submit", e => { e.preventDefault(); showCap(); });
    renderHolders(); showCap();
  }
  function renderHolders() {
    const box = $("#capHolders"); box.innerHTML = "";
    state.cap.holders.forEach((h, i) => {
      const r = el("div", "cap-row"); const n = el("input"); n.value = h.name; n.placeholder = "Name"; n.setAttribute("aria-label", "Holder name");
      const p = el("input"); p.type = "number"; p.min = 0; p.max = 100; p.value = h.pct; p.setAttribute("aria-label", "Percent owned");
      n.addEventListener("input", () => { h.name = n.value; saveState(); }); p.addEventListener("input", () => { h.pct = Number(p.value) || 0; saveState(); });
      const x = el("button", "swot-x", "Remove"); x.type = "button"; x.addEventListener("click", () => { state.cap.holders.splice(i, 1); saveState(); renderHolders(); });
      r.append(n, p, el("span", null, "%"), x); box.appendChild(r);
    });
    const t = state.cap.holders.reduce((a, h) => a + h.pct, 0);
    box.appendChild(el("p", "hint", "Total today: " + t + "%" + (Math.abs(t - 100) > 0.01 ? ". It should add up to 100." : ".")));
  }
  function showCap() {
    const f = $("#capForm").elements, pool = Math.max(0, Math.min(30, Number(f.pool.value) || 0)), amt = Number(f.amt.value) || 0, eq = Math.max(0, Math.min(80, Number(f.eq.value) || 0));
    const tot = state.cap.holders.reduce((a, h) => a + h.pct, 0), out = $("#capOut"); out.innerHTML = "";
    if (!tot) { out.appendChild(el("p", "hint", "Add who owns the company today.")); return; }
    const keep = (1 - pool / 100) * (1 - eq / 100);
    const rows = state.cap.holders.filter(h => h.pct > 0).map(h => [h.name || "Unnamed", h.pct / tot * 100 * keep]);
    if (pool) rows.push(["Option pool", pool * (1 - eq / 100)]); if (eq) rows.push(["New investor", eq]);
    const tbl = el("div", "cap-bars");
    rows.forEach(r => { const row = el("div", "sim-bar"); row.appendChild(el("span", null, r[0])); const t = el("i"), b = el("b"); b.style.width = Math.min(100, r[1]) + "%"; t.appendChild(b); row.appendChild(t); row.appendChild(el("em", null, r[1].toFixed(1) + "%")); tbl.appendChild(row); });
    out.appendChild(tbl);
    const st = el("div", "sim-stats");
    if (amt && eq) { const post = amt / (eq / 100); st.appendChild(statRow("Valuation after the money", "Rs " + post.toFixed(1) + " lakh")); st.appendChild(statRow("Valuation before the money", "Rs " + (post - amt).toFixed(1) + " lakh")); }
    const you = rows[0]; if (you) st.appendChild(statRow((state.cap.holders[0].name || "First holder") + " after the round", you[1].toFixed(1) + "%"));
    st.appendChild(statRow("Diluted by", ((1 - keep) * 100).toFixed(1) + "% in total"));
    out.appendChild(st);
    out.appendChild(el("p", "hint", eq > 25 ? "Giving away more than 25% in a first round leaves little room for later ones." : eq && eq < 5 ? "Under 5% rarely buys an investor's time. Expect them to push for more." : "A first outside round of 8 to 20% is common."));
  }

  /* ---------- interview script ---------- */
  function injectInterview() {
    addTab("interview", "Interviews", "compete", "Talk to real people", "Interview script.",
      "Ten customer conversations will tell you more than any survey. Get a script that asks about their past, not your idea.",
      '<div class="panel"><div class="form-actions"><button class="btn btn-gold" id="ivGo" type="button">Build my script</button><button class="btn btn-ghost" id="ivCopy" type="button">Copy script</button></div><div id="ivOut" class="iv-out"></div></div>');
    $("#ivGo").addEventListener("click", buildScript); $("#ivCopy").addEventListener("click", () => { const t = $("#ivOut").innerText.trim(); if (t) copy(t, "Script copied."); else toast("Build the script first."); });
  }
  function buildScript() {
    if (!hasProfile()) { toast("Brief your CEO first, so the questions fit your venture."); showView("venture"); return; }
    const p = state.profile, who = (p.customer || "your customer").replace(/\.$/, ""), prob = (p.problem || "this problem").replace(/\.$/, "");
    const S = [
      ["Open (2 minutes)", ["Thanks for your time. I am not selling anything. I want to learn how you handle " + prob.toLowerCase() + ".", "Tell me a bit about yourself and your day-to-day."]],
      ["Their last time", ["Tell me about the last time this happened to you. Walk me through it.", "What did you do right then? What did it cost you in time or money?", "Who else was involved or affected?"]],
      ["What they do today", ["What do you use today to deal with it? Why that one?", "What do you hate about it?", "Have you ever tried to fix it a different way? What happened?"]],
      ["How much it matters", ["How often does this come up in a month?", "If it vanished tomorrow, what would change for you?", "Have you paid anything to solve it? How much, and how recently?"]],
      ["Close (3 minutes)", ["Who else should I talk to about this?", "Is there something I should have asked and did not?", "Can I come back to you in a few weeks with something to try?"]]
    ];
    const out = $("#ivOut"); out.innerHTML = "";
    out.appendChild(el("p", "hint", "For: " + who + ". Aim for ten conversations of twenty minutes."));
    S.forEach(s => { out.appendChild(el("h4", "iv-h", s[0])); const ol = el("ol", "steps"); s[1].forEach(q => ol.appendChild(el("li", null, q))); out.appendChild(ol); });
    out.appendChild(el("h4", "iv-h", "Do not"));
    const ul = el("ul", "steps"); ["Pitch " + (p.name || "your idea") + " before the last five minutes.", "Ask \"would you use this?\" People say yes to be polite.", "Argue when they disagree. Write it down."].forEach(q => ul.appendChild(el("li", null, q))); out.appendChild(ul);
  }

  injectSwot(); injectCap(); injectInterview();
  const h = (location.hash || "").slice(1); if (["swot", "cap", "interview"].indexOf(h) >= 0) showView(h);
});
