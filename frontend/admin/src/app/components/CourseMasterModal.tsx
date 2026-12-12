import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  Loader2,
  BookOpen,
  GraduationCap,
  Briefcase,
  BarChart3,
  IndianRupee,
  Globe,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Trash2,
} from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { coursesApi, type CourseMaster } from "../../api/courses.api";

interface CourseMasterModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterId?: string | null;
}

type MasterTab =
  | "basic"
  | "eligibility"
  | "academic"
  | "career"
  | "metrics"
  | "fees"
  | "seo";

const CATEGORIES = [
  "ENGINEERING",
  "MANAGEMENT",
  "MEDICAL",
  "LAW",
  "ARTS",
  "SCIENCE",
  "COMMERCE",
  "PHARMACY",
  "EDUCATION",
  "DESIGN",
  "AGRICULTURE",
  "COMPUTER_APPLICATIONS",
  "HOTEL_MANAGEMENT",
  "NURSING",
  "OTHER",
];
const LEVELS = ["UG", "PG", "DIPLOMA", "CERTIFICATE", "PHD", "INTEGRATED"];
const MODES = ["FULL_TIME", "PART_TIME", "DISTANCE", "ONLINE", "HYBRID"];
const DURATION_TYPES = ["YEARS", "MONTHS", "SEMESTERS"];
const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

const parseCsv = (val: string) =>
  val
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export default function CourseMasterModal({
  isOpen,
  onClose,
  masterId,
}: CourseMasterModalProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<MasterTab>("basic");
  const [errorMsg, setErrorMsg] = useState("");
  const [dupResult, setDupResult] = useState<{
    exactMatch: any;
    nearMatches: any[];
  } | null>(null);

  const [form, setForm] = useState<Record<string, any>>({
    name: "",
    slug: "",
    code: "",
    category: "OTHER",
    level: "UG",
    stream: "",
    specialization: "",
    degreeType: "",
    duration: "3",
    durationType: "YEARS",
    mode: "FULL_TIME",
    language: "English",
    shortDescription: "",
    overview: "",
    featured: false,
    status: "DRAFT",
    aliasesText: "",
    minimumQualification: "",
    eligibilitySummary: "",
    requiredSubjectsText: "",
    minimumMarks: "",
    entranceExamsText: "",
    examAuthority: "",
    admissionRoute: "",
    applicationProcess: "",
    counsellingProcess: "",
    reservationNotes: "",
    documentChecklistText: "",
    regulatoryNotes: "",
    courseStructure: "",
    coreSubjectsText: "",
    syllabusText: "",
    practicalTraining: "",
    internshipInfo: "",
    technicalSkillsText: "",
    professionalSkillsText: "",
    certificationsText: "",
    careerOverview: "",
    careerScope: "",
    careerPathsText: "",
    industriesText: "",
    governmentOpportunitiesText: "",
    privateOpportunitiesText: "",
    higherEducationPathsText: "",
    futureOpportunities: "",
    jobRoles: [] as any[],
    indicativeTuitionFee: "",
    feeRangeNote: "",
    hostelCostNote: "",
    educationLoanInfo: "",
    seoTitle: "",
    seoDescription: "",
    seoKeywordsText: "",
    methodologySummary: "",
    disclaimer: "",
    faqs: [] as Array<{ question: string; answer: string }>,
  });

  // New annual metric inline composer
  const [metricForm, setMetricForm] = useState({
    academicYear: "2024-25",
    scope: "INSTITUTION",
    region: "",
    collegeNameOverride: "",
    enrolledStudents: "",
    graduatesCount: "",
    eligibleGraduates: "",
    studentsPlaced: "",
    highestPackage: "",
    averagePackage: "",
    medianPackage: "",
    salaryMeasureType: "CTC",
    sourceName: "",
    sourceUrl: "",
    verificationStatus: "DRAFT",
  });

  const [sourceForm, setSourceForm] = useState({
    sourceName: "",
    sourceType: "NIRF",
    publicationYear: "2025",
    sourceUrl: "",
    methodologyNotes: "",
    limitations: "",
  });

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ["admin_course_master_detail", masterId],
    queryFn: () => coursesApi.findMasterAdminDetail(masterId!),
    enabled: isOpen && !!masterId,
  });

  const masterDetail = detailRes?.data;

  useEffect(() => {
    if (!isOpen) return;
    setTab("basic");
    setErrorMsg("");
    setDupResult(null);

    if (masterId && masterDetail) {
      setForm({
        name: masterDetail.name || "",
        slug: masterDetail.slug || "",
        code: masterDetail.code || "",
        category: masterDetail.category || "OTHER",
        level: masterDetail.level || "UG",
        stream: masterDetail.stream || "",
        specialization: masterDetail.specialization || "",
        degreeType: masterDetail.degreeType || "",
        duration: masterDetail.duration || "3",
        durationType: masterDetail.durationType || "YEARS",
        mode: masterDetail.mode || "FULL_TIME",
        language: masterDetail.language || "English",
        shortDescription: masterDetail.shortDescription || "",
        overview: masterDetail.overview || "",
        featured: Boolean(masterDetail.featured),
        status: masterDetail.status || "DRAFT",
        aliasesText: (masterDetail.aliases || []).join(", "),
        minimumQualification: masterDetail.minimumQualification || "",
        eligibilitySummary: masterDetail.eligibilitySummary || "",
        requiredSubjectsText: (masterDetail.requiredSubjects || []).join(", "),
        minimumMarks: masterDetail.minimumMarks || "",
        entranceExamsText: (masterDetail.entranceExams || []).join(", "),
        examAuthority: masterDetail.examAuthority || "",
        admissionRoute: masterDetail.admissionRoute || "",
        applicationProcess: masterDetail.applicationProcess || "",
        counsellingProcess: masterDetail.counsellingProcess || "",
        reservationNotes: masterDetail.reservationNotes || "",
        documentChecklistText: (masterDetail.documentChecklist || []).join(", "),
        regulatoryNotes: masterDetail.regulatoryNotes || "",
        courseStructure: masterDetail.courseStructure || "",
        coreSubjectsText: (masterDetail.coreSubjects || []).join(", "),
        syllabusText: (masterDetail.syllabus || []).join(", "),
        practicalTraining: masterDetail.practicalTraining || "",
        internshipInfo: masterDetail.internshipInfo || "",
        technicalSkillsText: (masterDetail.technicalSkills || []).join(", "),
        professionalSkillsText: (masterDetail.professionalSkills || []).join(", "),
        certificationsText: (masterDetail.certifications || []).join(", "),
        careerOverview: masterDetail.careerOverview || "",
        careerScope: masterDetail.careerScope || "",
        careerPathsText: (masterDetail.careerPaths || []).join(", "),
        industriesText: (masterDetail.industries || []).join(", "),
        governmentOpportunitiesText: (masterDetail.governmentOpportunities || []).join(", "),
        privateOpportunitiesText: (masterDetail.privateOpportunities || []).join(", "),
        higherEducationPathsText: (masterDetail.higherEducationPaths || []).join(", "),
        futureOpportunities: masterDetail.futureOpportunities || "",
        jobRoles: Array.isArray(masterDetail.jobRoles) ? masterDetail.jobRoles : [],
        indicativeTuitionFee: masterDetail.indicativeTuitionFee ?? "",
        feeRangeNote: masterDetail.feeRangeNote || "",
        hostelCostNote: masterDetail.hostelCostNote || "",
        educationLoanInfo: masterDetail.educationLoanInfo || "",
        seoTitle: masterDetail.seoTitle || "",
        seoDescription: masterDetail.seoDescription || "",
        seoKeywordsText: (masterDetail.seoKeywords || []).join(", "),
        methodologySummary: masterDetail.methodologySummary || "",
        disclaimer: masterDetail.disclaimer || "",
        faqs: Array.isArray(masterDetail.faqs) ? masterDetail.faqs : [],
      });
    } else if (!masterId) {
      setForm((prev) => ({
        ...prev,
        name: "",
        slug: "",
        code: "",
        category: "OTHER",
        level: "UG",
        stream: "",
        specialization: "",
        degreeType: "",
        duration: "3",
        shortDescription: "",
        overview: "",
        status: "DRAFT",
        featured: false,
        jobRoles: [],
        faqs: [],
      }));
    }
  }, [isOpen, masterId, masterDetail]);

  const handleCheckDuplicate = async () => {
    if (!form.name.trim()) return;
    try {
      const res = await coursesApi.checkDuplicate({
        name: form.name,
        level: form.level,
        category: form.category,
        specialization: form.specialization,
        degreeType: form.degreeType,
      });
      setDupResult(res.data);
    } catch {
      setDupResult(null);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: Partial<CourseMaster> = {
        name: form.name.trim(),
        slug: form.slug || undefined,
        code: form.code || undefined,
        category: form.category,
        level: form.level,
        stream: form.stream || undefined,
        specialization: form.specialization || undefined,
        degreeType: form.degreeType || undefined,
        duration: form.duration || "3",
        durationType: form.durationType,
        mode: form.mode,
        language: form.language || "English",
        shortDescription: form.shortDescription || undefined,
        overview: form.overview || undefined,
        featured: Boolean(form.featured),
        status: form.status,
        aliases: parseCsv(form.aliasesText),
        minimumQualification: form.minimumQualification || undefined,
        eligibilitySummary: form.eligibilitySummary || undefined,
        requiredSubjects: parseCsv(form.requiredSubjectsText),
        minimumMarks: form.minimumMarks || undefined,
        entranceExams: parseCsv(form.entranceExamsText),
        examAuthority: form.examAuthority || undefined,
        admissionRoute: form.admissionRoute || undefined,
        applicationProcess: form.applicationProcess || undefined,
        counsellingProcess: form.counsellingProcess || undefined,
        reservationNotes: form.reservationNotes || undefined,
        documentChecklist: parseCsv(form.documentChecklistText),
        regulatoryNotes: form.regulatoryNotes || undefined,
        courseStructure: form.courseStructure || undefined,
        coreSubjects: parseCsv(form.coreSubjectsText),
        syllabus: parseCsv(form.syllabusText),
        practicalTraining: form.practicalTraining || undefined,
        internshipInfo: form.internshipInfo || undefined,
        technicalSkills: parseCsv(form.technicalSkillsText),
        professionalSkills: parseCsv(form.professionalSkillsText),
        certifications: parseCsv(form.certificationsText),
        careerOverview: form.careerOverview || undefined,
        careerScope: form.careerScope || undefined,
        careerPaths: parseCsv(form.careerPathsText),
        industries: parseCsv(form.industriesText),
        governmentOpportunities: parseCsv(form.governmentOpportunitiesText),
        privateOpportunities: parseCsv(form.privateOpportunitiesText),
        higherEducationPaths: parseCsv(form.higherEducationPathsText),
        futureOpportunities: form.futureOpportunities || undefined,
        jobRoles: form.jobRoles,
        indicativeTuitionFee: form.indicativeTuitionFee ? Number(form.indicativeTuitionFee) : undefined,
        feeRangeNote: form.feeRangeNote || undefined,
        hostelCostNote: form.hostelCostNote || undefined,
        educationLoanInfo: form.educationLoanInfo || undefined,
        seoTitle: form.seoTitle || undefined,
        seoDescription: form.seoDescription || undefined,
        seoKeywords: parseCsv(form.seoKeywordsText),
        methodologySummary: form.methodologySummary || undefined,
        disclaimer: form.disclaimer || undefined,
        faqs: form.faqs,
      };

      if (masterId) {
        return coursesApi.updateMaster(masterId, payload);
      }
      return coursesApi.createMaster(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
      queryClient.invalidateQueries({ queryKey: ["admin_courses_stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin_course_master_detail", masterId] });
      onClose();
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.message || "Failed to save Course Master");
    },
  });

  const handleAddMetric = async () => {
    if (!masterId || !metricForm.sourceName.trim()) {
      alert("Please save the Course Master first and provide a verified Source Name.");
      return;
    }
    try {
      await coursesApi.createMetric(masterId, {
        academicYear: metricForm.academicYear,
        scope: metricForm.scope,
        region: metricForm.region || undefined,
        collegeNameOverride: metricForm.collegeNameOverride || undefined,
        enrolledStudents: metricForm.enrolledStudents ? Number(metricForm.enrolledStudents) : undefined,
        graduatesCount: metricForm.graduatesCount ? Number(metricForm.graduatesCount) : undefined,
        eligibleGraduates: metricForm.eligibleGraduates ? Number(metricForm.eligibleGraduates) : undefined,
        studentsPlaced: metricForm.studentsPlaced ? Number(metricForm.studentsPlaced) : undefined,
        highestPackage: metricForm.highestPackage ? Number(metricForm.highestPackage) : undefined,
        averagePackage: metricForm.averagePackage ? Number(metricForm.averagePackage) : undefined,
        medianPackage: metricForm.medianPackage ? Number(metricForm.medianPackage) : undefined,
        salaryMeasureType: metricForm.salaryMeasureType,
        sourceName: metricForm.sourceName.trim(),
        sourceUrl: metricForm.sourceUrl || undefined,
        verificationStatus: metricForm.verificationStatus,
      });
      queryClient.invalidateQueries({ queryKey: ["admin_course_master_detail", masterId] });
      setMetricForm((p) => ({ ...p, enrolledStudents: "", graduatesCount: "", eligibleGraduates: "", studentsPlaced: "", highestPackage: "", averagePackage: "", medianPackage: "", sourceName: "", sourceUrl: "" }));
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to add annual metric");
    }
  };

  const handleVerifyMetricStatus = async (metricId: string, status: string) => {
    await coursesApi.updateMetric(metricId, { verificationStatus: status });
    queryClient.invalidateQueries({ queryKey: ["admin_course_master_detail", masterId] });
  };

  const handleAddSource = async () => {
    if (!masterId || !sourceForm.sourceName.trim()) return;
    await coursesApi.addDataSource(masterId, sourceForm);
    queryClient.invalidateQueries({ queryKey: ["admin_course_master_detail", masterId] });
    setSourceForm({ sourceName: "", sourceType: "NIRF", publicationYear: "2025", sourceUrl: "", methodologyNotes: "", limitations: "" });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-[#4A7B5B] text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold">
              {masterId ? `Manage Canonical Course: ${masterDetail?.name || "Loading..."}` : "Create New Canonical Course Master"}
            </h2>
            <p className="text-xs text-white/80">
              Global course intelligence, curriculum, careers, verified annual outcomes & SEO governance
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-1 border-b border-[#E2E8F0] px-4 pt-2 overflow-x-auto bg-[#F8FAFC] shrink-0">
          {[
            { id: "basic", label: "Basic Info", icon: BookOpen },
            { id: "eligibility", label: "Eligibility & Exams", icon: ShieldCheck },
            { id: "academic", label: "Curriculum & Skills", icon: GraduationCap },
            { id: "career", label: "Careers & Roles", icon: Briefcase },
            { id: "metrics", label: "Annual Outcomes", icon: BarChart3 },
            { id: "fees", label: "Fees & Aid", icon: IndianRupee },
            { id: "seo", label: "SEO, Sources & FAQs", icon: Globe },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as MasterTab)}
              className={`px-3 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border-b-2 transition ${
                tab === t.id
                  ? "border-[#4A7B5B] text-[#4A7B5B] bg-white rounded-t-lg"
                  : "border-transparent text-[#64748B] hover:text-[#4A7B5B]"
              }`}
            >
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {masterId && loadingDetail ? (
            <div className="py-12 text-center text-gray-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading canonical intelligence...
            </div>
          ) : tab === "basic" ? (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Canonical Course Name *</label>
                  <div className="flex gap-2">
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      onBlur={() => !masterId && handleCheckDuplicate()}
                      placeholder="e.g. MBBS or B.Tech Computer Science and Engineering"
                      className="flex-1 h-9 px-3 rounded-xl border border-gray-200"
                    />
                    {!masterId && (
                      <button
                        type="button"
                        onClick={handleCheckDuplicate}
                        className="px-3 h-9 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold"
                      >
                        Check Dup
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Degree Type / Code</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={form.degreeType}
                      onChange={(e) => setForm({ ...form, degreeType: e.target.value })}
                      placeholder="e.g. B.Tech, MBBS"
                      className="h-9 px-3 rounded-xl border border-gray-200"
                    />
                    <input
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      placeholder="Program code"
                      className="h-9 px-3 rounded-xl border border-gray-200"
                    />
                  </div>
                </div>
              </div>

              {dupResult && (dupResult.exactMatch || dupResult.nearMatches?.length > 0) && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    {dupResult.exactMatch
                      ? `Exact Canonical Match Exists: "${dupResult.exactMatch.name}" — Use existing Course Master!`
                      : "Near-Duplicate Course Candidates Found:"}
                  </div>
                  {dupResult.nearMatches?.map((nm: any) => (
                    <div key={nm.id}>
                      • {nm.name} ({nm.level}) — {nm.reason}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-xl border border-gray-200 bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Level</label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-xl border border-gray-200 bg-white"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Duration</label>
                  <input
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Duration Type & Mode</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={form.durationType}
                      onChange={(e) => setForm({ ...form, durationType: e.target.value })}
                      className="h-9 px-2 rounded-xl border border-gray-200 bg-white text-xs"
                    >
                      {DURATION_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select
                      value={form.mode}
                      onChange={(e) => setForm({ ...form, mode: e.target.value })}
                      className="h-9 px-2 rounded-xl border border-gray-200 bg-white text-xs"
                    >
                      {MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Stream</label>
                  <input
                    value={form.stream}
                    onChange={(e) => setForm({ ...form, stream: e.target.value })}
                    placeholder="e.g. Engineering, Medical"
                    className="w-full h-9 px-3 rounded-xl border border-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Specialization</label>
                  <input
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    placeholder="Optional branch/variant"
                    className="w-full h-9 px-3 rounded-xl border border-gray-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Publication Status</label>
                  <div className="flex items-center gap-3">
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="flex-1 h-9 px-2.5 rounded-xl border border-gray-200 bg-white"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <label className="flex items-center gap-1.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      />
                      Featured
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">Aliases / Synonyms (comma-separated)</label>
                <input
                  value={form.aliasesText}
                  onChange={(e) => setForm({ ...form, aliasesText: e.target.value })}
                  placeholder="e.g. B.Tech CSE, BTech Computer Science"
                  className="w-full h-9 px-3 rounded-xl border border-gray-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">Full Academic Overview</label>
                <textarea
                  rows={4}
                  value={form.overview}
                  onChange={(e) => setForm({ ...form, overview: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-200"
                />
              </div>
            </div>
          ) : tab === "eligibility" ? (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Minimum Qualification</label>
                  <input value={form.minimumQualification} onChange={(e) => setForm({ ...form, minimumQualification: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Required Subjects (comma-separated)</label>
                  <input value={form.requiredSubjectsText} onChange={(e) => setForm({ ...form, requiredSubjectsText: e.target.value })} placeholder="Physics, Chemistry, Biology" className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Minimum Marks / Criteria</label>
                  <input value={form.minimumMarks} onChange={(e) => setForm({ ...form, minimumMarks: e.target.value })} placeholder="e.g. 50% aggregate in PCB (40% reserved)" className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Entrance Exams (comma-separated)</label>
                  <input value={form.entranceExamsText} onChange={(e) => setForm({ ...form, entranceExamsText: e.target.value })} placeholder="NEET-UG, JEE Main, CUET" className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Exam Authority</label>
                  <input value={form.examAuthority} onChange={(e) => setForm({ ...form, examAuthority: e.target.value })} placeholder="NTA, MCC, JoSAA" className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Admission Route</label>
                  <input value={form.admissionRoute} onChange={(e) => setForm({ ...form, admissionRoute: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Eligibility Summary</label>
                <textarea rows={2} value={form.eligibilitySummary} onChange={(e) => setForm({ ...form, eligibilitySummary: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Application & Counselling Process</label>
                <textarea rows={2} value={form.applicationProcess} onChange={(e) => setForm({ ...form, applicationProcess: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Document Checklist (comma-separated)</label>
                <input value={form.documentChecklistText} onChange={(e) => setForm({ ...form, documentChecklistText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Regulatory / Council Notes</label>
                <input value={form.regulatoryNotes} onChange={(e) => setForm({ ...form, regulatoryNotes: e.target.value })} placeholder="e.g. NMC recognition mandatory for MBBS practice in India" className="w-full h-9 px-3 rounded-xl border border-gray-200" />
              </div>
            </div>
          ) : tab === "academic" ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Course Structure Overview</label>
                <textarea rows={2} value={form.courseStructure} onChange={(e) => setForm({ ...form, courseStructure: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Core Subjects (comma-separated)</label>
                <input value={form.coreSubjectsText} onChange={(e) => setForm({ ...form, coreSubjectsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Practical Training & Lab Requirements</label>
                <textarea rows={2} value={form.practicalTraining} onChange={(e) => setForm({ ...form, practicalTraining: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Internship Requirements</label>
                <textarea rows={2} value={form.internshipInfo} onChange={(e) => setForm({ ...form, internshipInfo: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Technical Skills (CSV)</label>
                  <input value={form.technicalSkillsText} onChange={(e) => setForm({ ...form, technicalSkillsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Professional Skills (CSV)</label>
                  <input value={form.professionalSkillsText} onChange={(e) => setForm({ ...form, professionalSkillsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Certifications (CSV)</label>
                  <input value={form.certificationsText} onChange={(e) => setForm({ ...form, certificationsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
              </div>
            </div>
          ) : tab === "career" ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Career Overview</label>
                <textarea rows={2} value={form.careerOverview} onChange={(e) => setForm({ ...form, careerOverview: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Industries / Sectors (CSV)</label>
                  <input value={form.industriesText} onChange={(e) => setForm({ ...form, industriesText: e.target.value })} placeholder="Healthcare, Pharmaceuticals, Public Health" className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Core Career Paths (CSV)</label>
                  <input value={form.careerPathsText} onChange={(e) => setForm({ ...form, careerPathsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Government Opportunities (CSV)</label>
                  <input value={form.governmentOpportunitiesText} onChange={(e) => setForm({ ...form, governmentOpportunitiesText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Private Opportunities (CSV)</label>
                  <input value={form.privateOpportunitiesText} onChange={(e) => setForm({ ...form, privateOpportunitiesText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Higher Education & Specialization Pathways (CSV)</label>
                <input value={form.higherEducationPathsText} onChange={(e) => setForm({ ...form, higherEducationPathsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
              </div>

              <div className="border-t pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#4A7B5B]">Structured Job Roles</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        jobRoles: [...form.jobRoles, { title: "", industry: "", description: "", experienceLevel: "" }],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Role
                  </button>
                </div>
                {form.jobRoles.map((jr: any, idx: number) => (
                  <div key={idx} className="grid sm:grid-cols-3 gap-2 mb-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <input
                      value={jr.title}
                      onChange={(e) => {
                        const next = [...form.jobRoles];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, jobRoles: next });
                      }}
                      placeholder="Role Title"
                      className="h-8 px-2.5 rounded-lg border border-gray-200 bg-white text-xs"
                    />
                    <input
                      value={jr.industry || ""}
                      onChange={(e) => {
                        const next = [...form.jobRoles];
                        next[idx] = { ...next[idx], industry: e.target.value };
                        setForm({ ...form, jobRoles: next });
                      }}
                      placeholder="Industry"
                      className="h-8 px-2.5 rounded-lg border border-gray-200 bg-white text-xs"
                    />
                    <div className="flex gap-1.5">
                      <input
                        value={jr.description || ""}
                        onChange={(e) => {
                          const next = [...form.jobRoles];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setForm({ ...form, jobRoles: next });
                        }}
                        placeholder="Brief scope"
                        className="flex-1 h-8 px-2.5 rounded-lg border border-gray-200 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, jobRoles: form.jobRoles.filter((_: any, i: number) => i !== idx) })
                        }
                        className="text-red-500 px-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === "metrics" ? (
            <div className="space-y-4">
              {!masterId ? (
                <div className="p-4 rounded-xl bg-amber-50 text-xs text-amber-800">
                  Save the Course Master first, then reopen Edit Intelligence to manage verified annual metrics and sources.
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200 space-y-3">
                    <h4 className="text-xs font-bold text-[#4A7B5B]">Add Source-Attributed Annual Outcome Record</h4>
                    <div className="grid sm:grid-cols-4 gap-2 text-xs">
                      <input value={metricForm.academicYear} onChange={(e) => setMetricForm({ ...metricForm, academicYear: e.target.value })} placeholder="Year (2024-25)" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <select value={metricForm.scope} onChange={(e) => setMetricForm({ ...metricForm, scope: e.target.value })} className="h-8 px-2 rounded-lg border bg-white">
                        <option value="INDIA">INDIA</option>
                        <option value="STATE">STATE</option>
                        <option value="INSTITUTION">INSTITUTION</option>
                        <option value="COMBINED">COMBINED</option>
                      </select>
                      <input value={metricForm.collegeNameOverride} onChange={(e) => setMetricForm({ ...metricForm, collegeNameOverride: e.target.value })} placeholder="Institution (if scoped)" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <select value={metricForm.verificationStatus} onChange={(e) => setMetricForm({ ...metricForm, verificationStatus: e.target.value })} className="h-8 px-2 rounded-lg border bg-white">
                        <option value="DRAFT">DRAFT</option>
                        <option value="VERIFIED">VERIFIED</option>
                        <option value="PUBLISHED">PUBLISHED</option>
                      </select>
                      <input type="number" value={metricForm.enrolledStudents} onChange={(e) => setMetricForm({ ...metricForm, enrolledStudents: e.target.value })} placeholder="Enrolled Students" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input type="number" value={metricForm.graduatesCount} onChange={(e) => setMetricForm({ ...metricForm, graduatesCount: e.target.value })} placeholder="Graduates" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input type="number" value={metricForm.eligibleGraduates} onChange={(e) => setMetricForm({ ...metricForm, eligibleGraduates: e.target.value })} placeholder="Eligible Graduates" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input type="number" value={metricForm.studentsPlaced} onChange={(e) => setMetricForm({ ...metricForm, studentsPlaced: e.target.value })} placeholder="Students Placed" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input type="number" value={metricForm.highestPackage} onChange={(e) => setMetricForm({ ...metricForm, highestPackage: e.target.value })} placeholder="Highest Pkg (₹)" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input type="number" value={metricForm.averagePackage} onChange={(e) => setMetricForm({ ...metricForm, averagePackage: e.target.value })} placeholder="Avg Pkg (₹)" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input type="number" value={metricForm.medianPackage} onChange={(e) => setMetricForm({ ...metricForm, medianPackage: e.target.value })} placeholder="Median Pkg (₹)" className="h-8 px-2.5 rounded-lg border bg-white" />
                      <input value={metricForm.sourceName} onChange={(e) => setMetricForm({ ...metricForm, sourceName: e.target.value })} placeholder="Official Source Name *" className="h-8 px-2.5 rounded-lg border bg-white" />
                    </div>
                    <div className="flex justify-end">
                      <button type="button" onClick={handleAddMetric} className="px-3.5 py-1.5 rounded-lg bg-[#4A7B5B] text-white text-xs font-semibold">
                        + Record Metric
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(masterDetail?.annualMetrics || []).map((m: any) => (
                      <div key={m.id} className="p-3 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#4A7B5B]">
                            {m.academicYear} · {m.scope} {m.collegeNameOverride ? `(${m.collegeNameOverride})` : ""}
                          </div>
                          <div className="text-gray-600">
                            Placed: {m.studentsPlaced ?? "—"} / {m.eligibleGraduates ?? "—"} ({m.placementRate ?? "—"}%) · Source: {m.sourceName}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-gray-100 font-semibold">{m.verificationStatus}</span>
                          {m.verificationStatus !== "PUBLISHED" && (
                            <button type="button" onClick={() => handleVerifyMetricStatus(m.id, "PUBLISHED")} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                              Publish
                            </button>
                          )}
                          <button type="button" onClick={async () => { await coursesApi.deleteMetric(m.id); queryClient.invalidateQueries({ queryKey: ["admin_course_master_detail", masterId] }); }} className="text-red-500 px-1.5">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : tab === "fees" ? (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Indicative Course Tuition Fee (₹)</label>
                  <input type="number" value={form.indicativeTuitionFee} onChange={(e) => setForm({ ...form, indicativeTuitionFee: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Fee Range Note</label>
                  <input value={form.feeRangeNote} onChange={(e) => setForm({ ...form, feeRangeNote: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Hostel & Accommodation Note</label>
                <textarea rows={2} value={form.hostelCostNote} onChange={(e) => setForm({ ...form, hostelCostNote: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Education Loan & Financial Aid</label>
                <textarea rows={2} value={form.educationLoanInfo} onChange={(e) => setForm({ ...form, educationLoanInfo: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">SEO Meta Title</label>
                  <input value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SEO Keywords (CSV)</label>
                  <input value={form.seoKeywordsText} onChange={(e) => setForm({ ...form, seoKeywordsText: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-gray-200" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SEO Meta Description</label>
                <textarea rows={2} value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Official Disclaimer</label>
                <textarea rows={2} value={form.disclaimer} onChange={(e) => setForm({ ...form, disclaimer: e.target.value })} className="w-full p-2.5 rounded-xl border border-gray-200" />
              </div>

              {masterId && (
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-200 space-y-2">
                  <div className="text-xs font-bold text-[#4A7B5B]">Add Course Data Source</div>
                  <div className="grid sm:grid-cols-3 gap-2 text-xs">
                    <input value={sourceForm.sourceName} onChange={(e) => setSourceForm({ ...sourceForm, sourceName: e.target.value })} placeholder="Source Name (AISHE / NMC)" className="h-8 px-2.5 rounded-lg border bg-white" />
                    <input value={sourceForm.publicationYear} onChange={(e) => setSourceForm({ ...sourceForm, publicationYear: e.target.value })} placeholder="Year" className="h-8 px-2.5 rounded-lg border bg-white" />
                    <button type="button" onClick={handleAddSource} className="h-8 px-3 rounded-lg bg-[#4A7B5B] text-white font-semibold">
                      Add Source
                    </button>
                  </div>
                </div>
              )}

              <div className="border-t pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#4A7B5B]">Course FAQs</span>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, faqs: [...form.faqs, { question: "", answer: "" }] })}
                    className="px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold"
                  >
                    + Add FAQ
                  </button>
                </div>
                {form.faqs.map((faq: any, idx: number) => (
                  <div key={idx} className="space-y-1.5 mb-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <input
                      value={faq.question}
                      onChange={(e) => {
                        const next = [...form.faqs];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setForm({ ...form, faqs: next });
                      }}
                      placeholder="Question"
                      className="w-full h-8 px-2.5 rounded-lg border bg-white text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        value={faq.answer}
                        onChange={(e) => {
                          const next = [...form.faqs];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setForm({ ...form, faqs: next });
                        }}
                        placeholder="Verified Answer"
                        className="flex-1 h-8 px-2.5 rounded-lg border bg-white text-xs"
                      />
                      <button type="button" onClick={() => setForm({ ...form, faqs: form.faqs.filter((_: any, i: number) => i !== idx) })} className="text-red-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saveMutation.isPending || !form.name.trim()}
            onClick={() => saveMutation.mutate()}
            className="px-5 py-2 rounded-xl bg-[#4A7B5B] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {masterId ? "Update Course Master" : "Create Course Master"}
          </button>
        </div>
      </div>
    </div>
  );
}
