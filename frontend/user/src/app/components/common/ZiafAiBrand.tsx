import React from "react";

export const ZIAF_GRADIENT =
  "linear-gradient(135deg, rgba(232, 243, 236, 0.92) 0%, rgba(255, 255, 255, 0.78) 48%, rgba(217, 236, 224, 0.94) 100%)";

export const ZIAF_SURFACE_WASH =
  "linear-gradient(180deg, rgba(232, 243, 236, 0.65) 0%, rgba(255, 255, 255, 0.76) 46%, rgba(232, 243, 236, 0.94) 100%)";

export const ZIAF_GLASS_STYLE: React.CSSProperties = {
  backgroundColor: "rgba(232, 243, 236, 0.84)",
  backgroundImage: ZIAF_GRADIENT,
  backdropFilter: "blur(20px) saturate(165%)",
  WebkitBackdropFilter: "blur(20px) saturate(165%)",
  border: "1px solid rgba(74, 123, 91, 0.24)",
  boxShadow:
    "0 10px 32px rgba(74, 123, 91, 0.12), inset 0 1px 1px rgba(255, 255, 255, 0.88)",
};

export function ZiafAiLogo({
  size = "sm",
  variant = "gradient",
}: {
  size?: "xs" | "sm" | "md" | "lg";
  variant?: "gradient" | "outline";
}) {
  const outerBox =
    size === "lg"
      ? "w-14 h-14 rounded-2xl"
      : size === "md"
      ? "w-9 h-9 rounded-xl"
      : size === "sm"
      ? "w-7 h-7 rounded-lg"
      : "w-5 h-5 rounded-md";

  const innerBox =
    size === "lg"
      ? "w-8 h-8 text-sm rounded-md border-2"
      : size === "md"
      ? "w-5 h-5 text-[10px] rounded-[4px] border-[1.5px]"
      : size === "sm"
      ? "w-4 h-4 text-[8px] rounded-[3px] border-[1.5px]"
      : "w-3.5 h-3.5 text-[7px] rounded-[2px] border";

  return (
    <span
      style={
        variant === "gradient"
          ? ZIAF_GLASS_STYLE
          : {
              background: "rgba(74, 123, 91, 0.12)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              border: "1px solid rgba(74, 123, 91, 0.24)",
            }
      }
      className={`${outerBox} inline-flex items-center justify-center shrink-0 text-[#214430] shadow-xs`}
    >
      <span
        className={`${innerBox} border-[#214430]/80 font-black tracking-tight inline-flex items-center justify-center leading-none`}
      >
        AI
      </span>
    </span>
  );
}
