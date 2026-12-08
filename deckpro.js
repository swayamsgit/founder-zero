/* Deck Studio: designed 16:9 slides, themes, present mode, PDF / PPTX / HTML export */
(function () {
  "use strict";

  var THEMES = {
    paper:  { name: "Paper",  bg: "#f4efe4", fg: "#1c1b18", mut: "#6b665a", acc: "#e5482d", card: "#ebe4d4", line: "#d6cdb6", on: "#ffffff" },
    ink:    { name: "Ink",    bg: "#0e0f13", fg: "#ece7dc", mut: "#9b968b", acc: "#e5482d", card: "#1a1d26", line: "#2b303d", on: "#ffffff" },
    signal: { name: "Signal", bg: "#e5482d", fg: "#fff7ee", mut: "#ffe0d4", acc: "#1c1b18", card: "#d23f26", line: "#f08a72", on: "#fff7ee" },
    midnight: { name: "Midnight", bg: "#0d1b2e", fg: "#f2ead8", mut: "#8fa0b8", acc: "#d9a441", card: "#14263f", line: "#24405f", on: "#1c1b18" },
    blueprint: { name: "Blueprint", bg: "#0f3560", fg: "#eef4ff", mut: "#a3bede", acc: "#ffd166", card: "#17436f", line: "#2c5a8c", on: "#12233a" },
    forest: { name: "Forest", bg: "#101c14", fg: "#e9f0e4", mut: "#93a48d", acc: "#7fb98a", card: "#18291d", line: "#2a4030", on: "#101c14" }
  };

  var DECK_CSS = [
    ".dk-frame{container-type:inline-size;position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;background:#000}",
    ".dk-slide{position:absolute;inset:0;background:var(--dbg);color:var(--dfg);font-family:'Inter',-apple-system,'Segoe UI',Roboto,sans-serif;padding:5.4cqw 6cqw 5cqw;display:flex;flex-direction:column;overflow:hidden}",
    ".dk-slide *{box-sizing:border-box}",
    ".dk-deco{position:absolute;pointer-events:none}",
    ".dk-k{font-size:1.05cqw;letter-spacing:.24em;text-transform:uppercase;font-weight:600;color:var(--dacc);margin-bottom:1.3cqw;position:relative}",
    ".dk-h{font-family:'Fraunces',Georgia,'Times New Roman',serif;font-weight:600;font-size:3.7cqw;line-height:1.1;letter-spacing:-.01em;position:relative}",
    ".dk-foot{position:absolute;left:6cqw;right:6cqw;bottom:2.1cqw;display:flex;justify-content:space-between;font-size:.9cqw;letter-spacing:.14em;text-transform:uppercase;color:var(--dmut)}",
    ".dk-foot b{font-family:'Fraunces',Georgia,serif;font-weight:600;letter-spacing:0;font-size:1.15cqw;color:var(--dfg)}",
    ".dk-body{flex:1;position:relative;display:flex;flex-direction:column;justify-content:center;min-height:0;padding-bottom:2.4cqw}",
    /* cover */
    ".dk-L-cover{justify-content:flex-end;padding-bottom:6cqw}",
    ".dk-L-cover .dk-h{font-size:8.4cqw;line-height:1;margin-bottom:2cqw;max-width:80%}",
    ".dk-sub{font-size:1.9cqw;line-height:1.4;color:var(--dmut);max-width:62%;position:relative}",
    ".dk-meta{position:absolute;left:6cqw;top:5.4cqw;right:6cqw;display:flex;justify-content:space-between;font-size:.95cqw;letter-spacing:.2em;text-transform:uppercase;color:var(--dmut)}",
    ".dk-rule{width:6cqw;height:.45cqw;background:var(--dacc);margin-bottom:2cqw;position:relative}",
    /* statement */
    ".dk-L-statement .dk-row{display:grid;grid-template-columns:1fr 1.05fr;gap:5cqw;align-items:center;flex:1;padding-bottom:2.4cqw}",
    ".dk-L-statement .dk-h{font-size:4.5cqw}",
    ".dk-ol{list-style:none;position:relative}",
    ".dk-ol li{display:grid;grid-template-columns:3.4cqw 1fr;gap:1cqw;align-items:baseline;padding:1.25cqw 0;border-top:1px solid var(--dline);font-size:1.62cqw;line-height:1.4}",
    ".dk-ol li:last-child{border-bottom:1px solid var(--dline)}",
    ".dk-ol .n{font-family:'Fraunces',Georgia,serif;color:var(--dacc);font-size:1.5cqw;font-weight:600}",
    /* cards */
    ".dk-cards{display:grid;gap:1.5cqw;margin-top:2.4cqw;flex:1;align-content:center;position:relative}",
    ".dk-card{background:var(--dcard);border-radius:.9cqw;padding:2.3cqw 2.1cqw;display:flex;flex-direction:column;gap:1cqw;border:1px solid var(--dline);min-height:0}",
    ".dk-card .n{font-family:'Fraunces',Georgia,serif;font-size:2.5cqw;color:var(--dacc);font-weight:600;line-height:1}",
    ".dk-card .t{font-size:1.65cqw;line-height:1.42}",
    /* stats */
    ".dk-stats{display:grid;gap:1.5cqw;margin:2.6cqw 0 2cqw;position:relative}",
    ".dk-stat{border-top:.3cqw solid var(--dacc);padding-top:1.2cqw}",
    ".dk-stat .v{font-family:'Fraunces',Georgia,serif;font-weight:600;font-size:5.4cqw;line-height:1;letter-spacing:-.02em;color:var(--dfg)}",
    ".dk-stat .l{font-size:1.3cqw;line-height:1.35;color:var(--dmut);margin-top:.9cqw}",
    ".dk-two{display:grid;grid-template-columns:1fr 1fr;gap:0 3.4cqw;position:relative}",
    ".dk-two li{list-style:none;position:relative;padding:.9cqw 0 .9cqw 1.9cqw;font-size:1.45cqw;line-height:1.4;border-top:1px solid var(--dline)}",
    ".dk-two li::before{content:'';position:absolute;left:0;top:1.55cqw;width:.7cqw;height:.7cqw;background:var(--dacc)}",
    /* timeline */
    ".dk-tl{display:grid;gap:1.6cqw;position:relative;margin-top:3.2cqw;padding-top:3.6cqw}",
    ".dk-tl::before{content:'';position:absolute;left:0;right:0;top:1.35cqw;height:2px;background:var(--dline)}",
    ".dk-node{position:relative;font-size:1.42cqw;line-height:1.42}",
    ".dk-node .dot{position:absolute;top:-3.6cqw;left:0;width:2.7cqw;height:2.7cqw;border-radius:50%;background:var(--dacc);color:var(--don);display:flex;align-items:center;justify-content:center;font-weight:600;font-size:1.15cqw}",
    /* split */
    ".dk-L-split .dk-row{display:grid;grid-template-columns:1fr 1.15fr;gap:5cqw;align-items:center;flex:1;padding-bottom:2.4cqw}",
    ".dk-L-split .dk-h{font-size:4.2cqw}",
    ".dk-list{list-style:none;position:relative}",
    ".dk-list li{position:relative;padding:1.2cqw 0 1.2cqw 2.2cqw;font-size:1.6cqw;line-height:1.42;border-top:1px solid var(--dline)}",
    ".dk-list li:last-child{border-bottom:1px solid var(--dline)}",
    ".dk-list li::before{content:'';position:absolute;left:0;top:1.95cqw;width:.8cqw;height:.8cqw;background:var(--dacc)}",
    /* close */
    ".dk-L-close{justify-content:center;align-items:flex-start}",
    ".dk-L-close .dk-h{font-size:7cqw;line-height:1.02;max-width:84%;margin-bottom:2cqw}",
    "[contenteditable=true]{outline:none;cursor:text}",
    "[contenteditable=true]:hover{box-shadow:0 0 0 1px rgba(229,72,45,.35);border-radius:3px}",
    "[contenteditable=true]:focus{box-shadow:0 0 0 2px rgba(229,72,45,.7);border-radius:3px}"
  ].join("\n");

  var STUDIO_CSS = [
    ".dks{display:grid;grid-template-columns:168px 1fr;gap:20px;align-items:start}",
    ".dks-rail{display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 210px);overflow:auto;position:sticky;top:78px;padding-right:4px}",
    ".dks-thumb{position:relative;border:2px solid var(--line);border-radius:6px;overflow:hidden;cursor:pointer;background:none;padding:0;display:block;width:100%}",
    ".dks-thumb:hover{border-color:var(--gold-dim)}",
    ".dks-thumb.on{border-color:var(--gold)}",
    ".dks-thumb .dk-frame{pointer-events:none}",
    ".dks-thumb i{position:absolute;left:5px;bottom:4px;font-style:normal;font-size:10px;background:rgba(0,0,0,.6);color:#fff;border-radius:3px;padding:1px 5px;z-index:2}",
    ".dks-main{min-width:0}",
    ".dks-stage{border:1px solid var(--line);border-radius:8px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}",
    ".dks-tools{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px;align-items:center}",
    ".dks-tools .btn{padding:7px 12px;font-size:12.5px}",
    ".dks-note{width:100%;margin-top:10px;min-height:66px;font-size:13.5px;line-height:1.5}",
    ".dks-theme{display:inline-flex;gap:6px;align-items:center;margin-left:4px}",
    ".dks-sw{width:26px;height:26px;border-radius:50%;border:2px solid var(--line);cursor:pointer;padding:0}",
    ".dks-sw.on{border-color:var(--ink);box-shadow:0 0 0 2px var(--bg),0 0 0 3.5px var(--gold)}",
    ".dks-lab{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--faint);margin-right:2px}",
    ".dk-pres{position:fixed;inset:0;background:#000;z-index:9999;display:flex;align-items:center;justify-content:center}",
    ".dk-pres .dk-frame{width:min(100vw,calc(100vh*16/9));height:auto}",
    ".dk-pres-bar{position:fixed;left:0;top:0;height:3px;background:#e5482d;transition:width .25s}",
    ".dk-pres-note{position:fixed;left:0;right:0;bottom:0;padding:14px 24px;background:rgba(0,0,0,.85);color:#e8e2d4;font:15px/1.5 Inter,sans-serif;text-align:center}",
    ".dk-pres-hint{position:fixed;right:16px;top:10px;color:#777;font:12px Inter,sans-serif;letter-spacing:.06em}",
    "#dkPrint{display:none}",
    "@media (max-width:860px){.dks{grid-template-columns:1fr}.dks-rail{flex-direction:row;max-height:none;position:static;overflow-x:auto;padding-bottom:6px}.dks-thumb{width:140px;flex:none}}",
    "@media print{@page{size:13.333in 7.5in;margin:0}html,body{background:#fff!important}body>*:not(#dkPrint){display:none!important}#dkPrint{display:block!important}#dkPrint .dk-frame{width:13.333in;height:7.5in;aspect-ratio:auto;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}#dkPrint .dk-slide,#dkPrint .dk-slide *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}"
  ].join("\n");

  function h(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function statusEl() { return document.getElementById("deckStatus"); }
  function say(t) { var e = statusEl(); if (e) e.textContent = t; }

  var sel = 0;

  /* ---------- model ---------- */
  function ensure() {
    var d = state.deck;
    if (!d) return null;
    var p = state.profile || {};
    d.theme = THEMES[d.theme] ? d.theme : "paper";
    d.cover = d.cover || { title: p.name || "Your venture", sub: p.oneliner || "", kicker: "Investor deck" };
    d.close = d.close || { title: "Let's build " + (p.name || "this") + " together.", sub: "Questions, intros and honest feedback are all welcome." };
    d.slides.forEach(function (s) { if (!Array.isArray(s.bullets)) s.bullets = []; });
    return d;
  }

  function layoutFor(s) {
    var k = String(s.kicker || "").toLowerCase();
    var hasStats = Array.isArray(s.stats) && s.stats.filter(function (x) { return x && x.value; }).length >= 2;
    if (hasStats) return "stats";
    if (/problem/.test(k)) return "statement";
    if (/go-to-market|roadmap|plan|traction|milestone/.test(k)) return "timeline";
    if (/compet|why now|vision|story/.test(k)) return "split";
    return "cards";
  }

  function flat(d) {
    var out = [{ layout: "cover", ref: "cover" }];
    d.slides.forEach(function (s, i) {
      out.push({ layout: layoutFor(s), ref: i, s: s });
    });
    out.push({ layout: "close", ref: "close" });
    return out;
  }

  /* ---------- slide markup ---------- */
  function tx(editable, cls, f, idx, text, tag) {
    return "<" + (tag || "div") + " class='" + cls + "'" + (editable ? " contenteditable='true' spellcheck='false' data-f='" + f + "' data-i='" + idx + "'" : "") + ">" + h(text) + "</" + (tag || "div") + ">";
  }

  function decoFor(layout) {
    var c = "var(--dacc)";
    if (layout === "cover") return "<svg class='dk-deco' style='right:-6cqw;top:-8cqw;width:46cqw;height:46cqw' viewBox='0 0 100 100'><circle cx='50' cy='50' r='46' fill='none' stroke='" + c + "' stroke-width='.7'/><circle cx='50' cy='50' r='30' fill='none' stroke='" + c + "' stroke-width='.7' opacity='.6'/><circle cx='50' cy='50' r='14' fill='" + c + "'/></svg>";
    if (layout === "close") return "<svg class='dk-deco' style='right:-4cqw;bottom:-10cqw;width:42cqw;height:42cqw' viewBox='0 0 100 100'><circle cx='50' cy='50' r='46' fill='none' stroke='" + c + "' stroke-width='.7'/><circle cx='50' cy='50' r='24' fill='" + c + "' opacity='.9'/></svg>";
    if (layout === "stats") return "<svg class='dk-deco' style='right:0;top:0;width:12cqw;height:12cqw' viewBox='0 0 100 100'><path d='M100 0 L100 100 L0 0 Z' fill='" + c + "'/></svg>";
    if (layout === "statement") return "<div class='dk-deco' style='left:0;top:0;bottom:0;width:.9cqw;background:" + c + "'></div>";
    return "<div class='dk-deco' style='right:0;top:0;width:7cqw;height:.9cqw;background:" + c + "'></div>";
  }

  function slideHTML(item, d, n, total, editable) {
    var T = THEMES[d.theme];
    var style = "--dbg:" + T.bg + ";--dfg:" + T.fg + ";--dmut:" + T.mut + ";--dacc:" + T.acc + ";--dcard:" + T.card + ";--dline:" + T.line + ";--don:" + T.on;
    var name = (state.profile && state.profile.name) || d.cover.title || "";
    var L = item.layout, html = "";
    var foot = "<div class='dk-foot'><b>" + h(name) + "</b><span>" + pad2(n) + " / " + pad2(total) + "</span></div>";
    if (L === "cover") {
      var stage = (state.profile && state.profile.stage) || "";
      html += "<div class='dk-meta'><span>" + tx(editable, "", "cover.kicker", 0, d.cover.kicker, "span") + "</span><span>" + h(stage) + "</span></div>";
      html += "<div class='dk-rule'></div>" + tx(editable, "dk-h", "cover.title", 0, d.cover.title, "div") + tx(editable, "dk-sub", "cover.sub", 0, d.cover.sub, "div");
    } else if (L === "close") {
      html += "<div class='dk-rule'></div>" + tx(editable, "dk-h", "close.title", 0, d.close.title, "div") + tx(editable, "dk-sub", "close.sub", 0, d.close.sub, "div") + foot;
    } else {
      var s = item.s, i = item.ref, b = s.bullets;
      var head = tx(editable, "dk-k", "kicker", i, s.kicker) + tx(editable, "dk-h", "title", i, s.title);
      var bl = function (cls, wrapTag) {
        return b.map(function (t, j) { return "<li>" + tx(editable, "", "bullet", i + ":" + j, t, "span") + "</li>"; }).join("");
      };
      if (L === "statement") {
        html += "<div class='dk-row'><div>" + head + "</div><ol class='dk-ol'>" + b.map(function (t, j) {
          return "<li><span class='n'>" + pad2(j + 1) + "</span>" + tx(editable, "", "bullet", i + ":" + j, t, "span") + "</li>";
        }).join("") + "</ol></div>";
      } else if (L === "split") {
        html += "<div class='dk-row'><div>" + head + "</div><ul class='dk-list'>" + bl() + "</ul></div>";
      } else if (L === "stats") {
        var st = (s.stats || []).filter(function (x) { return x && x.value; }).slice(0, 3);
        html += head + "<div class='dk-body'><div class='dk-stats' style='grid-template-columns:repeat(" + st.length + ",1fr)'>" + st.map(function (x, j) {
          return "<div class='dk-stat'>" + tx(editable, "v", "statv", i + ":" + j, x.value) + tx(editable, "l", "statl", i + ":" + j, x.label) + "</div>";
        }).join("") + "</div><ul class='dk-two'>" + bl() + "</ul></div>";
      } else if (L === "timeline") {
        var cols = Math.min(Math.max(b.length, 1), 4);
        html += head + "<div class='dk-body'><div class='dk-tl' style='grid-template-columns:repeat(" + cols + ",1fr)'>" + b.slice(0, 4).map(function (t, j) {
          return "<div class='dk-node'><span class='dot'>" + (j + 1) + "</span>" + tx(editable, "", "bullet", i + ":" + j, t, "span") + "</div>";
        }).join("") + "</div></div>";
      } else {
        var cn = b.length >= 4 ? 2 : Math.max(b.length, 1);
        if (b.length === 4) cn = 4;
        html += head + "<div class='dk-body'><div class='dk-cards' style='grid-template-columns:repeat(" + cn + ",1fr)'>" + b.map(function (t, j) {
          return "<div class='dk-card'><span class='n'>" + pad2(j + 1) + "</span>" + tx(editable, "t", "bullet", i + ":" + j, t, "span") + "</div>";
        }).join("") + "</div></div>";
      }
      html += foot;
    }
    return "<div class='dk-frame'><div class='dk-slide dk-L-" + L + "' style='" + style + "'>" + decoFor(L) + html + "</div></div>";
  }

  /* ---------- studio render ---------- */
  function render() {
    var root = document.getElementById("deckStudio");
    if (!root) return;
    var d = ensure();
    if (!d) {
      root.innerHTML = "<div class='empty-hint'>No deck yet. Brief your CEO on the Venture page, then press Generate deck.</div>";
      return;
    }
    var items = flat(d);
    if (sel >= items.length) sel = items.length - 1;
    if (sel < 0) sel = 0;
    var total = items.length;
    var rail = items.map(function (it, k) {
      return "<button class='dks-thumb" + (k === sel ? " on" : "") + "' data-k='" + k + "' aria-label='Slide " + (k + 1) + "'>" + slideHTML(it, d, k + 1, total, false) + "<i>" + (k + 1) + "</i></button>";
    }).join("");
    var cur = items[sel];
    var note = cur.s ? (cur.s.note || "") : "";
    var sw = Object.keys(THEMES).map(function (k) {
      return "<button class='dks-sw" + (d.theme === k ? " on" : "") + "' data-theme='" + k + "' title='" + THEMES[k].name + "' aria-label='" + THEMES[k].name + " theme' style='background:" + THEMES[k].bg + ";'><span style='display:block;width:10px;height:10px;border-radius:50%;margin:auto;background:" + THEMES[k].acc + "'></span></button>";
    }).join("");
    var isMid = typeof cur.ref === "number";
    root.innerHTML =
      "<div class='dks'><div class='dks-rail'>" + rail + "</div><div class='dks-main'>" +
      "<div class='dks-stage'>" + slideHTML(cur, d, sel + 1, total, true) + "</div>" +
      "<div class='dks-tools'><span class='dks-lab'>Theme</span><span class='dks-theme'>" + sw + "</span>" +
      "<span style='flex:1'></span>" +
      (isMid ? "<button class='btn btn-ghost' data-act='left'>Move earlier</button><button class='btn btn-ghost' data-act='right'>Move later</button><button class='btn btn-ghost' data-act='dup'>Duplicate</button><button class='btn btn-ghost' data-act='del'>Delete</button>" : "") +
      "<button class='btn btn-ghost' data-act='add'>Add slide</button></div>" +
      (isMid ? "<textarea class='dks-note' data-f='note' placeholder='Speaker note for this slide'>" + h(note) + "</textarea>" : "") +
      "</div></div>";
  }

  function refreshThumb() {
    var d = state.deck; if (!d) return;
    var items = flat(d);
    var btn = document.querySelector(".dks-thumb[data-k='" + sel + "']");
    if (btn) {
      btn.innerHTML = slideHTML(items[sel], d, sel + 1, items.length, false) + "<i>" + (sel + 1) + "</i>";
    }
  }

  /* ---------- editing ---------- */
  function onInput(e) {
    var t = e.target, d = state.deck;
    if (!d) return;
    var f = t.dataset && t.dataset.f;
    if (!f) return;
    var val = t.tagName === "TEXTAREA" ? t.value : t.textContent;
    if (f === "note") { var it = flat(d)[sel]; if (it.s) it.s.note = val; saveState(); return; }
    var i = t.dataset.i || "0";
    if (f === "cover.title") d.cover.title = val;
    else if (f === "cover.sub") d.cover.sub = val;
    else if (f === "cover.kicker") d.cover.kicker = val;
    else if (f === "close.title") d.close.title = val;
    else if (f === "close.sub") d.close.sub = val;
    else {
      var parts = String(i).split(":"), s = d.slides[Number(parts[0])];
      if (!s) return;
      if (f === "kicker") s.kicker = val;
      else if (f === "title") s.title = val;
      else if (f === "bullet") s.bullets[Number(parts[1])] = val;
      else if (f === "statv") s.stats[Number(parts[1])].value = val;
      else if (f === "statl") s.stats[Number(parts[1])].label = val;
    }
    saveState();
    refreshThumb();
  }

  function onClick(e) {
    var d = state.deck; if (!d) return;
    var th = e.target.closest(".dks-thumb");
    if (th) { sel = Number(th.dataset.k); render(); return; }
    var sw = e.target.closest(".dks-sw");
    if (sw) { d.theme = sw.dataset.theme; saveState(); render(); return; }
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var idx = sel - 1, a = b.dataset.act, arr = d.slides;
    if (a === "left" && idx > 0) { var x = arr[idx]; arr[idx] = arr[idx - 1]; arr[idx - 1] = x; sel--; }
    else if (a === "right" && idx < arr.length - 1) { var y = arr[idx]; arr[idx] = arr[idx + 1]; arr[idx + 1] = y; sel++; }
    else if (a === "dup" && arr[idx]) { arr.splice(idx + 1, 0, JSON.parse(JSON.stringify(arr[idx]))); sel++; }
    else if (a === "del" && arr[idx]) { if (arr.length <= 1) return; arr.splice(idx, 1); sel = Math.max(1, sel - 1); }
    else if (a === "add") {
      var pos = idx >= 0 && idx < arr.length ? idx + 1 : arr.length;
      arr.splice(pos, 0, { kicker: "New slide", title: "Click to write the headline", bullets: ["First point", "Second point", "Third point"], note: "" });
      sel = pos + 1;
    }
    saveState(); render();
  }

  /* ---------- present ---------- */
  function present() {
    var d = ensure();
    if (!d) { say("Generate a deck first."); return; }
    var items = flat(d), k = sel, showNote = false;
    var ov = document.createElement("div");
    ov.className = "dk-pres";
    var bar = document.createElement("div"); bar.className = "dk-pres-bar";
    var hint = document.createElement("div"); hint.className = "dk-pres-hint"; hint.textContent = "Arrows to move   N notes   F full screen   Esc exit";
    var noteEl = document.createElement("div"); noteEl.className = "dk-pres-note"; noteEl.hidden = true;
    var stage = document.createElement("div");
    stage.style.cssText = "display:contents";
    ov.appendChild(stage); ov.appendChild(bar); ov.appendChild(hint); ov.appendChild(noteEl);
    document.body.appendChild(ov);
    function draw() {
      stage.innerHTML = slideHTML(items[k], d, k + 1, items.length, false);
      bar.style.width = ((k + 1) / items.length * 100) + "%";
      noteEl.textContent = items[k].s && items[k].s.note ? items[k].s.note : "No note for this slide.";
      noteEl.hidden = !showNote;
    }
    function close() {
      document.removeEventListener("keydown", key, true);
      if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (x) {} }
      ov.remove();
      sel = k; render();
    }
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown" || e.key === "Enter") { e.preventDefault(); if (k < items.length - 1) { k++; draw(); } }
      else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace") { e.preventDefault(); if (k > 0) { k--; draw(); } }
      else if (e.key === "n" || e.key === "N") { showNote = !showNote; draw(); }
      else if (e.key === "f" || e.key === "F") { if (document.fullscreenElement) document.exitFullscreen(); else if (ov.requestFullscreen) ov.requestFullscreen().catch(function () {}); }
    }
    document.addEventListener("keydown", key, true);
    ov.addEventListener("click", function (e) {
      if (e.clientX < window.innerWidth * 0.3) { if (k > 0) { k--; draw(); } }
      else if (k < items.length - 1) { k++; draw(); } else close();
    });
    var sx = null;
    ov.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    ov.addEventListener("touchend", function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { e.preventDefault(); if (dx < 0 && k < items.length - 1) k++; else if (dx > 0 && k > 0) k--; draw(); }
    });
    if (ov.requestFullscreen) { try { ov.requestFullscreen().catch(function () {}); } catch (x) {} }
    draw();
  }

  /* ---------- exports ---------- */
  function fname(ext) {
    var n = ((state.profile && state.profile.name) || "pitch-deck").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "pitch-deck";
    return n + "-pitch-deck." + ext;
  }
  function download(name, blob) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function exportPDF() {
    var d = ensure();
    if (!d) { say("Generate a deck first."); return; }
    var items = flat(d);
    var box = document.getElementById("dkPrint");
    if (!box) { box = document.createElement("div"); box.id = "dkPrint"; document.body.appendChild(box); }
    box.innerHTML = items.map(function (it, k) { return slideHTML(it, d, k + 1, items.length, false); }).join("");
    document.title = fname("pdf").replace(/\.pdf$/, "");
    say("In the print window choose Save as PDF, and set margins to None.");
    setTimeout(function () { window.print(); }, 150);
  }

  function exportHTML() {
    var d = ensure();
    if (!d) { say("Generate a deck first."); return; }
    var items = flat(d);
    var slides = items.map(function (it, k) { return "<section class='xs" + (k === 0 ? " on" : "") + "'>" + slideHTML(it, d, k + 1, items.length, false) + "</section>"; }).join("\n");
    var title = h((state.profile && state.profile.name) || "Pitch deck");
    var doc = "<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>" + title + " pitch deck</title>" +
      "<link rel='preconnect' href='https://fonts.googleapis.com'><link href='https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=Inter:wght@400;500;600&display=swap' rel='stylesheet'>" +
      "<style>html,body{margin:0;height:100%;background:#111}body{display:flex;align-items:center;justify-content:center}.xs{display:none;width:min(100vw,calc(100vh*16/9))}.xs.on{display:block}" +
      ".bar{position:fixed;left:0;top:0;height:3px;background:#e5482d}.hint{position:fixed;right:12px;bottom:8px;color:#777;font:12px Inter,sans-serif}" +
      "@media print{@page{size:13.333in 7.5in;margin:0}body{display:block;background:#fff}.xs{display:block!important;width:13.333in;page-break-after:always}.xs .dk-frame{height:7.5in;aspect-ratio:auto}.bar,.hint{display:none}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}\n" +
      DECK_CSS + "</style></head><body>" + slides + "<div class='bar' id='b'></div><div class='hint'>Arrow keys or click to move. F for full screen.</div>" +
      "<script>(function(){var s=[].slice.call(document.querySelectorAll('.xs')),k=0,b=document.getElementById('b');function go(n){if(n<0||n>=s.length)return;s[k].classList.remove('on');k=n;s[k].classList.add('on');b.style.width=((k+1)/s.length*100)+'%'}go(0);" +
      "document.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown')go(k+1);else if(e.key==='ArrowLeft'||e.key==='PageUp')go(k-1);else if(e.key==='f'||e.key==='F'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}});" +
      "document.addEventListener('click',function(e){go(e.clientX<innerWidth*.3?k-1:k+1)})})();<\/script></body></html>";
    download(fname("html"), new Blob([doc], { type: "text/html" }));
    say("Saved as a single HTML file. Open it in any browser to present.");
  }

  /* --- minimal zip (store) --- */
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var nm = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nm, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + data.length;
    });
    var csize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  }

  /* --- pptx --- */
  function X(s) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function E(v) { return Math.round(v * 914400); }
  function hex(c) { return c.replace("#", "").toUpperCase(); }

  function para(p) {
    var ppr = "<a:pPr algn='" + (p.align || "l") + "'" + (p.bullet ? " marL='285750' indent='-285750'" : " marL='0' indent='0'") + ">" +
      "<a:lnSpc><a:spcPct val='" + (p.line || 100000) + "'/></a:lnSpc>" +
      "<a:spcBef><a:spcPts val='0'/></a:spcBef><a:spcAft><a:spcPts val='" + (p.after || 0) + "'/></a:spcAft>" +
      (p.bullet ? "<a:buClr><a:srgbClr val='" + hex(p.bullet) + "'/></a:buClr><a:buSzPct val='70000'/><a:buFont typeface='Arial'/><a:buChar char='&#9632;'/>" : "<a:buNone/>") + "</a:pPr>";
    return "<a:p>" + ppr + "<a:r><a:rPr lang='en-US' sz='" + Math.round(p.size * 100) + "' b='" + (p.bold ? 1 : 0) + "' spc='" + (p.spc || 0) + "' dirty='0'><a:solidFill><a:srgbClr val='" + hex(p.color) + "'/></a:solidFill><a:latin typeface='" + (p.font || "Calibri") + "'/><a:cs typeface='" + (p.font || "Calibri") + "'/></a:rPr><a:t>" + X(p.text) + "</a:t></a:r></a:p>";
  }

  function PX() {
    var id = 1;
    return {
      shape: function (o) {
        id++;
        var geom = o.prst || "rect";
        var fill = o.fill ? "<a:solidFill><a:srgbClr val='" + hex(o.fill) + "'/></a:solidFill>" : "<a:noFill/>";
        var ln = o.line ? "<a:ln w='9525'><a:solidFill><a:srgbClr val='" + hex(o.line) + "'/></a:solidFill></a:ln>" : "<a:ln><a:noFill/></a:ln>";
        var body = o.paras && o.paras.length ? o.paras.map(para).join("") : "<a:p><a:endParaRPr lang='en-US'/></a:p>";
        var ins = o.inset == null ? 0 : o.inset;
        return "<p:sp><p:nvSpPr><p:cNvPr id='" + id + "' name='" + (o.name || ("Shape " + id)) + "'/><p:cNvSpPr" + (o.paras ? " txBox='1'" : "") + "/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x='" + E(o.x) + "' y='" + E(o.y) + "'/><a:ext cx='" + E(o.w) + "' cy='" + E(o.h) + "'/></a:xfrm><a:prstGeom prst='" + geom + "'><a:avLst/></a:prstGeom>" + fill + ln + "</p:spPr>" +
          "<p:txBody><a:bodyPr wrap='square' lIns='" + E(ins) + "' tIns='" + E(ins) + "' rIns='" + E(ins) + "' bIns='" + E(ins) + "' anchor='" + (o.anchor || "t") + "'><a:normAutofit/></a:bodyPr><a:lstStyle/>" + body + "</p:txBody></p:sp>";
      }
    };
  }

  function pptSlide(it, d, n, total) {
    var T = THEMES[d.theme], P = PX(), out = [], name = (state.profile && state.profile.name) || d.cover.title || "";
    var W = 13.333, M = 0.85, SERIF = "Georgia";
    var foot = function () {
      out.push(P.shape({ x: M, y: 6.95, w: 6, h: 0.3, name: "Footer", paras: [{ text: name, size: 10, color: T.mut, font: SERIF, bold: true }] }));
      out.push(P.shape({ x: W - M - 2, y: 6.95, w: 2, h: 0.3, name: "Page", paras: [{ text: pad2(n) + " / " + pad2(total), size: 10, color: T.mut, align: "r", spc: 100 }] }));
    };
    if (it.layout === "cover") {
      out.push(P.shape({ prst: "ellipse", x: 8.7, y: -1.3, w: 6.2, h: 6.2, line: T.acc, name: "Ring" }));
      out.push(P.shape({ prst: "ellipse", x: 10.9, y: 0.9, w: 1.8, h: 1.8, fill: T.acc, name: "Dot" }));
      out.push(P.shape({ x: M, y: 0.7, w: 6, h: 0.35, name: "Label", paras: [{ text: d.cover.kicker.toUpperCase(), size: 11, color: T.mut, spc: 300 }] }));
      out.push(P.shape({ x: M, y: 3.35, w: 0.85, h: 0.07, fill: T.acc, name: "Rule" }));
      out.push(P.shape({ x: M, y: 3.6, w: 10.5, h: 2.0, anchor: "t", name: "Title", paras: [{ text: d.cover.title, size: 60, color: T.fg, font: SERIF, bold: true }] }));
      out.push(P.shape({ x: M, y: 5.55, w: 8.2, h: 1.1, name: "Subtitle", paras: [{ text: d.cover.sub, size: 20, color: T.mut, line: 110000 }] }));
    } else if (it.layout === "close") {
      out.push(P.shape({ prst: "ellipse", x: 9.2, y: 3.6, w: 5.6, h: 5.6, line: T.acc, name: "Ring" }));
      out.push(P.shape({ prst: "ellipse", x: 10.8, y: 5.2, w: 2.4, h: 2.4, fill: T.acc, name: "Dot" }));
      out.push(P.shape({ x: M, y: 2.0, w: 0.85, h: 0.07, fill: T.acc, name: "Rule" }));
      out.push(P.shape({ x: M, y: 2.3, w: 10.5, h: 2.6, name: "Title", paras: [{ text: d.close.title, size: 52, color: T.fg, font: SERIF, bold: true }] }));
      out.push(P.shape({ x: M, y: 4.95, w: 8, h: 1, name: "Subtitle", paras: [{ text: d.close.sub, size: 20, color: T.mut, line: 110000 }] }));
      foot();
    } else {
      var s = it.s, b = s.bullets.slice(0, 5), L = it.layout;
      out.push(P.shape({ x: W - 1.2, y: 0, w: 1.2, h: 0.13, fill: T.acc, name: "Accent" }));
      var left = (L === "statement" || L === "split");
      out.push(P.shape({ x: M, y: 0.7, w: left ? 5 : 11, h: 0.3, name: "Kicker", paras: [{ text: String(s.kicker).toUpperCase(), size: 11, color: T.acc, bold: true, spc: 300 }] }));
      out.push(P.shape({ x: M, y: 1.1, w: left ? 5 : 11.6, h: left ? 3.6 : 1.5, name: "Title", paras: [{ text: s.title, size: left ? 34 : 32, color: T.fg, font: SERIF, bold: true, line: 95000 }] }));
      if (left) {
        var y0 = 1.1, rowH = Math.min(1.1, 5.4 / Math.max(b.length, 1));
        b.forEach(function (t, j) {
          var y = y0 + j * rowH;
          out.push(P.shape({ x: 6.6, y: y, w: 5.9, h: 0.02, fill: T.line, name: "Rule" }));
          if (L === "statement") out.push(P.shape({ x: 6.6, y: y + 0.12, w: 0.6, h: 0.4, name: "Num", paras: [{ text: pad2(j + 1), size: 15, color: T.acc, font: SERIF, bold: true }] }));
          else out.push(P.shape({ x: 6.6, y: y + 0.2, w: 0.14, h: 0.14, fill: T.acc, name: "Marker" }));
          out.push(P.shape({ x: 7.3, y: y + 0.1, w: 5.2, h: rowH - 0.15, name: "Point " + (j + 1), paras: [{ text: t, size: 18, color: T.fg, line: 105000 }] }));
        });
      } else if (L === "stats") {
        var st = (s.stats || []).filter(function (x) { return x && x.value; }).slice(0, 3), cw = (11.6 - 0.4 * (st.length - 1)) / st.length;
        st.forEach(function (x, j) {
          var x0 = M + j * (cw + 0.4);
          out.push(P.shape({ x: x0, y: 2.65, w: cw, h: 0.05, fill: T.acc, name: "StatRule" }));
          out.push(P.shape({ x: x0, y: 2.85, w: cw, h: 1.0, name: "StatValue", paras: [{ text: x.value, size: 44, color: T.fg, font: SERIF, bold: true }] }));
          out.push(P.shape({ x: x0, y: 3.9, w: cw, h: 0.8, name: "StatLabel", paras: [{ text: x.label, size: 15, color: T.mut }] }));
        });
        out.push(P.shape({ x: M, y: 4.95, w: 11.6, h: 1.9, name: "Points", paras: b.map(function (t) { return { text: t, size: 16, color: T.fg, bullet: T.acc, after: 500 }; }) }));
      } else if (L === "timeline") {
        var cols = Math.min(Math.max(b.length, 1), 4), cw2 = (11.6 - 0.35 * (cols - 1)) / cols;
        out.push(P.shape({ x: M, y: 3.6, w: 11.6, h: 0.02, fill: T.line, name: "Line" }));
        b.slice(0, 4).forEach(function (t, j) {
          var x0 = M + j * (cw2 + 0.35);
          out.push(P.shape({ prst: "ellipse", x: x0, y: 3.35, w: 0.5, h: 0.5, fill: T.acc, name: "Step " + (j + 1), anchor: "ctr", paras: [{ text: String(j + 1), size: 13, color: T.on, bold: true, align: "ctr" }] }));
          out.push(P.shape({ x: x0, y: 4.1, w: cw2, h: 2.5, name: "Step text " + (j + 1), paras: [{ text: t, size: 17, color: T.fg, line: 105000 }] }));
        });
      } else {
        var cn = b.length === 4 ? 4 : (b.length >= 5 ? 3 : Math.max(b.length, 1)), gap = 0.3, rows = Math.ceil(b.length / cn);
        var cw3 = (11.6 - gap * (cn - 1)) / cn, ch = rows > 1 ? 1.95 : 3.0;
        b.forEach(function (t, j) {
          var c = j % cn, r = Math.floor(j / cn), x0 = M + c * (cw3 + gap), y0 = 2.85 + r * (ch + gap);
          out.push(P.shape({ x: x0, y: y0, w: cw3, h: ch, fill: T.card, line: T.line, name: "Card " + (j + 1) }));
          out.push(P.shape({ x: x0 + 0.25, y: y0 + 0.22, w: 1, h: 0.5, name: "CardNum", paras: [{ text: pad2(j + 1), size: 24, color: T.acc, font: SERIF, bold: true }] }));
          out.push(P.shape({ x: x0 + 0.25, y: y0 + 0.85, w: cw3 - 0.5, h: ch - 1.05, name: "CardText", paras: [{ text: t, size: 17, color: T.fg, line: 105000 }] }));
        });
      }
      foot();
    }
    var bg = "<p:bg><p:bgPr><a:solidFill><a:srgbClr val='" + hex(T.bg) + "'/></a:solidFill><a:effectLst/></p:bgPr></p:bg>";
    return "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><p:sld xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships' xmlns:p='http://schemas.openxmlformats.org/presentationml/2006/main'><p:cSld>" + bg +
      "<p:spTree><p:nvGrpSpPr><p:cNvPr id='1' name=''/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='0' cy='0'/><a:chOff x='0' y='0'/><a:chExt cx='0' cy='0'/></a:xfrm></p:grpSpPr>" + out.join("") +
      "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>";
  }

  function exportPPTX() {
    var d = ensure();
    if (!d) { say("Generate a deck first."); return; }
    var items = flat(d), NS = "xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships' xmlns:p='http://schemas.openxmlformats.org/presentationml/2006/main'";
    var H = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>";
    var REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    var files = [];
    var ct = H + "<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'><Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/>" +
      "<Override PartName='/ppt/presentation.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'/>" +
      "<Override PartName='/ppt/slideMasters/slideMaster1.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml'/>" +
      "<Override PartName='/ppt/slideLayouts/slideLayout1.xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml'/>" +
      "<Override PartName='/ppt/theme/theme1.xml' ContentType='application/vnd.openxmlformats-officedocument.theme+xml'/>" +
      items.map(function (_, k) { return "<Override PartName='/ppt/slides/slide" + (k + 1) + ".xml' ContentType='application/vnd.openxmlformats-officedocument.presentationml.slide+xml'/>"; }).join("") + "</Types>";
    files.push({ name: "[Content_Types].xml", data: ct });
    files.push({ name: "_rels/.rels", data: H + "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='" + REL + "/officeDocument' Target='ppt/presentation.xml'/></Relationships>" });
    files.push({ name: "ppt/presentation.xml", data: H + "<p:presentation " + NS + "><p:sldMasterIdLst><p:sldMasterId id='2147483648' r:id='rId1'/></p:sldMasterIdLst><p:sldIdLst>" +
      items.map(function (_, k) { return "<p:sldId id='" + (256 + k) + "' r:id='rId" + (k + 2) + "'/>"; }).join("") + "</p:sldIdLst><p:sldSz cx='12192000' cy='6858000'/><p:notesSz cx='6858000' cy='9144000'/></p:presentation>" });
    files.push({ name: "ppt/_rels/presentation.xml.rels", data: H + "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='" + REL + "/slideMaster' Target='slideMasters/slideMaster1.xml'/>" +
      items.map(function (_, k) { return "<Relationship Id='rId" + (k + 2) + "' Type='" + REL + "/slide' Target='slides/slide" + (k + 1) + ".xml'/>"; }).join("") + "</Relationships>" });
    var grp = "<p:spTree><p:nvGrpSpPr><p:cNvPr id='1' name=''/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='0' cy='0'/><a:chOff x='0' y='0'/><a:chExt cx='0' cy='0'/></a:xfrm></p:grpSpPr></p:spTree>";
    files.push({ name: "ppt/slideMasters/slideMaster1.xml", data: H + "<p:sldMaster " + NS + "><p:cSld><p:bg><p:bgRef idx='1001'><a:schemeClr val='bg1'/></p:bgRef></p:bg>" + grp + "</p:cSld><p:clrMap bg1='lt1' tx1='dk1' bg2='lt2' tx2='dk2' accent1='accent1' accent2='accent2' accent3='accent3' accent4='accent4' accent5='accent5' accent6='accent6' hlink='hlink' folHlink='folHlink'/><p:sldLayoutIdLst><p:sldLayoutId id='2147483649' r:id='rId1'/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz='3200'/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz='1800'/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz='1800'/></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>" });
    files.push({ name: "ppt/slideMasters/_rels/slideMaster1.xml.rels", data: H + "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='" + REL + "/slideLayout' Target='../slideLayouts/slideLayout1.xml'/><Relationship Id='rId2' Type='" + REL + "/theme' Target='../theme/theme1.xml'/></Relationships>" });
    files.push({ name: "ppt/slideLayouts/slideLayout1.xml", data: H + "<p:sldLayout " + NS + " type='blank' preserve='1'><p:cSld name='Blank'>" + grp + "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>" });
    files.push({ name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels", data: H + "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='" + REL + "/slideMaster' Target='../slideMasters/slideMaster1.xml'/></Relationships>" });
    var T = THEMES[d.theme];
    var clr = function (n, v) { return "<a:" + n + "><a:srgbClr val='" + v + "'/></a:" + n + ">"; };
    var fillS = "<a:solidFill><a:schemeClr val='phClr'/></a:solidFill>";
    files.push({ name: "ppt/theme/theme1.xml", data: H + "<a:theme xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' name='Deck'><a:themeElements><a:clrScheme name='Deck'>" + clr("dk1", hex(T.fg)) + clr("lt1", hex(T.bg)) + clr("dk2", "1C1B18") + clr("lt2", "F4EFE4") + clr("accent1", hex(T.acc)) + clr("accent2", "6B665A") + clr("accent3", "7FB98A") + clr("accent4", "D4735E") + clr("accent5", "9B968B") + clr("accent6", "C53A22") + clr("hlink", hex(T.acc)) + clr("folHlink", "6B665A") +
        "</a:clrScheme><a:fontScheme name='Deck'><a:majorFont><a:latin typeface='Georgia'/><a:ea typeface=''/><a:cs typeface=''/></a:majorFont><a:minorFont><a:latin typeface='Calibri'/><a:ea typeface=''/><a:cs typeface=''/></a:minorFont></a:fontScheme>" +
        "<a:fmtScheme name='Deck'><a:fillStyleLst>" + fillS + fillS + fillS + "</a:fillStyleLst><a:lnStyleLst><a:ln w='9525'>" + fillS + "</a:ln><a:ln w='19050'>" + fillS + "</a:ln><a:ln w='28575'>" + fillS + "</a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst>" + fillS + fillS + fillS + "</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>" });
    items.forEach(function (it, k) {
      files.push({ name: "ppt/slides/slide" + (k + 1) + ".xml", data: pptSlide(it, d, k + 1, items.length) });
      files.push({ name: "ppt/slides/_rels/slide" + (k + 1) + ".xml.rels", data: H + "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'><Relationship Id='rId1' Type='" + REL + "/slideLayout' Target='../slideLayouts/slideLayout1.xml'/></Relationships>" });
    });
    download(fname("pptx"), zip(files));
    say("Saved as PowerPoint. It opens in PowerPoint, Keynote and Google Slides.");
  }

  /* ---------- init ---------- */
  function init() {
    var st = document.createElement("style");
    st.textContent = DECK_CSS + "\n" + STUDIO_CSS;
    document.head.appendChild(st);
    var root = document.getElementById("deckStudio");
    if (!root) return;
    if (window.__sel) sel = window.__sel;
    root.addEventListener("input", onInput);
    root.addEventListener("click", onClick);
    var by = function (id, fn) { var e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    by("genDeckBtn", function () { sel = 0; generateDeck(statusEl()); });
    by("presentBtn", present);
    by("printBtn", exportPDF);
    by("pptxBtn", exportPPTX);
    by("htmlBtn", exportHTML);
    render();
  }

  window.DeckPro = { init: init, render: render, THEMES: THEMES, _flat: flat, _pptSlide: pptSlide };
})();
