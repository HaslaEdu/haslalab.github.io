/* A class's (or a club's) online meeting started from the class page (routes in learn-services.js).

   The link flow needs nothing set up: the teacher opens a new Google Meet (https://meet.google.com/new) or Zoom
   (https://zoom.us/start/videomeeting) in a new tab, pastes the link back, and it is saved as the class's live meeting
   and posted to the stream with a join button.

   The API flow, where HaslaLab makes the meeting itself, is on only when the owner configures it; otherwise
   meetApis() says false for that provider, the page shows only the link flow and /live/start answers 503 meet_api_off.
   - Google Meet: the Google Calendar API makes an event with conferenceData.createRequest (hangoutsMeet) in the
     teacher's own calendar. It uses the sign-in client (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET, already set for
     sign-in) with the calendar.events scope, granted by the teacher each time, and is switched on by the plain var
     CLASS_MEET_GOOGLE = "1" once the Calendar API is enabled and the callback below is registered in the client.
   - Zoom: a Zoom OAuth app (user-managed) with ZOOM_CLIENT_ID / ZOOM_CLIENT_SECRET; the meeting is made under the
     teacher's own Zoom account (POST /v2/users/me/meetings).
   The callback is <origin>/api/learn/meet/callback/<google|zoom>, origin = CLASS_MEET_ORIGIN, else
   WORKSHOP_CONNECTOR_ORIGIN, else this Worker's own workers.dev address.

   Each run: /live/start (bearer, the class owner) keeps a random state (only its SHA-256) with a PKCE verifier for ten
   minutes and answers the provider's consent address; the provider sends the browser to the callback, which only
   hands the state and code on to the site (#/classes?class=…&meet=…&mstate=…&mcode=…); the site posts them with the
   member's bearer token to /live/finish, which takes the state once, only for the member who started it, trades the
   code, makes the meeting and revokes the token at once. No provider token is kept or sent to the browser; Zoom's
   host start link goes to the teacher's own page only. */
export const MEET_CALLBACK = '/api/learn/meet/callback/';
export const MEET_PROVIDERS = Object.freeze(['google', 'zoom']);
export const GOOGLE_EVENTS_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
export const MEET_STATE_TTL = 600;
const DEFAULT_ORIGIN = 'https://haslalab-community.haslalab.workers.dev';
const G_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth', G_TOKEN = 'https://oauth2.googleapis.com/token', G_REVOKE = 'https://oauth2.googleapis.com/revoke',
  G_EVENTS = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const Z_AUTH = 'https://zoom.us/oauth/authorize', Z_TOKEN = 'https://zoom.us/oauth/token', Z_REVOKE = 'https://zoom.us/oauth/revoke',
  Z_MEETINGS = 'https://api.zoom.us/v2/users/me/meetings';

export const meetApis = env => ({
  google: !!(env?.GOOGLE_CLIENT_ID && env?.GOOGLE_CLIENT_SECRET && String(env?.CLASS_MEET_GOOGLE || '').trim() === '1'),
  zoom: !!(env?.ZOOM_CLIENT_ID && env?.ZOOM_CLIENT_SECRET)
});
export function meetOrigin(env) {
  for (const raw of [env?.CLASS_MEET_ORIGIN, env?.WORKSHOP_CONNECTOR_ORIGIN]) {
    const v = String(raw || '').trim().replace(/\/+$/, '');
    try { const u = new URL(v); if (u.protocol === 'https:' && u.origin === v) return v; } catch {}
  }
  return DEFAULT_ORIGIN;
}
export const meetRedirect = (env, prov) => meetOrigin(env) + MEET_CALLBACK + prov;
/* an https page on an allowed origin (as the sign-in's): the fragment is set on the way back */
export function meetReturn(env, raw) {
  let u; try { u = new URL(String(raw || '')); } catch { return null; }
  const ok = u.protocol === 'https:' && String(env?.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).includes(u.origin);
  return ok ? u.origin + u.pathname : null;
}
const enc = new TextEncoder();
export const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const randomToken = n => b64u(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function meetAuthorizeUrl(env, prov, state, verifier) {
  const challenge = b64u(await crypto.subtle.digest('SHA-256', enc.encode(verifier)));
  if (prov === 'google') return G_AUTH + '?' + new URLSearchParams({client_id: env.GOOGLE_CLIENT_ID, redirect_uri: meetRedirect(env, 'google'), response_type: 'code',
    scope: GOOGLE_EVENTS_SCOPE, state, code_challenge: challenge, code_challenge_method: 'S256', access_type: 'online', include_granted_scopes: 'true'});
  return Z_AUTH + '?' + new URLSearchParams({client_id: env.ZOOM_CLIENT_ID, redirect_uri: meetRedirect(env, 'zoom'), response_type: 'code', state,
    code_challenge: challenge, code_challenge_method: 'S256'});
}
/* where the provider sends the browser: the state and code go on to the site, which finishes as the signed-in member */
export function meetBack(ret, q) {
  return new Response(null, {status: 302, headers: {Location: ret + '#/classes?' + new URLSearchParams(q), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}});
}
export const meetPlain = (status, text) => new Response(text, {status, headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff'}});

class MeetError extends Error { constructor(code) { super(code); this.code = code; } }
const form = o => ({method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams(o)});
const basic = env => 'Basic ' + btoa(env.ZOOM_CLIENT_ID + ':' + env.ZOOM_CLIENT_SECRET);
async function json(r) { return r.json().catch(() => ({})); }

/* trades the code, makes the meeting, revokes the token: {url, start_url?} (url is the members' join link) */
export async function createProviderMeeting(env, prov, {code, verifier, title, start, minutes}, f = fetch) {
  const iso = new Date(start * 1000).toISOString();
  if (prov === 'google') {
    let r, j;
    try { r = await f(G_TOKEN, form({grant_type: 'authorization_code', code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: meetRedirect(env, 'google'), code_verifier: verifier})); j = await json(r); } catch { throw new MeetError('meet_api_unreachable'); }
    if (!r.ok || !j.access_token) throw new MeetError('meet_api_failed');
    const token = j.access_token;
    try {
      if (!String(j.scope || '').split(/\s+/).includes(GOOGLE_EVENTS_SCOPE)) throw new MeetError('meet_scope_missing');
      const er = await f(G_EVENTS + '?conferenceDataVersion=1', {method: 'POST', headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
        body: JSON.stringify({summary: title, start: {dateTime: iso}, end: {dateTime: new Date((start + minutes * 60) * 1000).toISOString()},
          conferenceData: {createRequest: {requestId: randomToken(12), conferenceSolutionKey: {type: 'hangoutsMeet'}}}})});
      const ev = await json(er);
      if (!er.ok) throw new MeetError('meet_api_failed');
      const url = ev.hangoutLink || (ev.conferenceData?.entryPoints || []).find(e => e?.entryPointType === 'video')?.uri;
      if (!url) throw new MeetError('meet_api_failed');
      return {url};
    } finally { try { await f(G_REVOKE + '?' + new URLSearchParams({token}), {method: 'POST'}); } catch {} }
  }
  let r, j;
  try { r = await f(Z_TOKEN, {...form({grant_type: 'authorization_code', code, redirect_uri: meetRedirect(env, 'zoom'), code_verifier: verifier}),
    headers: {'Content-Type': 'application/x-www-form-urlencoded', Authorization: basic(env)}}); j = await json(r); } catch { throw new MeetError('meet_api_unreachable'); }
  if (!r.ok || !j.access_token) throw new MeetError('meet_api_failed');
  const token = j.access_token;
  try {
    const mr = await f(Z_MEETINGS, {method: 'POST', headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
      body: JSON.stringify({topic: title, type: 2, start_time: iso.replace(/\.\d{3}Z$/, 'Z'), duration: minutes, settings: {join_before_host: true, waiting_room: false}})});
    const m = await json(mr);
    if (!mr.ok || !m.join_url) throw new MeetError('meet_api_failed');
    return {url: String(m.join_url), ...(typeof m.start_url === 'string' ? {start_url: m.start_url} : {})};
  } finally {
    for (const t of [j.refresh_token, token].filter(Boolean)) {
      try { await f(Z_REVOKE, {...form({token: t}), headers: {'Content-Type': 'application/x-www-form-urlencoded', Authorization: basic(env)}}); } catch {}
    }
  }
}
