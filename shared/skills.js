// Labels skills so a recruiter can scan them, leading with the group the job cares about.
import { covers } from "./ground.js";

const GROUPS = {
  "AI and LLM": ["rag", "retrieval-augmented generation", "vector search", "embeddings", "chromadb", "pinecone", "pgvector", "groq", "groq api", "openai", "anthropic", "langchain", "langgraph", "llm", "prompt engineering", "vector database", "semantic search", "mcp"],
  "Evaluation and QA": ["ai evaluation", "llm evals", "llm evaluation", "prompt adherence checks", "rubric-based scoring", "data annotation", "code review", "debugging", "test case execution", "defect reporting", "pytest", "postman", "selenium", "playwright", "jira", "quality assurance"],
  "Languages": ["python", "javascript", "typescript", "sql", "html", "css", "java", "go"],
  "Web and backend": ["fastapi", "react", "next.js", "node.js", "express", "rest apis", "vite", "tailwind", "sqlalchemy", "flask", "django"],
  "Databases": ["postgresql", "sqlite", "mongodb", "mysql", "supabase"],
  "Design": ["adobe photoshop", "adobe illustrator", "photoshop", "illustrator", "figma", "technical illustration"],
  "Tools": ["pandas", "git", "github", "docker", "vercel", "technical documentation", "linux", "excel"],
};

const ORDER = {
  ai_engineering: ["AI and LLM", "Languages", "Web and backend", "Databases", "Evaluation and QA", "Tools"],
  software: ["Languages", "Web and backend", "Databases", "Tools", "AI and LLM", "Evaluation and QA"],
  ai_evaluation: ["Evaluation and QA", "Languages", "AI and LLM", "Design", "Tools"],
  qa: ["Evaluation and QA", "Languages", "Tools", "Web and backend", "Databases"],
  technical_writing: ["Tools", "Languages", "Web and backend", "Evaluation and QA"],
  support: ["Tools", "Languages", "Evaluation and QA", "Databases", "Web and backend"],
  design: ["Design", "Tools"],
  general: ["Languages", "Evaluation and QA", "Web and backend", "AI and LLM", "Tools"],
};

export const FAMILIES = Object.keys(ORDER);

const groupOf = (skill) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(skill.toLowerCase())) || "Other";

// The same skill written two ways is listed once.
const SAME_SKILL = [["rag", "retrieval-augmented generation"], ["ai evaluation", "llm evaluation", "llm evals"], ["photoshop", "adobe photoshop"]];

/** A post called "AI Quality Analyst" is evaluation work even if the AI filed it elsewhere. */
export function familyFor(role, family) {
  if (FAMILIES.includes(family) && family !== "general" && family !== "support") return family;
  const title = String(role);
  if (/\b(evaluat\w*|annotat\w*|rater|ai trainer|data trainer|(ai|llm) quality)\b/i.test(title)) return "ai_evaluation";
  if (/\b(qa|quality|test\w*)\b/i.test(title)) return "qa";
  return FAMILIES.includes(family) ? family : "general";
}

export function groupSkills(all, softSkills, family, requirements = []) {
  const has = new Set(all.map((s) => s.toLowerCase()));
  const skills = all.filter((s) => !SAME_SKILL.some((names) => {
    const first = names.find((n) => has.has(n));
    return names.includes(s.toLowerCase()) && s.toLowerCase() !== first;
  }));
  const wanted = (s) => (requirements.some((r) => covers(s, r.term) || covers(r.term, s)) ? 1 : 0);
  const byWanted = (list) => [...list].sort((a, b) => wanted(b) - wanted(a));
  const order = ORDER[family] || ORDER.general;
  const names = [...order, ...Object.keys(GROUPS).filter((g) => !order.includes(g)), "Other"];
  const out = [];
  for (const label of names) {
    let items = byWanted(skills.filter((s) => groupOf(s) === label));
    // Groups outside this job's field appear only if the post asks for something in them.
    if (!order.includes(label) && label !== "Other") items = items.filter(wanted);
    if (items.length) out.push({ label, items: items.slice(0, 9).join(", ") });
  }
  if (softSkills?.length) out.push({ label: "Strengths", items: byWanted(softSkills).slice(0, 5).join(", ") });
  return out.slice(0, 7);
}
