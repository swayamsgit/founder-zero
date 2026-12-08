/* One-pager: the single page an investor reads before they take a meeting.
   Generated from the venture briefing (AI with a local fallback), themed like the deck,
   editable inline, prints to a clean A4 PDF. */
document.addEventListener('DOMContentLoaded', function () {
  const SECTIONS = ["Problem", "Solution", "Why now", "Market", "Business model", "Traction and next milestone", "Team", "The ask"];
  const FALLBACK_THEME = { name: "Paper", bg: "#f7f2e7", fg: "#221d14", mut: "#6f6753", acc: "#c98f2d", card: "#efe8d8", line: "#d6cdb6", on: "#ffffff" };
  if (!state.onepager) state.onepager = { theme: null, sections: {}, contact: "" };

  /* ---------- inject view ---------- */
  const nav = $("#tabs"), tab = el("button", "tab", "One-pager");
  tab.dataset.view = "onepager";
  nav.insertBefore(tab, nav.querySelector('[data-view="numbers"]'));
  const sec = el("section", "view");
  sec.id = "view-onepager";
  sec.innerHTML =
    '<div class="view-head"><p class="kicker">The leave-behind</p><h1>The one-pager.</h1>' +
    '<p class="lede">Before an investor takes a meeting, they read one page. This is that page: the problem, your answer, why now, the market, how it makes money, and what you are asking for. Edit any line by clicking it, then print it to a PDF and send it.</p></div>' +
    '<div class="op-bar">' +
    '<select id="opTheme" title="Theme"></select>' +
    '<button class="btn btn-gold" id="opGen" type="button">Write it for me</button>' +
    '<button class="btn btn-ghost" id="opPrint" type="button">Print / save as PDF</button>' +
    '<button class="btn btn-ghost" id="opHtml" type="button">Download HTML</button>' +
    '<p class="hint" id="opStatus"></p></div>' +
    '<div class="op-stage"><div class="op-sheet" id="opSheet"></div></div>';
  $("main").insertBefore(sec, $("#view-numbers"));

  const css = document.createElement("style");
  css.textContent =
    ".op-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:16px}" +
    ".op-bar select{font:inherit;padding:8px 12px;border-radius:8px;border:1px solid var(--line,#d6cdb6);background:var(--panel-2);color:inherit}" +
    ".op-bar .hint{margin:0}" +
    ".op-stage{overflow:auto;padding:6px 0 26px}" +
    ".op-sheet{width:210mm;max-width:100%;aspect-ratio:210/279;margin:0 auto;border-radius:6px;box-shadow:0 18px 50px rgba(20,16,8,.28);padding:13mm 14mm;box-sizing:border-box;display:flex;flex-direction:column;font-size:13.5px;line-height:1.5}" +
    ".op-sheet *{box-sizing:border-box}" +
    ".op-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2.5px solid;padding-bottom:5mm;margin-bottom:5mm}" +
    ".op-name{font-family:'Bricolage Grotesque',sans-serif;font-size:34px;font-weight:800;letter-spacing:-.02em;line-height:1.05}" +
    ".op-one{margin-top:3px;font-size:14.5px}" +
    ".op-tag{text-align:right;font-size:11px;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}" +
    ".op-grid{display:grid;grid-template-columns:1fr 1fr;gap:5mm 7mm;flex:1}" +
    ".op-sec h4{margin:0 0 2mm;font-size:11px;letter-spacing:.14em;text-transform:uppercase}" +
    ".op-sec p{margin:0;outline:none;min-height:1.2em}" +
    ".op-sec p:focus{background:rgba(0,0,0,.05);border-radius:4px}" +
    ".op-foot{margin-top:5mm;padding-top:4mm;border-top:1.5px solid;display:flex;justify-content:space-between;gap:12px;font-size:12.5px}" +
    ".op-foot p{margin:0;outline:none}" +
    "@media(max-width:900px){.op-sheet{padding:8mm;font-size:12.5px}.op-grid{grid-template-columns:1fr;gap:4mm}}" +
    "@media print{body.op-printing>*:not(#opPrintHost){display:none!important}body.op-printing>#opPrintHost{display:block!important}body.op-printing{background:#fff!important}body.op-printing #opPrintHost .op-sheet{width:210mm;height:279mm;max-width:none;aspect-ratio:auto;border-radius:0;box-shadow:none;page:onepager;-webkit-print-color-adjust:exact;print-color-adjust:exact}body.op-printing #opPrintHost .op-sheet *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}@page onepager{size:A4 portrait;margin:0}";
  document.head.appendChild(css);

  /* hidden print host, same pattern as the deck's #dkPrint */
  const printHost = el("div"); printHost.id = "opPrintHost"; printHost.style.display = "none";
  document.body.appendChild(printHost);

  const st = () => state.onepager;
  const themes = () => (window.DeckPro && DeckPro.THEMES) || { paper: FALLBACK_THEME };
  const theme = () => themes()[st().theme] || themes()[Object.keys(themes())[0]] || FALLBACK_THEME;

  /* theme picker */
  const sel = $("#opTheme");
  Object.keys(themes()).forEach(k => { const o = el("option", null, themes()[k].name); o.value = k; sel.appendChild(o); });
  if (!st().theme || !themes()[st().theme]) st().theme = Object.keys(themes())[0];
  sel.value = st().theme;
  sel.addEventListener("change", () => { st().theme = sel.value; saveState(); render(); });

  function brief() {
    const p = state.profile || {};
    return [
      "Venture: " + (p.name || "(unnamed)"),
      p.oneliner ? "One-liner: " + p.oneliner : "",
      p.problem ? "Problem: " + p.problem : "",
      p.customer ? "Who pays: " + p.customer : "",
      p.stage ? "Stage: " + p.stage : "",
      p.worry ? "Biggest risk: " + p.worry : ""
    ].filter(Boolean).join("\n");
  }

  function localSections() {
    const p = state.profile || {};
    const name = p.name || "This venture";
    const one = (p.oneliner || "a new product").replace(/\.$/, "");
    const prob = p.problem ? p.problem.replace(/\.$/, "") : "a real, frequent problem nobody has fixed properly";
    const cust = p.customer || "the people who feel it most";
    return {
      "Problem": prob + ". It keeps happening, and the current answer is to put up with it.",
      "Solution": name + " is " + one + ". Built for " + cust + " first, because they hurt the most.",
      "Why now": "The tools to build this are finally free or cheap, and the audience is already online. Nobody has bothered to serve " + cust + " properly yet.",
      "Market": "We start narrow: " + cust + ", one community at a time. The wedge is small on purpose, and it expands as we learn.",
      "Business model": cust.charAt(0).toUpperCase() + cust.slice(1) + " pay for this. We keep pricing simple and earn from the first sale.",
      "Traction and next milestone": "We are testing with real users now. Next milestone: ten paying customers within thirty days.",
      "Team": "A small founding team that ships fast and talks to users every week. " + (p.stage ? "Stage: " + p.stage + "." : ""),
      "The ask": "We are looking for introductions to " + cust + ", and for early backers who move quickly. Twenty minutes is all we ask."
    };
  }

  function render() {
    const t = theme(), p = state.profile || {}, s = st().sections;
    const sheet = $("#opSheet");
    sheet.style.background = t.bg; sheet.style.color = t.fg;
    sheet.innerHTML = "";
    const head = el("div", "op-head");
    head.style.borderColor = t.acc;
    const hl = el("div");
    const nm = el("div", "op-name", p.name || "Your venture");
    const on = el("div", "op-one", p.oneliner || "One sentence on what it does.");
    on.style.color = t.mut;
    hl.append(nm, on);
    const tg = el("div", "op-tag", "Investor one-pager");
    tg.style.color = t.acc;
    head.append(hl, tg);
    sheet.appendChild(head);
    const grid = el("div", "op-grid");
    SECTIONS.forEach(name => {
      const b = el("div", "op-sec");
      const h = el("h4", null, name); h.style.color = t.acc;
      const body = el("p", null, s[name] || "");
      if (!s[name]) { body.textContent = "Generate the page, or click to write this yourself."; body.style.color = t.mut; body.dataset.empty = "1"; }
      body.contentEditable = "true";
      body.spellcheck = false;
      body.addEventListener("focus", () => { if (body.dataset.empty) { body.textContent = ""; delete body.dataset.empty; body.style.color = ""; } });
      body.addEventListener("input", () => { st().sections[name] = body.textContent; delete body.dataset.empty; body.style.color = ""; saveState(); });
      b.append(h, body);
      grid.appendChild(b);
    });
    sheet.appendChild(grid);
    const foot = el("div", "op-foot");
    foot.style.borderColor = t.line;
    const fl = el("p", null, st().contact || "Add your email or phone here");
    if (!st().contact) fl.style.color = t.mut;
    fl.contentEditable = "true"; fl.spellcheck = false;
    fl.addEventListener("input", () => { st().contact = fl.textContent; saveState(); });
    const fr = el("p", null, (p.name || "Venture") + " · " + new Date().toLocaleDateString(undefined, { month: "short", year: "numeric" }));
    fr.style.color = t.mut;
    foot.append(fl, fr);
    sheet.appendChild(foot);
  }

  function parseSections(text) {
    const out = {}, re = /^##\s*(.+?)\s*$/gm;
    let m, prev = null;
    const marks = [];
    while ((m = re.exec(text))) marks.push([m[1], m.index, m[0].length]);
    marks.forEach((mk, i) => {
      const start = mk[1] + mk[2];
      const end = i + 1 < marks.length ? marks[i + 1][1] : text.length;
      const key = SECTIONS.find(s => s.toLowerCase() === mk[0].toLowerCase());
      if (key) out[key] = text.slice(start, end).trim();
    });
    return Object.keys(out).length >= 4 ? out : null;
  }

  async function generate() {
    const status = $("#opStatus");
    if (!state.profile || !state.profile.name) { status.textContent = "Brief your CEO on the Venture tab first."; return; }
    status.textContent = "Writing the page...";
    try {
      const text = await aiRaw([
        { role: "system", content: ceoSystem("You write investor one-pagers. Plain words, short sentences, no hype, no adjectives stacked up. Every line earns its place. Numbers over adjectives.") },
        { role: "user", content: "Write a one-page investor teaser for this venture. Exactly these sections, each starting with its heading on its own line prefixed by '## ': " + SECTIONS.join(", ") + ". Two or three short sentences per section, no bullet points. Ground every claim in the briefing; invent nothing.\n\n" + brief() }
      ]);
      const parsed = parseSections(text);
      if (!parsed) throw new Error("unparseable");
      st().sections = parsed; saveState(); render();
      status.textContent = "Done. Click any line to edit it, then print.";
    } catch (e) {
      st().sections = localSections(); saveState(); render();
      status.textContent = "Offline draft, tune every line yourself.";
    }
  }

  $("#opGen").addEventListener("click", generate);

  function exportHtml() {
    if (!st().sections || !Object.keys(st().sections).length) { $("#opStatus").textContent = "Generate the page first."; return; }
    const clone = $("#opSheet").cloneNode(true);
    clone.removeAttribute("id");
    clone.querySelectorAll("[contenteditable]").forEach(n => n.removeAttribute("contenteditable"));
    const p = state.profile || {};
    const name = (p.name || "Venture");
    const cssText = "html,body{margin:0;padding:0;background:#efece4;font-family:Inter,system-ui,sans-serif}" +
      "body{min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;box-sizing:border-box}" +
      ".op-sheet{width:210mm;max-width:100%;margin:0 auto;border-radius:6px;box-shadow:0 18px 50px rgba(20,16,8,.28);padding:13mm 14mm;box-sizing:border-box;display:flex;flex-direction:column;font-size:13.5px;line-height:1.5}" +
      ".op-sheet *{box-sizing:border-box}" +
      ".op-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2.5px solid;padding-bottom:5mm;margin-bottom:5mm}" +
      ".op-name{font-family:'Bricolage Grotesque',sans-serif;font-size:34px;font-weight:800;letter-spacing:-.02em;line-height:1.05}" +
      ".op-one{margin-top:3px;font-size:14.5px}" +
      ".op-tag{text-align:right;font-size:11px;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}" +
      ".op-grid{display:grid;grid-template-columns:1fr 1fr;gap:5mm 7mm;flex:1}" +
      ".op-sec h4{margin:0 0 2mm;font-size:11px;letter-spacing:.14em;text-transform:uppercase}" +
      ".op-sec p{margin:0;min-height:1.2em}" +
      ".op-foot{margin-top:5mm;padding-top:4mm;border-top:1.5px solid;display:flex;justify-content:space-between;gap:12px;font-size:12.5px}" +
      ".op-foot p{margin:0}" +
      "@media(max-width:900px){.op-sheet{padding:8mm;font-size:12.5px}.op-grid{grid-template-columns:1fr;gap:4mm}}" +
      "@media print{body{padding:0;background:#fff}.op-sheet{width:210mm;height:279mm;max-width:none;aspect-ratio:auto;border-radius:0;box-shadow:none;page:onepager;-webkit-print-color-adjust:exact;print-color-adjust:exact}.op-sheet *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}@page onepager{size:A4 portrait;margin:0}";
    const doc = "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>" + name.replace(/</g, "") + " - investor one-pager</title>" +
      "<link rel='preconnect' href='https://fonts.googleapis.com'><link rel='preconnect' href='https://fonts.gstatic.com' crossorigin><link href='https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Inter:wght@400;500;600&display=swap' rel='stylesheet'>" +
      "<style>" + cssText + "</style></head><body>" + clone.outerHTML + "</body></html>";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    a.download = (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "venture") + "-one-pager.html";
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    $("#opStatus").textContent = "Saved as a single HTML file. Attach it to an email, or open it and print.";
  }
  $("#opHtml").addEventListener("click", exportHtml);
  $("#opPrint").addEventListener("click", () => {
    const p = state.profile || {};
    printHost.innerHTML = "";
    printHost.appendChild($("#opSheet").cloneNode(true));
    document.title = ((p.name || "venture") + "-one-pager").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    document.body.classList.add("op-printing");
    const off = () => document.body.classList.remove("op-printing");
    window.addEventListener("afterprint", off, { once: true });
    toast("In the print window choose Save as PDF, margins None.");
    setTimeout(() => window.print(), 150);
  });

  render();
});
