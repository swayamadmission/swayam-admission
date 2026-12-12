import React, { useEffect, useState } from "react";
import {
  Outlet,
  useNavigate,
  useLocation,
  useNavigationType,
  ScrollRestoration,
} from "react-router";
import { MessageCircle } from "lucide-react";
import Navbar, { AuthContext as NavAuthContext } from "./Navbar";
import Footer from "./Footer";
import AuthModal from "./AuthModal";
import FloatingAICounselor from "./FloatingAICounselor";
import ScrollEnquiryModal from "./ScrollEnquiryModal";
import VerificationReminderManager from "./VerificationReminderManager";
import MobileApplySidebarButton from "./common/MobileApplySidebarButton";
import { getSnowController } from "../../utils/snow";
import { useAuth } from "../../context/AuthContext";
import { usePublicSettings } from "../../context/PublicSettingsContext";

export default function Root() {
  const [authOpen, setAuthOpen] = useState(false);
  const { user, isLoggedIn, logout, login, signup, error, isLoading, clearError } = useAuth();
  const { settings } = usePublicSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    const snow = getSnowController();
    snow.init();
    return () => {
      snow.destroy();
    };
  }, []);

  useEffect(() => {
    if (location.pathname === "/login" || location.pathname === "/signin") {
      if (isLoggedIn) {
        navigate("/dashboard", { replace: true });
      } else {
        setAuthOpen(true);
        navigate("/", { replace: true });
      }
      return;
    }
    getSnowController().refresh?.();
    if (typeof window !== "undefined" && (window as any).__swayamSnow?.refresh) {
      (window as any).__swayamSnow.refresh();
    }
    if (navigationType !== "POP" && !location.hash) {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, [location.key, location.pathname, location.search, location.hash, navigationType]);

  const isDedicatedAICounselor = location.pathname.startsWith("/ai-counselor");

  const whatsappNum = settings.whatsappNumber || settings.whatsappPhone || "6284308664";
  const cleanWhatsapp = whatsappNum.replace(/\D/g, "");
  const whatsappHref = `https://wa.me/91${cleanWhatsapp.slice(-10)}`;

  const handleLoginSuccess = () => {
    setAuthOpen(false);
    navigate("/dashboard");
  };

  return (
    <NavAuthContext.Provider value={{ isLoggedIn, openAuth: () => setAuthOpen(true), logout }}>
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#F8FAFC" }}>
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />

        {/* Mobile right-edge liquid glass Apply Now sidebar tab */}
        <MobileApplySidebarButton />

        {/* Floating AI Counselor (hidden on dedicated /ai-counselor page) */}
        {!isDedicatedAICounselor && <FloatingAICounselor />}

        {/* Floating WhatsApp button */}
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer"
          className="fixed bottom-6 right-4 sm:bottom-8 sm:right-6 z-40 w-14 h-14 bg-[#25D366] rounded-full flex items-center justify-center shadow-xl hover:scale-110 transition-transform">
          <MessageCircle size={26} className="text-white" />
        </a>

        <AuthModal
          open={authOpen}
          onClose={() => { setAuthOpen(false); clearError(); }}
          onLogin={handleLoginSuccess}
          authLogin={login}
          authSignup={signup}
          authError={error}
          authLoading={isLoading}
          clearError={clearError}
        />

        <ScrollEnquiryModal authOpen={authOpen} />

        <VerificationReminderManager />
        <ScrollRestoration />
      </div>
    </NavAuthContext.Provider>
  );
}
