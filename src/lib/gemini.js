// AI client. The browser only names a feature and sends its input;
// the prompts and the Groq key stay on the server (see api/ai.js).

async function call(feature, input, onWait) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feature, input }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data.result;
    // The free plan allows only so much per minute, so wait and carry on.
    if (res.status === 429 && data.retryAfter && data.retryAfter <= 65 && attempt < 2) {
      for (let left = data.retryAfter; left > 0; left--) {
        onWait?.(left);
        await new Promise((r) => setTimeout(r, 1000));
      }
      onWait?.(0);
      continue;
    }
    throw new Error(data.error || `AI request failed: ${res.status}`);
  }
}

export const analyzeJob = (input, onWait) => call("analyzeJob", input, onWait);
export const writeCV = (input, onWait) => call("writeCV", input, onWait);
export const getCoverLetter = (input, onWait) => call("writeCoverLetter", input, onWait);
export const importExperience = (input, onWait) => call("importExperience", input, onWait);
export const summarizeRepo = (input, onWait) => call("summarizeRepo", input, onWait);
export const researchCompany = (input, onWait) => call("researchCompany", input, onWait);
export const writeEmail = (input, onWait) => call("writeEmail", input, onWait);
export const getInterviewQuestions = (input) => call("getInterviewQuestions", input);
export const getLinkedIn = (input) => call("getLinkedIn", input);
export const getSalaryEstimate = (input) => call("getSalaryEstimate", input);
export const getSkillGap = (input) => call("getSkillGap", input);
export const getFollowUpEmail = (input) => call("getFollowUpEmail", input);
export const getRedFlags = (input) => call("getRedFlags", input);
