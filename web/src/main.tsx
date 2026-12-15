import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { initializeAnalytics } from "./components/metrics/analytics";
import "./styles/tailwind.css";
import "./styles/challenge.css";
import "./styles/styles.css";
import "./styles/legal.css";

const LandingPage = lazy(() =>
  import("./pages/LandingPage").then(({ LandingPage }) => ({
    default: LandingPage,
  })),
);
const PrivacyPage = lazy(() =>
  import("./pages/LegalPage").then(({ PrivacyPage }) => ({
    default: PrivacyPage,
  })),
);
const TermsPage = lazy(() =>
  import("./pages/LegalPage").then(({ TermsPage }) => ({ default: TermsPage })),
);
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then(({ NotFoundPage }) => ({
    default: NotFoundPage,
  })),
);
const ChallengePage = lazy(() =>
  import("./pages/ChallengePage").then(({ ChallengePage }) => ({
    default: ChallengePage,
  })),
);
const DinnerWaitlistPage = lazy(() =>
  import("./pages/DinnerWaitlistPage").then(({ DinnerWaitlistPage }) => ({
    default: DinnerWaitlistPage,
  })),
);

const RouteLoading = () => null;

const App = () => (
  <Suspense fallback={<RouteLoading />}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/c/:promptId" element={<ChallengePage />} />
      {/* <Route path="/dinner/:eventId" element={<DinnerWaitlistPage />} /> */}
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route
        path="/privacy.html"
        element={<Navigate to="/privacy" replace />}
      />
      <Route path="/terms.html" element={<Navigate to="/terms" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
);

initializeAnalytics();

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
