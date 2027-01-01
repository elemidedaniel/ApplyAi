import { Home, FileText, Target, Mail, MessagesSquare, UserRound, Banknote, TrendingUp, Kanban, Briefcase, IdCard, Send } from "lucide-react";

export const PAGES = {
  "/":             { label: "Home",            icon: Home },
  "/profile":      { label: "My profile",      icon: IdCard,         does: "Save your experience and projects once" },
  "/jobs":         { label: "Find jobs",       icon: Briefcase,      does: "Search live remote roles" },
  "/resume":       { label: "CV builder",      icon: FileText,       does: "Build a CV for one job, then download it" },
  "/match":        { label: "Match score",     icon: Target,         does: "See how well you fit, and why",            result: "matchScore" },
  "/skill-gap":    { label: "Skill gap",       icon: TrendingUp,     does: "Find what is missing and how to learn it", result: "skillGap" },
  "/cover-letter": { label: "Cover letter",    icon: Mail,           does: "Draft a letter for this role",             result: "coverLetter" },
  "/outreach":     { label: "Founder email",   icon: Send,           does: "Research a company and write to them" },
  "/linkedin":     { label: "LinkedIn",        icon: UserRound,      does: "Rewrite your headline and About",          result: "linkedInHeadline" },
  "/interview":    { label: "Interview prep",  icon: MessagesSquare, does: "Practise the questions you may get",       result: "interviewQuestions" },
  "/salary":       { label: "Salary estimate", icon: Banknote,       does: "Get a range to negotiate with",            result: "salaryEstimate" },
  "/tracker":      { label: "Job tracker",     icon: Kanban },
};

export const NAV_GROUPS = [
  { title: "Your application", paths: ["/", "/profile", "/jobs", "/resume", "/match", "/skill-gap"] },
  { title: "Write",            paths: ["/outreach", "/cover-letter", "/linkedin"] },
  { title: "Interview and offer", paths: ["/interview", "/salary"] },
  { title: "Keep track",       paths: ["/tracker"] },
];
