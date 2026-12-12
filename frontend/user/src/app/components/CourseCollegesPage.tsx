import React, { useState, useEffect } from "react";
import { Link, useParams, useSearchParams, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Star,
  Search,
  SlidersHorizontal,
  X,
  IndianRupee,
  Clock,
  Users,
  GraduationCap,
  Award,
  MessageSquare,
  Scale,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { coursesApi } from "../../api/courses.api";
import { geographyApi } from "../../api/geography.api";
import { useDebounce } from "../../hooks/useDebounce";
import { CollegeCardGridSkeleton } from "./common/SkeletonLoaders";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { getCollegeAccreditations } from "../../utils/collegeAccreditations";

const PAGE_SIZE = 20;

export default function CourseCollegesPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [stateFilter, setStateFilter] = useState(searchParams.get("state") || "All States");
  const [cityFilter, setCityFilter] = useState(searchParams.get("city") || "");
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") || "All Types");
  const [ownershipFilter, setOwnershipFilter] = useState(
    searchParams.get("ownership") || "All Ownerships"
  );
  const [modeFilter, setModeFilter] = useState(searchParams.get("mode") || "ALL");
  const [feeMax, setFeeMax] = useState<string>(searchParams.get("feeMax") || "");
  const [entranceExam, setEntranceExam] = useState(searchParams.get("entranceExam") || "");
  const [hasSeats, setHasSeats] = useState(searchParams.get("hasSeats") === "true");
  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "rating");
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page")) || 1));
  const [showFilters, setShowFilters] = useState(false);
  const [compareList, setCompareList] = useState<Array<{ id: string; name: string }>>([]);

  const debouncedQ = useDebounce(q, 400);

  useEffect(() => {
    setPage(1);
  }, [
    debouncedQ,
    stateFilter,
    cityFilter,
    typeFilter,
    ownershipFilter,
    modeFilter,
    feeMax,
    entranceExam,
    hasSeats,
    sortBy,
  ]);

  const { data: dbStates = [] } = useQuery({
    queryKey: ["geography_states"],
    queryFn: () => geographyApi.getStates(),
  });

  const queryParams = {
    q: debouncedQ || undefined,
    state: stateFilter !== "All States" ? stateFilter : undefined,
    city: cityFilter || undefined,
    type: typeFilter !== "All Types" ? typeFilter : undefined,
    ownership: ownershipFilter !== "All Ownerships" ? ownershipFilter : undefined,
    mode: modeFilter !== "ALL" ? modeFilter : undefined,
    feeMax: feeMax ? Number(feeMax) : undefined,
    entranceExam: entranceExam || undefined,
    hasSeats: hasSeats || undefined,
    sortBy,
    page,
    limit: PAGE_SIZE,
  };

  const { data: res, isLoading, isError } = useQuery({
    queryKey: ["course_colleges", slug, queryParams],
    queryFn: () => coursesApi.findCollegesForMaster(slug!, queryParams),
    enabled: !!slug,
  });

  const master = res?.courseMaster;
  const rows = res?.data || [];
  const total = res?.total || 0;
  const totalPages = Math.max(1, res?.totalPages || 1);

  const toggleCompare = (id: string, name: string) => {
    if (compareList.some((c) => c.id === id)) {
      setCompareList(compareList.filter((c) => c.id !== id));
    } else {
      if (compareList.length >= 3) return;
      setCompareList([...compareList, { id, name }]);
    }
  };

  const hasActiveFilters =
    q.trim() !== "" ||
    stateFilter !== "All States" ||
    cityFilter !== "" ||
    typeFilter !== "All Types" ||
    ownershipFilter !== "All Ownerships" ||
    modeFilter !== "ALL" ||
    feeMax !== "" ||
    entranceExam !== "" ||
    hasSeats;

  const clearAllFilters = () => {
    setQ("");
    setStateFilter("All States");
    setCityFilter("");
    setTypeFilter("All Types");
    setOwnershipFilter("All Ownerships");
    setModeFilter("ALL");
    setFeeMax("");
    setEntranceExam("");
    setHasSeats(false);
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  return (
    <div style={{ backgroundColor: "#F8FAFC", minHeight: "100vh", paddingBottom: "80px" }}>
      {/* Header Banner */}
      <div className="bg-white border-b border-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A7B5B] hover:underline"
              >
                <ArrowLeft size={14} /> All Courses
              </Link>
              {master && (
                <>
                  <span className="text-gray-300">/</span>
                  <Link
                    to={`/courses/${master.slug || master.id}`}
                    className="text-xs font-semibold text-[#4A7B5B] hover:underline"
                  >
                    {master.name}
                  </Link>
                </>
              )}
            </div>
            {master && (
              <div className="flex items-center gap-2">
                <Link
                  to={`/courses/${master.slug || master.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold hover:bg-[#d7ebd9]"
                >
                  <BookOpen size={14} /> View Course Intelligence
                </Link>
                <Link
                  to={`/apply-now?courseMasterId=${encodeURIComponent(master.id)}&courseName=${encodeURIComponent(master.name)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4A7B5B] text-white text-xs font-semibold hover:bg-[#3d6b4d]"
                >
                  Apply for {master.name}
                </Link>
              </div>
            )}
          </div>

          <h1 style={{ fontSize: "26px", fontWeight: 800, color: "#4A7B5B" }}>
            {master ? `Colleges Offering ${master.name}` : "Colleges Offering Course"}
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Verified published institutions currently offering admission to this program. Compare fees, seats, entrance requirements, and apply directly.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6 shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[240px] relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search offering college, city, or state..."
                className="w-full h-10 pl-9 pr-4 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#4A7B5B]"
              />
            </div>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-[#334155] focus:outline-none focus:border-[#4A7B5B]"
            >
              <option value="All States">All States</option>
              {dbStates.map((st) => (
                <option key={st.id} value={st.name}>
                  {st.name}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-[#334155] focus:outline-none focus:border-[#4A7B5B]"
            >
              <option value="All Types">All Types</option>
              <option value="GOVERNMENT">Government</option>
              <option value="PRIVATE">Private</option>
              <option value="DEEMED">Deemed</option>
              <option value="AUTONOMOUS">Autonomous</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm text-[#334155] focus:outline-none focus:border-[#4A7B5B]"
            >
              <option value="rating">Sort: Highest Rated</option>
              <option value="ranking">Sort: Top Ranked</option>
              <option value="feeAsc">Sort: Lowest Fee</option>
              <option value="feeDesc">Sort: Highest Fee</option>
              <option value="name">Sort: College A–Z</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className={`h-10 px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 transition ${
                showFilters
                  ? "bg-[#E8F3EC] border-[#4A7B5B] text-[#4A7B5B]"
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              <SlidersHorizontal size={14} /> More Filters
            </button>
          </div>

          {showFilters && (
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 pt-4 mt-4 border-t border-gray-100">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">City</label>
                <input
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  placeholder="e.g. New Delhi, Alwar"
                  className="w-full h-9 px-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#4A7B5B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Max Annual / Total Fee (₹)
                </label>
                <input
                  type="number"
                  value={feeMax}
                  onChange={(e) => setFeeMax(e.target.value)}
                  placeholder="e.g. 1000000"
                  className="w-full h-9 px-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#4A7B5B]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">Mode</label>
                <select
                  value={modeFilter}
                  onChange={(e) => setModeFilter(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="ALL">All Modes</option>
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="DISTANCE">Distance</option>
                  <option value="ONLINE">Online</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Entrance Exam
                </label>
                <input
                  value={entranceExam}
                  onChange={(e) => setEntranceExam(e.target.value)}
                  placeholder="e.g. NEET, JEE, CUET"
                  className="w-full h-9 px-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#4A7B5B]"
                />
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  id="has-seats-chk"
                  type="checkbox"
                  checked={hasSeats}
                  onChange={(e) => setHasSeats(e.target.checked)}
                  className="rounded border-gray-300 text-[#4A7B5B]"
                />
                <label htmlFor="has-seats-chk" className="text-xs font-medium text-gray-700">
                  Show only colleges with published seats &gt; 0
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Summary & Active Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="text-sm text-[#475569] font-medium">
            {isLoading
              ? "Searching verified institutions..."
              : `Found ${total} published ${total === 1 ? "college" : "colleges"} offering ${master?.name || "this course"}`}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700"
            >
              <X size={13} /> Clear filters
            </button>
          )}
        </div>

        {isError ? (
          <div className="bg-white rounded-2xl border border-red-100 p-10 text-center">
            <p className="text-sm font-semibold text-red-600 mb-2">
              Unable to load colleges for this course.
            </p>
            <Link to="/courses" className="text-xs font-semibold text-[#4A7B5B] underline">
              Return to Courses Catalog
            </Link>
          </div>
        ) : isLoading ? (
          <CollegeCardGridSkeleton count={6} />
        ) : rows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
            <Building2 size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm font-semibold text-gray-700 mb-1">
              No colleges match your selected filters
            </p>
            <p className="text-xs text-gray-400 mb-4">
              Try clearing location or fee filters to view all published colleges offering {master?.name || "this course"}.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl bg-[#4A7B5B] text-white text-xs font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((item) => {
              const col = item.college;
              const accreditations = getCollegeAccreditations(col);
              const isComparing = compareList.some((x) => x.id === col.id);

              return (
                <div
                  key={col.id}
                  className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-all flex flex-col lg:flex-row lg:items-center gap-5"
                >
                  {/* College Logo & Info */}
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="w-16 h-16 rounded-2xl border border-gray-100 bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                      {col.logo ? (
                        <ImageWithFallback
                          src={col.logo}
                          alt={col.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full h-full rounded-xl bg-[#E8F3EC] text-[#4A7B5B] flex items-center justify-center font-bold text-lg">
                          {col.name.charAt(0)}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold text-white uppercase ${
                            col.ownership === "GOVERNMENT" || col.type === "GOVERNMENT"
                              ? "bg-[#4A7B5B]"
                              : "bg-[#3B82F6]"
                          }`}
                        >
                          {col.type || col.ownership || "INSTITUTE"}
                        </span>
                        {col.nirfRanking && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                            NIRF #{col.nirfRanking}
                          </span>
                        )}
                        {accreditations.slice(0, 3).map((acc) => (
                          <span
                            key={acc}
                            className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10px] font-semibold"
                          >
                            {acc}
                          </span>
                        ))}
                        {item.variantsCount > 1 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8F3EC] text-[#2D5A3D] text-[10px] font-semibold">
                            {item.variantsCount} Campus / Program Offerings
                          </span>
                        )}
                      </div>

                      <Link
                        to={`/colleges/${col.slug || col.id}`}
                        className="text-base font-bold text-[#4A7B5B] hover:underline block truncate"
                      >
                        {col.name}
                      </Link>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} className="text-[#4A7B5B]" />
                          {col.city}, {col.state}
                        </span>
                        {col.rating && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#4A7B5B]">
                            <Star size={12} className="fill-[#F0AE1A] text-[#F0AE1A]" />
                            {col.rating}
                          </span>
                        )}
                        {item.campuses && item.campuses.length > 0 && (
                          <span className="text-[11px] text-gray-500">
                            Campuses: {item.campuses.join(", ")}
                          </span>
                        )}
                      </div>

                      {/* Offering Metric Pills */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
                        <div className="bg-[#F8FAFC] rounded-xl p-2">
                          <div className="text-[10px] text-gray-400 flex items-center gap-1">
                            <IndianRupee size={10} /> Total / Annual Fees
                          </div>
                          <div className="text-xs font-bold text-[#4A7B5B]">
                            {item.totalFees
                              ? `₹${item.totalFees.toLocaleString("en-IN")}`
                              : "Fee not published"}
                          </div>
                        </div>
                        <div className="bg-[#F8FAFC] rounded-xl p-2">
                          <div className="text-[10px] text-gray-400 flex items-center gap-1">
                            <Clock size={10} /> Duration & Mode
                          </div>
                          <div className="text-xs font-semibold text-gray-700">
                            {item.duration} · {item.mode?.replace(/_/g, " ") || "Full Time"}
                          </div>
                        </div>
                        <div className="bg-[#F8FAFC] rounded-xl p-2">
                          <div className="text-[10px] text-gray-400 flex items-center gap-1">
                            <Users size={10} /> Intake / Seats
                          </div>
                          <div className="text-xs font-semibold text-gray-700">
                            {typeof item.seats === "number" && item.seats > 0
                              ? `${item.seats} Seats`
                              : "Verify on inquiry"}
                          </div>
                        </div>
                        <div className="bg-[#F8FAFC] rounded-xl p-2">
                          <div className="text-[10px] text-gray-400 flex items-center gap-1">
                            <Award size={10} /> Entrance Exam
                          </div>
                          <div className="text-xs font-semibold text-gray-700 truncate">
                            {item.entranceExam || "Merit / Counselling"}
                          </div>
                        </div>
                      </div>

                      {item.eligibility && (
                        <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                          <span className="font-semibold text-gray-700">Eligibility: </span>
                          {item.eligibility}
                        </p>
                      )}

                      {col.placementPercentage && (
                        <p className="text-[11px] text-[#2D5A3D] mt-1 font-medium">
                          Published College Placements: {col.placementPercentage}%
                          {col.averagePackage ? ` · Avg Package: ₹${col.averagePackage} LPA` : ""}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Action Column */}
                  <div className="flex flex-row lg:flex-col flex-wrap gap-2 shrink-0 lg:w-48">
                    <Link
                      to={`/colleges/${col.slug || col.id}`}
                      className="flex-1 lg:w-full text-center py-2 px-3 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold hover:bg-[#d6eada] transition"
                    >
                      View College
                    </Link>
                    <Link
                      to={`/apply-now?collegeId=${encodeURIComponent(col.id)}&courseId=${encodeURIComponent(item.primaryCourseId)}&courseMasterId=${encodeURIComponent(item.courseMasterId)}`}
                      className="flex-1 lg:w-full text-center py-2 px-3 rounded-xl bg-[#4A7B5B] text-white text-xs font-semibold hover:bg-[#3d6b4d] transition"
                    >
                      Apply Now
                    </Link>
                    <div className="flex gap-2 w-full">
                      <button
                        type="button"
                        onClick={() => toggleCompare(col.id, col.name)}
                        className={`flex-1 py-2 px-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1 transition ${
                          isComparing
                            ? "bg-amber-50 border-amber-300 text-amber-800"
                            : "border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        <Scale size={12} /> {isComparing ? "Added" : "Compare"}
                      </button>
                      <Link
                        to={`/ai-counselor?q=${encodeURIComponent(`Tell me about ${item.courseName} at ${col.name}`)}`}
                        className="flex-1 py-2 px-2 rounded-xl border border-[#4A7B5B]/30 text-[#4A7B5B] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#F3F8F5]"
                      >
                        <MessageSquare size={12} /> Counselor
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between border-t border-gray-200 pt-4">
            <span className="text-xs text-gray-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Compare Tray */}
      {compareList.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-white border border-[#4A7B5B]/30 shadow-xl rounded-2xl px-4 py-3 flex items-center gap-3 max-w-xl w-[92vw]">
          <GraduationCap size={18} className="text-[#4A7B5B] shrink-0" />
          <div className="flex-1 min-w-0 text-xs font-medium text-gray-700 truncate">
            Comparing: {compareList.map((c) => c.name).join(" vs ")}
          </div>
          <button
            type="button"
            onClick={() => navigate(`/colleges/compare?ids=${compareList.map((c) => c.id).join(",")}`)}
            className="px-3.5 py-1.5 rounded-xl bg-[#4A7B5B] text-white text-xs font-semibold shrink-0"
          >
            Compare ({compareList.length})
          </button>
          <button
            type="button"
            onClick={() => setCompareList([])}
            className="text-gray-400 hover:text-gray-700"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
