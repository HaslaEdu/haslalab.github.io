/* HaslaLab: things that make the site quicker to get around.
   - the home page: "continue" with the sims last opened on this device (sim/simfull.js keeps that list);
   - search from anywhere (Ctrl+K, ⌘K or /): competitions, years, experiments, theory papers and the main pages, and
     the words handed on to the archive's full-text search of contest and textbook problems;
   - on a year's page, the experiments opened before on this device are marked "done", with a filter;
   - on phones, a bar at the bottom of the screen holds Home, Practice, Learn, Olympiad and Me.
   index.html's render() calls HL_UX.afterRender(first, second) after every page it draws. */
(() => {
  const L = () => (typeof lang === "string" && lang === "en") ? "en" : "ko";
  const TX = {
    ko: { exp: "실험하기", expB: "가상 실험대 열기", expS: n => `대회·연도별 실험 ${n}개`, thy: "기출 풀기", thyB: "대회·연도별 이론", thyS: "문제지·해설·답안지, 실전 모드",
          mon: "월별문제", monB: "이번 달 문제", monS: "매달 새 문제 · 랭킹", ai: "AI에게 묻기", aiB: "AI 하늘", aiS: "개념·풀이·사이트 사용법",
          cont: "이어서 하기", contGo: "이어서 →", last: "마지막으로 연 실험", also: "최근", search: "검색", ph: "대회, 연도, 실험, 이론 문제, 메뉴 검색…",
          none: q => `"${q}"에 맞는 결과가 없습니다. 대회 이름(IPhO)이나 연도(2017)로 찾아보세요.`, nav: "↑↓ 이동", open: "Enter 열기", esc: "Esc 닫기",
          kind: { comp: "대회", year: "연도", exp: "실험", thy: "이론", page: "메뉴", recent: "최근", text: "본문", ps: "문제", sug: "추천", unit: "단원" },
          done: "해 봄", all: "전체", todo: "안 해 본 것만", ago: t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`; },
          pages: [["홈", "#/"], ["문제 · 레이팅별 기출", "#/problems"], ["아카이브 · 대회 목록", "#/comps"], ["학습", "#/learn"], ["오늘의 문제", "#/learn/practice"], ["로드맵", "#/learn/roadmap"], ["강좌", "#/learn/courses"], ["시뮬레이션", "#/learn/lab"], ["개념 노트", "#/learn/guide"], ["워크샵", "#/workshop"], ["문제 제작", "#/workshop/make"], ["문제 직접 쓰기", "#/workshop/make?tab=write"], ["작품 공유", "#/workshop/share"], ["그림 제작", "#/workshop/draw"], ["시뮬레이션 제작", "#/workshop/create"], ["작품 공유", "#/workshop/share"], ["보관함", "#/workshop/storage"], ["문제 검색", "#/learn/physics/search"], ["문제 제작소", "#/learn/physics/studio"],
                  ["월별문제", "#/monthly"], ["랭킹", "#/rank"], ["커뮤니티", "#/community"], ["소개", "#/about"], ["로그인", "#/login"], ["내 정보", "#/me"]] },
    en: { exp: "Experiments", expB: "Open a virtual bench", expS: n => `${n} experiments by competition and year`, thy: "Past papers", thyB: "Theory by competition", thyS: "Papers, solutions, answer sheets, exam mode",
          mon: "Monthly problem", monB: "This month's problem", monS: "A new problem each month · ranking", ai: "Ask the AI", aiB: "Haneul AI", aiS: "Concepts, solutions, using the site",
          cont: "Continue", contGo: "Continue →", last: "Last opened", also: "Recent", search: "Search", ph: "Search competitions, years, experiments, theory, pages…",
          none: q => `Nothing matches "${q}". Try a competition (IPhO) or a year (2017).`, nav: "↑↓ move", open: "Enter open", esc: "Esc close",
          kind: { comp: "Comp", year: "Year", exp: "Exp", thy: "Theory", page: "Page", recent: "Recent", text: "Text", ps: "Problem", sug: "Try", unit: "Unit" },
          done: "Done", all: "All", todo: "Not tried yet", ago: t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; },
          pages: [["Home", "#/"], ["Problems · rated past papers", "#/problems"], ["Archive · competitions", "#/comps"], ["Learn", "#/learn"], ["Today's problems", "#/learn/practice"], ["Roadmap", "#/learn/roadmap"], ["Courses", "#/learn/courses"], ["Simulations", "#/learn/lab"], ["Concept notes", "#/learn/guide"], ["Workshop", "#/workshop"], ["Problems", "#/workshop/make"], ["Write a problem", "#/workshop/make?tab=write"], ["Showcase", "#/workshop/share"], ["Figures", "#/workshop/draw"], ["Simulation maker", "#/workshop/create"], ["Showcase", "#/workshop/share"], ["Storage", "#/workshop/storage"], ["Search problems", "#/learn/physics/search"], ["Problem Studio", "#/learn/physics/studio"],
                  ["Monthly problem", "#/monthly"], ["Ranking", "#/rank"], ["Community", "#/community"], ["About", "#/about"], ["Sign in", "#/login"], ["My page", "#/me"]] }
  };
  const T = () => TX[L()];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const recent = () => { try { const v = JSON.parse(localStorage.getItem("hl-recent-sims") || "[]"); return Array.isArray(v) ? v.filter(r => r && r.file && /^[\w.-]+\.html$/.test(r.file)) : []; } catch (e) { return []; } };
  const simHref = file => `sim/${file}?lang=${L()}`;
  const hasData = () => typeof DATA === "object" && DATA;
  const shown = k => typeof compShown !== "function" || compShown(k);

  /* ── the home page ── */
  function home() {
    /* only what no other part of the site offers: the sims this device opened last (the menu, the hero buttons
       and the floating AI button already cover the rest) */
    const cover = document.querySelector(".hl-home-cover"); if (!cover || document.querySelector(".hlx-home")) return;
    const r = recent(); if (!r.length) return;
    const t = T(), [a, ...more] = r, wrap = document.createElement("div"); wrap.className = "hlx-home";
    wrap.innerHTML = `<div class="hlx-cont"><div class="m"><b>${t.cont} · ${esc(a.title)}</b><span>${t.last} · ${t.ago(a.t)}</span></div>
      ${more.length ? `<div class="more"><span>${t.also}</span>${more.slice(0, 2).map(x => `<a href="${simHref(x.file)}">${esc(x.title.split(/[—·]/)[0].trim())}</a>`).join("")}</div>` : ""}
      <a class="go" href="${simHref(a.file)}">${t.contGo}</a></div>`;
    cover.after(wrap);
  }

  /* ── a year's page: what was opened before ── */
  function year() {
    const cards = [...document.querySelectorAll("#view article.prob")]; if (!cards.length) return;
    const seen = new Map(recent().map(r => [r.file, r.t])), t = T(); let any = false;
    for (const c of cards) {
      const a = c.querySelector('a[href^="sim/"]'); if (!a) continue;
      const file = a.getAttribute("href").split("?")[0].replace(/^sim\//, ""), at = seen.get(file);
      c.dataset.hlxDone = at ? "1" : "0";
      if (at && !c.querySelector(".hlx-done")) { any = true; const top = c.querySelector(".top .tr") || c.querySelector(".top");
        top.insertAdjacentHTML("afterbegin", `<span class="hlx-done" title="${t.ago(at)}">✓ ${t.done}</span>`); }
    }
    const grid = cards[0].parentElement;
    if (any && !grid.previousElementSibling?.classList.contains("hlx-filter")) {
      const f = document.createElement("div"); f.className = "hlx-filter"; f.setAttribute("role", "group");
      f.innerHTML = `<button type="button" aria-pressed="true" data-f="all">${t.all}</button><button type="button" aria-pressed="false" data-f="todo">${t.todo}</button>`;
      f.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
        f.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
        for (const c of cards) c.hidden = b.dataset.f === "todo" && c.dataset.hlxDone === "1"; });
      grid.before(f);
    }
  }

  /* ── search from anywhere ── */
  let index = null, indexLang = "";
  function buildIndex() {
    const t = T(), lg = L(), out = [];
    for (const [name, href] of t.pages) out.push({ k: "page", label: name, href, hay: name });
    if (hasData()) for (const [key, c] of Object.entries(DATA)) {
      if (!shown(key)) continue;
      const full = (c.full && (c.full[lg] || c.full.ko)) || "";
      out.push({ k: "comp", label: `${c.abbr} · ${full}`, href: `#/${key}`, hay: `${c.abbr} ${full} ${c.full ? c.full.en : ""}` });
      for (const y of c.years) {
        const host = y.host ? (y.host[lg] || y.host.ko || "") : "";
        out.push({ k: "year", label: `${c.abbr} ${y.y}${host ? " · " + host : ""}`, href: `#/${key}/${y.y}`, hay: `${c.abbr} ${y.y} ${host}` });
        for (const p of y.problems) {
          if (c.plain) continue;
          const title = p.title ? (p.title[lg] || p.title.ko || p.title.en || "") : "";
          out.push({ k: "exp", label: `${c.abbr} ${y.y} ${p.id || ""} · ${title}`, href: `#/${key}/${y.y}`, track: "exp", sim: p.files && p.files.sim,
            hay: `${c.abbr} ${y.y} ${p.id || ""} ${title} ${p.title ? (p.title.en || "") + " " + (p.title.ko || "") : ""} ${(p.tags || []).join(" ")} ${(p.tagsEn || []).join(" ")}` });
        }
        if (typeof thyOf === "function" && thyOf(key, y.y)) out.push({ k: "thy", label: `${c.abbr} ${y.y} · ${lg === "ko" ? "이론 문제" : "theory"}`, href: `#/${key}/${y.y}`, track: "thy", hay: `${c.abbr} ${y.y} 이론 theory` });
      }
    }
    /* theory papers load per competition when opened; the catalogue already says which competitions have them */
    const tk = (window.HL_CATALOGUE && window.HL_CATALOGUE.theoryKeys) || [];
    if (hasData()) for (const key of tk) if (DATA[key] && shown(key)) {
      const c = DATA[key], full = (c.full && (c.full[lg] || c.full.ko)) || "";
      out.push({ k: "thy", label: `${c.abbr} · ${lg === "ko" ? "이론 문제" : "theory papers"}`, href: `#/${key}`, track: "thy", hay: `${c.abbr} ${full} 이론 기출 theory papers` });
    }
    /* the Learn units (learn-path.js): each opens its practice */
    const LP = window.HL_LEARN_PATH;
    if (LP && Array.isArray(LP.AREAS)) for (const a of LP.AREAS) for (const st of a.subtopics || []) {
      const an = (a.name && (a.name[lg] || a.name.en)) || a.key, sn = (st.name && (st.name[lg] || st.name.en)) || st.key;
      out.push({ k: "unit", label: `${an} · ${sn}`, href: `#/learn/practice?unit=${a.key}/${st.key}`,
        hay: `${a.name ? a.name.ko + " " + a.name.en : ""} ${st.name ? st.name.ko + " " + st.name.en : ""} ${(st.kw || []).join(" ")}` });
    }
    /* the rated olympiad problems (problemset.js), once its list has loaded */
    const P = window.HL_PROBLEMSET, ps = P && P.items && P.items();
    if (ps) for (const p of ps) out.push({ k: "ps", label: `${p.title} · ${P.contestName(p.c)} ${p.y} · ${p.r}`, href: `#/problems?open=${encodeURIComponent(p.id)}`,
      hay: `${p.title} ${P.contestName(p.c)} ${p.y} ${p.code} ${p.tags.join(" ")} ${P.fieldName(p.field, true)} ${P.fieldName(p.field, false)}` });
    index = out; indexLang = lg;
  }
  /* which part of the site the search was opened from: the Olympiad section puts contests first, everywhere else
     the pages and the rated problems come first and contests last */
  function olySection() {
    const first = (location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "");
    return ["olympiad", "archive", "comps", "monthly", "weekly", "rank", "hpho", "lab"].includes(first) || (hasData() && !!DATA[first]);
  }
  /* suggested searches for an empty box, by section */
  function suggestions() {
    const ko = L() === "ko";
    return olySection() ? ["IPhO 2025", "APhO", "EuPhO", "Physics Cup", "NBPhO", ko ? "광학" : "optics"]
      : ko ? ["역학", "회로", "단진동", "열역학", "상대론", "광학"] : ["rigid body", "circuit", "oscillation", "thermodynamics", "relativity", "optics"];
  }
  const norm = s => String(s).toLowerCase().replace(/\s+/g, " ");
  function find(q) {
    if (!index || indexLang !== L()) buildIndex();
    const words = norm(q).trim().split(" ").filter(Boolean);
    if (!words.length) {
      const sug = suggestions().map(w => ({ k: "sug", label: w, fill: w }));
      const r = recent().slice(0, 3).map(x => ({ k: "recent", label: x.title, href: simHref(x.file), ext: true }));
      return sug.concat(r, index.filter(i => i.k === "page").slice(0, 5));
    }
    const oly = olySection();
    const order = oly ? { comp: 0, ps: 1, page: 2, exp: 3, thy: 4, year: 5, unit: 6 } : { page: 0, unit: 1, ps: 3, exp: 4, thy: 5, comp: 6, year: 7 }, hits = [];
    for (const it of index) {
      const h = norm(it.hay); let s = 0, ok = true;
      for (const w of words) { const at = h.indexOf(w); if (at < 0) { ok = false; break; } s += at === 0 ? 0 : at < 6 ? 1 : 2; }
      if (ok) hits.push([s * 10 + order[it.k], it]);
    }
    const q2 = encodeURIComponent(q.trim()), lg = L();
    const contest = { k: "text", label: lg === "ko" ? `대회 문제 본문에서 「${q.trim()}」 찾기` : `Find “${q.trim()}” in contest problems`, href: `#/archive/contests/phys?q=${q2}` },
      rated = { k: "text", label: lg === "ko" ? `레이팅별 문제에서 「${q.trim()}」 찾기` : `Find “${q.trim()}” in rated problems`, href: `#/problems?q=${q2}` },
      books = { k: "text", label: lg === "ko" ? `교재 문제 본문에서 「${q.trim()}」 찾기` : `Find “${q.trim()}” in textbook problems`, href: `#/archive/books/phys?q=${q2}` },
      practice = { k: "text", label: lg === "ko" ? `연습 문제에서 「${q.trim()}」 찾기` : `Find “${q.trim()}” in practice problems`, href: `#/learn/physics/search?q=${q2}` },
      members = { k: "text", label: lg === "ko" ? `작품 공유(회원 문제)에서 「${q.trim()}」 찾기` : `Find “${q.trim()}” in members' problems`, href: `#/workshop/share?type=set&q=${q2}` };
    return hits.sort((a, b) => a[0] - b[0]).slice(0, 7).map(h => h[1]).concat(oly ? [contest, rated, books, practice, members] : [rated, practice, members, books, contest]);
  }
  let pal = null, sel = 0, items = [];
  function go(it) {
    if (!it) return;
    if (it.fill) { pal.input.value = it.fill; sel = 0; paint(); pal.input.focus(); return; }
    close();
    if (it.ext) { location.href = it.href; return; }
    if (it.track) { try { localStorage.setItem("hlTrack", it.track); } catch (e) {} }
    if (location.hash === it.href) { if (it.track && typeof setTrack === "function") setTrack(it.track); } else location.hash = it.href;
  }
  function paint() {
    const t = T(), q = pal.input.value; items = find(q); if (sel >= items.length) sel = 0;
    pal.list.innerHTML = items.length ? items.map((it, n) => `<li role="option" id="hlx-o${n}" aria-selected="${n === sel}" data-n="${n}"><span class="k">${t.kind[it.k]}</span><span class="l">${esc(it.label)}</span>${it.sim ? '<span class="s">▶</span>' : ""}</li>`).join("")
      : `<li class="none">${esc(t.none(q))}</li>`;
    pal.input.setAttribute("aria-activedescendant", items.length ? "hlx-o" + sel : "");
    const on = pal.list.querySelector('[aria-selected="true"]'); if (on) on.scrollIntoView({ block: "nearest" });
  }
  function open() {
    if (pal) { pal.input.focus(); return; }
    index = null;                                        /* theory papers may have loaded since the last search */
    const P = window.HL_PROBLEMSET;
    if (P && !P.items()) P.load().then(() => { index = null; if (pal) paint(); }, () => {});
    const t = T(), dim = document.createElement("div"); dim.className = "hlx-dim";
    dim.innerHTML = `<div class="hlx-pal" role="dialog" aria-modal="true" aria-label="${t.search}"><input type="search" id="hlxQ" placeholder="${esc(t.ph)}" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="hlxList"><ul id="hlxList" role="listbox"></ul><div class="f"><span>${t.nav}</span><span>${t.open}</span><span>${t.esc}</span></div></div>`;
    document.body.append(dim);
    pal = { dim, input: dim.querySelector("input"), list: dim.querySelector("ul"), back: document.activeElement };
    sel = 0; paint(); pal.input.focus();
    pal.input.addEventListener("input", () => { sel = 0; paint(); });
    pal.input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") { sel = Math.min(sel + 1, items.length - 1); paint(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); paint(); e.preventDefault(); }
      else if (e.key === "Enter") { go(items[sel]); e.preventDefault(); }
      else if (e.key === "Escape") { close(); e.preventDefault(); } });
    pal.list.addEventListener("click", e => { const li = e.target.closest("li[data-n]"); if (li) go(items[+li.dataset.n]); });
    dim.addEventListener("mousedown", e => { if (e.target === dim) close(); });
  }
  function close() { if (!pal) return; const back = pal.back; pal.dim.remove(); pal = null; if (back && back.focus) back.focus(); }
  /* next to search on a tablet or a computer: the rankings and the achievements (the phone has them under 나) */
  function rankButton() {
    const tools = document.getElementById("hdTools"), search = document.getElementById("hlxSearch"); if (!tools || !search) return;
    let w = document.getElementById("hlxRank");
    const ko = (document.documentElement.lang || "ko").startsWith("ko");
    const items = [["#/rating", ko ? "레이팅 순위" : "Rating ranking"], ["#/ranking", ko ? "리그 순위" : "League ranking"], ["#/achievements", ko ? "업적 모음" : "Achievements"]];
    if (!w) {
      w = document.createElement("div"); w.id = "hlxRank"; search.after(w);
      w.addEventListener("click", e => {
        const b = e.target.closest("button"); if (b) { const m = w.querySelector("[role=menu]"), on = m.hidden; m.hidden = !on; b.setAttribute("aria-expanded", String(on)); return; }
        if (e.target.closest("a")) { w.querySelector("[role=menu]").hidden = true; w.querySelector("button").setAttribute("aria-expanded", "false"); }
      });
      document.addEventListener("click", e => { if (!w.contains(e.target)) { const m = w.querySelector("[role=menu]"); if (m && !m.hidden) { m.hidden = true; w.querySelector("button").setAttribute("aria-expanded", "false"); } } });
      document.addEventListener("keydown", e => { if (e.key === "Escape") { const m = w.querySelector("[role=menu]"); if (m && !m.hidden) { m.hidden = true; w.querySelector("button").focus(); } } });
    }
    const label = ko ? "랭킹·업적" : "Rankings";
    w.innerHTML = `<button type="button" aria-haspopup="true" aria-expanded="false" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/></svg><span class="t">${label}</span></button>
      <div role="menu" hidden>${items.map(([h, l]) => `<a role="menuitem" href="${h}">${l}</a>`).join("")}</div>`;
  }
  function searchButton() {
    const nav = document.getElementById("nav"); if (!nav) return;
    let b = document.getElementById("hlxSearch");
    /* first of the tools on the right of the header: search, language, account */
    if (!b) { b = document.createElement("button"); b.id = "hlxSearch"; b.type = "button"; b.addEventListener("click", open); const tools = document.getElementById("hdTools"); if (tools) tools.prepend(b); else nav.after(b); }
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || "");
    b.setAttribute("aria-label", T().search);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><span class="t">${T().search}</span><span class="kb">${mac ? "⌘" : "Ctrl"} K</span>`;
  }
  addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") || document.activeElement?.isContentEditable;
    if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pal ? close() : open(); }
    else if (e.key === "/" && !typing && !pal) { e.preventDefault(); open(); }
  });

  /* ── phones: the main menu as a bar at the bottom ── */
  const ICONS = { "#/learn/practice": '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', "#/me": '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/>', "#/": '<path d="M4 11l8-6.5 8 6.5"/><path d="M6.5 9.5V19h11V9.5"/><path d="M10 19v-5h4v5"/>', "#/olympiad": '<circle cx="12" cy="14.5" r="5"/><path d="M8.5 4l2.5 5.5M15.5 4L13 9.5M12 12.5v4"/>', "#/comps": '<rect x="4.5" y="4" width="15" height="16" rx="2"/><path d="M8 9h8M8 12.5h8M8 16h5"/>',
    "#/learn/menu": '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
    "#/learn": '<path d="M3 8l9-4 9 4-9 4z"/><path d="M7 10v4.5c3 2 7 2 10 0V10"/>', "#/monthly": '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M9 3v4M15 3v4"/>',
    "#/workshop": '<path d="M14.5 5.5a3.5 3.5 0 0 0 4.4 4.4l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.6-8.6"/><path d="M6 6l3 3"/>',
    "#/problems": '<path d="M5 6h14M5 12h14M5 18h9"/><path d="M17 16l1.5 1.5L21 15"/>',
    "#/classes": '<circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.4"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14.5 15.2c.6-.5 1.3-.7 2-.7 2.1 0 3.6 1.5 4 4.5"/>',
    "#/community": '<path d="M4.5 5h15v10.5H10L5.5 19z"/>', "#/about": '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>' };
  function tabs() {
    const nav = document.getElementById("nav"); if (!nav) return;
    let bar = document.getElementById("hlxTabs");
    if (!bar) { bar = document.createElement("div"); bar.id = "hlxTabs"; bar.setAttribute("role", "navigation"); document.body.append(bar); }
    /* six places: Home, Problems, Practice, Olympiad, Community and Me (index.html's sitePhoneMenu); search stays in the header as an icon.
       Without that list (an older cached page) the bar copies the top menu. */
    const menu = window.HL_SITE_MENU, items = menu && Array.isArray(menu.items) ? menu.items
      : [...nav.querySelectorAll("a")].map(a => ({ href: a.getAttribute("href"), label: a.textContent.trim(), on: a.classList.contains("on") }));
    bar.setAttribute("aria-label", (menu && menu.label) || nav.getAttribute("aria-label") || "menu");
    /* the "scan" item is the big round camera button in the middle: it opens the photo search (index.html handles data-hm-ask) */
    bar.innerHTML = items.map(({ href: h, key, label, on }) => key === "scan"
      ? `<button type="button" class="hlx-cam" data-hm-ask="scan" aria-label="${esc(label)}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5h6l1.6 2.3H20a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 19.8H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 6.8h3.4z"/><circle cx="12" cy="13" r="3.6"/></svg></i><span>${esc(label)}</span></button>`
      : `<a href="${esc(h)}"${on ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[h] || '<circle cx="12" cy="12" r="7"/>'}</svg><span>${esc(label)}</span></a>`).join("");
    const exam = /^#\/lab\b|\/(exam|review)(\/|$)/.test(location.hash);
    document.documentElement.classList.toggle("hlx-has-tabs", !exam);
  }

  /* ── the HaslaEdu Windows app opens this site with ?desktop=1 (the HaslaEdu site passes it on): remembered for the window's
     session, it widens the layout for a PC screen, gives the window the browser keys it lacks (Alt+←/→ back and forward,
     F5 reload) and keeps the HaslaEdu link inside the app ── */
  const DESKTOP_KEY = "hl-desktop-app";
  const desktop = (() => {
    let on = false;
    try { on = new URLSearchParams(location.search).get("desktop") === "1" || sessionStorage.getItem(DESKTOP_KEY) === "1"; if (on) sessionStorage.setItem(DESKTOP_KEY, "1"); } catch (e) {}
    return on;
  })();
  if (desktop) {
    document.documentElement.classList.add("hl-desktop");
    addEventListener("keydown", e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
      if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); history.back(); }
      else if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); history.forward(); }
      else if (!e.altKey && e.key === "F5") { e.preventDefault(); location.reload(); }
    });
  }
  function eduLink() {
    const a = document.getElementById("eduLink"); if (!a) return;
    // HaslaEdu moved to haslaedu.kr. Inside the Windows app the link stays on physleague.kr: installed app versions only
    // keep that host in the window, and the site does not move ?desktop=1 requests.
    const url = new URL(desktop ? "https://physleague.kr/" : "https://haslaedu.kr/"); url.searchParams.set("lang", L());
    if (desktop) { url.searchParams.set("desktop", "1"); a.removeAttribute("target"); }
    a.href = url.href;
    a.title = L() === "en" ? "Go to HaslaEdu" : "하슬라에듀로 이동";
  }

  /* ── time-bound news: one line under the header in the Olympiad section only, never a dialog. It shows once per visit
     (closing it hides it until the next visit); "다시 보지 않기" hides it for good on this device. It ends by itself. ── */
  const NOTICE_TEXT = {
    ko: { text: "11월 월별문제 마감을 12월 31일까지 늘렸습니다. 상위 3명은 AI 채점 토큰 9·6·3개를 받습니다.", go: "월별문제 보기", close: "알림 닫기", never: "다시 보지 않기" },
    en: { text: "The November Monthly Problems now close on December 31. The top 3 get 9, 6 and 3 AI-grading tokens.", go: "See the Monthly Problems", close: "Dismiss", never: "Don't show again" } };
  const NOTICE = { key: "hl-notice-2026-12-monthly-extended", until: Date.parse("2027-01-01T00:00:00+09:00"), href: "#/monthly" };
  /* where the banner may appear: the Olympiad home and the archive, nowhere else (not home, no exam, no account page) */
  const noticeRoute = (first, second) => (first === "olympiad" && second !== "exam") || first === "archive" || first === "comps";
  function noticeHtml(lg, at) {
    if ((at || Date.now()) >= NOTICE.until) return "";
    const t = NOTICE_TEXT[lg] || NOTICE_TEXT.ko;
    return `<aside class="ds-banner" data-notice="${NOTICE.key}" aria-label="${lg === "en" ? "Notice" : "알림"}"><p>${esc(t.text)} <a href="${NOTICE.href}">${esc(t.go)}</a> <button type="button" class="ds-banner-never" data-notice-never>${esc(t.never || t.close)}</button></p>` +
      `<button type="button" class="ds-icon-btn" data-notice-close aria-label="${esc(t.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></aside>`;
  }
  function notice(first, second) {
    if (!noticeRoute(first, second)) return;
    try { if (localStorage.getItem(NOTICE.key) === "never" || sessionStorage.getItem(NOTICE.key) === "shown") return; } catch (e) {}
    const view = document.getElementById("view"), shell = view && view.querySelector(".shell");
    if (!shell || shell.querySelector(".ds-banner")) return;
    const html = noticeHtml(L()); if (!html) return;
    shell.insertAdjacentHTML("afterbegin", html);
    const box = shell.querySelector(".ds-banner");
    /* seen once this visit: the next page of the section goes without it */
    try { sessionStorage.setItem(NOTICE.key, "shown"); } catch (e) {}
    box.querySelector("[data-notice-close]").addEventListener("click", () => box.remove());
    box.querySelector("[data-notice-never]").addEventListener("click", () => { try { localStorage.setItem(NOTICE.key, "never"); } catch (e) {} box.remove(); });
  }

  window.HL_UX = {
    afterRender(first, second) {
      try { notice(first, second); } catch (e) {}
      try { eduLink(); } catch (e) {}
      try { searchButton(); rankButton(); tabs();
        if (!first) home();
        else if (hasData() && DATA[first] && second && /^\d{4}$/.test(second)) year();
      } catch (e) { if (window.console) console.warn("site-ux", e); }
    },
    open, noticeHtml, noticeRoute
  };
  addEventListener("hashchange", () => setTimeout(() => { try { tabs(); } catch (e) {} }, 0));

  /* ── computers: the menu words and the tools share one row. Where the words are long (German, French, Spanish…) the
     menu would run under the bell and the search: first the tools become icons, then the menu tightens, then it takes a
     second row. Where everything fits (Korean) nothing changes. Below 1101 px site-design.css already uses two rows. ── */
  const FIT = ["hd-fit1", "hd-fit2", "hd-fit3"];
  function fitHeader() {
    const nav = document.getElementById("nav"), row = nav && nav.parentElement; if (!row || !row.classList || !row.classList.contains("hrow")) return;
    row.classList.add("hd-measure");   /* no transitions while measuring: a button still shrinking would give the old width */
    row.classList.remove(...FIT);
    if (innerWidth > 1100) for (const c of FIT) { if (nav.scrollWidth <= nav.clientWidth + 1) break; row.classList.add(c); }
    void row.offsetWidth; row.classList.remove("hd-measure");
  }
  let fitting = 0;
  const fitSoon = () => { if (!fitting) fitting = requestAnimationFrame(() => { fitting = 0; try { fitHeader(); } catch (e) {} }); };
  function watchHeader() {
    const nav = document.getElementById("nav"), tools = document.getElementById("hdTools"); if (!nav || typeof MutationObserver !== "function") return;
    const seen = new MutationObserver(fitSoon);
    for (const el of [nav, tools]) if (el) seen.observe(el, { childList: true, subtree: true, characterData: true });
    addEventListener("resize", fitSoon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
    fitSoon();
  }
  if (typeof requestAnimationFrame === "function" && typeof document.getElementById === "function") { try { watchHeader(); } catch (e) {} }
})();
