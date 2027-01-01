// Public GitHub API, called from the browser. Limit: 60 requests an hour.
async function get(path, accept = "application/vnd.github+json") {
  const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: accept } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(res.status === 403 || res.status === 429 ? "GitHub's hourly limit was reached. Try again later." : `GitHub error ${res.status}`);
  return accept.includes("raw") ? res.text() : res.json();
}

export async function listRepos(user) {
  const repos = await get(`/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=100`);
  if (!repos) throw new Error("No GitHub user with that name.");
  return repos.filter((r) => !r.fork).map((r) => ({ name: r.name, description: r.description || "", language: r.language || "", url: r.html_url }));
}

export async function repoDetails(user, repo) {
  const base = `/repos/${encodeURIComponent(user)}/${encodeURIComponent(repo.name)}`;
  const [readme, languages] = await Promise.all([get(`${base}/readme`, "application/vnd.github.raw+json"), get(`${base}/languages`)]);
  if (!readme && !repo.description) throw new Error(`${repo.name} has no README or description to read.`);
  // "# SQLEval" in the README gives the proper spelling of a repo called "sqleval".
  const heading = readme?.match(/^#\s+(.+)$/m)?.[1].replace(/[*_`]/g, "").split(/\s*[:|(-]\s/)[0].trim();
  const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const title = heading && squash(heading) === squash(repo.name) ? heading : repo.name;
  return { name: repo.name, title, description: repo.description, languages: Object.keys(languages || {}), readme: (readme || "").slice(0, 8000) };
}
