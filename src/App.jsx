import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { StoreProvider } from "./store/useAppStore.jsx";
import Shell from "./components/Shell.jsx";

import DashboardPage   from "./pages/DashboardPage.jsx";
import ResumePage      from "./pages/ResumeAnalyzerPage.jsx";
import MatchPage       from "./pages/MatchScorePage.jsx";
import CoverLetterPage from "./pages/CoverLetterPage.jsx";
import InterviewPage   from "./pages/InterviewPrepPage.jsx";
import LinkedInPage    from "./pages/LinkedInPage.jsx";
import SalaryPage      from "./pages/SalaryPage.jsx";
import SkillGapPage    from "./pages/SkillGapPage.jsx";
import TrackerPage     from "./pages/TrackerPage.jsx";
import ProfilePage     from "./pages/ProfilePage.jsx";
import JobsPage        from "./pages/JobsPage.jsx";
import OutreachPage    from "./pages/OutreachPage.jsx";

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Shell>
          <Routes>
            <Route path="/"             element={<DashboardPage />}   />
            <Route path="/profile"      element={<ProfilePage />}     />
            <Route path="/jobs"         element={<JobsPage />}        />
            <Route path="/resume"       element={<ResumePage />}      />
            <Route path="/match"        element={<MatchPage />}       />
            <Route path="/cover-letter" element={<CoverLetterPage />} />
            <Route path="/interview"    element={<InterviewPage />}   />
            <Route path="/linkedin"     element={<LinkedInPage />}    />
            <Route path="/salary"       element={<SalaryPage />}      />
            <Route path="/skill-gap"    element={<SkillGapPage />}    />
            <Route path="/outreach"     element={<OutreachPage />}    />
            <Route path="/tracker"      element={<TrackerPage />}     />
            <Route path="*"             element={<Navigate to="/" replace />} />
          </Routes>
        </Shell>
      </BrowserRouter>
    </StoreProvider>
  );
}
