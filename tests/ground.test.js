import { familyFor } from "../shared/skills.js";
import test from "node:test";
import assert from "node:assert/strict";
import { problems, hasTerm } from "../shared/ground.js";
import { plain } from "../shared/text.js";
import { evidenceLines, settle, score, hash, verdict } from "../shared/fit.js";
import { draftCV, applyWriting, activeBullets, trimOnce } from "../shared/select.js";
import { review } from "../shared/review.js";
import { analyzeJob, writeCV, importExperience } from "../api/_grounded.js";
import { eligibility, rank, titleMatches, SOURCES } from "../api/_jobs.js";
import { researchCompany, writeEmail } from "../api/_outreach.js";
import { publicURL, pageText, pageLinks } from "../api/_site.js";
import { checkEmail, withProof, proofSentence, closestProof } from "../shared/outreach.js";

const source = "QA Engineer. TELUS. Executed test cases and checked outputs against requirements, logging defects with clear steps to reproduce. Reviewed 500 outputs in Python.";

test("rejects invented numbers, tools, seniority and buzzwords", () => {
  assert.deepEqual(problems("Executed test cases and logged defects with clear steps to reproduce.", source), []);
  for (const bad of ["Executed 2,000 test cases.", "Logged defects in Jira.", "Led testing of outputs.", "Leveraged test cases."]) assert.ok(problems(bad, source).length, bad);
});

test("terms are whole words, and look-alike characters are normalised", () => {
  assert.equal(hasTerm("JavaScript apps", "Java"), false);
  assert.equal(plain("hands\u2011on text\u2010to\u2013SQL\u202Fnow"), "hands-on text-to-SQL now");
});

const role = (id, title, bullets) => ({ id, title, company: "Co", bullets });
const me = {
  basics: { summary: "AI engineer. I build RAG tools.", phone: "0901234567890" }, maxExperience: 3,
  skills: ["Photoshop", "Python", "RAG", "Rubric-based scoring"], softSkills: ["Written English", "Attention to detail"],
  experience: [role("new", "Product Engineer", ["Built a RAG platform in Python."]), role("art", "Illustrator", ["Drew wheels."]), role("qa", "QA Engineer", ["Ran test cases."]), role("ev", "AI Evaluator", ["Reviewed 500 outputs against rubrics."])],
  projects: [{ id: "p1", name: "sqleval", stack: "Python, CSS, HTML, FastAPI", bullets: ["Runs SQL.", "Built in Python.", "Has a logo."] }],
  education: [{ degree: "Computer Science", school: "University Of Illorin" }], certifications: [],
};
const lines = evidenceLines(me);
const id = (text) => lines.find((l) => l.text === text).id;
const reqs = settle([
  { term: "Python", kind: "hard", must: true, level: "none", lines: [] },
  { term: "model output review", kind: "hard", must: true, level: "strong", quote: "Reviewed 500 outputs", lines: [id("Reviewed 500 outputs against rubrics.")] },
  { term: "Kubernetes", kind: "hard", must: false, level: "strong", lines: ["E999"] },
  { term: "strong written communication", kind: "soft", must: false, level: "none", lines: [] },
], lines, me.softSkills);
const analysis = { role: "AI Evaluator", family: "ai_evaluation", requirements: reqs, lines, score: score(reqs) };

test("the score comes from evidence that really exists", () => {
  assert.deepEqual(reqs.map((r) => r.level), ["strong", "strong", "none", "partial"]);
  assert.equal(analysis.score, score(reqs));
  assert.equal(analysis.score, 76);
  assert.equal(hash("same"), hash("same"));
});

test("the draft suits the job and keeps your words", () => {
  const draft = draftCV(me, analysis);
  assert.equal(draft.headline, "AI Evaluation Specialist");
  assert.deepEqual(draft.experience.filter((e) => e.on).map((e) => e.id), ["new", "qa", "ev"]);
  assert.equal(draft.experience[3].bullets[0].text, "Reviewed 500 outputs against rubrics.");
  assert.equal(draft.skillGroups[0].label, "Evaluation and QA");
  assert.equal(draft.skillGroups.at(-1).label, "Strengths");
  assert.equal(draft.projects[0].bullets.filter((b) => b.on).length, 2);
});

test("writing changes only what passed, and can remove entries", () => {
  const draft = draftCV(me, analysis);
  const out = applyWriting(draft, { bullets: { "new:0": "New wording." }, remove: ["p1"] });
  assert.equal(out.experience[0].bullets[0].text, "New wording.");
  assert.equal(out.experience[0].bullets[0].original, "Built a RAG platform in Python.");
  assert.equal(out.projects[0].on, false);
  assert.ok(activeBullets(out).every((b) => !b.key.startsWith("p1:")));
});

const fake = (writer, flagged = []) => ({ askJSON: async (_, o) => (o.role === "checker" ? { unsupported: flagged } : writer) });
const input = { facts: "AI engineer. Built a RAG platform in Python. Reviewed 500 outputs.", voice: "AI engineer. I build RAG tools.", bullets: [{ key: "a:0", text: "Reviewed 500 outputs against rubrics." }, { key: "a:1", text: "Built a command-line interface." }] };

test("fact check: rewording passes, inventions do not", async () => {
  const out = await writeCV(input, fake({
    summary: "AI engineer who builds RAG tools in Python. Reviewed 500 outputs. Runs Kubernetes daily.",
    bullets: [{ key: "a:0", text: "Checked outputs against rubrics." }, { key: "a:1", text: "Built a CLI." }],
  }));
  assert.equal(out.summary, "AI engineer who builds RAG tools in Python. Reviewed 500 outputs.");
  assert.deepEqual(out.bullets, { "a:1": "Built a CLI." });
  assert.equal(out.rejected.length, 2); // dropped number, invented tool
});

test("fact check: the second model can veto, and nothing unchecked is used", async () => {
  const writer = { summary: "AI engineer. I build tools.", bullets: [{ key: "a:1", text: "Built a command-line interface for production teams." }] };
  const vetoed = await writeCV(input, fake(writer, [{ key: "a:1", phrase: "production teams" }]));
  assert.deepEqual(vetoed.bullets, {});
  const broken = await writeCV(input, { askJSON: async (_, o) => { if (o.role === "checker") throw new Error("down"); return writer; } });
  assert.equal(broken.unchecked, true);
  assert.equal(broken.summary, "");
});

test("job analysis keeps only what the post says", async () => {
  const out = await analyzeJob({ jobDescription: "We need Python.", lines: [] }, { askJSON: async () => ({ company: "Google", family: "nonsense", requirements: [{ term: "Python" }, { term: "Kubernetes" }] }) });
  assert.equal(out.company, "");
  assert.equal(out.family, "general");
  assert.deepEqual(out.requirements.map((r) => r.term), ["Python"]);
});

test("review flags location and presentation", () => {
  const cv = { summary: "x", skills: ["Python"], experience: [], projects: me.projects, education: me.education };
  const text = review({ cv, profile: me, analysis, jd: "Location: New York City\nBuild things.", pages: 2 }).map((n) => n.text).join(" | ");
  for (const part of ["New York City", "sqleval", "degree type", "Ilorin", "+234", "2 pages"]) assert.ok(text.includes(part), part);
});

test("import blanks dates that were not written", async () => {
  const out = await importExperience({ text: "QA Engineer at TELUS. Executed test cases." }, { askJSON: async () => ({ experience: [{ title: "QA Engineer", company: "TELUS", start: "Jan 2020", bullets: ["Executed test cases."] }] }) });
  assert.equal(out.experience[0].start, "");
  assert.equal(out.rejected.length, 1);
});

test("job titles match their other names", () => {
  assert.ok(titleMatches("Backend Developer (Remote)", ["backend engineer"]));
  assert.ok(titleMatches("Freelance AI Trainer - Python", ["ai evaluator"]));
  assert.ok(titleMatches("Back-End Engineer", ["backend developer"]));
  assert.equal(titleMatches("Sales Engineer", ["qa engineer"]), false);
});

test("location filter and per-source report", () => {
  assert.equal(eligibility({ location: "Anywhere in the World" }), "open");
  assert.equal(eligibility({ location: "USA Only" }), "excluded");
  assert.equal(eligibility({ location: "Worldwide", description: "You must be located in the US." }), "excluded");
  const rss = `<rss><item><title>Acme: AI Engineer</title><link>https://weworkremotely.com/x</link><region><![CDATA[Anywhere in the World]]></region><description>&lt;p&gt;Python&lt;/p&gt;</description></item></rss>`;
  const wwr = SOURCES["We Work Remotely"].parse(rss);
  const out = rank([...wwr, ...SOURCES.Remotive.parse({ jobs: [{ title: "Chef", company_name: "C", url: "https://c.co", candidate_required_location: "Worldwide" }] })], { titles: ["AI Engineer"], skills: ["Python"] });
  assert.deepEqual(out.jobs.map((j) => [j.company, j.access, j.matched[0]]), [["Acme", "open", "Python"]]);
  assert.equal(out.report.Remotive.otherTitle, 1);
});

test("the summary is checked against the whole profile", async () => {
  const facts = `${"Filler sentence about drawing. ".repeat(80)}Built a RAG platform in Python. Reviewed 500 outputs.`;
  let seen = "";
  const model = { askJSON: async (prompt, o) => { if (o.role === "checker") { seen = prompt; return { unsupported: [] }; } return { summary: "I built a RAG platform in Python. I reviewed 500 outputs." }; } };
  const out = await writeCV({ facts, bullets: [] }, model);
  assert.ok(seen.includes("Reviewed 500 outputs."));
  assert.ok(out.summary);
});

test("fitting a page trims projects first and never empties the CV", () => {
  let draft = draftCV(me, analysis);
  const first = trimOnce(draft);
  assert.equal(first.projects[0].bullets.filter((b) => b.on).length, 1);
  for (let next = draft; next; next = trimOnce(next)) draft = next;
  assert.ok(draft.projects.some((p) => p.on));
  assert.ok(draft.experience.filter((e) => e.on).every((e) => e.bullets.some((b) => b.on)));
});

test("a skills list or an unproven claim is not full evidence", () => {
  const out = settle([
    { term: "Photoshop", kind: "hard", must: true, level: "strong", lines: [] },
    { term: "video editing", kind: "hard", must: true, level: "strong", quote: "edited many videos", lines: [id("Drew wheels.")] },
  ], lines);
  assert.deepEqual(out.map((r) => r.level), ["partial", "none"]);
  assert.equal(verdict({ requirements: out, score: score(out) }).label, "Apply with care");
  assert.equal(verdict(analysis, ["US only"]).label, "Check first");
});

test("one job board cannot crowd out the others", () => {
  const many = Array.from({ length: 100 }, (_, i) => ({ title: `AI Engineer ${i}`, company: `H${i}`, url: `https://h.co/${i}`, location: "Worldwide", date: "", description: "Python", source: "Himalayas" }));
  const one = { title: "AI Engineer", company: "R", url: "https://r.co", location: "", date: "", description: "", source: "Remotive" };
  const out = rank([...many, one], { titles: ["AI Engineer"], skills: ["Python"] });
  assert.equal(out.jobs.length, 80);
  assert.equal(out.report.Remotive.shown, 1);
});

const sitePages = [{ url: "https://acme.io/", text: "Acme answers questions from your contracts using AI.\nUsed by legal teams." }];

test("company research keeps only what their pages say", async () => {
  const model = { askJSON: async () => ({ summary: "Contract Q&A.", facts: [{ fact: "Answers from contracts", quote: "answers questions from your contracts", source: 0 }, { fact: "Raised money", quote: "raised five million dollars", source: 0 }],
    problems: [{ problem: "Answers may be unsupported.", solution: "Test with a golden set.", quote: "answers questions from your contracts", lines: ["E1"] }, { problem: "Slow.", solution: "Cache.", quote: "our app is very slow", lines: ["E1"] }] }) };
  const out = await researchCompany({ website: "acme.io", lines: [{ id: "E1", text: "Built RAG." }] }, model, async () => sitePages);
  assert.equal(out.facts.length, 1);
  assert.deepEqual(out.problems.map((p) => [p.problem, p.seen]), [["Answers may be unsupported.", false]]);
});

test("only public web addresses are read", async () => {
  const to = (address) => async () => [{ address }];
  assert.equal((await publicURL("acme.io", to("93.184.216.34"))).href, "https://acme.io/");
  for (const [url, ip] of [["http://localhost", "127.0.0.1"], ["http://169.254.169.254", "1.1.1.1"], ["file:///etc/passwd", "1.1.1.1"], ["evil.com", "10.0.0.5"], ["evil.com", "::ffff:127.0.0.1"], ["acme.io:8080", "1.1.1.1"]]) await assert.rejects(publicURL(url, to(ip)), url);
  assert.deepEqual(pageLinks('<a href="/about">a</a><a href="https://other.com/about">b</a><a href="/logo.png">c</a>', new URL("https://acme.io/")), ["https://acme.io/about"]);
  assert.equal(pageText("<title>Acme</title><script>bad()</script><p>We &amp; you</p>"), "Acme\nWe & you");
});

test("email rules catch generic and untrue drafts", () => {
  const context = { company: "Acme", facts: ["answers questions from your contracts"], sources: "Built RAG with citations.", greeting: "Hi Ada," };
  const good = { subject: "Checking contract answers", body: "Acme answers questions from contracts, so one wrong date could cost a legal team real trouble. I could build a small test set from sample contracts, run your answers against it and show where the citations do not support them. I have built retrieval with page citations before. Would a one-page example help?" };
  assert.deepEqual(checkEmail(good, context).filter((c) => !c.pass), []);
  const bad = { subject: "Job opportunity!", body: "I hope this finds you well. I tried your product and was impressed. I raised accuracy 40%." };
  const failed = checkEmail(bad, context).filter((c) => !c.pass).map((c) => c.name);
  for (const name of ["Opens with them", "Length", "One ask", "Subject", "No filler or flattery", "Honest about testing", "No made-up numbers"]) assert.ok(failed.includes(name), name);
});

test("an email with faults is rewritten once and your proof is used word for word", async () => {
  let drafts = 0;
  const model = { askJSON: async (_, o) => (o.role === "checker" ? { unsupported: drafts === 1 ? ["used by 500 firms"] : [] } : (drafts++, { subject: "Contract answers", body: "Acme is used by 500 firms. In a recent project I built a service that does everything. Would this help?", followUp: "a", note: "Hi [Name], hello." })) };
  const out = await writeEmail({ company: "Acme", person: "Ada", proofLine: "I built SheetWise.", problem: { quote: "q", steps: [] } }, model);
  assert.equal(drafts, 2);
  assert.equal(out.body, "Acme is used by 500 firms. I built SheetWise. Would this help?");
  assert.equal(out.note, "Hi Ada, hello.");
  assert.equal(out.followUps.length, 2);
});

test("claims about you come only from you", () => {
  assert.equal(withProof("Your totals can be wrong. I have built tools like this. I would check order IDs. Shall I send a note?", "I built SheetWise."), "Your totals can be wrong. I would check order IDs. I built SheetWise. Shall I send a note?");
  assert.equal(proofSentence("Scores AI answers against rubrics.", "Rubriq: AI answer evaluation tool"), "I built Rubriq, which scores AI answers against rubrics.");
  assert.equal(proofSentence("Evaluated 80+ code submissions."), "I evaluated 80+ code submissions.");
});

test("pasted research is used even when the website is long, and is marked", async () => {
  let seen = "";
  const model = { askJSON: async (p) => { seen = p; return { facts: [{ fact: "Raised a seed round", quote: "raised a seed round in June", source: 0 }], problems: [] }; } };
  const long = Array.from({ length: 6 }, (_, i) => ({ url: `https://acme.io/${i}`, text: "words about the product ".repeat(120) }));
  const out = await researchCompany({ website: "acme.io", about: "Acme raised a seed round in June." }, model, async () => long);
  assert.ok(seen.includes("raised a seed round in June"));
  assert.equal(out.facts[0].url, "your research");
});

test("technical words are caught and the closest proof is suggested", () => {
  const draft = { subject: "Repeated order", body: "I would hash each CSV row via the existing FastAPI endpoint." };
  const plain = checkEmail(draft, { observation: "I uploaded a sales sheet." }).find((c) => c.name === "Plain words");
  assert.equal(plain.pass, false);
  assert.ok(checkEmail(draft, { observation: "Their FastAPI endpoint takes CSV and could hash it." }).find((c) => c.name === "Plain words").pass);
  const work = [{ text: "Implemented a RAG pipeline with ChromaDB." }, { text: "PayFlow | Stops the same sales transaction being counted twice." }];
  assert.equal(closestProof(work, "A repeated order was counted twice in the sales total").text, work[1].text);
});

test("a quality role keeps the QA job and evaluation headline", () => {
  const profile = { basics: {}, maxExperience: 3, projects: [], education: [], certifications: [], softSkills: [], skills: ["RAG", "Retrieval-augmented generation", "LLM evaluation"],
    experience: [["kevco", "AI Product Engineer", "Built an API."], ["m2", "AI Image Quality Assurance Specialist", "Evaluated visual outputs for quality."], ["m1", "AI Evaluation Specialist", "Reviewed outputs."], ["telus", "QA Engineer", "Executed test cases."]]
      .map(([id, title, b]) => ({ id, title, company: id, bullets: [b] })) };
  const lines = evidenceLines(profile);
  const cite = (id) => lines.filter((l) => l.entry === id).map((l) => l.id);
  const draft = draftCV(profile, { role: "AI Quality Analyst", family: familyFor("AI Quality Analyst", "general"), lines,
    requirements: [{ term: "AI evaluation", kind: "hard", must: true, level: "strong", lines: cite("m1") }, { term: "testing", kind: "hard", must: true, level: "strong", lines: cite("telus") }] });
  assert.deepEqual(draft.experience.filter((e) => e.on).map((e) => e.id).sort(), ["kevco", "m1", "telus"]);
  assert.equal(draft.headline, "AI Evaluation Specialist");
  assert.ok(!JSON.stringify(draft.skillGroups).includes("Retrieval-augmented"));
});
