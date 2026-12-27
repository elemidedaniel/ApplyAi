import { Home, FileText, Target, Mail, MessagesSquare, UserRound, Banknote, TrendingUp, Kanban } from "lucide-react";

export const PAGES = {
  "/":             { label: "Home",            icon: Home },
  "/resume":       { label: "Resume",          icon: FileText,       does: "Tailor your resume and check its keywords", result: "tailoredResume" },
  "/match":        { label: "Match score",     icon: Target,         does: "See how well you fit, and why",            result: "matchScore" },
  "/skill-gap":    { label: "Skill gap",       icon: TrendingUp,     does: "Find what is missing and how to learn it", result: "skillGap" },
  "/cover-letter": { label: "Cover letter",    icon: Mail,           does: "Draft a letter for this role",             result: "coverLetter" },
  "/linkedin":     { label: "LinkedIn",        icon: UserRound,      does: "Rewrite your headline and About",          result: "linkedInHeadline" },
  "/interview":    { label: "Interview prep",  icon: MessagesSquare, does: "Practise the questions you may get",       result: "interviewQuestions" },
  "/salary":       { label: "Salary estimate", icon: Banknote,       does: "Get a range to negotiate with",            result: "salaryEstimate" },
  "/tracker":      { label: "Job tracker",     icon: Kanban },
};

export const NAV_GROUPS = [
  { title: "Your application", paths: ["/", "/resume", "/match", "/skill-gap"] },
  { title: "Write",            paths: ["/cover-letter", "/linkedin"] },
  { title: "Interview and offer", paths: ["/interview", "/salary"] },
  { title: "Keep track",       paths: ["/tracker"] },
];
