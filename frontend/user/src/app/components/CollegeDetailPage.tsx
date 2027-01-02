import React, { useState, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router";
import {
  MapPin,
  Star,
  Phone,
  CheckCircle2,
  Building2,
  Users,
  Award,
  BookOpen,
  IndianRupee,
  Home,
  FileText,
  Download,
  Mail,
  Globe,
  ImageIcon,
  Sparkles,
  Calendar,
  Bookmark,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ShieldCheck,
  Briefcase,
  Wifi,
  Dumbbell,
  Stethoscope,
  Bus,
  Utensils,
  Monitor,
  HelpCircle,
  Video,
  Scale,
  Tag,
  MessageCircle,
  ExternalLink,
  Layers,
  CreditCard,
} from "lucide-react";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { ZIAF_GRADIENT, ZiafAiLogo } from "./common/ZiafAiBrand";
import { DetailPageSkeleton } from "./common/SkeletonLoaders";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { collegesApi } from "../../api/colleges.api";
import { recommendationApi } from "../../api/recommendation.api";
import { studyMaterialsApi } from "../../api/study-materials.api";
import { usersApi } from "../../api/users.api";
import { useAuth as useAuthContext } from "../../context/AuthContext";
import { getCollegeAccreditations } from "../../utils/collegeAccreditations";
import { LastUpdatedBadge, formatLastUpdatedDateTime } from "./common/LastUpdatedBadge";

const TABS = ["Overview", "Courses & Fees", "Hostel", "Placement", "Study Materials", "Gallery"];

function extractYouTubeEmbedUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const match =
    trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,15})/) ||
    trimmed.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,15})/);
  if (match?.[1]) {
    return `https://www.youtube.com/embed/${match[1]}`;
  }
  return null;
}

function getFacilityIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("wi-fi") || lower.includes("wifi")) return Wifi;
  if (lower.includes("gym") || lower.includes("sport") || lower.includes("swim")) return Dumbbell;
  if (lower.includes("medic") || lower.includes("hospital") || lower.includes("health")) return Stethoscope;
  if (lower.includes("transport") || lower.includes("bus")) return Bus;
  if (lower.includes("cafe") || lower.includes("mess") || lower.includes("dining")) return Utensils;
  if (lower.includes("computer") || lower.includes("lab")) return Monitor;
  if (lower.includes("security") || lower.includes("cctv")) return ShieldCheck;
  return Building2;
}

export default function CollegeDetailPage() {
  const { id } = useParams();
  const { isLoggedIn } = useAuthContext();
  const queryClient = useQueryClient();

  const { data: shortlistIdsRes } = useQuery({
    queryKey: ["shortlist_ids"],
    queryFn: () => usersApi.getShortlistIds(),
    enabled: isLoggedIn,
  });

  const rawShortlist = shortlistIdsRes?.data;
  const savedIds: string[] = Array.isArray(rawShortlist)
    ? rawShortlist
    : Array.isArray(rawShortlist?.data)
    ? rawShortlist.data
    : Array.isArray(rawShortlist?.collegeIds)
    ? rawShortlist.collegeIds
    : [];
  const { data: collegeRes, isLoading } = useQuery({
    queryKey: ["college", id],
    queryFn: async () => {
      try {
        return await collegesApi.findById(id as string);
      } catch (err: any) {
        if (err?.response?.status === 404 && id && id.includes("-")) {
          const hint = id.split("-").slice(0, 2).join(" ");
          const searchRes = await collegesApi.findAll({ q: hint, limit: 50 });
          const matched = (searchRes?.data?.data || []).find(
            (c) => c.slug?.toLowerCase() === String(id).toLowerCase()
          );
          if (matched?.id) {
            return await collegesApi.findById(matched.id);
          }
        }
        throw err;
      }
    },
    enabled: !!id,
  });

  const apiCollege = collegeRes?.data;
  const resolvedCollegeId = apiCollege?.id;

  const isSaved = resolvedCollegeId ? savedIds.includes(resolvedCollegeId) : false;

  const toggleSaveMutation = useMutation({
    mutationFn: () => usersApi.toggleShortlist((resolvedCollegeId || id) as string),
    onSuccess: (res: any) => {
      const savedNow = res?.data?.saved ?? res?.data?.isSaved ?? !isSaved;
      toast.success(
        savedNow ? "College bookmarked and saved to your dashboard!" : "College removed from saved list"
      );
      queryClient.invalidateQueries({ queryKey: ["shortlist_ids"] });
      queryClient.invalidateQueries({ queryKey: ["shortlist"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update saved college");
    },
  });

  const handleToggleSave = () => {
    if (!isLoggedIn) {
      toast.error("Please login to save colleges to your shortlist");
      return;
    }
    if (!resolvedCollegeId && !id) return;
    toggleSaveMutation.mutate();
  };

  const { data: matchRes } = useQuery({
    queryKey: ["matchScore", resolvedCollegeId],
    queryFn: () => recommendationApi.getMatchScore(resolvedCollegeId as string),
    enabled: !!resolvedCollegeId && isLoggedIn,
  });

  const { data: materialsRes } = useQuery({
    queryKey: ["college_materials", resolvedCollegeId],
    queryFn: () => studyMaterialsApi.getByCollege(resolvedCollegeId as string, 12),
    enabled: !!resolvedCollegeId,
  });

  const { data: similarCollegesRes } = useQuery({
    queryKey: ["similar_colleges", apiCollege?.state, id],
    queryFn: () => collegesApi.findAll({ state: apiCollege?.state, status: "PUBLISHED", limit: 5 }),
    enabled: !!apiCollege?.state,
  });

  const matchData = matchRes?.data;

  useEffect(() => {
    if (apiCollege) {
      document.title = apiCollege.seoTitle || `${apiCollege.name} Admissions, Fees & Placements | Swayam Admission`;
      if (apiCollege.seoDescription) {
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement("meta");
          metaDesc.setAttribute("name", "description");
          document.head.appendChild(metaDesc);
        }
        metaDesc.setAttribute("content", apiCollege.seoDescription);
      }
    }
  }, [apiCollege]);

  const [activeTab, setActiveTab] = useState("Overview");
  const [courseLevelFilter, setCourseLevelFilter] = useState<string>("ALL");
  const [courseViewMode, setCourseViewMode] = useState<"cards" | "table">("cards");
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [galleryCategoryFilter, setGalleryCategoryFilter] = useState<string>("All");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState<number | null>(null);

  const galleryItems = apiCollege?.gallery || apiCollege?.galleries || [];

  const filteredGalleryItems = useMemo(() => {
    if (galleryCategoryFilter === "All") return galleryItems;
    return galleryItems.filter((g) => (g.category || "Campus") === galleryCategoryFilter);
  }, [galleryItems, galleryCategoryFilter]);

  const galleryCategories = useMemo(() => {
    const cats = Array.from(new Set(galleryItems.map((g) => g.category || "Campus")));
    return ["All", ...cats];
  }, [galleryItems]);

  const uniqueCollegeCourses = useMemo(() => {
    const raw = apiCollege?.courses || [];
    const seen = new Set<string>();
    return raw.filter((c: any) => {
      if (!c?.name?.trim()) return false;
      const normName = String(c.name || "")
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "");
      const key = `${c.courseMasterId || normName}::${String(c.campus || "").trim().toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [apiCollege?.courses]);

  const filteredCourses = useMemo(() => {
    if (courseLevelFilter === "ALL") return uniqueCollegeCourses;
    return uniqueCollegeCourses.filter((c: any) => (c.level || "UG").toUpperCase() === courseLevelFilter);
  }, [uniqueCollegeCourses, courseLevelFilter]);

  const courseLevels = useMemo(() => {
    const levels = Array.from(new Set(uniqueCollegeCourses.map((c: any) => (c.level || "UG").toUpperCase())));
    return ["ALL", ...levels];
  }, [uniqueCollegeCourses]);

  const similarColleges = useMemo(() => {
    const list: any[] = Array.isArray((similarCollegesRes as any)?.data?.data)
      ? (similarCollegesRes as any).data.data
      : Array.isArray((similarCollegesRes as any)?.data)
      ? (similarCollegesRes as any).data
      : [];
    return list.filter((c) => c.id !== apiCollege?.id).slice(0, 3);
  }, [similarCollegesRes, apiCollege?.id]);

  if (isLoading) {
    return <DetailPageSkeleton />;
  }

  if (!apiCollege) {
    return (
      <div className="text-center py-28 max-w-md mx-auto px-4">
        <Building2 className="w-12 h-12 text-[#94A3B8] mx-auto mb-3 opacity-60" />
        <h2 className="text-xl font-bold text-gray-800 mb-2">College Not Found</h2>
        <p className="text-sm text-gray-500 mb-6">The college you are looking for is either unpublished or does not exist.</p>
        <Link to="/colleges" className="px-5 py-2.5 bg-[#4A7B5B] text-white rounded-xl text-sm font-semibold hover:bg-[#3d6b4d] transition-colors">
          Browse All Colleges
        </Link>
      </div>
    );
  }

  const formatFees = () => {
    if (apiCollege.courses && apiCollege.courses.length > 0) {
      const feesList = apiCollege.courses
        .map((c) => c.totalFees || (typeof c.fees === "number" ? c.fees : null))
        .filter((f): f is number => f !== null && f > 0);
      if (feesList.length > 0) {
        const minFee = Math.min(...feesList);
        const maxFee = Math.max(...feesList);
        if (minFee === maxFee) {
          return minFee >= 100000 ? `₹${(minFee / 100000).toFixed(1)}L/yr` : `₹${minFee.toLocaleString()}/yr`;
        }
        return `₹${(minFee / 100000).toFixed(1)}L – ₹${(maxFee / 100000).toFixed(1)}L/yr`;
      }
    }
    if (apiCollege.totalFees && apiCollege.totalFees > 0) {
      return apiCollege.totalFees >= 100000
        ? `₹${(apiCollege.totalFees / 100000).toFixed(1)}L/yr`
        : `₹${apiCollege.totalFees.toLocaleString()}/yr`;
    }
    return "Fees on Request";
  };

  const bannerImg =
    apiCollege.banner ||
    apiCollege.img ||
    (galleryItems.length > 0 ? galleryItems[0].imageUrl : "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&q=80");

  const collegeDesc =
    apiCollege.fullDescription ||
    apiCollege.shortDescription ||
    `${apiCollege.name} is a premier educational institution in ${apiCollege.city}, ${apiCollege.state} dedicated to academic excellence, industry-oriented training, and student development.`;

  const hostelAvailable =
    apiCollege.hostelAvailable || apiCollege.boysHostelAvailable || apiCollege.girlsHostelAvailable || false;

  const placementCompanies = apiCollege.placementCompanies || [];
  const linkedMaterials = materialsRes?.data?.data || apiCollege.StudyMaterial || [];
  const academicResources = Array.isArray(apiCollege.academicResources) ? apiCollege.academicResources : [];
  const otherFacilitiesList = Array.isArray(apiCollege.otherFacilities)
    ? apiCollege.otherFacilities
    : typeof apiCollege.otherFacilities === "string"
    ? apiCollege.otherFacilities.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  const allFaqs = [...(apiCollege.CollegeFAQ || []), ...(apiCollege.faqs || [])];
  const rankingHighlights = Array.isArray(apiCollege.rankingHighlights) ? apiCollege.rankingHighlights : [];
  const importantDates = Array.isArray(apiCollege.importantDates) ? apiCollege.importantDates : [];
  const scholarshipDetails = Array.isArray(apiCollege.scholarshipDetails) ? apiCollege.scholarshipDetails : [];
  const hostelRoomTypes = Array.isArray(apiCollege.hostelRoomTypes) ? apiCollege.hostelRoomTypes : [];
  const placementStats = Array.isArray(apiCollege.placementStats) ? apiCollege.placementStats : [];
  const acceptedExams = Array.isArray(apiCollege.acceptedExams) ? apiCollege.acceptedExams : [];
  const relatedTags = Array.isArray(apiCollege.relatedTags) ? apiCollege.relatedTags : [];
  const placementSectors = Array.isArray(apiCollege.placementSectors) ? apiCollege.placementSectors : [];
  const approvedReviews = Array.isArray(apiCollege.reviews) ? apiCollege.reviews : [];
  const campusVideosList = [
    ...(apiCollege.campusVideoUrl ? [{ title: `${apiCollege.name} Campus Overview`, videoUrl: apiCollege.campusVideoUrl, category: "Campus Tour" }] : []),
    ...(Array.isArray(apiCollege.campusVideos) ? apiCollege.campusVideos : []),
  ];

  const ratingEntries = apiCollege.reviewBreakdown
    ? [
        { label: "Academics", score: apiCollege.reviewBreakdown.academics },
        { label: "Faculty", score: apiCollege.reviewBreakdown.faculty },
        { label: "Infrastructure", score: apiCollege.reviewBreakdown.infrastructure },
        { label: "Placements", score: apiCollege.reviewBreakdown.placements },
        { label: "Hostel & Mess", score: apiCollege.reviewBreakdown.hostel },
      ].filter((e) => typeof e.score === "number" && e.score > 0)
    : [];

  return (
    <div style={{ backgroundColor: "#F8FAFC" }} className="min-h-screen">
      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
          <nav className="flex items-center gap-1.5 text-xs text-gray-400 overflow-x-auto no-scrollbar whitespace-nowrap">
            <Link to="/" className="hover:text-[#4A7B5B] transition-colors">Home</Link>
            <ChevronRight size={12} className="shrink-0" />
            <Link to="/colleges" className="hover:text-[#4A7B5B] transition-colors">Colleges</Link>
            {apiCollege.state && (
              <>
                <ChevronRight size={12} className="shrink-0" />
                <Link to={`/colleges?state=${encodeURIComponent(apiCollege.state)}`} className="hover:text-[#4A7B5B] transition-colors">
                  {apiCollege.state}
                </Link>
              </>
            )}
            <ChevronRight size={12} className="shrink-0" />
            <span className="font-semibold text-[#4A7B5B] truncate">{apiCollege.name}</span>
          </nav>
        </div>
      </div>

      {/* Banner Hero */}
      <div className="relative h-64 sm:h-80 overflow-hidden bg-slate-900">
        <ImageWithFallback src={bannerImg} alt={apiCollege.name} className="w-full h-full object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
        <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-6 pb-6 max-w-7xl mx-auto">
          <div className="flex items-end justify-between flex-wrap gap-4">
            <div className="flex items-start sm:items-center gap-4">
              {apiCollege.logo ? (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-1.5 shadow-lg border border-white/20 shrink-0 overflow-hidden flex items-center justify-center">
                  <img src={apiCollege.logo} alt={`${apiCollege.name} logo`} className="w-full h-full object-contain rounded-xl" />
                </div>
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shrink-0 flex items-center justify-center text-white font-bold text-xl sm:text-2xl shadow-lg">
                  {apiCollege.name ? apiCollege.name.charAt(0) : "C"}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  {apiCollege.verified && (
                    <span className="px-2.5 py-0.5 rounded-full text-white bg-emerald-600 inline-flex items-center gap-1" style={{ fontSize: "11px", fontWeight: 700 }}>
                      <ShieldCheck size={11} /> Verified
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-white ${apiCollege.type === "GOVERNMENT" ? "bg-[#4A7B5B]" : "bg-[#3B82F6]"}`}
                    style={{ fontSize: "11px", fontWeight: 600 }}
                  >
                    {apiCollege.type || "College"} {apiCollege.establishedYear ? `· Est. ${apiCollege.establishedYear}` : ""}
                  </span>
                  {apiCollege.ownership && (
                    <span className="px-2.5 py-0.5 rounded-full text-white bg-slate-700/80" style={{ fontSize: "11px", fontWeight: 600 }}>
                      {apiCollege.ownership}
                    </span>
                  )}
                  {getCollegeAccreditations(apiCollege).map((acc) => (
                    <span key={acc} className="px-2.5 py-0.5 rounded-full text-slate-800 bg-white/95 font-bold shadow-xs" style={{ fontSize: "10px" }}>
                      {acc}
                    </span>
                  ))}
                  {matchData?.matchScore && (
                    <span
                      style={{ background: ZIAF_GRADIENT, fontSize: "11px", fontWeight: 800 }}
                      className="px-2.5 py-0.5 rounded-full text-white inline-flex items-center gap-1.5 shadow-xs"
                    >
                      <ZiafAiLogo size="xs" variant="outline" /> {matchData.matchScore}% Ziaf AI Match
                    </span>
                  )}
                </div>

                <h1 className="text-white mb-2" style={{ fontSize: "clamp(20px,3.2vw,32px)", fontWeight: 800 }}>
                  {apiCollege.name}
                </h1>

                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-1 text-white/90">
                    <MapPin size={14} className="text-[#F0AE1A]" />
                    <span style={{ fontSize: "13px" }}>{apiCollege.city}, {apiCollege.state}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Star size={14} className="fill-[#F0AE1A] text-[#F0AE1A]" />
                    <span className="text-white" style={{ fontSize: "13px", fontWeight: 700 }}>
                      {apiCollege.rating ? apiCollege.rating.toFixed(1) : "4.2"}
                    </span>
                    <span className="text-white/75" style={{ fontSize: "12px" }}>
                      ({approvedReviews.length > 0 ? `${approvedReviews.length} verified reviews` : apiCollege._count?.applications ? `${apiCollege._count.applications * 12}+ applicants` : "Verified Institution"})
                    </span>
                  </div>
                  <LastUpdatedBadge date={apiCollege.updatedAt} fallbackDate={apiCollege.createdAt} variant="light" />
                </div>
              </div>
            </div>

            {/* Direct Banner Actions */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {apiCollege.brochureUrl && (
                <a
                  href={apiCollege.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="px-4 py-3 rounded-xl font-bold text-sm shadow-md transition-all inline-flex items-center gap-2 bg-[#F0AE1A] hover:bg-[#d99b14] text-white"
                >
                  <Download size={16} /> Brochure
                </a>
              )}
              <button
                type="button"
                onClick={handleToggleSave}
                disabled={toggleSaveMutation.isPending}
                className={`px-4 py-3 rounded-xl font-bold text-sm shadow-md transition-all inline-flex items-center gap-2 backdrop-blur-sm border ${
                  isSaved ? "bg-[#4A7B5B] text-white border-[#4A7B5B]" : "bg-white/15 text-white hover:bg-white/25 border-white/25"
                }`}
              >
                <Bookmark size={16} className={isSaved ? "fill-white text-white" : "text-white"} />
                {toggleSaveMutation.isPending ? "..." : isSaved ? "Saved" : "Save College"}
              </button>
              <div className="hidden sm:block">
                <Link
                  to={`/apply-now?collegeId=${apiCollege.id}`}
                  className="px-6 py-3 bg-[#4A7B5B] hover:bg-[#3d6b4d] text-white rounded-xl font-bold text-sm shadow-lg transition-all inline-flex items-center gap-2"
                >
                  Apply for Admission
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Approvals & Accreditations */}
            {(() => {
              const allAccreditations = getCollegeAccreditations(apiCollege);
              if (allAccreditations.length === 0) return null;
              return (
                <div className="flex items-center gap-2 flex-wrap mb-5">
                  {allAccreditations.map((a: string) => (
                    <span key={a} className="flex items-center gap-1 px-3 py-1.5 bg-[#E8F3EC] rounded-xl text-[#4A7B5B]" style={{ fontSize: "11px", fontWeight: 600 }}>
                      <CheckCircle2 size={12} /> {a}
                    </span>
                  ))}
                </div>
              );
            })()}

            {/* 6 Core Tabs */}
            <div className="flex gap-1 overflow-x-auto pb-2 mb-6 no-scrollbar border-b border-gray-200">
              {TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActiveTab(t)}
                  className={`px-4 py-2.5 rounded-t-lg text-sm whitespace-nowrap transition-colors shrink-0 ${
                    activeTab === t ? "text-[#4A7B5B] border-b-2 border-[#4A7B5B] font-bold" : "text-gray-500 hover:text-gray-800 font-medium"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* 1. OVERVIEW TAB */}
            {activeTab === "Overview" && (
              <div className="space-y-6">
                {/* About */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-3">
                  <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-[#4A7B5B]" /> About the College
                  </h3>
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{collegeDesc}</p>
                  {apiCollege.recognitionSummary && (
                    <div className="p-3 bg-[#E8F3EC]/60 border border-[#4A7B5B]/20 rounded-xl text-xs text-[#2D5A3D] font-medium flex items-center gap-2">
                      <ShieldCheck size={15} className="text-[#4A7B5B] shrink-0" />
                      <span>{apiCollege.recognitionSummary}</span>
                    </div>
                  )}
                </div>

                {/* Institutional Highlights Grid (8 Key Cards) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { Icon: Building2, label: "Ownership / Type", value: `${apiCollege.ownership || "Private"} · ${apiCollege.type || "College"}` },
                    { Icon: Calendar, label: "Established", value: apiCollege.establishedYear ? `${apiCollege.establishedYear}` : "Recognized" },
                    { Icon: Award, label: "NAAC / Approval", value: apiCollege.naacGrade ? `Grade ${apiCollege.naacGrade}` : (apiCollege.approvals?.[0] || "Accredited") },
                    { Icon: Sparkles, label: "NIRF / Rank", value: apiCollege.nirfRanking ? `#${apiCollege.nirfRanking} NIRF` : apiCollege.ranking ? `#${apiCollege.ranking} Ranked` : "Top Rated" },
                    { Icon: IndianRupee, label: "Annual Fees Range", value: formatFees() },
                    { Icon: Users, label: "Placement Rate", value: apiCollege.placementPercentage ? `${apiCollege.placementPercentage}%` : "On Track" },
                    { Icon: Home, label: "Affiliation", value: apiCollege.university || "Autonomous / Univ." },
                    { Icon: MapPin, label: "Campus Size", value: apiCollege.campusArea || `${apiCollege.city}, ${apiCollege.state}` },
                  ].map(({ Icon, label, value }) => (
                    <div key={label} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                      <div className="w-9 h-9 bg-[#E8F3EC] rounded-xl flex items-center justify-center mb-2">
                        <Icon size={16} className="text-[#4A7B5B]" />
                      </div>
                      <div className="text-xs text-gray-400 font-medium">{label}</div>
                      <div className="text-sm font-bold text-[#4A7B5B] mt-0.5 truncate" title={String(value)}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Rankings & Accreditations */}
                {rankingHighlights.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#F0AE1A]" /> Rankings & Institutional Honours
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {rankingHighlights.map((rk, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200/80">
                          <div className="text-xs font-semibold text-gray-500">{rk.agency} {rk.year ? `(${rk.year})` : ""}</div>
                          <div className="text-lg font-black text-[#4A7B5B] mt-1">{rk.rank}</div>
                          {rk.category && <div className="text-[11px] text-gray-500 mt-0.5">{rk.category}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Admissions Process, Eligibility, Accepted Exams, Cutoffs & Dates */}
                {(apiCollege.admissionProcess || apiCollege.eligibilitySummary || acceptedExams.length > 0 || apiCollege.cutoffHighlights || importantDates.length > 0) && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <FileText className="w-5 h-5 text-[#4A7B5B]" /> Admissions, Eligibility & Entrance Exams
                    </h3>

                    {acceptedExams.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Accepted Entrance Exams</div>
                        <div className="flex flex-wrap gap-2">
                          {acceptedExams.map((ex) => (
                            <span key={ex} className="px-3 py-1.5 bg-[#E8F3EC] text-[#4A7B5B] rounded-xl text-xs font-bold">
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {apiCollege.admissionProcess && (
                        <div className="p-4 bg-[#F8FAFC] rounded-xl border border-gray-100">
                          <div className="text-xs font-bold text-[#4A7B5B] mb-1.5">Admission Process</div>
                          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">{apiCollege.admissionProcess}</p>
                        </div>
                      )}
                      {apiCollege.eligibilitySummary && (
                        <div className="p-4 bg-[#F8FAFC] rounded-xl border border-gray-100">
                          <div className="text-xs font-bold text-[#4A7B5B] mb-1.5">Eligibility Criteria</div>
                          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">{apiCollege.eligibilitySummary}</p>
                        </div>
                      )}
                    </div>

                    {apiCollege.cutoffHighlights && (
                      <div className="p-4 bg-amber-50/60 border border-amber-200/70 rounded-xl">
                        <div className="text-xs font-bold text-amber-800 mb-1">Cutoff & Merit Trends</div>
                        <p className="text-xs sm:text-sm text-amber-950/90 leading-relaxed whitespace-pre-line">{apiCollege.cutoffHighlights}</p>
                      </div>
                    )}

                    {importantDates.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2.5">Important Admission Dates</div>
                        <div className="overflow-x-auto rounded-xl border border-gray-100">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-[#F8FAFC] text-gray-500 uppercase">
                              <tr>
                                <th className="py-2.5 px-4 font-semibold">Event</th>
                                <th className="py-2.5 px-4 font-semibold">Schedule / Date</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {importantDates.map((dt, idx) => (
                                <tr key={idx} className="hover:bg-gray-50">
                                  <td className="py-2.5 px-4 font-semibold text-gray-800">{dt.event}</td>
                                  <td className="py-2.5 px-4 font-bold text-[#4A7B5B]">{dt.date}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Scholarships & Financial Aid */}
                {(apiCollege.scholarshipAvailable || apiCollege.drccAccepted || scholarshipDetails.length > 0) && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-[#F0AE1A]" /> Scholarships & Financial Aid
                        </h3>
                        {apiCollege.drccAccepted && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                            <CreditCard size={13} className="shrink-0" />
                            DRCC Accepted (Bihar Student Credit Card)
                          </span>
                        )}
                      </div>
                      <Link to="/scholarships" className="text-xs font-semibold text-[#4A7B5B] hover:underline">
                        Explore Govt & State Scholarships
                      </Link>
                    </div>
                    {scholarshipDetails.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {scholarshipDetails.map((sc, i) => (
                          <div key={i} className="p-4 rounded-xl bg-[#E8F3EC]/50 border border-[#4A7B5B]/20">
                            <div className="font-bold text-sm text-[#4A7B5B]">{sc.title}</div>
                            {sc.benefit && <div className="text-xs font-semibold text-emerald-700 mt-1">{sc.benefit}</div>}
                            {sc.criteria && <div className="text-xs text-gray-600 mt-1">{sc.criteria}</div>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-gray-600">
                        Merit-based, need-based, and government scholarships (NSP / State schemes) are available for eligible applicants.
                      </p>
                    )}
                  </div>
                )}

                {/* Campus Facilities & Infrastructure */}
                {otherFacilitiesList.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <Layers className="w-5 h-5 text-[#4A7B5B]" /> Campus Facilities & Infrastructure
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {otherFacilitiesList.map((fac) => {
                        const FacIcon = getFacilityIcon(fac);
                        return (
                          <div key={fac} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-gray-100">
                            <div className="w-8 h-8 rounded-lg bg-[#E8F3EC] flex items-center justify-center shrink-0">
                              <FacIcon size={15} className="text-[#4A7B5B]" />
                            </div>
                            <span className="text-xs font-semibold text-gray-700 leading-tight">{fac}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Student Reviews & Category Breakdown */}
                {(ratingEntries.length > 0 || approvedReviews.length > 0) && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                        <Star className="w-5 h-5 fill-[#F0AE1A] text-[#F0AE1A]" /> Student Ratings & Reviews
                      </h3>
                      <div className="flex items-center gap-1.5 px-3 py-1 bg-[#E8F3EC] rounded-xl text-xs font-bold text-[#4A7B5B]">
                        <Star size={13} className="fill-[#F0AE1A] text-[#F0AE1A]" />
                        {apiCollege.rating ? apiCollege.rating.toFixed(1) : "4.2"} / 5.0
                      </div>
                    </div>

                    {ratingEntries.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-[#F8FAFC] p-4 rounded-xl border border-gray-100">
                        {ratingEntries.map((entry) => {
                          const pct = Math.min(100, Math.max(0, ((entry.score || 0) / 5) * 100));
                          return (
                            <div key={entry.label} className="space-y-1">
                              <div className="flex justify-between text-xs font-semibold text-gray-700">
                                <span>{entry.label}</span>
                                <span className="text-[#4A7B5B] font-bold">{entry.score?.toFixed(1)} / 5.0</span>
                              </div>
                              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div className="h-full bg-[#4A7B5B] rounded-full" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {approvedReviews.length > 0 && (
                      <div className="space-y-3">
                        {approvedReviews.slice(0, 5).map((rev) => (
                          <div key={rev.id} className="p-4 rounded-xl border border-gray-100 bg-[#F8FAFC]">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-gray-800">{rev.user?.fullName || "Verified Student"}</span>
                                {rev.isVerifiedStudent && (
                                  <span className="px-2 py-0.5 bg-[#E8F3EC] text-[#4A7B5B] rounded-full text-[10px] font-bold">
                                    Verified Student
                                  </span>
                                )}
                              </div>
                              <span className="flex items-center gap-1 text-xs font-bold text-[#4A7B5B]">
                                <Star size={12} className="fill-[#F0AE1A] text-[#F0AE1A]" /> {rev.rating.toFixed(1)}
                              </span>
                            </div>
                            {rev.title && <div className="text-xs font-bold text-gray-900 mb-1">{rev.title}</div>}
                            {rev.content && <p className="text-xs text-gray-600 leading-relaxed">{rev.content}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* College FAQs */}
                {allFaqs.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <HelpCircle className="w-5 h-5 text-[#4A7B5B]" /> Frequently Asked Questions
                    </h3>
                    <div className="space-y-2.5">
                      {allFaqs.map((fq: any, idx: number) => {
                        const isOpen = openFaqIdx === idx;
                        return (
                          <div key={fq.id || idx} className="border border-gray-100 rounded-xl bg-[#F8FAFC] overflow-hidden">
                            <button
                              type="button"
                              onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                              className="w-full flex items-center justify-between p-4 text-left"
                            >
                              <span className="text-xs sm:text-sm font-bold text-[#4A7B5B] pr-3">{fq.question}</span>
                              {isOpen ? <ChevronUp size={16} className="text-[#4A7B5B] shrink-0" /> : <ChevronDown size={16} className="text-gray-400 shrink-0" />}
                            </button>
                            {isOpen && (
                              <div className="px-4 pb-4 text-xs sm:text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-3">
                                {fq.answer}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Location, Official Contact & Related Tags */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                  <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                    <Globe className="w-5 h-5 text-[#4A7B5B]" /> Contact & Campus Location
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-600">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#4A7B5B] mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold block text-gray-800">Campus Address:</span>
                        <span>{apiCollege.address || `${apiCollege.city}, ${apiCollege.state}`} {apiCollege.pincode ? `– ${apiCollege.pincode}` : ""}</span>
                      </div>
                    </div>
                    {apiCollege.website && (
                      <div className="flex items-start gap-2.5">
                        <Globe className="w-4 h-4 text-[#4A7B5B] mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold block text-gray-800">Official Website:</span>
                          <a href={apiCollege.website} target="_blank" rel="noopener noreferrer" className="text-[#4A7B5B] hover:underline break-all inline-flex items-center gap-1">
                            {apiCollege.website} <ExternalLink size={12} />
                          </a>
                        </div>
                      </div>
                    )}
                    {apiCollege.email && (
                      <div className="flex items-start gap-2.5">
                        <Mail className="w-4 h-4 text-[#4A7B5B] mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold block text-gray-800">Admissions Email:</span>
                          <a href={`mailto:${apiCollege.email}`} className="text-[#4A7B5B] hover:underline">{apiCollege.email}</a>
                        </div>
                      </div>
                    )}
                    {apiCollege.phone && (
                      <div className="flex items-start gap-2.5">
                        <Phone className="w-4 h-4 text-[#4A7B5B] mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold block text-gray-800">Helpline / Phone:</span>
                          <span>{apiCollege.phone}</span>
                        </div>
                      </div>
                    )}
                    {apiCollege.whatsapp && (
                      <div className="flex items-start gap-2.5">
                        <MessageCircle className="w-4 h-4 text-[#4A7B5B] mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold block text-gray-800">WhatsApp Desk:</span>
                          <span>{apiCollege.whatsapp}</span>
                        </div>
                      </div>
                    )}
                    {apiCollege.contactPerson && (
                      <div className="flex items-start gap-2.5">
                        <Users className="w-4 h-4 text-[#4A7B5B] mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold block text-gray-800">Admissions Officer:</span>
                          <span>{apiCollege.contactPerson}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {relatedTags.length > 0 && (
                    <div className="pt-3 border-t border-gray-100">
                      <div className="text-xs font-semibold text-gray-500 mb-2 flex items-center gap-1.5">
                        <Tag size={12} /> Related Discovery Tags
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {relatedTags.map((tag) => (
                          <Link
                            key={tag}
                            to={`/colleges?q=${encodeURIComponent(tag)}`}
                            className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-gray-200 text-xs text-gray-600 hover:border-[#4A7B5B] hover:text-[#4A7B5B] transition-colors"
                          >
                            {tag}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. COURSES & FEES TAB */}
            {activeTab === "Courses & Fees" && (
              <div className="space-y-4">
                {(apiCollege.feeStructureNote || apiCollege.oneTimeFees) && (
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-2">
                    {apiCollege.feeStructureNote && (
                      <p className="text-xs sm:text-sm text-gray-700 font-medium">{apiCollege.feeStructureNote}</p>
                    )}
                    {apiCollege.oneTimeFees && (
                      <div className="px-3 py-2 bg-[#E8F3EC]/60 border border-[#4A7B5B]/20 rounded-xl text-xs font-semibold text-[#4A7B5B]">
                        Additional / One-Time Charges: {apiCollege.oneTimeFees}
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <h3 className="font-bold text-base text-[#4A7B5B]">Academic Programs & Fee Structure</h3>
                      <p className="text-xs text-gray-500 mt-0.5">Filter by degree level, inspect eligibility, entrance exams & fees</p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex bg-[#F8FAFC] p-1 rounded-xl border border-gray-200 text-xs">
                        <button
                          type="button"
                          onClick={() => setCourseViewMode("cards")}
                          className={`px-3 py-1 rounded-lg font-semibold ${courseViewMode === "cards" ? "bg-[#4A7B5B] text-white" : "text-gray-600"}`}
                        >
                          Cards
                        </button>
                        <button
                          type="button"
                          onClick={() => setCourseViewMode("table")}
                          className={`px-3 py-1 rounded-lg font-semibold ${courseViewMode === "table" ? "bg-[#4A7B5B] text-white" : "text-gray-600"}`}
                        >
                          Fee Table
                        </button>
                      </div>
                      <span className="px-3 py-1.5 bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold rounded-lg">
                        {filteredCourses.length} Programs
                      </span>
                    </div>
                  </div>

                  {courseLevels.length > 2 && (
                    <div className="px-5 py-3 bg-[#F8FAFC] border-b border-gray-100 flex items-center gap-2 overflow-x-auto no-scrollbar">
                      {courseLevels.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setCourseLevelFilter(lvl)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                            courseLevelFilter === lvl ? "bg-[#4A7B5B] text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-[#4A7B5B]"
                          }`}
                        >
                          {lvl === "ALL" ? "All Levels" : lvl}
                        </button>
                      ))}
                    </div>
                  )}

                  {!filteredCourses || filteredCourses.length === 0 ? (
                    <div className="text-center py-12 px-4 text-gray-400">
                      <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#4A7B5B]" />
                      <p className="text-sm font-medium text-gray-600">No courses listed yet for this filter.</p>
                      <p className="text-xs text-gray-400 mt-1">Please try another filter or talk to a counselor for updated offerings.</p>
                    </div>
                  ) : courseViewMode === "table" ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[#F8FAFC] text-gray-500 uppercase border-b border-gray-100">
                          <tr>
                            <th className="py-3 px-4 font-semibold">Program</th>
                            <th className="py-3 px-4 font-semibold">Duration</th>
                            <th className="py-3 px-4 font-semibold">Eligibility / Exam</th>
                            <th className="py-3 px-4 font-semibold">Semester Fee</th>
                            <th className="py-3 px-4 font-semibold">Total Fee</th>
                            <th className="py-3 px-4 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {filteredCourses.map((c: any) => {
                            const displayFees =
                              c.totalFees && c.totalFees > 0
                                ? `₹${c.totalFees >= 100000 ? `${(c.totalFees / 100000).toFixed(1)}L` : c.totalFees.toLocaleString()}`
                                : c.fees
                                ? typeof c.fees === "number" ? `₹${c.fees.toLocaleString()}` : c.fees
                                : "On Request";
                            return (
                              <tr key={c.id || c.name} className="hover:bg-[#F8FAFC]">
                                <td className="py-3 px-4">
                                  <Link
                                    to={`/courses/${c.courseMaster?.slug || c.slug || c.id}`}
                                    className="font-bold text-[#4A7B5B] hover:underline"
                                  >
                                    {c.name}
                                  </Link>
                                  {c.specialization && <div className="text-[11px] text-gray-500">{c.specialization}</div>}
                                </td>
                                <td className="py-3 px-4 text-gray-700">{c.duration || "4 Years"}</td>
                                <td className="py-3 px-4 text-gray-600 max-w-xs">
                                  {c.entranceExam && <span className="font-semibold text-[#4A7B5B] block">{c.entranceExam}</span>}
                                  <span className="line-clamp-2">{c.eligibility || "10+2 / Graduation"}</span>
                                </td>
                                <td className="py-3 px-4 text-gray-700">{c.semesterFees ? `₹${c.semesterFees.toLocaleString()}` : "-"}</td>
                                <td className="py-3 px-4 font-bold text-[#4A7B5B]">{displayFees}</td>
                                <td className="py-3 px-4 text-right">
                                  <Link to={`/apply-now?collegeId=${apiCollege.id}`} className="px-3 py-1.5 bg-[#4A7B5B] text-white rounded-lg font-semibold inline-block">
                                    Apply Now
                                  </Link>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {filteredCourses.map((c: any) => {
                        const displayFees =
                          c.totalFees && c.totalFees > 0
                            ? `₹${c.totalFees >= 100000 ? (c.totalFees / 100000).toFixed(1) + " Lakhs" : c.totalFees.toLocaleString()}`
                            : c.fees
                            ? typeof c.fees === "number" ? `₹${c.fees.toLocaleString()}` : c.fees
                            : "Contact for Fees";

                        const courseKey = c.id || c.slug || c.name;
                        const hasCollegeProgramDetails = Boolean(
                          c.programmeType ||
                            c.brochureUrl ||
                            c.introVideoUrl ||
                            c.cutoffInfo ||
                            c.campus ||
                            c.academicSession ||
                            c.description ||
                            (Array.isArray(c.syllabus) && c.syllabus.length > 0) ||
                            (Array.isArray(c.accreditations) && c.accreditations.length > 0) ||
                            (Array.isArray(c.highlights) && c.highlights.length > 0) ||
                            (Array.isArray(c.electivesOffered) && c.electivesOffered.length > 0) ||
                            c.studyAbroadOptions ||
                            (Array.isArray(c.peos) && c.peos.length > 0) ||
                            (Array.isArray(c.programOutcomes) && c.programOutcomes.length > 0) ||
                            (Array.isArray(c.programSpecificOutcomes) && c.programSpecificOutcomes.length > 0) ||
                            c.careerProspects ||
                            c.placementHighlights ||
                            c.researchHighlights ||
                            (Array.isArray(c.scholarshipSlabs) && c.scholarshipSlabs.length > 0) ||
                            c.registrationFeeNote ||
                            c.examFeeNote ||
                            c.hostelCostNote ||
                            c.educationLoanInfo ||
                            (Array.isArray(c.importantDates) && c.importantDates.length > 0) ||
                            (Array.isArray(c.admissionStages) && c.admissionStages.length > 0) ||
                            (Array.isArray(c.faqs) && c.faqs.length > 0),
                        );
                        const isExpanded = expandedCourseId === courseKey;

                        return (
                          <div key={courseKey} className="p-5 hover:bg-[#F8FAFC] transition-colors">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-start gap-3.5">
                                <div className="w-10 h-10 bg-[#E8F3EC] rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                                  <BookOpen size={18} className="text-[#4A7B5B]" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <Link
                                      to={`/courses/${c.courseMaster?.slug || c.slug || c.id}`}
                                      className="font-bold text-base text-[#4A7B5B] hover:underline"
                                    >
                                      {c.name}
                                    </Link>
                                    {c.programmeType && (
                                      <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-[10px] font-bold rounded">
                                        {c.programmeType}
                                      </span>
                                    )}
                                    {c.level && (
                                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded">{c.level}</span>
                                    )}
                                    {c.mode && (
                                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-medium rounded capitalize">
                                        {c.mode.replace("_", " ").toLowerCase()}
                                      </span>
                                    )}
                                    {c.specialization && (
                                      <span className="px-2 py-0.5 bg-[#E8F3EC] text-[#4A7B5B] text-[10px] font-semibold rounded">{c.specialization}</span>
                                    )}
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                                    <span>Duration: {c.duration || "4 Years"}</span>
                                    {c.seats && <span>· Intake: {c.seats} Seats</span>}
                                    {c.campus && <span>· Campus: {c.campus}</span>}
                                    {c.semesterFees ? <span>· Semester Fee: ₹{c.semesterFees.toLocaleString()}</span> : null}
                                    {c.applicationFee ? <span>· App Fee: ₹{c.applicationFee.toLocaleString()}</span> : null}
                                    {c.entranceExam && <span className="text-[#4A7B5B] font-semibold">· Exam: {c.entranceExam}</span>}
                                    {c.averageSalary ? <span>· Avg CTC: ₹{c.averageSalary} LPA</span> : null}
                                  </div>
                                  {c.eligibility && (
                                    <div className="text-xs text-gray-600 mt-2 bg-gray-50 p-2 rounded-lg border border-gray-100">
                                      <span className="font-semibold text-gray-700">Eligibility: </span>{c.eligibility}
                                    </div>
                                  )}
                                  {(c.scholarshipInfo || c.careerScope) && (
                                    <div className="text-xs text-[#4A7B5B] mt-1.5 flex items-center gap-1 font-medium">
                                      <Sparkles size={12} /> {c.scholarshipInfo || c.careerScope}
                                    </div>
                                  )}
                                  {(c.studentCreditCardAvailable || (Array.isArray(c.studentCreditCardStates) && c.studentCreditCardStates.length > 0)) && (
                                    <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                                      <CreditCard size={11} className="shrink-0" />
                                      Student Credit Card
                                      {Array.isArray(c.studentCreditCardStates) && c.studentCreditCardStates.length > 0
                                        ? `: ${c.studentCreditCardStates.join(", ")}`
                                        : " Eligible"}
                                    </div>
                                  )}
                                  {hasCollegeProgramDetails && (
                                    <button
                                      type="button"
                                      onClick={() => setExpandedCourseId(isExpanded ? null : courseKey)}
                                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#4A7B5B] hover:underline"
                                    >
                                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                      {isExpanded ? "Hide College Program Details" : "View College Program Details"}
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="sm:text-right shrink-0">
                                <div className="text-base font-bold text-[#4A7B5B]">{displayFees}</div>
                                <div className="text-[11px] text-gray-400 mb-2">Total Program Fee</div>
                                <div className="flex sm:justify-end gap-2">
                                  <Link
                                    to={`/courses/${c.courseMaster?.slug || c.slug || c.id}/colleges`}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#E8F3EC] text-[#4A7B5B] rounded-lg text-xs font-semibold hover:bg-[#d5eadc] transition-colors"
                                  >
                                    Find Colleges
                                  </Link>
                                  <Link
                                    to={`/apply-now?collegeId=${apiCollege.id}&courseId=${c.id || ""}`}
                                    className="inline-flex items-center gap-1 px-4 py-1.5 bg-[#4A7B5B] text-white rounded-lg text-xs font-semibold hover:bg-[#3d6b4d] transition-colors"
                                  >
                                    Apply Now
                                  </Link>
                                </div>
                              </div>
                            </div>

                            {isExpanded && hasCollegeProgramDetails && (
                              <div className="mt-4 pt-4 border-t border-gray-100 bg-white rounded-2xl p-4 border border-[#E2E8F0] space-y-4 text-xs">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                  <div className="font-bold text-[#4A7B5B] flex items-center gap-1.5">
                                    <Sparkles size={14} />
                                    {apiCollege.name} — Specific Program Details
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {c.brochureUrl && (
                                      <a
                                        href={c.brochureUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] font-semibold hover:bg-[#d5eadc]"
                                      >
                                        <Download size={12} /> Brochure PDF
                                      </a>
                                    )}
                                    {c.introVideoUrl && (
                                      <a
                                        href={c.introVideoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200"
                                      >
                                        <Video size={12} /> Program Video
                                      </a>
                                    )}
                                  </div>
                                </div>

                                {c.description && <p className="text-gray-600 leading-relaxed">{c.description}</p>}

                                {(c.cutoffInfo || c.academicSession || c.programCode) && (
                                  <div className="flex flex-wrap gap-3 text-[11px] text-gray-600">
                                    {c.academicSession && <span><strong>Session:</strong> {c.academicSession}</span>}
                                    {c.programCode && <span><strong>Program Code:</strong> {c.programCode}</span>}
                                    {c.cutoffInfo && <span><strong>Cutoff:</strong> {c.cutoffInfo}</span>}
                                  </div>
                                )}

                                {Array.isArray(c.accreditations) && c.accreditations.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {c.accreditations.map((acc: string) => (
                                      <span key={acc} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                                        {acc}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {Array.isArray(c.highlights) && c.highlights.length > 0 && (
                                  <div>
                                    <div className="font-bold text-gray-800 mb-1.5">Salient Highlights</div>
                                    <div className="grid sm:grid-cols-2 gap-2">
                                      {c.highlights.map((h: any, i: number) => (
                                        <div key={i} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-gray-100">
                                          <div className="font-semibold text-[#4A7B5B]">{h.title || h}</div>
                                          {h.description && <div className="text-gray-600 mt-0.5">{h.description}</div>}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {c.placementHighlights && (
                                  <div className="grid grid-cols-3 gap-2">
                                    {c.placementHighlights.highestPackage && (
                                      <div className="p-2.5 rounded-xl bg-emerald-50/70">
                                        <div className="text-[10px] text-gray-500">Highest Package</div>
                                        <div className="font-bold text-emerald-800">{c.placementHighlights.highestPackage}</div>
                                      </div>
                                    )}
                                    {c.placementHighlights.averageTop10Package && (
                                      <div className="p-2.5 rounded-xl bg-blue-50/70">
                                        <div className="text-[10px] text-gray-500">Top 10% Avg Package</div>
                                        <div className="font-bold text-blue-800">{c.placementHighlights.averageTop10Package}</div>
                                      </div>
                                    )}
                                    {c.placementHighlights.totalRecruiters && (
                                      <div className="p-2.5 rounded-xl bg-amber-50/70">
                                        <div className="text-[10px] text-gray-500">Recruiters</div>
                                        <div className="font-bold text-amber-800">{c.placementHighlights.totalRecruiters}</div>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {Array.isArray(c.scholarshipSlabs) && c.scholarshipSlabs.length > 0 && (
                                  <div>
                                    <div className="font-bold text-gray-800 mb-1.5">College Scholarship Slabs</div>
                                    <div className="grid sm:grid-cols-2 gap-2">
                                      {c.scholarshipSlabs.map((slab: any, i: number) => (
                                        <div key={i} className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-100">
                                          <div className="font-bold text-amber-900">{slab.category}</div>
                                          <div className="text-gray-700">{slab.cutoffOrCriteria}</div>
                                          {slab.waiverText && <div className="font-semibold text-[#4A7B5B] mt-0.5">{slab.waiverText}</div>}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {(Array.isArray(c.electivesOffered) && c.electivesOffered.length > 0) && (
                                  <div>
                                    <div className="font-bold text-gray-800 mb-1">Electives &amp; Open Minors</div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {c.electivesOffered.map((el: string) => (
                                        <span key={el} className="px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px]">{el}</span>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {(c.registrationFeeNote || c.examFeeNote || c.hostelCostNote || c.educationLoanInfo) && (
                                  <div className="grid sm:grid-cols-2 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-gray-100 text-[11px] text-gray-700">
                                    {c.registrationFeeNote && <div><strong>Registration Fee:</strong> {c.registrationFeeNote}</div>}
                                    {c.examFeeNote && <div><strong>Exam Fee:</strong> {c.examFeeNote}</div>}
                                    {c.hostelCostNote && <div><strong>Hostel &amp; Mess:</strong> {c.hostelCostNote}</div>}
                                    {c.educationLoanInfo && <div><strong>Education Loan:</strong> {c.educationLoanInfo}</div>}
                                  </div>
                                )}

                                {Array.isArray(c.importantDates) && c.importantDates.length > 0 && (
                                  <div>
                                    <div className="font-bold text-gray-800 mb-1">Important Dates</div>
                                    <div className="flex flex-wrap gap-2">
                                      {c.importantDates.map((d: any, i: number) => (
                                        <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-[11px]">
                                          <strong>{d.label}:</strong> {d.date}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {Array.isArray(c.faqs) && c.faqs.length > 0 && (
                                  <div>
                                    <div className="font-bold text-gray-800 mb-1">Program FAQs</div>
                                    <div className="space-y-1.5">
                                      {c.faqs.map((faq: any, i: number) => (
                                        <div key={i} className="p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                                          <div className="font-semibold text-gray-800">{faq.question}</div>
                                          <div className="text-gray-600 mt-0.5">{faq.answer}</div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. HOSTEL TAB */}
            {activeTab === "Hostel" && (
              <div className="space-y-5">
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-6">
                  <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                    <Home className="w-5 h-5 text-[#4A7B5B]" /> Residential & Hostel Facilities
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className={`p-5 rounded-2xl border ${apiCollege.boysHostelAvailable || hostelAvailable ? "bg-[#E8F3EC] border-[#4A7B5B]/30" : "bg-gray-50 border-gray-200"}`}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2.5">
                          <Home size={18} className={apiCollege.boysHostelAvailable || hostelAvailable ? "text-[#4A7B5B]" : "text-gray-400"} />
                          <span className="font-bold text-sm text-[#4A7B5B]">Boys Hostel</span>
                        </div>
                        {apiCollege.boysHostelCapacity && (
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#4A7B5B] text-[11px] font-bold">
                            {apiCollege.boysHostelCapacity} Beds
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-gray-600">
                        {apiCollege.boysHostelAvailable || hostelAvailable ? "Available on Campus" : "Not Available"}
                      </span>
                    </div>

                    <div className={`p-5 rounded-2xl border ${apiCollege.girlsHostelAvailable || hostelAvailable ? "bg-[#E8F3EC] border-[#4A7B5B]/30" : "bg-gray-50 border-gray-200"}`}>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2.5">
                          <Home size={18} className={apiCollege.girlsHostelAvailable || hostelAvailable ? "text-[#4A7B5B]" : "text-gray-400"} />
                          <span className="font-bold text-sm text-[#4A7B5B]">Girls Hostel</span>
                        </div>
                        {apiCollege.girlsHostelCapacity && (
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#4A7B5B] text-[11px] font-bold">
                            {apiCollege.girlsHostelCapacity} Beds
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-gray-600">
                        {apiCollege.girlsHostelAvailable || hostelAvailable ? "Available on Campus (24/7 Security)" : "Not Available"}
                      </span>
                    </div>
                  </div>

                  {(apiCollege.hostelFee || apiCollege.hostelSecurityDeposit) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {apiCollege.hostelFee && (
                        <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-gray-100">
                          <div className="text-xs text-gray-400 font-medium">Annual Hostel & Accommodation Fee</div>
                          <div className="text-lg font-bold text-[#4A7B5B] mt-0.5">{apiCollege.hostelFee}</div>
                        </div>
                      )}
                      {apiCollege.hostelSecurityDeposit && (
                        <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-gray-100">
                          <div className="text-xs text-gray-400 font-medium">Hostel Caution / Security Deposit</div>
                          <div className="text-lg font-bold text-[#4A7B5B] mt-0.5">{apiCollege.hostelSecurityDeposit}</div>
                        </div>
                      )}
                    </div>
                  )}

                  {hostelRoomTypes.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-[#4A7B5B] mb-2.5">Room Categories & Fee Structure</h4>
                      <div className="overflow-x-auto rounded-xl border border-gray-100">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-[#F8FAFC] text-gray-500 uppercase">
                            <tr>
                              <th className="py-2.5 px-4 font-semibold">Room Type</th>
                              <th className="py-2.5 px-4 font-semibold">Cooling</th>
                              <th className="py-2.5 px-4 font-semibold">Annual Fee</th>
                              <th className="py-2.5 px-4 font-semibold">Inclusions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {hostelRoomTypes.map((rm, i) => (
                              <tr key={i} className="hover:bg-gray-50">
                                <td className="py-2.5 px-4 font-bold text-gray-800">{rm.roomType}</td>
                                <td className="py-2.5 px-4 text-gray-600">{rm.acType || "Standard"}</td>
                                <td className="py-2.5 px-4 font-bold text-[#4A7B5B]">{rm.annualFee}</td>
                                <td className="py-2.5 px-4 text-gray-600">{rm.notes || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {apiCollege.hostelFacilities && apiCollege.hostelFacilities.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 mb-2.5">Hostel Amenities</h4>
                      <div className="flex flex-wrap gap-2">
                        {apiCollege.hostelFacilities.map((f: string) => (
                          <span key={f} className="px-3 py-1.5 bg-[#F1F5F9] text-gray-700 rounded-xl text-xs font-medium border border-gray-200 flex items-center gap-1.5">
                            <CheckCircle2 size={13} className="text-[#4A7B5B]" /> {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {apiCollege.hostelOverview && (
                    <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-gray-100">
                      <h4 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider mb-1">Hostel Life, Curfew & Security</h4>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{apiCollege.hostelOverview}</p>
                    </div>
                  )}

                  {apiCollege.messInfo && (
                    <div className="p-4 bg-[#FFFBEB] rounded-2xl border border-[#FDE68A]">
                      <h4 className="text-xs font-bold text-[#B45309] uppercase tracking-wider mb-1">Mess & Dining Info</h4>
                      <p className="text-sm text-[#78350F]">{apiCollege.messInfo}</p>
                    </div>
                  )}

                  {(apiCollege.transportAvailable || apiCollege.transportDetails) && (
                    <div className="p-4 bg-[#E8F3EC]/50 rounded-2xl border border-[#4A7B5B]/20 flex items-start gap-3">
                      <Bus size={18} className="text-[#4A7B5B] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider mb-1">Campus Bus & Transport</h4>
                        <p className="text-sm text-gray-700">{apiCollege.transportDetails || "Dedicated college buses connect major city transit hubs."}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. PLACEMENT TAB */}
            {activeTab === "Placement" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
                    <div className="text-xl sm:text-2xl font-black text-[#4A7B5B]">
                      {apiCollege.averagePackage ? `₹${apiCollege.averagePackage} LPA` : "₹6.5 LPA"}
                    </div>
                    <div className="text-xs text-gray-400 font-medium mt-1">Average CTC</div>
                  </div>
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
                    <div className="text-xl sm:text-2xl font-black text-[#4A7B5B]">
                      {apiCollege.highestPackage ? `₹${apiCollege.highestPackage} LPA` : "₹28+ LPA"}
                    </div>
                    <div className="text-xs text-gray-400 font-medium mt-1">Highest Domestic CTC</div>
                  </div>
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
                    <div className="text-xl sm:text-2xl font-black text-[#4A7B5B]">
                      {apiCollege.medianPackage ? `₹${apiCollege.medianPackage} LPA` : "On Track"}
                    </div>
                    <div className="text-xs text-gray-400 font-medium mt-1">Median CTC</div>
                  </div>
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
                    <div className="text-xl sm:text-2xl font-black text-[#4A7B5B]">
                      {apiCollege.placementPercentage ? `${apiCollege.placementPercentage}%` : "85%+"}
                    </div>
                    <div className="text-xs text-gray-400 font-medium mt-1">
                      Placement Rate {apiCollege.placementYear ? `(${apiCollege.placementYear})` : ""}
                    </div>
                  </div>
                </div>

                {(apiCollege.totalRecruiters || apiCollege.totalOffers || apiCollege.internationalHighestPackage) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {apiCollege.totalRecruiters && (
                      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E8F3EC] flex items-center justify-center text-[#4A7B5B]">
                          <Building2 size={18} />
                        </div>
                        <div>
                          <div className="text-lg font-black text-[#4A7B5B]">{apiCollege.totalRecruiters}+</div>
                          <div className="text-xs text-gray-500">Companies Visited</div>
                        </div>
                      </div>
                    )}
                    {apiCollege.totalOffers && (
                      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E8F3EC] flex items-center justify-center text-[#4A7B5B]">
                          <Briefcase size={18} />
                        </div>
                        <div>
                          <div className="text-lg font-black text-[#4A7B5B]">{apiCollege.totalOffers}+</div>
                          <div className="text-xs text-gray-500">Total Job Offers</div>
                        </div>
                      </div>
                    )}
                    {apiCollege.internationalHighestPackage && (
                      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-[#F0AE1A]">
                          <Globe size={18} />
                        </div>
                        <div>
                          <div className="text-lg font-black text-[#4A7B5B]">₹{apiCollege.internationalHighestPackage} LPA</div>
                          <div className="text-xs text-gray-500">Highest Intl. Package</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {placementStats.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-3">
                    <h3 className="font-bold text-base text-[#4A7B5B]">Year-Wise Placement Trend</h3>
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-[#F8FAFC] text-gray-500 uppercase">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">Batch / Year</th>
                            <th className="py-2.5 px-4 font-semibold">Placement %</th>
                            <th className="py-2.5 px-4 font-semibold">Average CTC</th>
                            <th className="py-2.5 px-4 font-semibold">Highest CTC</th>
                            <th className="py-2.5 px-4 font-semibold">Recruiters</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {placementStats.map((st, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="py-2.5 px-4 font-bold text-[#4A7B5B]">{st.year}</td>
                              <td className="py-2.5 px-4 font-semibold text-gray-800">{st.placementRate || "-"}</td>
                              <td className="py-2.5 px-4 text-gray-700">{st.averagePackage || "-"}</td>
                              <td className="py-2.5 px-4 font-semibold text-gray-800">{st.highestPackage || "-"}</td>
                              <td className="py-2.5 px-4 text-gray-600">{st.companiesVisited || "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {(apiCollege.placementInfo || apiCollege.internshipSupport || placementSectors.length > 0) && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    {apiCollege.placementInfo && (
                      <div>
                        <h3 className="font-bold text-base text-[#4A7B5B] mb-1.5">Placement Highlights</h3>
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{apiCollege.placementInfo}</p>
                      </div>
                    )}
                    {apiCollege.internshipSupport && (
                      <div className="pt-3 border-t border-gray-100">
                        <h4 className="font-bold text-sm text-[#4A7B5B] mb-1.5">Internships, Mentoring & Career Cell</h4>
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{apiCollege.internshipSupport}</p>
                      </div>
                    )}
                    {placementSectors.length > 0 && (
                      <div className="pt-3 border-t border-gray-100">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Hiring Sectors</div>
                        <div className="flex flex-wrap gap-2">
                          {placementSectors.map((sec) => (
                            <span key={sec} className="px-3 py-1 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold">
                              {sec}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                  <h3 className="font-bold text-base text-[#4A7B5B] mb-4">Prominent Recruiting Partners</h3>
                  {placementCompanies.length === 0 ? (
                    <div className="text-sm text-gray-400 py-3">Leading tech and core companies participate in annual recruitment.</div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                      {placementCompanies.map((c: string) => (
                        <div key={c} className="px-3.5 py-2.5 bg-[#F8FAFC] border border-gray-200 rounded-xl text-xs font-bold text-gray-700 text-center">
                          {c}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 5. STUDY MATERIALS TAB */}
            {activeTab === "Study Materials" && (
              <div className="space-y-5">
                {academicResources.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <Download size={18} className="text-[#4A7B5B]" /> Prospectus, Syllabus & Official Academic Documents
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {academicResources.map((res, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200/80 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="px-2 py-0.5 rounded bg-[#E8F3EC] text-[#4A7B5B] text-[10px] font-bold">
                              {res.type || "Document"}
                            </span>
                            <p className="text-sm font-bold text-gray-800 mt-1 truncate">{res.title}</p>
                            {res.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{res.description}</p>}
                          </div>
                          <a
                            href={res.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 bg-[#4A7B5B] text-white text-xs font-bold rounded-xl hover:bg-[#3d6b4d] shrink-0"
                          >
                            Open PDF
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                  <h3 className="font-bold text-base text-[#4A7B5B] mb-4 flex items-center gap-2">
                    <BookOpen size={18} className="text-[#4A7B5B]" /> Linked Study Materials & Notes
                  </h3>

                  {linkedMaterials.length === 0 ? (
                    <div className="text-center py-10 text-gray-400">
                      <FileText className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#4A7B5B]" />
                      <p className="text-sm font-medium text-gray-600">No study materials linked to this college yet.</p>
                      <Link to="/study-materials" className="text-sm text-[#4A7B5B] font-semibold hover:underline mt-2 inline-block">
                        Browse Swayam Study Library
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {linkedMaterials.map((m: any) => (
                        <div key={m.id} className="flex items-center justify-between p-3.5 bg-[#F8FAFC] rounded-xl hover:bg-[#EFF6F1] transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#E8F3EC] flex items-center justify-center shrink-0">
                              <FileText size={16} className="text-[#4A7B5B]" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#4A7B5B] line-clamp-1">{m.title}</p>
                              <p className="text-xs text-gray-400">
                                {m.materialType || "Notes"} · {m.category || "General"} {m.subject ? `· ${m.subject}` : ""}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {m.downloadCount !== undefined && (
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Download size={12} /> {m.downloadCount}
                              </span>
                            )}
                            {m.fileUrl && (
                              <a
                                href={m.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => studyMaterialsApi.trackDownload(m.id)}
                                className="px-3.5 py-1.5 bg-[#4A7B5B] text-white text-xs font-semibold rounded-lg hover:bg-[#3d6b4d] transition-colors"
                              >
                                Download
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                      <div className="pt-2 text-center">
                        <Link to="/study-materials" className="text-xs text-[#4A7B5B] font-bold hover:underline">
                          View All Free Engineering & Medical Study Materials
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 6. GALLERY & CAMPUS VIDEOS TAB */}
            {activeTab === "Gallery" && (
              <div className="space-y-5">
                {campusVideosList.length > 0 && (
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <Video size={18} className="text-[#4A7B5B]" /> Campus Tour & Virtual Videos
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {campusVideosList.map((vid, idx) => {
                        const embedUrl = extractYouTubeEmbedUrl(vid.videoUrl);
                        return (
                          <div key={idx} className="rounded-2xl overflow-hidden border border-gray-200 bg-[#F8FAFC]">
                            {embedUrl ? (
                              <div className="aspect-video w-full bg-black">
                                <iframe
                                  src={embedUrl}
                                  title={vid.title}
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  className="w-full h-full border-0"
                                />
                              </div>
                            ) : (
                              <a
                                href={vid.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="aspect-video w-full bg-slate-900 text-white flex flex-col items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                              >
                                <Video size={28} className="text-[#F0AE1A]" />
                                <span className="text-xs font-semibold">Watch Video</span>
                              </a>
                            )}
                            <div className="p-3 flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-gray-800 truncate">{vid.title}</span>
                              {vid.category && (
                                <span className="px-2 py-0.5 rounded bg-[#E8F3EC] text-[#4A7B5B] text-[10px] font-bold shrink-0">
                                  {vid.category}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <h3 className="font-bold text-base text-[#4A7B5B] flex items-center gap-2">
                      <ImageIcon size={18} className="text-[#4A7B5B]" /> Campus Photo Gallery
                    </h3>
                    {galleryCategories.length > 2 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        {galleryCategories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setGalleryCategoryFilter(cat)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                              galleryCategoryFilter === cat ? "bg-[#4A7B5B] text-white" : "bg-[#F8FAFC] border border-gray-200 text-gray-600"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {filteredGalleryItems.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#4A7B5B]" />
                      <p className="text-sm font-medium text-gray-600">No campus photos uploaded yet.</p>
                      <p className="text-xs text-gray-400 mt-1">Verified campus photographs will appear here.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                      {filteredGalleryItems.map((img: any, i: number) => (
                        <div
                          key={img.id || i}
                          onClick={() => setSelectedGalleryIdx(i)}
                          className="aspect-video rounded-2xl overflow-hidden cursor-pointer relative group bg-gray-100 border border-gray-200"
                        >
                          <ImageWithFallback
                            src={img.imageUrl}
                            alt={img.caption || `${apiCollege.name} Gallery ${i + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          {img.category && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 bg-black/55 text-white text-[10px] font-semibold rounded-md backdrop-blur-xs">
                              {img.category}
                            </span>
                          )}
                          {img.caption && (
                            <div className="absolute inset-x-0 bottom-0 p-2 bg-black/60 text-white text-[11px] font-medium truncate backdrop-blur-xs">
                              {img.caption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Right Sidebar */}
          <div className="lg:w-80 space-y-4 shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm sticky top-20">
              <div className="text-center mb-4">
                <div className="text-2xl font-black text-[#4A7B5B]">{formatFees()}</div>
                <div className="text-xs text-gray-400 mt-0.5">Indicative Annual Fees</div>
              </div>

              <Link
                to={`/apply-now?collegeId=${apiCollege.id}`}
                className="w-full flex items-center justify-center gap-2 py-3 bg-[#4A7B5B] hover:bg-[#3d6b4d] text-white rounded-xl transition-all shadow-md mb-2 font-bold text-sm"
              >
                Apply Now
              </Link>

              <Link
                to={`/colleges/compare?ids=${apiCollege.id}`}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#E8F3EC] hover:bg-[#d7ebdd] text-[#4A7B5B] rounded-xl transition-all mb-2 font-bold text-xs"
              >
                <Scale size={14} /> Compare College
              </Link>

              {apiCollege.brochureUrl && (
                <a
                  href={apiCollege.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#EFF6F1] hover:bg-[#E2EFE5] text-[#4A7B5B] border border-[#4A7B5B]/30 rounded-xl transition-all mb-2 font-bold text-sm"
                >
                  <Download size={15} /> Download Brochure
                </a>
              )}

              <button
                type="button"
                onClick={handleToggleSave}
                disabled={toggleSaveMutation.isPending}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-semibold transition-all mb-2.5 ${
                  isSaved ? "bg-[#E8F3EC] text-[#4A7B5B] border-[#4A7B5B]" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Bookmark size={15} className={isSaved ? "fill-[#4A7B5B] text-[#4A7B5B]" : "text-gray-500"} />
                {toggleSaveMutation.isPending ? "Updating..." : isSaved ? "Saved to My Shortlist" : "Bookmark & Save"}
              </button>

              <a
                href={apiCollege.phone ? `tel:${apiCollege.phone}` : "tel:+919000000000"}
                className="w-full flex items-center justify-center gap-2 py-2.5 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium mb-4"
              >
                <Phone size={14} /> Talk to Counselor
              </a>

              <div className="space-y-2.5 pt-3 border-t border-gray-100 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">Quality Rating</span>
                  <span className="font-bold text-[#4A7B5B]">{apiCollege.rating ? `${apiCollege.rating.toFixed(1)} / 5.0 ★` : "4.2 / 5.0 ★"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Institution Type</span>
                  <span className="font-semibold text-gray-700 capitalize">{apiCollege.type?.toLowerCase() || "College"}</span>
                </div>
                {apiCollege.establishedYear && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Established</span>
                    <span className="font-semibold text-gray-700">{apiCollege.establishedYear}</span>
                  </div>
                )}
                {apiCollege.nirfRanking && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">NIRF Rank</span>
                    <span className="font-bold text-[#4A7B5B]">#{apiCollege.nirfRanking}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-400">State / Region</span>
                  <span className="font-semibold text-gray-700">{apiCollege.city}, {apiCollege.state}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Hostel</span>
                  <span className="font-semibold text-[#4A7B5B]">{hostelAvailable ? "Available" : "No"}</span>
                </div>
                {(apiCollege.updatedAt || apiCollege.createdAt) && (
                  <div className="flex justify-between gap-2 pt-2 border-t border-gray-100">
                    <span className="text-gray-400 shrink-0">Last Updated</span>
                    <span className="font-semibold text-[#4A7B5B] text-right">
                      {formatLastUpdatedDateTime(apiCollege.updatedAt || apiCollege.createdAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Verified Peer Colleges in Same State */}
            {similarColleges.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-3">
                <div className="font-bold text-sm text-[#4A7B5B]">Similar Colleges in {apiCollege.state}</div>
                <div className="space-y-2.5">
                  {similarColleges.map((sc: any) => (
                    <Link
                      key={sc.id}
                      to={`/colleges/${sc.id}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#E8F3EC]/60 border border-gray-100 transition-colors"
                    >
                      {sc.logo ? (
                        <img src={sc.logo} alt={sc.name} className="w-9 h-9 rounded-lg object-contain bg-white border border-gray-100 p-0.5 shrink-0" />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] font-bold text-xs flex items-center justify-center shrink-0">
                          {sc.name?.charAt(0) || "C"}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-800 truncate">{sc.name}</div>
                        <div className="text-[11px] text-gray-400 truncate">{sc.city}, {sc.state}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* AI Admission Guidance Card */}
            <div style={{ background: ZIAF_GRADIENT }} className="rounded-2xl p-5 text-white shadow-md">
              <div className="flex items-center gap-2 mb-2.5">
                <ZiafAiLogo size="sm" variant="outline" />
                <span className="font-bold text-sm text-white">Ziaf AI Match</span>
              </div>
              <p className="text-white/90 text-xs leading-relaxed mb-4">
                {matchData?.matchReason ||
                  `Ziaf AI analyzed ${apiCollege.name}'s curriculum, placement trends, and fee affordability to give you personalized guidance.`}
              </p>
              <Link
                to="/ai-counselor"
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-white text-[#0e6b9e] rounded-xl font-bold text-xs hover:bg-sky-50 transition-colors shadow-sm"
              >
                Ask Ziaf AI about this College
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Gallery Images with Prev / Next */}
      {selectedGalleryIdx !== null && filteredGalleryItems[selectedGalleryIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedGalleryIdx(null)}
        >
          <div className="relative max-w-4xl w-full max-h-[90vh] overflow-hidden rounded-2xl bg-black flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={filteredGalleryItems[selectedGalleryIdx].imageUrl}
              alt={filteredGalleryItems[selectedGalleryIdx].caption || "Preview"}
              className="w-full h-full object-contain max-h-[82vh]"
            />
            {filteredGalleryItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedGalleryIdx((selectedGalleryIdx - 1 + filteredGalleryItems.length) % filteredGalleryItems.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 text-white rounded-full w-9 h-9 flex items-center justify-center"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGalleryIdx((selectedGalleryIdx + 1) % filteredGalleryItems.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 text-white rounded-full w-9 h-9 flex items-center justify-center"
                  aria-label="Next image"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setSelectedGalleryIdx(null)}
              className="absolute top-4 right-4 bg-white/20 text-white hover:bg-white/40 rounded-full w-8 h-8 flex items-center justify-center font-bold"
              aria-label="Close preview"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
