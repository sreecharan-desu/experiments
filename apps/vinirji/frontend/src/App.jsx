import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate, useParams } from "react-router-dom";
import { useEffect } from "react";
import Home from "./pages/Home";
import Signup from "./pages/Signup";
import Signin from "./pages/Signin";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import { buildLeaguesUrl } from "./utils/leaguesRoutes";

function LegacyBadmintonRedirect() {
  const location = useLocation();
  const { eventId } = useParams();

  if (location.pathname.endsWith("/new")) {
    return <Navigate to={buildLeaguesUrl({ sub: "create" })} replace state={location.state} />;
  }

  if (eventId && location.pathname.endsWith("/participants")) {
    return (
      <Navigate
        to={buildLeaguesUrl({ eventId, sub: "participants" })}
        replace
        state={location.state}
      />
    );
  }

  if (eventId) {
    return <Navigate to={buildLeaguesUrl({ eventId })} replace state={location.state} />;
  }

  if (location.pathname.endsWith("/past")) {
    return <Navigate to={buildLeaguesUrl({ period: "past" })} replace state={location.state} />;
  }

  return <Navigate to={buildLeaguesUrl()} replace state={location.state} />;
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const token = urlParams.get('token');
    const error = urlParams.get('error');

    if (token) {
      localStorage.setItem('token', token);
      navigate("/dashboard", { replace: true, state: { signedIn: true } });
    }

    if (error) {
      console.error('OAuth error:', error);
      navigate('/signup', { replace: true });
    }
  }, [location, navigate]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/signin" element={<Signin />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/ladders" element={<Navigate to="/dashboard?view=leagues" replace />} />
      <Route path="/ladders/:ladderId" element={<Navigate to="/dashboard?view=leagues" replace />} />
      <Route path="/tournaments" element={<Navigate to="/dashboard?view=tournaments" replace />} />
      <Route path="/tournaments/:tournamentId" element={<Navigate to="/dashboard?view=tournaments" replace />} />
      <Route path="/events" element={<Navigate to={buildLeaguesUrl()} replace />} />
      <Route path="/events/:eventId" element={<Navigate to={buildLeaguesUrl()} replace />} />
      <Route path="/badminton_events" element={<LegacyBadmintonRedirect />} />
      <Route path="/badminton_events/past" element={<LegacyBadmintonRedirect />} />
      <Route path="/badminton_events/new" element={<LegacyBadmintonRedirect />} />
      <Route path="/badminton_events/:eventId/participants" element={<LegacyBadmintonRedirect />} />
      <Route path="/badminton_events/:eventId" element={<LegacyBadmintonRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
