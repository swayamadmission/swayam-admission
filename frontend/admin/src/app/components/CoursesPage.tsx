import { useState } from "react";
import {
  Search, Plus, Download, LayoutGrid, Table2,
  BookOpen, GraduationCap, IndianRupee, Star, Users,
  MoreHorizontal, Edit, Trash2, Eye, ChevronLeft, ChevronRight,
  ChevronDown, Filter, Layers, GitMerge, CheckCircle2, XCircle, Building2, Upload,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  coursesApi,
  ADMIN_CATEGORY_LABELS,
  type Course,
  type CourseMaster,
  type CourseQueryParams,
} from "../../api/courses.api";
import { useDebounce } from "../../hooks/useDebounce";
import CourseFormModal from "./CourseFormModal";
import CourseDetailDrawer from "./CourseDetailDrawer";
import CourseMasterModal from "./CourseMasterModal";
import BulkCourseUploadModal from "./BulkCourseUploadModal";

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  ...ADMIN_CATEGORY_LABELS,
  COMPUTER_APPLICATIONS: "Computer Apps",
  HOTEL_MANAGEMENT: "Hotel Mgmt",
};

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  DENTAL: { bg: "#FCE7F3", text: "#BE185D" },
  MEDICAL: { bg: "#FEE2E2", text: "#DC2626" },
  ENGINEERING: { bg: "#DBEAFE", text: "#2563EB" },
  MANAGEMENT: { bg: "#F3E8FF", text: "#7C3AED" },
  VETERINARY: { bg: "#FEF9C3", text: "#A16207" },
  AYURVEDA: { bg: "#DCFCE7", text: "#15803D" },
  UNANI: { bg: "#CCFBF1", text: "#0F766E" },
  HOMEOPATHY: { bg: "#E0E7FF", text: "#4338CA" },
  PARAMEDICAL: { bg: "#FFE4E6", text: "#E11D48" },
  LAW: { bg: "#FEF3C7", text: "#D97706" },
  ARTS: { bg: "#E0F2FE", text: "#0284C7" },
  SCIENCE: { bg: "#D1FAE5", text: "#059669" },
  COMMERCE: { bg: "#FED7AA", text: "#EA580C" },
  PHARMACY: { bg: "#E8F3EC", text: "#4A7B5B" },
  NURSING: { bg: "#FCE7F3", text: "#9D174D" },
  AGRICULTURE: { bg: "#ECFCCB", text: "#4D7C0F" },
  EDUCATION: { bg: "#F3E8FF", text: "#6D28D9" },
  COMPUTER_APPLICATIONS: { bg: "#E0F2FE", text: "#0369A1" },
  HOTEL_MANAGEMENT: { bg: "#FFEDD5", text: "#C2410C" },
  OTHER: { bg: "#F1F5F9", text: "#64748B" },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PUBLISHED: { bg: "#D1FAE5", text: "#059669" },
  DRAFT: { bg: "#F1F5F9", text: "#64748B" },
  ARCHIVED: { bg: "#FEE2E2", text: "#DC2626" },
};

const LEVEL_LABELS: Record<string, string> = {
  UG: "UG", PG: "PG", DIPLOMA: "Diploma", CERTIFICATE: "Certificate",
  PHD: "PhD", INTEGRATED: "Integrated",
};

const MODE_LABELS: Record<string, string> = {
  FULL_TIME: "Full Time", PART_TIME: "Part Time", DISTANCE: "Distance",
  ONLINE: "Online", HYBRID: "Hybrid",
};

const labelFmt = (s?: string) =>
  (s ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const catConf = (cat?: string) =>
  CATEGORY_COLORS[cat ?? "OTHER"] ?? CATEGORY_COLORS.OTHER;

// ─── Component ────────────────────────────────────────────────────────────────

export default function CoursesPage() {
  const queryClient = useQueryClient();

  // ── UI State ──────────────────────────────────────────────────────────────
  const [catalogMode, setCatalogMode] = useState<"masters" | "offerings" | "requests">("masters");
  const [view, setView] = useState<"grid" | "table">("table");
  const [search, setSearch] = useState("");
  const dSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);

  // Filters
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [mode, setMode] = useState("");
  const [status, setStatus] = useState("");
  const [featured, setFeatured] = useState("");
  const [creditCardFilter, setCreditCardFilter] = useState("");
  const [selectedMasterFilter, setSelectedMasterFilter] = useState<{ id?: string; name: string } | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isMasterModalOpen, setIsMasterModalOpen] = useState(false);
  const [isBulkCourseOpen, setIsBulkCourseOpen] = useState(false);
  const [selectedMasterId, setSelectedMasterId] = useState<string | null>(null);
  const [mergeSourceMaster, setMergeSourceMaster] = useState<CourseMaster | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Action menu
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const LIMIT = 20;

  // ── Queries ───────────────────────────────────────────────────────────────
  const params: CourseQueryParams = {
    page,
    limit: LIMIT,
    ...(dSearch && { q: dSearch }),
    ...(selectedMasterFilter?.id && { courseMasterId: selectedMasterFilter.id }),
    ...(category && { category }),
    ...(level && { level }),
    ...(mode && { mode }),
    ...(status && { status }),
    ...(featured && { featured: featured === "true" }),
    ...(creditCardFilter === "any" && { creditCardAvailable: true }),
    ...(creditCardFilter === "bihar" && { biharCreditCard: true }),
  };

  const { data: statsRes } = useQuery({
    queryKey: ["admin_courses_stats"],
    queryFn: () => coursesApi.getStats(),
    staleTime: 60_000,
  });

  const { data: coursesRes, isLoading: loadingOfferings, isError: errorOfferings, refetch: refetchOfferings } = useQuery({
    queryKey: ["admin_courses", params],
    queryFn: () => coursesApi.findAllOfferings(params),
    enabled: catalogMode === "offerings",
    staleTime: 30_000,
  });

  const { data: mastersRes, isLoading: loadingMasters, isError: errorMasters, refetch: refetchMasters } = useQuery({
    queryKey: ["admin_course_masters", { page, limit: LIMIT, q: dSearch, category, level, status }],
    queryFn: () =>
      coursesApi.findMasters({
        page,
        limit: LIMIT,
        ...(dSearch && { q: dSearch }),
        ...(category && { category }),
        ...(level && { level }),
        ...(status && { status }),
      }),
    enabled: catalogMode === "masters" || !!mergeSourceMaster,
    staleTime: 30_000,
  });

  const { data: requestsRes, isLoading: loadingRequests, isError: errorRequests, refetch: refetchRequests } = useQuery({
    queryKey: ["admin_course_requests"],
    queryFn: () => coursesApi.findRequests(),
    enabled: catalogMode === "requests",
  });

  const stats = statsRes?.data;
  const courses = coursesRes?.data?.data ?? [];
  const masters = mastersRes?.data?.data ?? [];
  const isLegacyMastersFallback = Boolean(mastersRes?.data?.isLegacyFallback);
  const requestsList = requestsRes?.data ?? [];
  const isLoading = catalogMode === "masters" ? loadingMasters : catalogMode === "offerings" ? loadingOfferings : loadingRequests;
  const isCurrentError = catalogMode === "masters" ? errorMasters : catalogMode === "offerings" ? errorOfferings : errorRequests;
  const total = catalogMode === "masters" ? (mastersRes?.data?.total ?? 0) : (coursesRes?.data?.total ?? 0);
  const totalPages = catalogMode === "masters" ? (mastersRes?.data?.totalPages ?? 1) : (coursesRes?.data?.totalPages ?? 1);

  const archiveMasterMutation = useMutation({
    mutationFn: async (m: CourseMaster & { _legacyCourseIds?: string[] }) => {
      if (isLegacyMastersFallback && Array.isArray(m._legacyCourseIds) && m._legacyCourseIds.length > 0) {
        await Promise.all(m._legacyCourseIds.map((cid) => coursesApi.delete(cid)));
        return { legacyArchived: true };
      }
      return coursesApi.archiveMaster(m.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
      queryClient.invalidateQueries({ queryKey: ["admin_courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin_courses_stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin_dashboard_metrics"] });
    },
    onError: (err: any) => {
      alert(err?.response?.data?.message || "Failed to archive course.");
    },
  });

  const reviewRequestMutation = useMutation({
    mutationFn: ({ id, decision, existingCourseMasterId }: { id: string; decision: "APPROVE_NEW" | "LINK_EXISTING" | "REJECT"; existingCourseMasterId?: string }) =>
      coursesApi.reviewRequest(id, { decision, existingCourseMasterId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_course_requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
      queryClient.invalidateQueries({ queryKey: ["admin_courses_stats"] });
    },
    onError: (err: any) => {
      alert(err?.response?.data?.message || "Failed to review course request.");
    },
  });

  // ── Delete mutation ───────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (id: string) => coursesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
      queryClient.invalidateQueries({ queryKey: ["admin_courses_stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin_dashboard_metrics"] });
      setMenuOpen(null);
    },
    onError: (err: any) => {
      alert(err?.response?.data?.message || "Failed to archive course offering.");
    },
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  const openAdd = () => { setSelectedCourse(null); setIsFormOpen(true); };
  const openEdit = (c: Course) => { setSelectedCourse(c); setIsFormOpen(true); setIsDrawerOpen(false); };
  const openView = (c: Course) => { setSelectedCourseId(c.id); setIsDrawerOpen(true); };

  const handleDelete = (c: Course) => {
    if (window.confirm(`Archive "${c.name}"? This is a soft delete.`)) {
      deleteMutation.mutate(c.id);
    }
  };

  const handleExport = async () => {
    try {
      const res = await coursesApi.export(params);
      const blob = new Blob([res.data as BlobPart], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `courses_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Export failed. Please try again.");
    }
  };

  const resetFilters = () => {
    setCategory(""); setLevel(""); setMode("");
    setStatus(""); setFeatured(""); setCreditCardFilter(""); setSearch("");
    setSelectedMasterFilter(null);
    setPage(1);
  };

  const hasActiveFilters = !!(category || level || mode || status || featured || creditCardFilter || dSearch || selectedMasterFilter);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="p-5 lg:p-8 space-y-5" style={{ background: "#F8FAFC", minHeight: "100%" }}>

      {/* ── Stats Bar ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Unique Courses",
            value: stats?.totalUniqueCourses ?? stats?.totalCourses ?? 0,
            sub: `${stats?.draftCourses ?? 0} draft · ${stats?.publishedCourses ?? stats?.activeCourses ?? 0} published`,
            icon: BookOpen,
            color: "#4A7B5B",
            bg: "#E8F3EC",
          },
          {
            label: "College Offerings",
            value: stats?.totalOfferings ?? stats?.activeCourses ?? 0,
            sub: `${stats?.collegesOffering ?? 0} colleges offering`,
            icon: GraduationCap,
            color: "#0EA5E9",
            bg: "#DBEAFE",
          },
          {
            label: "Featured",
            value: stats?.featuredCourses ?? 0,
            sub: `${stats?.pendingReviewRequests ?? 0} pending requests`,
            icon: Star,
            color: "#D97706",
            bg: "#FEF3C7",
          },
          {
            label: "Applications",
            value: stats?.totalApplications ?? 0,
            sub: "Via courses",
            icon: Users,
            color: "#7C3AED",
            bg: "#F3E8FF",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl p-4 border border-[#F1F5F9]"
            style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="text-2xl font-bold text-[#4A7B5B]">{s.value.toLocaleString("en-IN")}</div>
                <div className="text-xs text-[#4A7B5B] font-medium mt-0.5">{s.label}</div>
                <div className="text-xs text-[#94A3B8]">{s.sub}</div>
              </div>
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: s.bg }}
              >
                <s.icon className="w-5 h-5" style={{ color: s.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Secondary stats row */}
      {stats && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Colleges Offering", value: stats.collegesOffering },
            { label: "Avg Published Offering Fee", value: `₹${(stats.averageFee ?? 0).toLocaleString("en-IN")}` },
            { label: "Most Offered Master", value: stats.mostPopularCourse ?? "—" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl p-3 border border-[#F1F5F9] text-center">
              <div className="text-sm font-semibold text-[#4A7B5B] truncate">{String(s.value)}</div>
              <div className="text-xs text-[#94A3B8] mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Management View Switcher (Masters vs Offerings vs Requests) ──────── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-2">
        {[
          { id: "masters", label: "Canonical Course Masters", icon: Layers },
          { id: "offerings", label: "College Course Offerings", icon: Building2 },
          {
            id: "requests",
            label: `New Course Requests${stats?.pendingReviewRequests ? ` (${stats.pendingReviewRequests})` : ""}`,
            icon: GitMerge,
          },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => {
              setCatalogMode(m.id as any);
              if (m.id !== "offerings") setSelectedMasterFilter(null);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              catalogMode === m.id
                ? "bg-[#4A7B5B] text-white shadow-xs"
                : "bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#F8FAFC]"
            }`}
          >
            <m.icon className="w-3.5 h-3.5" />
            {m.label}
          </button>
        ))}
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search courses, colleges..."
              className="w-64 h-9 pl-9 pr-4 rounded-xl border border-[#E2E8F0] bg-white text-sm focus:outline-none focus:border-[#4A7B5B] transition-colors"
            />
          </div>

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`h-9 px-3 rounded-xl border text-sm font-medium flex items-center gap-1.5 transition-colors ${
              hasActiveFilters
                ? "border-[#4A7B5B] text-[#4A7B5B] bg-[#E8F3EC]"
                : "border-[#E2E8F0] text-[#475569] bg-white hover:bg-[#F8FAFC]"
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
            {selectedMasterFilter && catalogMode === "offerings" && (
            <span className="h-9 px-3 rounded-xl bg-[#E8F3EC] border border-[#4A7B5B]/30 text-xs font-semibold text-[#2D5A3D] inline-flex items-center gap-1.5">
              Course: {selectedMasterFilter.name}
              <button
                type="button"
                onClick={() => { setSelectedMasterFilter(null); setPage(1); }}
                className="text-[#4A7B5B] hover:text-red-600 font-bold ml-1"
                aria-label="Clear course filter"
              >
                ×
              </button>
            </span>
          )}

          {hasActiveFilters && (
              <span
                className="w-4 h-4 rounded-full text-xs flex items-center justify-center text-white"
                style={{ background: "#4A7B5B", fontSize: "10px" }}
              >
                ✓
              </span>
            )}
          </button>

          {selectedMasterFilter && catalogMode === "offerings" && (
            <span className="h-9 px-3 rounded-xl bg-[#E8F3EC] border border-[#4A7B5B]/30 text-xs font-semibold text-[#2D5A3D] inline-flex items-center gap-1.5">
              Course: {selectedMasterFilter.name}
              <button
                type="button"
                onClick={() => { setSelectedMasterFilter(null); setPage(1); }}
                className="text-[#4A7B5B] hover:text-red-600 font-bold ml-1"
                aria-label="Clear course filter"
              >
                ×
              </button>
            </span>
          )}

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs text-[#94A3B8] hover:text-red-500 transition-colors"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          <button
            onClick={() => setIsBulkCourseOpen(true)}
            className="h-9 px-3.5 rounded-xl border border-[#4A7B5B]/30 bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#d5ebd9] transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Bulk Upload Courses (.xlsx)
          </button>

          <button
            onClick={handleExport}
            className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white text-[#475569] text-sm font-medium flex items-center gap-1.5 hover:bg-[#F8FAFC] transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          {/* View Toggle */}
          <div className="flex items-center bg-[#F1F5F9] rounded-xl p-0.5">
            <button
              onClick={() => setView("table")}
              className="flex items-center px-2.5 h-7 rounded-lg text-xs transition-colors"
              style={{
                background: view === "table" ? "#fff" : "transparent",
                color: view === "table" ? "#4A7B5B" : "#94A3B8",
              }}
            >
              <Table2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setView("grid")}
              className="flex items-center px-2.5 h-7 rounded-lg text-xs transition-colors"
              style={{
                background: view === "grid" ? "#fff" : "transparent",
                color: view === "grid" ? "#4A7B5B" : "#94A3B8",
              }}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={() => {
              if (isLegacyMastersFallback) {
                openAdd();
                return;
              }
              setSelectedMasterId(null);
              setIsMasterModalOpen(true);
            }}
            className="h-9 px-3.5 rounded-xl text-[#4A7B5B] bg-[#E8F3EC] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#d5ebd9] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Course Master
          </button>

          <button
            onClick={openAdd}
            className="h-9 px-4 rounded-xl text-white text-sm font-medium flex items-center gap-1.5 transition-colors"
            style={{ background: "#4A7B5B" }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Offering
          </button>
        </div>
      </div>

      {/* ── Filter Panel ──────────────────────────────────────────────────────── */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* Category */}
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Category</label>
              <div className="relative">
                <select
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                  className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs bg-white appearance-none focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="">All Categories</option>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#94A3B8] pointer-events-none" />
              </div>
            </div>

            {/* Level */}
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Level</label>
              <div className="relative">
                <select
                  value={level}
                  onChange={(e) => { setLevel(e.target.value); setPage(1); }}
                  className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs bg-white appearance-none focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="">All Levels</option>
                  {Object.entries(LEVEL_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#94A3B8] pointer-events-none" />
              </div>
            </div>

            {/* Mode */}
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Mode</label>
              <div className="relative">
                <select
                  value={mode}
                  onChange={(e) => { setMode(e.target.value); setPage(1); }}
                  className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs bg-white appearance-none focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="">All Modes</option>
                  {Object.entries(MODE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#94A3B8] pointer-events-none" />
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Status</label>
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                  className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs bg-white appearance-none focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="">All Statuses</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#94A3B8] pointer-events-none" />
              </div>
            </div>

            {/* Featured / Credit Card */}
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">Credit Card / Popular</label>
              <div className="flex gap-1.5">
                <select
                  value={featured}
                  onChange={(e) => { setFeatured(e.target.value); setPage(1); }}
                  className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs bg-white appearance-none focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="">All Popularity</option>
                  <option value="true">Popular Only</option>
                  <option value="false">Standard</option>
                </select>
                <select
                  value={creditCardFilter}
                  onChange={(e) => { setCreditCardFilter(e.target.value); setPage(1); }}
                  className="w-full h-8 px-2 rounded-lg border border-[#E2E8F0] text-xs bg-white appearance-none focus:outline-none focus:border-[#4A7B5B]"
                >
                  <option value="">All Credit Cards</option>
                  <option value="any">Credit Card Avail.</option>
                  <option value="bihar">Bihar Yojana</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Result count ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between text-xs text-[#94A3B8]">
        <span>
          {isLoading ? "Loading..." : `${total.toLocaleString("en-IN")} course${total !== 1 ? "s" : ""} found`}
        </span>
        {total > 0 && (
          <span>
            Page {page} of {totalPages}
          </span>
        )}
      </div>

      {/* ── Loading Skeleton ──────────────────────────────────────────────────── */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-[#F1F5F9] p-4 animate-pulse">
              <div className="flex gap-4">
                <div className="h-4 bg-gray-100 rounded w-48" />
                <div className="h-4 bg-gray-100 rounded w-32" />
                <div className="h-4 bg-gray-100 rounded w-20" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── API Error Banner ─────────────────────────────────────────────────── */}
      {!isLoading && isCurrentError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-red-700 font-medium">
            Failed to load courses from the backend API. Please verify your login session or retry.
          </div>
          <button
            onClick={() => {
              if (catalogMode === "masters") refetchMasters();
              else if (catalogMode === "offerings") refetchOfferings();
              else refetchRequests();
            }}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Legacy Sync Banner (if Render backend hasn't deployed CourseMaster API yet) ── */}
      {!isLoading && catalogMode === "masters" && isLegacyMastersFallback && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
          <span>
            Showing grouped courses from the active backend endpoint. Use <strong>Edit</strong> / <strong>Archive</strong> below or switch to <strong>College Course Offerings</strong> to add/edit/delete college offerings.
          </span>
          <button
            onClick={() => { setCatalogMode("offerings"); setPage(1); }}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 shrink-0"
          >
            View All Offerings
          </button>
        </div>
      )}

      {/* ── CANONICAL COURSE MASTERS VIEW ───────────────────────────────────── */}
      {!isLoading && !isCurrentError && catalogMode === "masters" && (
        masters.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#F1F5F9]">
            <BookOpen className="mx-auto h-10 w-10 text-gray-300 mb-3" />
            <p className="text-sm font-semibold text-[#4A7B5B]">No canonical course masters found</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#F1F5F9] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px]">
                <thead>
                  <tr style={{ background: "#F8FAFC" }}>
                    {["Canonical Course", "Category / Stream", "Level", "Offerings", "Verified Metrics", "Status", "Actions"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[#64748B]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {masters.map((m: any, idx) => {
                    const cat = catConf(m.category);
                    const st = STATUS_COLORS[m.status] ?? STATUS_COLORS.DRAFT;
                    return (
                      <tr key={m.id} className="border-t border-[#F1F5F9] hover:bg-[#F8FAFC]" style={{ background: idx % 2 === 0 ? "#fff" : "#FAFAFA" }}>
                        <td className="px-4 py-3">
                          <div className="text-sm font-semibold text-[#4A7B5B]">{m.name}</div>
                          <div className="text-xs text-[#94A3B8]">
                            {m.degreeType ? `${m.degreeType} · ` : ""}{m.duration} · {m.slug}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-md text-xs font-medium" style={cat}>
                            {CATEGORY_LABELS[m.category] ?? m.category}
                          </span>
                          {m.stream && <div className="text-[11px] text-[#64748B] mt-0.5">{m.stream}</div>}
                          {(m.studentCreditCardAvailable || (Array.isArray(m.studentCreditCardStates) && m.studentCreditCardStates.length > 0)) && (
                            <div className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                              💳 Credit Card{(m.studentCreditCardStates || []).length > 0 ? `: ${m.studentCreditCardStates.slice(0, 2).join(", ")}` : ""}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#475569]">{LEVEL_LABELS[m.level] ?? m.level}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              if (isLegacyMastersFallback) {
                                setSelectedMasterFilter(null);
                                setSearch(m.name);
                              } else {
                                setSelectedMasterFilter({ id: m.id, name: m.name });
                              }
                              setCatalogMode("offerings");
                              setPage(1);
                            }}
                            title="View all colleges offering this course"
                            className="px-2.5 py-1 rounded-full bg-[#E8F3EC] text-[#2D5A3D] text-xs font-bold hover:bg-[#d5ebd9] transition-colors cursor-pointer"
                          >
                            {m.offeringCollegesCount ?? m._count?.offerings ?? 0} Colleges
                          </button>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#475569]">
                          {m._count?.annualMetrics ?? 0} metrics · {m._count?.dataSources ?? 0} sources
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold" style={st}>{labelFmt(m.status)}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                if (isLegacyMastersFallback && m._legacyCourse) {
                                  openEdit(m._legacyCourse);
                                  return;
                                }
                                setSelectedMasterId(m.id);
                                setIsMasterModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold hover:bg-[#d5ebd9]"
                            >
                              {isLegacyMastersFallback ? "Edit Course" : "Edit Intelligence"}
                            </button>
                            {!isLegacyMastersFallback && (
                              <button
                                onClick={() => { setMergeSourceMaster(m); setMergeTargetId(""); }}
                                title="Merge duplicate into canonical target"
                                className="px-2 py-1 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50"
                              >
                                Merge
                              </button>
                            )}
                            <button
                              onClick={() => { if (confirm(`Archive "${m.name}"?`)) archiveMasterMutation.mutate(m); }}
                              title="Archive / Delete Course"
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* ── COURSE MASTER REQUESTS REVIEW VIEW ──────────────────────────────── */}
      {!isLoading && !isCurrentError && catalogMode === "requests" && (
        <div className="bg-white rounded-2xl border border-[#F1F5F9] overflow-hidden shadow-xs p-4 space-y-3">
          {requestsList.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">No new canonical course requests pending.</div>
          ) : requestsList.map((reqItem: any) => (
            <div key={reqItem.id} className="p-4 rounded-xl border border-gray-100 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#4A7B5B]">{reqItem.requestedName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white border text-[10px] font-semibold">{reqItem.level}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-semibold">{reqItem.status}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Requested by {reqItem.college?.name || "Admin / Partner"} ({reqItem.requestedBy?.fullName || "User"})
                </div>
                {Array.isArray(reqItem.duplicateCandidates) && reqItem.duplicateCandidates.length > 0 && (
                  <div className="text-[11px] text-amber-700 mt-1">
                    Possible duplicate candidates: {reqItem.duplicateCandidates.map((d: any) => d.name).join(", ")}
                  </div>
                )}
              </div>
              {reqItem.status === "PENDING" && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => reviewRequestMutation.mutate({ id: reqItem.id, decision: "APPROVE_NEW" })}
                    className="px-3 py-1.5 rounded-lg bg-[#4A7B5B] text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve New
                  </button>
                  <button
                    onClick={() => reviewRequestMutation.mutate({ id: reqItem.id, decision: "REJECT" })}
                    className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── COLLEGE OFFERINGS VIEW (PRESERVED) ───────────────────────────────── */}
      {!isLoading && !isCurrentError && catalogMode === "offerings" && courses.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-[#F1F5F9] shadow-sm">
          <BookOpen className="mx-auto h-12 w-12 mb-4" style={{ color: "#CBD5E1" }} />
          <h3 className="text-lg font-semibold text-[#4A7B5B] mb-1">No courses found</h3>
          <p className="text-[#94A3B8] text-sm mb-4">
            {hasActiveFilters
              ? "Try adjusting your search or filter criteria."
              : "Get started by adding the first course."}
          </p>
          {!hasActiveFilters && (
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-medium"
              style={{ background: "#4A7B5B" }}
            >
              <Plus className="w-4 h-4" />
              Add First Course
            </button>
          )}
        </div>
      )}

      {/* ── TABLE VIEW ───────────────────────────────────────────────────────── */}
      {!isLoading && catalogMode === "offerings" && courses.length > 0 && view === "table" && (
        <div
          className="bg-white rounded-2xl border border-[#F1F5F9] overflow-hidden"
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr style={{ background: "#F8FAFC" }}>
                  {[
                    "Course",
                    "College",
                    "Category",
                    "Level",
                    "Mode",
                    "Fee",
                    "Seats",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold text-[#64748B]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {courses.map((course, idx) => {
                  const cat = catConf(course.category);
                  const st = STATUS_COLORS[course.status] ?? STATUS_COLORS.DRAFT;
                  return (
                    <tr
                      key={course.id}
                      className="border-t border-[#F1F5F9] hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                      style={{ background: idx % 2 === 0 ? "#fff" : "#FAFAFA" }}
                      onClick={() => openView(course)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                            style={{ background: cat.bg }}
                          >
                            <GraduationCap className="w-4 h-4" style={{ color: cat.text }} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#4A7B5B] truncate max-w-[200px]">
                              {course.name}
                            </div>
                            {course.featured && (
                              <span className="text-xs text-[#D97706]">⭐ Featured</span>
                            )}
                            {(course.studentCreditCardAvailable || (Array.isArray(course.studentCreditCardStates) && course.studentCreditCardStates.length > 0)) && (
                              <div className="mt-0.5 text-[10px] font-semibold text-emerald-700">
                                💳 {(course.studentCreditCardStates || []).length > 0 ? course.studentCreditCardStates.join(", ") : "Student Credit Card"}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-[#475569] truncate max-w-[160px]">
                          {course.college?.name ?? "—"}
                        </div>
                        <div className="text-xs text-[#94A3B8]">
                          {course.college?.city ?? ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="px-2 py-0.5 rounded-md text-xs font-medium"
                          style={cat}
                        >
                          {CATEGORY_LABELS[course.category] ?? course.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[#475569]">
                          {LEVEL_LABELS[course.level] ?? course.level}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-[#475569]">
                          {MODE_LABELS[course.mode] ?? course.mode}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-medium text-[#4A7B5B]">
                          {course.totalFees
                            ? `₹${(course.totalFees / 100000).toFixed(1)}L`
                            : "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-[#475569]">
                          {course.seats ?? "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          style={st}
                        >
                          {labelFmt(course.status)}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="relative">
                          <button
                            onClick={() =>
                              setMenuOpen(
                                menuOpen === course.id ? null : course.id
                              )
                            }
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569] transition-colors"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>

                          {menuOpen === course.id && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setMenuOpen(null)}
                              />
                              <div className="absolute right-0 top-8 z-20 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-1 w-40">
                                <button
                                  onClick={() => { openView(course); setMenuOpen(null); }}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-[#374151] hover:bg-[#F8FAFC]"
                                >
                                  <Eye className="w-4 h-4 text-[#94A3B8]" />
                                  View Details
                                </button>
                                <button
                                  onClick={() => { openEdit(course); setMenuOpen(null); }}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-[#374151] hover:bg-[#F8FAFC]"
                                >
                                  <Edit className="w-4 h-4 text-[#94A3B8]" />
                                  Edit Course
                                </button>
                                <hr className="my-1 border-[#F1F5F9]" />
                                <button
                                  onClick={() => handleDelete(course)}
                                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Archive
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── GRID VIEW ────────────────────────────────────────────────────────── */}
      {!isLoading && catalogMode === "offerings" && courses.length > 0 && view === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {courses.map((course) => {
            const cat = catConf(course.category);
            const st = STATUS_COLORS[course.status] ?? STATUS_COLORS.DRAFT;
            return (
              <div
                key={course.id}
                onClick={() => openView(course)}
                className="bg-white rounded-2xl border border-[#F1F5F9] p-4 cursor-pointer hover:shadow-md transition-all group"
                style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
              >
                {/* Card top */}
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: cat.bg }}
                  >
                    <GraduationCap className="w-5 h-5" style={{ color: cat.text }} />
                  </div>
                  <div className="flex items-center gap-1">
                    {course.featured && (
                      <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                    )}
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={st}
                    >
                      {labelFmt(course.status)}
                    </span>
                  </div>
                </div>

                {/* Course name */}
                <h3 className="text-sm font-bold text-[#4A7B5B] mb-1 line-clamp-2 leading-tight group-hover:text-[#4A7B5B] transition-colors">
                  {course.name}
                </h3>
                <p className="text-xs text-[#94A3B8] mb-3 truncate">
                  {course.college?.name ?? ""}
                </p>

                {/* Category + Level chips */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span
                    className="text-xs px-2 py-0.5 rounded-md font-medium"
                    style={cat}
                  >
                    {CATEGORY_LABELS[course.category] ?? course.category}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-[#F1F5F9] text-[#64748B]">
                    {LEVEL_LABELS[course.level] ?? course.level}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-[#F1F5F9] text-[#64748B]">
                    {course.duration}Y
                  </span>
                </div>

                {/* Footer row */}
                <div className="flex items-center justify-between pt-3 border-t border-[#F8FAFC]">
                  <div className="flex items-center gap-1 text-xs text-[#475569]">
                    <IndianRupee className="w-3 h-3" />
                    {course.totalFees
                      ? `${(course.totalFees / 100000).toFixed(1)}L`
                      : "—"}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-[#94A3B8]">
                    <Users className="w-3 h-3" />
                    {course._count?.applications ?? 0} apps
                  </div>
                </div>

                {/* Action buttons (appear on hover) */}
                <div className="flex gap-1.5 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); openEdit(course); }}
                    className="flex-1 h-7 rounded-lg text-xs font-medium flex items-center justify-center gap-1"
                    style={{ background: "#E8F3EC", color: "#4A7B5B" }}
                  >
                    <Edit className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(course); }}
                    className="h-7 px-2 rounded-lg text-xs text-red-600 border border-red-100 hover:bg-red-50 flex items-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Pagination ────────────────────────────────────────────────────────── */}
      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="h-8 w-8 rounded-xl border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            let p: number;
            if (totalPages <= 7) {
              p = i + 1;
            } else if (page <= 4) {
              p = i + 1;
            } else if (page >= totalPages - 3) {
              p = totalPages - 6 + i;
            } else {
              p = page - 3 + i;
            }
            return (
              <button
                key={p}
                onClick={() => setPage(p)}
                className="h-8 w-8 rounded-xl text-sm font-medium transition-colors"
                style={{
                  background: page === p ? "#4A7B5B" : "white",
                  color: page === p ? "white" : "#475569",
                  border: `1px solid ${page === p ? "#4A7B5B" : "#E2E8F0"}`,
                }}
              >
                {p}
              </button>
            );
          })}

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="h-8 w-8 rounded-xl border border-[#E2E8F0] flex items-center justify-center text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────────────────────── */}
      <CourseMasterModal
        isOpen={isMasterModalOpen}
        onClose={() => setIsMasterModalOpen(false)}
        masterId={selectedMasterId}
      />

      {mergeSourceMaster && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#4A7B5B]">Merge Duplicate Course Master</h3>
            <p className="text-xs text-gray-600">
              Reassign all colleges, applications, metrics, and sources from <strong>{mergeSourceMaster.name}</strong> into a target canonical Course Master safely without losing records.
            </p>
            <select
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-gray-200 text-xs bg-white"
            >
              <option value="">Select Canonical Target Course Master...</option>
              {masters.filter((x) => x.id !== mergeSourceMaster.id).map((x) => (
                <option key={x.id} value={x.id}>{x.name} ({x.level})</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setMergeSourceMaster(null)} className="px-4 py-2 rounded-xl border text-xs">Cancel</button>
              <button
                disabled={!mergeTargetId}
                onClick={async () => {
                  await coursesApi.mergeMaster(mergeSourceMaster.id, mergeTargetId);
                  setMergeSourceMaster(null);
                  queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
                  queryClient.invalidateQueries({ queryKey: ["admin_courses_stats"] });
                }}
                className="px-4 py-2 rounded-xl bg-[#4A7B5B] text-white text-xs font-semibold disabled:opacity-50"
              >
                Confirm Safe Merge
              </button>
            </div>
          </div>
        </div>
      )}

      <CourseFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        course={selectedCourse}
      />

      <CourseDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        courseId={selectedCourseId}
        onEdit={openEdit}
      />

      <BulkCourseUploadModal
        isOpen={isBulkCourseOpen}
        onClose={() => setIsBulkCourseOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin_courses"] });
          queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
          queryClient.invalidateQueries({ queryKey: ["admin_courses_stats"] });
          queryClient.invalidateQueries({ queryKey: ["admin_colleges"] });
          queryClient.invalidateQueries({ queryKey: ["admin_dashboard_metrics"] });
        }}
      />
    </div>
  );
}
