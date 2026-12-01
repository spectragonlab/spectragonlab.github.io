/* ==========================================================
   APP: routing, page rendering and interactive widgets.
   You should not normally need to edit this file to add
   content: add content files in /content instead.
   ========================================================== */
(function () {
  "use strict";

  const S = window.SITE;
  const T = window.TOPICS;
  const P = window.PAGES;
  const H = window.HISTORY = window.HISTORY || {};
  const histItems = () => S.eras.concat(S.crossEra);
  const histById = id => histItems().find(e => e.id === id);
  const GN = window.GENRES = window.GENRES || {};
  const genreById = id => S.genres.find(g => g.id === id);
  const main = document.getElementById("main");
  const GROUP_COLOUR = { A: "var(--a)", B: "var(--b)", C: "var(--c)", D: "var(--d)" };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const topicById = id => S.topics.find(t => t.id === id);
  const crumbs = items => `<div class="crumbs">${items.map(([h, l]) => h ? `<a href="${h}">${esc(l)}</a>` : esc(l)).join(" › ")}</div>`;
  const statusPill = st => st === "ready" ? `<span class="pill ready">Ready</span>` : `<span class="pill soon">Coming soon</span>`;

  /* ---------------- ROUTES ---------------- */
  const routes = [
    [/^\/?$/, home],
    [/^\/(g11|g12)$/, m => courseMap(m[1])],
    [/^\/topics$/, topicLibrary],
    [/^\/topic\/([\w-]+)$/, m => topicPage(m[1])],
    [/^\/history$/, history],
    [/^\/history\/([\w-]+)$/, m => historyPage(m[1])],
    [/^\/genre\/([\w-]+)$/, m => genrePage(m[1])],
    [/^\/exam$/, examIndex],
    [/^\/exam\/([\w-]+)$/, m => examPage(m[1])],
    [/^\/glossary$/, glossary],
    [/^\/practice$/, () => practicePage(null)],
    [/^\/practice\/((?:topic|history|genre)\/[\w-]+)$/, m => practicePage(m[1])],
    [/^\/teacher$/, teacherPage],
    [/^\/studio$/, studioPage],
    [/^\/studio\/([\w-]+)$/, m => studioCatPage(m[1])],
    [/^\/plugins$/, pluginsPage],
    [/^\/plugins\/([\w-]+)$/, m => pluginCatPage(m[1])],
    [/^\/plugin\/([\w-]+)$/, m => pluginPage(m[1])],
    [/^\/gear\/([\w-]+)$/, m => gearPage(m[1])],
    [/^\/mics$/, micLibrary],
    [/^\/mic\/([\w-]+)$/, m => micPage(m[1])]
  ];


  /* ==========================================================
     AUTOMATIC LINKS AND BACKLINKS
     - apply(): links the first mention of each equipment,
       plug-in, microphone, technique or genre on a page.
     - related(): "Mentioned on" lists and "Equipment and
       plug-ins" boxes.
     - jump(): #/topic/x?s=section scrolls to that section.
     Terms: content/links.js plus names from the data files.
     ========================================================== */
  const LNK = (function () {
    const GEAR_AKA = {
      "scarlett-4i4": ["Scarlett 4i4", "Scarlett 2i2", "Scarlett 18i20", "Focusrite Scarlett", "Scarlett"], "studiolive-32": ["StudioLive 32", "StudioLive"],
      "dbx-160a": ["dbx 160A", "dbx 160", "160A"], "studio-channel": ["Studio Channel"], "1176": ["UREI 1176", "1176"], "la-2a": ["LA-2A"], pultec: ["Pultec", "EQP-1A"],
      "di-passive": ["passive DI"], "di-active": ["active DI"], reamp: ["reamp box", "reamping", "re-amping"], "yamaha-hs": ["Yamaha HS5", "Yamaha HS8", "HS5", "HS8"],
      "krk-rokit": ["KRK Rokit", "Rokit"], dt770: ["DT 770 PRO", "DT 770", "DT770"], m50x: ["ATH-M50x"], "headphone-amp": ["headphone amp", "headphone amplifier", "HA400"],
      "model-d": ["Behringer Model D"], minifreak: ["MiniFreak"], microfreak: ["MicroFreak"], "minilogue-xd": ["minilogue xd", "minilogue", "Minilogue"], "bass-station": ["Bass Station II", "Bass Station"],
      volca: ["volca", "Volca"], "roland-aira": ["AIRA Compact", "AIRA", "TR-8S"], "tr-808": ["TR-808", "808"], mpc: ["Akai MPC", "MPC60", "MPC"], "mpk-mini": ["MPK Mini", "MPK mini"],
      launchkey: ["Launchkey"], amps: ["JC-120", "Jazz Chorus"]
    };
    const PLUG_AKA = {
      compressor: ["Logic Compressor", "Logic's Compressor"], limiter: ["Adaptive Limiter"], "noise-gate": ["Logic's Noise Gate"], deesser: ["DeEsser 2", "DeEsser"],
      "vintage-eq": ["Vintage EQ Collection", "Vintage Tube EQ", "Vintage Console EQ", "Vintage Graphic EQ"], tremolo: ["Rotor Cabinet"], chorus: ["Ensemble (Logic)"],
      overdrive: [], gain: ["Gain plug-in"], "vocal-transformer": ["Vocal Transformer", "Pitch Shifter"], "direction-mixer": ["Direction Mixer", "Stereo Spread"],
      "step-fx": ["Step FX", "Remix FX"], "flex-pitch": ["Flex Pitch", "Flex Time"], "vintage-keys": ["Vintage B3", "Vintage Electric Piano", "Vintage Clav", "Vintage Mellotron"],
      "studio-strings": ["Studio Strings", "Studio Horns"], "session-players": ["Session Players", "Session Player", "Bass Player", "Keyboard Player", "Synth Player"],
      "drum-kit-designer": ["Drum Kit Designer", "Drummer track", "Logic's Drummer"], noisemaker: ["TAL-NoiseMaker", "TAL NoiseMaker", "NoiseMaker", "Noisemaker"],
      serum: ["Serum 2", "Serum"], labs: ["Spitfire LABS"], kotelnikov: ["TDR Kotelnikov", "Kotelnikov"], supermassive: ["Valhalla Supermassive", "ValhallaSupermassive", "Supermassive"],
      "valhalla-free": ["Freq Echo", "Space Modulator"], "tal-chorus": ["TAL-Chorus-LX"], "kilohearts-essentials": ["Kilohearts Essentials"], youlean: ["Youlean Loudness Meter", "Youlean"],
      span: ["Voxengo SPAN"], "pro-q": ["FabFilter Pro-Q", "Pro-Q"], vintageverb: ["ValhallaVintageVerb", "VintageVerb"], ozone: ["iZotope Ozone", "Ozone"], kontakt: ["Kontakt Player", "Kontakt"],
      "tdr-nova": ["TDR Nova"], "auto-tune": ["Auto-Tune"], "decent-sampler": ["Decent Sampler"], "surge-xt": ["Surge XT"], sampler: ["Logic's Sampler"], "drum-synth": ["Drum Synth"]
    };
    const MIC_AKA = { u87: ["U87", "U 87"], u47: ["U47", "U 47"], c414: ["C414"], nt5: ["Rode NT5"], c1000s: ["C1000S", "C1000 S"], md421: ["MD421", "MD 421"], ld2: ["Artemis LD-2", "LD-2"], "4038": ["Coles 4038"], r121: ["R-121", "Royer R-121"] };
    const SKIP = "a,h1,h2,h3,h4,h5,h6,button,code,pre,label,input,textarea,select,script,style,svg,summary,th,nav,figcaption,.crumbs,.toc,.pill,.tags,.row-item,.mic-card,.cat-tile,.chain-strip,[data-widget],.mic-facts,.words-table,.related-box,.mentions,.mic-nav,.no-links,.songs-h,.lcard h4";
    let mapCS = null, mapCI = {}, reCS, reCI, targets = {}, pageIndex = null;
    const escRe = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const distinctive = n => /\d/.test(n) && /[A-Za-z]/.test(n) && n.replace(/\W/g, "").length >= 4;

    function build() {
      if (mapCS) return; mapCS = {};
      const addT = (href, title, terms, cs) => { targets[href] = targets[href] || { href, title, terms: [] }; terms.forEach(t => { t = (t || "").trim(); if (!t) return; targets[href].terms.push(t); if (cs) { if (!mapCS[t]) mapCS[t] = href; } else { const k = t.toLowerCase(); if (!mapCI[k]) mapCI[k] = href; } }); };
      (window.GEAR || []).forEach(g => { const maker = /^e\.g\./.test(g.maker || "") ? "" : (g.maker || ""); let terms = GEAR_AKA[g.id] || g.aka; if (!terms) { terms = []; if (maker && !/\//.test(maker)) terms.push(maker + " " + g.name); if (distinctive(g.name)) terms.push(g.name); } addT("#/gear/" + g.id, gearTitle(g), terms, true); });
      (window.PLUGINS || []).forEach(p => { const generic = ["compressor", "limiter", "noise-gate", "gain", "chorus", "flanger", "phaser", "tremolo", "sampler", "overdrive", "automation", "monitoring", "editing", "exporting", "quantise", "time-pitch", "buses-sends", "parallel", "autofilter"]; let terms = PLUG_AKA[p.id] || p.aka || (generic.includes(p.id) ? [] : [p.name]); addT("#/plugin/" + p.id, p.name + (p.maker === "Apple" ? " (Logic)" : ""), terms, !(p.aka && !PLUG_AKA[p.id] && p.maker === "Apple" && p.kind === "tool")); });
      (window.MICS || []).forEach(m => { const terms = [m.maker + " " + m.name].concat(MIC_AKA[m.id] || []); if (distinctive(m.name)) terms.push(m.name); if (m.maker === "Røde") terms.push("Rode " + m.name); addT("#/mic/" + m.id, m.maker + " " + m.name, terms, true); });
      (window.LINK_TERMS || []).forEach(([pat, href, cs]) => { pat.split("|").forEach(t => { if (cs) { if (!mapCS[t]) mapCS[t] = href; } else { const k = t.toLowerCase(); if (!mapCI[k]) mapCI[k] = href; } }); });
      const mk = (keys, flags) => keys.length ? new RegExp("(?<![\\w-])(" + keys.sort((a, b) => b.length - a.length).map(escRe).join("|") + ")(?![\\w-])", flags) : null;
      reCS = mk(Object.keys(mapCS), "g"); reCI = mk(Object.keys(mapCI), "gi");
    }
    const base = h => h.split("?")[0];

    function apply(path) {
      if (/^\/(practice|teacher)/.test(path)) return;
      build();
      const cur = "#" + path, used = new Set([cur]);
      const scope = main.querySelector(".wrap") || main;
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: n => (!n.nodeValue.trim() || (n.parentElement && n.parentElement.closest(SKIP))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const text = node.nodeValue, found = [];
        if (reCS) { reCS.lastIndex = 0; let m; while ((m = reCS.exec(text))) found.push({ i: m.index, s: m[0], href: mapCS[m[0]], cs: 1 }); }
        if (reCI) { reCI.lastIndex = 0; let m; while ((m = reCI.exec(text))) found.push({ i: m.index, s: m[0], href: mapCI[m[0].toLowerCase()], cs: 0 }); }
        if (!found.length) return;
        found.sort((a, b) => a.i - b.i || b.cs - a.cs || b.s.length - a.s.length);
        const pick = []; let end = 0;
        found.forEach(f => { if (f.i < end || !f.href) return; end = f.i + f.s.length; const b = base(f.href); if (used.has(b) || used.has(f.href)) return; used.add(b); pick.push(f); });
        if (!pick.length) return;
        const frag = document.createDocumentFragment(); let pos = 0;
        pick.forEach(f => { if (f.i > pos) frag.appendChild(document.createTextNode(text.slice(pos, f.i))); const a = document.createElement("a"); a.href = f.href; a.className = "autolink"; a.textContent = f.s; frag.appendChild(a); pos = f.i + f.s.length; });
        if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
        node.parentNode.replaceChild(frag, node);
      });
    }

    // Which equipment / plug-ins / mics each page mentions
    function index() {
      if (pageIndex) return pageIndex; build();
      const strip = o => JSON.stringify(o || "").replace(/<[^>]+>/g, " ").replace(/\\n/g, " ");
      const pages = [];
      S.topics.forEach(t => T[t.id] && pages.push({ href: "#/topic/" + t.id, title: t.title, kind: "Topic", text: strip(T[t.id]) }));
      histItems().forEach(e => H[e.id] && pages.push({ href: "#/history/" + e.id, title: e.title, kind: "History", text: strip(H[e.id]) }));
      S.genres.forEach(g => GN[g.id] && pages.push({ href: "#/genre/" + g.id, title: g.title, kind: "Genre", text: strip(GN[g.id]) }));
      (S.examPages || []).forEach(e => P["exam/" + e.id] && pages.push({ href: "#/exam/" + e.id, title: e.title, kind: "Exam skills", text: strip(P["exam/" + e.id]) }));
      (window.GEAR || []).forEach(g => pages.push({ href: "#/gear/" + g.id, title: gearTitle(g), kind: "Studio", text: strip([g.summary, g.how, g.history, g.try]) }));
      (window.PLUGINS || []).forEach(p => pages.push({ href: "#/plugin/" + p.id, title: p.name, kind: "Plug-in", text: strip([p.summary, p.how, p.listen, (window.LESSONS || {})[p.id]]) }));
      const re = new RegExp("(?<![\\w-])(" + Object.keys(mapCS).filter(k => /^#\/(gear|plugin|mic)\//.test(mapCS[k])).sort((a, b) => b.length - a.length).map(escRe).join("|") + ")(?![\\w-])", "g");
      const mentions = {}, onPage = {};
      pages.forEach(pg => { onPage[pg.href] = new Set(); let m; re.lastIndex = 0; while ((m = re.exec(pg.text))) { const h = mapCS[m[0]]; if (h === pg.href) continue; onPage[pg.href].add(h); (mentions[h] = mentions[h] || new Map()).set(pg.href, pg); } });
      // Links written in data (See also / concept) count both ways
      const link = (from, to) => { const b = base(to), pg = pages.find(x => x.href === b), src = pages.find(x => x.href === from); if (!pg || !src) return; (onPage[b] = onPage[b] || new Set()).add(from); (mentions[from] = mentions[from] || new Map()).set(b, pg); };
      (window.GEAR || []).forEach(g => (g.links || []).forEach(([h]) => link("#/gear/" + g.id, h)));
      (window.PLUGINS || []).forEach(p => (p.concept || []).forEach(([h]) => link("#/plugin/" + p.id, h)));
      pageIndex = { pages, mentions, onPage };
      return pageIndex;
    }

    function related(path) {
      const cur = "#" + path;
      const box = main.querySelector("[data-mentions]");
      if (box) {
        const { mentions } = index(); const list = [...((mentions[box.dataset.mentions] || new Map()).values())].filter(p => p.href !== box.dataset.mentions);
        if (list.length) { const kinds = ["Topic", "History", "Genre", "Exam skills", "Studio", "Plug-in"]; list.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind)); box.outerHTML = `<section class="mentions"><h2>Where this comes up on the site</h2><p>${list.map(p => `<a class="pill" href="${p.href}"><span class="mk">${esc(p.kind)}</span> ${esc(p.title)}</a>`).join(" ")}</p></section>`; }
        else box.remove();
        return;
      }
      if (!/^#\/(topic|history|genre|exam)\//.test(cur)) return;
      const { onPage } = index(); const set = onPage[cur]; if (!set || !set.size) return;
      const items = [...set].map(h => targets[h]).filter(Boolean);
      if (!items.length) return;
      const group = k => items.filter(t => t.href.startsWith(k));
      const row = (lab, arr) => arr.length ? `<p><strong>${lab}:</strong> ${arr.map(t => `<a class="pill" href="${t.href}">${esc(t.title)}</a>`).join(" ")}</p>` : "";
      const html = `<section class="related-box"><h2>Equipment and plug-ins for this page</h2>${row("Studio", group("#/gear/"))}${row("Microphones", group("#/mic/"))}${row("Plug-ins and Logic skills", group("#/plugin/"))}</section>`;
      const host = main.querySelector(".tbody") || main.querySelector(".wrap");
      if (host) host.insertAdjacentHTML("beforeend", html);
    }

    function jump() {
      const q = (location.hash.split("?")[1] || "").match(/(?:^|&)s=([\w-]+)/);
      if (!q) return;
      const el = document.getElementById(q[1]); if (!el) return;
      setTimeout(() => { el.scrollIntoView({ behavior: "smooth", block: "start" }); el.classList.add("jump-hl"); setTimeout(() => el.classList.remove("jump-hl"), 2200); }, 60);
    }
    return { apply, related, jump };
  })();

  function router() {
    const path = (location.hash || "#/").slice(1).split("?")[0];
    let html = null, after = null, navKey = "";
    for (const [re, fn] of routes) {
      const m = path.match(re);
      if (m) { const r = fn(m); html = r.html; after = r.after; navKey = r.nav || ""; break; }
    }
    if (html === null) { html = notFound(); }
    main.innerHTML = html;
    document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("on", a.dataset.nav === navKey));
    document.getElementById("nav").classList.remove("open");
    window.scrollTo(0, 0);
    if (after) after();
    try { LNK.apply(path); } catch (e) { console.warn(e); }
    try { LNK.related(path); } catch (e) { console.warn(e); }
    LNK.jump();
    TRK.page(path);
    main.focus({ preventScroll: true });
  }

  /* ---------------- HOME ---------------- */
  function home() {
    const ready = S.topics.filter(t => t.status === "ready");
    return { nav: "", html: `
<div class="wrap">
  <section class="hero">
    <h1>A Level Music Technology</h1>
    <p>Everything you need for the course in one place: explanations, Logic workflows, listening examples, quizzes and exam skills.</p>
    <div class="meters" aria-hidden="true">${[60, 85, 45, 95, 70, 55].map((h, i) => `<i style="height:${h}%;animation-delay:${i * .3}s"></i>`).join("")}</div>
  </section>

  <div class="year-pick">
    <a class="year" href="#/g11"><span class="yr">G11</span><strong>Year 1 course map</strong><span>What we are learning, in order, with links to every topic.</span></a>
    <a class="year" href="#/g12"><span class="yr">G12</span><strong>Year 2 course map</strong><span>Coursework, history, revision, and the Year 2 depth for each topic.</span></a>
  </div>

  <h2>Explore</h2>
  <div class="section-grid">
    <a class="tile" href="#/topics"><h3>Topic library</h3><p>${S.topics.length} topics: the studio, audio principles, creating & editing, processing & mixing.</p></a>
    <a class="tile" href="#/history"><h3>History & genres</h3><p>Five eras of recording technology and the genres you need for C3.</p></a>
    <a class="tile" href="#/practice"><h3>Practice</h3><p>Quizzes and flashcards for every topic, with number questions for C4.</p></a>
    <a class="tile" href="#/exam"><h3>Exam & coursework skills</h3><p>Command words, exam technique, the Listening Log and coursework guides.</p></a>
    <a class="tile" href="#/glossary"><h3>Glossary</h3><p>Every key word on the site, with a short definition.</p></a>
  </div>

  <h2>Ready to use</h2>
  <ul class="new-list">
    ${ready.map(t => `<li><a href="#/topic/${t.id}"><strong>${t.num}. ${esc(t.title)}</strong></a> <span class="small">· ${esc(t.covers)}</span></li>`).join("")}
    ${S.examPages.filter(p => p.status === "ready").map(p => `<li><a href="#/exam/${p.id}"><strong>${esc(p.title)}</strong></a> <span class="small">· ${esc(p.blurb)}</span></li>`).join("")}
  </ul>
</div>` };
  }

  /* ---------------- COURSE MAPS ---------------- */
  function courseMap(y) {
    const cm = S.courseMaps[y];
    const units = cm.units.map(u => {
      const topicLinks = (u.topics || []).map(id => {
        const t = topicById(id);
        return `<a href="#/topic/${t.id}" class="${t.status === "ready" ? "" : "soon"}">${t.num}. ${esc(t.title)}${t.status === "ready" ? "" : " (soon)"}</a>`;
      });
      const extra = (u.links || []).map(([h, l]) => `<a href="${h}">${esc(l)}</a>`);
      const all = topicLinks.concat(extra);
      const pill = u.status ? `<span class="pill ${/now|next/i.test(u.status) ? "now" : ""}">${esc(u.status)}</span>` : "";
      return `<li class="unit"><h3>${esc(u.title)} ${pill}</h3><p>${esc(u.note)}</p>${all.length ? `<div class="links">${all.join("")}</div>` : ""}</li>`;
    }).join("");
    return { nav: y, html: `
<div class="wrap narrow">
  ${crumbs([["#/", "Home"], [null, y.toUpperCase()]])}
  <h1>${esc(cm.title)}</h1>
  <p class="lead">${esc(cm.intro)}</p>
  <ol class="units">${units}</ol>
</div>` };
  }

  /* ---------------- TOPIC LIBRARY ---------------- */
  function topicLibrary() {
    const groups = S.groups.map(g => {
      const cards = S.topics.filter(t => t.group === g.id).map(t => `
<a class="tcard ${t.status}" href="#/topic/${t.id}" style="--gc:${GROUP_COLOUR[g.id]}">
  <span class="num">TOPIC ${t.num}${t.plc !== "—" ? ` · PLC ${esc(t.plc)}` : ""}</span>
  <strong>${esc(t.title)}</strong>
  <span class="covers">${esc(t.covers)}</span>
  <span class="meta">${statusPill(t.status)}${t.comps.map(c => `<span class="pill cmp">${c}</span>`).join("")}</span>
</a>`).join("");
      return `<section class="group"><div class="group-head"><span class="letter" style="background:${GROUP_COLOUR[g.id]}">${g.id}</span><h2>${esc(g.title)}</h2><p>${esc(g.blurb)}</p></div><div class="topic-grid">${cards}</div></section>`;
    }).join("");
    return { nav: "topics", html: `
<div class="wrap">
  ${crumbs([["#/", "Home"], [null, "Topics"]])}
  <h1>Topic library</h1>
  <p class="lead">Every resource for Areas of Study 1 and 2 lives here, one page per topic. The blue tags show which components test each topic.</p>
  ${groups}
</div>` };
  }

  /* ---------------- TOPIC PAGE ---------------- */
  function topicPage(id) {
    const meta = topicById(id);
    if (!meta) return { html: notFound() };
    const g = S.groups.find(x => x.id === meta.group);
    const head = `
${crumbs([["#/", "Home"], ["#/topics", "Topics"], [null, `${g.id}. ${g.title}`]])}
<div class="topic-head">
  <h1>${meta.num}. ${esc(meta.title)}</h1>
  <div class="tags">${meta.plc !== "—" ? `<span class="pill">PLC ${esc(meta.plc)}</span>` : ""}${meta.comps.map(c => `<span class="pill cmp">${c}</span>`).join("")}</div>
</div>`;

    const t = T[id];
    if (!t) {
      return { nav: "topics", html: `
<div class="wrap narrow">${head}
  <div class="soon-box">
    <h3 style="margin-top:0">This topic is coming soon</h3>
    <p><strong>It will cover:</strong> ${esc(meta.covers)}.</p>
    <p class="small" style="margin:0">Until then, use the materials in the Teams class notebook.</p>
  </div>
</div>` };
    }

    return buildPage(t, "#/topic/" + id, head, "topics");
  }

  /* Shared layout for topic and history pages */
  function buildPage(t, base, head, nav) {
    const secs = [];
    const add = (key, title, body) => { if (body) secs.push({ key, title, body }); };

    const ex = (window.EXAMPLES || {})[base.slice(2)] || {};
    const songBox = list => list && list.length ? `<div class="songs"><div class="songs-h">Example songs <span>find them on your music app</span></div><ul>${list.map(([title, artist, year, note]) => `<li><span class="st">${esc(title)}</span> <span class="sa">${esc(artist)}${year ? ` · ${esc(year)}` : ""}</span>${note ? `<span class="sn">${esc(note)}</span>` : ""}</li>`).join("")}</ul></div>` : "";
    add("learn", "Learn", t.learn && t.learn.map(s => `<div class="sub" id="learn-${s.id}"><h3>${esc(s.title)}</h3>${s.html}${songBox(ex[s.id])}</div>`).join(""));
    add("logic", "In Logic", t.logic && t.logic.length && t.logic.map(l => `
<div class="logic"><h3>${esc(l.title)}</h3><ol>${l.steps.map(s => `<li>${s}</li>`).join("")}</ol>${l.note ? `<p class="note">${l.note}</p>` : ""}</div>`).join(""));
    add("listen", "Listen", t.tracks && t.tracks.length && `<p class="small">Find these recordings on your own music app. Listen with good headphones.</p><div class="listen-grid">${t.tracks.map(a => `
<div class="lcard track"><h4>${esc(a.title)}</h4><p class="by">${esc(a.artist)} · ${esc(a.year)}</p><p class="lf"><strong>Listen for:</strong> ${a.listenFor}</p></div>`).join("")}</div>`);
    add("listen", "Listen", t.listen && t.listen.length && `<div class="listen-grid">${t.listen.map(a => `
<div class="lcard"><h4>${esc(a.title)}</h4><p>${esc(a.what)}</p><p class="lf"><strong>Listen for:</strong> ${esc(a.listenFor)}</p>
<audio controls preload="none" src="${esc(a.file)}" data-missing="1"></audio></div>`).join("")}</div>`);
    add("check", "Check", t.quiz && `<div data-widget="quiz"></div><p class="small" style="margin-top:12px"><a href="#/practice/${base.slice(2)}">More practice: quiz and flashcards for this page →</a></p>`);
    add("words", "Key words", t.keywords && `<div data-widget="keywords"></div>`);
    add("exam", "In the exam", t.exam);
    add("year2", t.year2Title || "Year 2: going further", t.year2 && t.year2.map(s => `<div class="sub"><h3>${esc(s.title)}</h3>${s.html}</div>`).join(""));

    const toc = `<nav class="toc" aria-label="On this page"><ol>${secs.map((s, i) => `<li><a href="${base}" data-jump="sec-${s.key}"><span class="n">${i + 1}</span>${esc(s.title)}</a></li>`).join("")}</ol></nav>`;
    const body = secs.map((s, i) => `<section class="tsec" id="sec-${s.key}"><h2><span class="n">${i + 1}</span>${esc(s.title)}</h2>${s.body}</section>`).join("");

    return { nav, html: `
<div class="wrap">${head}
  ${t.lead ? `<p class="lead" style="margin-top:16px">${t.lead}</p>` : ""}
  <div class="topic-layout">${toc}<div class="tbody">${body}</div></div>
</div>`, after: () => wireTopic(t) };
  }

  function historyPage(id) {
    const meta = histById(id);
    if (!meta) return { html: notFound() };
    const t = H[id];
    const head = `
${crumbs([["#/", "Home"], ["#/history", "History & genres"], [null, meta.title]])}
<div class="topic-head">
  <h1>${esc(meta.title)}</h1>
  <div class="tags">${meta.dates ? `<span class="pill">${esc(meta.dates)}</span>` : ""}<span class="pill cmp">C3</span><span class="pill cmp">C4</span></div>
</div>`;
    if (!t) return { nav: "history", html: `<div class="wrap narrow">${head}<div class="soon-box"><h3 style="margin-top:0">This page is coming soon</h3></div></div>` };
    return buildPage(t, "#/history/" + id, head, "history");
  }

  function genrePage(id) {
    const meta = genreById(id);
    const t = GN[id];
    if (!meta) return { html: notFound() };
    const eraPills = (t && t.eras || []).map(e => { const m = histById(e); return m ? `<a class="pill" href="#/history/${e}">${esc(m.title)}</a>` : ""; }).join("");
    const head = `
${crumbs([["#/", "Home"], ["#/history", "History & genres"], [null, meta.title]])}
<div class="topic-head">
  <h1>${esc(meta.title)}</h1>
  <div class="tags">${t && t.dates ? `<span class="pill">${esc(t.dates)}</span>` : ""}<span class="pill cmp">C3</span>${eraPills}</div>
</div>`;
    if (!t) return { nav: "history", html: `<div class="wrap narrow">${head}<div class="soon-box"><h3 style="margin-top:0">This page is coming soon</h3></div></div>` };
    return buildPage(t, "#/genre/" + id, head, "history");
  }

  function wireTopic(t) {
    // In-page jump links (the hash is used for routing, so scroll by script)
    main.querySelectorAll("[data-jump]").forEach(a => a.addEventListener("click", e => {
      e.preventDefault();
      document.getElementById(a.dataset.jump).scrollIntoView({ behavior: "smooth" });
    }));
    // Highlight the current section in the side menu
    const links = [...main.querySelectorAll(".toc a")];
    const obs = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) links.forEach(a => a.classList.toggle("on", a.dataset.jump === en.target.id));
      });
    }, { rootMargin: "-90px 0px -65% 0px" });
    main.querySelectorAll(".tsec").forEach(s => obs.observe(s));
    // Audio not recorded yet: swap the player for a placeholder
    main.querySelectorAll("audio[data-missing]").forEach(au => {
      const showMissing = () => { const d = document.createElement("div"); d.className = "missing"; d.textContent = "Recording coming soon"; au.replaceWith(d); };
      if (window.MT_AUDIO) {            // published site: audio is encrypted
        const src = au.getAttribute("src");
        au.removeAttribute("src");
        window.MT_AUDIO(src).then(url => { if (url) au.src = url; else showMissing(); });
        return;
      }
      au.addEventListener("error", showMissing);
      fetchCheck(au.getAttribute("src"), showMissing);
    });
    // Images (encrypted on the published site)
    main.querySelectorAll("img[data-src]").forEach(img => {
      const src = img.dataset.src;
      const mime = /\.png$/i.test(src) ? "image/png" : "image/jpeg";
      if (window.MT_ASSET) window.MT_ASSET(src, mime).then(u => { if (u) img.src = u; else img.closest("figure").remove(); });
      else img.src = src;
      img.addEventListener("click", () => openLightbox(img));
    });
    // Widgets
    main.querySelectorAll("[data-widget]").forEach(el => {
      const w = el.dataset.widget;
      if (w === "polar") polarWidget(el);
      if (w === "freqgraph") freqGraph(el);
      if (w === "gainsim") gainSim(el);
      if (w === "eqcurve") eqCurve(el);
      if (w === "compcurve") compCurve(el);
      if (w === "delaycalc") delayCalc(el);
      if (w === "filesize") fileSize(el);
      if (w === "binary") binaryWidget(el);
      if (w === "adsr") adsrWidget(el);
      if (w === "freqcalc") freqCalc(el);
      if (w === "quiz") quizWidget(el, t.quiz);
      if (w === "keywords") keywordsWidget(el, t.keywords);
    });
  }

  function openLightbox(img) {
    if (!img.src) return;
    const box = document.createElement("div");
    box.className = "lightbox";
    const cap = img.closest("figure") && img.closest("figure").querySelector("figcaption");
    box.innerHTML = `<img src="${img.src}" alt="${esc(img.alt)}">${cap ? `<p>${cap.innerHTML}</p>` : ""}<button class="btn" aria-label="Close">Close</button>`;
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    box.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    document.body.appendChild(box);
  }

  function fetchCheck(src, onMissing) {
    if (location.protocol === "file:") { onMissing(); return; }
    fetch(src, { method: "HEAD" }).then(r => { if (!r.ok) onMissing(); }).catch(onMissing);
  }

  /* ---------------- HISTORY & GENRES ---------------- */
  function history() {
    return { nav: "history", html: `
<div class="wrap narrow">
  ${crumbs([["#/", "Home"], [null, "History & genres"]])}
  <h1>History &amp; genres</h1>
  <p class="lead">Area of Study 3 and the genres for Component 3. You learn these through listening: what the technology was, and how it shaped the sound of the records.</p>
  <h2>Five eras of recording technology</h2>
  <div class="era-line">${S.eras.map(e => `<a class="era" href="#/history/${e.id}"><span class="d">${esc(e.dates)}</span><strong>${esc(e.title)}</strong>${statusPill(e.status)}</a>`).join("")}</div>
  <h3>Across the eras</h3>
  <div class="genre-grid">${S.crossEra.map(c => `<a class="genre" href="#/history/${c.id}">${esc(c.title)} ${statusPill(c.status)}</a>`).join("")}</div>
  <h2>Genres</h2>
  <p>One page per genre: typical instruments and sounds, production traits, which era it belongs to, and a listening list. Find the tracks on your own music app.</p>
  <div class="genre-grid">${S.genres.map(g => `<a class="genre" href="#/genre/${g.id}">${esc(g.title)} ${statusPill(g.status)}</a>`).join("")}</div>
</div>` };
  }

  /* ---------------- EXAM ---------------- */
  function examIndex() {
    return { nav: "exam", html: `
<div class="wrap narrow">
  ${crumbs([["#/", "Home"], [null, "Exam skills"]])}
  <h1>Exam &amp; coursework skills</h1>
  <p class="lead">How to show what you know. These pages teach technique; the content itself is in the topic library.</p>
  <div class="section-grid">${S.examPages.map(p => `<a class="tile" href="#/exam/${p.id}"><h3>${esc(p.title)}</h3><p>${esc(p.blurb)}</p><p style="margin-top:8px">${statusPill(p.status)}</p></a>`).join("")}</div>
</div>` };
  }

  function examPage(id) {
    const meta = S.examPages.find(p => p.id === id);
    if (!meta) return { html: notFound() };
    let pg = P["exam/" + id];
    const head = `${crumbs([["#/", "Home"], ["#/exam", "Exam skills"], [null, meta.title]])}<h1>${esc(meta.title)}</h1>`;
    if (!pg) return { nav: "exam", html: `<div class="wrap narrow">${head}<div class="soon-box"><h3 style="margin-top:0">This page is coming soon</h3><p style="margin:0">${esc(meta.blurb)}</p></div></div>` };
    // Long pages: numbered sections with a side menu, like the topic pages.
    // A long html page (4+ <h3> headings) is split into sections automatically;
    // extra sections can be added with pg.sections.
    let secs = pg.sections ? pg.sections.slice() : [];
    let intro = "";
    const tag = pg.html && (pg.html.match(/<h2>/g) || []).length >= 3 ? "h2" : pg.html && (pg.html.match(/<h3>/g) || []).length >= 4 ? "h3" : null;
    if (tag) {
      const parts = pg.html.split("<" + tag + ">");
      intro = parts.shift();
      const auto = parts.map(p => { const i = p.indexOf("</" + tag + ">"); const t = p.slice(0, i).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&"); return { id: t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), title: t, html: p.slice(i + 5) }; });
      // Extra sections with "after" go straight after that section; the rest go at the end
      secs.filter(x => !x.after).forEach(x => auto.push(x));
      secs.filter(x => x.after).forEach(x => { const k = auto.findIndex(a => a.id === x.after); auto.splice(k < 0 ? auto.length : k + 1, 0, x); });
      secs = auto;
    } else if (pg.html && secs.length) intro = pg.html;
    if (secs.length) {
      pg = Object.assign({}, pg, { sections: secs, html: intro.trim() });
      const toc = `<nav class="toc" aria-label="On this page"><ol>${pg.sections.map((s, i) => `<li><a href="#/exam/${id}" data-jump="sec-${s.id}"><span class="n">${i + 1}</span>${esc(s.title)}</a></li>`).join("")}</ol></nav>`;
      const body = pg.sections.map((s, i) => `<section class="tsec" id="sec-${s.id}"><h2><span class="n">${i + 1}</span>${esc(s.title)}</h2><div class="table-wrap">${s.html}</div></section>`).join("");
      return { nav: "exam", html: `<div class="wrap">${head}<p class="lead" style="margin-top:16px">${pg.lead}</p>${pg.html ? `<div class="table-wrap">${pg.html}</div>` : ""}<div class="topic-layout">${toc}<div class="tbody">${body}</div></div></div>`, after: () => wireTopic(pg) };
    }
    return { nav: "exam", html: `<div class="wrap narrow">${head}<p class="lead">${pg.lead}</p><div class="table-wrap">${pg.html}</div></div>`, after: () => wireTopic(pg) };
  }

  /* ---------------- GLOSSARY ---------------- */
  function glossary() {
    const all = [];
    Object.keys(T).forEach(id => (T[id].keywords || []).forEach(k => all.push(Object.assign({ topic: id }, k))));
    Object.keys(H).forEach(id => (H[id].keywords || []).forEach(k => all.push(Object.assign({ hist: id }, k))));
    Object.keys(GN).forEach(id => (GN[id].keywords || []).forEach(k => all.push(Object.assign({ genre: id }, k))));
    all.sort((a, b) => a.en.localeCompare(b.en));
    return { nav: "glossary", html: `
<div class="wrap narrow">
  ${crumbs([["#/", "Home"], [null, "Glossary"]])}
  <h1>Glossary</h1>
  <p class="lead">Every key word on the site. <span class="kwt"><span class="use">USE</span></span> means you should use this word in your own answers.</p>
  <input class="search" type="search" placeholder="Search, e.g. phantom" aria-label="Search the glossary">
  <div class="table-wrap"><table class="data kwt"><thead><tr><th>Term</th><th>Meaning</th><th>Topic</th></tr></thead><tbody></tbody></table></div>
  <p class="small">${all.length} terms so far. The glossary grows as each topic page is added.</p>
</div>`, after: () => {
      const tb = main.querySelector("tbody"), inp = main.querySelector(".search");
      const draw = q => {
        q = q.trim().toLowerCase();
        const rows = all.filter(k => !q || (k.en + " " + k.def).toLowerCase().includes(q));
        tb.innerHTML = rows.map(k => { const t = k.hist ? histById(k.hist) : k.genre ? genreById(k.genre) : topicById(k.topic);
          const href = k.hist ? "#/history/" + k.hist : k.genre ? "#/genre/" + k.genre : "#/topic/" + t.id;
          return `<tr><td>${esc(k.en)}${k.use ? `<span class="use">USE</span>` : ""}</td><td>${esc(k.def)}</td><td><a href="${href}">${esc(t.title)}</a></td></tr>`; }).join("")
          || `<tr><td colspan="3">No matches.</td></tr>`;
      };
      inp.addEventListener("input", () => draw(inp.value));
      draw("");
    } };
  }

  function notFound() {
    return `<div class="wrap narrow"><h1>Page not found</h1><p><a href="#/">Go to the home page</a></p></div>`;
  }

  /* ==========================================================
     WIDGETS
     ========================================================== */

  /* ---------- Quiz ---------- */
  function quizWidget(el, questions) {
    let order, i, score, answered;
    const shuffle = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
    const start = () => { order = shuffle(questions); i = 0; score = 0; draw(); };
    const draw = () => {
      if (i >= order.length) {
        const pct = Math.round(score / order.length * 100);
        const msg = pct >= 80 ? "Excellent. You know this topic well." : pct >= 50 ? "Good start. Re-read the Learn sections for the questions you missed." : "Go back through the Learn section, then try again.";
        el.innerHTML = `<div class="quiz"><div class="score"><div class="big">${score}/${order.length}</div><p>${msg}</p><button class="btn">Try again</button></div></div>`;
        el.querySelector("button").onclick = start;
        return;
      }
      const q = order[i]; answered = false;
      const opts = shuffle(q.options.map((o, k) => ({ o, k })));
      el.innerHTML = `<div class="quiz">
  <div class="quiz-top"><span>Question ${i + 1} of ${order.length}</span><span>Score: ${score}</span></div>
  <div class="quiz-bar"><i style="width:${i / order.length * 100}%"></i></div>
  <div class="q">${esc(q.q)}</div>
  <div class="opts">${opts.map(x => `<button class="opt" data-k="${x.k}">${esc(x.o)}</button>`).join("")}</div>
  <div class="fbz"></div>
</div>`;
      el.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        if (answered) return; answered = true;
        const k = +b.dataset.k, ok = k === q.answer;
        if (ok) score++;
        { const pk = location.hash.slice(2).split("?")[0]; TRK.quiz(pk, hashStr(pk + q.q), ok); }
        el.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (+x.dataset.k === q.answer) x.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        el.querySelector(".fbz").innerHTML = `<div class="fb ${ok ? "right" : "wrong"}"><strong>${ok ? "Correct." : "Not quite."}</strong> ${esc(q.explain)}</div>
<div class="actions"><button class="btn">${i + 1 < order.length ? "Next question" : "See your score"}</button></div>`;
        el.querySelector(".actions .btn").onclick = () => { i++; draw(); };
      });
    };
    start();
  }

  /* ==========================================================
     PRACTICE: quizzes and flashcards
     The question bank is built from:
       1. every page's quiz (questions) and key words (flashcards)
       2. extra sets in content/practice/*.js (PRACTICE_SET({...}))
       3. generators in those sets: functions that make a new
          calculation question each time
     Progress is kept in this browser only (localStorage).
     ========================================================== */
  const PR = window.PRACTICE || { sets: [] };
  const STORE_KEY = "mt-practice-v1";
  const shuffleArr = a => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const hashStr = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const loadStore = () => { try { return Object.assign({ q: {}, c: {} }, JSON.parse(localStorage.getItem(STORE_KEY) || "{}")); } catch (e) { return { q: {}, c: {} }; } };
  const saveStore = st => { try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) { /* storage unavailable: progress not kept */ } };

  // Every page that can supply questions or cards
  function practiceSources() {
    const out = [];
    const push = (key, title, group, data) => {
      if (!data) return;
      out.push({ key, title, group,
        questions: (data.quiz || []).map(q => Object.assign({ id: hashStr(key + q.q) }, q)),
        cards: (data.keywords || []).map(k => ({ id: hashStr(key + k.en), front: k.en, back: k.def })),
        gens: [] });
    };
    S.topics.forEach(t => push("topic/" + t.id, `${t.num}. ${t.title}`, "Topics", T[t.id]));
    histItems().forEach(e => push("history/" + e.id, e.title, "History", H[e.id]));
    S.genres.forEach(g => push("genre/" + g.id, g.title, "Genres", GN[g.id]));
    // Extra sets: attach to their page, or stand alone
    (PR.sets || []).forEach(set => {
      let src = out.find(o => o.key === set.page);
      if (!src) { src = { key: "set/" + set.id, title: set.title, group: "Extra practice", questions: [], cards: [], gens: [] }; out.push(src); }
      (set.questions || []).forEach(q => src.questions.push(Object.assign({ id: hashStr(src.key + q.q) }, q)));
      (set.cards || []).forEach(c => src.cards.push({ id: hashStr(src.key + c.front), front: c.front, back: c.back }));
      (set.generators || []).forEach(g => src.gens.push(Object.assign({ page: src.key }, g)));
    });
    return out;
  }

  function practicePage(preKey) {
    const sources = practiceSources();
    const groups = ["Topics", "History", "Genres", "Extra practice"];
    const st = loadStore();
    const nQ = sources.reduce((a, s) => a + s.questions.length, 0);
    const nC = sources.reduce((a, s) => a + s.cards.length, 0);
    const nG = sources.reduce((a, s) => a + s.gens.length, 0);
    const pre = preKey ? [preKey] : null;
    const html = `
<div class="wrap narrow">
  ${crumbs([["#/", "Home"], [null, "Practice"]])}
  <h1>Practice</h1>
  <p class="lead">Quiz yourself or learn the key words with flashcards. Choose the topics, then start. ${nQ} questions, ${nC} flashcards and ${nG} number-question generators so far.</p>
  <div class="pr-modes" role="group" aria-label="Mode">
    <button class="pr-mode on" data-mode="quiz"><strong>Quiz</strong><span>Multiple-choice questions with explanations</span></button>
    <button class="pr-mode" data-mode="cards"><strong>Flashcards</strong><span>Key words: flip, then mark what you know</span></button>
  </div>
  <div class="pr-panel">
    <div class="pr-quick">
      <button class="chip" data-quick="all">Select all</button>
      <button class="chip" data-quick="none">Clear</button>
      <button class="chip" data-quick="g11">G11 topics</button>
      <button class="chip" data-quick="g12">G12 topics</button>
      <button class="chip" data-quick="mistakes">My mistakes</button>
    </div>
    ${groups.filter(g => sources.some(s => s.group === g)).map(g => `
    <details class="pr-group" ${g === "Topics" || (pre && sources.find(s => s.key === preKey && s.group === g)) ? "open" : ""}>
      <summary>${esc(g)}</summary>
      <div class="pr-list">${sources.filter(s => s.group === g).map(s => `
        <label class="pr-item"><input type="checkbox" value="${s.key}" ${pre ? (pre.includes(s.key) ? "checked" : "") : ""}>
          <span>${esc(s.title)}</span><small>${s.questions.length + s.gens.length} Q · ${s.cards.length} cards</small></label>`).join("")}
      </div>
    </details>`).join("")}
    <div class="pr-opts">
      <label>How many? <select class="pr-n"><option>10</option><option selected>20</option><option>40</option><option value="999">All</option></select></label>
      <label class="pr-gen-l"><input type="checkbox" class="pr-gen" checked> Include number questions</label>
      <label class="pr-rev-l" hidden><input type="checkbox" class="pr-rev"> Show the meaning first</label>
    </div>
    <p class="pr-msg small"></p>
    <button class="btn pr-start">Start</button>
  </div>
  <div class="pr-run"></div>
  <p class="small">Your progress is saved in this browser on this device only.</p>
</div>`;

    const after = () => {
      let mode = "quiz";
      const $ = sel => main.querySelector(sel);
      const boxes = () => [...main.querySelectorAll(".pr-item input")];
      const chosen = () => boxes().filter(b => b.checked).map(b => b.value);
      const setChecked = keys => boxes().forEach(b => { b.checked = keys.includes(b.value); });
      main.querySelectorAll(".pr-mode").forEach(b => b.onclick = () => {
        mode = b.dataset.mode;
        main.querySelectorAll(".pr-mode").forEach(x => x.classList.toggle("on", x === b));
        $(".pr-gen-l").hidden = mode !== "quiz"; $(".pr-rev-l").hidden = mode !== "cards";
      });
      const mapTopics = id => (S.courseMaps[id].units || []).flatMap(u => u.topics || []).map(t => "topic/" + t);
      main.querySelectorAll("[data-quick]").forEach(b => b.onclick = () => {
        const q = b.dataset.quick, $msg = $(".pr-msg"); $msg.textContent = "";
        if (q === "all") setChecked(sources.map(s => s.key));
        if (q === "none") setChecked([]);
        if (q === "g11" || q === "g12") setChecked(mapTopics(q));
        if (q === "mistakes") {
          const keys = sources.filter(s => s.questions.some(x => { const r = loadStore().q[x.id]; return r && r[1] > 0 && r[2]; })).map(s => s.key);
          setChecked(keys); mode = "quiz";
          main.querySelectorAll(".pr-mode").forEach(x => x.classList.toggle("on", x.dataset.mode === "quiz"));
          $msg.textContent = keys.length ? "Selected the topics where you have recent mistakes. Start a quiz to practise only those questions." : "No mistakes recorded yet. Take some quizzes first.";
          $(".pr-start").dataset.mistakes = keys.length ? "1" : "";
          return;
        }
        $(".pr-start").dataset.mistakes = "";
      });
      $(".pr-start").onclick = () => {
        const keys = chosen(); const n = +$(".pr-n").value;
        if (!keys.length) { $(".pr-msg").textContent = "Choose at least one topic first."; return; }
        $(".pr-msg").textContent = "";
        const picked = sources.filter(s => keys.includes(s.key));
        $(".pr-panel").hidden = true; main.querySelector(".pr-modes").hidden = true;
        window.scrollTo(0, 0);
        const back = () => { $(".pr-panel").hidden = false; main.querySelector(".pr-modes").hidden = false; $(".pr-run").innerHTML = ""; };
        if (mode === "quiz") {
          const onlyMistakes = $(".pr-start").dataset.mistakes === "1";
          const store = loadStore();
          let pool = picked.flatMap(s => s.questions.map(q => Object.assign({ page: s.key, pageTitle: s.title }, q)));
          if (onlyMistakes) pool = pool.filter(q => { const r = store.q[q.id]; return r && r[2]; });
          let qs = shuffleArr(pool).slice(0, n);
          const gens = $(".pr-gen").checked && !onlyMistakes ? picked.flatMap(s => s.gens.map(g => Object.assign({ pageTitle: s.title }, g))) : [];
          if (gens.length) {
            const nGen = Math.min(Math.max(2, Math.round(Math.min(n, 999) * 0.25)), n === 999 ? 10 : n);
            for (let k = 0; k < nGen; k++) { const g = gens[k % gens.length]; try { const made = g.make(); qs.push(Object.assign({ id: "gen:" + g.id, page: g.page, pageTitle: g.pageTitle, generated: true, remake: g.make }, made)); } catch (e) { /* skip a broken generator */ } }
            qs = shuffleArr(qs).slice(0, Math.max(n === 999 ? qs.length : n, 1));
          }
          if (!qs.length) { back(); $(".pr-msg").textContent = "No questions for that choice yet."; return; }
          runQuiz($(".pr-run"), qs, back);
        } else {
          const cards = picked.flatMap(s => s.cards.map(c => Object.assign({ page: s.key, pageTitle: s.title }, c)));
          if (!cards.length) { back(); $(".pr-msg").textContent = "No flashcards for that choice yet."; return; }
          runCards($(".pr-run"), cards, n, $(".pr-rev").checked, back);
        }
      };
    };
    return { nav: "practice", html, after };
  }

  // Quiz runner: shuffles options, records results, reviews mistakes
  function runQuiz(el, qs, back) {
    let i = 0, score = 0; const missed = [];
    const draw = () => {
      if (i >= qs.length) {
        const pct = Math.round(score / qs.length * 100);
        const pages = [...new Map(missed.filter(m => m.page && !m.page.startsWith("set/")).map(m => [m.page, m.pageTitle])).entries()];
        el.innerHTML = `<div class="quiz"><div class="score"><div class="big">${score}/${qs.length}</div><p>${pct >= 80 ? "Excellent work." : pct >= 50 ? "Good effort. Review the questions you missed below." : "Keep going: review the topics below, then try again."}</p></div>
${missed.length ? `<h3>Review</h3><ol class="pr-review">${missed.map(m => `<li><strong>${esc(m.q)}</strong><br>Answer: ${esc(m.options[m.answer])}${m.explain ? `<br><span class="small">${esc(m.explain)}</span>` : ""}</li>`).join("")}</ol>` : ""}
${pages.length ? `<p>Revise: ${pages.map(([k, t]) => `<a href="#/${k}">${esc(t)}</a>`).join(" · ")}</p>` : ""}
<div class="actions"><button class="btn pr-again">Practise again</button><button class="btn ghost pr-back">Change topics</button></div></div>`;
        el.querySelector(".pr-again").onclick = () => { i = 0; score = 0; missed.length = 0; qs.forEach(q => { if (q.generated && q.remake) Object.assign(q, q.remake()); }); qs = shuffleArr(qs); draw(); };
        el.querySelector(".pr-back").onclick = back;
        return;
      }
      const q = qs[i]; let answered = false;
      const opts = shuffleArr(q.options.map((o, k) => ({ o, k })));
      el.innerHTML = `<div class="quiz">
  <div class="quiz-top"><span>Question ${i + 1} of ${qs.length}</span><span>Score: ${score}</span></div>
  <div class="quiz-bar"><i style="width:${i / qs.length * 100}%"></i></div>
  <div class="pr-from small">${esc(q.pageTitle || "")}${q.generated ? " · number question" : ""}</div>
  <div class="q">${esc(q.q)}</div>
  <div class="opts">${opts.map(x => `<button class="opt" data-k="${x.k}">${esc(x.o)}</button>`).join("")}</div>
  <div class="fbz"></div>
  <div class="actions"><button class="btn ghost pr-quit">Stop</button></div>
</div>`;
      el.querySelector(".pr-quit").onclick = () => { qs = qs.slice(0, i); draw(); };
      el.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        if (answered) return; answered = true;
        const ok = +b.dataset.k === q.answer;
        if (ok) score++; else missed.push(q);
        TRK.quiz(q.page || "", q.id, ok);
        if (!q.generated) { const s2 = loadStore(); const r = s2.q[q.id] || [0, 0, 0]; if (ok) { r[0]++; r[2] = 0; } else { r[1]++; r[2] = 1; } s2.q[q.id] = r; saveStore(s2); }
        el.querySelectorAll(".opt").forEach(x => { x.disabled = true; if (+x.dataset.k === q.answer) x.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        el.querySelector(".fbz").innerHTML = `<div class="fb ${ok ? "right" : "wrong"}"><strong>${ok ? "Correct." : "Not quite."}</strong> ${esc(q.explain || "")}</div>
<div class="actions"><button class="btn pr-next">${i + 1 < qs.length ? "Next question" : "See your score"}</button></div>`;
        el.querySelector(".pr-next").onclick = () => { i++; draw(); };
      });
    };
    draw();
  }

  // Flashcards with Leitner boxes (1 = new/not yet ... 5 = known well)
  function runCards(el, all, n, reverse, back) {
    const store = loadStore();
    const box = c => (store.c[c.id] || [1])[0];
    // Lower boxes first; shuffle within each box
    let deck = shuffleArr(all).sort((a, b) => box(a) - box(b)).slice(0, n);
    let i = 0, known = 0, again = 0;
    const summary = () => { const counts = [0, 0, 0, 0, 0]; all.forEach(c => counts[Math.min(box(c), 5) - 1]++); return counts; };
    const draw = () => {
      if (i >= deck.length) {
        const c = summary();
        el.innerHTML = `<div class="quiz"><div class="score"><div class="big">${known}/${deck.length}</div><p>cards you knew this round.</p></div>
<div class="pr-boxes">${["New / not yet", "Learning", "Getting there", "Nearly", "Known"].map((l, k) => `<div><strong>${c[k]}</strong><span>${l}</span></div>`).join("")}</div>
<p class="small">Cards you mark "Not yet" come back first next time. Cards move up a level each time you know them.</p>
<div class="actions"><button class="btn pr-again">Another round</button><button class="btn ghost pr-back">Change topics</button></div></div>`;
        el.querySelector(".pr-again").onclick = () => { deck = shuffleArr(all).sort((a, b) => box(a) - box(b)).slice(0, n); i = 0; known = 0; again = 0; draw(); };
        el.querySelector(".pr-back").onclick = back;
        return;
      }
      const c = deck[i];
      const front = reverse ? c.back : c.front, rear = reverse ? c.front : c.back;
      el.innerHTML = `<div class="quiz">
  <div class="quiz-top"><span>Card ${i + 1} of ${deck.length}</span><span>Known: ${known} · Not yet: ${again}</span></div>
  <div class="quiz-bar"><i style="width:${i / deck.length * 100}%"></i></div>
  <button class="flash" aria-live="polite"><span class="pr-from small">${esc(c.pageTitle)} · level ${box(c)}</span><span class="face">${esc(front)}</span><span class="hint small">Tap to flip</span></button>
  <div class="actions pr-judge" hidden><button class="btn bad pr-no">Not yet</button><button class="btn good pr-yes">Got it</button></div>
  <div class="actions"><button class="btn ghost pr-quit">Stop</button></div>
</div>`;
      const card = el.querySelector(".flash");
      card.onclick = () => {
        card.classList.add("flipped");
        card.innerHTML = `<span class="pr-from small">${esc(front)}</span><span class="face back">${esc(rear)}</span><a class="small" href="#/${c.page}">Open the topic page</a>`;
        el.querySelector(".pr-judge").hidden = false;
      };
      const mark = ok => {
        const s2 = loadStore(); const r = s2.c[c.id] || [1, 0];
        r[0] = ok ? Math.min(r[0] + 1, 5) : 1; r[1] = Date.now(); s2.c[c.id] = r; saveStore(s2); store.c[c.id] = r;
        TRK.card(c.page || "", c.id, ok, r[0]);
        if (ok) known++; else { again++; if (deck.length < 200) deck.push(c); }
        i++; draw();
      };
      el.querySelector(".pr-yes").onclick = () => mark(true);
      el.querySelector(".pr-no").onclick = () => mark(false);
      el.querySelector(".pr-quit").onclick = () => { deck = deck.slice(0, i); draw(); };
    };
    draw();
  }

  /* ---------- Key words ---------- */
  function keywordsWidget(el, words) {
    let mode = "all";
    const draw = () => {
      const rows = words.filter(w => mode === "all" || (mode === "use" ? w.use : !w.use));
      el.innerHTML = `
<div class="kw-tabs" role="group" aria-label="Filter key words">
  <button data-m="all" class="${mode === "all" ? "on" : ""}">All (${words.length})</button>
  <button data-m="use" class="${mode === "use" ? "on" : ""}">Use in your answers (${words.filter(w => w.use).length})</button>
  <button data-m="rec" class="${mode === "rec" ? "on" : ""}">Recognise (${words.filter(w => !w.use).length})</button>
</div>
<div class="table-wrap"><table class="data kwt"><thead><tr><th>Term</th><th>Meaning</th></tr></thead><tbody>
${rows.map(w => `<tr><td>${esc(w.en)}${w.use ? `<span class="use">USE</span>` : ""}</td><td>${esc(w.def)}</td></tr>`).join("")}
</tbody></table></div>`;
      el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    };
    draw();
  }

  /* ---------- Polar pattern explorer ---------- */
  function polarWidget(el) {
    // r(θ) = |a + (1 − a)·cos θ|   (first-order pattern family)
    const PATTERNS = {
      cardioid: { name: "Cardioid", a: 0.5, text: "Picks up mostly from the front. Rejects sound from behind (180°). The most common pattern." },
      hyper: { name: "Hypercardioid", a: 0.25, text: "A narrower front. Rejects most at about 110°, but has a small lobe at the back." },
      fig8: { name: "Figure-of-8", a: 0, text: "Picks up front and back equally. Rejects the sides (90° and 270°)." },
      omni: { name: "Omnidirectional", a: 1, text: "Picks up equally from every direction. No proximity effect." }
    };
    let pat = "cardioid", ang = 0;
    const C = 150, R = 120;
    const pt = (r, deg) => { const t = deg * Math.PI / 180; return [C + r * R * Math.sin(t), C - r * R * Math.cos(t)]; };
    const resp = (a, deg) => Math.abs(a + (1 - a) * Math.cos(deg * Math.PI / 180));

    el.className = "widget";
    el.innerHTML = `<div class="polar">
<svg viewBox="0 0 300 300" role="img" aria-label="Polar pattern diagram"></svg>
<div>
  <div class="seg">${Object.entries(PATTERNS).map(([k, p]) => `<button data-p="${k}">${p.name}</button>`).join("")}</div>
  <p class="ptext"></p>
  <label>Move the sound source around the microphone: <strong class="angv"></strong></label>
  <input type="range" min="0" max="359" value="0" aria-label="Angle of the sound source">
  <div class="readout"></div>
</div></div>
<p class="wcap">Front of the microphone = 0° (top). The orange dot is the sound source. Shapes are ideal patterns; real microphones vary with frequency.</p>`;
    const svg = el.querySelector("svg");

    const draw = () => {
      const p = PATTERNS[pat];
      let grid = "";
      [0.25, 0.5, 0.75, 1].forEach(r => grid += `<circle cx="${C}" cy="${C}" r="${r * R}" fill="none" stroke="#e2ddd3"/>`);
      for (let d = 0; d < 360; d += 30) { const [x, y] = pt(1, d); grid += `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" stroke="#eeeae2"/>`; }
      [[0, "0°"], [90, "90°"], [180, "180°"], [270, "270°"]].forEach(([d, l]) => {
        const [x, y] = pt(1.13, d); grid += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" fill="#7a8794">${l}</text>`;
      });
      let path = "";
      for (let d = 0; d <= 360; d += 2) { const [x, y] = pt(resp(p.a, d), d); path += (d ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }
      // rear lobe in a different shade (where polarity is inverted)
      const r = resp(p.a, ang), [sx, sy] = pt(1.0, ang), [hx, hy] = pt(r, ang);
      svg.innerHTML = `${grid}
<path d="${path}Z" fill="rgba(42,111,219,.14)" stroke="#2a6fdb" stroke-width="2.2"/>
<rect x="${C - 6}" y="${C - 14}" width="12" height="28" rx="6" fill="#18212b"/>
<line x1="${sx}" y1="${sy}" x2="${C}" y2="${C}" stroke="#e0592a" stroke-dasharray="3 3"/>
<circle cx="${hx}" cy="${hy}" r="4" fill="#e0592a" opacity=".55"/>
<circle cx="${sx}" cy="${sy}" r="8" fill="#e0592a"/>`;
      el.querySelectorAll("[data-p]").forEach(b => b.classList.toggle("on", b.dataset.p === pat));
      el.querySelector(".ptext").textContent = p.text;
      el.querySelector(".angv").textContent = ang + "°";
      const db = r < 0.01 ? null : 20 * Math.log10(r);
      el.querySelector(".readout").innerHTML = db === null
        ? `Null: almost silent<small>The microphone rejects sound from this direction.</small>`
        : `${db >= -0.05 ? "0.0" : db.toFixed(1)} dB<small>${db > -1 ? "Full level: on-axis or close to it." : db > -6 ? "Slightly quieter than on-axis." : db > -15 ? "Much quieter: this sound is being rejected." : "Strongly rejected."}</small>`;
    };
    el.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { pat = b.dataset.p; draw(); });
    el.querySelector("input").oninput = e => { ang = +e.target.value; draw(); };
    draw();
  }

  /* ---------- Frequency response graph (illustrative) ---------- */
  function freqGraph(el) {
    const W = 640, H = 240, L = 44, Rt = 16, Tp = 16, B = 34;
    const fx = f => L + (Math.log10(f) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20)) * (W - L - Rt);
    const dy = d => Tp + (10 - d) / 25 * (H - Tp - B);  // +10 dB top, −15 dB bottom
    // Illustrative shapes only
    const flat = f => (f < 40 ? -3 * Math.log2(40 / f) : 0) + (f > 16000 ? -2 * Math.log2(f / 16000) : 0);
    const vocal = f => {
      let d = 0;
      if (f < 150) d -= 6 * Math.log2(150 / f);                           // bass roll-off
      d += 5 * Math.exp(-Math.pow(Math.log2(f / 5000) / 0.7, 2));          // presence peak
      if (f > 12000) d -= 8 * Math.log2(f / 12000);                        // top-end roll-off
      return Math.max(d, -15);
    };
    const line = fn => { let s = ""; for (let i = 0; i <= 200; i++) { const f = 20 * Math.pow(1000, i / 200); s += (i ? "L" : "M") + fx(f).toFixed(1) + " " + dy(fn(f)).toFixed(1); } return s; };
    let g = "";
    [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => {
      g += `<line x1="${fx(f)}" x2="${fx(f)}" y1="${Tp}" y2="${H - B}" stroke="#eeeae2"/><text x="${fx(f)}" y="${H - B + 16}" font-size="11" text-anchor="middle" fill="#7a8794">${f >= 1000 ? f / 1000 + "k" : f}</text>`;
    });
    [10, 5, 0, -5, -10, -15].forEach(d => {
      g += `<line x1="${L}" x2="${W - Rt}" y1="${dy(d)}" y2="${dy(d)}" stroke="${d === 0 ? "#cfc8bb" : "#eeeae2"}"/><text x="${L - 6}" y="${dy(d) + 4}" font-size="11" text-anchor="end" fill="#7a8794">${d > 0 ? "+" + d : d}</text>`;
    });
    el.className = "widget";
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Two example frequency response curves" style="width:100%;height:auto">
${g}
<text x="${(W + L) / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="#4a5866">Frequency (Hz)</text>
<text x="12" y="${(H - B) / 2}" font-size="11" text-anchor="middle" fill="#4a5866" transform="rotate(-90 12 ${(H - B) / 2})">Level (dB)</text>
<path d="${line(flat)}" fill="none" stroke="#2a6fdb" stroke-width="2.4"/>
<path d="${line(vocal)}" fill="none" stroke="#e0592a" stroke-width="2.4"/>
<text x="${fx(4800)}" y="${dy(6.4)}" font-size="11" text-anchor="middle" fill="#e0592a">presence peak</text>
<text x="${fx(60)}" y="${dy(-10.5)}" font-size="11" fill="#e0592a">bass roll-off</text>
</svg>
<div class="legend"><span><i style="background:#2a6fdb"></i>Flat response (e.g. a studio condenser)</span><span><i style="background:#e0592a"></i>Shaped vocal response (e.g. a dynamic vocal mic)</span></div>
<p class="wcap">Example shapes to show how to read the graph, not measurements of real microphones. Check the manufacturer's graph for a real model.</p>`;
  }

  /* ---------- Gain staging simulator ---------- */
  function gainSim(el) {
    const W = 640, H = 220, mid = H / 2, top = 20, amp = mid - top;   // 0 dBFS = top line
    const NOISE_DB = -60;                                           // noise floor (exaggerated so it is visible)
    let g = -18;
    el.className = "widget";
    el.innerHTML = `
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Waveform with clipping level and noise floor" style="width:100%;height:auto;background:#fbfaf7;border-radius:8px"></svg>
<label style="display:block;font-size:.9rem;color:var(--ink-2);margin-top:10px">Preamp gain: move until the peaks sit in the green zone</label>
<input type="range" min="-60" max="12" step="1" value="${g}" style="width:100%;accent-color:var(--accent)" aria-label="Preamp gain">
<div class="readout"></div>
<p class="wcap">A simplified picture. The noise floor is drawn much louder than in real life so that you can see it.</p>`;
    const svg = el.querySelector("svg");
    const lin = db => Math.pow(10, db / 20);
    const draw = () => {
      const a = lin(g), n = lin(NOISE_DB);
      let p = "";
      for (let x = 0; x <= W; x += 2) {
        let v = a * Math.sin(x / W * Math.PI * 6) * (0.75 + 0.25 * Math.sin(x / W * Math.PI * 1.3));
        v += n * (Math.sin(x * 12.9898) * 43758.5453 % 1);       // pseudo-random hiss
        v = Math.max(-1, Math.min(1, v));                          // digital clipping at 0 dBFS
        p += (x ? "L" : "M") + x + " " + (mid - v * amp).toFixed(1);
      }
      const yz = db => mid - lin(db) * amp;
      svg.innerHTML = `
<rect x="0" y="${yz(-6)}" width="${W}" height="${yz(-18) - yz(-6)}" fill="rgba(47,138,87,.10)"/>
<rect x="0" y="${2 * mid - yz(-18)}" width="${W}" height="${yz(-18) - yz(-6)}" fill="rgba(47,138,87,.10)"/>
<rect x="0" y="${mid - n * amp * 1.2}" width="${W}" height="${n * amp * 2.4}" fill="rgba(122,135,148,.25)"/>
<line x1="0" x2="${W}" y1="${top}" y2="${top}" stroke="#c0392b" stroke-dasharray="5 4"/>
<line x1="0" x2="${W}" y1="${H - top}" y2="${H - top}" stroke="#c0392b" stroke-dasharray="5 4"/>
<text x="6" y="${top - 6}" font-size="11" fill="#c0392b">0 dBFS: clipping point</text>
<text x="6" y="${yz(-6) + 13}" font-size="11" fill="#2f8a57">good peak level (−18 to −6 dBFS)</text>
<text x="${W - 6}" y="${mid - n * amp * 1.2 - 4}" font-size="11" text-anchor="end" fill="#7a8794">noise floor</text>
<path d="${p}" fill="none" stroke="${g > 0 ? "#c0392b" : "#2a6fdb"}" stroke-width="1.8"/>`;
      const snr = g - NOISE_DB;
      const [state, txt] = g > 0 ? ["Clipping", "The tops of the waveform are cut off. This distortion is recorded and cannot be removed. Turn the gain down."]
        : g > -6 ? ["Too hot", "Very little headroom. A louder note could clip."]
        : g >= -18 ? ["Good", "A strong signal well above the noise, with headroom for louder moments."]
        : g >= -36 ? ["Too quiet", "When you turn this up later, the noise comes up with it."]
        : ["Far too quiet", "The signal is close to the noise floor. Hiss will be clearly heard."];
      el.querySelector(".readout").innerHTML = `${state} · peak ${g > 0 ? "0 (clipped)" : g} dBFS · signal-to-noise ${Math.max(0, snr)} dB<small>${txt}</small>`;
    };
    el.querySelector("input").oninput = e => { g = +e.target.value; draw(); };
    draw();
  }

  /* ---------- EQ curve explorer ---------- */
  function eqCurve(el) {
    const TYPES = {
      hpf: { name: "High-pass", uses: "f q", text: "Cuts everything below the cut-off frequency. Use it to remove rumble, handling noise and proximity effect." },
      lpf: { name: "Low-pass", uses: "f q", text: "Cuts everything above the cut-off frequency. Use it to remove hiss or make a sound darker and more distant." },
      lowshelf: { name: "Low shelf", uses: "f g", text: "Boosts or cuts everything below the frequency by the same amount, like a shelf." },
      highshelf: { name: "High shelf", uses: "f g", text: "Boosts or cuts everything above the frequency. A small boost adds 'air' and brightness." },
      bell: { name: "Bell (peak)", uses: "f g q", text: "Boosts or cuts a band around the centre frequency. Q sets how wide the band is." },
      bpf: { name: "Band-pass", uses: "f q", text: "Lets only a band of frequencies through. A narrow band-pass sweep is how a wah-wah pedal works; a wide one gives a 'telephone' sound." }
    };
    let type = "bell", f = 1000, gdb = 6, q = 1;
    const W = 640, H = 240, L = 44, R = 16, T = 16, B = 34, FS = 48000;
    const fx = v => L + (Math.log10(v) - Math.log10(20)) / 3 * (W - L - R);
    const dy = d => T + (18 - d) / 42 * (H - T - B);     // +18 to −24 dB
    function coeffs() {                                   // RBJ audio EQ cookbook
      const A = Math.pow(10, gdb / 40), w = 2 * Math.PI * f / FS, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
      const sq = 2 * Math.sqrt(A) * (s / (2 * 0.707));
      switch (type) {
        case "hpf": return [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al];
        case "lpf": return [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al];
        case "bpf": return [al, 0, -al, 1 + al, -2 * c, 1 - al];
        case "bell": return [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A];
        case "lowshelf": return [A * ((A + 1) - (A - 1) * c + sq), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sq), (A + 1) + (A - 1) * c + sq, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sq];
        case "highshelf": return [A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq), (A + 1) - (A - 1) * c + sq, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sq];
      }
    }
    const mag = (k, v) => {
      const [b0, b1, b2, a0, a1, a2] = k, w = 2 * Math.PI * v / FS;
      const re = (x0, x1, x2) => x0 + x1 * Math.cos(w) + x2 * Math.cos(2 * w), im = (x1, x2) => -(x1 * Math.sin(w) + x2 * Math.sin(2 * w));
      const num = Math.hypot(re(b0, b1, b2), im(b1, b2)), den = Math.hypot(re(a0, a1, a2), im(a1, a2));
      return 20 * Math.log10(num / den);
    };
    el.className = "widget";
    el.innerHTML = `
<div class="seg">${Object.entries(TYPES).map(([k, t]) => `<button data-t="${k}">${t.name}</button>`).join("")}</div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="EQ curve" style="width:100%;height:auto"></svg>
<p class="ptext" style="margin:8px 0"></p>
<div class="eq-ctl" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
  <label data-c="f">Frequency: <strong class="vf"></strong><input type="range" min="0" max="1000" aria-label="Frequency"></label>
  <label data-c="g">Gain: <strong class="vg"></strong><input type="range" min="-18" max="18" step="0.5" aria-label="Gain"></label>
  <label data-c="q">Q (width): <strong class="vq"></strong><input type="range" min="0" max="100" aria-label="Q"></label>
</div>
<p class="wcap">Frequency is on a logarithmic scale: each step to the right doubles or multiplies the frequency, just like octaves.</p>`;
    el.querySelectorAll(".eq-ctl label").forEach(l => { l.style.cssText = "font-size:.88rem;color:var(--ink-2)"; l.querySelector("input").style.cssText = "width:100%;accent-color:var(--accent)"; });
    const svg = el.querySelector("svg");
    const fIn = el.querySelector("[data-c=f] input"), gIn = el.querySelector("[data-c=g] input"), qIn = el.querySelector("[data-c=q] input");
    const toF = v => 20 * Math.pow(1000, v / 1000), fromF = x => 1000 * Math.log10(x / 20) / 3;
    const toQ = v => 0.3 * Math.pow(40, v / 100), fromQ = x => 100 * Math.log(x / 0.3) / Math.log(40);
    const fmtF = v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + " kHz" : Math.round(v) + " Hz";
    const draw = () => {
      const t = TYPES[type], k = coeffs();
      let grid = "";
      [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(v => grid += `<line x1="${fx(v)}" x2="${fx(v)}" y1="${T}" y2="${H - B}" stroke="#eeeae2"/><text x="${fx(v)}" y="${H - B + 16}" font-size="11" text-anchor="middle" fill="#7a8794">${v >= 1000 ? v / 1000 + "k" : v}</text>`);
      [18, 12, 6, 0, -6, -12, -18, -24].forEach(d => grid += `<line x1="${L}" x2="${W - R}" y1="${dy(d)}" y2="${dy(d)}" stroke="${d === 0 ? "#cfc8bb" : "#eeeae2"}"/><text x="${L - 6}" y="${dy(d) + 4}" font-size="11" text-anchor="end" fill="#7a8794">${d > 0 ? "+" + d : d}</text>`);
      let p = "";
      for (let i = 0; i <= 300; i++) { const v = 20 * Math.pow(1000, i / 300); const d = Math.max(-24, Math.min(18, mag(k, v))); p += (i ? "L" : "M") + fx(v).toFixed(1) + " " + dy(d).toFixed(1); }
      svg.innerHTML = `${grid}
<text x="${(W + L) / 2}" y="${H - 4}" font-size="11" text-anchor="middle" fill="#4a5866">Frequency (Hz)</text>
<text x="12" y="${(H - B) / 2}" font-size="11" text-anchor="middle" fill="#4a5866" transform="rotate(-90 12 ${(H - B) / 2})">Gain (dB)</text>
<path d="${p}L${fx(20000)} ${dy(0)}L${fx(20)} ${dy(0)}Z" fill="rgba(224,89,42,.12)" stroke="none"/>
<path d="${p}" fill="none" stroke="#e0592a" stroke-width="2.6"/>
<circle cx="${fx(f)}" cy="${dy(Math.max(-24, Math.min(18, mag(k, f))))}" r="5" fill="#18212b"/>`;
      el.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === type));
      el.querySelector(".ptext").textContent = t.text;
      ["f", "g", "q"].forEach(c => el.querySelector(`[data-c=${c}]`).style.display = t.uses.includes(c) ? "" : "none");
      el.querySelector(".vf").textContent = fmtF(f);
      el.querySelector(".vg").textContent = (gdb > 0 ? "+" : "") + gdb + " dB";
      el.querySelector(".vq").textContent = q.toFixed(2) + (q > 3 ? " (narrow)" : q < 0.8 ? " (wide)" : "");
    };
    fIn.value = fromF(f); gIn.value = gdb; qIn.value = fromQ(q);
    fIn.oninput = () => { f = toF(+fIn.value); draw(); };
    gIn.oninput = () => { gdb = +gIn.value; draw(); };
    qIn.oninput = () => { q = toQ(+qIn.value); draw(); };
    el.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
      type = b.dataset.t;
      if (type === "hpf") { f = 100; q = 0.707; } else if (type === "lpf") { f = 8000; q = 0.707; } else if (type === "bpf") { f = 1000; q = 1.5; }
      else if (type === "lowshelf") { f = 150; gdb = 4; } else if (type === "highshelf") { f = 8000; gdb = 4; }
      fIn.value = fromF(f); gIn.value = gdb; qIn.value = fromQ(q); draw();
    });
    draw();
  }

  /* ---------- Compressor transfer curve ---------- */
  function compCurve(el) {
    let th = -20, ratio = 4, knee = 0, input = -10;
    const W = 340, H = 340, P = 40, lo = -60, hi = 0;
    const X = d => P + (d - lo) / (hi - lo) * (W - P - 14), Y = d => H - P - (d - lo) / (hi - lo) * (H - P - 14);
    const out = i => {                       // standard soft-knee formula
      if (2 * (i - th) < -knee) return i;
      if (knee > 0 && 2 * Math.abs(i - th) <= knee) return i + (1 / ratio - 1) * Math.pow(i - th + knee / 2, 2) / (2 * knee);
      return th + (i - th) / ratio;
    };
    el.className = "widget";
    el.innerHTML = `<div class="polar cc">
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Compressor input/output graph"></svg>
<div class="cc-ctl">
  <label>Threshold: <strong class="v-th"></strong><input type="range" min="-50" max="0" value="${th}" data-k="th"></label>
  <label>Ratio: <strong class="v-ra"></strong><input type="range" min="0" max="7" value="3" data-k="ra"></label>
  <label>Knee: <strong class="v-kn"></strong><input type="range" min="0" max="20" value="${knee}" data-k="kn"></label>
  <label>Test input level: <strong class="v-in"></strong><input type="range" min="-60" max="0" value="${input}" data-k="in"></label>
  <div class="readout"></div>
</div></div>
<p class="wcap">Input level along the bottom, output level up the side (dB). The grey diagonal is "no compression". Above the threshold the line bends: that is where gain reduction happens. Make-up gain is not shown.</p>`;
    el.querySelectorAll(".cc-ctl label").forEach(l => { l.style.cssText = "display:block;font-size:.88rem;color:var(--ink-2);margin-bottom:6px"; l.querySelector("input").style.cssText = "width:100%;accent-color:var(--accent)"; });
    const RATIOS = [1, 1.5, 2, 4, 8, 12, 20, Infinity];
    const svg = el.querySelector("svg");
    const draw = () => {
      let g = "";
      for (let d = lo; d <= hi; d += 10) g += `<line x1="${X(d)}" x2="${X(d)}" y1="${Y(lo)}" y2="${Y(hi)}" stroke="#eeeae2"/><line x1="${X(lo)}" x2="${X(hi)}" y1="${Y(d)}" y2="${Y(d)}" stroke="#eeeae2"/><text x="${X(d)}" y="${H - P + 16}" font-size="10" text-anchor="middle" fill="#7a8794">${d}</text><text x="${P - 6}" y="${Y(d) + 4}" font-size="10" text-anchor="end" fill="#7a8794">${d}</text>`;
      let p = ""; for (let i = lo; i <= hi; i += 0.5) p += (i === lo ? "M" : "L") + X(i).toFixed(1) + " " + Y(Math.max(lo, out(i))).toFixed(1);
      const o = out(input);
      svg.innerHTML = `${g}
<line x1="${X(lo)}" y1="${Y(lo)}" x2="${X(hi)}" y2="${Y(hi)}" stroke="#cfc8bb" stroke-dasharray="4 4"/>
<line x1="${X(th)}" x2="${X(th)}" y1="${Y(lo)}" y2="${Y(hi)}" stroke="#2a6fdb" stroke-dasharray="3 3"/>
<text x="${X(th) + 4}" y="${Y(hi) + 12}" font-size="10" fill="#2a6fdb">threshold</text>
<path d="${p}" fill="none" stroke="#e0592a" stroke-width="2.6"/>
<line x1="${X(input)}" x2="${X(input)}" y1="${Y(lo)}" y2="${Y(o)}" stroke="#18212b" stroke-dasharray="2 3"/>
<line x1="${X(lo)}" x2="${X(input)}" y1="${Y(o)}" y2="${Y(o)}" stroke="#18212b" stroke-dasharray="2 3"/>
<circle cx="${X(input)}" cy="${Y(o)}" r="5" fill="#18212b"/>
<text x="${(W + P) / 2}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#4a5866">Input (dB)</text>
<text x="12" y="${(H - P) / 2}" font-size="11" text-anchor="middle" fill="#4a5866" transform="rotate(-90 12 ${(H - P) / 2})">Output (dB)</text>`;
      el.querySelector(".v-th").textContent = th + " dB";
      el.querySelector(".v-ra").textContent = ratio === Infinity ? "∞:1 (limiter)" : ratio + ":1";
      el.querySelector(".v-kn").textContent = knee === 0 ? "hard (0 dB)" : "soft (" + knee + " dB)";
      el.querySelector(".v-in").textContent = input + " dB";
      const gr = input - o;
      el.querySelector(".readout").innerHTML = `Output ${o.toFixed(1)} dB · gain reduction ${gr.toFixed(1)} dB<small>${gr < 0.05 ? "The input is below the threshold, so nothing happens." : `The input is ${input - th} dB over the threshold. At ${ratio === Infinity ? "∞:1" : ratio + ":1"}, only ${(input - th - gr).toFixed(1)} dB of that comes out.`}</small>`;
    };
    el.querySelectorAll("input").forEach(i => i.oninput = () => {
      const v = +i.value, k = i.dataset.k;
      if (k === "th") th = v; if (k === "ra") ratio = RATIOS[v]; if (k === "kn") knee = v; if (k === "in") input = v;
      draw();
    });
    draw();
  }

  /* ---------- Delay time calculator ---------- */
  function delayCalc(el) {
    let bpm = 120;
    el.className = "widget";
    el.innerHTML = `<label style="font-size:.9rem;color:var(--ink-2)">Tempo: <strong class="v-bpm"></strong></label>
<input type="range" min="60" max="180" value="${bpm}" style="width:100%;accent-color:var(--accent)" aria-label="Tempo in bpm">
<div class="table-wrap"><table class="data"><thead><tr><th>Note value</th><th>Straight</th><th>Dotted (× 1.5)</th><th>Triplet (× ⅔)</th></tr></thead><tbody></tbody></table></div>
<p class="wcap">One beat (a crotchet / quarter note) lasts 60 000 ÷ bpm milliseconds. Every other note value is a multiple of that.</p>`;
    const NOTES = [["Semibreve (whole note)", 4], ["Minim (1/2)", 2], ["Crotchet (1/4)", 1], ["Quaver (1/8)", 0.5], ["Semiquaver (1/16)", 0.25]];
    const draw = () => {
      const beat = 60000 / bpm;
      el.querySelector(".v-bpm").textContent = bpm + " bpm → one beat = " + beat.toFixed(1) + " ms";
      el.querySelector("tbody").innerHTML = NOTES.map(([n, m]) => `<tr><td>${n}</td><td><strong>${(beat * m).toFixed(1)} ms</strong></td><td>${(beat * m * 1.5).toFixed(1)} ms</td><td>${(beat * m * 2 / 3).toFixed(1)} ms</td></tr>`).join("");
    };
    el.querySelector("input").oninput = e => { bpm = +e.target.value; draw(); };
    draw();
  }

  /* ---------- Shared: labelled sliders ---------- */
  function sliders(el, defs, onChange) {
    el.querySelectorAll("[data-s]").forEach(inp => {
      inp.style.cssText = "width:100%;accent-color:var(--accent)";
      inp.closest("label").style.cssText = "display:block;font-size:.88rem;color:var(--ink-2);margin-bottom:6px";
      inp.oninput = () => onChange(inp.dataset.s, +inp.value);
    });
  }

  /* ---------- Audio file size calculator ---------- */
  function fileSize(el) {
    const RATES = [22050, 44100, 48000, 88200, 96000, 192000], BITS = [8, 16, 24, 32];
    let r = 1, b = 1, ch = 2, min = 3;
    el.className = "widget";
    el.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 18px">
<label>Sample rate: <strong class="v-r"></strong><input type="range" min="0" max="5" value="${r}" data-s="r"></label>
<label>Bit depth: <strong class="v-b"></strong><input type="range" min="0" max="3" value="${b}" data-s="b"></label>
<label>Channels: <strong class="v-c"></strong><input type="range" min="1" max="8" value="${ch}" data-s="c"></label>
<label>Length: <strong class="v-m"></strong><input type="range" min="1" max="10" value="${min}" data-s="m"></label></div>
<div class="readout"></div>
<p class="wcap">Uncompressed (PCM, e.g. WAV or AIFF) size = sample rate × bit depth × channels × seconds ÷ 8 bytes. 1 MB = 1 000 000 bytes here.</p>`;
    const draw = () => {
      const sr = RATES[r], bd = BITS[b], secs = min * 60, bits = sr * bd * ch * secs, kbps = sr * bd * ch / 1000;
      el.querySelector(".v-r").textContent = (sr / 1000) + " kHz";
      el.querySelector(".v-b").textContent = bd + "-bit";
      el.querySelector(".v-c").textContent = ch === 1 ? "1 (mono)" : ch === 2 ? "2 (stereo)" : ch;
      el.querySelector(".v-m").textContent = min + " min";
      el.querySelector(".readout").innerHTML = `${(bits / 8 / 1e6).toFixed(1)} MB<small>Bit rate ${kbps.toLocaleString("en-GB", { maximumFractionDigits: 1 })} kbps · dynamic range about ${Math.round(bd * 6.02)} dB · highest frequency (Nyquist) ${(sr / 2000).toLocaleString("en-GB", { maximumFractionDigits: 2 })} kHz. A 320 kbps MP3 of the same length is about ${(320000 * secs / 8 / 1e6).toFixed(1)} MB.</small>`;
    };
    sliders(el, null, (k, v) => { if (k === "r") r = v; if (k === "b") b = v; if (k === "c") ch = v; if (k === "m") min = v; draw(); });
    draw();
  }

  /* ---------- Binary converter ---------- */
  function binaryWidget(el) {
    let bits = [0, 1, 0, 0, 0, 0, 0, 0];
    el.className = "widget";
    const draw = () => {
      const val = bits.reduce((n, bt, i) => n + bt * Math.pow(2, 7 - i), 0);
      el.innerHTML = `<p style="margin:0 0 8px;font-size:.9rem;color:var(--ink-2)">Click each bit to switch it on (1) or off (0).</p>
<div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;text-align:center">
${bits.map((bt, i) => `<div><div style="font-size:.78rem;color:var(--ink-3);font-family:var(--mono)">${Math.pow(2, 7 - i)}</div><button data-i="${i}" style="width:100%;aspect-ratio:1;max-width:60px;font:700 1.3rem var(--mono);border-radius:8px;border:1.5px solid ${bt ? "var(--accent)" : "var(--line-2)"};background:${bt ? "var(--accent)" : "#fff"};color:${bt ? "#fff" : "var(--ink)"};cursor:pointer">${bt}</button></div>`).join("")}
</div>
<div class="readout">${bits.join("")} = ${val}<small>${bits[0] ? "The first bit is 1: in a MIDI message this would be a <strong>status</strong> byte." : `The first bit is 0, so the value fits in 7 bits (0–127): the range of a MIDI <strong>data</strong> byte, such as a note number or velocity.`}</small></div>`;
      el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { bits[+b.dataset.i] ^= 1; draw(); });
    };
    draw();
  }

  /* ---------- ADSR envelope ---------- */
  function adsrWidget(el) {
    let a = 20, d = 30, s = 60, r = 40;      // a, d, r: % of max time; s: % level
    el.className = "widget";
    el.innerHTML = `<svg viewBox="0 0 640 220" role="img" aria-label="ADSR envelope" style="width:100%;height:auto"></svg>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:4px 16px">
<label>Attack <input type="range" min="0" max="100" value="${a}" data-s="a"></label>
<label>Decay <input type="range" min="0" max="100" value="${d}" data-s="d"></label>
<label>Sustain (level) <input type="range" min="0" max="100" value="${s}" data-s="s"></label>
<label>Release <input type="range" min="0" max="100" value="${r}" data-s="r"></label></div>
<p class="wcap">Attack, decay and release are <strong>times</strong>. Sustain is a <strong>level</strong>: it lasts as long as the key is held. Try a pluck (fast attack, short decay, zero sustain) and a pad (slow attack, high sustain, long release).</p>`;
    const svg = el.querySelector("svg");
    const draw = () => {
      const L = 30, B = 190, T = 20, unit = 1.4, hold = 120;
      const x1 = L + a * unit, x2 = x1 + d * unit, x3 = x2 + hold, x4 = x3 + r * unit, ys = B - (B - T) * s / 100;
      svg.innerHTML = `<line x1="${L}" y1="${B}" x2="620" y2="${B}" stroke="#cfc8bb"/><line x1="${L}" y1="${T}" x2="${L}" y2="${B}" stroke="#cfc8bb"/>
<rect x="${L}" y="${T}" width="${x1 - L}" height="${B - T}" fill="rgba(42,111,219,.07)"/><rect x="${x1}" y="${T}" width="${x2 - x1}" height="${B - T}" fill="rgba(224,89,42,.07)"/><rect x="${x2}" y="${T}" width="${x3 - x2}" height="${B - T}" fill="rgba(122,91,214,.07)"/><rect x="${x3}" y="${T}" width="${x4 - x3}" height="${B - T}" fill="rgba(122,135,148,.1)"/>
<path d="M${L} ${B} L${x1} ${T} L${x2} ${ys} L${x3} ${ys} L${x4} ${B}" fill="none" stroke="#e0592a" stroke-width="3" stroke-linejoin="round"/>
<text x="${(L + x1) / 2}" y="${B + 18}" font-size="12" text-anchor="middle" fill="#2a6fdb">A</text><text x="${(x1 + x2) / 2}" y="${B + 18}" font-size="12" text-anchor="middle" fill="#e0592a">D</text><text x="${(x2 + x3) / 2}" y="${B + 18}" font-size="12" text-anchor="middle" fill="#7a5bd6">S</text><text x="${(x3 + x4) / 2}" y="${B + 18}" font-size="12" text-anchor="middle" fill="#4a5866">R</text>
<line x1="${x3}" y1="${T}" x2="${x3}" y2="${B}" stroke="#18212b" stroke-dasharray="3 3"/><text x="${x3 + 4}" y="${T + 10}" font-size="11" fill="#18212b">key released</text>
<text x="${L + 4}" y="${B - 6}" font-size="11" fill="#18212b">key pressed</text>`;
    };
    sliders(el, null, (k, v) => { if (k === "a") a = v; if (k === "d") d = v; if (k === "s") s = v; if (k === "r") r = v; draw(); });
    draw();
  }

  /* ---------- Frequency / period / wavelength ---------- */
  function freqCalc(el) {
    let f = 440;
    el.className = "widget";
    el.innerHTML = `<label>Frequency: <strong class="v-f"></strong><input type="range" min="0" max="1000" data-s="f"></label>
<svg viewBox="0 0 640 120" role="img" aria-label="Waveform at the chosen frequency" style="width:100%;height:auto;background:#fbfaf7;border-radius:8px"></svg>
<div class="readout"></div>
<p class="wcap">Period T = 1 ÷ f. Wavelength λ = speed of sound ÷ f (about 343 m/s in air at room temperature). The picture shows 10 ms of the wave.</p>`;
    const toF = v => 20 * Math.pow(1000, v / 1000);
    el.querySelector("[data-s]").value = 1000 * Math.log10(f / 20) / 3;
    const draw = () => {
      const T = 1000 / f, lam = 343 / f;
      el.querySelector(".v-f").textContent = f >= 1000 ? (f / 1000).toFixed(2) + " kHz" : Math.round(f) + " Hz";
      const cycles = f * 0.01, n = Math.min(4000, Math.max(200, Math.round(cycles * 40)));
      let p = ""; for (let i = 0; i <= n; i++) { const x = i / n * 640; p += (i ? "L" : "M") + x.toFixed(1) + " " + (60 - 45 * Math.sin(2 * Math.PI * cycles * i / n)).toFixed(1); }
      el.querySelector("svg").innerHTML = `<line x1="0" x2="640" y1="60" y2="60" stroke="#e2ddd3"/><path d="${p}" fill="none" stroke="#2a6fdb" stroke-width="1.6"/>`;
      el.querySelector(".readout").innerHTML = `T = ${T < 1 ? T.toFixed(3) : T.toFixed(2)} ms · λ = ${lam < 1 ? (lam * 100).toFixed(1) + " cm" : lam.toFixed(2) + " m"}<small>One octave higher is ${Math.round(f * 2)} Hz; one octave lower is ${Math.round(f / 2)} Hz.</small>`;
    };
    sliders(el, null, (k, v) => { f = toF(v); draw(); });
    draw();
  }






  /* Lesson material (content/plugins/lessons.js) */
  function lessonHTML(L) {
    if (!L) return "";
    const task = t => `<div class="ltask"><h3>${esc(t.title)}</h3>${t.table ? `<div class="table-wrap"><table class="data"><thead><tr>${t.table.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}${t.steps ? `<ol>${t.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}${t.text ? `<p class="small">${esc(t.text)}</p>` : ""}</div>`;
    return `<section class="from-lessons"><h2>From our lessons</h2>
${(L.tasks || []).map(task).join("")}
${L.model ? `<div class="callout model"><strong>Model answer</strong><p class="mq">${esc(L.model.q)}</p><p>“${esc(L.model.a)}”</p><span class="small">An informed model answer, not an official Pearson mark scheme. Notice the structure: WHAT you did → HOW it changes the signal → WHY it helps the mix.</span></div>` : ""}
${L.words && L.words.length ? `<h3>Upgrade your language</h3><div class="table-wrap"><table class="data words-table"><thead><tr><th>Everyday English (weak)</th><th>Exam English (strong)</th></tr></thead><tbody>${L.words.map(([w, st]) => `<tr><td>${esc(w)}</td><td><strong>${esc(st)}</strong></td></tr>`).join("")}</tbody></table></div>` : ""}
</section>`;
  }

  /* ==========================================================
     STUDIO  (#/studio and #/gear/:id)
     Data: content/studio/gear.js (window.GEAR, window.GEAR_CATS)
     ========================================================== */
  function gearDrawing(shape) {
    const b = `class="md-body"`, g = `class="md-grille"`, d = `class="md-dot"`, l = `class="md-line"`;
    const knobs = (x0, y, n, gap) => Array.from({ length: n }, (_, i) => `<circle cx="${x0 + i * gap}" cy="${y}" r="7" ${g}/>`).join("");
    const keys = (x0, y, w, n) => Array.from({ length: n }, (_, i) => `<rect x="${x0 + i * (w / n)}" y="${y}" width="${w / n - 2}" height="40" rx="2" fill="#fff" stroke="#6c7780"/>`).join("");
    const S = {
      cable: `<path d="M30 140 C 80 60, 120 220, 170 140" ${l}/><rect x="10" y="128" width="26" height="24" rx="4" ${b}/><rect x="164" y="128" width="26" height="24" rx="4" ${b}/><circle cx="18" cy="140" r="3" ${d}/>`,
      interface: `<rect x="25" y="105" width="150" height="70" rx="12" fill="#c0392b"/>${knobs(52, 140, 3, 34)}<circle cx="152" cy="140" r="12" ${g}/>`,
      mixer: `<rect x="15" y="70" width="170" height="140" rx="8" ${b}/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${35 + i * 26}" cy="95" r="6" ${g}/><circle cx="${35 + i * 26}" cy="118" r="6" ${g}/><rect x="${32 + i * 26}" y="140" width="6" height="55" rx="2" ${g}/><rect x="${29 + i * 26}" y="${160 - i * 4}" width="12" height="8" rx="2" ${d}/>`).join("")}`,
      rack: `<rect x="10" y="115" width="180" height="50" rx="4" ${b}/>${knobs(40, 140, 4, 28)}<rect x="150" y="125" width="30" height="20" rx="3" fill="#f3e7c4"/><circle cx="18" cy="122" r="3" ${g}/><circle cx="182" cy="122" r="3" ${g}/>`,
      dibox: `<rect x="55" y="95" width="90" height="90" rx="10" fill="#5a6b7a"/><circle cx="80" cy="120" r="8" ${g}/><circle cx="120" cy="120" r="8" ${g}/><rect x="85" y="150" width="30" height="16" rx="3" ${g}/>`,
      monitor: `<rect x="55" y="50" width="90" height="170" rx="8" ${b}/><circle cx="100" cy="85" r="14" ${g}/><circle cx="100" cy="155" r="36" fill="#f2f2f2" stroke="#9aa5ae" stroke-width="3"/><circle cx="100" cy="155" r="10" ${g}/>`,
      headphones: `<path d="M50 160 C 50 70, 150 70, 150 160" fill="none" stroke="#3a4650" stroke-width="10"/><rect x="34" y="145" width="30" height="55" rx="12" ${b}/><rect x="136" y="145" width="30" height="55" rx="12" ${b}/>`,
      synthbox: `<rect x="15" y="95" width="170" height="90" rx="8" fill="#2f3a44"/>${knobs(35, 120, 6, 26)}${knobs(35, 155, 6, 26)}`,
      synthkeys: `<rect x="10" y="90" width="180" height="100" rx="8" ${b}/>${knobs(30, 112, 6, 28)}${keys(20, 135, 160, 14)}`,
      volca: `<rect x="35" y="95" width="130" height="90" rx="6" fill="#1f2a33"/>${knobs(55, 115, 4, 30)}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${47 + i * 14}" y="150" width="10" height="18" rx="2" fill="${i % 4 ? "#9aa5ae" : "#d65a31"}"/>`).join("")}`,
      pads: `<rect x="40" y="70" width="120" height="140" rx="8" ${b}/>${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<rect x="${56 + c * 23}" y="${110 + r * 23}" width="19" height="19" rx="3" ${g}/>`).join("")).join("")}<rect x="56" y="82" width="88" height="16" rx="2" fill="#a7d1c0"/>`,
      controller: `<rect x="10" y="100" width="180" height="85" rx="8" ${b}/>${[0, 1, 2, 3].map(i => `<rect x="${22 + i * 20}" y="110" width="16" height="16" rx="3" ${g}/>`).join("")}${knobs(120, 118, 3, 22)}${keys(20, 138, 160, 15)}`,
      tape: `<rect x="20" y="90" width="160" height="110" rx="8" ${b}/><circle cx="65" cy="135" r="28" ${g}/><circle cx="135" cy="135" r="28" ${g}/><circle cx="65" cy="135" r="6" ${d}/><circle cx="135" cy="135" r="6" ${d}/><rect x="55" y="175" width="90" height="12" rx="3" fill="#6c5a3a"/>`,
      pedal: `<rect x="55" y="80" width="90" height="140" rx="12" fill="#3a6a5a"/><circle cx="80" cy="108" r="9" ${g}/><circle cx="120" cy="108" r="9" ${g}/><circle cx="100" cy="190" r="12" ${g}/><circle cx="100" cy="140" r="4" fill="#e74c3c"/>`,
      amp: `<rect x="35" y="60" width="130" height="150" rx="8" ${b}/><rect x="45" y="70" width="110" height="20" rx="3" fill="#e9e1cf"/><rect x="45" y="98" width="110" height="102" rx="4" fill="#5c5446"/><circle cx="100" cy="149" r="38" fill="#3e372c"/>`
    };
    return `<svg viewBox="0 0 200 280" class="mic-draw" role="img" aria-label="Drawing of the equipment type">${S[shape] || S.rack}</svg>`;
  }

  function gearPhoto(gr, cls) {
    return gr.photo ? `<figure class="${cls}"><img data-src="${esc(gr.photo)}" alt="${esc((gr.maker ? gr.maker + " " : "") + gr.name)}">${gr.credit ? `<figcaption>${esc(gr.credit)}</figcaption>` : ""}</figure>` : `<div class="${cls} drawn">${gearDrawing(gr.shape)}<span class="small">Photo coming soon</span></div>`;
  }

  const gearTitle = gr => (gr.maker && !/^e\.g\./.test(gr.maker) ? gr.maker + " " : "") + gr.name;

  function signalChain() {
    const steps = [["Source", "#/gear/amps"], ["Mic or DI", "#/mics"], ["Cable", "#/gear/cables"], ["Preamp", "#/gear/scarlett-4i4"], ["Processing", "#/studio/processors"], ["A/D", "#/topic/digital-audio"], ["DAW", "#/topic/studio-signal-flow"], ["D/A", "#/topic/digital-audio"], ["Monitors", "#/studio/monitoring"]];
    return `<ol class="chain-strip">${steps.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ol>`;
  }

  /* Shared catalogue pieces (Studio and Plug-ins) */
  function catTiles(cats, itemsFor, hrefFor) {
    return `<div class="cat-tiles">${cats.map(c => { const items = itemsFor(c); return `<a class="cat-tile" href="${hrefFor(c)}"><span class="cat-count">${items.length}</span><strong>${esc(c.title)}</strong><span class="small">${esc(c.blurb)}</span><span class="cat-eg">${items.slice(0, 4).map(i => esc(i)).join(" · ")}${items.length > 4 ? " …" : ""}</span></a>`; }).join("")}</div>`;
  }
  function rowList(rows) {
    return `<div class="row-list">${rows.map(r => `<a class="row-item" href="${r.href}" data-text="${esc(r.text.toLowerCase())}">${r.icon || ""}<span class="row-main"><strong>${esc(r.title)}</strong>${r.sub ? `<span class="row-sub">${esc(r.sub)}</span>` : ""}<span class="small">${esc(r.summary)}</span></span>${r.tags ? `<span class="row-tags">${r.tags}</span>` : ""}<span class="row-go" aria-hidden="true">›</span></a>`).join("")}</div>`;
  }
  function wireSearch(boxSel, resultSel, hideSel) {
    const box = main.querySelector(boxSel), res = main.querySelector(resultSel), hide = main.querySelectorAll(hideSel);
    if (!box) return;
    box.oninput = () => {
      const q = box.value.trim().toLowerCase(); let n = 0;
      res.querySelectorAll(".row-item").forEach(r => { const ok = q && r.dataset.text.includes(q); r.hidden = !ok; if (ok) n++; });
      res.hidden = !q; hide.forEach(h => h.hidden = !!q);
      const none = res.querySelector(".none"); if (none) none.hidden = !q || n > 0;
    };
  }
  const gearRow = gr => ({ href: "#/gear/" + gr.id, title: gearTitle(gr), summary: gr.summary, icon: `<span class="row-icon">${gearDrawing(gr.shape)}</span>`, text: [gr.name, gr.maker, gr.summary, gr.cat].join(" ") });

  function studioPage() {
    const G = window.GEAR || [], C = window.GEAR_CATS || [], M = window.MICS || [];
    const itemsFor = c => c.id === "mics" ? M.map(m => m.maker + " " + m.name) : G.filter(g => g.cat === c.id).map(gearTitle);
    const rows = G.map(gearRow).concat(M.map(m => ({ href: "#/mic/" + m.id, title: m.maker + " " + m.name, summary: (window.MIC_LABELS.type[m.type] || "") + " microphone. " + (m.good || []).slice(0, 3).join(", "), icon: `<span class="row-icon">${micDrawing(m.shape)}</span>`, text: [m.maker, m.name, m.type, (m.good || []).join(" ")].join(" ") })));
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], [null, "Studio"]])}
  <h1>Studio</h1>
  <p class="lead">The equipment you will find in most studios: what it does, how to use it, and how it links to the theory.</p>
  <h2 class="small-h">The signal chain</h2>
  ${signalChain()}
  <input type="search" class="cat-search" placeholder="Search equipment, e.g. DI, compressor, SM57" aria-label="Search studio equipment">
  <div class="search-results" hidden>${rowList(rows)}<p class="none small" hidden>Nothing matches. Try another word.</p></div>
  <div class="browse">${catTiles(C, itemsFor, c => c.href || "#/studio/" + c.id)}</div>
</div>`;
    return { nav: "studio", html, after: () => wireSearch(".cat-search", ".search-results", ".browse") };
  }

  function studioCatPage(id) {
    const G = window.GEAR || [], C = window.GEAR_CATS || [], c = C.find(x => x.id === id);
    if (!c) return { html: notFound() };
    if (c.href) { location.hash = c.href; return { html: "" }; }
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], ["#/studio", "Studio"], [null, c.title]])}
  <h1>${esc(c.title)}</h1>
  <p class="lead">${esc(c.blurb)}</p>
  ${rowList(G.filter(g => g.cat === id).map(gearRow))}
  <nav class="cat-nav">${C.map(x => `<a class="pill${x.id === id ? " on" : ""}" href="${x.href || "#/studio/" + x.id}">${esc(x.title)}</a>`).join(" ")}</nav>
</div>`;
    return { nav: "studio", html, after: () => wireTopic({}) };
  }

  /* ==========================================================
     PLUG-INS  (#/plugins, #/plugins/:cat, #/plugin/:id)
     Data: content/plugins/plugins.js
     ========================================================== */
  const PRICE_LABEL = { Logic: "Included in Logic", Free: "Free", "Free + paid": "Free (paid upgrade)", Paid: "Paid" };
  const KIND_LABEL = { effect: "Effect", instrument: "Instrument", tool: "Tool" };
  const plugTags = p => `<span class="pill ${p.price === "Logic" ? "" : p.price === "Paid" ? "cmp" : "ready"}">${PRICE_LABEL[p.price] || p.price}</span><span class="pill">${KIND_LABEL[p.kind] || p.kind}</span>`;
  const plugTitle = p => p.maker === "Apple" ? p.name : p.name;
  const plugRow = p => ({ href: "#/plugin/" + p.id, title: plugTitle(p), sub: p.maker === "Apple" ? "" : p.maker, summary: p.summary, tags: plugTags(p), text: [p.name, p.maker, p.summary, p.cat, p.kind, p.price].join(" ") });

  function pluginsPage() {
    const P = window.PLUGINS || [], C = window.PLUGIN_CATS || [], GR = window.PLUGIN_GROUPS || [];
    const itemsFor = c => P.filter(p => p.cat === c.id).map(p => p.name);
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], [null, "Plug-ins"]])}
  <h1>Plug-ins</h1>
  <p class="lead">Logic Pro's own effects and instruments, and popular third-party plug-ins: what each one does, its main controls, and a short task to try.</p>
  <details class="callout install"><summary><strong>Installing third-party plug-ins on a Mac</strong></summary>
    <ul>
      <li>Logic only uses <strong>Audio Unit (AU)</strong> plug-ins. Make sure the installer includes the AU version.</li>
      <li>Installers put AU plug-ins in <code>/Library/Audio/Plug-Ins/Components</code>. On school computers you may need a teacher or IT to install them.</li>
      <li>Restart Logic. It checks new plug-ins on start-up. If one does not appear, open <strong>Logic Pro › Settings › Plug-in Manager</strong> and run a reset and rescan.</li>
      <li>Effects appear under <strong>Audio Units</strong> in an insert slot; instruments under <strong>AU Instruments</strong>.</li>
      <li>Some free plug-ins need an account with the maker. Only download from the maker's own website.</li>
    </ul>
  </details>
  <input type="search" class="cat-search" placeholder="Search plug-ins, e.g. reverb, Serum, compressor, free" aria-label="Search plug-ins">
  <div class="search-results" hidden>${rowList(P.map(plugRow))}<p class="none small" hidden>Nothing matches. Try another word.</p></div>
  <div class="browse">${GR.map(g => `<h2>${esc(g.title)}</h2>${catTiles(C.filter(c => c.group === g.id), itemsFor, c => "#/plugins/" + c.id)}`).join("")}</div>
</div>`;
    return { nav: "plugins", html, after: () => wireSearch(".cat-search", ".search-results", ".browse") };
  }

  function pluginCatPage(id) {
    const P = window.PLUGINS || [], C = window.PLUGIN_CATS || [], GR = window.PLUGIN_GROUPS || [], c = C.find(x => x.id === id);
    if (!c) return { html: notFound() };
    const g = GR.find(x => x.id === c.group) || { title: "" };
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], ["#/plugins", "Plug-ins"], [null, c.title]])}
  <p class="mic-maker">${esc(g.title)}</p>
  <h1>${esc(c.title)}</h1>
  <p class="lead">${esc(c.blurb)}</p>
  ${rowList(P.filter(p => p.cat === id).map(plugRow))}
  <nav class="cat-nav">${GR.map(gr => `<span class="small cat-nav-h">${esc(gr.title)}</span>${C.filter(x => x.group === gr.id).map(x => `<a class="pill${x.id === id ? " on" : ""}" href="#/plugins/${x.id}">${esc(x.title)}</a>`).join(" ")}`).join("")}</nav>
</div>`;
    return { nav: "plugins", html };
  }

  function pluginPage(id) {
    const P = window.PLUGINS || [], C = window.PLUGIN_CATS || [], p = P.find(x => x.id === id);
    if (!p) return { html: notFound() };
    const c = C.find(x => x.id === p.cat) || { title: "" };
    const same = P.filter(x => x.cat === p.cat), i = same.indexOf(p), prev = same[(i - 1 + same.length) % same.length], next = same[(i + 1) % same.length];
    const html = `
<div class="wrap narrow-wrap">
  ${crumbs([["#/", "Home"], ["#/plugins", "Plug-ins"], ["#/plugins/" + c.id, c.title], [null, p.name]])}
  <p class="mic-maker">${esc(p.maker === "Apple" ? "Logic Pro" : p.maker)}</p>
  <h1>${esc(p.name)}</h1>
  <p class="plug-tags">${plugTags(p)}</p>
  <p class="lead">${esc(p.summary)}</p>
  <h2>What it does</h2>
  ${p.how}
  ${p.controls && p.controls.length ? `<h2>Main controls</h2><div class="table-wrap"><table class="data"><thead><tr><th>Control</th><th>What it does</th></tr></thead><tbody>${p.controls.map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>` : ""}
  ${p.steps && p.steps.length ? `<div class="callout try"><strong>Try it</strong><ol>${p.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol><span class="small">Ask yourself: what did I change, what happened to the sound, and why?</span></div>` : ""}
  ${p.listen ? `<div class="callout"><strong>Listen for:</strong> ${esc(p.listen)}</div>` : ""}
  ${lessonHTML((window.LESSONS || {})[p.id])}
  ${p.alt ? `<p><strong>In Logic instead:</strong> ${esc(p.alt)}</p>` : ""}
  ${p.price !== "Logic" ? `<p class="small">Third-party plug-in: features, versions and prices change, so check the maker's website before installing.</p>` : ""}
  ${p.concept && p.concept.length ? `<h2>See also</h2><p>${p.concept.map(([h, t]) => `<a class="pill" href="${h}">${esc(t)}</a>`).join(" ")}</p>` : ""}
  <div data-mentions="#/plugin/${p.id}"></div>
  ${same.length > 1 ? `<p class="mic-nav"><a href="#/plugin/${prev.id}">← ${esc(prev.name)}</a><a href="#/plugins/${c.id}">${esc(c.title)}</a><a href="#/plugin/${next.id}">${esc(next.name)} →</a></p>` : ""}
</div>`;
    return { nav: "plugins", html };
  }

  function gearPage(id) {
    const G = window.GEAR || [], C = window.GEAR_CATS || [], gr = G.find(x => x.id === id);
    if (!gr) return { html: notFound() };
    const cat = C.find(c => c.id === gr.cat) || { title: "" };
    const same = G.filter(x => x.cat === gr.cat), i = same.indexOf(gr), prev = same[(i - 1 + same.length) % same.length], next = same[(i + 1) % same.length];
    const list = (t, arr, cls = "") => arr && arr.length ? `<div class="callout ${cls}"><strong>${t}</strong><ul>${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], ["#/studio", "Studio"], ["#/studio/" + gr.cat, cat.title], [null, gearTitle(gr)]])}
  <div class="mic-head">
    ${gearPhoto(gr, "mic-photo")}
    <div>
      <p class="mic-maker">${esc(gr.maker || cat.title)}${gr.maker ? " · " + esc(cat.title) : ""}</p>
      <h1>${esc(gr.name)}</h1>
      <p class="lead">${esc(gr.summary)}</p>
      ${gr.specs && gr.specs.length ? `<div class="table-wrap"><table class="data mic-facts"><tbody>${gr.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>` : ""}
    </div>
  </div>
  <h2>How it works</h2>
  ${gr.how}
  ${gr.controls && gr.controls.length ? `<h2>Controls</h2><div class="table-wrap"><table class="data"><thead><tr><th>Control</th><th>What it does</th></tr></thead><tbody>${gr.controls.map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>` : ""}
  ${gr.history ? `<h2>History</h2><p>${esc(gr.history)}</p>` : ""}
  ${(gr.good && gr.good.length) || (gr.watch && gr.watch.length) ? `<div class="two-col mic-uses">${list("Good for", gr.good, "good")}${list("Watch out for", gr.watch)}</div>` : ""}
  ${gr.try ? `<div class="callout try"><strong>Try it:</strong> ${esc(gr.try)} <span class="small">Ask yourself: what did I change, what happened to the sound, and why?</span></div>` : ""}
  ${gr.logic ? `<h2>In Logic Pro</h2><p>${esc(gr.logic)}</p>` : ""}
  ${lessonHTML((window.GEAR_LESSONS || {})[gr.id])}
  ${gr.links && gr.links.length ? `<h2>See also</h2><p>${gr.links.map(([h, t]) => `<a class="pill" href="${h}">${esc(t)}</a>`).join(" ")}</p>` : ""}
  <div data-mentions="#/gear/${gr.id}"></div>
  ${same.length > 1 ? `<p class="mic-nav"><a href="#/gear/${prev.id}">← ${esc(gearTitle(prev))}</a><a href="#/studio/${gr.cat}">${esc(cat.title)}</a><a href="#/gear/${next.id}">${esc(gearTitle(next))} →</a></p>` : `<p class="mic-nav"><a href="#/studio">← Studio</a></p>`}
</div>`;
    return { nav: "studio", html, after: () => wireTopic({}) };
  }

  /* ==========================================================
     MICROPHONE LIBRARY  (#/mics and #/mic/:id)
     Data: content/mics/mics.js (window.MICS, window.MIC_LABELS)
     Graphs are drawn here as SVG:
       polar patterns from the standard first-order formula
       r = a + (1 − a)·cos θ, on a 25 dB scale;
       frequency response as a smooth curve through the
       simplified points in the data.
     ========================================================== */
  const ML = () => window.MIC_LABELS || { type: {}, pattern: {}, uses: {} };
  const PATTERN_A = { omni: 1, subcardioid: 0.7, cardioid: 0.5, supercardioid: 0.37, hypercardioid: 0.25, figure8: 0 };

  function polarSVG(pattern, size = 220) {
    const c = size / 2, R = size / 2 - 22, range = 25;
    const gain = th => {
      if (pattern === "lobar") { const x = Math.cos(th); return x > 0 ? Math.pow(0.15 + 0.85 * x, 3) : 0.12 * Math.abs(x); }
      if (pattern === "half-cardioid") return Math.abs(th) <= Math.PI / 2 || Math.abs(th) >= 3 * Math.PI / 2 ? 0.5 + 0.5 * Math.cos(th) : 0.001;
      const a = PATTERN_A[pattern] ?? 0.5; return Math.abs(a + (1 - a) * Math.cos(th));
    };
    const rad = g => Math.max(0, 1 + 20 * Math.log10(Math.max(g, 1e-4)) / range) * R;
    const pts = [];
    for (let d = 0; d <= 360; d += 2) { const th = d * Math.PI / 180, r = rad(gain(th)); pts.push(`${(c + r * Math.sin(th)).toFixed(1)},${(c - r * Math.cos(th)).toFixed(1)}`); }
    const rings = [0, 5, 10, 15, 20].map(db => { const r = (1 - db / range) * R; return `<circle cx="${c}" cy="${c}" r="${r.toFixed(1)}" class="pg-ring"/><text x="${c + 3}" y="${(c - r + 10).toFixed(1)}" class="pg-lab">${db ? "−" + db : "0 dB"}</text>`; }).join("");
    const spokes = [0, 45, 90, 135, 180, 225, 270, 315].map(d => { const th = d * Math.PI / 180; return `<line x1="${c}" y1="${c}" x2="${(c + R * Math.sin(th)).toFixed(1)}" y2="${(c - R * Math.cos(th)).toFixed(1)}" class="pg-spoke"/>`; }).join("");
    const angles = [[0, "0°"], [90, "90°"], [180, "180°"], [270, "270°"]].map(([d, t]) => { const th = d * Math.PI / 180, r = R + 12; return `<text x="${(c + r * Math.sin(th)).toFixed(1)}" y="${(c - r * Math.cos(th) + 4).toFixed(1)}" text-anchor="middle" class="pg-ang">${t}</text>`; }).join("");
    return `<svg viewBox="0 0 ${size} ${size}" class="polar-svg" role="img" aria-label="${esc((ML().pattern[pattern] || pattern) + " polar pattern")}">${rings}${spokes}${angles}<polygon points="${pts.join(" ")}" class="pg-shape"/></svg>`;
  }

  function freqSVG(points, w = 560, h = 220) {
    const L = 40, Rr = 12, T = 12, B = 28, fx = f => L + (Math.log10(f) - Math.log10(20)) / 3 * (w - L - Rr), lo = -20, hi = 10, fy = db => T + (hi - Math.max(lo, Math.min(hi, db))) / (hi - lo) * (h - T - B);
    const grid = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].map(f => `<line x1="${fx(f).toFixed(1)}" y1="${T}" x2="${fx(f).toFixed(1)}" y2="${h - B}" class="fg-v"/><text x="${fx(f).toFixed(1)}" y="${h - B + 14}" text-anchor="middle" class="fg-lab">${f >= 1000 ? f / 1000 + "k" : f}</text>`).join("");
    const hgrid = [10, 5, 0, -5, -10, -15, -20].map(db => `<line x1="${L}" y1="${fy(db).toFixed(1)}" x2="${w - Rr}" y2="${fy(db).toFixed(1)}" class="${db === 0 ? "fg-zero" : "fg-h"}"/><text x="${L - 5}" y="${(fy(db) + 4).toFixed(1)}" text-anchor="end" class="fg-lab">${db > 0 ? "+" + db : db}</text>`).join("");
    // Smooth curve: interpolate in log-frequency with a cosine blend between points
    const P = points.slice().sort((a, b) => a[0] - b[0]), path = [];
    for (let i = 0; i <= 300; i++) {
      const f = 20 * Math.pow(1000, i / 300); let db;
      if (f <= P[0][0]) db = P[0][1]; else if (f >= P[P.length - 1][0]) db = P[P.length - 1][1];
      else { const k = P.findIndex(p => p[0] >= f); const [f0, d0] = P[k - 1], [f1, d1] = P[k]; const t = (Math.log10(f) - Math.log10(f0)) / (Math.log10(f1) - Math.log10(f0)); db = d0 + (d1 - d0) * (1 - Math.cos(Math.PI * t)) / 2; }
      path.push(`${i ? "L" : "M"}${fx(f).toFixed(1)},${fy(db).toFixed(1)}`);
    }
    return `<svg viewBox="0 0 ${w} ${h}" class="freq-svg" role="img" aria-label="Simplified frequency response">${hgrid}${grid}<path d="${path.join("")}" class="fg-curve"/><text x="${w - Rr}" y="${h - 2}" text-anchor="end" class="fg-unit">Hz</text><text x="4" y="${T + 4}" class="fg-unit">dB</text></svg>`;
  }

  // Simple drawings of each microphone shape, used until a photo is added
  function micDrawing(shape) {
    const st = `class="md-body"`, gr = `class="md-grille"`;
    const shapes = {
      handheld: `<path d="M88 150 L112 150 L106 250 L94 250 Z" ${st}/><circle cx="100" cy="112" r="40" ${gr}/><rect x="86" y="148" width="28" height="8" rx="2" ${st}/>`,
      stick: `<rect x="86" y="70" width="28" height="70" rx="6" ${gr}/><path d="M86 140 L114 140 L108 250 L92 250 Z" ${st}/>`,
      kick: `<ellipse cx="100" cy="105" rx="52" ry="48" ${gr}/><path d="M82 148 L118 148 L110 230 L90 230 Z" ${st}/>`,
      ldc: `<rect x="66" y="40" width="68" height="110" rx="34" ${gr}/><rect x="72" y="148" width="56" height="95" rx="8" ${st}/><circle cx="100" cy="190" r="5" class="md-dot"/>`,
      sdc: `<rect x="88" y="40" width="24" height="40" rx="5" ${gr}/><rect x="88" y="78" width="24" height="172" rx="5" ${st}/>`,
      ribbon: `<rect x="70" y="50" width="60" height="120" rx="10" ${gr}/><rect x="80" y="170" width="40" height="70" rx="6" ${st}/>`,
      boundary: `<rect x="40" y="150" width="120" height="22" rx="8" ${st}/><rect x="80" y="138" width="40" height="14" rx="4" ${gr}/>`,
      shotgun: `<rect x="24" y="110" width="152" height="22" rx="10" ${gr}/><rect x="150" y="108" width="34" height="26" rx="6" ${st}/>`,
      clip: `<rect x="80" y="80" width="40" height="50" rx="10" ${gr}/><rect x="86" y="128" width="28" height="30" rx="4" ${st}/><path d="M100 158 L100 210 L70 210" class="md-line"/>`
    };
    return `<svg viewBox="0 0 200 280" class="mic-draw" role="img" aria-label="Drawing of the microphone type">${shapes[shape] || shapes.stick}</svg>`;
  }

  function micPhoto(m, cls) {
    return m.photo ? `<figure class="${cls}"><img data-src="${esc(m.photo)}" alt="${esc(m.maker + " " + m.name)}">${m.credit ? `<figcaption>${esc(m.credit)}</figcaption>` : ""}</figure>` : `<div class="${cls} drawn">${micDrawing(m.shape)}<span class="small">Photo coming soon</span></div>`;
  }

  function micLibrary() {
    const M = window.MICS || [], L = ML();
    const uses = Object.keys(L.uses).filter(u => M.some(m => (m.uses || []).includes(u)));
    const guide = [["Kick drum", "kick"], ["Snare", "snare"], ["Toms", "toms"], ["Hi-hat", "hihat"], ["Drum overheads", "overheads"], ["Electric guitar amp", "guitar-amp"], ["Bass", "bass"], ["Acoustic guitar", "acoustic-guitar"], ["Studio vocals", "vocals"], ["Live vocals", "live"], ["Piano", "piano"], ["Brass", "brass"], ["Speech / podcast", "speech"], ["Film dialogue", "film"]];
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], ["#/studio", "Studio"], [null, "Microphones"]])}
  <h1>Microphone library</h1>
  <p class="lead">Classic and everyday studio microphones: how they work, how they sound and what to use them for. Open a mic for its polar pattern, frequency response and tips. For the theory, see the <a href="#/topic/microphones">Microphones</a> topic.</p>
  <div class="mic-filters">
    <input type="search" class="mic-search" placeholder="Search, e.g. SM57 or vocals" aria-label="Search microphones">
    <div class="chips" role="group" aria-label="Type">${["all", "dynamic", "condenser", "ribbon"].map(t => `<button class="chip ${t === "all" ? "on" : ""}" data-type="${t}">${t === "all" ? "All mics" : L.type[t]}</button>`).join("")}</div>
    <div class="chips" role="group" aria-label="Good for"><button class="chip on" data-use="all">Any use</button>${uses.map(u => `<button class="chip" data-use="${u}">${esc(L.uses[u])}</button>`).join("")}</div>
  </div>
  <div class="mic-grid">${M.map(m => `
    <a class="mic-card" href="#/mic/${m.id}" data-type="${m.type}" data-uses="${(m.uses || []).join(" ")}" data-text="${esc((m.maker + " " + m.name + " " + (m.good || []).join(" ")).toLowerCase())}">
      ${micPhoto(m, "mic-thumb")}
      <div class="mic-card-body"><strong>${esc(m.maker)} ${esc(m.name)}</strong>
      <span class="mic-tags"><span class="pill t-${m.type}">${L.type[m.type]}${m.size ? " · " + esc(m.size) : ""}</span><span class="pill">${esc(L.pattern[m.patterns[0]] || m.patterns[0])}${m.patterns.length > 1 ? " +" + (m.patterns.length - 1) : ""}</span></span>
      <span class="small">${esc((m.good || []).slice(0, 3).join(" · "))}</span></div>
    </a>`).join("")}</div>
  <p class="mic-none small" hidden>No microphones match. Try another filter.</p>

  <h2 style="margin-top:40px">Which mic for…?</h2>
  <p class="small">Starting points, not rules: the right choice also depends on the style, the room and what else is in the mix.</p>
  <div class="table-wrap"><table class="data"><thead><tr><th>Source</th><th>Common choices</th></tr></thead><tbody>
  ${guide.map(([lab, u]) => { const list = M.filter(m => (m.uses || []).includes(u)); return list.length ? `<tr><td>${lab}</td><td>${list.map(m => `<a href="#/mic/${m.id}">${esc(m.maker)} ${esc(m.name)}</a>`).join(", ")}</td></tr>` : ""; }).join("")}
  </tbody></table></div>
</div>`;
    const after = () => {
      let type = "all", use = "all";
      const apply = () => {
        const q = main.querySelector(".mic-search").value.trim().toLowerCase(); let n = 0;
        main.querySelectorAll(".mic-card").forEach(c => { const ok = (type === "all" || c.dataset.type === type) && (use === "all" || c.dataset.uses.split(" ").includes(use)) && (!q || c.dataset.text.includes(q)); c.hidden = !ok; if (ok) n++; });
        main.querySelector(".mic-none").hidden = n > 0;
      };
      main.querySelectorAll("[data-type].chip").forEach(b => b.onclick = () => { type = b.dataset.type; main.querySelectorAll("[data-type].chip").forEach(x => x.classList.toggle("on", x === b)); apply(); });
      main.querySelectorAll("[data-use]").forEach(b => b.onclick = () => { use = b.dataset.use; main.querySelectorAll("[data-use]").forEach(x => x.classList.toggle("on", x === b)); apply(); });
      main.querySelector(".mic-search").oninput = apply;
      wireTopic({});
    };
    return { nav: "studio", html, after };
  }

  function micPage(id) {
    const M = window.MICS || [], L = ML(), m = M.find(x => x.id === id);
    if (!m) return { html: notFound() };
    const facts = [["Type", L.type[m.type] + (m.size ? ` (${m.size})` : "")], ["Polar pattern", m.patterns.map(p => L.pattern[p] || p).join(", ")], ["Phantom power", m.phantom ? "Needed (+48 V)" : (m.type === "ribbon" ? "Not needed (passive ribbon)" : (m.shape === "ldc" ? "Not used (own power supply)" : "Not needed"))], ["Frequency range", m.range], ["Maximum SPL", m.spl], ["Introduced", m.year]].filter(([, v]) => v);
    const i = M.indexOf(m), prev = M[(i - 1 + M.length) % M.length], next = M[(i + 1) % M.length];
    const overlap = x => (x.uses || []).filter(u => (m.uses || []).includes(u)).length + (x.type === m.type ? 0.5 : 0);
    const similar = M.filter(x => x !== m && overlap(x) >= 1).sort((a, b) => overlap(b) - overlap(a)).slice(0, 4);
    const html = `
<div class="wrap">
  ${crumbs([["#/", "Home"], ["#/studio", "Studio"], ["#/mics", "Microphones"], [null, m.maker + " " + m.name]])}
  <div class="mic-head">
    ${micPhoto(m, "mic-photo")}
    <div>
      <p class="mic-maker">${esc(m.maker)}</p>
      <h1>${esc(m.name)}</h1>
      <p class="lead">${esc(m.character)}</p>
      <div class="table-wrap"><table class="data mic-facts"><tbody>${facts.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table></div>
      ${m.switches && m.switches.length ? `<h3>Switches and features</h3><ul>${m.switches.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    </div>
  </div>

  <div class="mic-graphs">
    <div class="mic-graph"><h2>Polar pattern</h2>
      <div class="polar-row">${m.patterns.map(p => `<figure>${polarSVG(p)}<figcaption>${esc(L.pattern[p] || p)}</figcaption></figure>`).join("")}</div>
      <p class="small">0° is the front of the microphone. Rings show how many dB quieter sound is from each direction.${m.patterns.includes("lobar") ? " A shotgun's pattern narrows at high frequencies; this shows the general shape." : ""}</p>
    </div>
    <div class="mic-graph"><h2>Frequency response</h2>
      ${freqSVG(m.curve)}
      <p class="small">Simplified from the manufacturer's published graph to show the shape (boosts, dips and roll-off), not exact values. Close to the source, directional mics also gain bass (proximity effect).</p>
    </div>
  </div>

  <div class="two-col mic-uses">
    <div class="callout good"><strong>Good for</strong><ul>${m.good.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="callout"><strong>Less suited to</strong><ul>${m.notGood.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
  </div>
  ${m.famous && m.famous.length ? `<h2>Where you'll hear it</h2><ul>${m.famous.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
  ${m.tip ? `<div class="callout"><strong>Tip:</strong> ${esc(m.tip)}</div>` : ""}
  <h2>In the exam</h2>
  <p>To evaluate a microphone for a job, link each feature to the source: the <strong>type</strong> (sensitivity, SPL handling, transient response), the <strong>polar pattern</strong> (what it picks up and rejects, spill) and the <strong>frequency response</strong> (which parts of the source it boosts or loses). Then make a judgement. For how to plan longer answers, see <a href="#/exam/c4-skills">C4 exam skills</a>.</p>
  ${similar.length ? `<h2>Also used for similar jobs</h2><p>${similar.map(x => `<a class="pill" href="#/mic/${x.id}">${esc(x.maker)} ${esc(x.name)}</a>`).join(" ")}</p>` : ""}
  <div data-mentions="#/mic/${m.id}"></div>
  <p class="mic-nav"><a href="#/mic/${prev.id}">← ${esc(prev.maker)} ${esc(prev.name)}</a><a href="#/mics">All microphones</a><a href="#/mic/${next.id}">${esc(next.maker)} ${esc(next.name)} →</a></p>
</div>`;
    return { nav: "studio", html, after: () => wireTopic({}) };
  }

  /* ==========================================================
     TEACHER DASHBOARD  (#/teacher, not linked in the menu)
     Needs the teacher key. Names are kept only in this
     browser: the server stores codes, never names.
     ========================================================== */
  function teacherPage() {
    const C = window.MT_TRACK || {};
    const head = `${crumbs([["#/", "Home"], [null, "Teacher dashboard"]])}<h1>Teacher dashboard</h1>`;
    if (!C.endpoint) return { html: `<div class="wrap narrow">${head}<div class="soon-box"><p style="margin:0">Progress tracking is not switched on yet. Add the tracker address to <code>content/tracking.js</code> (see <code>tracker/DEPLOY.md</code>).</p></div></div>` };
    const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
    let names = {}; try { names = JSON.parse(get("mt-names") || "{}"); } catch (e) { }
    const nameOf = c => names[c] || c;
    const html = `<div class="wrap">${head}
  <form class="dash-key" ${get("mt-teacher") ? "hidden" : ""}><label>Teacher key <input type="password" autocomplete="off"></label> <button class="btn">Open dashboard</button> <span class="small dash-err"></span></form>
  <div class="dash" hidden>
    <div class="dash-tabs" role="tablist">
      <button class="chip on" data-tab="class">Class</button><button class="chip" data-tab="student">Students</button><button class="chip" data-tab="codes">Codes &amp; names</button>
      <span class="small dash-upd"></span> <button class="btn ghost dash-refresh">Refresh</button> <button class="btn ghost dash-out">Sign out</button>
    </div>
    <div class="dash-body"></div>
  </div></div>`;
    const after = () => {
      const $ = q => main.querySelector(q);
      const api = async (path, opt = {}) => {
        const r = await fetch(C.endpoint + path, Object.assign({}, opt, { headers: Object.assign({ "Authorization": "Bearer " + get("mt-teacher") }, opt.body ? { "Content-Type": "application/json" } : {}) }));
        if (r.status === 401) throw new Error("key");
        return r.json();
      };
      // Question bank lookup: ids → text, cards per page
      const sources = practiceSources();
      const qText = {}, cardCount = {}, title = {};
      sources.forEach(s => { title[s.key] = s.title; s.questions.forEach(q => qText[q.id] = q.q); cardCount[s.key] = s.cards.length; });
      S.examPages.forEach(e => title["exam/" + e.id] = e.title);
      const tOf = k => title[k] || k;
      const mins = s => s >= 60 ? Math.round(s / 60) + " min" : (s ? s + " s" : "–");
      const ago = ts => { if (!ts) return "never"; const d = (Date.now() - ts) / 864e5; return d < 1 ? "today" : d < 2 ? "yesterday" : Math.floor(d) + " days ago"; };
      const pct = (a, b) => b ? Math.round(100 * a / b) + "%" : "–";
      const bar = (v, max, cls = "") => `<span class="dbar ${cls}"><i style="width:${max ? Math.min(100, 100 * v / max) : 0}%"></i></span>`;
      let data = null, codes = [], tab = "class", pick = null;

      function byStudent() {
        const st = {};
        const S0 = c => st[c] = st[c] || { code: c, read: {}, quiz: {}, items: [], cards: {}, days: {}, last: 0 };
        codes.forEach(c => S0(c.code));
        data.read.forEach(r => { const x = S0(r.code); x.read[r.page] = r; x.last = Math.max(x.last, r.last); });
        data.quiz.forEach(r => { const x = S0(r.code); const q = x.quiz[r.page] = x.quiz[r.page] || { good: 0, n: 0 }; q.good += r.good; q.n += r.n; x.items.push(r); x.last = Math.max(x.last, r.last); });
        data.cards.forEach(r => { const x = S0(r.code); const c = x.cards[r.page] = x.cards[r.page] || { seen: 0, known: 0 }; c.seen++; if (r.box >= 4) c.known++; x.last = Math.max(x.last, r.last); });
        data.days.forEach(r => { S0(r.code).days[r.day] = r; });
        return Object.values(st).sort((a, b) => nameOf(a.code).localeCompare(nameOf(b.code)));
      }
      const dayKeys = n => { const out = []; for (let k = n - 1; k >= 0; k--) { const d = new Date(Date.now() + 8 * 36e5 - k * 864e5); out.push(d.toISOString().slice(0, 10)); } return out; };
      const lastN = (x, n) => dayKeys(n).reduce((a, d) => { const r = x.days[d]; if (r) { a.secs += r.secs; a.qs += r.qs; a.cs += r.cs; a.days++; } return a; }, { secs: 0, qs: 0, cs: 0, days: 0 });
      const spark = x => `<span class="spark">${dayKeys(28).map(d => { const r = x.days[d]; const v = r ? r.secs / 60 + r.qs * 0.5 + r.cs * 0.25 : 0; return `<i title="${d}: ${r ? mins(r.secs) + ", " + r.qs + " quiz, " + r.cs + " cards" : "nothing"}" style="height:${v ? Math.min(100, 12 + v * 4) : 4}%" class="${v ? "on" : ""}"></i>`; }).join("")}</span>`;

      function drawClass() {
        const list = byStudent();
        if (!list.length) return `<p>No student codes yet. Create them in <strong>Codes &amp; names</strong>.</p>`;
        return `<p class="small">Last 28 days of activity. Taller bars = more reading, quiz answers and flashcards that day.</p>
<div class="dash-scroll"><table class="dtable"><thead><tr><th>Student</th><th>Last active</th><th>Last 28 days</th><th>Active days (7)</th><th>Reading (7 days)</th><th>Quiz answers (7)</th><th>Quiz score (all)</th><th>Cards (7)</th><th>Pages opened</th></tr></thead><tbody>
${list.map(x => { const w = lastN(x, 7); const qa = Object.values(x.quiz).reduce((a, q) => [a[0] + q.good, a[1] + q.n], [0, 0]);
  return `<tr><td><a href="#/teacher" data-stu="${esc(x.code)}">${esc(nameOf(x.code))}</a></td><td>${ago(x.last)}</td><td>${spark(x)}</td><td>${w.days}</td><td>${mins(w.secs)}</td><td>${w.qs}</td><td>${pct(qa[0], qa[1])} <span class="small">(${qa[1]})</span></td><td>${w.cs}</td><td>${Object.keys(x.read).length}</td></tr>`; }).join("")}
</tbody></table></div>
${drawHardest(list)}`;
      }
      function drawHardest(list) {
        const agg = {};
        list.forEach(x => x.items.forEach(r => { if (r.item.startsWith("gen:")) return; const a = agg[r.item] = agg[r.item] || { page: r.page, wrong: 0, n: 0, who: new Set() }; a.wrong += r.n - r.good; a.n += r.n; if (r.n > r.good) a.who.add(nameOf(x.code)); }));
        const top = Object.entries(agg).filter(([, a]) => a.wrong).sort((a, b) => b[1].wrong - a[1].wrong).slice(0, 15);
        if (!top.length) return "";
        return `<h2>Most-missed questions (whole class)</h2><ol class="dash-miss">${top.map(([id, a]) => `<li><strong>${esc(qText[id] || "(question no longer in the bank)")}</strong><br><span class="small">${esc(tOf(a.page))} · wrong ${a.wrong} of ${a.n} · ${esc([...a.who].join(", "))}</span></li>`).join("")}</ol>`;
      }
      function drawStudent() {
        const list = byStudent();
        if (!list.length) return `<p>No students yet.</p>`;
        const x = list.find(s => s.code === pick) || list[0]; pick = x.code;
        const pages = new Set([...Object.keys(x.read), ...Object.keys(x.quiz), ...Object.keys(x.cards)]);
        const order = [...S.topics.map(t => "topic/" + t.id), ...histItems().map(e => "history/" + e.id), ...S.genres.map(g => "genre/" + g.id), ...S.examPages.map(e => "exam/" + e.id)];
        const rows = [...pages].sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
        const maxRead = Math.max(1, ...Object.values(x.read).map(r => r.secs));
        const missed = x.items.filter(r => r.n > r.good && !r.item.startsWith("gen:")).sort((a, b) => (b.n - b.good) - (a.n - a.good)).slice(0, 12);
        const w = lastN(x, 7), m = lastN(x, 28);
        return `<div class="dash-pick">${list.map(s => `<button class="chip ${s.code === x.code ? "on" : ""}" data-stu="${esc(s.code)}">${esc(nameOf(s.code))}</button>`).join("")}</div>
<h2>${esc(nameOf(x.code))} <span class="small">(${esc(x.code)})</span></h2>
<p>Last active <strong>${ago(x.last)}</strong>. Last 7 days: ${w.days} active days, ${mins(w.secs)} reading, ${w.qs} quiz answers, ${w.cs} flashcards. Last 28 days: ${m.days} active days, ${mins(m.secs)} reading.</p>
<p>${spark(x)}</p>
${rows.length ? `<div class="dash-scroll"><table class="dtable"><thead><tr><th>Page</th><th>Reading time</th><th>Scrolled to</th><th>Visits</th><th>Quiz</th><th>Flashcards known</th></tr></thead><tbody>
${rows.map(k => { const r = x.read[k], q = x.quiz[k], c = x.cards[k];
  return `<tr><td><a href="#/${esc(k)}">${esc(tOf(k))}</a></td><td>${r ? bar(r.secs, maxRead) + " " + mins(r.secs) : "–"}</td><td>${r ? r.depth + "%" : "–"}</td><td>${r ? r.visits : "–"}</td>
<td>${q ? bar(q.good, q.n, q.good / q.n >= .7 ? "good" : q.good / q.n >= .5 ? "mid" : "low") + " " + pct(q.good, q.n) + ` <span class="small">(${q.n})</span>` : "–"}</td>
<td>${c ? `${c.known} of ${cardCount[k] || c.seen} <span class="small">(${c.seen} tried)</span>` : "–"}</td></tr>`; }).join("")}
</tbody></table></div>` : "<p>No activity yet.</p>"}
${missed.length ? `<h3>Questions ${esc(nameOf(x.code))} gets wrong</h3><ol class="dash-miss">${missed.map(r => `<li><strong>${esc(qText[r.item] || "(question no longer in the bank)")}</strong><br><span class="small">${esc(tOf(r.page))} · wrong ${r.n - r.good} of ${r.n}</span></li>`).join("")}</ol>` : ""}
<p class="small">Reading time counts only while the page is open and the student is active (scrolling, clicking or typing in the last 90 seconds). It shows effort, not understanding: use the quiz scores for that.</p>`;
      }
      function drawCodes() {
        return `<p>Codes appear here once the student has used the site. Type a name next to each code. Names stay in this browser only: the server stores codes, never names.</p>
<div class="dash-scroll"><table class="dtable"><thead><tr><th>Code</th><th>Name (only on this computer)</th><th></th></tr></thead><tbody>
${codes.map(c => `<tr><td><code>${esc(c.code)}</code></td><td><input class="dash-name" data-code="${esc(c.code)}" value="${esc(names[c.code] || "")}" placeholder="Student name"></td><td><button class="btn ghost dash-del" data-code="${esc(c.code)}">Delete data</button></td></tr>`).join("") || `<tr><td colspan="3">No student has used the site yet.</td></tr>`}
</tbody></table></div>
<p class="small">Codes that can sign in are set in <code>build/codes.txt</code>. To add or remove a student, change that list and rebuild the site. "Delete data" removes all of that student's progress from the server.</p>`;
      }
      function draw() {
        main.querySelectorAll(".dash-tabs [data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
        $(".dash-body").innerHTML = tab === "class" ? drawClass() : tab === "student" ? drawStudent() : drawCodes();
        main.querySelectorAll("[data-stu]").forEach(a => a.onclick = e => { e.preventDefault(); pick = a.dataset.stu; tab = "student"; draw(); });
        main.querySelectorAll(".dash-name").forEach(i => i.onchange = () => { const v = i.value.trim(); if (v) names[i.dataset.code] = v; else delete names[i.dataset.code]; set("mt-names", JSON.stringify(names)); });
        main.querySelectorAll(".dash-del").forEach(b => b.onclick = async () => {
          if (!confirm(`Delete ${nameOf(b.dataset.code)} (${b.dataset.code}) and all their progress data? This cannot be undone.`)) return;
          await api("/api/t/codes?code=" + encodeURIComponent(b.dataset.code), { method: "DELETE" }); delete names[b.dataset.code]; set("mt-names", JSON.stringify(names)); load();
        });
      }
      async function load() {
        $(".dash-upd").textContent = "Loading…";
        try {
          const [sum, cl] = await Promise.all([api("/api/t/summary"), api("/api/t/codes")]);
          data = sum; codes = cl.codes || [];
          $(".dash-key").hidden = true; $(".dash").hidden = false;
          $(".dash-upd").textContent = "Updated " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          draw();
        } catch (e) {
          if (e.message === "key") { try { localStorage.removeItem("mt-teacher"); } catch (x) { } $(".dash").hidden = true; $(".dash-key").hidden = false; $(".dash-err").textContent = "That key was not accepted."; }
          else $(".dash-upd").textContent = "Could not reach the tracker. Check your connection.";
        }
      }
      $(".dash-key").onsubmit = e => { e.preventDefault(); set("mt-teacher", $(".dash-key input").value.trim()); load(); };
      main.querySelectorAll(".dash-tabs [data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
      $(".dash-refresh").onclick = load;
      $(".dash-out").onclick = () => { try { localStorage.removeItem("mt-teacher"); } catch (x) { } router(); };
      if (get("mt-teacher")) { $(".dash").hidden = false; load(); }
    };
    return { html, after };
  }

  /* ==========================================================
     PROGRESS TRACKING (optional)
     Turned on when content/tracking.js sets an endpoint.
     Students sign in with their own code (see build/gate.js),
     so every event is linked to that code (never a name):
       read  – active seconds and scroll depth on each page
       q     – each quiz answer (right / wrong)
       c     – each flashcard rating and the card's new level
     Codes starting "t-" (teacher) are not tracked.
     Events are queued in this browser and sent in batches.
     ========================================================== */
  const TRK = (() => {
    const C = window.MT_TRACK || {};
    const code = String(window.MT_STUDENT || "");
    const on = !!(C.endpoint && C.key && code && !code.startsWith("t-"));
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
    let queue = []; try { queue = JSON.parse(ls.get("mt-track-q") || "[]").filter(e => e.u === code); } catch (e) { }
    let busy = false, cur = null, lastAct = Date.now();
    const save = () => ls.set("mt-track-q", JSON.stringify(queue.slice(-5000)));
    const push = e => { if (!on) return; e.ts = Date.now(); e.u = code; queue.push(e); save(); if (queue.length >= 25) flush(); };
    async function flush(beacon) {
      if (!on || busy || !queue.length) return;
      const n = Math.min(queue.length, 200), body = JSON.stringify({ key: C.key, code, events: queue.slice(0, n) });
      const url = C.endpoint + "/api/events";
      if (beacon && navigator.sendBeacon) { if (navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }))) { queue = queue.slice(n); save(); } return; }
      busy = true;
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body, keepalive: body.length < 60000 });
        if (r.ok) { queue = queue.slice(n); save(); }
      } catch (e) { /* offline: keep the queue and try later */ }
      busy = false;
    }
    const depth = () => { const h = document.documentElement, max = h.scrollHeight - innerHeight; return max <= 0 ? 100 : Math.min(100, Math.round(100 * scrollY / max)); };
    const endRead = () => { if (cur && cur.secs >= 5) { push({ t: "read", p: cur.p, s: cur.secs, d: cur.depth }); cur.secs = 0; } };
    if (on) {
      ["scroll", "mousemove", "keydown", "touchstart", "click"].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); if (cur) cur.depth = Math.max(cur.depth, depth()); }, { passive: true }));
      setInterval(() => { if (cur && document.visibilityState === "visible" && Date.now() - lastAct < 90000) cur.secs += 5; }, 5000);
      setInterval(() => flush(), 30000);
      addEventListener("online", () => flush());
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { endRead(); flush(true); } });
      addEventListener("pagehide", () => { endRead(); flush(true); });
      flush();
    }
    function page(path) {
      endRead(); cur = null;
      const p = path.replace(/^\//, "");
      if (on && /^(topic|history|genre|exam)\/[\w-]+$/.test(p)) { cur = { p, secs: 0, depth: 0 }; setTimeout(() => { if (cur) cur.depth = Math.max(cur.depth, depth()); }, 800); }
    }
    // Footer: who is signed in, and a sign-out link
    (function footer() {
      const f = document.querySelector(".foot-inner") || document.querySelector(".foot"); if (!f || !code) return;
      const s = document.createElement("p"); s.className = "small";
      s.innerHTML = `Signed in as <strong>${esc(code)}</strong> · <a href="#" id="signout">Sign out</a>`;
      f.appendChild(s);
      s.querySelector("#signout").onclick = e => { e.preventDefault(); endRead(); flush(true); if (window.MT_SIGNOUT) window.MT_SIGNOUT(); };
    })();
    return {
      on, page, flush,
      quiz: (p, id, ok) => push({ t: "q", p, i: id, ok: ok ? 1 : 0 }),
      card: (p, id, ok, b) => push({ t: "c", p, i: id, ok: ok ? 1 : 0, b })
    };
  })();

  /* ---------------- START ---------------- */
  document.querySelector(".menu-btn").addEventListener("click", e => {
    const n = document.getElementById("nav"); n.classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", n.classList.contains("open"));
  });
  window.addEventListener("hashchange", router);
  router();
})();
