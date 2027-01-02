import React from "react";
import { Clock } from "lucide-react";

/**
 * Formats an ISO timestamp into Indian date & time format:
 * e.g. "02 Jan 2027, 05:51 PM"
 */
export function formatLastUpdatedDateTime(dateStr?: string | Date | null): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

interface LastUpdatedBadgeProps {
  date?: string | Date | null;
  fallbackDate?: string | Date | null;
  label?: string;
  variant?: "default" | "light" | "inline";
  className?: string;
}

export function LastUpdatedBadge({
  date,
  fallbackDate,
  label = "Last Updated",
  variant = "default",
  className = "",
}: LastUpdatedBadgeProps) {
  const formatted = formatLastUpdatedDateTime(date || fallbackDate);
  if (!formatted) return null;

  if (variant === "light") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 text-white text-[11px] font-medium ${className}`}
      >
        <Clock size={12} className="text-[#F0AE1A] shrink-0" />
        <span>
          {label}: <strong>{formatted} IST</strong>
        </span>
      </span>
    );
  }

  if (variant === "inline") {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium ${className}`}
      >
        <Clock size={11} className="text-[#4A7B5B] shrink-0" />
        <span>
          {label}: <strong className="text-slate-700">{formatted}</strong>
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F3EC] border border-[#4A7B5B]/20 text-[#4A7B5B] text-xs font-medium ${className}`}
    >
      <Clock size={12} className="shrink-0" />
      <span>
        {label}: <strong>{formatted} IST</strong>
      </span>
    </span>
  );
}
