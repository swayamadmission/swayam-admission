import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Briefcase,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  FileText,
  GraduationCap,
  HelpCircle,
  IndianRupee,
  Info,
  Layers,
  MapPin,
  MessageSquare,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  AlertCircle,
  ChevronDown,
  Download,
  ExternalLink,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { coursesApi, CourseAnnualMetric, CourseMasterDetail } from "../../api/courses.api";
import { geographyApi } from "../../api/geography.api";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "curriculum", label: "Curriculum & Skills" },
  { id: "careers", label: "Careers & Roles" },
  { id: "admissions", label: "Eligibility & Exams" },
  { id: "outcomes", label: "Annual Outcomes" },
  { id: "salary", label: "Salary & Packages" },
  { id: "colleges", label: "Recommended Colleges" },
  { id: "fees", label: "Fees & Scholarships" },
  { id: "compare", label: "Compare Courses" },
  { id: "faqs", label: "FAQs & Sources" },
];

const SCOPE_LABELS: Record<string, { label: string; badgeClass: string }> = {
  INDIA: { label: "India-wide Data", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  STATE: { label: "State-level Data", badgeClass: "bg-purple-50 text-purple-700 border-purple-200" },
  INSTITUTION: { label: "College-level Data", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  COMBINED: { label: "Verified Combined Dataset", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
};

function formatCurrency(val?: number | null): string {
  if (typeof val !== "number" || val <= 0) return "Not available / Not yet verified";
  if (val >= 100000) {
    const lakhs = val / 100000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(2)} LPA`;
  }
  return `₹${val.toLocaleString("en-IN")}`;
}

export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [activeTab, setActiveTab] = useState("overview");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [recState, setRecState] = useState("");
  const [recBudgetMax, setRecBudgetMax] = useState("");
  const [recOwnership, setRecOwnership] = useState("");
  const [compareSelection, setCompareSelection] = useState<string[]>([]);

  const { data: states = [] } = useQuery({
    queryKey: ["geography_states"],
    queryFn: () => geographyApi.getStates(),
  });

  const {
    data: course,
    isLoading,
    isError,
  } = useQuery<CourseMasterDetail>({
    queryKey: ["course_master_detail", slug, recState, recBudgetMax, recOwnership],
    queryFn: () =>
      coursesApi.findMasterDetail(slug!, {
        state: recState || undefined,
        budgetMax: recBudgetMax ? Number(recBudgetMax) : undefined,
        ownership: recOwnership || undefined,
      }),
    enabled: !!slug,
  });

  const compareIds = course
    ? [course.id, ...compareSelection.filter((id) => id !== course.id)].slice(0, 4)
    : [];

  const { data: comparedCourses = [] } = useQuery({
    queryKey: ["compare_course_masters", compareIds.join(",")],
    queryFn: () => coursesApi.compareMasters(compareIds),
    enabled: compareIds.length >= 2,
  });

  useEffect(() => {
    if (course?.name) {
      document.title =
        course.seoTitle ||
        `${course.name} — Course Intelligence, Colleges, Placements & Career Scope | Swayam Admission`;
    }
  }, [course]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-44 rounded-3xl bg-white border border-gray-100 animate-pulse" />
        <div className="grid md:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <AlertCircle size={40} className="mx-auto text-gray-300 mb-3" />
        <h1 className="text-xl font-bold text-[#4A7B5B] mb-2">Course Not Found</h1>
        <p className="text-sm text-gray-500 mb-6">
          This course may not be published yet or its URL has changed.
        </p>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4A7B5B] text-white text-sm font-semibold"
        >
          <ArrowLeft size={16} /> Back to All Courses
        </Link>
      </div>
    );
  }

  const metrics = course.annualMetrics || [];
  const enrollmentRows = metrics.filter(
    (m) => m.enrolledStudents !== null || m.graduatesCount !== null
  );
  const employmentRows = metrics.filter(
    (m) => m.eligibleGraduates !== null || m.studentsPlaced !== null || m.placementRate !== null
  );
  const salaryRows = metrics.filter(
    (m) =>
      m.highestPackage !== null ||
      m.averagePackage !== null ||
      m.medianPackage !== null ||
      m.entrySalaryMin !== null
  );

  const feeRangeText =
    typeof course.minFee === "number" && course.minFee > 0
      ? course.maxFee && course.maxFee > course.minFee
        ? `₹${(course.minFee / 100000).toFixed(2)}L – ₹${(course.maxFee / 100000).toFixed(2)}L`
        : `From ₹${(course.minFee / 100000).toFixed(2)}L`
      : "Varies by college / Verify directly";

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    const el = document.getElementById(`section-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleCompareCourse = (targetId: string) => {
    if (compareSelection.includes(targetId)) {
      setCompareSelection(compareSelection.filter((x) => x !== targetId));
    } else if (compareSelection.length < 3) {
      setCompareSelection([...compareSelection, targetId]);
    }
  };

  return (
    <div style={{ backgroundColor: "#F8FAFC", minHeight: "100vh", paddingBottom: "96px" }}>
      {/* Course Intelligence Hero Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A7B5B] hover:underline mb-4"
          >
            <ArrowLeft size={14} /> Back to Canonical Courses Catalog
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                {course.stream && (
                  <span className="px-2.5 py-1 rounded-full bg-[#E8F3EC] text-[#2D5A3D] text-xs font-bold">
                    {course.stream}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#475569] text-xs font-bold">
                  {course.level}
                </span>
                {course.degreeType && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                    Degree: {course.degreeType}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F3EC] border border-[#C2DEC9] text-[#2D5A3D] text-xs font-semibold">
                  <Building2 size={12} /> {course.offeringCount || 0} Published Colleges Offering
                </span>
                {(course.studentCreditCardAvailable || (course.studentCreditCardStates && course.studentCreditCardStates.length > 0)) && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    <CreditCard size={12} className="shrink-0" />
                    Student Credit Card
                    {course.studentCreditCardStates && course.studentCreditCardStates.length > 0
                      ? `: ${course.studentCreditCardStates.slice(0, 3).join(", ")}${course.studentCreditCardStates.length > 3 ? ` +${course.studentCreditCardStates.length - 3}` : ""}`
                      : " Eligible"}
                  </span>
                )}
              </div>

              <h1 style={{ fontSize: "30px", fontWeight: 800, color: "#4A7B5B", lineHeight: 1.2 }}>
                {course.name}
              </h1>

              <p className="text-sm text-[#475569] leading-relaxed">
                {course.shortDescription ||
                  course.overview ||
                  `Explore official curriculum structure, verified career outcomes, eligibility criteria, entrance exams, and colleges offering ${course.name}.`}
              </p>

              {/* Quick Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-gray-100">
                  <div className="text-[11px] text-gray-400">Typical Duration</div>
                  <div className="text-sm font-bold text-[#4A7B5B] mt-0.5">{course.duration}</div>
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-gray-100">
                  <div className="text-[11px] text-gray-400">Study Mode</div>
                  <div className="text-sm font-bold text-[#4A7B5B] mt-0.5">
                    {(course.mode || "FULL_TIME").replace(/_/g, " ")}
                  </div>
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-gray-100">
                  <div className="text-[11px] text-gray-400">College Fee Range</div>
                  <div className="text-sm font-bold text-[#4A7B5B] mt-0.5">{feeRangeText}</div>
                </div>
                <div className="bg-[#F8FAFC] rounded-xl p-3 border border-gray-100">
                  <div className="text-[11px] text-gray-400">Key Entrance</div>
                  <div className="text-sm font-bold text-[#4A7B5B] mt-0.5 truncate">
                    {course.entranceExams?.length
                      ? course.entranceExams.slice(0, 2).join(", ")
                      : "Merit / Institution Exam"}
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Primary Actions */}
            <div className="flex flex-col gap-2.5 lg:w-64 shrink-0">
              <Link
                to={`/courses/${course.slug || course.id}/colleges`}
                className="w-full py-3 px-4 rounded-xl bg-[#4A7B5B] text-white text-sm font-semibold text-center hover:bg-[#3d6b4d] transition flex items-center justify-center gap-2"
              >
                <Building2 size={16} /> Find Offering Colleges ({course.offeringCount || 0})
              </Link>
              <Link
                to={`/apply-now?courseMasterId=${encodeURIComponent(course.id)}&courseName=${encodeURIComponent(course.name)}`}
                className="w-full py-3 px-4 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-sm font-semibold text-center hover:bg-[#d5ebd9] transition"
              >
                Apply Now
              </Link>
              <Link
                to={`/ai-counselor?q=${encodeURIComponent(`Tell me eligibility, career scope and colleges for ${course.name}`)}`}
                className="w-full py-2.5 px-4 rounded-xl border border-[#4A7B5B]/30 text-[#4A7B5B] text-xs font-semibold text-center hover:bg-[#F3F8F5] transition inline-flex items-center justify-center gap-1.5"
              >
                <MessageSquare size={14} /> Ask Ziaf AI Counselor
              </Link>
            </div>
          </div>

          {/* Sticky Section Navigation */}
          <div className="flex gap-2 overflow-x-auto pt-6 pb-1 no-scrollbar">
            {SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === sec.id
                    ? "bg-[#4A7B5B] text-white"
                    : "bg-[#F1F5F9] text-[#475569] hover:bg-[#E8F3EC] hover:text-[#4A7B5B]"
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* 1 & 2: OVERVIEW & ELIGIBILITY */}
        <section id="section-overview" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">Course Overview & Academic Profile</h2>
          </div>

          <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line mb-5">
            {course.overview ||
              course.shortDescription ||
              "Detailed course overview is maintained centrally in the Swayam Admission Course Catalog."}
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
              <div className="text-xs font-semibold text-gray-500 mb-1">Minimum Qualification</div>
              <div className="text-sm font-medium text-gray-800">
                {course.minimumQualification || course.eligibilitySummary || "10+2 / Equivalent per council norms"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
              <div className="text-xs font-semibold text-gray-500 mb-1">Required Subjects</div>
              <div className="text-sm font-medium text-gray-800">
                {course.requiredSubjects?.length
                  ? course.requiredSubjects.join(", ")
                  : course.eligibleStreams?.length
                  ? course.eligibleStreams.join(", ")
                  : "Subject requirements depend on institution/stream"}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
              <div className="text-xs font-semibold text-gray-500 mb-1">Admission Route</div>
              <div className="text-sm font-medium text-gray-800">
                {course.admissionRoute || "Entrance Examination / Centralized Counselling / Merit"}
              </div>
            </div>
          </div>
        </section>

        {/* 3: WHAT WILL YOU LEARN? */}
        {/* Programme Highlights & Rankings (LPU Style) */}
        {((course.highlights && course.highlights.length > 0) ||
          (course.accreditations && course.accreditations.length > 0) ||
          (course.rankingHighlights && course.rankingHighlights.length > 0) ||
          course.programmeType ||
          course.brochureUrl ||
          course.introVideoUrl) && (
          <section className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-gray-900">
                  Programme Highlights, Accreditations &amp; Downloads
                </h2>
                {course.programmeType && (
                  <p className="text-xs font-semibold text-[#4A7B5B] mt-0.5">
                    Programme Format: {course.programmeType}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {course.brochureUrl && (
                  <a
                    href={course.brochureUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4A7B5B] text-white text-xs font-bold hover:bg-[#3d684c] transition"
                  >
                    <Download size={14} /> Download Brochure PDF
                  </a>
                )}
                {course.introVideoUrl && (
                  <a
                    href={course.introVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] text-xs font-bold border border-[#4A7B5B]/20 hover:bg-[#d8ebdf] transition"
                  >
                    <ExternalLink size={14} /> Watch Intro Video
                  </a>
                )}
              </div>
            </div>

            {course.accreditations && course.accreditations.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {course.accreditations.map((acc: string) => (
                  <span
                    key={acc}
                    className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"
                  >
                    {acc}
                  </span>
                ))}
              </div>
            )}

            {course.highlights && course.highlights.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {course.highlights.map((hl: any, i: number) => (
                  <div key={i} className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-sm font-bold text-[#4A7B5B] mb-1">{hl.title}</div>
                    {hl.description && (
                      <p className="text-xs text-gray-600 leading-relaxed">{hl.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {course.rankingHighlights && course.rankingHighlights.length > 0 && (
              <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-gray-100">
                {course.rankingHighlights.map((rk: any, i: number) => (
                  <div key={i} className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/70">
                    <div className="text-xs font-bold text-amber-800">{rk.agency}</div>
                    <div className="text-base font-black text-gray-900 mt-0.5">{rk.rank}</div>
                    {(rk.year || rk.scope) && (
                      <div className="text-[11px] text-gray-600 mt-0.5">
                        {[rk.scope, rk.year].filter(Boolean).join(" · ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <section id="section-curriculum" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Layers size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">What Will You Learn? (Curriculum & Skills)</h2>
          </div>

          {course.courseStructure ||
          (course.coreSubjects && course.coreSubjects.length > 0) ||
          (course.syllabus && course.syllabus.length > 0) ||
          (course.semesterDetails && course.semesterDetails.length > 0) ? (
            <div className="space-y-5">
              {course.courseStructure && (
                <p className="text-sm text-[#475569] leading-relaxed">{course.courseStructure}</p>
              )}

              {(course.coreSubjects?.length || course.syllabus?.length) ? (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                    Core Subjects & Modules
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(course.coreSubjects?.length ? course.coreSubjects : course.syllabus || []).map((subj) => (
                      <span
                        key={subj}
                        className="px-3 py-1.5 rounded-xl bg-[#E8F3EC] text-[#2D5A3D] text-xs font-semibold"
                      >
                        {subj}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {course.semesterDetails && course.semesterDetails.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {course.semesterDetails.map((sem, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-gray-100 bg-[#F8FAFC]">
                      <div className="text-xs font-bold text-[#4A7B5B] mb-1.5">{sem.term}</div>
                      <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside">
                        {(sem.subjects || []).map((s, sIdx) => (
                          <li key={sIdx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                {course.practicalTraining && (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-xs font-bold text-[#4A7B5B] mb-1">Practical & Lab Training</div>
                    <p className="text-xs text-gray-600">{course.practicalTraining}</p>
                  </div>
                )}
                {course.internshipInfo && (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-xs font-bold text-[#4A7B5B] mb-1">Internship Requirement</div>
                    <p className="text-xs text-gray-600">{course.internshipInfo}</p>
                  </div>
                )}
              </div>

              {(course.technicalSkills?.length || course.professionalSkills?.length || course.certifications?.length) ? (
                <div className="grid sm:grid-cols-3 gap-4">
                  {course.technicalSkills?.length ? (
                    <div className="p-4 rounded-xl border border-gray-100">
                      <div className="text-xs font-bold text-gray-700 mb-2">Technical Skills</div>
                      <div className="flex flex-wrap gap-1.5">
                        {course.technicalSkills.map((sk) => (
                          <span key={sk} className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px]">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {course.professionalSkills?.length ? (
                    <div className="p-4 rounded-xl border border-gray-100">
                      <div className="text-xs font-bold text-gray-700 mb-2">Professional Skills</div>
                      <div className="flex flex-wrap gap-1.5">
                        {course.professionalSkills.map((sk) => (
                          <span key={sk} className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px]">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {course.certifications?.length ? (
                    <div className="p-4 rounded-xl border border-gray-100">
                      <div className="text-xs font-bold text-gray-700 mb-2">Certifications</div>
                      <div className="flex flex-wrap gap-1.5">
                        {course.certifications.map((cert) => (
                          <span key={cert} className="px-2 py-0.5 rounded-md bg-[#E8F3EC] text-[#4A7B5B] text-[11px] font-medium">
                            {cert}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200 text-xs text-gray-500 flex items-center gap-2">
              <Info size={15} className="text-[#4A7B5B] shrink-0" />
              Detailed semester syllabus and curriculum map: Data not available / Not yet verified for this course. Administrators can populate verified syllabus structure via Course Catalog.
            </div>
          )}
        </section>

        {/* 4 & 5: CAREER OPPORTUNITIES, INDUSTRIES & JOB ROLES */}
        {/* Electives, Study Abroad, PEO / PO / PSO */}
        {((course.electivesOffered && course.electivesOffered.length > 0) ||
          course.studyAbroadOptions ||
          (course.peos && course.peos.length > 0) ||
          (course.programOutcomes && course.programOutcomes.length > 0) ||
          (course.programSpecificOutcomes && course.programSpecificOutcomes.length > 0)) && (
          <section className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
            <h2 className="text-xl font-black text-gray-900">
              Electives, Global Pathways &amp; Learning Outcomes (PEO / PO / PSO)
            </h2>

            {course.electivesOffered && course.electivesOffered.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Open Minors &amp; Specialization Electives
                </h3>
                <div className="flex flex-wrap gap-2">
                  {course.electivesOffered.map((el: string) => (
                    <span
                      key={el}
                      className="px-3 py-1.5 rounded-xl bg-[#E8F3EC]/70 text-[#2E5E3E] text-xs font-semibold border border-[#4A7B5B]/15"
                    >
                      {el}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {course.studyAbroadOptions && (
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/70">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-1">
                  Study Abroad / International Credit Transfer Pathways
                </div>
                <p className="text-sm text-gray-700">{course.studyAbroadOptions}</p>
              </div>
            )}

            {course.peos && course.peos.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#4A7B5B] mb-2">
                  Programme Educational Objectives (PEOs)
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {course.peos.map((p: any, i: number) => (
                    <div key={i} className="p-3 rounded-xl bg-[#F8FAFC] border border-gray-100 text-xs">
                      <span className="font-bold text-[#4A7B5B] mr-1.5">
                        {p.code || `PEO-${i + 1}`}{p.title ? ` · ${p.title}` : ""}:
                      </span>
                      <span className="text-gray-700">{p.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {((course.programOutcomes && course.programOutcomes.length > 0) ||
              (course.programSpecificOutcomes && course.programSpecificOutcomes.length > 0)) && (
              <div className="grid sm:grid-cols-2 gap-4">
                {course.programOutcomes && course.programOutcomes.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-gray-900">Programme Outcomes (POs)</h3>
                    {course.programOutcomes.map((po: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs">
                        <div className="font-bold text-gray-900">{po.title}</div>
                        {po.description && <p className="text-gray-600 mt-0.5">{po.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
                {course.programSpecificOutcomes && course.programSpecificOutcomes.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-gray-900">Programme Specific Outcomes (PSOs)</h3>
                    {course.programSpecificOutcomes.map((pso: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs">
                        <div className="font-bold text-emerald-900">{pso.title}</div>
                        {pso.description && <p className="text-gray-600 mt-0.5">{pso.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <section id="section-careers" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">
              Career Opportunities After {course.name}
            </h2>
          </div>

          {course.careerOverview ||
          course.careerScope ||
          course.careerPaths?.length ||
          course.industries?.length ||
          (course.jobRoles && course.jobRoles.length > 0) ? (
            <div className="space-y-6">
              {(course.careerOverview || course.careerScope) && (
                <p className="text-sm text-[#475569] leading-relaxed">
                  {course.careerOverview || course.careerScope}
                </p>
              )}

              {course.industries && course.industries.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                    Industries & Sectors Hiring Graduates
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {course.industries.map((ind) => (
                      <span
                        key={ind}
                        className="px-3 py-1.5 rounded-xl bg-[#E8F3EC] text-[#2D5A3D] text-xs font-semibold"
                      >
                        {ind}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {course.careerPaths?.length ? (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-xs font-bold text-[#4A7B5B] mb-2">Core Career Paths</div>
                    <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside">
                      {course.careerPaths.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {course.governmentOpportunities?.length ? (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-xs font-bold text-[#4A7B5B] mb-2">Government Sector</div>
                    <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside">
                      {course.governmentOpportunities.map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {course.privateOpportunities?.length ? (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-xs font-bold text-[#4A7B5B] mb-2">Private Sector</div>
                    <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside">
                      {course.privateOpportunities.map((pr) => (
                        <li key={pr}>{pr}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {course.higherEducationPaths?.length ? (
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="text-xs font-bold text-[#4A7B5B] mb-2">
                      Higher Education & Progression
                    </div>
                    <ul className="space-y-1 text-xs text-gray-600 list-disc list-inside">
                      {course.higherEducationPaths.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              {course.jobRoles && course.jobRoles.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                    Job Roles, Required Skills & Regulatory Pathways
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {course.jobRoles.map((role, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-gray-100 bg-white shadow-2xs">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h4 className="text-sm font-bold text-[#4A7B5B]">{role.title}</h4>
                          {role.industry && (
                            <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-gray-600 text-[10px] font-semibold">
                              {role.industry}
                            </span>
                          )}
                        </div>
                        {role.description && (
                          <p className="text-xs text-gray-600 mb-2">{role.description}</p>
                        )}
                        <div className="text-[11px] text-gray-500 space-y-1">
                          {role.requiredSkills?.length ? (
                            <div>
                              <span className="font-semibold text-gray-700">Skills: </span>
                              {role.requiredSkills.join(", ")}
                            </div>
                          ) : null}
                          {role.experienceLevel && (
                            <div>
                              <span className="font-semibold text-gray-700">Experience / Eligibility: </span>
                              {role.experienceLevel}
                            </div>
                          )}
                          {role.entrySalaryRange && (
                            <div>
                              <span className="font-semibold text-gray-700">Reported Entry Range: </span>
                              {role.entrySalaryRange}
                              {role.source ? ` (Source: ${role.source})` : ""}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {course.regulatoryNotes && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <span className="font-bold">Regulatory & Practice Note: </span>
                  {course.regulatoryNotes}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200 text-xs text-gray-500 flex items-center gap-2">
              <Info size={15} className="text-[#4A7B5B] shrink-0" />
              Structured job roles and sector mapping: Data not available / Not yet verified.
            </div>
          )}
        </section>

        {/* 6: ADMISSION PROCESS, ENTRANCE EXAMS & CHECKLIST */}
        {/* 3-Tier Career Prospects, Entrepreneurship & Research Highlights */}
        {(course.careerProspects ||
          (course.entrepreneurshipOptions && course.entrepreneurshipOptions.length > 0) ||
          course.researchHighlights) && (
          <section className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
            <h2 className="text-xl font-black text-gray-900">
              Career Prospects Hierarchy, Entrepreneurship &amp; Research
            </h2>
            {course.careerProspects && (
              <div className="grid sm:grid-cols-3 gap-3">
                {course.careerProspects.primary && (
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1">
                      Primary Prospects (Industry Roles)
                    </div>
                    <p className="text-xs text-gray-700 leading-relaxed">{course.careerProspects.primary}</p>
                  </div>
                )}
                {course.careerProspects.secondary && (
                  <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/70">
                    <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-1">
                      Secondary Prospects (Higher Studies &amp; R&amp;D)
                    </div>
                    <p className="text-xs text-gray-700 leading-relaxed">{course.careerProspects.secondary}</p>
                  </div>
                )}
                {course.careerProspects.tertiary && (
                  <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200/70">
                    <div className="text-xs font-bold uppercase tracking-wider text-purple-800 mb-1">
                      Tertiary Prospects (Startups &amp; Consultancy)
                    </div>
                    <p className="text-xs text-gray-700 leading-relaxed">{course.careerProspects.tertiary}</p>
                  </div>
                )}
              </div>
            )}

            {course.entrepreneurshipOptions && course.entrepreneurshipOptions.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Entrepreneurship &amp; Independent Practice Pathways
                </h3>
                <div className="flex flex-wrap gap-2">
                  {course.entrepreneurshipOptions.map((opt: string) => (
                    <span key={opt} className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                      {opt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {course.researchHighlights && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-200 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#4A7B5B]">
                  Research, Publications &amp; Innovation Footprint
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-xs text-gray-700">
                  {course.researchHighlights.publications && (
                    <div><strong>Publications &amp; Grants:</strong> {course.researchHighlights.publications}</div>
                  )}
                  {course.researchHighlights.patents && (
                    <div><strong>Patents &amp; IP:</strong> {course.researchHighlights.patents}</div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        <section id="section-admissions" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">
              Eligibility, Entrance Exams & Admission Process
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                <div className="text-xs font-bold text-[#4A7B5B] mb-1">Entrance Examinations</div>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {course.entranceExams?.length ? (
                    course.entranceExams.map((ex) => (
                      <span key={ex} className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700">
                        {ex}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-500">Varies by university / state counselling</span>
                  )}
                </div>
                {course.examAuthority && (
                  <p className="text-[11px] text-gray-500 mt-2">
                    Exam Authority: {course.examAuthority}
                  </p>
                )}
              </div>

              {course.counsellingProcess && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                  <div className="text-xs font-bold text-[#4A7B5B] mb-1">Counselling & Seat Allocation</div>
                  <p className="text-xs text-gray-600">{course.counsellingProcess}</p>
                </div>
              )}

              {course.reservationNotes && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                  <div className="text-xs font-bold text-[#4A7B5B] mb-1">Reservation & Category Norms</div>
                  <p className="text-xs text-gray-600">{course.reservationNotes}</p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {course.applicationProcess && (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                  <div className="text-xs font-bold text-[#4A7B5B] mb-1">Step-by-Step Application Process</div>
                  <p className="text-xs text-gray-600 whitespace-pre-line">{course.applicationProcess}</p>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
                <div className="text-xs font-bold text-[#4A7B5B] mb-2">Document Checklist</div>
                {course.documentChecklist?.length ? (
                  <ul className="space-y-1 text-xs text-gray-600">
                    {course.documentChecklist.map((doc) => (
                      <li key={doc} className="flex items-center gap-1.5">
                        <CheckCircle2 size={12} className="text-[#4A7B5B] shrink-0" />
                        {doc}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-500">
                    10th & 12th Marksheets, Entrance Scorecard, Photo ID, Transfer/Migration Certificate, Category/Domicile Certificates (where applicable).
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 7: ANNUAL ENROLLMENT & EMPLOYMENT STATISTICS */}
        {/* Step-by-Step How to Apply & Important Dates */}
        {((Array.isArray(course.admissionStages) && course.admissionStages.length > 0) ||
          (Array.isArray(course.importantDates) && course.importantDates.length > 0)) && (
          <section className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
            <h2 className="text-xl font-black text-gray-900">
              How to Apply &amp; Important Admission Dates
            </h2>
            <div className="grid lg:grid-cols-2 gap-5">
              {Array.isArray(course.admissionStages) && course.admissionStages.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#4A7B5B]">Step-by-Step Admission Journey</h3>
                  {course.admissionStages.map((st: any, idx: number) => (
                    <div key={idx} className="flex gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-gray-100">
                      <span className="w-6 h-6 rounded-full bg-[#4A7B5B] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="text-xs">
                        <div className="font-bold text-gray-900">{st.title}</div>
                        {st.description && <div className="text-gray-600 mt-0.5">{st.description}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {Array.isArray(course.importantDates) && course.importantDates.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#4A7B5B]">Key Counselling &amp; Application Dates</h3>
                  <div className="rounded-xl border border-gray-200 overflow-hidden">
                    {course.importantDates.map((dt: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between px-4 py-2.5 text-xs border-b last:border-b-0 border-gray-100 bg-white">
                        <span className="font-semibold text-gray-800">{dt.label}</span>
                        <span className="px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] font-bold">{dt.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        <section id="section-outcomes" className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-[#4A7B5B]" />
              <h2 className="text-lg font-bold text-[#4A7B5B]">
                Annual Student Enrollment & Employment Outcomes
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#E8F3EC] text-[#2D5A3D] text-[11px] font-semibold">
              Verified & Source-Attributed Data Only
            </span>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900">
            <strong>Methodology Note:</strong> National capacity/seats, student enrollment, and institution-specific placement statistics are tracked separately and clearly labeled by scope. Placement Rate follows: <code>(Students Placed / Eligible Graduates) × 100</code>.
          </div>

          {metrics.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F8FAFC] border border-gray-200 text-center">
              <ShieldCheck size={28} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold text-gray-700">
                Data not available / Not yet verified
              </p>
              <p className="text-xs text-gray-500 mt-1 max-w-xl mx-auto">
                Annual student enrollment and employment figures for {course.name} have not yet been verified and published. Swayam Admission never displays estimated or fabricated statistics.
              </p>
            </div>
          ) : (
            <>
              {/* Enrollment Table + Chart */}
              {enrollmentRows.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-800">Annual Student Enrollment</h3>
                  <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-gray-500 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Academic Year</th>
                          <th className="py-2.5 px-3">Data Scope</th>
                          <th className="py-2.5 px-3">Enrolled Students</th>
                          <th className="py-2.5 px-3">Graduates</th>
                          <th className="py-2.5 px-3">Source & Institution</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {enrollmentRows.map((m) => {
                          const sc = SCOPE_LABELS[m.scope] || SCOPE_LABELS.INSTITUTION;
                          return (
                            <tr key={m.id}>
                              <td className="py-2.5 px-3 font-bold text-[#4A7B5B]">{m.academicYear}</td>
                              <td className="py-2.5 px-3">
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${sc.badgeClass}`}>
                                  {sc.label}
                                  {m.region ? ` (${m.region})` : ""}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-medium">
                                {m.enrolledStudents?.toLocaleString("en-IN") ?? "Not available"}
                              </td>
                              <td className="py-2.5 px-3 font-medium">
                                {m.graduatesCount?.toLocaleString("en-IN") ?? "Not available"}
                              </td>
                              <td className="py-2.5 px-3 text-gray-600">
                                <div>{m.sourceName}</div>
                                {(m.college?.name || m.collegeNameOverride) && (
                                  <div className="text-[10px] text-gray-400">
                                    Institution: {m.college?.name || m.collegeNameOverride}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {enrollmentRows.length >= 2 && (
                    <div className="h-64 w-full pt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[...enrollmentRows].reverse()}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="academicYear" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="enrolledStudents" name="Enrolled Students" fill="#4A7B5B" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="graduatesCount" name="Graduates" fill="#93C5FD" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}

              {/* Employment Table + Chart */}
              {employmentRows.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-800">Annual Employment & Placement Outcomes</h3>
                  <div className="overflow-x-auto rounded-xl border border-gray-100">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-gray-500 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">Academic Year</th>
                          <th className="py-2.5 px-3">Scope / Institution</th>
                          <th className="py-2.5 px-3">Eligible Graduates</th>
                          <th className="py-2.5 px-3">Students Placed</th>
                          <th className="py-2.5 px-3">Placement Rate</th>
                          <th className="py-2.5 px-3">Verified Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {employmentRows.map((m) => {
                          const sc = SCOPE_LABELS[m.scope] || SCOPE_LABELS.INSTITUTION;
                          return (
                            <tr key={m.id}>
                              <td className="py-2.5 px-3 font-bold text-[#4A7B5B]">{m.academicYear}</td>
                              <td className="py-2.5 px-3">
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${sc.badgeClass}`}>
                                  {sc.label}
                                </span>
                                {(m.college?.name || m.collegeNameOverride) && (
                                  <div className="text-[11px] font-medium text-gray-700 mt-0.5">
                                    {m.college?.name || m.collegeNameOverride}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                {m.eligibleGraduates?.toLocaleString("en-IN") ?? "Not available"}
                              </td>
                              <td className="py-2.5 px-3 font-medium">
                                {m.studentsPlaced?.toLocaleString("en-IN") ?? "Not available"}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-[#2D5A3D]">
                                {typeof m.placementRate === "number"
                                  ? `${m.placementRate}%`
                                  : "Not calculated"}
                              </td>
                              <td className="py-2.5 px-3 text-gray-600">{m.sourceName}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {employmentRows.some((r) => typeof r.placementRate === "number") &&
                    employmentRows.length >= 2 && (
                      <div className="h-60 w-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={[...employmentRows].reverse()}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="academicYear" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                            <Tooltip />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="placementRate"
                              name="Placement Rate (%)"
                              stroke="#4A7B5B"
                              strokeWidth={2.5}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                </div>
              )}
            </>
          )}
        </section>

        {/* 8: SALARY & PLACEMENT OVERVIEW */}
        {course.placementHighlights &&
          (course.placementHighlights.highestPackage ||
            course.placementHighlights.averageTop10Package ||
            course.placementHighlights.totalRecruiters) && (
            <section className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-black text-gray-900">
                  Reported Placement &amp; Recruiter Highlights
                </h2>
                <span className="text-[11px] font-semibold text-gray-500">
                  Reported institutional highlights · Varies by college &amp; academic year
                </span>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {course.placementHighlights.highestPackage && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-xs font-semibold text-emerald-800">Highest Reported Package</div>
                    <div className="text-2xl font-black text-emerald-950 mt-1">
                      {course.placementHighlights.highestPackage}
                    </div>
                  </div>
                )}
                {course.placementHighlights.averageTop10Package && (
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="text-xs font-semibold text-blue-800">Top 10% Average Package</div>
                    <div className="text-2xl font-black text-blue-950 mt-1">
                      {course.placementHighlights.averageTop10Package}
                    </div>
                  </div>
                )}
                {course.placementHighlights.totalRecruiters && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-xs font-semibold text-amber-800">Participating Recruiters</div>
                    <div className="text-2xl font-black text-amber-950 mt-1">
                      {course.placementHighlights.totalRecruiters}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

        <section id="section-salary" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">Salary & Package Overview</h2>
          </div>

          {salaryRows.length === 0 ? (
            <div className="p-5 rounded-xl bg-[#F8FAFC] border border-gray-200 text-xs text-gray-600">
              <strong>Data not available / Not yet verified:</strong> Verified institution or sector salary reports have not yet been published for {course.name}. Swayam Admission never quotes unverified placement packages or salary guarantees.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                {salaryRows.map((s) => (
                  <div key={s.id} className="p-4 rounded-xl border border-gray-100 bg-[#F8FAFC] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#4A7B5B]">
                        {s.college?.name || s.collegeNameOverride || SCOPE_LABELS[s.scope]?.label} ({s.academicYear})
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-gray-200 text-[10px] font-semibold">
                        {s.salaryMeasureType || "CTC"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] text-gray-400">Highest Reported</div>
                        <div className="font-bold text-gray-800">{formatCurrency(s.highestPackage)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-gray-400">Average Reported</div>
                        <div className="font-bold text-gray-800">{formatCurrency(s.averagePackage)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-gray-400">Median Reported</div>
                        <div className="font-bold text-gray-800">{formatCurrency(s.medianPackage)}</div>
                      </div>
                    </div>
                    {s.majorRecruiters?.length ? (
                      <div className="text-[11px] text-gray-600">
                        <span className="font-semibold">Recruiters: </span>
                        {s.majorRecruiters.join(", ")}
                      </div>
                    ) : null}
                    <div className="text-[10px] text-gray-500">
                      Source: {s.sourceName} · Verified institution/period report (not a course-wide guaranteed salary).
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 9: RECOMMENDED COLLEGES FOR THIS COURSE */}
        <section id="section-colleges" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#4A7B5B] flex items-center gap-2">
                <GraduationCap size={18} /> Recommended Colleges for {course.name}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Filtered strictly from published college offerings matching this course and your preferences.
              </p>
            </div>
            <Link
              to={`/courses/${course.slug || course.id}/colleges`}
              className="text-xs font-semibold text-[#4A7B5B] hover:underline"
            >
              View All {course.offeringCount || 0} Colleges →
            </Link>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 mb-5">
            <select
              value={recState}
              onChange={(e) => setRecState(e.target.value)}
              className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#4A7B5B]"
            >
              <option value="">All Preferred States</option>
              {states.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={recOwnership}
              onChange={(e) => setRecOwnership(e.target.value)}
              className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#4A7B5B]"
            >
              <option value="">Any Ownership / Type</option>
              <option value="GOVERNMENT">Government</option>
              <option value="PRIVATE">Private</option>
              <option value="DEEMED">Deemed</option>
            </select>
            <input
              type="number"
              value={recBudgetMax}
              onChange={(e) => setRecBudgetMax(e.target.value)}
              placeholder="Max Budget (₹)"
              className="h-9 px-3 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#4A7B5B]"
            />
          </div>

          {course.recommendedColleges && course.recommendedColleges.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {course.recommendedColleges.map((rec) => (
                <div key={rec.collegeId} className="p-4 rounded-xl border border-gray-100 bg-[#F8FAFC] flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/colleges/${rec.college.id || rec.college.slug}`}
                        className="text-sm font-bold text-[#4A7B5B] hover:underline"
                      >
                        {rec.college.name}
                      </Link>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-gray-200 text-[10px] font-bold">
                        {rec.college.type || rec.college.ownership}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                      <MapPin size={11} className="text-[#4A7B5B]" />
                      {rec.college.city}, {rec.college.state}
                      {rec.totalFees ? ` · ₹${rec.totalFees.toLocaleString("en-IN")}` : ""}
                      {rec.seats ? ` · ${rec.seats} seats` : ""}
                    </div>
                    {rec.studentCreditCardAvailable && (
                      <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold">
                        <CreditCard size={10} className="shrink-0" />
                        Credit Card
                        {rec.studentCreditCardStates && rec.studentCreditCardStates.length > 0
                          ? ` (${rec.studentCreditCardStates.join(", ")})`
                          : " Available"}
                      </div>
                    )}
                    {rec.reasons && rec.reasons.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {rec.reasons.slice(0, 3).map((rsn, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-md bg-[#E8F3EC] text-[#2D5A3D] text-[10px] font-medium">
                            {rsn}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      to={`/colleges/${rec.college.id || rec.college.slug}`}
                      className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-[#4A7B5B] text-xs font-semibold"
                    >
                      View College
                    </Link>
                    <Link
                      to={`/apply-now?collegeId=${encodeURIComponent(rec.college.id)}&courseId=${encodeURIComponent(rec.offeringCourseId)}&courseMasterId=${encodeURIComponent(course.id)}`}
                      className="px-3 py-1.5 rounded-lg bg-[#4A7B5B] text-white text-xs font-semibold"
                    >
                      Apply Now
                    </Link>
                    <Link
                      to={`/ai-counselor?q=${encodeURIComponent(`Help me evaluate ${rec.college.name} for ${course.name}`)}`}
                      className="px-3 py-1.5 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] text-xs font-semibold"
                    >
                      Talk to Counselor
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-gray-500 p-4 rounded-xl bg-[#F8FAFC]">
              No matching published colleges found for those filter criteria.
            </div>
          )}
        </section>

        {/* 10: FEES & SCHOLARSHIPS */}
        <section id="section-fees" className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <IndianRupee size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">Indicative Fees, Scholarships & Financial Aid</h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
              <div className="text-[11px] text-gray-400">Published College Fee Range</div>
              <div className="text-sm font-bold text-[#4A7B5B] mt-1">{feeRangeText}</div>
              <p className="text-[11px] text-gray-500 mt-1">
                Derived directly from active published colleges; actual fees vary by institution quota & category.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
              <div className="text-[11px] text-gray-400">Hostel & Examination Costs</div>
              <div className="text-xs text-gray-700 mt-1">
                {course.hostelCostNote || course.examFeeNote || "Check individual college profiles for hostel, mess & university examination fee components."}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-gray-100">
              <div className="text-[11px] text-gray-400">Education Loans & Financial Aid</div>
              <div className="text-xs text-gray-700 mt-1">
                {course.educationLoanInfo || course.financialAidNotes || "Eligible students at recognized colleges can apply for Central/State scholarship portals (NSP) & bank education loans."}
              </div>
            </div>
          </div>

          {/* Student Credit Card & State Coverage Banner */}
          <div className={`mb-4 p-4 rounded-xl border ${course.studentCreditCardAvailable || (course.studentCreditCardStates && course.studentCreditCardStates.length > 0) ? "bg-emerald-50/70 border-emerald-200" : "bg-[#F8FAFC] border-gray-100"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2D5A3D]">
                  <CreditCard size={15} className="shrink-0" />
                  Student Credit Card Availability:
                </span>
                {course.studentCreditCardAvailable || (course.studentCreditCardStates && course.studentCreditCardStates.length > 0) ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-bold">
                    Available
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-700 text-xs font-semibold">
                    Check State / Bank Eligibility
                  </span>
                )}
              </div>
              {course.studentCreditCardStates?.some((s) => s.toLowerCase() === "bihar") && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold">
                  <GraduationCap size={13} className="shrink-0" />
                  Covered under Bihar Student Credit Card Yojana (BSCCY)
                </span>
              )}
            </div>
            {course.studentCreditCardStates && course.studentCreditCardStates.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                <span className="text-xs font-semibold text-gray-600 mr-1">Eligible States:</span>
                {course.studentCreditCardStates.map((st) => (
                  <span
                    key={st}
                    className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-[#2D5A3D] text-xs font-semibold"
                  >
                    {st} Student Credit Card
                  </span>
                ))}
              </div>
            )}
            {course.studentCreditCardNote && (
              <p className="text-xs text-gray-700 mt-2">{course.studentCreditCardNote}</p>
            )}
          </div>

          {course.scholarships && course.scholarships.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-3">
              {course.scholarships.map((sch, idx) => (
                <div key={idx} className="p-3.5 rounded-xl border border-gray-100 bg-white">
                  <div className="text-xs font-bold text-[#4A7B5B]">{sch.name}</div>
                  {sch.benefit && <div className="text-xs text-gray-700 mt-0.5">{sch.benefit}</div>}
                  {sch.criteria && <div className="text-[11px] text-gray-500 mt-0.5">Criteria: {sch.criteria}</div>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 11: RELATED COURSES & SIDE-BY-SIDE COMPARISON */}
        {/* Detailed Fee Breakdown & Merit/Cutoff Scholarship Slabs */}
        {(course.registrationFeeNote ||
          course.examFeeNote ||
          course.financialAidNotes ||
          course.feeBreakdown ||
          (course.scholarshipSlabs && course.scholarshipSlabs.length > 0)) && (
          <section className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
            <h2 className="text-xl font-black text-gray-900">
              Detailed Fee Structure Notes &amp; Scholarship Cut-off Slabs
            </h2>
            {(course.registrationFeeNote ||
              course.examFeeNote ||
              course.financialAidNotes ||
              course.feeBreakdown?.uniformFee ||
              course.feeBreakdown?.feeLockNote) && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {course.registrationFeeNote && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="font-bold text-gray-900 mb-1">Registration Fee</div>
                    <div className="text-gray-600">{course.registrationFeeNote}</div>
                  </div>
                )}
                {course.examFeeNote && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="font-bold text-gray-900 mb-1">Examination Fee</div>
                    <div className="text-gray-600">{course.examFeeNote}</div>
                  </div>
                )}
                {course.feeBreakdown?.uniformFee && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-100">
                    <div className="font-bold text-gray-900 mb-1">Uniform / Kit Fee</div>
                    <div className="text-gray-600">{course.feeBreakdown.uniformFee}</div>
                  </div>
                )}
                {course.feeBreakdown?.feeLockNote && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="font-bold text-emerald-900 mb-1">Fee Lock Policy</div>
                    <div className="text-emerald-800">{course.feeBreakdown.feeLockNote}</div>
                  </div>
                )}
                {course.financialAidNotes && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-gray-100 sm:col-span-2">
                    <div className="font-bold text-gray-900 mb-1">Financial Aid &amp; Support</div>
                    <div className="text-gray-600">{course.financialAidNotes}</div>
                  </div>
                )}
              </div>
            )}

            {course.scholarshipSlabs && course.scholarshipSlabs.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-gray-600 border-b border-gray-200">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">Scholarship Category</th>
                      <th className="py-2.5 px-4 font-bold">Cutoff / Eligibility Score</th>
                      <th className="py-2.5 px-4 font-bold">Tuition Fee Waiver</th>
                      <th className="py-2.5 px-4 font-bold">Net Fee Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {course.scholarshipSlabs.map((slab: any, idx: number) => (
                      <tr key={idx} className="bg-white">
                        <td className="py-2.5 px-4 font-bold text-[#4A7B5B]">{slab.category}</td>
                        <td className="py-2.5 px-4 text-gray-700">{slab.cutoffOrCriteria}</td>
                        <td className="py-2.5 px-4 font-semibold text-emerald-700">{slab.waiverText}</td>
                        <td className="py-2.5 px-4 text-gray-500">{slab.netFeeNote || "Varies by college"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        <section id="section-compare" className="bg-white rounded-2xl border border-gray-100 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Scale size={18} className="text-[#4A7B5B]" />
            <h2 className="text-lg font-bold text-[#4A7B5B]">Related Courses & Side-by-Side Comparison</h2>
          </div>

          {course.relatedCourses && course.relatedCourses.length > 0 ? (
            <div>
              <p className="text-xs text-gray-500 mb-3">
                Select up to 3 related programs below to compare eligibility, duration, fees, and career pathways side-by-side with {course.name}:
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {course.relatedCourses.map((rc) => {
                  const selected = compareSelection.includes(rc.id);
                  return (
                    <div key={rc.id} className="p-3.5 rounded-xl border border-gray-100 bg-[#F8FAFC] flex flex-col justify-between gap-2">
                      <div>
                        <Link
                          to={`/courses/${rc.slug || rc.id}`}
                          className="text-sm font-bold text-[#4A7B5B] hover:underline"
                        >
                          {rc.name}
                        </Link>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {rc.level} · {rc.duration} · {rc.offeringCount || 0} Colleges
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Link
                          to={`/courses/${rc.slug || rc.id}`}
                          className="text-[11px] font-semibold text-[#4A7B5B] hover:underline"
                        >
                          Open Course
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCompareCourse(rc.id)}
                          className={`ml-auto px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                            selected ? "bg-[#4A7B5B] text-white" : "bg-white border border-gray-200 text-gray-700"
                          }`}
                        >
                          {selected ? "Selected" : "+ Compare"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {comparedCourses.length >= 2 && (
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#E8F3EC] text-[#2D5A3D]">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">Parameter</th>
                    {comparedCourses.map((cm: any) => (
                      <th key={cm.id} className="py-2.5 px-3 font-bold">
                        {cm.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-2 px-3 font-semibold text-gray-500">Level & Duration</td>
                    {comparedCourses.map((cm: any) => (
                      <td key={cm.id} className="py-2 px-3">{cm.level} · {cm.duration}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-semibold text-gray-500">Offering Colleges</td>
                    {comparedCourses.map((cm: any) => (
                      <td key={cm.id} className="py-2 px-3 font-semibold text-[#4A7B5B]">
                        {cm.offeringCount || 0} Colleges
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-semibold text-gray-500">Fee Range</td>
                    {comparedCourses.map((cm: any) => (
                      <td key={cm.id} className="py-2 px-3">
                        {cm.minFee ? `₹${cm.minFee.toLocaleString("en-IN")}${cm.maxFee && cm.maxFee > cm.minFee ? ` – ₹${cm.maxFee.toLocaleString("en-IN")}` : ""}` : "Varies / Not published"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-semibold text-gray-500">Eligibility</td>
                    {comparedCourses.map((cm: any) => (
                      <td key={cm.id} className="py-2 px-3">{cm.eligibilitySummary || "Verify criteria"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-semibold text-gray-500">Entrance Exams</td>
                    {comparedCourses.map((cm: any) => (
                      <td key={cm.id} className="py-2 px-3">
                        {cm.entranceExams?.length ? cm.entranceExams.join(", ") : "Merit / Institution"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 12 & 13: FAQs & SOURCES / METHODOLOGY / DISCLAIMER */}
        <section id="section-faqs" className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[#4A7B5B] flex items-center gap-2 mb-4">
              <HelpCircle size={18} /> Frequently Asked Questions
            </h2>
            {(course.faqs && course.faqs.length > 0 ? course.faqs : [
              {
                question: `How many colleges offer ${course.name} on Swayam Admission?`,
                answer: `Currently ${course.offeringCount || 0} verified published institution(s) offer ${course.name}. Click "Find Offering Colleges" to compare fees, seat intake, and apply.`,
              },
              {
                question: `Can I apply for ${course.name} without locking one college immediately?`,
                answer: `Yes. Clicking "Apply Now" from the Courses catalog records ${course.name} as your preferred course while keeping your college preference open for counselor guidance.`,
              },
            ]).map((faq, idx) => (
              <div key={idx} className="border-b border-gray-100 last:border-b-0">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full py-3 flex items-center justify-between text-left text-sm font-semibold text-[#334155]"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${openFaq === idx ? "rotate-180" : ""}`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="pb-3 text-xs text-gray-600 leading-relaxed">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-gray-100 space-y-3">
            <h3 className="text-sm font-bold text-[#4A7B5B] flex items-center gap-2">
              <ShieldCheck size={16} /> Sources, Data Governance & Disclaimer
            </h3>
            {course.dataSources && course.dataSources.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {course.dataSources.map((src) => (
                  <div key={src.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-gray-100 text-xs">
                    <div className="font-bold text-gray-800 flex items-center justify-between">
                      <span>{src.sourceName}</span>
                      {src.publicationYear && <span className="text-gray-400">{src.publicationYear}</span>}
                    </div>
                    {src.methodologyNotes && <p className="text-gray-600 mt-1">{src.methodologyNotes}</p>}
                    {src.limitations && <p className="text-[11px] text-amber-700 mt-1">Limitation: {src.limitations}</p>}
                    {src.sourceUrl && (
                      <a
                        href={src.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#4A7B5B] font-semibold mt-1 hover:underline"
                      >
                        Source Link <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            <p className="text-[11px] text-gray-500 leading-relaxed bg-[#F8FAFC] p-3.5 rounded-xl border border-gray-100">
              {course.disclaimer ||
                "Disclaimer: Course eligibility, fee structures, seat intakes, and regulatory recognition are subject to periodic updates by respective universities, NTA/counselling bodies, and statutory councils (NMC, AICTE, UGC, BCI, PCI, INC). Institutional placement or salary outcomes represent historical verified reports for the specified college and period and are never a universal salary guarantee."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
