/* Site statistics for admins: how many people signed up, how many were graded, how much Hasla AI was asked.
   Counts only, never a name, username, e-mail or answer, so the page shows nothing a leaked screenshot could
   identify anyone by. The route sits behind the admin check in index.js; this module only reads.
   "People" leaves out admin accounts, so testing by the team does not inflate the numbers.
   Days are Korean days (UTC+9), the same calendar the monthly problems run on. */
const KST = "'+9 hours'";
const DAY = `date(%s,'unixepoch',${KST})`;
const day = col => DAY.replace("%s", col);
const NOT_ADMIN = "COALESCE((SELECT role FROM users z WHERE z.id=%s),'user')<>'admin'";
const people = col => NOT_ADMIN.replace("%s", col);

/* a table made lazily by another feature may not exist yet on a fresh database: that reads as no rows */
const rows = async (db, sql, ...args) => { try { return (await db.prepare(sql).bind(...args).all()).results || []; } catch (e) { if (/no such table/i.test(String(e?.message))) return []; throw e; } };
/* the first Korean day of a period of `days` days ending today */
const seriesStart = (now, days) => new Date((now + 9 * 3600 - (days - 1) * 86400) * 1000).toISOString().slice(0, 10);
const one = async (db, sql, ...args) => (await rows(db, sql, ...args))[0] || {};

export async function adminStats(db, { days = 30, now = Math.floor(Date.now() / 1000) } = {}) {
  days = Math.max(7, Math.min(180, Math.floor(+days) || 30));
  const today = new Date((now + 9 * 3600) * 1000).toISOString().slice(0, 10);
  const since = now - days * 86400, d7 = now - 7 * 86400, d1 = now - 86400;
  const [users, methods, signupSources, signupDays, lab, labPeople, labDays, labExams, monthly, monthlyDays, ai, aiDays, pay, suspended] = await Promise.all([
    one(db, `SELECT COUNT(*) created,
        SUM(deleted=0) active, SUM(deleted=1) deleted, SUM(deleted=2) suspended,
        SUM(deleted=0 AND role='admin') admins,
        SUM(deleted=0 AND role<>'admin') people,
        SUM(deleted=0 AND role<>'admin' AND username LIKE '~pending_%') pending_username,
        SUM(role<>'admin' AND ${day("created_at")}=?) new_today,
        SUM(role<>'admin' AND created_at>=?) new_7d,
        SUM(role<>'admin' AND created_at>=?) new_period
      FROM users`, today, d7, since),
    rows(db, `SELECT 'password' method, COUNT(*) n FROM users WHERE deleted=0 AND role<>'admin' AND pw IS NOT NULL
      UNION ALL SELECT i.provider, COUNT(DISTINCT i.user_id) FROM identities i JOIN users u ON u.id=i.user_id
        WHERE u.deleted=0 AND u.role<>'admin' GROUP BY i.provider`),
    rows(db, `SELECT COALESCE(s.source,'unknown') source,
        SUM(u.deleted=0) active, SUM(${day("u.created_at")}=?) today, SUM(u.created_at>=?) week, SUM(u.created_at>=?) period
      FROM users u LEFT JOIN account_signup_sources s ON s.user_id=u.id
      WHERE u.role<>'admin' GROUP BY COALESCE(s.source,'unknown')`, today, d7, since),
    rows(db, `SELECT ${day("u.created_at")} day, COALESCE(s.source,'unknown') source, COUNT(*) n
      FROM users u LEFT JOIN account_signup_sources s ON s.user_id=u.id
      WHERE u.role<>'admin' AND u.created_at>=? GROUP BY day, COALESCE(s.source,'unknown')`, since),
    rows(db, `SELECT status, COUNT(*) n, SUM(${people("user_id")}) people FROM lab_sessions GROUP BY status`),
    one(db, `SELECT COUNT(DISTINCT user_id) graded_people, COUNT(*) graded,
        SUM(COALESCE(graded_at,created_at)>=?) graded_24h, SUM(COALESCE(graded_at,created_at)>=?) graded_7d
      FROM lab_sessions WHERE status='graded' AND ${people("user_id")}`, d1, d7),
    rows(db, `SELECT ${day("COALESCE(graded_at,created_at)")} day, COUNT(*) n FROM lab_sessions
      WHERE status='graded' AND ${people("user_id")} AND COALESCE(graded_at,created_at)>=? GROUP BY day`, since),
    rows(db, `SELECT exam_key, COUNT(*) n, COUNT(DISTINCT user_id) people FROM lab_sessions
      WHERE status='graded' AND ${people("user_id")} GROUP BY exam_key ORDER BY n DESC, exam_key LIMIT 12`),
    one(db, `SELECT COUNT(*) submitted, SUM(status='graded') graded, COUNT(DISTINCT CASE WHEN status='graded' THEN user_id END) graded_people,
        SUM(status IN ('pending','error','ai_suspected')) waiting
      FROM submissions WHERE ${people("user_id")}`),
    rows(db, `SELECT ${day("COALESCE(graded_at,created_at)")} day, COUNT(*) n FROM submissions
      WHERE status='graded' AND ${people("user_id")} AND COALESCE(graded_at,created_at)>=? GROUP BY day`, since),
    one(db, `SELECT COUNT(*) asked, SUM(user_id IS NULL) guests, SUM(user_id IS NOT NULL) members,
        COUNT(DISTINCT user_id) member_people, SUM(at>=?) asked_7d, SUM(blocked IS NOT NULL AND blocked<>'') blocked
      FROM ai_usage WHERE user_id IS NULL OR ${people("user_id")}`, d7),
    rows(db, `SELECT ${day("at")} day, COUNT(*) n FROM ai_usage WHERE at>=? AND (user_id IS NULL OR ${people("user_id")}) GROUP BY day`, since),
    rows(db, `SELECT status, currency, COUNT(*) n, SUM(amount) amount FROM pay_orders WHERE ${people("user_id")} GROUP BY status, currency`),
    one(db, `SELECT COUNT(*) n FROM account_suspensions WHERE lifted_at IS NULL`),
  ]);
  /* visits.js: page loads and first loads of the day, by country and region (no one is told apart) */
  const sinceDay = seriesStart(now, days);
  const [visitTotals, visitCountries, visitRegions, visitDays] = await Promise.all([
    one(db, `SELECT SUM(views) views, SUM(visitors) visitors, SUM(CASE WHEN day=? THEN views END) views_today,
        SUM(CASE WHEN day=? THEN visitors END) visitors_today, COUNT(DISTINCT CASE WHEN country<>'XX' THEN country END) countries
      FROM visit_days WHERE day>=?`, today, today, sinceDay),
    rows(db, `SELECT country, SUM(views) views, SUM(visitors) visitors FROM visit_days WHERE day>=?
      GROUP BY country ORDER BY visitors DESC, views DESC, country LIMIT 30`, sinceDay),
    rows(db, `SELECT country, region, SUM(views) views, SUM(visitors) visitors FROM visit_days WHERE day>=? AND region<>''
      GROUP BY country, region ORDER BY visitors DESC, views DESC, country, region LIMIT 30`, sinceDay),
    rows(db, `SELECT day, SUM(visitors) n, SUM(views) v FROM visit_days WHERE day>=? GROUP BY day`, sinceDay),
  ]);
  /* anyone graded at least once, in the exam mode or on a monthly problem */
  const anyGraded = await one(db, `SELECT COUNT(*) n FROM (
      SELECT user_id FROM lab_sessions WHERE status='graded' UNION SELECT user_id FROM submissions WHERE status='graded') g
    WHERE ${people("g.user_id")}`);
  /* the learning funnel: of the people who signed up on HaslaLab, how many found their level (the placement test),
     solved a real problem after it, came back on a second day, and practised in the last 7 days. A "real" answer is
     any practice record outside the placement test. Weekly cohorts by sign-up week (Monday, Korean time). */
  const [funnel, cohorts] = await Promise.all([
    one(db, `WITH lab AS (SELECT u.id FROM users u JOIN account_signup_sources s ON s.user_id=u.id
          WHERE s.source='lab' AND u.deleted=0 AND u.role<>'admin' AND u.created_at>=?),
        a AS (SELECT user_id, SUM(mode='diag') diag, SUM(mode<>'diag' AND result<>'place') real,
          COUNT(DISTINCT CASE WHEN mode<>'diag' AND result<>'place' THEN ${day("created_at")} END) real_days,
          MAX(CASE WHEN mode<>'diag' AND result<>'place' THEN created_at END) last_real
          FROM practice_attempts GROUP BY user_id)
      SELECT COUNT(*) signed, SUM(COALESCE(a.diag,0)>0) placed, SUM(COALESCE(a.real,0)>0) first_real,
        SUM(COALESCE(a.real_days,0)>=2) second_day, SUM(COALESCE(a.real,0)>=10) ten, SUM(COALESCE(a.last_real,0)>=?) active_7d
      FROM lab LEFT JOIN a ON a.user_id=lab.id`, since, d7),
    rows(db, `WITH lab AS (SELECT u.id, date(u.created_at,'unixepoch',${KST},'weekday 1','-7 days') wk FROM users u
          JOIN account_signup_sources s ON s.user_id=u.id WHERE s.source='lab' AND u.deleted=0 AND u.role<>'admin' AND u.created_at>=?),
        a AS (SELECT user_id, SUM(mode<>'diag' AND result<>'place') real,
          COUNT(DISTINCT CASE WHEN mode<>'diag' AND result<>'place' THEN ${day("created_at")} END) real_days FROM practice_attempts GROUP BY user_id)
      SELECT wk, COUNT(*) signed, SUM(COALESCE(a.real,0)>0) first_real, SUM(COALESCE(a.real_days,0)>=2) second_day
      FROM lab LEFT JOIN a ON a.user_id=lab.id GROUP BY wk ORDER BY wk DESC LIMIT 12`, since),
  ]);
  const num = v => Number(v) || 0;
  const series = new Map();
  for (let i = days - 1; i >= 0; i--) { const d = new Date((now + 9 * 3600 - i * 86400) * 1000).toISOString().slice(0, 10); series.set(d, { day: d, visitors: 0, views: 0, signups: 0, signup_lab: 0, signup_nonsul: 0, signup_unknown: 0, lab: 0, monthly: 0, ai: 0 }); }
  for (const r of visitDays) if (series.has(r.day)) Object.assign(series.get(r.day), { visitors: num(r.n), views: num(r.v) });
  for (const r of signupDays) {
    const entry = series.get(r.day);
    if (entry) { entry.signups += num(r.n); entry['signup_' + r.source] = num(r.n); }
  }
  for (const [list, key] of [[labDays, "lab"], [monthlyDays, "monthly"], [aiDays, "ai"]])
    for (const r of list) if (series.has(r.day)) series.get(r.day)[key] = num(r.n);
  const statuses = Object.fromEntries(lab.map(r => [r.status, { all: num(r.n), people: num(r.people) }]));
  return {
    generated_at: now, today, days,
    users: { created: num(users.created), active: num(users.active), deleted: num(users.deleted), suspended: num(users.suspended),
      suspended_open: num(suspended.n), admins: num(users.admins), people: num(users.people), pending_username: num(users.pending_username),
      new_today: num(users.new_today), new_7d: num(users.new_7d), new_period: num(users.new_period),
      methods: Object.fromEntries(methods.filter(r => num(r.n)).map(r => [r.method, num(r.n)])) },
    signup_sources: Object.fromEntries(['lab', 'nonsul', 'unknown'].map(source => {
      const r = signupSources.find(row => row.source === source) || {};
      return [source, { active: num(r.active), today: num(r.today), week: num(r.week), period: num(r.period) }];
    })),
    graded: { people: num(anyGraded.n) },
    lab: { graded: num(labPeople.graded), graded_people: num(labPeople.graded_people), graded_24h: num(labPeople.graded_24h), graded_7d: num(labPeople.graded_7d),
      statuses, exams: labExams.map(r => ({ exam_key: r.exam_key, graded: num(r.n), people: num(r.people) })) },
    monthly: { submitted: num(monthly.submitted), graded: num(monthly.graded), graded_people: num(monthly.graded_people), waiting: num(monthly.waiting) },
    ai: { asked: num(ai.asked), guests: num(ai.guests), members: num(ai.members), member_people: num(ai.member_people), asked_7d: num(ai.asked_7d), blocked: num(ai.blocked) },
    visits: { views: num(visitTotals.views), visitors: num(visitTotals.visitors), views_today: num(visitTotals.views_today), visitors_today: num(visitTotals.visitors_today),
      countries: num(visitTotals.countries),
      by_country: visitCountries.map(r => ({ country: r.country, views: num(r.views), visitors: num(r.visitors) })),
      by_region: visitRegions.map(r => ({ country: r.country, region: r.region, views: num(r.views), visitors: num(r.visitors) })) },
    funnel: { signed: num(funnel.signed), placed: num(funnel.placed), first_real: num(funnel.first_real), second_day: num(funnel.second_day),
      ten: num(funnel.ten), active_7d: num(funnel.active_7d),
      weeks: cohorts.map(r => ({ week: r.wk, signed: num(r.signed), first_real: num(r.first_real), second_day: num(r.second_day) })) },
    pay: pay.map(r => ({ status: r.status, currency: r.currency, orders: num(r.n), amount: num(r.amount) })),
    series: [...series.values()],
  };
}
