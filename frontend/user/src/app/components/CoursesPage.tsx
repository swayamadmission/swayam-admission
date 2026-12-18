import React, { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Search,
  BookOpen,
  Cpu,
  TrendingUp,
  Scale,
  Stethoscope,
  Hotel,
  Wrench,
  Star,
  MapPin,
  Building2,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { coursesApi, CourseQueryParams } from "../../api/courses.api";
import { useDebounce } from "../../hooks/useDebounce";
import { PageBannerSlider } from "./common/PageBannerSlider";
import { CourseCardGridSkeleton } from "./common/SkeletonLoaders";
import { Skeleton } from "./ui/skeleton";

const CATEGORIES = [
  { id: "all", label: "All Courses", icon: BookOpen },
  { id: "engineering", label: "Engineering", icon: Cpu },
  { id: "management", label: "Management", icon: TrendingUp },
  { id: "law", label: "Law", icon: Scale },
  { id: "medical", label: "Medical", icon: Stethoscope },
  { id: "hospitality", label: "Hospitality", icon: Hotel },
  { id: "polytechnic", label: "Polytechnic", icon: Wrench },
];

const FEE_RANGES = ["All Fees", "Under ₹1L", "₹1L–₹3L", "₹3L–₹5L", "Above ₹5L"];
const DURATIONS = ["All Duration", "1 Year", "2 Years", "3 Years", "4+ Years"];
const PAGE_SIZE = 20;

function formatDurationLabel(duration?: string | null, durationType?: string | null): string {
  if (!duration || !String(duration).trim()) return "Varies";
  const text = String(duration).trim();
  if (/year|month|sem|week/i.test(text)) {
    return text;
  }
  return `${text} ${durationType ? durationType.toLowerCase() : "years"}`;
}

function formatFeeRangeLabel(
  minFee?: number | null,
  maxFee?: number | null,
  singleFee?: number | null,
): string {
  const formatCompact = (amount: number) => {
    if (amount >= 100000) {
      const l = amount / 100000;
      return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
    }
    return `₹${amount.toLocaleString("en-IN")}`;
  };

  if (typeof minFee === "number" && minFee > 0) {
    if (typeof maxFee === "number" && maxFee > minFee) {
      return `${formatCompact(minFee)} – ${formatCompact(maxFee)}`;
    }
    return `From ${formatCompact(minFee)}`;
  }
  if (typeof singleFee === "number" && singleFee > 0) {
    return formatCompact(singleFee);
  }
  return "Varies by college";
}
export default function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = (searchParams.get("category") || "all").toLowerCase();
  const initialSearch = searchParams.get("search") || searchParams.get("q") || "";
  const initialPage = Math.max(1, Number(searchParams.get("page")) || 1);

  const [activeCategory, setActiveCategory] = useState(
    CATEGORIES.some((c) => c.id === initialCategory) ? initialCategory : "all"
  );
  const [search, setSearch] = useState(initialSearch);
  const [feeRange, setFeeRange] = useState("All Fees");
  const [duration, setDuration] = useState("All Duration");
  const [page, setPage] = useState<number>(initialPage);

  const debouncedSearch = useDebounce(search, 500);

  // Reset to page 1 when section, search, fee, or duration filter changes
  const isFirstFilterRun = useRef(true);
  useEffect(() => {
    if (isFirstFilterRun.current) {
      isFirstFilterRun.current = false;
      return;
    }
    setPage(1);
  }, [activeCategory, debouncedSearch, feeRange, duration]);

  // Keep category & page synced in URL
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (activeCategory !== "all") next.set("category", activeCategory);
    else next.delete("category");
    if (page > 1) next.set("page", String(page));
    else next.delete("page");
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [activeCategory, page, searchParams, setSearchParams]);

  const queryParams: CourseQueryParams = { page, limit: PAGE_SIZE };
  if (debouncedSearch) queryParams.q = debouncedSearch;
  if (activeCategory !== "all") queryParams.category = activeCategory.toUpperCase();
  if (feeRange !== "All Fees") queryParams.feeRange = feeRange;
  if (duration !== "All Duration") queryParams.duration = duration;

  const { data: coursesRes, isLoading, isError, refetch } = useQuery({
    queryKey: ["courses", queryParams],
    queryFn: () => coursesApi.findAll(queryParams),
  });

  const filtered = coursesRes?.data || [];
  const totalCourses = coursesRes?.total || 0;
  const totalPages = Math.max(1, Math.ceil(totalCourses / PAGE_SIZE));

  useEffect(() => {
    if (!isLoading && totalCourses > 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [isLoading, totalCourses, page, totalPages]);

  const startIndex = totalCourses === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(page * PAGE_SIZE, totalCourses);

  const hasActiveFilters =
    activeCategory !== "all" || search.trim() !== "" || feeRange !== "All Fees" || duration !== "All Duration";

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === page) return;
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getVisiblePageNumbers = (): number[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 4) {
      return [1, 2, 3, 4, 5, 6, 7];
    }
    if (page >= totalPages - 3) {
      return Array.from({ length: 7 }, (_, i) => totalPages - 6 + i);
    }
    return Array.from({ length: 7 }, (_, i) => page - 3 + i);
  };

  return (
    <div style={{ backgroundColor: "#F8FAFC", minHeight: "100vh", paddingBottom: "80px" }}>
      {/* Top Banner Slot (Navbar ke bilkul neeche) */}
      <PageBannerSlider slot="COURSES_TOP" />

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="mb-2" style={{ fontSize: "12px", fontWeight: 600, color: "#4A7B5B" }}>Explore</div>
          <h1 className="mb-2" style={{ fontWeight: 800, color: "#4A7B5B", fontSize: "clamp(24px,4vw,36px)" }}>All Courses</h1>
          <p style={{ fontSize: "14px", color: "#64748b" }}>Discover 100+ courses across engineering, management, medical, law and more</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Search + filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3">
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Search courses or colleges..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none text-sm text-gray-700 placeholder:text-gray-400"
            />
          </div>
          <select
            value={feeRange}
            onChange={(e) => setFeeRange(e.target.value)}
            aria-label="Filter by fee range"
            className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:border-[#4A7B5B]"
          >
            {FEE_RANGES.map((f) => <option key={f}>{f}</option>)}
          </select>
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            aria-label="Filter by course duration"
            className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:border-[#4A7B5B]"
          >
            {DURATIONS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>

        {/* Category / Section tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-7 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm whitespace-nowrap transition-all shrink-0 ${
                activeCategory === cat.id
                  ? "bg-[#4A7B5B] text-white shadow-sm"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-[#4A7B5B] hover:text-[#4A7B5B]"
              }`}
              style={{ fontWeight: activeCategory === cat.id ? 600 : 400 }}
            >
              <cat.icon size={14} />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results count & Clear filters */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <p style={{ fontSize: "13px", color: "#94a3b8" }}>
            {isLoading ? (
              <Skeleton className="h-4 w-40 inline-block align-middle rounded" />
            ) : totalCourses > 0 ? (
              `Showing ${startIndex}–${endIndex} of ${totalCourses} courses`
            ) : (
              "0 courses found"
            )}
          </p>
          <div className="flex items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("all");
                  setSearch("");
                  setFeeRange("All Fees");
                  setDuration("All Duration");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700"
              >
                <X size={13} /> Clear filters
              </button>
            )}
            {!isLoading && totalPages > 1 && (
              <span className="text-xs font-medium text-[#64748B]">
                Page {page} of {totalPages}
              </span>
            )}
          </div>
        </div>

        {/* Course cards grid */}
        {isLoading ? (
          <CourseCardGridSkeleton count={6} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((course: any) => {
              const masterSlug = course.slug || course.id;
              const detailLink = `/courses/${masterSlug}`;
              const findCollegesLink = `/courses/${masterSlug}/colleges`;
              const applyLink = `/apply-now?courseMasterId=${encodeURIComponent(
                course.courseMasterId || course.id,
              )}&courseName=${encodeURIComponent(course.name)}`;
              const offeringCount =
                typeof course.offeringCount === "number" ? course.offeringCount : course.college?.id ? 1 : 0;
              const feeLabel = formatFeeRangeLabel(
                course.minFee,
                course.maxFee,
                course.totalFees,
              );

              return (
                <div
                  key={course.id}
                  className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 overflow-hidden"
                      style={{ backgroundColor: (course.color || "#4A7B5B") + "15" }}
                    >
                      <BookOpen size={20} style={{ color: course.color || "#4A7B5B" }} />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {course.stream && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8F3EC] text-[#2D5A3D] text-[10px] font-bold">
                            {course.stream}
                          </span>
                        )}
                        {course.level && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10px] font-bold">
                            {course.level}
                          </span>
                        )}
                      </div>
                      {offeringCount > 0 && (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[#2D5A3D] bg-[#E8F3EC] border border-[#C2DEC9]"
                          style={{ fontSize: "10px", fontWeight: 600 }}
                        >
                          <Building2 size={10} />
                          {offeringCount} {offeringCount === 1 ? "College" : "Colleges"} Offering
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to={detailLink}
                    className="mb-1 hover:underline"
                    style={{ fontSize: "15px", fontWeight: 700, color: "#4A7B5B" }}
                  >
                    {course.name}
                  </Link>

                  {course.statesPreview && course.statesPreview.length > 0 && (
                    <div className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] mb-2">
                      <MapPin size={11} className="text-[#4A7B5B] shrink-0" />
                      <span className="line-clamp-1">
                        Available in {course.statesPreview.slice(0, 3).join(", ")}
                        {course.statesCount > 3 ? ` +${course.statesCount - 3} more` : ""}
                      </span>
                    </div>
                  )}

                  {course.shortDescription && (
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                      {course.shortDescription}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {[
                      {
                        label: "Duration",
                        value: formatDurationLabel(course.duration, course.durationType),
                      },
                      {
                        label: "Fee Range",
                        value: feeLabel,
                      },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-[#F8FAFC] rounded-xl p-2.5">
                        <div style={{ fontSize: "10px", color: "#94a3b8" }}>{label}</div>
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "#4A7B5B" }}>{value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mb-3">
                    <div style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8" }} className="mb-1">
                      ELIGIBILITY
                    </div>
                    <p className="line-clamp-2" style={{ fontSize: "12px", color: "#4B5563" }}>
                      {course.eligibilitySummary || course.eligibility || "10+2 / Equivalent"}
                    </p>
                  </div>

                  <div className="mb-4 flex-1">
                    <div style={{ fontSize: "10px", fontWeight: 600, color: "#94a3b8" }} className="mb-1">
                      CAREER OPPORTUNITIES
                    </div>
                    <p className="line-clamp-2" style={{ fontSize: "12px", color: "#4B5563" }}>
                      {course.careerPaths && course.careerPaths.length > 0
                        ? course.careerPaths.slice(0, 3).join(" · ")
                        : course.careerOverview || course.careerScope || "View course intelligence & career paths"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-auto">
                    <Link
                      to={detailLink}
                      className="flex-1 min-w-[95px] text-center py-2.5 bg-[#E8F3EC] text-[#4A7B5B] rounded-xl hover:bg-[#d5eadc] transition-colors"
                      style={{ fontSize: "12px", fontWeight: 600 }}
                    >
                      View Details
                    </Link>
                    <Link
                      to={findCollegesLink}
                      className="flex-1 min-w-[100px] text-center py-2.5 border border-[#4A7B5B]/30 text-[#4A7B5B] bg-white rounded-xl hover:bg-[#F3F8F5] transition-colors"
                      style={{ fontSize: "12px", fontWeight: 600 }}
                    >
                      Find Colleges
                    </Link>
                    <Link
                      to={applyLink}
                      className="w-full text-center py-2 bg-[#4A7B5B] text-white rounded-xl hover:bg-[#3d6b4d] transition-colors"
                      style={{ fontSize: "12px", fontWeight: 600 }}
                    >
                      Apply Now
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isLoading && isError && filtered.length === 0 && (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 p-8">
            <BookOpen size={40} className="text-[#4A7B5B]/60 mx-auto mb-3" />
            <p className="text-base font-semibold text-gray-800 mb-1">
              Courses could not be loaded right now
            </p>
            <p className="text-sm text-gray-500 mb-5">
              Our server may be waking up or experiencing a temporary connection delay.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-5 py-2.5 rounded-xl bg-[#4A7B5B] text-white text-sm font-semibold hover:bg-[#3d684c] transition-colors"
            >
              Retry Loading Courses
            </button>
          </div>
        )}

        {!isLoading && !isError && filtered.length === 0 && (
          <div className="text-center py-20">
            <BookOpen size={40} className="text-gray-300 mx-auto mb-3" />
            <p style={{ fontSize: "16px", color: "#94a3b8" }}>No courses found. Try adjusting your filters.</p>
          </div>
        )}

        {/* Bottom Pagination */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-200/80">
            <p className="text-xs text-[#64748B] font-medium">
              Showing {startIndex}–{endIndex} of {totalCourses} courses (Page {page} of {totalPages})
            </p>
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              <button
                type="button"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                aria-label="Previous page"
                className="h-9 px-3 rounded-xl border border-gray-200 bg-white flex items-center gap-1 text-xs font-semibold text-gray-600 hover:border-[#4A7B5B] hover:text-[#4A7B5B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>

              {page > 4 && totalPages > 7 && (
                <>
                  <button
                    type="button"
                    onClick={() => handlePageChange(1)}
                    className="h-9 min-w-9 px-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:border-[#4A7B5B] transition-colors"
                  >
                    1
                  </button>
                  <span className="px-1 text-xs text-gray-400">...</span>
                </>
              )}

              {getVisiblePageNumbers().map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePageChange(p)}
                  aria-current={page === p ? "page" : undefined}
                  className={`h-9 min-w-9 px-3 rounded-xl text-xs font-bold transition-colors border ${
                    page === p
                      ? "bg-[#4A7B5B] text-white border-[#4A7B5B] shadow-xs"
                      : "bg-white text-gray-700 border-gray-200 hover:border-[#4A7B5B] hover:text-[#4A7B5B]"
                  }`}
                >
                  {p}
                </button>
              ))}

              {page < totalPages - 3 && totalPages > 7 && (
                <>
                  <span className="px-1 text-xs text-gray-400">...</span>
                  <button
                    type="button"
                    onClick={() => handlePageChange(totalPages)}
                    className="h-9 min-w-9 px-2.5 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:border-[#4A7B5B] transition-colors"
                  >
                    {totalPages}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                aria-label="Next page"
                className="h-9 px-3 rounded-xl border border-gray-200 bg-white flex items-center gap-1 text-xs font-semibold text-gray-600 hover:border-[#4A7B5B] hover:text-[#4A7B5B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
