import React, { useState, useEffect, useMemo } from "react";
import {
  X, Save, Loader2, Calendar, BookOpen, GraduationCap, IndianRupee,
  Globe, Shield, ChevronDown, Plus, Check, Search, Sparkles, MapPin, Trash2
} from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { examsApi, type Exam, type CreateExamPayload } from "../../api/exams.api";
import { isDuplicateExamScopeClient } from "../../utils/examBulkClient";
import { coursesApi } from "../../api/courses.api";
import { organizationApi, StateItem } from "../../api/organization.api";

interface ExamFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam?: Exam | null;
}

type Tab = "basic" | "schedule" | "eligibility" | "pattern" | "courses" | "seo";

const CATEGORIES = [
  "ENGINEERING", "MEDICAL", "MANAGEMENT", "LAW", "ARTS", "SCIENCE",
  "COMMERCE", "PHARMACY", "EDUCATION", "DESIGN", "AGRICULTURE",
  "COMPUTER_APPLICATIONS", "HOTEL_MANAGEMENT", "NURSING", "ARCHITECTURE", "OTHER",
];

const LEVELS = [
  { value: "CENTRAL", label: "Central Level (All India)" },
  { value: "NATIONAL", label: "National Level (All India)" },
  { value: "STATE", label: "State Level" },
  { value: "PRIVATE", label: "Private / University" },
  { value: "UG", label: "UG" },
  { value: "PG", label: "PG" },
];
const MODES = ["ONLINE", "OFFLINE", "HYBRID"];
const STATUSES = ["PUBLISHED", "DRAFT", "ARCHIVED"];

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "basic", label: "Basic Info", icon: BookOpen },
  { id: "schedule", label: "Schedule", icon: Calendar },
  { id: "eligibility", label: "Eligibility & Fees", icon: GraduationCap },
  { id: "pattern", label: "Pattern & Syllabus", icon: Shield },
  { id: "courses", label: "Courses", icon: GraduationCap },
  { id: "seo", label: "SEO, AEO & GEO", icon: Globe },
];

const labelFmt = (s?: string) =>
  (s ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function ExamFormModal({ isOpen, onClose, exam }: ExamFormModalProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("basic");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [syllabusInput, setSyllabusInput] = useState("");
  const [courseSearch, setCourseSearch] = useState("");
  const [takeawayInput, setTakeawayInput] = useState("");
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  const [form, setForm] = useState<CreateExamPayload>({
    examName: "",
    category: "ENGINEERING",
    level: "CENTRAL",
    conductedBy: "",
    eligibility: "",
    qualification: "",
    ageLimit: "",
    examMode: "ONLINE",
    applicationStart: "",
    applicationEnd: "",
    examDate: "",
    resultDate: "",
    counsellingDate: "",
    syllabus: [],
    pattern: "",
    totalMarks: undefined,
    duration: "",
    applicationFee: undefined,
    officialWebsite: "",
    preparationTips: "",
    importantBooks: [],
    previousYearPapers: [],
    faqs: [],
    seoTitle: "",
    seoDescription: "",
    seoKeywords: [],
    canonicalUrl: "",
    metaRobots: "index, follow",
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    twitterCard: "summary_large_image",
    sitemapInclusion: true,
    aiSummary: "",
    tldr: "",
    keyTakeaways: [],
    aeoQuickAnswers: [],
    voiceQueries: [],
    geoSummary: "",
    geoEntityTags: [],
    geoTargetRegion: "",
    citations: [],
    autoOptimizeSeo: true,
    description: "",
    stateId: "",
    featured: false,
    status: "PUBLISHED",
    courseIds: [],
  });

  // Fetch states list
  const { data: statesRes } = useQuery({
    queryKey: ["geography_states"],
    queryFn: () => organizationApi.getStates(),
    enabled: isOpen,
  });
  const statesList: StateItem[] = Array.isArray(statesRes) ? statesRes : (statesRes as any)?.data || [];

  // Fetch courses list for linking
  const { data: coursesRes } = useQuery({
    queryKey: ["admin_courses", { limit: 200 }],
    queryFn: () => coursesApi.findAll({ limit: 200 }),
    enabled: isOpen,
  });

  const rawCourses = coursesRes?.data?.data ?? (Array.isArray(coursesRes?.data) ? coursesRes?.data : []);
  const allCourses = Array.isArray(rawCourses) ? rawCourses : [];

  useEffect(() => {
    if (!isOpen) return;
    setTab("basic");
    setErrors({});
    setSyllabusInput("");
    setCourseSearch("");
    setTakeawayInput("");
    setFaqQ("");
    setFaqA("");

    if (exam) {
      const normalizedFaqs = Array.isArray(exam.faqs)
        ? exam.faqs.map((f: any) => ({
            question: f.question || f.q || "",
            answer: f.answer || f.a || "",
          })).filter((f: any) => f.question && f.answer)
        : [];
      setForm({
        examName: exam.examName ?? "",
        category: exam.category || "ENGINEERING",
        level: exam.level || "CENTRAL",
        conductedBy: exam.conductedBy ?? "",
        eligibility: exam.eligibility ?? "",
        qualification: exam.qualification ?? "",
        ageLimit: exam.ageLimit ?? "",
        examMode: exam.examMode ?? "ONLINE",
        applicationStart: exam.applicationStart ? String(exam.applicationStart).split("T")[0] : "",
        applicationEnd: exam.applicationEnd ? String(exam.applicationEnd).split("T")[0] : "",
        examDate: exam.examDate ? String(exam.examDate).split("T")[0] : "",
        resultDate: exam.resultDate ? String(exam.resultDate).split("T")[0] : "",
        counsellingDate: exam.counsellingDate ? String(exam.counsellingDate).split("T")[0] : "",
        syllabus: Array.isArray(exam.syllabus) ? exam.syllabus : [],
        pattern: exam.pattern ?? "",
        totalMarks: exam.totalMarks ?? undefined,
        duration: exam.duration ?? "",
        applicationFee: exam.applicationFee ?? undefined,
        officialWebsite: exam.officialWebsite ?? "",
        preparationTips: exam.preparationTips ?? "",
        importantBooks: Array.isArray(exam.importantBooks) ? exam.importantBooks : [],
        previousYearPapers: Array.isArray(exam.previousYearPapers) ? exam.previousYearPapers : [],
        faqs: normalizedFaqs,
        seoTitle: exam.seoTitle ?? "",
        seoDescription: exam.seoDescription ?? "",
        seoKeywords: Array.isArray(exam.seoKeywords) ? exam.seoKeywords : [],
        canonicalUrl: exam.canonicalUrl ?? "",
        metaRobots: exam.metaRobots ?? "index, follow",
        ogTitle: exam.ogTitle ?? "",
        ogDescription: exam.ogDescription ?? "",
        ogImage: exam.ogImage ?? "",
        twitterCard: exam.twitterCard ?? "summary_large_image",
        sitemapInclusion: exam.sitemapInclusion ?? true,
        aiSummary: exam.aiSummary ?? "",
        tldr: exam.tldr ?? "",
        keyTakeaways: Array.isArray(exam.keyTakeaways) ? exam.keyTakeaways : [],
        aeoQuickAnswers: Array.isArray(exam.aeoQuickAnswers) ? exam.aeoQuickAnswers : normalizedFaqs,
        voiceQueries: Array.isArray(exam.voiceQueries) ? exam.voiceQueries : [],
        geoSummary: exam.geoSummary ?? "",
        geoEntityTags: Array.isArray(exam.geoEntityTags) ? exam.geoEntityTags : [],
        geoTargetRegion: exam.geoTargetRegion ?? "",
        citations: Array.isArray(exam.citations) ? exam.citations : [],
        autoOptimizeSeo: true,
        description: exam.description ?? "",
        stateId: exam.stateId ?? "",
        featured: Boolean(exam.featured),
        status: exam.status ?? "PUBLISHED",
        courseIds: Array.isArray(exam.courses) ? exam.courses.map((c) => c?.courseId).filter(Boolean) : [],
      });
    } else {
      setForm({
        examName: "",
        category: "ENGINEERING",
        level: "CENTRAL",
        conductedBy: "",
        eligibility: "",
        qualification: "",
        ageLimit: "",
        examMode: "ONLINE",
        applicationStart: "",
        applicationEnd: "",
        examDate: "",
        resultDate: "",
        counsellingDate: "",
        syllabus: [],
        pattern: "",
        totalMarks: undefined,
        duration: "",
        applicationFee: undefined,
        officialWebsite: "",
        preparationTips: "",
        importantBooks: [],
        previousYearPapers: [],
        faqs: [],
        seoTitle: "",
        seoDescription: "",
        seoKeywords: [],
        canonicalUrl: "",
        metaRobots: "index, follow",
        ogTitle: "",
        ogDescription: "",
        ogImage: "",
        twitterCard: "summary_large_image",
        sitemapInclusion: true,
        aiSummary: "",
        tldr: "",
        keyTakeaways: [],
        aeoQuickAnswers: [],
        voiceQueries: [],
        geoSummary: "",
        geoEntityTags: [],
        geoTargetRegion: "",
        citations: [],
        autoOptimizeSeo: true,
        description: "",
        stateId: "",
        featured: false,
        status: "PUBLISHED",
        courseIds: [],
      });
    }
  }, [exam, isOpen]);

  const mutation = useMutation({
    mutationFn: async (data: CreateExamPayload) => {
      if (exam?.id) return examsApi.update(exam.id, data);
      const existingRes = await examsApi
        .findAll({ q: data.examName, limit: 100 })
        .catch(() => null);
      const existingList = existingRes?.data?.data ?? [];
      const dup = existingList.find((ex) =>
        isDuplicateExamScopeClient(
          { examName: data.examName, stateId: data.stateId || null },
          { examName: ex.examName, stateId: ex.stateId || null },
        ),
      );
      if (dup) {
        throw new Error(
          `Exam "${dup.examName}" already exists. Duplicate exams cannot be added.`,
        );
      }
      return examsApi.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_exams"] });
      queryClient.invalidateQueries({ queryKey: ["admin_exams_stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin_dashboard_metrics"] });
      if (exam?.id) {
        queryClient.invalidateQueries({ queryKey: ["admin_exam_detail", exam.id] });
      }
      onClose();
    },
  });

  // Live SEO, AEO & GEO Score Calculator
  const liveScores = useMemo(() => {
    let seo = 25;
    const tLen = (form.seoTitle || "").trim().length;
    const dLen = (form.seoDescription || "").trim().length;
    if (tLen >= 25 && tLen <= 75) seo += 20;
    else if (tLen > 0) seo += 10;
    if (dLen >= 80 && dLen <= 170) seo += 20;
    else if (dLen > 0) seo += 10;
    if ((form.seoKeywords?.length ?? 0) >= 3) seo += 15;
    else if ((form.seoKeywords?.length ?? 0) > 0) seo += 8;
    if (form.canonicalUrl || form.examName) seo += 10;
    if ((form.metaRobots || "index, follow").includes("index")) seo += 10;
    seo = Math.min(100, seo);

    let aeo = 20;
    if ((form.aiSummary || "").trim().length >= 40) aeo += 25;
    else if ((form.aiSummary || "").trim().length > 0) aeo += 12;
    if ((form.tldr || "").trim().length >= 20) aeo += 15;
    if ((form.keyTakeaways?.length ?? 0) >= 3) aeo += 15;
    else if ((form.keyTakeaways?.length ?? 0) > 0) aeo += 8;
    const faqCount = (form.faqs?.length ?? 0) || (form.aeoQuickAnswers?.length ?? 0);
    if (faqCount >= 2) aeo += 15;
    else if (faqCount >= 1) aeo += 8;
    if ((form.voiceQueries?.length ?? 0) >= 2) aeo += 10;
    aeo = Math.min(100, aeo);

    let geo = 20;
    if ((form.geoSummary || "").trim().length >= 40) geo += 25;
    else if ((form.geoSummary || "").trim().length > 0) geo += 12;
    if ((form.geoEntityTags?.length ?? 0) >= 3) geo += 20;
    else if ((form.geoEntityTags?.length ?? 0) > 0) geo += 10;
    if ((form.geoTargetRegion || "").trim().length > 0) geo += 15;
    if ((form.citations?.length ?? 0) >= 1) geo += 10;
    if (form.conductedBy || form.officialWebsite) geo += 10;
    geo = Math.min(100, geo);

    return {
      seo,
      aeo,
      geo,
      overall: Math.round((seo + aeo + geo) / 3),
    };
  }, [form]);

  const handleAutoGenerateSeoAeoGeo = () => {
    const name = form.examName.trim() || "Entrance Exam";
    const year = form.examDate ? new Date(form.examDate).getFullYear() : new Date().getFullYear();
    const stateObj = statesList.find((s) => s.id === form.stateId);
    const scope = stateObj
      ? `${stateObj.name} State Level`
      : form.level === "CENTRAL"
        ? "Central Level"
        : form.level === "PRIVATE"
          ? "University Level"
          : "Central / National Level";
    const conducting = form.conductedBy?.trim() || "Authorized Exam Authority";
    const catLabel = labelFmt(form.category);
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");

    const generatedFaqs = [
      {
        question: `Who conducts ${name}?`,
        answer: `${name} is conducted by ${conducting} as a ${scope.toLowerCase()} ${catLabel.toLowerCase()} entrance exam.`,
      },
      {
        question: `What is the eligibility criteria for ${name}?`,
        answer: form.eligibility?.trim() || `Candidates meeting ${form.qualification || "10+2 or equivalent"} norms are eligible for ${name}.`,
      },
      {
        question: `What is the mode and duration of ${name}?`,
        answer: `${name} is held in ${form.examMode || "ONLINE"} mode${form.duration ? ` for ${form.duration}` : ""}${form.totalMarks ? ` with ${form.totalMarks} total marks` : ""}.`,
      },
    ];

    setForm((prev) => ({
      ...prev,
      seoTitle: `${name} ${year}: Exam Date, Eligibility, Syllabus & Pattern`.slice(0, 68),
      seoDescription: `Complete ${name} ${year} (${scope}) guide by ${conducting}. Check exam dates, eligibility, fee, syllabus, pattern & top colleges.`.slice(0, 160),
      seoKeywords: [
        name,
        `${name} ${year}`,
        `${name} eligibility`,
        `${name} syllabus`,
        `${catLabel.toLowerCase()} entrance exam`,
        stateObj ? `${stateObj.name} entrance exam` : "all india entrance exam",
      ],
      canonicalUrl: prev.canonicalUrl || `https://swayam-admission.vercel.app/exams/${slug}`,
      metaRobots: prev.metaRobots || "index, follow",
      ogTitle: `${name} ${year} | Dates, Syllabus, Eligibility & Colleges`,
      ogDescription: `Verified schedule, exam pattern, eligibility and top accepting colleges for ${name}.`,
      aiSummary: `${name} is a ${scope.toLowerCase()} ${catLabel.toLowerCase()} entrance examination conducted by ${conducting} in ${form.examMode || "ONLINE"} mode. ${form.eligibility ? `Eligibility: ${form.eligibility}.` : ""} ${form.totalMarks ? `Total Marks: ${form.totalMarks}.` : ""}`.trim(),
      tldr: `${name} (${scope}) by ${conducting} | ${form.examMode || "ONLINE"} | ${form.totalMarks ? `${form.totalMarks} Marks` : "Standard Pattern"} | Fee: ${form.applicationFee ? `₹${form.applicationFee}` : "Check Portal"}.`,
      keyTakeaways: [
        `Conducting Authority: ${conducting}`,
        `Exam Scope: ${scope}`,
        `Category & Mode: ${catLabel} (${form.examMode || "ONLINE"})`,
        form.eligibility ? `Eligibility: ${form.eligibility}` : `Qualification: ${form.qualification || "10+2 / Graduate"}`,
      ],
      faqs: prev.faqs && prev.faqs.length > 0 ? prev.faqs : generatedFaqs,
      aeoQuickAnswers: prev.aeoQuickAnswers && prev.aeoQuickAnswers.length > 0 ? prev.aeoQuickAnswers : generatedFaqs,
      voiceQueries: [
        `When is ${name} ${year} exam date?`,
        `Who conducts ${name}?`,
        `What is the eligibility for ${name}?`,
      ],
      geoSummary: `${name} is an official ${scope.toLowerCase()} ${catLabel.toLowerCase()} entrance exam overseen by ${conducting} in ${stateObj ? `${stateObj.name}, India` : "All India"}.`,
      geoEntityTags: [name, conducting, catLabel, stateObj ? stateObj.name : "All India", "Swayam Admission"],
      geoTargetRegion: stateObj ? `${stateObj.name}, India` : "All India (Central / National)",
      citations: [
        form.officialWebsite || "",
        `${conducting} Official Notification`,
      ].filter(Boolean),
    }));
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    setErrors((prev) => ({ ...prev, [name]: "" }));
    if (type === "checkbox") {
      setForm((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else if (type === "number") {
      setForm((prev) => ({ ...prev, [name]: value === "" ? undefined : Number(value) }));
    } else if (name === "level") {
      const clearState = value === "CENTRAL" || value === "NATIONAL";
      setForm((prev) => ({
        ...prev,
        level: value,
        stateId: clearState ? "" : prev.stateId,
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const addSyllabusItem = () => {
    const item = syllabusInput.trim();
    if (!item) return;
    setForm((prev) => ({ ...prev, syllabus: [...(prev.syllabus ?? []), item] }));
    setSyllabusInput("");
  };

  const removeSyllabusItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      syllabus: (prev.syllabus ?? []).filter((_, i) => i !== idx),
    }));
  };

  const addTakeawayItem = () => {
    const item = takeawayInput.trim();
    if (!item) return;
    setForm((prev) => ({ ...prev, keyTakeaways: [...(prev.keyTakeaways ?? []), item] }));
    setTakeawayInput("");
  };

  const addFaqItem = () => {
    if (!faqQ.trim() || !faqA.trim()) return;
    const item = { question: faqQ.trim(), answer: faqA.trim() };
    setForm((prev) => ({
      ...prev,
      faqs: [...(prev.faqs ?? []), item],
      aeoQuickAnswers: [...(prev.aeoQuickAnswers ?? []), item],
    }));
    setFaqQ("");
    setFaqA("");
  };

  const toggleCourseSelection = (courseId: string) => {
    setForm((prev) => {
      const current = prev.courseIds ?? [];
      const updated = current.includes(courseId)
        ? current.filter((id) => id !== courseId)
        : [...current, courseId];
      return { ...prev, courseIds: updated };
    });
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.examName || !form.examName.trim()) errs.examName = "Exam name is required";
    if (!form.category) errs.category = "Category is required";
    if (!form.level) errs.level = "Exam level is required";
    if (form.level === "STATE" && !form.stateId) {
      errs.stateId = "Please select a State for a State-level exam";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setTab("basic");
      return false;
    }
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      ...form,
      aeoQuickAnswers: form.faqs?.length ? form.faqs : form.aeoQuickAnswers,
    });
  };

  if (!isOpen) return null;

  const inputCls = (field?: string) =>
    `w-full h-9 px-3 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-all ${
      field && errors[field]
        ? "border-red-400 focus:ring-red-200"
        : "border-[#E2E8F0] focus:ring-[#4A7B5B]/20 focus:border-[#4A7B5B]"
    } bg-white`;

  const textareaCls = `w-full px-3 py-2 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#4A7B5B]/20 focus:border-[#4A7B5B] transition-all resize-none bg-white`;

  const selectCls = `w-full h-9 px-3 rounded-xl border border-[#E2E8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#4A7B5B]/20 focus:border-[#4A7B5B] transition-all bg-white appearance-none cursor-pointer`;

  const filteredCourses = allCourses.filter((c) => {
    const courseName = (c?.name ?? "").toLowerCase();
    const collegeName = (c?.college?.name ?? "").toLowerCase();
    const query = courseSearch.toLowerCase();
    return courseName.includes(query) || collegeName.includes(query);
  });

  const apiErrorMsg =
    (mutation.error as any)?.response?.data?.message ||
    (mutation.error as any)?.message ||
    "Save failed. Please check inputs.";

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden"
          style={{ maxHeight: "90vh" }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 py-4 border-b border-[#F1F5F9] shrink-0"
            style={{ background: "linear-gradient(135deg, #4A7B5B 0%, #3B664A 100%)" }}
          >
            <div>
              <h2 className="text-lg font-semibold text-white">
                {exam ? "Edit Entrance Exam" : "Add Entrance Exam"}
              </h2>
              <p className="text-white/70 text-xs mt-0.5">
                {exam ? "Update exam schedule, pattern & SEO/AEO/GEO" : "Configure Central or State level exam (Duplicates automatically blocked)"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-[#F1F5F9] bg-[#F8FAFC] shrink-0 overflow-x-auto">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  tab === id
                    ? "border-[#4A7B5B] text-[#4A7B5B] bg-white"
                    : "border-transparent text-[#94A3B8] hover:text-[#475569]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-5">

              {/* ── Tab: Basic ─────────────────────────────────────────── */}
              {tab === "basic" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">
                      Exam Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="examName"
                      value={form.examName}
                      onChange={handleChange}
                      placeholder="e.g. JEE Main, NEET UG, BCECE, MHT CET"
                      className={inputCls("examName")}
                    />
                    {errors.examName && (
                      <p className="text-red-500 text-xs mt-1">{errors.examName}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Conducted By</label>
                      <input
                        name="conductedBy"
                        value={form.conductedBy}
                        onChange={handleChange}
                        placeholder="e.g. National Testing Agency (NTA)"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Official Website</label>
                      <input
                        name="officialWebsite"
                        value={form.officialWebsite}
                        onChange={handleChange}
                        placeholder="e.g. https://jeemain.nta.nic.in"
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Category</label>
                      <div className="relative">
                        <select name="category" value={form.category} onChange={handleChange} className={selectCls}>
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>{labelFmt(c)}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Exam Level</label>
                      <div className="relative">
                        <select name="level" value={form.level} onChange={handleChange} className={selectCls}>
                          {LEVELS.map((l) => (
                            <option key={l.value} value={l.value}>{l.label}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Exam Mode</label>
                      <div className="relative">
                        <select name="examMode" value={form.examMode} onChange={handleChange} className={selectCls}>
                          {MODES.map((m) => (
                            <option key={m} value={m}>{labelFmt(m)}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">
                        Assigned State (State Tab Sync)
                      </label>
                      <div className="relative">
                        <select
                          name="stateId"
                          value={form.stateId || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setErrors((prev) => ({ ...prev, stateId: "" }));
                            setForm((prev) => ({
                              ...prev,
                              stateId: val,
                              level: val
                                ? "STATE"
                                : prev.level === "STATE"
                                  ? "CENTRAL"
                                  : prev.level,
                            }));
                          }}
                          className={selectCls}
                        >
                          <option value="">Central / National / All India (No State)</option>
                          {statesList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.code})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                      {errors.stateId ? (
                        <p className="text-red-500 text-xs mt-1">{errors.stateId}</p>
                      ) : (
                        <p className="text-[11px] text-[#94A3B8] mt-1">
                          Selecting a State marks this exam as State Level & syncs it to that State&apos;s Exam tab.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Status</label>
                      <div className="relative">
                        <select name="status" value={form.status} onChange={handleChange} className={selectCls}>
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{labelFmt(s)}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>

                      <div className="flex items-center gap-3 pt-3">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            name="featured"
                            checked={Boolean(form.featured)}
                            onChange={handleChange}
                            className="sr-only peer"
                          />
                          <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:bg-[#4A7B5B] peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                          <span className="ml-2 text-xs font-medium text-[#374151]">Featured Exam</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Description & Overview</label>
                    <textarea
                      name="description"
                      value={form.description || ""}
                      onChange={handleChange}
                      rows={3}
                      placeholder="Comprehensive overview of this entrance exam, conducting body, syllabus, and eligibility highlights..."
                      className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#4A7B5B] placeholder:text-[#94A3B8]"
                    />
                  </div>
                </>
              )}

              {/* ── Tab: Schedule ──────────────────────────────────────── */}
              {tab === "schedule" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Application Start Date</label>
                      <input
                        type="date"
                        name="applicationStart"
                        value={form.applicationStart}
                        onChange={handleChange}
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Application Deadline</label>
                      <input
                        type="date"
                        name="applicationEnd"
                        value={form.applicationEnd}
                        onChange={handleChange}
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Exam Date</label>
                      <input
                        type="date"
                        name="examDate"
                        value={form.examDate}
                        onChange={handleChange}
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Result Date</label>
                      <input
                        type="date"
                        name="resultDate"
                        value={form.resultDate}
                        onChange={handleChange}
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Counselling Start</label>
                      <input
                        type="date"
                        name="counsellingDate"
                        value={form.counsellingDate}
                        onChange={handleChange}
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Exam Duration</label>
                    <input
                      name="duration"
                      value={form.duration}
                      onChange={handleChange}
                      placeholder="e.g. 3 Hours (180 Minutes)"
                      className={inputCls()}
                    />
                  </div>
                </>
              )}

              {/* ── Tab: Eligibility & Fees ────────────────────────────── */}
              {tab === "eligibility" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Eligibility Summary</label>
                    <textarea
                      name="eligibility"
                      value={form.eligibility}
                      onChange={handleChange}
                      rows={3}
                      placeholder="e.g. Must have passed 10+2 with PCM minimum 75% marks..."
                      className={textareaCls}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Minimum Qualification</label>
                      <input
                        name="qualification"
                        value={form.qualification}
                        onChange={handleChange}
                        placeholder="e.g. 10+2 / Diploma"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Age Limit</label>
                      <input
                        name="ageLimit"
                        value={form.ageLimit}
                        onChange={handleChange}
                        placeholder="e.g. 17-25 Years"
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">
                      <IndianRupee className="inline w-3 h-3 mr-0.5" />Application Fee (₹)
                    </label>
                    <input
                      name="applicationFee"
                      type="number"
                      value={form.applicationFee ?? ""}
                      onChange={handleChange}
                      placeholder="e.g. 1000"
                      min={0}
                      className={inputCls()}
                    />
                  </div>
                </>
              )}

              {/* ── Tab: Pattern & Syllabus ────────────────────────────── */}
              {tab === "pattern" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Exam Pattern</label>
                      <input
                        name="pattern"
                        value={form.pattern}
                        onChange={handleChange}
                        placeholder="e.g. MCQ based (Physics, Chemistry, Maths)"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Total Marks</label>
                      <input
                        name="totalMarks"
                        type="number"
                        value={form.totalMarks ?? ""}
                        onChange={handleChange}
                        placeholder="e.g. 300"
                        min={0}
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  {/* Syllabus tags */}
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Syllabus Topics</label>
                    <div className="flex gap-2 mb-2">
                      <input
                        value={syllabusInput}
                        onChange={(e) => setSyllabusInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") { e.preventDefault(); addSyllabusItem(); }
                        }}
                        placeholder="Add topic (e.g. Thermodynamics) and press Enter..."
                        className={inputCls() + " flex-1"}
                      />
                      <button
                        type="button"
                        onClick={addSyllabusItem}
                        className="h-9 px-3 rounded-xl text-white text-sm font-medium flex items-center gap-1"
                        style={{ background: "#4A7B5B" }}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    {(form.syllabus ?? []).length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {(form.syllabus ?? []).map((item, i) => (
                          <span
                            key={i}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                            style={{ background: "#E8F3EC", color: "#4A7B5B" }}
                          >
                            {item}
                            <button
                              type="button"
                              onClick={() => removeSyllabusItem(i)}
                              className="ml-0.5 text-[#4A7B5B]/60 hover:text-red-500"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Preparation Tips</label>
                    <textarea
                      name="preparationTips"
                      value={form.preparationTips}
                      onChange={handleChange}
                      rows={3}
                      placeholder="Tips and strategies for candidates..."
                      className={textareaCls}
                    />
                  </div>
                </>
              )}

              {/* ── Tab: Courses ────────────────────────────────────────── */}
              {tab === "courses" && (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-medium text-[#374151]">
                        Select Accepted Courses ({(form.courseIds ?? []).length} selected)
                      </label>
                    </div>
                    <div className="relative mb-3">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                      <input
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        placeholder="Search courses or colleges..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E2E8F0] text-xs bg-white focus:outline-none focus:border-[#4A7B5B]"
                      />
                    </div>

                    <div className="border border-[#E2E8F0] rounded-xl max-h-60 overflow-y-auto divide-y divide-[#F1F5F9]">
                      {filteredCourses.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#94A3B8]">No courses found</div>
                      ) : (
                        filteredCourses.map((c) => {
                          const isSelected = (form.courseIds ?? []).includes(c.id);
                          return (
                            <div
                              key={c.id}
                              onClick={() => toggleCourseSelection(c.id)}
                              className={`p-3 flex items-center justify-between cursor-pointer hover:bg-[#F8FAFC] transition-colors ${
                                isSelected ? "bg-[#E8F3EC]/50" : ""
                              }`}
                            >
                              <div>
                                <div className="text-xs font-semibold text-[#4A7B5B]">{c.name ?? "Unnamed Course"}</div>
                                <div className="text-[11px] text-[#94A3B8]">
                                  {c.college?.name ?? "College N/A"} ({c.college?.city ?? ""}, {c.college?.state ?? ""})
                                </div>
                              </div>
                              <div
                                className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                                  isSelected
                                    ? "bg-[#4A7B5B] border-[#4A7B5B] text-white"
                                    : "border-[#CBD5E1] bg-white"
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* ── Tab: SEO, AEO & GEO ────────────────────────────────── */}
              {tab === "seo" && (
                <div className="space-y-5">
                  {/* Live Score Banner + Auto-Optimize Button */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#E8F3EC] to-emerald-50 border border-[#4A7B5B]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      {[
                        { label: "SEO", val: liveScores.seo },
                        { label: "AEO", val: liveScores.aeo },
                        { label: "GEO", val: liveScores.geo },
                        { label: "Overall", val: liveScores.overall },
                      ].map((s) => (
                        <div key={s.label} className="bg-white px-3 py-1.5 rounded-xl border border-[#E2E8F0] text-center">
                          <div className="text-sm font-extrabold text-[#4A7B5B]">{s.val}/100</div>
                          <div className="text-[10px] text-[#64748B] font-semibold">{s.label}</div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleAutoGenerateSeoAeoGeo}
                      className="h-9 px-3.5 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-xs"
                      style={{ background: "#4A7B5B" }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Auto-Generate High-Level SEO, AEO & GEO
                    </button>
                  </div>

                  {/* 1. Traditional & Technical SEO */}
                  <div className="p-4 rounded-xl border border-[#E2E8F0] space-y-3 bg-[#F8FAFC]/50">
                    <h4 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wide flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" /> 1. Technical & Search SEO
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">
                          Meta Title ({(form.seoTitle || "").length}/65)
                        </label>
                        <input
                          name="seoTitle"
                          value={form.seoTitle || ""}
                          onChange={handleChange}
                          placeholder="e.g. JEE Main 2027 - Exam Dates, Syllabus, Cutoff"
                          className={inputCls()}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">Meta Robots</label>
                        <select
                          name="metaRobots"
                          value={form.metaRobots || "index, follow"}
                          onChange={handleChange}
                          className={selectCls}
                        >
                          <option value="index, follow">index, follow (Recommended)</option>
                          <option value="noindex, follow">noindex, follow</option>
                          <option value="index, nofollow">index, nofollow</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Meta Description ({(form.seoDescription || "").length}/160)
                      </label>
                      <textarea
                        name="seoDescription"
                        value={form.seoDescription || ""}
                        onChange={handleChange}
                        rows={2}
                        placeholder="Compelling search snippet description (120-160 characters)..."
                        className={textareaCls}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">
                          Target Keywords (Comma Separated)
                        </label>
                        <input
                          value={(form.seoKeywords ?? []).join(", ")}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              seoKeywords: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                            }))
                          }
                          placeholder="JEE Main 2027, NTA JEE syllabus, BTech entrance"
                          className={inputCls()}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">Canonical URL</label>
                        <input
                          name="canonicalUrl"
                          value={form.canonicalUrl || ""}
                          onChange={handleChange}
                          placeholder="https://swayam-admission.vercel.app/exams/..."
                          className={inputCls()}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">Open Graph Title (Social)</label>
                        <input
                          name="ogTitle"
                          value={form.ogTitle || ""}
                          onChange={handleChange}
                          placeholder="Social share title"
                          className={inputCls()}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">Open Graph Description</label>
                        <input
                          name="ogDescription"
                          value={form.ogDescription || ""}
                          onChange={handleChange}
                          placeholder="Social share description"
                          className={inputCls()}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. AEO (Answer Engine Optimization) */}
                  <div className="p-4 rounded-xl border border-amber-200 space-y-3 bg-amber-50/30">
                    <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wide flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> 2. AEO (Answer Engine & Featured Snippet Optimization)
                    </h4>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        AI Direct Answer / Featured Snippet Summary (40-60 words)
                      </label>
                      <textarea
                        name="aiSummary"
                        value={form.aiSummary || ""}
                        onChange={handleChange}
                        rows={2}
                        placeholder="Direct, factual answer optimized for Google Featured Snippets & Voice Search..."
                        className={textareaCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">One-Line TL;DR</label>
                      <input
                        name="tldr"
                        value={form.tldr || ""}
                        onChange={handleChange}
                        placeholder="e.g. Central CBT exam by NTA | 300 Marks | 3 Hours | Gateway to NITs & IIITs"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">Key Takeaways (Bullet Facts)</label>
                      <div className="flex gap-2 mb-2">
                        <input
                          value={takeawayInput}
                          onChange={(e) => setTakeawayInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") { e.preventDefault(); addTakeawayItem(); }
                          }}
                          placeholder="Add takeaway fact and press +..."
                          className={inputCls() + " flex-1"}
                        />
                        <button
                          type="button"
                          onClick={addTakeawayItem}
                          className="h-9 px-3 rounded-xl text-white text-xs font-medium"
                          style={{ background: "#4A7B5B" }}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      {(form.keyTakeaways ?? []).length > 0 && (
                        <div className="space-y-1">
                          {(form.keyTakeaways ?? []).map((t, idx) => (
                            <div key={idx} className="flex items-center justify-between px-2.5 py-1 bg-white rounded-lg border border-amber-100 text-xs">
                              <span>• {t}</span>
                              <button
                                type="button"
                                onClick={() => setForm((p) => ({ ...p, keyTakeaways: (p.keyTakeaways ?? []).filter((_, i) => i !== idx) }))}
                                className="text-red-500 ml-2"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Voice / People-Also-Ask Queries (| Separated)
                      </label>
                      <input
                        value={(form.voiceQueries ?? []).join(" | ")}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            voiceQueries: e.target.value.split("|").map((s) => s.trim()).filter(Boolean),
                          }))
                        }
                        placeholder="When is JEE Main 2027? | Who conducts JEE Main?"
                        className={inputCls()}
                      />
                    </div>
                    {/* Structured FAQ / AEO Quick Answers */}
                    <div className="pt-2 border-t border-amber-200/60 space-y-2">
                      <label className="block text-xs font-medium text-[#374151]">
                        Structured AEO Q&amp;As / FAQPage Schema ({(form.faqs ?? []).length})
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={faqQ}
                          onChange={(e) => setFaqQ(e.target.value)}
                          placeholder="Question (e.g. Who conducts this exam?)"
                          className={inputCls()}
                        />
                        <div className="flex gap-2">
                          <input
                            value={faqA}
                            onChange={(e) => setFaqA(e.target.value)}
                            placeholder="Direct Answer..."
                            className={inputCls() + " flex-1"}
                          />
                          <button
                            type="button"
                            onClick={addFaqItem}
                            className="h-9 px-3 rounded-xl text-white text-xs font-medium shrink-0"
                            style={{ background: "#4A7B5B" }}
                          >
                            Add Q&A
                          </button>
                        </div>
                      </div>
                      {(form.faqs ?? []).map((f: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-white rounded-lg border border-amber-100 text-xs flex justify-between gap-2">
                          <div>
                            <div className="font-semibold text-[#1E293B]">{f.question || f.q}</div>
                            <div className="text-[#64748B]">{f.answer || f.a}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                faqs: (p.faqs ?? []).filter((_: any, i: number) => i !== idx),
                              }))
                            }
                            className="text-red-500 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. GEO (Generative Engine Optimization) */}
                  <div className="p-4 rounded-xl border border-blue-200 space-y-3 bg-blue-50/30">
                    <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wide flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> 3. GEO (Generative Engine & AI Citation Optimization)
                    </h4>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        GEO Citation-Ready Summary (For ChatGPT, Gemini & Perplexity)
                      </label>
                      <textarea
                        name="geoSummary"
                        value={form.geoSummary || ""}
                        onChange={handleChange}
                        rows={2}
                        placeholder="Authoritative factual summary citing conducting body, scope, and key figures..."
                        className={textareaCls}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">
                          Knowledge Graph Entity Tags (Comma Separated)
                        </label>
                        <input
                          value={(form.geoEntityTags ?? []).join(", ")}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              geoEntityTags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                            }))
                          }
                          placeholder="NTA, NITs, IIITs, B.Tech, All India"
                          className={inputCls()}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">Target Geographic Region</label>
                        <input
                          name="geoTargetRegion"
                          value={form.geoTargetRegion || ""}
                          onChange={handleChange}
                          placeholder="e.g. All India (Central) or Bihar, Eastern India"
                          className={inputCls()}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Authoritative Citation Sources (| Separated)
                      </label>
                      <input
                        value={(form.citations ?? []).join(" | ")}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            citations: e.target.value.split("|").map((s) => s.trim()).filter(Boolean),
                          }))
                        }
                        placeholder="https://jeemain.nta.nic.in | NTA Official Bulletin"
                        className={inputCls()}
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#F1F5F9] bg-[#F8FAFC] shrink-0 gap-3">
              <div className="flex gap-2">
                {TABS.map(({ id }, i) => (
                  <div
                    key={id}
                    className="w-2 h-2 rounded-full transition-colors cursor-pointer"
                    style={{ background: tab === id ? "#4A7B5B" : "#CBD5E1" }}
                    onClick={() => setTab(TABS[i].id)}
                  />
                ))}
              </div>

              {mutation.isError && (
                <span className="text-red-600 text-xs font-medium truncate max-w-sm">
                  {Array.isArray(apiErrorMsg) ? apiErrorMsg.join(", ") : apiErrorMsg}
                </span>
              )}

              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-xl border border-[#E2E8F0] text-sm text-[#475569] hover:bg-[#F1F5F9] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="h-9 px-5 rounded-xl text-white text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-60"
                  style={{ background: "#4A7B5B" }}
                >
                  {mutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {exam ? "Save Changes" : "Create Exam"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
