import React, { useEffect, useState, useMemo } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import { collegesApi, College } from "../../api/colleges.api";
import { counselingApi } from "../../api/counseling.api";
import { reviewsRankingApi } from "../../api/reviews-ranking.api";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  Send,
  Trophy,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Award,
  Building2,
  BookOpen,
  IndianRupee,
  Briefcase,
  Home,
  Phone,
  Mail,
  Globe,
  FileText,
  Star,
  Plus,
  X,
  Search,
  MapPin,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAuth as useNavAuth } from "./Navbar";
import { ComparisonSkeleton } from "./common/SkeletonLoaders";
import { getCollegeAccreditations } from "../../utils/collegeAccreditations";

function formatPackageAmount(value?: number | null): string | null {
  if (value === undefined || value === null || Number.isNaN(Number(value)) || Number(value) <= 0) {
    return null;
  }
  const num = Number(value);
  if (num >= 1000) {
    return `₹${num.toLocaleString("en-IN")} / yr`;
  }
  return `₹${num} LPA`;
}

function formatFeeRange(c: any): string {
  if (c.courses && c.courses.length > 0) {
    const feesList = c.courses
      .map((crs: any) => crs.totalFees || (typeof crs.fees === "number" ? crs.fees : null))
      .filter((f: any): f is number => typeof f === "number" && f > 0);
    if (feesList.length > 0) {
      const minFee = Math.min(...feesList);
      const maxFee = Math.max(...feesList);
      const fmt = (v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${v.toLocaleString("en-IN")}`);
      return minFee === maxFee ? `${fmt(minFee)} / yr` : `${fmt(minFee)} – ${fmt(maxFee)} / yr`;
    }
  }
  if (c.totalFees && c.totalFees > 0) {
    return c.totalFees >= 100000
      ? `₹${(c.totalFees / 100000).toFixed(1)}L / yr`
      : `₹${c.totalFees.toLocaleString("en-IN")} / yr`;
  }
  return "On Request";
}

function parseJsonArray<T = any>(val: any): T[] {
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function SectionHeaderRow({
  icon: Icon,
  title,
  colSpan,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  colSpan: number;
}) {
  return (
    <tr className="bg-[#E8F3EC]/55">
      <td colSpan={colSpan} className="px-6 py-3">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#4A7B5B]">
          <Icon size={15} className="text-[#4A7B5B]" />
          <span>{title}</span>
        </div>
      </td>
    </tr>
  );
}

export default function CompareCollegesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const idsParam = searchParams.get("ids") || "";
  const ids = useMemo(
    () => Array.from(new Set(idsParam.split(",").map((id) => id.trim()).filter(Boolean))),
    [idsParam]
  );
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { openAuth } = useNavAuth();

  const [colleges, setColleges] = useState<any[]>([]);
  const [rankingData, setRankingData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Quick Add-College selector state (up to 3 colleges)
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerOptions, setPickerOptions] = useState<College[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);

  useEffect(() => {
    if (ids.length > 0) {
      setLoading(true);
      Promise.all([
        collegesApi.compare(ids).then((res) => setColleges(res.data || [])).catch(() => setColleges([])),
        reviewsRankingApi.compareColleges(ids).then((res: any) => setRankingData(res.data)).catch(() => {}),
      ]).finally(() => setLoading(false));
    } else {
      setColleges([]);
      setLoading(false);
    }
  }, [ids.join(",")]);

  useEffect(() => {
    if (!showAddPicker) return;
    let active = true;
    const timer = setTimeout(() => {
      setPickerLoading(true);
      collegesApi
        .findAll({ q: pickerSearch || undefined, limit: 12 })
        .then((res) => {
          if (!active) return;
          const list = res.data?.data || [];
          setPickerOptions(list.filter((item) => !ids.includes(item.id)));
        })
        .catch(() => {})
        .finally(() => {
          if (active) setPickerLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [showAddPicker, pickerSearch, ids.join(",")]);

  const updateCompareIds = (nextIds: string[]) => {
    const next = new URLSearchParams(searchParams);
    if (nextIds.length > 0) {
      next.set("ids", nextIds.join(","));
    } else {
      next.delete("ids");
    }
    setSearchParams(next, { replace: true });
  };

  const handleAddCollege = (collegeId: string) => {
    if (ids.includes(collegeId) || ids.length >= 3) return;
    updateCompareIds([...ids, collegeId]);
    setShowAddPicker(false);
    setPickerSearch("");
  };

  const handleRemoveCollege = (collegeId: string) => {
    updateCompareIds(ids.filter((id) => id !== collegeId));
  };

  const handleShortlistOffering = async (collegeId: string, courseId: string, branchId?: string) => {
    if (!isLoggedIn) {
      openAuth();
      return;
    }
    setActionLoading(`${collegeId}-${courseId}`);
    try {
      await counselingApi.addToShortlist({
        collegeId,
        courseId,
        branchId,
        academicSession: "2026-2027",
      });
      setSuccessMsg("Program offering shortlisted successfully!");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to shortlist program");
    } finally {
      setActionLoading(null);
    }
  };

  const handleApplyOffering = async (collegeId: string, courseId: string, branchId?: string) => {
    if (!isLoggedIn) {
      openAuth();
      return;
    }
    setActionLoading(`apply-${collegeId}-${courseId}`);
    try {
      const res = await counselingApi.initiateApplication({
        collegeId,
        courseId,
        branchId,
        academicSession: "2026-2027",
        studentChoiceConfirmed: true,
      });
      setSuccessMsg(res.data.isExisting ? "Found existing active application draft!" : "Application draft created successfully!");
      setTimeout(() => navigate("/dashboard?tab=applications"), 1500);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to initiate application");
    } finally {
      setActionLoading(null);
    }
  };

  const getCollegeRanking = (collegeId: string) => {
    if (!rankingData?.colleges) return null;
    const found = rankingData.colleges.find(
      (item: any) => item.college?.id === collegeId || item.ranking?.collegeId === collegeId
    );
    return found?.ranking || null;
  };

  if (loading) return <ComparisonSkeleton />;

  if (colleges.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center bg-[#F8FAFC]">
        <Building2 size={44} className="text-gray-300 mb-3" />
        <h2 className="text-xl font-bold text-[#1E293B] mb-1">No colleges selected to compare</h2>
        <p className="text-sm text-gray-500 mb-5">Select up to 3 colleges from the directory to view a full side-by-side comparison.</p>
        <Link
          to="/colleges"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4A7B5B] text-white text-sm font-semibold hover:bg-[#3d6b4d] transition-colors"
        >
          <ArrowLeft size={16} /> Browse Colleges
        </Link>
      </div>
    );
  }

  const totalCols = colleges.length + 1;

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <Link to="/colleges" className="inline-flex items-center gap-2 text-[#4A7B5B] hover:underline font-semibold text-sm">
              <ArrowLeft size={16} /> Back to Colleges
            </Link>

            {colleges.length < 3 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAddPicker((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-xs font-bold hover:bg-[#d5eadc] transition-colors"
                >
                  <Plus size={14} /> Add College to Compare ({colleges.length}/3)
                </button>

                {showAddPicker && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-gray-200 shadow-xl z-40 p-3">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] border border-gray-200 mb-2">
                      <Search size={14} className="text-gray-400 shrink-0" />
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder="Search college name or city..."
                        className="flex-1 bg-transparent text-xs text-gray-700 outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowAddPicker(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto divide-y divide-gray-100">
                      {pickerLoading ? (
                        <div className="py-6 text-center text-xs text-gray-400">Loading colleges...</div>
                      ) : pickerOptions.length === 0 ? (
                        <div className="py-6 text-center text-xs text-gray-400">No matching colleges available</div>
                      ) : (
                        pickerOptions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleAddCollege(item.id)}
                            className="w-full text-left px-2.5 py-2 hover:bg-[#F8FAFC] rounded-lg transition-colors flex items-center gap-2.5"
                          >
                            <div className="w-8 h-8 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                              {item.logo ? (
                                <img src={item.logo} alt="" className="w-full h-full object-contain bg-white p-0.5" />
                              ) : (
                                item.name.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[#1E293B] truncate">{item.name}</div>
                              <div className="text-[11px] text-gray-400 truncate">
                                {item.city}, {item.state}
                              </div>
                            </div>
                            <Plus size={14} className="text-[#4A7B5B] shrink-0" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4A7B5B]">Compare Colleges & Offered Programs</h1>
          <p className="text-gray-500 mt-1.5 text-sm">
            Complete side-by-side comparison of accreditations, rankings, admissions, fees, courses, placements, hostel & campus facilities.
          </p>

          <div className="mt-4 p-3 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl text-xs text-[#1D4ED8] flex items-center gap-2">
            <Sparkles size={16} className="shrink-0" />
            <span>
              <strong>Notice:</strong> Seats, fee structures, and scholarship availability vary by Course + Branch + Session.{" "}
              {colleges[0]?.availabilityDisclaimer || "Availability subject to college confirmation."}
            </span>
          </div>

          {successMsg && (
            <div className="mt-3 p-3 bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs rounded-xl font-semibold">
              {successMsg}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 overflow-x-auto">
        <table className="w-full text-left bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-w-[780px]">
          {/* Sticky College Header Row */}
          <thead className="bg-[#f1f5f9] text-[#64748b] text-xs uppercase font-bold tracking-wider">
            <tr>
              <th className="px-6 py-5 w-60 align-top">Features & Metrics</th>
              {colleges.map((c) => (
                <th key={c.id} className="px-6 py-5 text-[#4A7B5B] min-w-[260px] align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-white border border-gray-200 shadow-2xs p-1 shrink-0 flex items-center justify-center overflow-hidden">
                        {c.logo ? (
                          <img src={c.logo} alt={`${c.name} logo`} className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-sm font-extrabold text-[#4A7B5B]">
                            {c.name ? c.name.charAt(0).toUpperCase() : "C"}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link to={`/colleges/${c.id}`} className="text-sm sm:text-base font-extrabold text-[#4A7B5B] hover:underline normal-case leading-snug block">
                          {c.name}
                        </Link>
                        <div className="flex items-center gap-1 text-xs text-gray-500 font-medium normal-case mt-1">
                          <MapPin size={11} className="shrink-0 text-gray-400" />
                          <span>{c.city}, {c.state}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2 normal-case">
                          {c.verified && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                              <ShieldCheck size={10} /> Verified
                            </span>
                          )}
                          {c.establishedYear && (
                            <span className="px-2 py-0.5 rounded-full bg-white text-gray-600 border border-gray-200 text-[10px] font-semibold">
                              Est. {c.establishedYear}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {colleges.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCollege(c.id)}
                        title="Remove from comparison"
                        className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-white transition-colors shrink-0"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 text-sm">
            {/* SECTION 1: OVERVIEW, AFFILIATION & ACCREDITATION */}
            <SectionHeaderRow icon={Building2} title="Institution Overview & Accreditation" colSpan={totalCols} />

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700">Type / Ownership</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 font-semibold text-slate-800">
                  {[c.type, c.ownership && c.ownership !== c.type ? c.ownership : null].filter(Boolean).join(" · ") || "N/A"}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700">Affiliated University</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 text-gray-700">
                  {c.university || <span className="text-gray-400">Autonomous / Not specified</span>}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700">Established Year & Campus Area</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 text-gray-700 space-y-0.5">
                  <div>Est.: <strong>{c.establishedYear || "—"}</strong></div>
                  <div className="text-xs text-gray-500">Campus Size: {c.campusArea || "—"}</div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Accreditations & Approvals</td>
              {colleges.map((c) => {
                const accreditations = getCollegeAccreditations(c);
                return (
                  <td key={c.id} className="px-6 py-4 align-top space-y-2">
                    {accreditations.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {accreditations.map((a) => (
                          <span key={a} className="px-2.5 py-0.5 rounded-full bg-[#E8F3EC] text-[#4A7B5B] text-[11px] font-bold">
                            {a}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Not listed</span>
                    )}
                    {c.recognitionSummary && (
                      <p className="text-xs text-gray-500 leading-relaxed">{c.recognitionSummary}</p>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* SECTION 2: RANKINGS, REVIEWS & 9-PILLAR SCORECARD */}
            <SectionHeaderRow icon={Trophy} title="Rankings, Quality & Student Reviews" colSpan={totalCols} />

            <tr className="bg-[#E8F3EC]/25">
              <td className="px-6 py-4 font-bold text-[#4A7B5B] flex items-center gap-1.5">
                <Trophy size={16} className="text-[#F0AE1A]" /> Swayam National Rank
              </td>
              {colleges.map((c) => {
                const r = getCollegeRanking(c.id);
                return (
                  <td key={c.id} className="px-6 py-4 font-extrabold text-[#4A7B5B] text-base">
                    {r ? (
                      <div className="flex items-center gap-2">
                        <span>#{r.rank}</span>
                        {r.movement === "IMPROVED" && (
                          <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <TrendingUp size={12} /> +{r.rankChange || 1}
                          </span>
                        )}
                        {r.movement === "DECLINED" && (
                          <span className="text-xs text-red-600 font-bold bg-red-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <TrendingDown size={12} /> {r.rankChange || -1}
                          </span>
                        )}
                        {r.movement === "NEW_ENTRY" && (
                          <span className="text-xs text-[#F0AE1A] font-bold bg-amber-50 px-1.5 py-0.5 rounded">★ New</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 font-normal">Unranked / Pending</span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">NIRF & Agency Rankings</td>
              {colleges.map((c) => {
                const highlights = parseJsonArray<{ agency?: string; rank?: string; year?: string; category?: string }>(
                  c.rankingHighlights
                );
                return (
                  <td key={c.id} className="px-6 py-4 align-top space-y-1.5 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      {c.nirfRanking && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                          NIRF #{c.nirfRanking}
                        </span>
                      )}
                      {c.naacGrade && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#4A7B5B] border border-emerald-200 font-bold">
                          NAAC {c.naacGrade}
                        </span>
                      )}
                      {!c.nirfRanking && !c.naacGrade && highlights.length === 0 && (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </div>
                    {highlights.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {highlights.slice(0, 4).map((h, i) => (
                          <div key={i} className="text-[11px] text-gray-600">
                            • <strong>{h.agency}</strong>: {h.rank} {h.category ? `(${h.category})` : ""}{" "}
                            {h.year ? `[${h.year}]` : ""}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700">Student Rating & Reviews</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    <Star size={14} className="fill-[#F0AE1A] text-[#F0AE1A]" />
                    <span className="font-bold text-[#1E293B]">{c.rating || c.ranking || "4.5"}</span>
                    <span className="text-xs text-gray-400">/ 5</span>
                    {typeof c._count?.reviews === "number" && (
                      <span className="text-xs text-gray-500 ml-1">({c._count.reviews} reviews)</span>
                    )}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700">Composite Score & Evidence</td>
              {colleges.map((c) => {
                const r = getCollegeRanking(c.id);
                return (
                  <td key={c.id} className="px-6 py-4">
                    {r ? (
                      <div className="space-y-1">
                        <div className="font-extrabold text-slate-800 text-base">
                          {r.score.toFixed(1)} <span className="text-xs font-normal text-gray-400">/ 100</span>
                        </div>
                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          <ShieldCheck size={12} /> {r.confidenceScore}% Confidence
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">N/A</span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Nine Official Pillars</td>
              {colleges.map((c) => {
                const r = getCollegeRanking(c.id);
                const p = r?.pillarScores;
                return (
                  <td key={c.id} className="px-6 py-4 text-xs space-y-1.5 align-top">
                    {p ? (
                      <div className="space-y-1 text-[11px] text-gray-600">
                        <div className="flex justify-between"><span>Academic (15%):</span> <strong>{p.academicExcellence?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Placement (10%):</span> <strong>{p.placementCareer?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between font-bold text-[#4A7B5B]"><span>Student Exp (20%):</span> <strong>{p.studentDemandExperience?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Campus & Infra (15%):</span> <strong>{p.infraCampus?.toFixed(1) || p.infrastructureCampus?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Connectivity (10%):</span> <strong>{p.locationConnectivity?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Hostel (10%):</span> <strong>{p.hostelLiving?.toFixed(1) || p.hostelLivingExperience?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Safety & Health (5%):</span> <strong>{p.safetyHealthcare?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Affordability (5%):</span> <strong>{p.affordabilityRoi?.toFixed(1) || "—"}</strong></div>
                        <div className="flex justify-between"><span>Trust (10%):</span> <strong>{p.trustTransparency?.toFixed(1) || "—"}</strong></div>
                      </div>
                    ) : (
                      <span className="text-gray-400">Scorecard data pending publication</span>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* SECTION 3: ADMISSIONS, ELIGIBILITY & EXAMS */}
            <SectionHeaderRow icon={Award} title="Admissions, Eligibility & Entrance Exams" colSpan={totalCols} />

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Accepted Entrance Exams</td>
              {colleges.map((c) => {
                const exams: string[] = Array.isArray(c.acceptedExams) ? c.acceptedExams : [];
                return (
                  <td key={c.id} className="px-6 py-4 align-top">
                    {exams.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {exams.map((ex) => (
                          <span key={ex} className="px-2.5 py-0.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-semibold">
                            {ex}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Merit / Institutional Counseling</span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Eligibility & Admission Process</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 align-top text-xs text-gray-600 space-y-2 leading-relaxed">
                  {c.eligibilitySummary && (
                    <div>
                      <strong className="text-gray-800 block">Eligibility:</strong>
                      {c.eligibilitySummary}
                    </div>
                  )}
                  {c.admissionProcess && (
                    <div>
                      <strong className="text-gray-800 block">Process:</strong>
                      {c.admissionProcess}
                    </div>
                  )}
                  {c.cutoffHighlights && (
                    <div>
                      <strong className="text-gray-800 block">Cutoff Highlights:</strong>
                      {c.cutoffHighlights}
                    </div>
                  )}
                  {!c.eligibilitySummary && !c.admissionProcess && !c.cutoffHighlights && (
                    <span className="text-gray-400">Contact counselor for 2026 admission criteria</span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Important Dates</td>
              {colleges.map((c) => {
                const dates = parseJsonArray<{ event?: string; date?: string; status?: string }>(c.importantDates);
                return (
                  <td key={c.id} className="px-6 py-4 align-top text-xs space-y-1.5">
                    {dates.length > 0 ? (
                      dates.slice(0, 4).map((d, i) => (
                        <div key={i} className="flex justify-between gap-2 text-gray-600">
                          <span className="font-medium text-gray-800">{d.event}</span>
                          <span className="text-[#4A7B5B] font-semibold shrink-0">{d.date}</span>
                        </div>
                      ))
                    ) : (
                      <span className="text-gray-400">Admissions Open (2026-27)</span>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* SECTION 4: FEES, SCHOLARSHIPS & COURSES */}
            <SectionHeaderRow icon={IndianRupee} title="Fees, Scholarships & Offered Courses" colSpan={totalCols} />

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Annual Fees & Registration</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 align-top space-y-1.5 text-xs">
                  <div className="text-sm font-extrabold text-[#4A7B5B]">{formatFeeRange(c)}</div>
                  {c.applicationFee !== undefined && c.applicationFee !== null && (
                    <div className="text-gray-600">
                      Application Fee: <strong>{c.applicationFee === 0 ? "Free (₹0)" : `₹${c.applicationFee.toLocaleString("en-IN")}`}</strong>
                    </div>
                  )}
                  {c.oneTimeFees && <div className="text-gray-600">One-Time Fees: {c.oneTimeFees}</div>}
                  {c.feeStructureNote && <p className="text-gray-500 leading-relaxed">{c.feeStructureNote}</p>}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Scholarships & Financial Aid</td>
              {colleges.map((c) => {
                const schols = parseJsonArray<{ title?: string; criteria?: string; benefit?: string }>(c.scholarshipDetails);
                return (
                  <td key={c.id} className="px-6 py-4 align-top text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      {c.scholarshipAvailable ? (
                        <><CheckCircle2 size={14} className="text-emerald-600" /> <span className="text-emerald-700">Scholarships Available</span></>
                      ) : (
                        <><XCircle size={14} className="text-gray-400" /> <span className="text-gray-500">Not listed</span></>
                      )}
                    </div>
                    {schols.length > 0 && (
                      <div className="space-y-1.5">
                        {schols.slice(0, 3).map((s, i) => (
                          <div key={i} className="p-2 rounded-lg bg-[#F8FAFC] border border-gray-100">
                            <div className="font-bold text-[#1E293B]">{s.title}</div>
                            {s.benefit && <div className="text-[#4A7B5B] font-semibold">{s.benefit}</div>}
                            {s.criteria && <div className="text-gray-500 text-[11px]">{s.criteria}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">
                <div className="flex items-center gap-1.5">
                  <BookOpen size={15} className="text-[#4A7B5B]" /> Available Courses & Fee Structures
                </div>
              </td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 text-xs space-y-3 align-top">
                  {c.courses && c.courses.length > 0 ? (
                    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {c.courses.map((crs: any) => (
                        <div key={crs.id} className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-bold text-[#4A7B5B]">{crs.name}</div>
                            {crs.level && (
                              <span className="px-1.5 py-0.5 rounded bg-white border border-gray-200 text-[10px] font-semibold text-gray-600 shrink-0">
                                {crs.level}
                              </span>
                            )}
                          </div>
                          <div className="text-[#64748B] flex flex-wrap gap-x-3 gap-y-0.5">
                            <span>
                              Fees: <strong className="text-[#4A7B5B]">₹{crs.totalFees?.toLocaleString("en-IN") || "On Request"}</strong>
                            </span>
                            <span>Duration: <strong>{crs.duration || "—"}</strong></span>
                            {crs.seats && <span>Seats: <strong>{crs.seats}</strong></span>}
                          </div>
                          {crs.entranceExam && (
                            <div className="text-[11px] text-gray-500">Exam: <strong>{crs.entranceExam}</strong></div>
                          )}
                          {crs.eligibility && (
                            <div className="text-[11px] text-gray-500 line-clamp-2">Eligibility: {crs.eligibility}</div>
                          )}
                          {crs.branches && crs.branches.length > 0 && (
                            <div className="text-[11px] text-gray-500">
                              Branches: {crs.branches.map((b: any) => b.name).join(", ")}
                            </div>
                          )}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleShortlistOffering(c.id, crs.id, crs.branches?.[0]?.id)}
                              disabled={actionLoading === `${c.id}-${crs.id}`}
                              className="px-2.5 py-1 bg-white border border-[#4A7B5B] text-[#4A7B5B] rounded-lg font-semibold hover:bg-[#F0FDF4] transition-colors"
                            >
                              + Shortlist
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyOffering(c.id, crs.id, crs.branches?.[0]?.id)}
                              disabled={actionLoading === `apply-${c.id}-${crs.id}`}
                              className="px-2.5 py-1 bg-[#4A7B5B] text-white rounded-lg font-semibold hover:bg-[#3B6349] transition-colors flex items-center gap-1"
                            >
                              <Send size={10} /> Apply
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-400">No courses listed</div>
                  )}
                </td>
              ))}
            </tr>

            {/* SECTION 5: PLACEMENTS & CAREER OUTCOMES */}
            <SectionHeaderRow icon={Briefcase} title="Placements & Career Outcomes" colSpan={totalCols} />

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Placement Rate & Recruiters</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 align-top text-xs space-y-1">
                  <div>
                    Placement Rate:{" "}
                    <strong className="text-[#4A7B5B] text-sm">
                      {c.placementPercentage ? `${c.placementPercentage}%` : "N/A"}
                    </strong>
                  </div>
                  {c.totalRecruiters && <div className="text-gray-600">Total Recruiters: <strong>{c.totalRecruiters}+</strong></div>}
                  {c.totalOffers && <div className="text-gray-600">Total Offers: <strong>{c.totalOffers}+</strong></div>}
                  {c.placementYear && <div className="text-gray-400">Batch: {c.placementYear}</div>}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Salary Packages</td>
              {colleges.map((c) => {
                const avg = formatPackageAmount(c.averagePackage);
                const high = formatPackageAmount(c.highestPackage);
                const med = formatPackageAmount(c.medianPackage);
                const intl = formatPackageAmount(c.internationalHighestPackage);
                return (
                  <td key={c.id} className="px-6 py-4 align-top text-xs space-y-1.5">
                    <div>
                      Average: <strong className="text-[#059669]">{avg || "N/A"}</strong>
                    </div>
                    <div>
                      Highest: <strong className="text-[#1E293B]">{high || "N/A"}</strong>
                    </div>
                    {med && (
                      <div>
                        Median: <strong className="text-gray-700">{med}</strong>
                      </div>
                    )}
                    {intl && (
                      <div>
                        International Highest: <strong className="text-[#4A7B5B]">{intl}</strong>
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Top Recruiters & Internship Support</td>
              {colleges.map((c) => {
                const companies: string[] = Array.isArray(c.placementCompanies) ? c.placementCompanies : [];
                return (
                  <td key={c.id} className="px-6 py-4 align-top text-xs space-y-2">
                    {companies.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {companies.slice(0, 8).map((co) => (
                          <span key={co} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                            {co}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400">Recruiter list pending</span>
                    )}
                    {c.internshipSupport && <p className="text-gray-600 leading-relaxed">{c.internshipSupport}</p>}
                  </td>
                );
              })}
            </tr>

            {/* SECTION 6: HOSTEL, TRANSPORT & FACILITIES */}
            <SectionHeaderRow icon={Home} title="Hostel, Transport & Campus Facilities" colSpan={totalCols} />

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Hostel Availability & Fees</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 align-top text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    Hostel:{" "}
                    {c.hostelAvailable ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 size={14} className="text-emerald-600" /> Available</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-500"><XCircle size={14} className="text-red-400" /> Not Available</span>
                    )}
                  </div>
                  {(c.boysHostelAvailable || c.girlsHostelAvailable) && (
                    <div className="text-gray-600">
                      {c.boysHostelAvailable && <span>Boys {c.boysHostelCapacity ? `(${c.boysHostelCapacity} beds)` : "✓"}</span>}
                      {c.boysHostelAvailable && c.girlsHostelAvailable && " · "}
                      {c.girlsHostelAvailable && <span>Girls {c.girlsHostelCapacity ? `(${c.girlsHostelCapacity} beds)` : "✓"}</span>}
                    </div>
                  )}
                  {c.hostelFee && (
                    <div className="text-gray-700">Hostel Fee: <strong>{c.hostelFee}</strong></div>
                  )}
                  {c.hostelSecurityDeposit && (
                    <div className="text-gray-500">Security Deposit: {c.hostelSecurityDeposit}</div>
                  )}
                  {c.hostelOverview && <p className="text-gray-500 leading-relaxed">{c.hostelOverview}</p>}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Campus & Transport Facilities</td>
              {colleges.map((c) => {
                const facilities = [
                  ...(Array.isArray(c.hostelFacilities) ? c.hostelFacilities : []),
                  ...(Array.isArray(c.otherFacilities) ? c.otherFacilities : []),
                ];
                return (
                  <td key={c.id} className="px-6 py-4 align-top text-xs space-y-2">
                    <div className="flex items-center gap-1.5">
                      Transport:{" "}
                      {c.transportAvailable ? (
                        <CheckCircle2 size={14} className="text-emerald-600" />
                      ) : (
                        <XCircle size={14} className="text-red-400" />
                      )}
                      {c.transportDetails && <span className="text-gray-600">({c.transportDetails})</span>}
                    </div>
                    {facilities.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {Array.from(new Set(facilities)).slice(0, 10).map((f) => (
                          <span key={f} className="px-2 py-0.5 rounded bg-[#F8FAFC] border border-gray-200 text-gray-600 text-[11px]">
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>

            {/* SECTION 7: CONTACT, WEBSITE & RESOURCES */}
            <SectionHeaderRow icon={FileText} title="Official Contact, Website & Resources" colSpan={totalCols} />

            <tr>
              <td className="px-6 py-4 font-semibold text-gray-700 align-top">Address & Contact Details</td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4 align-top text-xs text-gray-600 space-y-1.5">
                  <div>{c.address || `${c.city}, ${c.state}`} {c.pincode ? `- ${c.pincode}` : ""}</div>
                  {c.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone size={12} className="text-[#4A7B5B]" />
                      <a href={`tel:${c.phone}`} className="hover:underline font-medium">{c.phone}</a>
                    </div>
                  )}
                  {c.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail size={12} className="text-[#4A7B5B]" />
                      <a href={`mailto:${c.email}`} className="hover:underline font-medium break-all">{c.email}</a>
                    </div>
                  )}
                  {c.website && (
                    <div className="flex items-center gap-1.5">
                      <Globe size={12} className="text-[#4A7B5B]" />
                      <a
                        href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#4A7B5B] hover:underline font-medium break-all"
                      >
                        Official Website
                      </a>
                    </div>
                  )}
                  {c.brochureUrl && (
                    <div>
                      <a
                        href={c.brochureUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#4A7B5B] font-semibold hover:underline"
                      >
                        <FileText size={12} /> Download Brochure
                      </a>
                    </div>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="px-6 py-4"></td>
              {colleges.map((c) => (
                <td key={c.id} className="px-6 py-4">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link
                      to={`/colleges/${c.id}`}
                      className="flex-1 text-center py-2.5 px-3 bg-[#E8F3EC] text-[#4A7B5B] rounded-xl font-semibold text-xs hover:bg-[#d1e6d9] transition-colors"
                    >
                      View Full Profile
                    </Link>
                    <Link
                      to={`/apply-now?collegeId=${c.id}`}
                      className="flex-1 text-center py-2.5 px-3 bg-[#4A7B5B] text-white rounded-xl font-semibold text-xs hover:bg-[#3d6b4d] transition-colors"
                    >
                      Apply Now
                    </Link>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
