import test from "node:test";
import assert from "node:assert/strict";
import { parseYC, rankYC, batchYear, hiringThreads, parseHN, rankHN, hnAccess } from "../api/_startups.js";

const yc = [
  { name: "Testly", one_liner: "AI evaluation for developers", website: "http://testly.dev", url: "https://www.ycombinator.com/companies/testly", team_size: 5, all_locations: "San Francisco, CA, USA; Remote", regions: ["United States of America", "Remote"], tags: ["Developer Tools"], batch: "Winter 2026", status: "Active", isHiring: true },
  { name: "BigCo", oneLiner: "AI for everyone", website: "https://big.co", teamSize: 900, regions: ["Remote"], isHiring: true },
  { name: "Office", one_liner: "AI agents", website: "https://office.co", team_size: 4, all_locations: "Boston, MA, USA", isHiring: true },
  { name: "Gone", one_liner: "AI", website: "https://gone.co", team_size: 3, status: "Inactive", isHiring: true },
  { name: "Lagos Pay", one_liner: "Payments for small businesses", website: "https://lp.ng", team_size: 20, all_locations: "Lagos, Nigeria", batch: "S22", isHiring: true },
];

test("startups are filtered by size, place, status and area, and say why", () => {
  const { companies, report } = rankYC(parseYC(yc), { areas: ["ai", "testing", "fintech"], skills: ["Python"], year: 2027 });
  assert.deepEqual(companies.map((c) => c.name).sort(), ["Lagos Pay", "Testly"]);
  assert.equal(report.tooBig, 1);
  assert.equal(report.location, 1);
  assert.equal(report.closed, 1);
  const testly = companies.find((c) => c.name === "Testly");
  assert.equal(testly.access, "remote"); // remote alone never means open to Nigeria
  assert.equal(testly.website, "https://testly.dev");
  assert.ok(testly.fits.includes("testing"));
  assert.equal(companies.find((c) => c.name === "Lagos Pay").access, "africa");
  assert.equal(batchYear("S22"), 2022);
});

const post = (id, text) => ({ objectID: id, parent_id: 100, comment_text: text, created_at: "2027-01-04T00:00:00Z" });
const hn = { hits: [
  post("1", "Acme | Backend Engineer | REMOTE (Worldwide) | https:&#x2F;&#x2F;acme.dev<p>Python and FastAPI."),
  post("2", "Usco | Engineer | Remote (US)<p>Python."),
  post("3", "Onsite Inc | Engineer | Berlin<p>Python."),
  post("4", "Quiet | Engineer | Remote<p>We use Python."),
  post("5", "I am looking for the same thing, great thread"),
  { ...post("6", "Reply | Engineer | Remote<p>Python"), parent_id: 1 },
] };

test("Hacker News posts are read from top-level comments and closed locations are dropped", () => {
  const jobs = parseHN(hn, 100);
  assert.deepEqual(jobs.map((j) => j.company), ["Acme", "Usco", "Onsite Inc", "Quiet"]);
  assert.equal(jobs[0].website, "https://acme.dev");
  assert.equal(hnAccess(jobs[0]), "open");
  assert.equal(hnAccess(jobs[1]), "excluded");
  assert.equal(hnAccess(jobs[2]), "excluded");
  assert.equal(hnAccess(jobs[3]), "unclear");
  const found = rankHN(jobs, { skills: ["Python", "FastAPI"] });
  assert.deepEqual(found.jobs.map((j) => j.company), ["Acme", "Quiet"]);
});

test("only hiring threads are read, newest first", () => {
  const threads = hiringThreads({ hits: [
    { title: "Ask HN: Who wants to be hired? (January 2027)", created_at: "2027-01-04", objectID: "a" },
    { title: "Ask HN: Who is hiring? (December 2026)", created_at: "2026-12-01", objectID: "b" },
    { title: "Ask HN: Who is hiring? (January 2027)", created_at: "2027-01-04", objectID: "c" },
  ] });
  assert.deepEqual(threads.map((t) => t.objectID), ["c", "b"]);
});
