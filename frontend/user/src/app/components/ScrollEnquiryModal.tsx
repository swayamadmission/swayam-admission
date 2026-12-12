import React, { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { X, Send, CheckCircle2, Phone, User, MessageSquare, Loader2 } from "lucide-react";
import { contactApi } from "../../api/contact.api";
import { usePublicSettings } from "../../context/PublicSettingsContext";
import saLogo from "../../assets/SA_logo-removebg-preview.png";

const STORAGE_KEY = "swayam_scroll_enquiry_done";
const SCROLL_THRESHOLD_PX = 360;

const EXCLUDED_PATH_PREFIXES = [
  "/contact",
  "/apply-now",
  "/ai-counselor",
  "/dashboard",
  "/activate",
  "/reset-password",
];

interface ScrollEnquiryModalProps {
  authOpen?: boolean;
}

export default function ScrollEnquiryModal({ authOpen = false }: ScrollEnquiryModalProps) {
  const location = useLocation();
  const { settings } = usePublicSettings();

  const [isOpen, setIsOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const brandName = settings.brandName || settings.platformName || "Swayam Admission";
  const tagline = settings.mainTagline || settings.tagline || "India Ka Mission Swayam Admission";

  const isExcludedRoute = EXCLUDED_PATH_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  useEffect(() => {
    if (typeof window === "undefined" || isExcludedRoute || authOpen) return;

    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {
      // Ignore storage access errors
    }

    const handleScroll = () => {
      if (window.scrollY >= SCROLL_THRESHOLD_PX) {
        try {
          if (window.sessionStorage.getItem(STORAGE_KEY) === "1") return;
          window.sessionStorage.setItem(STORAGE_KEY, "1");
        } catch {
          // Ignore storage write errors
        }
        setIsOpen(true);
        window.removeEventListener("scroll", handleScroll);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isExcludedRoute, authOpen]);

  const handleClose = () => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage write errors
    }
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = fullName.trim();
    const cleanMobile = mobile.replace(/\D/g, "");
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (cleanMobile.length !== 10 || !/^[6-9]\d{9}$/.test(cleanMobile)) {
      setErrorMsg("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (cleanMessage.length < 3) {
      setErrorMsg("Please enter your admission query or message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await contactApi.submitEnquiry({
        fullName: cleanName,
        mobile: cleanMobile,
        message: cleanMessage,
        subject: "Quick Website Enquiry",
        category: "Admission Counselling",
        consent: true,
      });
      setSubmittedRef(res.data?.referenceNo || "Submitted");
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Ignore storage write errors
      }
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message;
      setErrorMsg(
        Array.isArray(serverMsg)
          ? serverMsg.join(", ")
          : serverMsg || "Unable to submit enquiry right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || authOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scroll-enquiry-title"
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-2xl overflow-hidden liquid-glass-surface shadow-2xl">
        {/* Swayam Admission Branded Header */}
        <div
          className="px-6 py-4 flex items-center justify-between text-white"
          style={{
            background: "linear-gradient(135deg, #3a6349 0%, #4A7B5B 60%, #598f6c 100%)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/95 p-1 shadow-xs shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={settings.logo || saLogo}
                alt={brandName}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2
                id="scroll-enquiry-title"
                className="text-base sm:text-lg font-extrabold tracking-wide leading-tight truncate"
              >
                {brandName}
              </h2>
              <p className="text-[11px] text-emerald-100/95 truncate">{tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close enquiry form"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form / Success Body */}
        <div className="p-6">
          {submittedRef ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F3EC] text-[#4A7B5B] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1E293B]">Enquiry Submitted!</h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                Thank you for reaching out to <strong>{brandName}</strong>. Our admissions counselor will contact you shortly.
              </p>
              <div className="inline-block px-3 py-1 rounded-lg bg-white/80 border border-[#4A7B5B]/25 text-xs font-mono font-bold text-[#4A7B5B]">
                Ref: {submittedRef}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 rounded-xl bg-[#4A7B5B] hover:bg-[#3b644a] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/75 border border-[#4A7B5B]/20 text-[10px] font-bold uppercase tracking-wider text-[#4A7B5B] mb-1.5">
                  Free Admission Guidance
                </div>
                <p className="text-xs text-[#475569]">
                  Share your details and our counselor will help you choose the right college & course.
                </p>
              </div>

              {errorMsg && (
                <div className="px-3 py-2 rounded-xl bg-red-50/90 border border-red-200 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              {/* Box 1: Name */}
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#4A7B5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-[#1E293B] placeholder:text-slate-400 liquid-glass-field outline-none"
                  />
                </div>
              </div>

              {/* Box 2: Mobile No. */}
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Mobile No. <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center rounded-xl liquid-glass-field overflow-hidden">
                  <span className="pl-3.5 pr-2 py-2.5 text-xs font-bold text-[#4A7B5B] border-r border-[#4A7B5B]/15 flex items-center gap-1 shrink-0">
                    <Phone className="w-3.5 h-3.5" /> +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2.5 bg-transparent text-sm text-[#1E293B] placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>

              {/* Box 3: Message */}
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Message <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-[#4A7B5B] absolute left-3.5 top-3 pointer-events-none" />
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Course, college, city, or admission query..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-[#1E293B] placeholder:text-slate-400 liquid-glass-field outline-none resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-[#4A7B5B] hover:bg-[#3b644a] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Submit Enquiry
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
