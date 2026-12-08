/* Idea lab: fresh startup ideas, and ideas that fit a hackathon or competition. */
document.addEventListener('DOMContentLoaded', function () {
  const nav = $("#tabs"), tab = el("button", "tab", "Idea Lab"); tab.dataset.view = "ideas";
  nav.insertBefore(tab, nav.firstChild && nav.querySelector('[data-view="boardroom"]'));
  const sec = el("section", "view"); sec.id = "view-ideas";
  sec.innerHTML =
    '<div class="view-head"><p class="kicker">Start from zero</p><h1>Idea lab.</h1><p class="lede">No idea yet, or an event to build for? Get specific ideas with a first step you can take this weekend.</p></div>' +
    '<div class="compete-grid"><div class="panel"><h3 class="panel-title">A fresh idea</h3>' +
    '<form id="ideaForm" class="price-form" autocomplete="off"><label>What are you into or good at?<input name="int" placeholder="cooking, cricket, design, college life"></label>' +
    '<label>A problem that annoys you<input name="ann" placeholder="optional"></label>' +
    '<label>Hours a week<select name="hrs"><option>5</option><option selected>10</option><option>20</option><option>40</option></select></label>' +
    '<div class="form-actions"><button class="btn btn-gold" type="submit">Give me ideas</button></div></form></div>' +
    '<div class="panel"><h3 class="panel-title">For a hackathon or competition</h3>' +
    '<form id="eventForm" class="price-form" autocomplete="off"><label>Event name<input name="ev" placeholder="DevWoC, Smart India Hackathon"></label>' +
    '<label>Theme, tracks or rules<textarea name="rules" rows="4" placeholder="Paste the theme, the tracks, what judges score, what is not allowed"></textarea></label>' +
    '<label>Your skills<input name="skills" placeholder="optional: web, python, design"></label>' +
    '<div class="form-actions"><button class="btn btn-gold" type="submit">Find ideas that fit</button></div></form></div></div>' +
    '<p class="hint" id="ideaStatus"></p><div id="ideaOut" class="idea-grid"></div>';
  $("main").insertBefore(sec, $("#view-boardroom"));

  const BANK = [
    ["Mess Ledger", "Tracks what hostel mess food costs and wastes, and shows what students actually eat.", "Hostel students and wardens", "Nobody knows where mess money goes.", ["food", "cook", "hostel", "college", "campus", "health"]],
    ["Notes Swap", "A marketplace where toppers sell clean notes and previous papers to juniors.", "College juniors before exams", "Good notes are scattered and hard to trust.", ["study", "college", "notes", "exam", "education", "learn"]],
    ["Gig Gym", "Matches local gyms' empty slots with people who want a cheaper off-peak pass.", "Gym owners and budget lifters", "Gyms sit empty at noon and full at 7 PM.", ["fitness", "gym", "sport", "cricket", "health"]],
    ["Pitch Partner", "Finds a co-founder with the skill you lack, from people in your own city.", "First-time student founders", "Most founders start alone and stall.", ["startup", "founder", "team", "business"]],
    ["Rent Receipt", "Turns rent paid by students into proof of address and a rental history.", "Students in rented rooms", "Renting gives you no paper trail.", ["rent", "finance", "money", "city"]],
    ["Local Menu Bot", "A WhatsApp bot that takes orders for small local shops with no app.", "Neighbourhood shop owners", "Small shops lose orders they cannot answer.", ["shop", "retail", "whatsapp", "local", "business", "food"]],
    ["Skill Trade", "Students swap hours: an hour of design for an hour of coding.", "Students who can do one thing well", "Skills are free to give and hard to find.", ["design", "code", "coding", "skills", "creative", "tech", "art"]],
    ["Bus Buddy", "Shared live arrival times for local buses, built by riders.", "Daily bus commuters", "Official timetables are wrong.", ["travel", "transport", "city", "commute", "maps"]],
    ["Doubt Desk", "Students post a doubt on a photo, a peer answers within the hour.", "School and college students", "Tutors are costly and slow.", ["study", "school", "education", "maths", "learn", "teaching"]],
    ["Craft Cart", "A shared storefront for home artists and their weekend orders.", "Home crafters and gift buyers", "Crafters can make but cannot sell.", ["art", "craft", "creative", "design", "gift"]]
  ];
  const wrap = f => (f || "").toLowerCase();
  function card(i) {
    const c = el("div", "panel idea-card");
    c.appendChild(el("h3", "panel-title", i.name)); c.appendChild(el("p", "idea-line", i.oneliner));
    [["For", i.customer], ["The problem", i.problem], i.fit ? ["Why it fits", i.fit] : null, ["First step this weekend", i.step]].filter(Boolean).forEach(r => { const p = el("p", "idea-row"); p.appendChild(el("strong", null, r[0] + ": ")); p.appendChild(document.createTextNode(r[1])); c.appendChild(p); });
    const b = el("button", "btn btn-gold", "Use this idea"); b.type = "button";
    b.addEventListener("click", () => {
      const f = $("#intakeForm"); if (!f) return;
      f.elements.name.value = i.name; f.elements.oneliner.value = i.oneliner; f.elements.problem.value = i.problem; f.elements.customer.value = i.customer;
      showView("venture"); toast("Idea loaded into your briefing. Add the rest and save.");
    });
    const ac = el("div", "form-actions"); ac.appendChild(b); c.appendChild(ac); return c;
  }
  function show(list, note) { const out = $("#ideaOut"); out.innerHTML = ""; list.forEach(i => out.appendChild(card(i))); $("#ideaStatus").textContent = note || ""; out.scrollIntoView({ behavior: "smooth", block: "start" }); }
  function norm(d) {
    return (d.ideas || []).filter(i => i && i.name).slice(0, 5).map(i => ({ name: String(i.name).slice(0, 40), oneliner: String(i.oneliner || "").slice(0, 160), customer: String(i.customer || "").slice(0, 100), problem: String(i.problem || "").slice(0, 160), fit: String(i.fit || "").slice(0, 200), step: String(i.step || "Talk to five people who have this problem.").slice(0, 160) }));
  }
  function fallback(text) {
    const t = wrap(text), sc = BANK.map(b => [b, b[5].reduce((a, k) => a + (t.indexOf(k) >= 0 ? 1 : 0), 0) + Math.random() * 0.5]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return sc.map(x => ({ name: x[0][0], oneliner: x[0][1], customer: x[0][2], problem: x[0][3], fit: "", step: "Ask five people in this group how they handle it today and write down the exact words." }));
  }
  async function run(btn, msgs, fbText, label) {
    const st = $("#ideaStatus"); btn.disabled = true; $("#ideaOut").innerHTML = ""; st.innerHTML = "<span class='spinner'></span>Thinking up ideas…";
    try { const l = norm(await aiJSON(msgs)); if (!l.length) throw new Error("empty"); show(l, label); }
    catch (e) { show(fallback(fbText), "The AI is busy right now, so these come from the idea bank. Try again in a minute for fresh ones."); }
    btn.disabled = false;
  }
  const SHAPE = 'Return JSON exactly: {"ideas":[{"name":"short product name","oneliner":"one sentence","customer":"exact customer","problem":"the pain, one sentence","fit":"why it suits this person or event, one sentence","step":"one concrete thing to do this weekend"}]} with 4 ideas. Specific and buildable by one student. No generic apps.';
  $("#ideaForm").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target.elements;
    run(e.submitter || e.target.querySelector("button"), [
      { role: "system", content: "You are a startup idea partner for first-time student founders in India. Ideas must be cheap to test, real and narrow. Seed: " + Math.floor(Math.random() * 99999) },
      { role: "user", content: "Interests and skills: " + (f.int.value || "open") + ". Annoying problem: " + (f.ann.value || "none given") + ". Hours a week: " + f.hrs.value + ". " + SHAPE }
    ], f.int.value + " " + f.ann.value, "Fresh ideas. Pick one and load it into your briefing.");
  });
  $("#eventForm").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target.elements;
    if (!f.ev.value.trim() && !f.rules.value.trim()) { toast("Add the event name or its theme first."); return; }
    run(e.submitter || e.target.querySelector("button"), [
      { role: "system", content: "You help student teams pick winning hackathon and competition projects. Respect the rules and theme strictly, favour ideas that can be demoed in the time given and that judges can understand in one minute. Seed: " + Math.floor(Math.random() * 99999) },
      { role: "user", content: "Event: " + f.ev.value + ". Theme, tracks and rules: " + f.rules.value.slice(0, 2500) + ". Team skills: " + (f.skills.value || "not given") + ". In 'fit' say which track or judging point it hits. " + SHAPE }
    ], f.rules.value + " " + f.skills.value, "Ideas shaped to " + (f.ev.value || "your event") + ". Check each one against the rules before you commit.");
  });
  const h = (location.hash || "").slice(1); if (h === "ideas") showView("ideas");
});
