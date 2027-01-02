import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  Search, Calendar, Clock, Users, FileText,
  Cpu, TrendingUp, Stethoscope, Scale, GraduationCap, BookOpen,
  Bell, ChevronRight, Globe, MapPin, Landmark
} from "lucide-react";
import { PageBannerSlider } from "./common/PageBannerSlider";
import { ExamCardGridSkeleton } from "./common/SkeletonLoaders";
import { Skeleton } from "./ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { examsApi, Exam, ExamQueryParams } from "../../api/exams.api";
import { geographyApi } from "../../api/geography.api";
import { useDebounce } from "../../hooks/useDebounce";
import { LastUpdatedBadge } from "./common/LastUpdatedBadge";

const getDefaultExamData = (category: string) => {
  let icon = FileText;
  let color = "#3B82F6";
  let bg = "#EFF6FF";

  switch (category?.toLowerCase()) {
    case "engineering": icon = Cpu; color = "#3B82F6"; bg = "#EFF6FF"; break;
    case "medical": icon = Stethoscope; color = "#EF4444"; bg = "#FEF2F2"; break;
    case "management":
    case "mba": icon = TrendingUp; color = "#F59E0B"; bg = "#FFFBEB"; break;
    case "law": icon = Scale; color = "#6366F1"; bg = "#EEF2FF"; break;
    case "central-university": icon = GraduationCap; color = "#8B5CF6"; bg = "#F5F3FF"; break;
    case "architecture":
    case "pharmacy":
    case "science": icon = BookOpen; color = "#14B8A6"; bg = "#F0FDFA"; break;
  }

  return { icon, color, bg };
};

const CATEGORIES = [
  { id: "all", label: "All Exams" },
  { id: "ENGINEERING", label: "Engineering" },
  { id: "MEDICAL", label: "Medical" },
  { id: "MANAGEMENT", label: "MBA / Management" },
  { id: "LAW", label: "Law" },
  { id: "PHARMACY", label: "Pharmacy" },
  { id: "SCIENCE", label: "Science" },
  { id: "AGRICULTURE", label: "Agriculture" },
  { id: "DESIGN", label: "Design" },
];

const LEVEL_TABS = [
  { id: "all", label: "All Levels" },
  { id: "CENTRAL_NATIONAL", label: "Central / National" },
  { id: "STATE", label: "State Level" },
  { id: "PRIVATE", label: "University / Private" },
];

function normalizeExamKey(exam: Exam): string {
  const norm = String(exam.examName || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[()[\]{}]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const scope = exam.stateId ? String(exam.stateId) : "CENTRAL";
  return `${norm}::${scope}`;
}

export default function ExamsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeLevel, setActiveLevel] = useState("all");
  const [selectedState, setSelectedState] = useState("");

  const debouncedSearch = useDebounce(search, 500);

  const { data: statesData } = useQuery({
    queryKey: ["public_states_list"],
    queryFn: () => geographyApi.getStates(),
    staleTime: 300_000,
  });
  const statesList = Array.isArray(statesData) ? statesData : [];

  const queryParams: ExamQueryParams = {
    status: "PUBLISHED",
    limit: 100,
  };
  if (debouncedSearch) queryParams.q = debouncedSearch;
  if (activeCategory !== "all") queryParams.category = activeCategory;
  if (activeLevel !== "all") queryParams.level = activeLevel;
  if (selectedState) queryParams.state = selectedState;

  const { data: examsRes, isLoading } = useQuery({
    queryKey: ["exams", queryParams],
    queryFn: () => examsApi.findAll(queryParams),
  });

  // Strict defensive deduplication on public website
  const filtered = useMemo(() => {
    const raw = examsRes?.data?.data || [];
    const seen = new Set<string>();
    return raw.filter((exam) => {
      if (exam.status && exam.status !== "PUBLISHED") return false;
      const key = normalizeExamKey(exam);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [examsRes]);

  const upcoming = useMemo(
    () =>
      filtered
        .filter((e) => e.applicationEnd && new Date(e.applicationEnd) > new Date())
        .slice(0, 4),
    [filtered],
  );

  const difficultyColor = (d: string) =>
    d === "Easy" ? "#10B981" : d === "Moderate" ? "#F59E0B" : "#EF4444";

  return (
    <div style={{ backgroundColor: "#F8FAFC" }}>
      <PageBannerSlider slot="EXAMS_TOP" />

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <nav className="flex items-center gap-2 mb-4" style={{ fontSize: "12px", color: "#94a3b8" }}>
            <Link to="/" className="hover:text-[#4A7B5B] transition-colors">Home</Link>
            <ChevronRight size={12} />
            <span style={{ color: "#4A7B5B", fontWeight: 600 }}>Exams</span>
          </nav>
          <div className="mb-2" style={{ fontSize: "12px", fontWeight: 600, color: "#4A7B5B" }}>Entrance Exams</div>
          <h1 className="mb-2" style={{ fontWeight: 800, color: "#4A7B5B", fontSize: "clamp(24px,4vw,36px)" }}>
            Central &amp; State Entrance Exams
          </h1>
          <p style={{ fontSize: "14px", color: "#64748b" }}>
            Explore JEE, NEET, CUET, State CETs and 50+ entrance exams — eligibility, dates, syllabus and top colleges
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Upcoming exams banner */}
        {upcoming.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <h2 style={{ fontSize: "15px", fontWeight: 700, color: "#4A7B5B" }}>Upcoming Registration Deadlines</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {upcoming.map((exam) => {
                const { icon: Icon, color, bg } = getDefaultExamData(exam.category);
                return (
                  <Link
                    key={exam.id}
                    to={`/exams/${exam.slug}`}
                    className="flex items-start gap-3 p-3.5 bg-white rounded-2xl border border-gray-100 hover:shadow-md hover:border-[#4A7B5B]/20 transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: bg }}>
                      <Icon size={16} style={{ color }} />
                    </div>
                    <div className="min-w-0">
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#4A7B5B" }} className="truncate">
                        {exam.examName}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5" style={{ fontSize: "10px", color: "#EF4444" }}>
                        <Calendar size={9} />
                        <span className="truncate">
                          Reg ends: {exam.applicationEnd ? new Date(exam.applicationEnd).toLocaleDateString("en-IN") : "N/A"}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Search & State Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="flex-1 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3">
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search exams by name, conducting body, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none text-sm text-gray-700 placeholder:text-gray-400"
            />
          </div>

          <div className="sm:w-64 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2.5">
            <MapPin size={15} className="text-[#4A7B5B] shrink-0" />
            <select
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                if (e.target.value && activeLevel === "CENTRAL_NATIONAL") {
                  setActiveLevel("STATE");
                }
              }}
              className="flex-1 bg-transparent border-none outline-none text-sm text-gray-700 cursor-pointer"
            >
              <option value="">All States (Central + State)</option>
              {statesList.map((st) => (
                <option key={st.id} value={st.name}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Level Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          {LEVEL_TABS.map((lvl) => (
            <button
              key={lvl.id}
              onClick={() => {
                setActiveLevel(lvl.id);
                if (lvl.id === "CENTRAL_NATIONAL") setSelectedState("");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all ${
                activeLevel === lvl.id
                  ? "bg-[#1E293B] text-white shadow-sm font-semibold"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-[#4A7B5B]/40"
              }`}
            >
              {lvl.id === "CENTRAL_NATIONAL" ? (
                <Landmark size={12} />
              ) : lvl.id === "STATE" ? (
                <MapPin size={12} />
              ) : (
                <Globe size={12} />
              )}
              {lvl.label}
            </button>
          ))}
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap shrink-0 transition-all ${
                activeCategory === cat.id
                  ? "bg-[#4A7B5B] text-white shadow-sm"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-[#4A7B5B]/40 hover:text-[#4A7B5B]"
              }`}
              style={{ fontWeight: activeCategory === cat.id ? 600 : 400 }}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <p className="mb-5" style={{ fontSize: "13px", color: "#94a3b8" }}>
          {isLoading ? (
            <Skeleton className="h-4 w-28 inline-block align-middle rounded" />
          ) : (
            `${filtered.length} exam${filtered.length === 1 ? "" : "s"} found`
          )}
        </p>

        {/* Exam cards grid */}
        {isLoading ? (
          <ExamCardGridSkeleton count={6} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((exam) => {
              const { icon: Icon, color, bg } = getDefaultExamData(exam.category);
              const isStateExam = Boolean(exam.state?.name) || exam.level === "STATE";
              const scopeText = exam.state?.name
                ? `${exam.state.name} State`
                : exam.level === "CENTRAL" || exam.level === "NATIONAL"
                  ? "Central / National"
                  : exam.level || "National";

              return (
                <Link
                  key={exam.id}
                  to={`/exams/${exam.slug}`}
                  className="group bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-lg transition-all hover:-translate-y-0.5 flex flex-col"
                >
                  {/* Top row */}
                  <div className="flex items-start justify-between mb-3 gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: bg }}>
                        <Icon size={22} style={{ color }} />
                      </div>
                      <div className="min-w-0">
                        <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#4A7B5B" }} className="truncate">
                          {exam.examName}
                        </h3>
                        <p style={{ fontSize: "11px", color: "#94a3b8" }} className="truncate">
                          {exam.conductedBy || "Examination Authority"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-xl shrink-0 text-[10px] font-bold ${
                        isStateExam
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : "bg-emerald-50 text-[#4A7B5B] border border-emerald-200"
                      }`}
                    >
                      {scopeText}
                    </span>
                  </div>

                  <p className="mb-4 line-clamp-2" style={{ fontSize: "12px", color: "#4B5563", lineHeight: 1.6 }}>
                    {exam.aiSummary || exam.description || "Official entrance examination details, eligibility, syllabus and dates."}
                  </p>

                  {/* Info grid */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {[
                      {
                        label: "Next Exam",
                        value: exam.examDate ? new Date(exam.examDate).toLocaleDateString("en-IN") : "TBA",
                      },
                      { label: "Mode", value: exam.examMode || "TBA" },
                      {
                        label: "App Fee",
                        value: exam.applicationFee ? `₹${exam.applicationFee}` : "Check Site",
                      },
                      { label: "Duration", value: exam.duration || "TBA" },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-[#F8FAFC] rounded-xl p-2.5">
                        <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: 600 }}>{label.toUpperCase()}</div>
                        <div style={{ fontSize: "11px", fontWeight: 600, color: "#4A7B5B" }} className="truncate">{value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Category + eligibility */}
                  <div className="flex items-center gap-2 mb-4">
                    <span
                      className="px-2.5 py-1 rounded-full text-white shrink-0"
                      style={{ fontSize: "10px", fontWeight: 600, backgroundColor: difficultyColor("Moderate") }}
                    >
                      {exam.category}
                    </span>
                    <span style={{ fontSize: "11px", color: "#64748b" }} className="truncate">
                      {exam.eligibility || "Check official website"}
                    </span>
                  </div>

                  {/* Reg deadline alert */}
                  {exam.applicationEnd && (
                    <div className="flex items-center gap-2 p-2.5 bg-red-50 rounded-xl mb-3">
                      <Bell size={12} className="text-red-400 shrink-0" />
                      <span style={{ fontSize: "11px", color: "#DC2626" }}>
                        Reg. Deadline: <strong>{new Date(exam.applicationEnd).toLocaleDateString("en-IN")}</strong>
                      </span>
                    </div>
                  )}

                  {(exam.updatedAt || exam.createdAt) && (
                    <div className="mb-3">
                      <LastUpdatedBadge date={exam.updatedAt} fallbackDate={exam.createdAt} variant="inline" label="Updated" />
                    </div>
                  )}

                  {/* CTAs */}
                  <div className="flex gap-2 mt-auto">
                    <span
                      className="flex-1 text-center py-2.5 bg-[#E8F3EC] text-[#4A7B5B] rounded-xl group-hover:bg-[#4A7B5B] group-hover:text-white transition-colors"
                      style={{ fontSize: "12px", fontWeight: 600 }}
                    >
                      View Details
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        navigate("/apply-now");
                      }}
                      className="flex-1 text-center py-2.5 bg-[#4A7B5B] text-white rounded-xl hover:bg-[#3d6b4d] transition-colors"
                      style={{ fontSize: "12px", fontWeight: 600 }}
                    >
                      Apply Now
                    </button>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-20">
            <FileText size={44} className="text-gray-300 mx-auto mb-3" />
            <p style={{ fontSize: "16px", color: "#94a3b8" }}>No exams found. Try adjusting your search or level filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
