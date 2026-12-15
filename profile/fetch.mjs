import fs from 'node:fs/promises';
import path from 'node:path';

const username = JSON.parse(await fs.readFile(new URL('./config.json', import.meta.url), 'utf8')).username;
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set; skipping GitHub data fetch. Renderer will use labelled sample data.');
  process.exit(0);
}

const query = `query Profile($login: String!) {
  user(login: $login) {
    name login followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount nodes { name stargazerCount primaryLanguage { name color } languages(first: 20, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } } }
    }
    pullRequests: pullRequests(first: 1, states: [OPEN, CLOSED, MERGED]) { totalCount }
    issues: issues(first: 1, states: [OPEN, CLOSED]) { totalCount }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards-builder' },
  body: JSON.stringify({ query, variables: { login: username } })
});
if (!res.ok) throw new Error(`GitHub API returned ${res.status}: ${await res.text()}`);
const payload = await res.json();
if (payload.errors?.length) throw new Error(payload.errors.map(e => e.message).join('; '));
const u = payload.data.user;
if (!u) throw new Error(`GitHub user ${username} was not found.`);

const days = u.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
let longest = 0, run = 0, streakStart = null, bestStart = null, bestEnd = null;
for (const day of days) {
  if (day.contributionCount > 0) {
    if (!run) streakStart = day.date;
    run++;
    if (run > longest) { longest = run; bestStart = streakStart; bestEnd = day.date; }
  } else run = 0;
}
let current = 0;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount > 0) current++;
  else if (i !== days.length - 1) break;
}
const languageMap = new Map();
for (const repo of u.repositories.nodes) for (const edge of repo.languages.edges) {
  const old = languageMap.get(edge.node.name) || { name: edge.node.name, color: edge.node.color, size: 0 };
  old.size += edge.size; languageMap.set(edge.node.name, old);
}
const languages = [...languageMap.values()].sort((a,b) => b.size-a.size).slice(0, 5);
const commits = await (async () => {
  const q = `query($q:String!){ search(query:$q,type:COMMIT,first:1){issueCount} }`;
  const r = await fetch('https://api.github.com/graphql', { method:'POST', headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','User-Agent':'profile-cards-builder'}, body:JSON.stringify({query:q,variables:{q:`author:${username}`}}) });
  if (!r.ok) return null; const j=await r.json(); return j.data?.search?.issueCount ?? null;
})();
const data = {
  fetchedAt: new Date().toISOString(), username,
  commits, prs: u.pullRequests.totalCount, issues: u.issues.totalCount,
  stars: u.repositories.nodes.reduce((s,r)=>s+r.stargazerCount,0), repos: u.repositories.totalCount,
  followers: u.followers.totalCount,
  contributions: u.contributionsCollection.contributionCalendar.totalContributions,
  currentStreak: current, longestStreak: longest, longestStart: bestStart, longestEnd: bestEnd,
  days, languages
};
await fs.mkdir(new URL('./data/', import.meta.url), { recursive: true });
await fs.writeFile(new URL('./data/github.json', import.meta.url), JSON.stringify(data, null, 2));
console.log(`Saved public GitHub profile data for ${username}.`);
