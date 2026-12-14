/* HaslaLab phone and tablet app (app/, Capacitor): what the site does only inside the app. In a browser this file does
   nothing. Inside the app the native shell has injected window.Capacitor with its plugins:
   - sign-in with Google, Naver, Kakao, Discord or GitHub opens in the system browser (providers refuse embedded web
     views) and comes back on org.haslalab.app://oauth/callback; the code is traded through the desktop handoff
     (/api/oauth/desktop/*, proof-bound with PKCE) by the listener for 'haslaedu:oauth-desktop' in index.html
   - Android's back button goes back in the page, and leaves the app from the home page
   - links to other sites open in the system browser
   - a practice reminder for the next seven evenings, skipped on a day whose goal is already met */
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== "function" || !C.isNativePlatform()) return;
  var P = C.Plugins || {}, App = P.App, Browser = P.Browser, LN = P.LocalNotifications;
  document.documentElement.classList.add("in-app");
  var ko = function () { var l = (document.documentElement.lang || navigator.language || "").toLowerCase(); return l.indexOf("ko") === 0; };
  var b64u = function (bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  var rand = function (n) { return b64u(crypto.getRandomValues(new Uint8Array(n))); };
  var KEY = "hlAppOauth", CALLBACK = "org.haslalab.app://oauth/callback";

  /* ── sign-in through the system browser ── */
  async function oauth(provider, ticket) {
    var verifier = rand(48), state = rand(32);
    var challenge = b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    var body = { provider: provider, code_challenge: challenge, state: state, redirect_uri: CALLBACK };
    if (ticket) body.ticket = ticket;
    var r = await window.cmApi("POST", "/oauth/desktop/start", body);
    try { localStorage.setItem(KEY, JSON.stringify({ v: verifier, s: state, at: Date.now() })); } catch (e) {}
    await Browser.open({ url: r.authorize_url, presentationStyle: "popover" });
  }
  function back(url) {
    var u; try { u = new URL(url); } catch (e) { return; }
    if (u.protocol !== "org.haslalab.app:" || u.host !== "oauth") return;
    if (Browser && Browser.close) Browser.close().catch(function () {});
    var mine = null; try { mine = JSON.parse(localStorage.getItem(KEY) || "null"); localStorage.removeItem(KEY); } catch (e) {}
    var q = u.searchParams, detail = { version: 1 };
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
      var home = !location.hash || location.hash === "#/" || location.hash === "#";
      if (e && e.canGoBack && !home) history.back(); else App.exitApp();
    });
    App.addListener("resume", function () { remind(); });
  }

  /* ── links to other sites: the system browser ── */
  var own = /(^|\.)haslalab\.org$|^haslalab-pdf\.haslalab\.workers\.dev$/;
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null; if (!a || !Browser) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (!/^https?:$/.test(u.protocol) || own.test(u.hostname)) return;
    e.preventDefault(); Browser.open({ url: u.href }).catch(function () {});
  }, true);

  /* ── practice reminder: 7 pm for the next seven days, today's left out once its goal is met ── */
  function practice() { try { return JSON.parse(localStorage.getItem("hlPractice") || "{}") || {}; } catch (e) { return {}; } }
  var day = function (d) { return d.toLocaleDateString("sv"); };
  function streak(days) {
    var set = {}, n = 0, d = new Date(); (days || []).forEach(function (x) { set[x] = 1; });
    if (!set[day(d)]) d.setDate(d.getDate() - 1);
    while (set[day(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  async function remind() {
    if (!LN) return;
    try {
      var off = false; try { off = localStorage.getItem("hlAppRemind") === "off"; } catch (e) {}
      var pend = await LN.getPending(); var ids = (pend.notifications || []).filter(function (n) { return n.id >= 100 && n.id < 120; }).map(function (n) { return { id: n.id }; });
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
        var k = ko(), keep = i === 0 && s > 0;
        list.push({ id: 100 + i, schedule: { at: at, allowWhileIdle: true }, smallIcon: "ic_stat_haslalab",
          title: k ? (keep ? s + "일 연속 기록을 이어 가세요" : "오늘의 물리 연습") : (keep ? "Keep your " + s + "-day streak" : "Today’s physics practice"),
          body: k ? "오늘의 문제 10개가 기다리고 있어요. 5분이면 시작할 수 있어요." : "Ten problems are waiting for you. Five minutes is enough to start.",
          extra: { href: "#/learn/practice" } });
      }
      if (list.length) await LN.schedule({ notifications: list });
    } catch (e) {}
  }
  if (LN) LN.addListener("localNotificationActionPerformed", function (e) {
    var h = e && e.notification && e.notification.extra && e.notification.extra.href;
    if (h && /^#\/[a-z/]+$/.test(h)) location.hash = h;
  });
  /* asked once the page has settled, not over the first screen */
  setTimeout(remind, 4000);
})();
