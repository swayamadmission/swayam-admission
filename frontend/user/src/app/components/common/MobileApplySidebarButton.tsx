import React from "react";
import { Link, useLocation } from "react-router";
import { GraduationCap } from "lucide-react";

/**
 * Mobile & tablet right-edge vertical "Apply Now" liquid-glass sidebar button (#E8F3EC).
 * Shown on responsive viewports (< lg) where the desktop navbar Apply Now CTA is collapsed.
 */
export const MobileApplySidebarButton: React.FC = () => {
  const location = useLocation();

  // Hide while already on the dedicated /apply-now flow
  if (location.pathname.startsWith("/apply-now")) {
    return null;
  }

  return (
    <Link
      to="/apply-now"
      aria-label="Apply Now for Admission"
      className="fixed right-0 top-[44%] -translate-y-1/2 z-40 lg:hidden group select-none"
    >
      <div
        className="relative overflow-hidden rounded-l-2xl py-3.5 pl-2.5 pr-2 flex flex-col items-center gap-2 border border-r-0 border-white/85 transition-all duration-200 group-hover:pr-3 group-active:scale-95"
        style={{
          background:
            "linear-gradient(155deg, rgba(232, 243, 236, 0.90) 0%, rgba(232, 243, 236, 0.68) 52%, rgba(213, 235, 221, 0.86) 100%)",
          backdropFilter: "blur(18px) saturate(180%)",
          WebkitBackdropFilter: "blur(18px) saturate(180%)",
          boxShadow:
            "-6px 8px 24px rgba(74, 123, 91, 0.24), -1px 2px 6px rgba(15, 23, 42, 0.08), inset 1.5px 1.5px 1px rgba(255, 255, 255, 0.95), inset 0 0 0 1px rgba(74, 123, 91, 0.22)",
        }}
      >
        {/* Top-left liquid glass specular highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/70 via-white/20 to-transparent rounded-tl-2xl"
        />

        {/* Brand icon badge */}
        <span className="relative z-10 w-6 h-6 rounded-lg bg-[#4A7B5B]/15 border border-[#4A7B5B]/25 flex items-center justify-center text-[#2F563D] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
          <GraduationCap size={13} strokeWidth={2.4} />
        </span>

        {/* Vertical Apply Now label */}
        <span
          className="relative z-10 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#264D34] leading-none"
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
          }}
        >
          Apply Now
        </span>

        {/* Live subtle brand indicator dot */}
        <span className="relative z-10 flex h-2 w-2 items-center justify-center">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#4A7B5B] opacity-55" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#4A7B5B]" />
        </span>
      </div>
    </Link>
  );
};

export default MobileApplySidebarButton;
