// Collects one year of GitHub activity and reduces it to totals.
//
// This counts commits, pull requests and issues directly instead of reading
// GitHub's contribution calendar, because the calendar returns 0 for this account.
// Only totals leave this file: no repo names, so private work stays private.
import { execFileSync } from "node:child_process";

const API = "https://api.github.com";

function getToken() {
  const fromEnv = process.env.WRAPPED_TOKEN || process.env.GH_TOKEN;
  if (fromEnv) return fromEnv;
  if (process.env.CI) throw new Error("WRAPPED_TOKEN is not set. See SETUP.md.");
  return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
}

function client(token) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "github-wrapped",
  };
  async function get(url, { emptyOn = [] } = {}) {
    for (let attempt = 1; ; attempt++) {
      let res;
      try {
        res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
      } catch (err) {
        if (attempt < 4) { await sleep(attempt * 1000); continue; }
        throw err;
      }
      if (res.ok) return { body: await res.json(), next: nextLink(res) };
      if (emptyOn.includes(res.status)) return { body: [], next: null };
      if ((res.status >= 500 || res.status === 429) && attempt < 4) { await sleep(attempt * 2000); continue; }
      throw new Error(`GitHub returned ${res.status} for ${new URL(url).pathname}`);
    }
  }
  async function all(path, opts) {
    const out = [];
    for (let url = API + path; url; ) {
      const { body, next } = await get(url, opts);
      out.push(...(Array.isArray(body) ? body : body.items));
      url = next;
    }
    return out;
  }
  return { get, all };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nextLink = (res) => res.headers.get("link")?.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n]); }
  }));
  return out;
}

// Splits a timestamp into calendar parts in the configured timezone.
function localiser(timeZone) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  });
  return (value) => {
    const p = Object.fromEntries(fmt.formatToParts(new Date(value)).map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
  };
}

const DAY = 86_400_000;
const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);

export async function fetchStats({ login, year, timezone }) {
  const gh = client(getToken());
  const local = localiser(timezone);
  const today = local(Date.now()).date;
  if (year === "auto") year = Number(today.slice(0, 4));
  const inYear = (d) => d.startsWith(`${year}-`);
  // Ask for a day either side, then filter by local date.
  const since = new Date(Date.UTC(year, 0, 1) - DAY).toISOString();
  const until = new Date(Date.UTC(year + 1, 0, 1) + DAY).toISOString();

  const repos = await gh.all("/user/repos?per_page=100&affiliation=owner,collaborator,organization_member");
  const active = repos.filter((r) => r.pushed_at >= since);

  const seen = new Set();
  const events = [];
  const perRepo = await mapLimit(active, 8, async (repo) => {
    // 409 means the repo is empty.
    const commits = await gh.all(
      `/repos/${repo.full_name}/commits?per_page=100&author=${login}&since=${since}&until=${until}`,
      { emptyOn: [409] },
    );
    const mine = commits.map((c) => ({ sha: c.sha, ...local(c.commit.author.date) })).filter((c) => inYear(c.date));
    const languages = mine.length ? (await gh.get(`${API}/repos/${repo.full_name}/languages`)).body : {};
    return { mine, languages };
  });

  const langScore = {};
  let reposTouched = 0, commits = 0;
  for (const { mine, languages } of perRepo) {
    if (!mine.length) continue;
    reposTouched++;
    for (const c of mine) {
      if (seen.has(c.sha)) continue; // the same commit can live in copied repos
      seen.add(c.sha);
      commits++;
      events.push(c);
    }
    // Weight languages by commits, so one big repo does not drown out the rest.
    const bytes = Object.values(languages).reduce((a, b) => a + b, 0);
    for (const [name, size] of Object.entries(languages)) {
      langScore[name] = (langScore[name] ?? 0) + (size / bytes) * mine.length;
    }
  }

  const range = `${addDays(`${year}-01-01`, -1)}..${addDays(`${year}-12-31`, 1)}`;
  const search = async (type) =>
    (await gh.all(`/search/issues?per_page=100&q=${encodeURIComponent(`author:${login} type:${type} created:${range}`)}`))
      .map((x) => local(x.created_at)).filter((x) => inYear(x.date));
  const prs = await search("pr");
  const issues = await search("issue");
  events.push(...prs, ...issues);

  if (!events.length) throw new Error("No activity found. Keeping the existing cards.");

  const publicRepos = repos.filter((r) => !r.private && !r.fork && r.owner.login.toLowerCase() === login.toLowerCase());

  return {
    year, today, commits, reposTouched,
    prs: prs.length,
    issues: issues.length,
    stars: publicRepos.reduce((n, r) => n + r.stargazers_count, 0),
    publicRepos: publicRepos.length,
    ...summarise(events, year, today),
    languages: topLanguages(langScore),
  };
}

export function summarise(events, year, today) {
  const days = {}, months = Array(12).fill(0), weekdays = Array(7).fill(0), hours = Array(24).fill(0);
  for (const { date, hour } of events) {
    days[date] = (days[date] ?? 0) + 1;
    months[Number(date.slice(5, 7)) - 1]++;
    weekdays[new Date(date).getUTCDay()]++;
    hours[hour]++;
  }
  const last = today < `${year}-12-31` ? today : `${year}-12-31`;
  let longestStreak = 0, run = 0;
  for (let d = `${year}-01-01`; d <= last; d = addDays(d, 1)) {
    run = days[d] ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }
  // A quiet today does not end a streak until the day is over.
  let currentStreak = 0;
  for (let d = days[last] ? last : addDays(last, -1); days[d]; d = addDays(d, -1)) currentStreak++;

  const [busiestDate, busiestCount] = Object.entries(days).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return {
    total: events.length, days, months, weekdays, hours, longestStreak, currentStreak,
    activeDays: Object.keys(days).length,
    busiest: { date: busiestDate, count: busiestCount },
  };
}

function topLanguages(score, keep = 4) {
  const total = Object.values(score).reduce((a, b) => a + b, 0);
  const sorted = Object.entries(score).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, share: n / total }));
  const rest = sorted.slice(keep).reduce((n, l) => n + l.share, 0);
  return rest > 0 ? [...sorted.slice(0, keep), { name: "Other", share: rest }] : sorted;
}
