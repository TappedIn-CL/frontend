import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from "./services/supabaseClient";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Feed from "./pages/Feed";
import MapPage from "./pages/Map";
import Profile from "./pages/Profile";
import Saved from "./pages/Saved";
import EventDetail from "./pages/EventDetail";
import ForYou from "./pages/ForYou";
import Onboarding from "./pages/Onboarding";
import FriendCalendar from "./pages/FriendCalendar";
import { useAuth } from "./context/AuthContext";
import { isJustRegistered, clearAllLocalData, setJustRegistered } from "./services/userApi";

function OnboardingRedirect() {
  const { user, isLoading } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    if (pathname === '/onboarding') return
    if (isLoading) return
    if (!user) return
    if (isJustRegistered()) {
      navigate('/onboarding', { replace: true })
    }
  }, [user, isLoading, navigate, pathname])

  return null
}

function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    // Use user_metadata.username as the source of truth for whether onboarding
    // was completed — it's tied to the Supabase account, not device localStorage,
    // so it survives account deletion and recreation with the same Google identity.
    const handleSession = (user: { created_at: string; user_metadata?: Record<string, unknown> }) => {
      const isNewAccount = Date.now() - new Date(user.created_at).getTime() < 300_000
      const hasCompletedOnboarding = !!(user.user_metadata?.username)
      if (isNewAccount && !hasCompletedOnboarding) {
        clearAllLocalData()
        setJustRegistered()
      }
      navigate("/", { replace: true });
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        handleSession(session.user);
      } else {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_IN" && session) {
            subscription.unsubscribe();
            handleSession(session.user);
          }
        });
      }
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-gray-500">Signing you in…</p>
    </div>
  );
}

function App() {
  return (
    <>
      <OnboardingRedirect />
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/ForYou" element={<ForYou />} />
          <Route path="/for-you" element={<ForYou />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/friend/:userId/calendar" element={<FriendCalendar />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
