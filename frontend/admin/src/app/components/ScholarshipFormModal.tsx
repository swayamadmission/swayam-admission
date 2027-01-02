import React, { useState, useEffect, useMemo } from "react";
import {
  X, Save, Loader2, Calendar, BookOpen, GraduationCap, IndianRupee,
  Globe, ChevronDown, Plus, FileText, Sparkles, MapPin, Trash2
} from "lucide-react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { scholarshipsApi, type Scholarship, type CreateScholarshipPayload } from "../../api/scholarships.api";
import { organizationApi, StateItem } from "../../api/organization.api";
import { isDuplicateScholarshipScopeClient } from "../../utils/scholarshipBulkClient";

interface ScholarshipFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  scholarship?: Scholarship | null;
}

type Tab = "basic" | "eligibility" | "amount" | "dates" | "documents" | "seo";

const CATEGORIES = ["Central", "State", "Private", "Corporate", "NGO", "University"];
const TYPES = ["Merit Based", "Merit-cum-Means", "Need Based", "Minority", "Sports", "Special Ability", "Women / Girl Child", "General"];
const GENDERS = ["ALL", "MALE", "FEMALE", "OTHER"];
const STATUSES = ["PUBLISHED", "DRAFT", "ARCHIVED"];

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "basic", label: "Basic Info", icon: BookOpen },
  { id: "eligibility", label: "Eligibility", icon: GraduationCap },
  { id: "amount", label: "Grant & Fees", icon: IndianRupee },
  { id: "dates", label: "Important Dates", icon: Calendar },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "seo", label: "SEO, AEO & GEO", icon: Globe },
];

const labelFmt = (s?: string) =>
  (s ?? "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function ScholarshipFormModal({ isOpen, onClose, scholarship }: ScholarshipFormModalProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("basic");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [docInput, setDocInput] = useState("");
  const [takeawayInput, setTakeawayInput] = useState("");
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  const [form, setForm] = useState<CreateScholarshipPayload>({
    scholarshipName: "",
    provider: "",
    description: "",
    scholarshipType: "Merit Based",
    category: "Central",
    gender: "ALL",
    state: "All India",
    stateId: "",
    country: "India",
    incomeLimit: undefined,
    requiredMarks: undefined,
    eligibility: "",
    amount: undefined,
    currency: "INR",
    percentage: undefined,
    applicationMode: "ONLINE",
    applicationStart: "",
    applicationEnd: "",
    renewalRequired: false,
    requiredDocuments: [],
    officialWebsite: "",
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
    featured: false,
    status: "PUBLISHED",
  });

  const { data: statesRes } = useQuery({
    queryKey: ["geography_states"],
    queryFn: () => organizationApi.getStates(),
    enabled: isOpen,
  });
  const statesList: StateItem[] = Array.isArray(statesRes) ? statesRes : (statesRes as any)?.data || [];

  useEffect(() => {
    if (!isOpen) return;
    setTab("basic");
    setErrors({});
    setDocInput("");
    setTakeawayInput("");
    setFaqQ("");
    setFaqA("");

    if (scholarship) {
      const normalizedFaqs = Array.isArray(scholarship.faqs)
        ? scholarship.faqs
            .map((f: any) => ({
              question: f.question || f.q || "",
              answer: f.answer || f.a || "",
            }))
            .filter((f: any) => f.question && f.answer)
        : [];
      setForm({
        scholarshipName: scholarship.scholarshipName ?? "",
        provider: scholarship.provider ?? "",
        description: scholarship.description ?? "",
        scholarshipType: scholarship.scholarshipType || "Merit Based",
        category: scholarship.category || "Central",
        gender: scholarship.gender || "ALL",
        state: scholarship.stateRelation?.name || scholarship.state || "All India",
        stateId: scholarship.stateId ?? "",
        country: scholarship.country ?? "India",
        incomeLimit: scholarship.incomeLimit ?? undefined,
        requiredMarks: scholarship.requiredMarks ?? undefined,
        eligibility: scholarship.eligibility ?? "",
        amount: scholarship.amount ?? undefined,
        currency: scholarship.currency ?? "INR",
        percentage: scholarship.percentage ?? undefined,
        applicationMode: scholarship.applicationMode ?? "ONLINE",
        applicationStart: scholarship.applicationStart ? String(scholarship.applicationStart).split("T")[0] : "",
        applicationEnd: scholarship.applicationEnd ? String(scholarship.applicationEnd).split("T")[0] : "",
        renewalRequired: Boolean(scholarship.renewalRequired),
        requiredDocuments: Array.isArray(scholarship.requiredDocuments) ? scholarship.requiredDocuments : [],
        officialWebsite: scholarship.officialWebsite ?? "",
        faqs: normalizedFaqs,
        seoTitle: scholarship.seoTitle ?? "",
        seoDescription: scholarship.seoDescription ?? "",
        seoKeywords: Array.isArray(scholarship.seoKeywords) ? scholarship.seoKeywords : [],
        canonicalUrl: scholarship.canonicalUrl ?? "",
        metaRobots: scholarship.metaRobots ?? "index, follow",
        ogTitle: scholarship.ogTitle ?? "",
        ogDescription: scholarship.ogDescription ?? "",
        ogImage: scholarship.ogImage ?? "",
        twitterCard: scholarship.twitterCard ?? "summary_large_image",
        sitemapInclusion: scholarship.sitemapInclusion ?? true,
        aiSummary: scholarship.aiSummary ?? "",
        tldr: scholarship.tldr ?? "",
        keyTakeaways: Array.isArray(scholarship.keyTakeaways) ? scholarship.keyTakeaways : [],
        aeoQuickAnswers: Array.isArray(scholarship.aeoQuickAnswers) ? scholarship.aeoQuickAnswers : normalizedFaqs,
        voiceQueries: Array.isArray(scholarship.voiceQueries) ? scholarship.voiceQueries : [],
        geoSummary: scholarship.geoSummary ?? "",
        geoEntityTags: Array.isArray(scholarship.geoEntityTags) ? scholarship.geoEntityTags : [],
        geoTargetRegion: scholarship.geoTargetRegion ?? "",
        citations: Array.isArray(scholarship.citations) ? scholarship.citations : [],
        autoOptimizeSeo: true,
        featured: Boolean(scholarship.featured),
        status: scholarship.status ?? "PUBLISHED",
      });
    } else {
      setForm({
        scholarshipName: "",
        provider: "",
        description: "",
        scholarshipType: "Merit Based",
        category: "Central",
        gender: "ALL",
        state: "All India",
        stateId: "",
        country: "India",
        incomeLimit: undefined,
        requiredMarks: undefined,
        eligibility: "",
        amount: undefined,
        currency: "INR",
        percentage: undefined,
        applicationMode: "ONLINE",
        applicationStart: "",
        applicationEnd: "",
        renewalRequired: false,
        requiredDocuments: [],
        officialWebsite: "",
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
        featured: false,
        status: "PUBLISHED",
      });
    }
  }, [scholarship, isOpen]);

  const mutation = useMutation({
    mutationFn: async (data: CreateScholarshipPayload) => {
      if (scholarship?.id) return scholarshipsApi.update(scholarship.id, data);
      const existingRes = await scholarshipsApi
        .findAll({ q: data.scholarshipName, limit: 100 })
        .catch(() => null);
      const existingList = existingRes?.data?.data ?? [];
      const dup = existingList.find((ex) =>
        isDuplicateScholarshipScopeClient(
          { scholarshipName: data.scholarshipName, stateId: data.stateId || null, state: data.state || null },
          { scholarshipName: ex.scholarshipName, stateId: ex.stateId || null, state: ex.state || null },
        ),
      );
      if (dup) {
        throw new Error(
          `Scholarship "${dup.scholarshipName}" already exists. Duplicate scholarships are not allowed.`,
        );
      }
      return scholarshipsApi.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_scholarships"] });
      queryClient.invalidateQueries({ queryKey: ["admin_scholarships_stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin_dashboard_metrics"] });
      if (scholarship?.id) {
        queryClient.invalidateQueries({ queryKey: ["admin_scholarship_detail", scholarship.id] });
      }
      onClose();
    },
  });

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
    if (form.canonicalUrl || form.scholarshipName) seo += 10;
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
    if (form.provider || form.officialWebsite) geo += 10;
    geo = Math.min(100, geo);

    return { seo, aeo, geo, overall: Math.round((seo + aeo + geo) / 3) };
  }, [form]);

  const handleAutoGenerateSeoAeoGeo = () => {
    const name = form.scholarshipName.trim() || "Scholarship";
    const year = form.applicationEnd ? new Date(form.applicationEnd).getFullYear() : new Date().getFullYear();
    const stateObj = statesList.find((s) => s.id === form.stateId);
    const stateLabel = stateObj ? stateObj.name : form.state && form.state !== "All India" ? form.state : null;
    const scope = stateLabel ? `${stateLabel} State` : `${form.category || "Central"} (All India)`;
    const provider = form.provider?.trim() || "Authorized Scholarship Provider";
    const amountText = form.amount ? `₹${form.amount.toLocaleString("en-IN")}` : form.percentage ? `${form.percentage}% Fee Waiver` : "Financial Aid";
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");

    const generatedFaqs = [
      {
        question: `How much scholarship amount is offered under ${name}?`,
        answer: `${name} provides ${amountText}${form.renewalRequired ? " with annual renewal" : ""}.`,
      },
      {
        question: `Who is eligible for ${name}?`,
        answer: form.eligibility?.trim() || `Eligible Indian students meeting ${scope} guidelines${form.incomeLimit ? ` with income below ₹${form.incomeLimit.toLocaleString("en-IN")}` : ""}.`,
      },
      {
        question: `How to apply for ${name}?`,
        answer: `Apply in ${form.applicationMode || "ONLINE"} mode${form.officialWebsite ? ` via ${form.officialWebsite}` : " on the official scholarship portal"}.`,
      },
    ];

    setForm((prev) => ({
      ...prev,
      seoTitle: `${name} ${year}: Amount (${amountText}), Eligibility & Apply`.slice(0, 68),
      seoDescription: `Apply for ${name} ${year} by ${provider}. Award: ${amountText}. Check eligibility, documents, income limit & deadline.`.slice(0, 160),
      seoKeywords: [
        name,
        `${name} ${year}`,
        `${name} eligibility`,
        `${name} last date`,
        stateLabel ? `${stateLabel} scholarship` : "india scholarship",
        provider,
      ],
      canonicalUrl: prev.canonicalUrl || `https://swayam-admission.vercel.app/scholarships/${slug}`,
      metaRobots: prev.metaRobots || "index, follow",
      ogTitle: `${name} ${year} | Amount, Eligibility & Apply Online`,
      ogDescription: `Verified guide for ${name} (${amountText}) by ${provider}.`,
      aiSummary: `${name} is a ${scope.toLowerCase()} ${form.scholarshipType?.toLowerCase() || "merit"} scholarship offered by ${provider} providing ${amountText}. ${form.eligibility ? `Eligibility: ${form.eligibility}.` : ""}`.trim(),
      tldr: `${name} by ${provider} | Award: ${amountText} | Scope: ${scope} | Mode: ${form.applicationMode || "ONLINE"}.`,
      keyTakeaways: [
        `Provider: ${provider}`,
        `Grant Benefit: ${amountText}`,
        `Scope & Category: ${scope}`,
        form.incomeLimit ? `Income Limit: Up to ₹${form.incomeLimit.toLocaleString("en-IN")}/year` : `Eligibility: ${form.eligibility || "Merit / Means Criteria"}`,
      ],
      faqs: prev.faqs && prev.faqs.length > 0 ? prev.faqs : generatedFaqs,
      aeoQuickAnswers: prev.aeoQuickAnswers && prev.aeoQuickAnswers.length > 0 ? prev.aeoQuickAnswers : generatedFaqs,
      voiceQueries: [
        `What is ${name} ${year} last date?`,
        `How much money is given in ${name}?`,
        `Who is eligible for ${name}?`,
      ],
      geoSummary: `${name} is a verified student financial aid program administered by ${provider} in ${stateLabel ? `${stateLabel}, India` : "All India"}, providing ${amountText}.`,
      geoEntityTags: [name, provider, form.category || "Scholarship", stateLabel || "All India", "Swayam Admission"],
      geoTargetRegion: stateLabel ? `${stateLabel}, India` : "All India (Central / National)",
      citations: [form.officialWebsite || "", `${provider} Official Guidelines`].filter(Boolean),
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
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const addDocItem = () => {
    const item = docInput.trim();
    if (!item) return;
    setForm((prev) => ({
      ...prev,
      requiredDocuments: [...(prev.requiredDocuments ?? []), item],
    }));
    setDocInput("");
  };

  const removeDocItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      requiredDocuments: (prev.requiredDocuments ?? []).filter((_, i) => i !== idx),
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

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.scholarshipName || !form.scholarshipName.trim()) {
      errs.scholarshipName = "Scholarship name is required";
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

  const apiErrorMsg =
    (mutation.error as any)?.response?.data?.message ||
    (mutation.error as any)?.message ||
    "Save failed. Please check inputs.";

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={onClose} />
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
                {scholarship ? "Edit Scholarship" : "Add Scholarship"}
              </h2>
              <p className="text-white/70 text-xs mt-0.5">
                {scholarship ? "Update scholarship details & SEO/AEO/GEO" : "Configure Central or State scholarship (Duplicates blocked)"}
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
                      Scholarship Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="scholarshipName"
                      value={form.scholarshipName}
                      onChange={handleChange}
                      placeholder="e.g. NSP Central Sector Scheme, Bihar Post Matric Scholarship"
                      className={inputCls("scholarshipName")}
                    />
                    {errors.scholarshipName && (
                      <p className="text-red-500 text-xs mt-1">{errors.scholarshipName}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Provider / Ministry / Organization</label>
                      <input
                        name="provider"
                        value={form.provider}
                        onChange={handleChange}
                        placeholder="e.g. Ministry of Education, Govt. of India"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Assigned State (All India / State Sync)</label>
                      <div className="relative">
                        <select
                          name="stateId"
                          value={form.stateId || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            const st = statesList.find((s) => s.id === val);
                            setForm((prev) => ({
                              ...prev,
                              stateId: val,
                              state: st ? st.name : "All India",
                              category: st ? "State" : prev.category === "State" ? "Central" : prev.category,
                            }));
                          }}
                          className={selectCls}
                        >
                          <option value="">All India / Central (No State)</option>
                          {statesList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.code})
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Category</label>
                      <div className="relative">
                        <select name="category" value={form.category} onChange={handleChange} className={selectCls}>
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Type</label>
                      <div className="relative">
                        <select name="scholarshipType" value={form.scholarshipType} onChange={handleChange} className={selectCls}>
                          {TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Gender Eligibility</label>
                      <div className="relative">
                        <select name="gender" value={form.gender} onChange={handleChange} className={selectCls}>
                          {GENDERS.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8] pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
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
                    </div>
                    <div className="flex items-center gap-3 pt-5">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          name="featured"
                          checked={Boolean(form.featured)}
                          onChange={handleChange}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:bg-[#4A7B5B] peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                        <span className="ml-2 text-xs font-medium text-[#374151]">Featured Scholarship</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Description</label>
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows={3}
                      placeholder="Brief overview of the scholarship..."
                      className={textareaCls}
                    />
                  </div>
                </>
              )}

              {/* ── Tab: Eligibility ────────────────────────────────────── */}
              {tab === "eligibility" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] mb-1.5">Eligibility Criteria Summary</label>
                    <textarea
                      name="eligibility"
                      value={form.eligibility}
                      onChange={handleChange}
                      rows={3}
                      placeholder="e.g. Students currently enrolled in 1st year UG degree..."
                      className={textareaCls}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Family Income Limit (₹ / year)</label>
                      <input
                        name="incomeLimit"
                        type="number"
                        value={form.incomeLimit ?? ""}
                        onChange={handleChange}
                        placeholder="e.g. 250000"
                        min={0}
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Min. Required Marks (%)</label>
                      <input
                        name="requiredMarks"
                        type="number"
                        value={form.requiredMarks ?? ""}
                        onChange={handleChange}
                        placeholder="e.g. 60"
                        min={0}
                        max={100}
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        name="renewalRequired"
                        checked={Boolean(form.renewalRequired)}
                        onChange={handleChange}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:bg-[#4A7B5B] peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                      <span className="ml-2 text-xs font-medium text-[#374151]">Annual Renewal Required</span>
                    </label>
                  </div>
                </>
              )}

              {/* ── Tab: Amount ────────────────────────────────────────── */}
              {tab === "amount" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">
                        <IndianRupee className="inline w-3 h-3 mr-0.5" />Scholarship Amount (₹ / year)
                      </label>
                      <input
                        name="amount"
                        type="number"
                        value={form.amount ?? ""}
                        onChange={handleChange}
                        placeholder="e.g. 50000"
                        min={0}
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Tuition Fee Coverage (%)</label>
                      <input
                        name="percentage"
                        type="number"
                        value={form.percentage ?? ""}
                        onChange={handleChange}
                        placeholder="e.g. 100"
                        min={0}
                        max={100}
                        className={inputCls()}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Application Mode</label>
                      <input
                        name="applicationMode"
                        value={form.applicationMode}
                        onChange={handleChange}
                        placeholder="e.g. ONLINE"
                        className={inputCls()}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1.5">Official Website URL</label>
                      <input
                        name="officialWebsite"
                        value={form.officialWebsite}
                        onChange={handleChange}
                        placeholder="e.g. https://scholarships.gov.in"
                        className={inputCls()}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* ── Tab: Dates ─────────────────────────────────────────── */}
              {tab === "dates" && (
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
              )}

              {/* ── Tab: Documents ─────────────────────────────────────── */}
              {tab === "documents" && (
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1.5">Required Documents</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      value={docInput}
                      onChange={(e) => setDocInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); addDocItem(); }
                      }}
                      placeholder="Add document (e.g. Income Certificate) and press Enter..."
                      className={inputCls() + " flex-1"}
                    />
                    <button
                      type="button"
                      onClick={addDocItem}
                      className="h-9 px-3 rounded-xl text-white text-sm font-medium flex items-center gap-1"
                      style={{ background: "#4A7B5B" }}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  {(form.requiredDocuments ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {(form.requiredDocuments ?? []).map((item, i) => (
                        <span
                          key={i}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#E8F3EC] text-[#4A7B5B]"
                        >
                          {item}
                          <button
                            type="button"
                            onClick={() => removeDocItem(i)}
                            className="ml-0.5 text-[#4A7B5B]/60 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: SEO, AEO & GEO ────────────────────────────────── */}
              {tab === "seo" && (
                <div className="space-y-5">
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
                      Auto-Generate High-Level SEO, AEO &amp; GEO
                    </button>
                  </div>

                  {/* 1. SEO */}
                  <div className="p-4 rounded-xl border border-[#E2E8F0] space-y-3 bg-[#F8FAFC]/50">
                    <h4 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wide flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" /> 1. Technical &amp; Search SEO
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
                          placeholder="e.g. NSP Central Sector Scholarship 2026-27: Amount & Apply"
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
                          placeholder="NSP scholarship, post matric scholarship, student grant"
                          className={inputCls()}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#374151] mb-1">Canonical URL</label>
                        <input
                          name="canonicalUrl"
                          value={form.canonicalUrl || ""}
                          onChange={handleChange}
                          placeholder="https://swayam-admission.vercel.app/scholarships/..."
                          className={inputCls()}
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2. AEO */}
                  <div className="p-4 rounded-xl border border-amber-200 space-y-3 bg-amber-50/30">
                    <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wide flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> 2. AEO (Answer Engine &amp; Featured Snippet Optimization)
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
                        placeholder="Direct, factual summary for Google Featured Snippets & Voice Search..."
                        className={textareaCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">One-Line TL;DR</label>
                      <input
                        name="tldr"
                        value={form.tldr || ""}
                        onChange={handleChange}
                        placeholder="e.g. Central Merit Aid | ₹20,000/yr | Income < ₹4.5L | Apply on NSP"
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
                        placeholder="What is the last date? | How much amount is given?"
                        className={inputCls()}
                      />
                    </div>
                    <div className="pt-2 border-t border-amber-200/60 space-y-2">
                      <label className="block text-xs font-medium text-[#374151]">
                        Structured AEO Q&amp;As / FAQPage Schema ({(form.faqs ?? []).length})
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={faqQ}
                          onChange={(e) => setFaqQ(e.target.value)}
                          placeholder="Question (e.g. Who can apply?)"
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
                            Add Q&amp;A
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

                  {/* 3. GEO */}
                  <div className="p-4 rounded-xl border border-blue-200 space-y-3 bg-blue-50/30">
                    <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wide flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> 3. GEO (Generative Engine &amp; AI Citation Optimization)
                    </h4>
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        GEO Citation-Ready Summary (For ChatGPT, Gemini &amp; Perplexity)
                      </label>
                      <textarea
                        name="geoSummary"
                        value={form.geoSummary || ""}
                        onChange={handleChange}
                        rows={2}
                        placeholder="Authoritative factual summary citing ministry/provider, grant amount, and target region..."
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
                          placeholder="NSP, Ministry of Education, DBT, India"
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
                        placeholder="https://scholarships.gov.in | Ministry Official Notification"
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
                  {scholarship ? "Save Changes" : "Create Scholarship"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
