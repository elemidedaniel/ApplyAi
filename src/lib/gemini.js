// // ─── Gemini API Client ────────────────────────────────────────────────────────
// // Model: gemini-3.8-flash
// // Docs: https://ai.google.dev/gemini-api/docs

// const API_KEY  = import.meta.env.VITE_GEMINI_API_KEY;
// const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${API_KEY}`;

// // ── Core fetch helper ─────────────────────────────────────────────────────────
// async function ask(prompt) {
//   if (!API_KEY) throw new Error("VITE_GEMINI_API_KEY is not set in .env.local");

//   const res = await fetch(ENDPOINT, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       contents: [{ parts: [{ text: prompt }] }],
//       generationConfig: {
//         temperature: 0.7,
//         maxOutputTokens: 8192,
//       },
//     }),
//   });

//   if (!res.ok) {
//     const err = await res.json().catch(() => ({}));
//     throw new Error(err?.error?.message || `Gemini API error: ${res.status}`);
//   }

//   const data = await res.json();
//   const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
//   if (!text) throw new Error("Empty response from Gemini");
//   return text.trim();
// }

// // ── JSON helper — strips markdown fences Gemini sometimes wraps around JSON ───
// async function askJSON(prompt) {
//   const raw = await ask(prompt);
//   const clean = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/,"").trim();
//   return JSON.parse(clean);
// }

// // ─────────────────────────────────────────────────────────────────────────────
// // PUBLIC API — one function per feature
// // Each function receives { resumeText, jobDescription } and returns structured data
// // ─────────────────────────────────────────────────────────────────────────────

// // ── 1. Match Score ────────────────────────────────────────────────────────────
// export async function getMatchScore({ resumeText, jobDescription }) {
//   return askJSON(`
// You are an expert ATS (Applicant Tracking System) and hiring manager.

// Analyze this resume against the job description and return ONLY valid JSON, no markdown, no explanation.

// RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// Return this exact JSON structure:
// {
//   "score": <integer 0-100>,
//   "verdict": "<one sentence overall verdict>",
//   "breakdown": {
//     "skills": { "score": <0-100>, "comment": "<string>" },
//     "experience": { "score": <0-100>, "comment": "<string>" },
//     "education": { "score": <0-100>, "comment": "<string>" },
//     "keywords": { "score": <0-100>, "comment": "<string>" }
//   },
//   "strengths": ["<string>", "<string>", "<string>"],
//   "gaps": ["<string>", "<string>", "<string>"],
//   "redFlags": ["<string>"] ,
//   "tone": {
//     "culture": "<startup|corporate|creative|technical|nonprofit>",
//     "description": "<one sentence describing company culture from the JD>"
//   }
// }
// `);
// }

// // ── 2. Tailor Resume ──────────────────────────────────────────────────────────
// export async function getTailoredResume({ resumeText, jobDescription }) {
//   return ask(`
// You are a professional resume writer and career coach with 15 years of experience.

// Rewrite the resume below so it is perfectly tailored to the job description.
// - Reorder and reword bullet points to match the JD's language and priorities
// - Inject relevant keywords naturally (do not keyword-stuff)
// - Quantify achievements wherever possible — use realistic estimates if numbers are missing
// - Keep the same person's experience — do NOT invent new jobs or qualifications
// - Make it ATS-friendly: clean formatting, no tables or graphics
// - Output the full rewritten resume as plain text, ready to copy

// ORIGINAL RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// OUTPUT: Full rewritten resume only. No preamble, no explanation.
// `);
// }

// // ── 3. Keywords ───────────────────────────────────────────────────────────────
// export async function getKeywords({ resumeText, jobDescription }) {
//   return askJSON(`
// You are an ATS expert. Analyze the resume and job description.

// RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// Return ONLY valid JSON:
// {
//   "present": ["<keyword found in both>"],
//   "missing": ["<keyword in JD but missing from resume>"],
//   "suggestions": ["<rewrite tip to naturally add a missing keyword>"]
// }
// `);
// }

// // ── 4. Cover Letter ───────────────────────────────────────────────────────────
// export async function getCoverLetter({ resumeText, jobDescription, tone = "professional" }) {
//   return ask(`
// You are an expert cover letter writer. Write a compelling, personalized cover letter.

// Tone: ${tone}
// - Do not use clichés like "I am writing to apply" or "I am a hard worker"
// - Open with a strong, specific hook that references the company or role directly
// - Reference 2–3 specific achievements from the resume that directly answer the JD's needs
// - Show genuine enthusiasm for the specific company — not generic enthusiasm
// - Close with a confident, specific call to action
// - Length: 3–4 tight paragraphs, no more

// RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// OUTPUT: The cover letter only. No subject line, no preamble.
// `);
// }

// // ── 5. Interview Questions ────────────────────────────────────────────────────
// export async function getInterviewQuestions({ resumeText, jobDescription }) {
//   return askJSON(`
// You are a senior hiring manager preparing interview questions.

// Based on the resume and job description, generate realistic interview questions this candidate is likely to face.

// RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// Return ONLY valid JSON:
// {
//   "behavioral": [
//     { "question": "<string>", "tip": "<how to answer this well based on the resume>" }
//   ],
//   "technical": [
//     { "question": "<string>", "tip": "<what the interviewer is really testing>" }
//   ],
//   "situational": [
//     { "question": "<string>", "tip": "<STAR method guidance specific to this question>" }
//   ],
//   "theyWillAsk": [
//     { "question": "<string>", "tip": "<string>" }
//   ]
// }

// Generate 3–4 questions per category.
// `);
// }

// // ── 6. LinkedIn Headline + Summary ────────────────────────────────────────────
// export async function getLinkedIn({ resumeText, jobDescription }) {
//   return askJSON(`
// You are a LinkedIn profile optimization expert.

// Rewrite the candidate's LinkedIn headline and About section to be magnetic to recruiters hiring for this type of role.

// RESUME:
// ${resumeText}

// TARGET ROLE / JD:
// ${jobDescription}

// Rules:
// - Headline: max 220 characters, keyword-rich, no generic phrases like "Seeking opportunities"
// - Summary: 3–4 short paragraphs, first-person, starts with a hook, ends with a CTA
// - Use the exact language recruiters search for

// Return ONLY valid JSON:
// {
//   "headline": "<string max 220 chars>",
//   "summary": "<full About section as a single string with paragraph breaks using \\n\\n>",
//   "skills": ["<top 10 skills to add to the Skills section>"]
// }
// `);
// }

// // ── 7. Salary Estimate ────────────────────────────────────────────────────────
// export async function getSalaryEstimate({ resumeText, jobDescription }) {
//   return askJSON(`
// You are a compensation analyst with access to current market data.

// Estimate the realistic salary range for this candidate applying to this role.

// RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// Consider: years of experience, skill level, role seniority, implied location/market from the JD.

// Return ONLY valid JSON:
// {
//   "currency": "USD",
//   "low": <integer annual>,
//   "mid": <integer annual>,
//   "high": <integer annual>,
//   "hourly": { "low": <number>, "mid": <number>, "high": <number> },
//   "level": "<Junior|Mid|Senior|Lead|Principal>",
//   "marketDemand": "<High|Medium|Low>",
//   "reasoning": "<2–3 sentences explaining the estimate>",
//   "negotiationTips": ["<tip1>", "<tip2>", "<tip3>"]
// }
// `);
// }

// // ── 8. Skill Gap Roadmap ──────────────────────────────────────────────────────
// export async function getSkillGap({ resumeText, jobDescription }) {
//   return askJSON(`
// You are a technical career coach.

// Compare the resume's skills against the job description requirements and generate a personalized skill gap roadmap.

// RESUME:
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// Return ONLY valid JSON:
// {
//   "have": ["<skill the candidate already has that the JD wants>"],
//   "missing": [
//     {
//       "skill": "<skill name>",
//       "priority": "<High|Medium|Low>",
//       "reason": "<why this matters for the role>"
//     }
//   ],
//   "roadmap": [
//     {
//       "skill": "<skill>",
//       "action": "<specific thing to do>",
//       "resource": "<specific free resource, course, or project>",
//       "timeEstimate": "<e.g. 2 weeks, 1 month>"
//     }
//   ],
//   "quickWins": ["<something they can add to their resume/LinkedIn right now>"],
//   "summary": "<2 sentence overall assessment>"
// }
// `);
// }

// // ── 9. Follow-up Email ────────────────────────────────────────────────────────
// export async function getFollowUpEmail({ resumeText, jobDescription, daysSinceApplied = 7 }) {
//   return ask(`
// Write a short, professional follow-up email for a job application.

// Context:
// - ${daysSinceApplied} days have passed since applying
// - The email should be confident, not desperate
// - Reference the specific role naturally
// - Keep it under 150 words
// - No subject line needed — output body only

// RESUME (for context on the candidate):
// ${resumeText}

// JOB DESCRIPTION:
// ${jobDescription}

// OUTPUT: Email body only.
// `);
// }

// // ── 10. Red Flag Detector ─────────────────────────────────────────────────────
// export async function getRedFlags({ jobDescription }) {
//   return askJSON(`
// You are a senior recruiter who has seen thousands of job postings — good and bad.

// Analyze this job description for red flags and positive signals.

// JOB DESCRIPTION:
// ${jobDescription}

// Return ONLY valid JSON:
// {
//   "redFlags": [
//     { "flag": "<issue>", "severity": "<High|Medium|Low>", "explanation": "<why this is a concern>" }
//   ],
//   "greenFlags": ["<positive signal about the company or role>"],
//   "verdict": "<Proceed|Caution|Avoid>",
//   "verdictReason": "<one sentence summary>"
// }
// `);
// }





 // ─── Groq API Client ──────────────────────────────────────────────────────────
 // Model: openai/gpt-oss-120b
 // Docs: https://console.groq.com/docs

const API_KEY  = import.meta.env.VITE_GROQ_API_KEY;
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

// ── Core fetch helper ─────────────────────────────────────────────────────────
async function ask(prompt) {
  if (!API_KEY) throw new Error("VITE_GROQ_API_KEY is not set in .env.local");

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_completion_tokens: 8192,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Groq API error: ${res.status}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty response from Groq");
  return text.trim();
}

// ── JSON helper — strips markdown fences Groq sometimes wraps around JSON ─────
async function askJSON(prompt) {
  const raw = await ask(prompt);
  const clean = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/,"").trim();
  return JSON.parse(clean);
}

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API — one function per feature
// Each function receives { resumeText, jobDescription } and returns structured data
// ─────────────────────────────────────────────────────────────────────────────

// ── 1. Match Score ────────────────────────────────────────────────────────────
export async function getMatchScore({ resumeText, jobDescription }) {
  return askJSON(`
You are an expert ATS (Applicant Tracking System) and hiring manager.

Analyze this resume against the job description and return ONLY valid JSON, no markdown, no explanation.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return this exact JSON structure:
{
  "score": <integer 0-100>,
  "verdict": "<one sentence overall verdict>",
  "breakdown": {
    "skills": { "score": <0-100>, "comment": "<string>" },
    "experience": { "score": <0-100>, "comment": "<string>" },
    "education": { "score": <0-100>, "comment": "<string>" },
    "keywords": { "score": <0-100>, "comment": "<string>" }
  },
  "strengths": ["<string>", "<string>", "<string>"],
  "gaps": ["<string>", "<string>", "<string>"],
  "redFlags": ["<string>"] ,
  "tone": {
    "culture": "<startup|corporate|creative|technical|nonprofit>",
    "description": "<one sentence describing company culture from the JD>"
  }
}
`);
}

// ── 2. Tailor Resume ──────────────────────────────────────────────────────────
export async function getTailoredResume({ resumeText, jobDescription }) {
  return ask(`
You are a professional resume writer and career coach with 15 years of experience.

Rewrite the resume below so it is perfectly tailored to the job description.
- Reorder and reword bullet points to match the JD's language and priorities
- Inject relevant keywords naturally (do not keyword-stuff)
- Quantify achievements wherever possible — use realistic estimates if numbers are missing
- Keep the same person's experience — do NOT invent new jobs or qualifications
- Make it ATS-friendly: clean formatting, no tables or graphics
- Output the full rewritten resume as plain text, ready to copy

ORIGINAL RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

OUTPUT: Full rewritten resume only. No preamble, no explanation.
`);
}

// ── 3. Keywords ───────────────────────────────────────────────────────────────
export async function getKeywords({ resumeText, jobDescription }) {
  return askJSON(`
You are an ATS expert. Analyze the resume and job description.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return ONLY valid JSON:
{
  "present": ["<keyword found in both>"],
  "missing": ["<keyword in JD but missing from resume>"],
  "suggestions": ["<rewrite tip to naturally add a missing keyword>"]
}
`);
}

// ── 4. Cover Letter ───────────────────────────────────────────────────────────
export async function getCoverLetter({ resumeText, jobDescription, tone = "professional" }) {
  return ask(`
You are an expert cover letter writer. Write a compelling, personalized cover letter.

Tone: ${tone}
- Do not use clichés like "I am writing to apply" or "I am a hard worker"
- Open with a strong, specific hook that references the company or role directly
- Reference 2–3 specific achievements from the resume that directly answer the JD's needs
- Show genuine enthusiasm for the specific company — not generic enthusiasm
- Close with a confident, specific call to action
- Length: 3–4 tight paragraphs, no more

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

OUTPUT: The cover letter only. No subject line, no preamble.
`);
}

// ── 5. Interview Questions ────────────────────────────────────────────────────
export async function getInterviewQuestions({ resumeText, jobDescription }) {
  return askJSON(`
You are a senior hiring manager preparing interview questions.

Based on the resume and job description, generate realistic interview questions this candidate is likely to face.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return ONLY valid JSON:
{
  "behavioral": [
    { "question": "<string>", "tip": "<how to answer this well based on the resume>" }
  ],
  "technical": [
    { "question": "<string>", "tip": "<what the interviewer is really testing>" }
  ],
  "situational": [
    { "question": "<string>", "tip": "<STAR method guidance specific to this question>" }
  ],
  "theyWillAsk": [
    { "question": "<string>", "tip": "<string>" }
  ]
}

Generate 3–4 questions per category.
`);
}

// ── 6. LinkedIn Headline + Summary ────────────────────────────────────────────
export async function getLinkedIn({ resumeText, jobDescription }) {
  return askJSON(`
You are a LinkedIn profile optimization expert.

Rewrite the candidate's LinkedIn headline and About section to be magnetic to recruiters hiring for this type of role.

RESUME:
${resumeText}

TARGET ROLE / JD:
${jobDescription}

Rules:
- Headline: max 220 characters, keyword-rich, no generic phrases like "Seeking opportunities"
- Summary: 3–4 short paragraphs, first-person, starts with a hook, ends with a CTA
- Use the exact language recruiters search for

Return ONLY valid JSON:
{
  "headline": "<string max 220 chars>",
  "summary": "<full About section as a single string with paragraph breaks using \\n\\n>",
  "skills": ["<top 10 skills to add to the Skills section>"]
}
`);
}

// ── 7. Salary Estimate ────────────────────────────────────────────────────────
export async function getSalaryEstimate({ resumeText, jobDescription }) {
  return askJSON(`
You are a compensation analyst with access to current market data.

Estimate the realistic salary range for this candidate applying to this role.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Consider: years of experience, skill level, role seniority, implied location/market from the JD.

Return ONLY valid JSON:
{
  "currency": "USD",
  "low": <integer annual>,
  "mid": <integer annual>,
  "high": <integer annual>,
  "hourly": { "low": <number>, "mid": <number>, "high": <number> },
  "level": "<Junior|Mid|Senior|Lead|Principal>",
  "marketDemand": "<High|Medium|Low>",
  "reasoning": "<2–3 sentences explaining the estimate>",
  "negotiationTips": ["<tip1>", "<tip2>", "<tip3>"]
}
`);
}

// ── 8. Skill Gap Roadmap ──────────────────────────────────────────────────────
export async function getSkillGap({ resumeText, jobDescription }) {
  return askJSON(`
You are a technical career coach.

Compare the resume's skills against the job description requirements and generate a personalized skill gap roadmap.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return ONLY valid JSON:
{
  "have": ["<skill the candidate already has that the JD wants>"],
  "missing": [
    {
      "skill": "<skill name>",
      "priority": "<High|Medium|Low>",
      "reason": "<why this matters for the role>"
    }
  ],
  "roadmap": [
    {
      "skill": "<skill>",
      "action": "<specific thing to do>",
      "resource": "<specific free resource, course, or project>",
      "timeEstimate": "<e.g. 2 weeks, 1 month>"
    }
  ],
  "quickWins": ["<something they can add to their resume/LinkedIn right now>"],
  "summary": "<2 sentence overall assessment>"
}
`);
}

// ── 9. Follow-up Email ────────────────────────────────────────────────────────
export async function getFollowUpEmail({ resumeText, jobDescription, daysSinceApplied = 7 }) {
  return ask(`
Write a short, professional follow-up email for a job application.

Context:
- ${daysSinceApplied} days have passed since applying
- The email should be confident, not desperate
- Reference the specific role naturally
- Keep it under 150 words
- No subject line needed — output body only

RESUME (for context on the candidate):
${resumeText}

JOB DESCRIPTION:
${jobDescription}

OUTPUT: Email body only.
`);
}

// ── 10. Red Flag Detector ─────────────────────────────────────────────────────
export async function getRedFlags({ jobDescription }) {
  return askJSON(`
You are a senior recruiter who has seen thousands of job postings — good and bad.

Analyze this job description for red flags and positive signals.

JOB DESCRIPTION:
${jobDescription}

Return ONLY valid JSON:
{
  "redFlags": [
    { "flag": "<issue>", "severity": "<High|Medium|Low>", "explanation": "<why this is a concern>" }
  ],
  "greenFlags": ["<positive signal about the company or role>"],
  "verdict": "<Proceed|Caution|Avoid>",
  "verdictReason": "<one sentence summary>"
}
`);
}
