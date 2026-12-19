import React, { useState } from "react";
import { CreditCard, Plus } from "lucide-react";

export const COMMON_CREDIT_CARD_STATES = [
  "Bihar",
  "West Bengal",
  "Jharkhand",
  "Odisha",
  "Uttar Pradesh",
  "Madhya Pradesh",
  "Maharashtra",
  "Delhi",
  "Rajasthan",
  "Karnataka",
];

interface StudentCreditCardFieldsProps {
  available: boolean;
  states: string[];
  note: string;
  onChange: (patch: {
    studentCreditCardAvailable?: boolean;
    studentCreditCardStates?: string[];
    studentCreditCardNote?: string;
  }) => void;
  compact?: boolean;
}

export function StudentCreditCardFields({
  available,
  states,
  note,
  onChange,
  compact = false,
}: StudentCreditCardFieldsProps) {
  const [customState, setCustomState] = useState("");

  const normalizedStates = Array.isArray(states) ? states : [];
  const hasBihar = normalizedStates.some((s) => s.trim().toLowerCase() === "bihar");

  const toggleState = (stateName: string) => {
    const exists = normalizedStates.some(
      (s) => s.trim().toLowerCase() === stateName.toLowerCase(),
    );
    const next = exists
      ? normalizedStates.filter((s) => s.trim().toLowerCase() !== stateName.toLowerCase())
      : [...normalizedStates, stateName];
    onChange({
      studentCreditCardStates: next,
      studentCreditCardAvailable: next.length > 0 ? true : available,
    });
  };

  const addCustomState = () => {
    const clean = customState.trim();
    if (!clean) return;
    if (!normalizedStates.some((s) => s.trim().toLowerCase() === clean.toLowerCase())) {
      const formatted = clean.replace(/\b[a-z]/g, (c) => c.toUpperCase());
      const next = [...normalizedStates, formatted];
      onChange({
        studentCreditCardStates: next,
        studentCreditCardAvailable: true,
      });
    }
    setCustomState("");
  };

  return (
    <div
      className={`rounded-xl border border-emerald-200 bg-emerald-50/40 ${
        compact ? "p-3 space-y-2.5" : "p-4 space-y-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#4A7B5B]" />
          <span className="text-xs font-bold text-[#2D5A3D]">
            Student Credit Card Availability &amp; State Coverage
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={available}
              onChange={(e) =>
                onChange({
                  studentCreditCardAvailable: e.target.checked,
                  studentCreditCardStates: e.target.checked ? normalizedStates : [],
                })
              }
              className="rounded border-gray-300 text-[#4A7B5B] focus:ring-[#4A7B5B]"
            />
            Credit Card Available
          </label>
          <button
            type="button"
            onClick={() => toggleState("Bihar")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
              hasBihar
                ? "bg-[#4A7B5B] text-white border-[#4A7B5B]"
                : "bg-white text-[#4A7B5B] border-[#4A7B5B]/40 hover:bg-emerald-50"
            }`}
          >
            {hasBihar ? "✓ Bihar Student Credit Card Yojana" : "+ Bihar Student Credit Card Yojana"}
          </button>
        </div>
      </div>

      <div>
        <div className="text-[11px] font-semibold text-[#475569] mb-1.5">
          Eligible States for Student Credit Card ({normalizedStates.length} selected)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_CREDIT_CARD_STATES.map((st) => {
            const active = normalizedStates.some(
              (s) => s.trim().toLowerCase() === st.toLowerCase(),
            );
            return (
              <button
                key={st}
                type="button"
                onClick={() => toggleState(st)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition ${
                  active
                    ? "bg-[#4A7B5B] text-white border-[#4A7B5B]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-[#4A7B5B]/40"
                }`}
              >
                {active ? "✓ " : "+ "}
                {st}
              </button>
            );
          })}
          {normalizedStates
            .filter(
              (st) =>
                !COMMON_CREDIT_CARD_STATES.some(
                  (c) => c.toLowerCase() === st.trim().toLowerCase(),
                ),
            )
            .map((custom) => (
              <button
                key={custom}
                type="button"
                onClick={() => toggleState(custom)}
                className="px-2 py-0.5 rounded-md text-[11px] font-medium border bg-[#4A7B5B] text-white border-[#4A7B5B]"
              >
                ✓ {custom} ✕
              </button>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={customState}
            onChange={(e) => setCustomState(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomState();
              }
            }}
            placeholder="Add other state (e.g. Haryana, Punjab)"
            className="flex-1 h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:outline-none focus:border-[#4A7B5B]"
          />
          <button
            type="button"
            onClick={addCustomState}
            className="h-8 px-2.5 rounded-lg bg-white border border-[#4A7B5B]/40 text-[#4A7B5B] text-xs font-semibold hover:bg-emerald-50 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => onChange({ studentCreditCardNote: e.target.value })}
          placeholder="Scheme note (e.g. BSCCY up to ₹4L @ 4% / DRCC approved)"
          className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs focus:outline-none focus:border-[#4A7B5B]"
        />
      </div>
    </div>
  );
}
