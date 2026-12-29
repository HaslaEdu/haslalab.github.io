/* HaslaLab phone and tablet app (app/, Capacitor): what the site does only inside the app. In a browser this file does
   nothing. Inside the app the native shell has injected window.Capacitor with its plugins:
   - sign-in with Naver, Kakao, Discord or GitHub opens in a screen of the app, and Google (which signs in only in a
     real browser) in a browser sheet over the app (HlWebPlugin.java); both come back on org.haslalab.app://oauth/callback; the code is traded through the desktop handoff
     (/api/oauth/desktop/*, proof-bound with PKCE) by the listener for 'haslaedu:oauth-desktop' in index.html
   - Android's back button goes back in the page, and leaves the app from the home page
   - a paper or any other file is downloaded by the app itself into the phone's Downloads/HaslaLab, with a bar at the
     bottom that opens it; links to other sites open in the system browser
   - a practice reminder for the next seven evenings, skipped on a day whose goal is already met */
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== "function" || !C.isNativePlatform()) return;
  var P = C.Plugins || {}, App = P.App, Browser = P.Browser, Web = P.HlWeb, LN = P.LocalNotifications;
  document.documentElement.classList.add("in-app");
  /* a phone screen never scrolls sideways: a row that is still too wide is cut at the edge, not the whole screen shifted */
  (function () { var st = document.createElement("style"); st.textContent = "html.in-app,html.in-app body{overflow-x:clip;max-width:100vw}"; (document.head || document.documentElement).appendChild(st); })();

  /* ── the loading screen: it takes over from the native splash (same purple, same mark) with a light circling the mark,
     as HaslaEdu's 하슬라논술 shows a light running along its loading line, and fades once the first screen is drawn
     (at least 1.2 s, so it reads as a moment and not a flicker). Once per app launch. ── */
  var boot = null, bootAt = Date.now(), bootSeen = false;
  try { bootSeen = sessionStorage.getItem("hlAppBooted") === "1"; sessionStorage.setItem("hlAppBooted", "1"); } catch (e) {}
  if (window.__hlBoot) { boot = window.__hlBoot; bootAt = window.__hlBootAt || bootAt; setTimeout(function () { var S = (C.Plugins || {}).SplashScreen; if (S) S.hide({ fadeOutDuration: 0 }).catch(function () {}); }, 60); setTimeout(function () { bootDone(true); }, 6000); }
  else if (!bootSeen && document.body) {
    var bs = document.createElement("style"); bs.id = "appBootCss";
    /* its first frame is the system's launch screen exactly (values-v31/styles.xml): the plain #1F1835 and the 150 dp
       mark in the middle; the light, the glow, the name and the gradient then come in around the mark, which stays put */
    bs.textContent = ".app-boot{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:#1f1835;transition:opacity .35s ease}"
      + ".app-boot::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#1f1835 0%,#2b2150 55%,#3a2c6b 100%);opacity:0;animation:abIn .8s .1s ease forwards}"
      + ".app-boot.out{opacity:0;pointer-events:none}"
      + ".ab-mark{position:relative;width:150px;height:150px;display:grid;place-items:center}"
      + ".ab-mark img{width:150px;height:150px;position:relative;z-index:2;animation:abBreath 2.4s .6s ease-in-out infinite}"
      + ".ab-halo{position:absolute;inset:-6px;opacity:0;border-radius:50%;background:radial-gradient(circle,rgba(157,132,224,.38) 0%,rgba(157,132,224,0) 68%);animation:abBreath 2.4s ease-in-out infinite,abIn .5s .15s ease forwards}"
      + ".ab-orbit{position:absolute;inset:-14px;opacity:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,255,255,0) 0 62%,rgba(157,132,224,.55) 80%,#cfe6ff 94%,#fff 97%,rgba(255,255,255,0) 100%);"
      + "-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));"
      + "filter:drop-shadow(0 0 6px rgba(207,230,255,.9)) drop-shadow(0 0 14px rgba(157,132,224,.7));animation:abSpin 1.25s linear infinite,abIn .5s .15s ease forwards}"
      + ".ab-mark{position:absolute;left:50%;top:50%;margin:-75px 0 0 -75px}"
      + ".ab-name{position:absolute;left:0;right:0;top:calc(50% + 104px);text-align:center;opacity:0;margin:0;font:700 26px/1 Georgia,'Times New Roman',serif;letter-spacing:.01em;color:transparent;background:linear-gradient(90deg,#b9addf 0%,#b9addf 40%,#fff 50%,#b9addf 60%,#b9addf 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;animation:abShine 1.8s ease-in-out infinite,abIn .5s .3s ease forwards}"
      + "@keyframes abIn{to{opacity:1}}@keyframes abSpin{to{transform:rotate(360deg)}}@keyframes abBreath{50%{transform:scale(1.04)}}@keyframes abShine{from{background-position:100% 0}to{background-position:0 0}}"
      + "@media (prefers-reduced-motion:reduce){.app-boot *,.app-boot::before{animation:none!important;opacity:1!important}}";
    document.head.append(bs);
    boot = document.createElement("div"); boot.className = "app-boot"; boot.setAttribute("role", "status"); boot.setAttribute("aria-label", "HaslaLab");
    boot.innerHTML = '<div class="ab-mark"><span class="ab-halo"></span><span class="ab-orbit"></span><img src="logo/brand/haslalab-mark.png" alt=""></div><p class="ab-name">HaslaLab</p>';
    document.body.append(boot);
    /* the native splash can go as soon as this, its continuation, is on screen */
    setTimeout(function () { var S = (C.Plugins || {}).SplashScreen; if (S) S.hide({ fadeOutDuration: 0 }).catch(function () {}); }, 60);
    setTimeout(function () { bootDone(true); }, 6000);   /* never longer than this */
  }
  /* the loading screen stays until the first screen has something on it (at most 6 s), so no bare dark page shows between */
  function drawn() { var v = document.getElementById("view"); return !v || v.scrollHeight > 240 || document.querySelector(".app-start"); }
  function bootDone(force) {
    if (!boot) return;
    if (force !== true && !drawn() && Date.now() - bootAt < 6000) { setTimeout(function () { bootDone(); }, 120); return; }
    var b = boot; boot = null;
    setTimeout(function () { b.classList.add("out"); setTimeout(function () { b.remove(); var c = document.getElementById("appBootCss"); if (c) c.remove(); }, 400); }, Math.max(0, 1200 - (Date.now() - bootAt)));
  }
  var ko = function () { var l = (document.documentElement.lang || navigator.language || "").toLowerCase(); return l.indexOf("ko") === 0; };
  var b64u = function (bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  var rand = function (n) { return b64u(crypto.getRandomValues(new Uint8Array(n))); };
  var KEY = "hlAppOauth", CALLBACK = "org.haslalab.app://oauth/callback";

  /* ── sign-in ── */
  async function oauth(provider, ticket) {
    var verifier = rand(48), state = rand(32);
    var challenge = b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    var body = { provider: provider, code_challenge: challenge, state: state, redirect_uri: CALLBACK };
    if (ticket) body.ticket = ticket;
    var r = await window.cmApi("POST", "/oauth/desktop/start", body);
    try { localStorage.setItem(KEY, JSON.stringify({ v: verifier, s: state, at: Date.now() })); } catch (e) {}
    if (Web && Web.signIn && provider !== "google") {
      var done = await Web.signIn({ url: r.authorize_url, title: provLabel(provider), close: tr("닫기", "Close") });
      if (done && done.url) back(done.url);
      return;
    }
    if (Web && Web.sheet) { Web.sheet({ url: r.authorize_url }).catch(function () { Browser.open({ url: r.authorize_url }); }); return; }
    await Browser.open({ url: r.authorize_url, presentationStyle: "popover" });
  }
  function back(url) {
    /* read as text: a web view before Chrome 130 finds no host in an address of the app's own scheme */
    if (typeof url !== "string" || !/^org\.haslalab\.app:\/\/oauth\/callback(?:[?#]|$)/i.test(url)) return;
    if (Browser && Browser.close) Browser.close().catch(function () {});
    var mine = null; try { mine = JSON.parse(localStorage.getItem(KEY) || "null"); localStorage.removeItem(KEY); } catch (e) {}
    var q = new URLSearchParams((url.split("#")[0].split("?")[1]) || ""), detail = { version: 1 };
    if (q.get("error") || !mine || mine.s !== q.get("state") || Date.now() - mine.at > 600000) detail.error = q.get("error") || "bad_state";
    else { detail.code = q.get("code"); detail.code_verifier = mine.v; detail.state = mine.s; }
    window.dispatchEvent(new CustomEvent("haslaedu:oauth-desktop", { detail: detail }));
  }
  window.HL_APP = { native: true, platform: C.getPlatform ? C.getPlatform() : "", oauth: oauth };
  if (App) {
    App.addListener("appUrlOpen", function (e) { back(e && e.url); });
    App.getLaunchUrl && App.getLaunchUrl().then(function (r) { if (r && r.url) back(r.url); }).catch(function () {});
    /* ── the back button ── */
    App.addListener("backButton", function (e) {
      if (window.HL_APP.startBack && window.HL_APP.startBack()) return;
      if (document.documentElement.classList.contains("app-auth")) { location.hash = "#/start"; return; }
      var home = !location.hash || location.hash === "#/" || location.hash === "#" || location.hash === "#/start" || location.hash === "#/learn/practice";
      if (e && e.canGoBack && !home) history.back(); else App.exitApp();
    });
    App.addListener("resume", function () { remind(); });
  }

  /* ── files and links. A file (a paper's PDF, on this site, its PDF server or a competition's own site) is downloaded by
     the app; a file the page made itself (a drawing, a workshop paper: a blob: link with a download name) is saved the
     same way, which a web view alone cannot do; any other site opens in the system browser. The site's screens inside
     frames (practice, the workshop) are watched too. ── */
  var own = /(^|\.)haslalab\.org$|^haslalab-pdf\.haslalab\.workers\.dev$/, FILE = /\.(pdf|zip|docx?|xlsx?|pptx?|hwpx?)$/i;
  function saveBlob(blob, name) {
    return new Promise(function (ok, no) {
      var f = new FileReader(); f.onerror = no;
      f.onload = function () { var d = String(f.result); Web.save({ name: name || "HaslaLab", mime: blob.type || "", data: d.slice(d.indexOf(",") + 1) }).then(ok, no); };
      f.readAsDataURL(blob);
    });
  }
  /* true: the link is dealt with here */
  function follow(a, win) {
    var u; try { u = new URL(a.href, win.location.href); } catch (x) { return false; }
    if (Web && a.hasAttribute("download") && /^(blob|data):$/.test(u.protocol)) {
      win.fetch(u.href).then(function (r) { return r.blob(); }).then(function (b) { return saveBlob(b, a.download); }).catch(function () {});
      return true;
    }
    if (!/^https?:$/.test(u.protocol)) return false;
    if (Web && FILE.test(u.pathname)) { Web.download({ url: u.href }).catch(function () {}); return true; }
    if (own.test(u.hostname) || !Browser) return false;
    Browser.open({ url: u.href }).catch(function () {}); return true;
  }
  function watch(win) {
    try {
      if (!win || win.hlAppLinks || !win.document) return; win.hlAppLinks = true;
      win.document.addEventListener("click", function (e) {
        var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
        if (a && follow(a, win)) e.preventDefault();
      }, true);
      /* a link that is clicked by the page without being on it sends no click through the document */
      var proto = win.HTMLAnchorElement.prototype, click = proto.click;
      proto.click = function () { if (!this.isConnected && this.href && follow(this, win)) return; return click.call(this); };
      win.document.addEventListener("load", function (e) { if (e.target && e.target.tagName === "IFRAME") watch(e.target.contentWindow); }, true);
    } catch (x) {}   /* another site's frame */
  }
  watch(window);
  window.HL_APP.saveBlob = Web ? saveBlob : null;

  /* the download's bar: what is on its way, then "Open" */
  var dl = null, dlId = 0, dlTimer = 0;
  function dlBar(e) {
    if (!e || (e.id < dlId)) return; dlId = e.id;
    if (!dl) {
      var st = document.createElement("style");
      st.textContent = "#hlDl{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:2147482000;max-width:560px;margin:0 auto;padding:12px 14px;border-radius:16px;background:#2a2430;color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3);overflow:hidden}#hlDl .r{display:flex;align-items:center;gap:8px}#hlDl .t{flex:1;min-width:0}#hlDl small{display:block;font-weight:400;font-size:12px;color:#cfc6dd;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#hlDl button{border:0;border-radius:12px;min-height:40px;padding:8px 16px;font:inherit;background:#ffc93c;color:#2a2430}#hlDl button[data-d=x]{background:transparent;color:#fff;font-size:20px;padding:4px 10px}#hlDl i{position:absolute;left:0;bottom:0;height:3px;background:#ffc93c;transition:width .2s}";
      document.head.append(st);
      dl = document.createElement("div"); dl.id = "hlDl"; dl.setAttribute("role", "status");
      dl.addEventListener("click", function (ev) {
        var b = ev.target.closest && ev.target.closest("[data-d]"); if (!b) return; var f = dl.file || {};
        if (b.dataset.d === "open") Web.open({ uri: f.uri, mime: f.mime }).catch(function () { dl.querySelector("small").textContent = tr("파일을 열 앱이 없어요. 내 파일 앱의 Download/HaslaLab 폴더에 있어요.", "No app can open this file. It is in Download/HaslaLab in your files app."); });
        else { if (b.dataset.d === "web" && Browser) Browser.open({ url: f.url }).catch(function () {}); dl.remove(); }
      });
    }
    clearTimeout(dlTimer); dl.file = e;
    var done = e.state === "done", bad = e.state === "failed";
    dl.innerHTML = '<div class="r"><span class="t">' + esc(done ? tr("내려받았어요", "Saved to Downloads") : bad ? tr("내려받지 못했어요", "Could not download the file.") : tr("내려받는 중…", "Downloading…"))
      + "<small>" + esc(e.name || "") + "</small></span>" + (done ? '<button type="button" data-d="open">' + esc(tr("열기", "Open")) + "</button>" : bad && e.url ? '<button type="button" data-d="web">' + esc(tr("브라우저로 열기", "Open in browser")) + "</button>" : "")
      + '<button type="button" data-d="x" aria-label="' + esc(tr("닫기", "Close")) + '">×</button></div>' + (done || bad ? "" : '<i style="width:' + (e.percent > 0 ? e.percent : 4) + '%"></i>');
    if (!dl.isConnected && (e.state === "start" || done || bad)) document.body.append(dl);
    if (done || bad) dlTimer = setTimeout(function () { dl.remove(); }, 15000);
  }
  if (Web) Web.addListener("download", dlBar);

  /* ── practice reminder: 7 pm for the next seven days, today's left out once its goal is met ── */
  function practice() { try { return JSON.parse(localStorage.getItem("hlPractice") || "{}") || {}; } catch (e) { return {}; } }
  var day = function (d) { return d.toLocaleDateString("sv"); };
  function streak(days) {
    var set = {}, n = 0, d = new Date(); (days || []).forEach(function (x) { set[x] = 1; });
    if (!set[day(d)]) d.setDate(d.getDate() - 1);
    while (set[day(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  /* a line in the reader's language, with its numbers put in after the translation is looked up */
  function say(ko, en) { var a = [].slice.call(arguments, 2); return tr(ko, en).replace(/\{(\d)\}/g, function (m, i) { return a[+i]; }); }
  async function remind() {
    if (!LN) return;
    try {
      var off = false; try { off = localStorage.getItem("hlAppRemind") === "off"; } catch (e) {}
      var pend = await LN.getPending(); var ids = (pend.notifications || []).filter(function (n) { return n.id >= 100 && n.id < 140; }).map(function (n) { return { id: n.id }; });
      if (ids.length) await LN.cancel({ notifications: ids });
      if (off) return;
      var perm = await LN.checkPermissions();
      if (perm.display === "prompt" || perm.display === "prompt-with-rationale") perm = await LN.requestPermissions();
      if (perm.display !== "granted") return;
      var p = practice(), s = streak(p.days), today = day(new Date());
      var met = p.goalDay && p.goalDay.d === today && (p.goalDay.n | 0) >= 10;
      var list = [];
      for (var i = 0; i < 7; i++) {
        var at = new Date(); at.setDate(at.getDate() + i); at.setHours(19, 0, 0, 0);
        if (at <= new Date() || (i === 0 && met)) continue;
        var keep = i === 0 && s > 0;
        /* isExactNotification false: an evening reminder needs no exact alarm, and asking for one (the plugin's default)
           sent the member to Android's "Alarms & reminders" settings right after they allowed notifications */
        list.push({ id: 100 + i, schedule: { at: at, allowWhileIdle: true }, isExactNotification: false, smallIcon: "ic_stat_haslalab",
          title: keep ? say("{0}일 연속 기록을 이어 가세요", "Keep your {0}-day streak", s) : say("오늘의 물리 연습", "Today’s physics practice"),
          body: say("오늘의 문제 10개가 기다리고 있어요. 5분이면 시작할 수 있어요.", "Ten problems are waiting for you. Five minutes is enough to start."),
          extra: { href: "#/learn/practice" } });
      }
      /* study goal: 8:30 pm, today only while the goal is not met yet (study-room.js keeps hlStudyToday) */
      var st = {}; try { st = JSON.parse(localStorage.getItem("hlStudyToday") || "{}") || {}; } catch (e) {}
      var goal = Number(st.goal) || 0; try { if (!goal) goal = Number(localStorage.getItem("hlStudyGoal")) || 0; } catch (e) {}
      if (goal) {
        var kd = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), done = st.day === kd ? Number(st.sec) || 0 : 0;
        var hm = function (sec) { var m = Math.floor(sec / 60); return k0 ? (m >= 60 ? Math.floor(m / 60) + "시간" + (m % 60 ? " " + m % 60 + "분" : "") : m + "분") : (m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : "") : m + " min"); };
        var k0 = ko();
        for (var j = 0; j < 7; j++) {
          var at2 = new Date(); at2.setDate(at2.getDate() + j); at2.setHours(20, 30, 0, 0);
          if (at2 <= new Date() || (j === 0 && (done >= goal * 60 || st.state === "study"))) continue;
          var left = j === 0 && done > 0;
          list.push({ id: 120 + j, schedule: { at: at2, allowWhileIdle: true }, isExactNotification: false, smallIcon: "ic_stat_haslalab",
            title: say("오늘 목표 {0}", "Today’s goal: {0}", hm(goal * 60)),
            body: left ? say("{0} 했어요. {1} 남았어요.", "{0} done, {1} to go.", hm(done), hm(goal * 60 - done))
              : say("하늘이가 책상에서 기다리고 있어요. 공부 시작을 눌러 보세요.", "Haneul is waiting at the desk. Tap start when you are ready."),
            extra: { href: "#/study" } });
        }
      }
      /* the streak ends at midnight: one last call at 10 pm when today has nothing yet */
      if (s > 0 && (p.days || []).indexOf(today) < 0) {
        var late = new Date(); late.setHours(22, 0, 0, 0);
        if (late > new Date()) list.push({ id: 130, schedule: { at: late, allowWhileIdle: true }, isExactNotification: false, smallIcon: "ic_stat_haslalab",
          title: say("{0}일 연속 기록이 오늘 끊겨요", "Your {0}-day streak ends tonight", s),
          body: say("자정 전에 한 문제만 풀면 이어져요.", "Solve one problem before midnight to keep it."), extra: { href: "#/learn/practice" } });
      }
      if (list.length) await LN.schedule({ notifications: list });
    } catch (e) {}
  }
  /* leaving the app is when today's numbers are freshest */
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") remind(); });

  /* ── a newer app build: CI puts each build's APK on the release "app-latest" (.github/workflows/android-app.yml,
     named "build <run number>", the same number as the app's versionCode). Checked twice a day at most; a bar offers
     the download, and closing it hides that build. ── */
  var UPD = "hlAppUpd";
  async function checkUpdate() {
    if (!App || !App.getInfo || !window.fetch) return;
    try {
      var memo = {}; try { memo = JSON.parse(localStorage.getItem(UPD) || "{}") || {}; } catch (e) {}
      var info = await App.getInfo(), mine = Number(info && info.build) || 0;
      if (!mine) return;
      var rel = memo.rel;
      if (!rel || Date.now() - (memo.at || 0) > 12 * 3600000) {
        var r = await fetch("https://api.github.com/repos/HaslaEdu/haslalab.github.io/releases/tags/app-latest", { headers: { Accept: "application/vnd.github+json" } });
        if (!r.ok) return;
        var j = await r.json(), mm = /build\s+(\d+)/i.exec((j.name || "") + " " + (j.body || ""));
        var apk = (j.assets || []).filter(function (x) { return /\.apk$/i.test(x.name || ""); })[0];
        rel = mm && apk ? { build: Number(mm[1]), url: apk.browser_download_url } : null;
        memo = { at: Date.now(), rel: rel, skip: memo.skip }; try { localStorage.setItem(UPD, JSON.stringify(memo)); } catch (e) {}
      }
      if (!rel || rel.build <= mine || memo.skip === rel.build || !/^https:\/\/github\.com\//.test(rel.url)) return;
      if (document.getElementById("hlUpd")) return;
      var bar = document.createElement("div"); bar.id = "hlUpd"; bar.setAttribute("role", "status");
      bar.innerHTML = '<span>' + esc(tr("새 버전의 앱이 나왔어요", "A new version of the app is out")) + '</span><button type="button" data-u="go">' + esc(tr("받기", "Get it")) + '</button><button type="button" data-u="x" aria-label="' + esc(tr("닫기", "Close")) + '">×</button>';
      var css = document.createElement("style"); css.textContent = "#hlUpd{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:70;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;background:#2a2430;color:#fff;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)}#hlUpd span{flex:1}#hlUpd button{border:0;border-radius:12px;padding:8px 14px;font:inherit;cursor:pointer;background:#ffc93c;color:#2a2430}#hlUpd button[data-u=x]{background:transparent;color:#fff;font-size:20px;padding:4px 8px}";
      document.head.append(css); document.body.append(bar);
      bar.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("[data-u]"); if (!b) return;
        if (b.dataset.u === "go") { if (Browser && Browser.open) Browser.open({ url: rel.url }).catch(function () {}); else location.href = rel.url; }
        else { memo.skip = rel.build; try { localStorage.setItem(UPD, JSON.stringify(memo)); } catch (x) {} }
        bar.remove();
      });
    } catch (e) {}
  }
  setTimeout(checkUpdate, 6000);
  if (LN) LN.addListener("localNotificationActionPerformed", function (e) {
    var h = e && e.notification && e.notification.extra && e.notification.extra.href;
    if (h && /^#\/[a-z/]+$/.test(h)) location.hash = h;
  });
  /* asked once the page has settled, not over the first screen */
  setTimeout(remind, 4000);

  /* ── the start screen: what a signed-out app opens on (index.html appGate). The logo and one line over the sign-in
     buttons (Kakao and NAVER for readers in Korea only, index.html hlIsKorea; the one used last on this phone first and
     marked), then username sign-in, sign-up and the terms ── */
  var LAST = "hlAppLastProvider";
  var PROV = {
    kakao: { ko: "카카오로 계속하기", en: "Continue with Kakao" },
    naver: { ko: "네이버로 계속하기", en: "Continue with NAVER" },
    google: { ko: "Google로 계속하기", en: "Continue with Google" },
    github: { ko: "GitHub로 계속하기", en: "Continue with GitHub" },
    discord: { ko: "Discord로 계속하기", en: "Continue with Discord" }
  };
  var ICON = {"google": "<svg viewBox=\"0 0 48 48\" aria-hidden=\"true\"><path fill=\"#EA4335\" d=\"M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z\"/><path fill=\"#4285F4\" d=\"M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z\"/><path fill=\"#FBBC05\" d=\"M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z\"/><path fill=\"#34A853\" d=\"M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z\"/></svg>", "kakao": "<svg viewBox=\"0 0 18 18\" aria-hidden=\"true\"><path fill=\"#000\" d=\"M9 1.5C4.306 1.5.5 4.46.5 8.112c0 2.3 1.512 4.328 3.803 5.509l-.968 3.547c-.086.313.272.563.546.382l4.225-2.787c.294.028.592.042.894.042 4.694 0 8.5-2.96 8.5-6.693C17.5 4.46 13.694 1.5 9 1.5z\"/></svg>", "naver": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"#fff\" d=\"M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845z\"/></svg>", "github": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"#fff\" d=\"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12\"/></svg>", "discord": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"#fff\" d=\"M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z\"/></svg>"};
  function icon(p) { return ICON[p] || ""; }
  function L() { try { return typeof uiLang === "string" ? uiLang : "en"; } catch (e) { return "en"; } }
  function tr(ko, en) { var l = L(); if (l === "ko") return ko; if (l === "en") return en; try { return (window.HL_I18N && window.HL_I18N.t(en, l)) || en; } catch (e) { return en; } }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function korea() { try { return typeof hlIsKorea === "function" ? hlIsKorea() : L() === "ko"; } catch (e) { return L() === "ko"; } }
  var CSS = ":root{--as-ink:#fff;--as-sub:#d8d0f2;--as-line:rgba(255,255,255,.22);--as-acc:#fff;--as-card:#fff}"
    + ".app-start{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(180deg,#1f1835 0%,#2b2150 55%,#3a2c6b 100%);color:var(--as-ink);font-family:var(--sans,system-ui,sans-serif);overflow:hidden}"
    + ".app-start .as-pane{position:absolute;inset:0;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top) + 18px) 24px calc(env(safe-area-inset-bottom) + 22px);overflow-y:auto;transition:transform .32s cubic-bezier(.2,.8,.2,1),opacity .32s}"
    + ".as-logo{width:104px;height:104px;border-radius:50%;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.35);overflow:hidden;animation:asPop .6s cubic-bezier(.2,1.4,.4,1) both}.as-logo img{display:block;width:100%;height:100%;transform:scale(1.04)}"
    + ".app-start .as-name{margin:14px 0 0;font-family:var(--serif,Georgia,serif);font-size:36px;line-height:1.1;font-weight:700;color:var(--as-ink);animation:asUp .45s .15s ease both}"
    + ".app-start .as-tag{margin:0;font-size:17px;color:var(--as-sub);animation:asUp .45s .25s ease both}"
    + ".as-links{display:flex;justify-content:center;gap:22px;margin-top:16px}.as-links a{color:#e6e0fa;font-size:15px;text-decoration:none;padding:6px 2px}"
    + ".as-hero{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px;min-height:330px}"
    + ".as-hero h1{font-size:24px;line-height:1.35;font-weight:800;margin:4px 0 0;white-space:pre-line;letter-spacing:-.02em;animation:asUp .45s .2s ease both}"
    + ".as-hero p{margin:0;font-size:15px;line-height:1.5;color:var(--as-sub);max-width:320px;animation:asUp .45s .28s ease both}"
    + ".as-foot{display:grid;gap:12px;width:100%;max-width:420px;margin:0 auto;animation:asUp .45s .4s ease both}"
    + ".as-btns{display:grid;gap:10px}"
    + ".as-btn{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;border-radius:14px;border:0;font:700 16px var(--sans,system-ui,sans-serif);cursor:pointer;width:100%}"
    + ".as-ic{display:inline-flex;width:20px;height:20px}.as-ic:empty{display:none}.as-btn svg{width:20px;height:20px}"
    + ".as-more{background:none;border:0;color:inherit;opacity:.8;font:inherit;font-size:14px;min-height:40px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}"
    + ".as-kakao{background:#FEE500;color:#191919}.as-naver{background:#03C75A;color:#fff}.as-google{background:#fff;color:#1f1f1f}.as-github{background:#24292f;color:#fff}.as-discord{background:#5865F2;color:#fff}"
    + ".as-last{position:absolute;right:12px;top:-14px;background:#111;color:#fff;font-size:12px;font-weight:700;padding:5px 9px;border-radius:8px}"
    + ".as-last:after{content:'';position:absolute;left:50%;bottom:-5px;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:#111}"
    + ".as-legal{margin:14px 0 0;text-align:center;font-size:11.5px;line-height:1.55;color:var(--as-sub)}.as-legal a{color:inherit}"
    + "@keyframes asPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}@keyframes asUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes asBob{50%{transform:translateY(-6px)}}"
    + "@media (prefers-reduced-motion:reduce){.app-start *{animation:none!important;transition:none!important}}"
    /* the username sign-in and sign-up pages inside the app: just the form, with a way back to the start screen */
    + "html.app-auth header,html.app-auth #hlxTabs,html.app-auth footer,html.app-auth .hn,html.app-auth .hn-bub,html.app-start-on .hn,html.app-start-on .hn-bub{display:none!important}"
    + "html.app-auth main#view{padding-top:calc(env(safe-area-inset-top) + 56px)}"
    + ".app-back{position:fixed;left:10px;top:calc(env(safe-area-inset-top) + 8px);z-index:80;width:44px;height:44px;border-radius:50%;border:0;background:var(--hlx-card,rgba(127,127,127,.15));color:inherit;font-size:22px;display:none;cursor:pointer}"
    + "html.app-auth .app-back{display:grid;place-items:center}";
  var box = null;
  function ensureCss() { if (document.getElementById("appStartCss")) return; var st = document.createElement("style"); st.id = "appStartCss"; st.textContent = CSS; document.head.append(st);
    var b = document.createElement("button"); b.type = "button"; b.className = "app-back"; b.setAttribute("aria-label", tr("처음 화면", "Back")); b.textContent = "←";
    b.onclick = function () { location.hash = "#/start"; }; document.body.append(b); }
  var moreWays = false;   /* "other ways to sign in" was tapped: every provider, for a phone whose language does not tell its country */
  function providers() {
    var kr = ["kakao", "naver", "google"], world = ["google", "github", "discord"], list = korea() ? kr : world, last = "";
    if (moreWays) list = list.concat((list === kr ? world : kr).filter(function (p) { return list.indexOf(p) < 0; }));
    try { last = localStorage.getItem(LAST) || ""; } catch (e) {}
    if (list.indexOf(last) > 0) { list.splice(list.indexOf(last), 1); list.unshift(last); }   /* the one used last comes first */
    return { list: list, last: last };
  }
  function provLabel(p) { return L() === "ko" ? PROV[p].ko : tr(PROV[p].ko, PROV[p].en); }
  function drawButtons() {
    if (!box) return; var pv = providers(), at = box.querySelector(".as-btns");
    at.innerHTML = pv.list.map(function (p) {
      return '<button type="button" class="as-btn as-' + p + '" data-p="' + p + '"><i class="as-ic">' + icon(p) + "</i><span>" + esc(provLabel(p)) + "</span>"
        + (p === pv.last ? '<span class="as-last">' + esc(tr("마지막 로그인", "Last used")) + "</span>" : "") + "</button>";
    }).join("");
    if (!moreWays) { at.insertAdjacentHTML("beforeend", '<button type="button" class="as-more">' + esc(tr("다른 방법으로 로그인", "Other ways to sign in")) + "</button>");
      at.querySelector(".as-more").onclick = function () { moreWays = true; drawButtons(); }; }
    at.querySelectorAll("[data-p]").forEach(function (b) {
      b.onclick = function () { var p = b.dataset.p; try { localStorage.setItem(LAST, p); sessionStorage.setItem("hlCmBack", "#/"); } catch (e) {}
        b.disabled = true; setTimeout(function () { b.disabled = false; }, 2500);
        oauth(p).catch(function (e) { b.disabled = false; try { cmToast(cmErr(e)); } catch (x) {} }); };
    });
  }
  function showStart() {
    ensureCss(); document.documentElement.classList.add("app-start-on");
    if (box && box.isConnected && box.dataset.lang === L()) { hideSplash(); return; }
    if (box) box.remove();
    box = document.createElement("div"); box.className = "app-start"; box.dataset.lang = L(); box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "HaslaLab");
    box.innerHTML = '<section class="as-pane"><div class="as-hero"><div class="as-logo"><img src="logo/brand/haslalab-light.png" alt=""></div>'
      + '<p class="as-name">HaslaLab</p><p class="as-tag">' + esc(tr("매일 10문제, 물리 실력", "Ten problems a day")) + "</p></div>"
      + '<div class="as-foot"><div class="as-btns"></div>'
      + '<div class="as-links"><a href="#/login">' + esc(tr("아이디로 로그인", "Sign in with username")) + '</a><a href="#/signup">' + esc(tr("회원가입", "Create account")) + "</a></div>"
      + '<p class="as-legal">' + esc(tr("계속하면 아래 약관에 동의합니다.", "By continuing you agree to these terms.")) + '<br><a href="terms.html">' + esc(tr("이용약관", "Terms")) + '</a> · <a href="privacy.html">' + esc(tr("개인정보 처리방침", "Privacy Policy")) + "</a></p></div></section>";
    drawButtons();
    if (typeof hlKoreaCheck === "function") hlKoreaCheck().then(function () { if (box) drawButtons(); }, function () {});
    document.body.append(box);
    hideSplash();
  }
  function hideStart() { document.documentElement.classList.remove("app-start-on"); if (box) { box.remove(); box = null; } }
  function authChrome(on) { if (on) ensureCss(); document.documentElement.classList.toggle("app-auth", !!on); }
  /* Android's back button on the sign-in step goes back to the hello screen */
  function startBack() { return false; }
  /* the native splash stays until the first screen is drawn (capacitor.config.json shows it at most 3 s) */
  var splashDone = false;
  function hideSplash() { bootDone(); if (splashDone || !P.SplashScreen) return; splashDone = true; setTimeout(function () { P.SplashScreen.hide({ fadeOutDuration: 250 }).catch(function () {}); }, 150); }
  window.HL_APP.showStart = showStart; window.HL_APP.hideStart = hideStart; window.HL_APP.authChrome = authChrome; window.HL_APP.ready = hideSplash; window.HL_APP.startBack = startBack;
})();
