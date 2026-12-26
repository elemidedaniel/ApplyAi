// AI client. The browser only names a feature and sends its input;
// the prompts and the Groq key stay on the server (see api/ai.js).

async function call(feature, input) {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ feature, input }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `AI request failed: ${res.status}`);
  return data.result;
}

export const getMatchScore = (input) => call("getMatchScore", input);
export const getTailoredResume = (input) => call("getTailoredResume", input);
export const getKeywords = (input) => call("getKeywords", input);
export const getCoverLetter = (input) => call("getCoverLetter", input);
export const getInterviewQuestions = (input) => call("getInterviewQuestions", input);
export const getLinkedIn = (input) => call("getLinkedIn", input);
export const getSalaryEstimate = (input) => call("getSalaryEstimate", input);
export const getSkillGap = (input) => call("getSkillGap", input);
export const getFollowUpEmail = (input) => call("getFollowUpEmail", input);
export const getRedFlags = (input) => call("getRedFlags", input);
