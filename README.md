# ApplyAI

A job application assistant that writes only what your saved experience supports.

- **My Profile:** save experience and projects once, by typing, uploading a CV, or importing from GitHub.
- **Jobs:** remote roles from Remotive, Jobicy, Himalayas and Remote OK, labelled by whether Nigeria is likely eligible.
- **CV Builder:** specific requirements from the post, tailored wording, three templates, PDF and Word downloads.
- **Tracker:** status, follow-up dates and CSV export.
- Cover letter, interview prep, match score and other tools.

## Run

```bash
npm install
echo "GROQ_API_KEY=your_key" > .env.local
npm run dev     # http://localhost:5173
npm test
```

On Vercel, set `GROQ_API_KEY` in the project's environment variables.

## Honesty checks

The model proposes wording; `shared/ground.js` checks it. A rewritten bullet is rejected, and your own
wording kept, if it adds a number, technology, name or seniority word that the entry does not contain,
or drifts too far from it. Titles, employers, dates and education are copied from your profile and are
never written by the model. These checks reduce invented claims but cannot catch every one, so read
the CV before sending it. Cover letters and the other text tools are instructed to stick to your
profile but are not checked line by line.

## Data

Profile and tracker are stored in your browser. Use **My Profile → Download backup**. Text you ask the
AI to work on is sent to Groq.
