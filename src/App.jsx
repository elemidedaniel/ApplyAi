import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StoreProvider } from "./store/useAppStore.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import TopBar  from "./components/layout/TopBar.jsx";

import DashboardPage   from "./pages/DashboardPage.jsx";
import ResumePage      from "./pages/ResumeAnalyzerPage.jsx";
import MatchPage       from "./pages/MatchScorePage.jsx";
import CoverLetterPage from "./pages/CoverLetterPage.jsx";
import InterviewPage   from "./pages/InterviewPrepPage.jsx";
import LinkedInPage    from "./pages/LinkedInPage.jsx";
import SalaryPage      from "./pages/SalaryPage.jsx";
import SkillGapPage    from "./pages/SkillGapPage.jsx";
import TrackerPage     from "./pages/TrackerPage.jsx";

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        {/* Sidebar — ID used by index.html CSS for fixed positioning */}
        <Sidebar />

        {/* Main — ID used by index.html CSS for margin-left offset */}
        <div id="app-main">
          <TopBar />
          <main id="app-content">
            <Routes>
              <Route path="/"             element={<DashboardPage />}   />
              <Route path="/resume"       element={<ResumePage />}      />
              <Route path="/match"        element={<MatchPage />}       />
              <Route path="/cover-letter" element={<CoverLetterPage />} />
              <Route path="/interview"    element={<InterviewPage />}   />
              <Route path="/linkedin"     element={<LinkedInPage />}    />
              <Route path="/salary"       element={<SalaryPage />}      />
              <Route path="/skill-gap"    element={<SkillGapPage />}    />
              <Route path="/tracker"      element={<TrackerPage />}     />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </StoreProvider>
  );
}