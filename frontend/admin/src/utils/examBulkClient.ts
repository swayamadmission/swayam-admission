import * as XLSX from "xlsx";
import type {
  BulkExamImportResponse,
  BulkExamPreviewRow,
  BulkExamValidationResponse,
  Exam,
} from "../api/exams.api";

export interface StateRef {
  id: string;
  name: string;
  code: string;
  type?: string;
}

const VALID_CATEGORIES = new Set([
  "ENGINEERING",
  "MEDICAL",
  "MANAGEMENT",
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
  "ARCHITECTURE",
  "OTHER",
]);

const VALID_MODES = new Set(["ONLINE", "OFFLINE", "HYBRID"]);
const VALID_STATUSES = new Set(["PUBLISHED", "DRAFT", "ARCHIVED"]);

const STATE_NAME_ALIASES: Record<string, string> = {
  orissa: "odisha",
  pondicherry: "puducherry",
  "nct of delhi": "delhi",
  "new delhi": "delhi",
  "jammu & kashmir": "jammu and kashmir",
  "andaman & nicobar": "andaman and nicobar islands",
  "andaman & nicobar islands": "andaman and nicobar islands",
  "dadra & nagar haveli": "dadra and nagar haveli and daman and diu",
  "daman & diu": "dadra and nagar haveli and daman and diu",
  uttaranchal: "uttarakhand",
};

const FALLBACK_STATES: Array<{ name: string; code: string; type: string }> = [
  { name: "Andhra Pradesh", code: "AP", type: "STATE" },
  { name: "Arunachal Pradesh", code: "AR", type: "STATE" },
  { name: "Assam", code: "AS", type: "STATE" },
  { name: "Bihar", code: "BR", type: "STATE" },
  { name: "Chhattisgarh", code: "CG", type: "STATE" },
  { name: "Goa", code: "GA", type: "STATE" },
  { name: "Gujarat", code: "GJ", type: "STATE" },
  { name: "Haryana", code: "HR", type: "STATE" },
  { name: "Himachal Pradesh", code: "HP", type: "STATE" },
  { name: "Jharkhand", code: "JH", type: "STATE" },
  { name: "Karnataka", code: "KA", type: "STATE" },
  { name: "Kerala", code: "KL", type: "STATE" },
  { name: "Madhya Pradesh", code: "MP", type: "STATE" },
  { name: "Maharashtra", code: "MH", type: "STATE" },
  { name: "Manipur", code: "MN", type: "STATE" },
  { name: "Meghalaya", code: "ML", type: "STATE" },
  { name: "Mizoram", code: "MZ", type: "STATE" },
  { name: "Nagaland", code: "NL", type: "STATE" },
  { name: "Odisha", code: "OD", type: "STATE" },
  { name: "Punjab", code: "PB", type: "STATE" },
  { name: "Rajasthan", code: "RJ", type: "STATE" },
  { name: "Sikkim", code: "SK", type: "STATE" },
  { name: "Tamil Nadu", code: "TN", type: "STATE" },
  { name: "Telangana", code: "TS", type: "STATE" },
  { name: "Tripura", code: "TR", type: "STATE" },
  { name: "Uttar Pradesh", code: "UP", type: "STATE" },
  { name: "Uttarakhand", code: "UK", type: "STATE" },
  { name: "West Bengal", code: "WB", type: "STATE" },
  { name: "Andaman and Nicobar Islands", code: "AN", type: "UNION_TERRITORY" },
  { name: "Chandigarh", code: "CH", type: "UNION_TERRITORY" },
  { name: "Dadra and Nagar Haveli and Daman and Diu", code: "DH", type: "UNION_TERRITORY" },
  { name: "Delhi", code: "DL", type: "UNION_TERRITORY" },
  { name: "Jammu and Kashmir", code: "JK", type: "UNION_TERRITORY" },
  { name: "Ladakh", code: "LA", type: "UNION_TERRITORY" },
  { name: "Lakshadweep", code: "LD", type: "UNION_TERRITORY" },
  { name: "Puducherry", code: "PY", type: "UNION_TERRITORY" },
];

export const EXAM_CLIENT_COLUMNS: Array<{
  key: string;
  label: string;
  example1: string;
  example2: string;
  example3: string;
}> = [
  { key: "examName", label: "Exam Name *", example1: "JEE Main", example2: "NEET UG", example3: "BCECE" },
  {
    key: "category",
    label: "Category * (ENGINEERING/MEDICAL/MANAGEMENT/LAW/PHARMACY/SCIENCE/ARTS/COMMERCE/AGRICULTURE/NURSING/DESIGN/EDUCATION/COMPUTER_APPLICATIONS/HOTEL_MANAGEMENT/OTHER)",
    example1: "ENGINEERING",
    example2: "MEDICAL",
    example3: "ENGINEERING",
  },
  {
    key: "level",
    label: "Level * (CENTRAL/NATIONAL/STATE/PRIVATE/UG/PG)",
    example1: "CENTRAL",
    example2: "NATIONAL",
    example3: "STATE",
  },
  {
    key: "state",
    label: "State Name or Code (Required for STATE level; leave blank or All India for CENTRAL/NATIONAL)",
    example1: "All India",
    example2: "All India",
    example3: "Bihar",
  },
  {
    key: "conductedBy",
    label: "Conducted By",
    example1: "National Testing Agency (NTA)",
    example2: "National Testing Agency (NTA)",
    example3: "Bihar Combined Entrance Competitive Examination Board (BCECEB)",
  },
  { key: "examMode", label: "Exam Mode (ONLINE/OFFLINE/HYBRID)", example1: "ONLINE", example2: "OFFLINE", example3: "OFFLINE" },
  { key: "officialWebsite", label: "Official Website", example1: "https://jeemain.nta.nic.in", example2: "https://exams.nta.ac.in/NEET", example3: "https://bceceboard.bihar.gov.in" },
  {
    key: "description",
    label: "Description & Overview",
    example1: "Joint Entrance Examination (JEE Main) is a premier central-level engineering entrance test for NITs, IIITs, CFTIs, and JEE Advanced eligibility.",
    example2: "National Eligibility cum Entrance Test (NEET UG) is India's unified national medical entrance exam for MBBS, BDS, BAMS, and BHMS admissions.",
    example3: "Bihar Combined Entrance Competitive Examination (BCECE) is a state-level entrance exam for Engineering, Pharmacy, Agriculture & Paramedical colleges in Bihar.",
  },
  { key: "applicationStart", label: "Application Start Date (YYYY-MM-DD)", example1: "2026-11-01", example2: "2027-02-07", example3: "2027-04-15" },
  { key: "applicationEnd", label: "Application End Date (YYYY-MM-DD)", example1: "2026-11-30", example2: "2027-03-07", example3: "2027-05-15" },
  { key: "examDate", label: "Exam Date (YYYY-MM-DD)", example1: "2027-01-22", example2: "2027-05-02", example3: "2027-06-12" },
  { key: "resultDate", label: "Result Date (YYYY-MM-DD)", example1: "2027-02-12", example2: "2027-06-14", example3: "2027-07-05" },
  { key: "counsellingDate", label: "Counselling Start Date (YYYY-MM-DD)", example1: "2027-06-10", example2: "2027-07-20", example3: "2027-07-25" },
  {
    key: "eligibility",
    label: "Eligibility Criteria",
    example1: "Passed or appearing in 10+2 with Physics, Chemistry, and Mathematics from a recognized board.",
    example2: "Passed 10+2 with Physics, Chemistry, Biology/Biotechnology and English (min 50% PCB for General).",
    example3: "10+2 passed with PCM/PCB/Agriculture and Bihar State domicile criteria as per BCECEB norms.",
  },
  { key: "qualification", label: "Minimum Qualification", example1: "10+2 (PCM)", example2: "10+2 (PCB)", example3: "10+2 (PCM / PCB / Agriculture)" },
  { key: "ageLimit", label: "Age Limit", example1: "No upper age limit", example2: "Minimum 17 years as on 31 Dec of admission year", example3: "Minimum 17 years for Medical/Agriculture streams" },
  { key: "applicationFee", label: "Application Fee (INR)", example1: "1000", example2: "1700", example3: "1000" },
  {
    key: "pattern",
    label: "Exam Pattern",
    example1: "90 Questions (Physics, Chemistry, Mathematics) - MCQ & Numerical (+4 / -1)",
    example2: "180 Compulsory MCQs across Physics, Chemistry, Botany & Zoology (+4 / -1)",
    example3: "100 Objective MCQs per subject group (Physics, Chemistry, Maths/Biology/Agri)",
  },
  { key: "totalMarks", label: "Total Marks", example1: "300", example2: "720", example3: "1200" },
  { key: "duration", label: "Duration", example1: "3 Hours (180 Minutes)", example2: "3 Hours (180 Minutes)", example3: "1.5 Hours per Subject Paper" },
  {
    key: "syllabus",
    label: "Syllabus Topics (Comma or | Separated)",
    example1: "Mechanics, Thermodynamics, Electrochemistry, Organic Chemistry, Calculus, Coordinate Geometry",
    example2: "Human Physiology, Genetics, Chemical Bonding, Thermodynamics, Optics, Ecology",
    example3: "Class 11 & 12 Physics, Chemistry, Mathematics, Biology, Agricultural Science",
  },
  {
    key: "preparationTips",
    label: "Preparation Tips",
    example1: "Master NCERT fundamentals, solve last 10 years NTA papers, and take weekly CBT mock tests.",
    example2: "Focus 90% on NCERT Biology line-by-line, practice timed OMR bubbling, and revise formulas daily.",
    example3: "Cover BSEB/NCERT Class 11-12 textbooks thoroughly and practice speed-based MCQ sets.",
  },
  {
    key: "importantBooks",
    label: "Important Books (Comma Separated)",
    example1: "HC Verma Concepts of Physics, NCERT Class 11-12, RD Sharma Objective",
    example2: "NCERT Biology Class 11 & 12, DC Pandey Physics, MS Chouhan Organic Chemistry",
    example3: "NCERT PCM/PCB Textbooks, Arihant BCECE Complete Guide",
  },
  {
    key: "faqs",
    label: "FAQs (Question :: Answer | Question :: Answer)",
    example1: "How many times is JEE Main held? :: NTA conducts JEE Main twice a year in January and April sessions. | Is negative marking applicable? :: Yes, 1 mark is deducted for each wrong answer.",
    example2: "Is NEET UG mandatory for MBBS in India? :: Yes, NEET UG is mandatory for all government, private, and deemed MBBS seats. | What is the exam mode? :: Offline pen-and-paper OMR mode.",
    example3: "Who can apply for BCECE? :: Candidates satisfying Bihar domicile and 10+2 subject requirements. | Which courses are covered? :: B.Tech, B.Pharm, B.Sc Agriculture, and Paramedical courses in Bihar.",
  },
  { key: "status", label: "Status (PUBLISHED/DRAFT)", example1: "PUBLISHED", example2: "PUBLISHED", example3: "PUBLISHED" },
  { key: "featured", label: "Featured (TRUE/FALSE)", example1: "TRUE", example2: "TRUE", example3: "FALSE" },
  { key: "seoTitle", label: "SEO Meta Title (50-65 chars)", example1: "JEE Main 2027: Exam Date, Eligibility, Syllabus & Pattern", example2: "NEET UG 2027: Exam Date, Syllabus, Eligibility & Cutoffs", example3: "BCECE 2027 Bihar: Exam Date, Form, Syllabus & Counselling" },
  {
    key: "seoDescription",
    label: "SEO Meta Description (120-160 chars)",
    example1: "Get complete JEE Main 2027 details: NTA exam dates, registration fee, 10+2 eligibility, CBT pattern, syllabus & top NIT/IIIT colleges.",
    example2: "Complete NEET UG 2027 guide: NTA exam schedule, 720 marks pattern, NCERT syllabus, MBBS eligibility, fee & top medical colleges.",
    example3: "Check BCECE 2027 Bihar exam dates, BCECEB application form, eligibility, syllabus & state counselling for Engineering, Pharmacy & Agri.",
  },
  { key: "seoKeywords", label: "SEO Target Keywords (Comma Separated)", example1: "JEE Main 2027, NTA JEE Main, JEE Main syllabus, NIT admission exam", example2: "NEET UG 2027, NTA NEET MBBS, NEET eligibility, medical entrance India", example3: "BCECE 2027, Bihar entrance exam, BCECEB counselling, Bihar BTech admission" },
  { key: "canonicalUrl", label: "SEO Canonical URL (Optional - Auto-generated if blank)", example1: "", example2: "", example3: "" },
  { key: "metaRobots", label: "SEO Meta Robots (index, follow / noindex, follow)", example1: "index, follow", example2: "index, follow", example3: "index, follow" },
  { key: "ogTitle", label: "SEO Open Graph Title (Social Share)", example1: "JEE Main 2027 Complete Guide | Dates, Syllabus & Colleges", example2: "NEET UG 2027 Complete Guide | MBBS & Medical Admissions", example3: "BCECE 2027 Bihar State Entrance Exam | Complete Guide" },
  { key: "ogDescription", label: "SEO Open Graph Description (Social Share)", example1: "Official schedule, syllabus, marking scheme and college predictor for JEE Main 2027.", example2: "Official NTA NEET UG 2027 schedule, NCERT syllabus, cutoffs and medical colleges.", example3: "Complete Bihar BCECE 2027 dates, application process, eligibility and state colleges." },
  {
    key: "aiSummary",
    label: "AEO Direct Answer / AI Summary (40-60 words for Featured Snippets)",
    example1: "JEE Main is a central-level online (CBT) engineering entrance exam conducted by NTA twice yearly for 300 marks. Candidates passing 10+2 with PCM can apply for NITs, IIITs, CFTIs, and JEE Advanced.",
    example2: "NEET UG is India's single national-level medical entrance test conducted by NTA in offline OMR mode for 720 marks. 10+2 PCB students aged 17+ qualify for MBBS, BDS, and AYUSH seats.",
    example3: "BCECE is a Bihar state-level entrance exam conducted by BCECEB for admission to B.Tech, B.Pharm, B.Sc Agriculture, and Paramedical seats in Bihar colleges.",
  },
  { key: "tldr", label: "AEO TL;DR One-Line Summary", example1: "Central CBT exam by NTA | 300 Marks | 3 Hours | Gateway to NITs & IIITs.", example2: "National OMR medical exam by NTA | 720 Marks | 180 MCQs | Mandatory for MBBS & BDS.", example3: "Bihar State Entrance Exam by BCECEB | 10+2 PCM/PCB/Agri | Bihar State seats." },
  {
    key: "keyTakeaways",
    label: "AEO Key Takeaways (| Separated Bullet Points)",
    example1: "Conducted twice a year by NTA in CBT mode | 300 total marks with +4/-1 marking | Mandatory gateway for NITs, IIITs & JEE Advanced",
    example2: "Single national exam for 1 Lakh+ MBBS & BDS seats | 720 marks based on NCERT Class 11-12 | Offline OMR mode",
    example3: "Conducted by BCECEB for Bihar state institutions | Covers Engineering, Pharmacy & Agriculture | Supports Bihar Student Credit Card",
  },
  {
    key: "voiceQueries",
    label: "AEO Voice & People-Also-Ask Queries (| Separated)",
    example1: "When is JEE Main 2027 exam date? | Who conducts JEE Main exam? | What is JEE Main eligibility?",
    example2: "Is NEET UG 2027 online or offline? | How many marks needed for MBBS? | What is NEET age limit?",
    example3: "How to apply for Bihar BCECE 2027? | Which colleges accept BCECE rank? | What is BCECE fee?",
  },
  {
    key: "geoSummary",
    label: "GEO Citation-Ready Summary (For ChatGPT / Gemini / Perplexity)",
    example1: "According to NTA, JEE Main serves as India's central standardized engineering assessment determining admission to 31 NITs, 26 IIITs, and 38 GFTIs.",
    example2: "Under NMC and NTA regulations, NEET UG is the unified All-India medical entrance assessment governing AIIMS, JIPMER, and state medical colleges.",
    example3: "Administered by BCECEB (Patna, Bihar), BCECE regulates merit-based state quota admissions across Bihar engineering, agriculture, and pharmacy institutes.",
  },
  { key: "geoEntityTags", label: "GEO Entity Tags (Comma Separated Knowledge Graph Entities)", example1: "JEE Main, National Testing Agency, NITs, IIITs, B.Tech, All India", example2: "NEET UG, National Testing Agency, NMC, MBBS, BDS, All India", example3: "BCECE, BCECEB, Bihar, Patna, B.Pharm, B.Sc Agriculture" },
  { key: "geoTargetRegion", label: "GEO Target Region (e.g. All India / Bihar, Eastern India)", example1: "All India (Central / National)", example2: "All India (National)", example3: "Bihar, Eastern India" },
  { key: "citations", label: "GEO Authoritative Citation Sources (| or Comma Separated)", example1: "https://jeemain.nta.nic.in | NTA Information Bulletin", example2: "https://exams.nta.ac.in/NEET | NMC Guidelines", example3: "https://bceceboard.bihar.gov.in | BCECEB Prospectus" },
];

export function normalizeExamNameClient(name: string): string {
  return String(name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[()[\]{}]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isDuplicateExamScopeClient(
  a: { examName: string; stateId?: string | null },
  b: { examName: string; stateId?: string | null },
): boolean {
  const normA = normalizeExamNameClient(a.examName);
  const normB = normalizeExamNameClient(b.examName);
  if (!normA || !normB || normA !== normB) return false;
  const sA = a.stateId ? String(a.stateId).trim() : "";
  const sB = b.stateId ? String(b.stateId).trim() : "";
  return sA === sB || !sA || !sB;
}

export function generateClientExamTemplate(
  format: "xlsx" | "csv",
  statesList: StateRef[] = [],
) {
  const headers = EXAM_CLIENT_COLUMNS.map((c) => c.label);
  const row1 = EXAM_CLIENT_COLUMNS.map((c) => c.example1);
  const row2 = EXAM_CLIENT_COLUMNS.map((c) => c.example2);
  const row3 = EXAM_CLIENT_COLUMNS.map((c) => c.example3);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, row1, row2, row3]);
  ws["!cols"] = EXAM_CLIENT_COLUMNS.map((c) => ({
    wch: Math.min(Math.max(c.label.length + 2, 26), 52),
  }));
  XLSX.utils.book_append_sheet(wb, ws, "Exams Import");

  if (format === "csv") {
    const csvStr = "\ufeff" + XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
    triggerDownload(blob, "swayam_entrance_exams_bulk_template.csv");
    return;
  }

  const statesForGuide =
    statesList.length > 0
      ? statesList
      : FALLBACK_STATES;

  const guideRows: string[][] = [
    ["SWAYAM ADMISSION — BULK ENTRANCE EXAM IMPORT GUIDE", "", ""],
    ["Rule 1 (Zero Duplicates)", "Each exam can only be added ONCE per scope. Duplicate rows in the sheet or already in the database are automatically flagged and skipped.", ""],
    ["Rule 2 (Central vs State Level)", "For Central/National exams, set Level = CENTRAL or NATIONAL and leave State blank or 'All India'. For State exams, set Level = STATE and enter a valid State Name or Code below.", ""],
    ["Rule 3 (High-Level SEO / AEO / GEO)", "Fill SEO, AEO & GEO columns for custom optimization. Blank SEO/AEO/GEO fields are automatically enriched on import.", ""],
    ["Valid Categories", Array.from(VALID_CATEGORIES).join(", "), ""],
    ["Valid Levels", "CENTRAL, NATIONAL, STATE, PRIVATE, UG, PG", ""],
    ["Valid Exam Modes", "ONLINE, OFFLINE, HYBRID", ""],
    ["", "", ""],
    ["VALID INDIAN STATES & UNION TERRITORIES", "State Code", "Type"],
    ...statesForGuide.map((s) => [s.name, s.code, s.type || "STATE"]),
  ];

  const guideWs = XLSX.utils.aoa_to_sheet(guideRows);
  guideWs["!cols"] = [{ wch: 44 }, { wch: 65 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, guideWs, "States & Level Guide");

  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, "swayam_entrance_exams_bulk_template.xlsx");
}

function triggerDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

function mapHeader(h: string): string | null {
  const clean = String(h || "")
    .toLowerCase()
    .replace(/\*+/g, "")
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (["exam name", "examname", "name"].includes(clean)) return "examName";
  if (clean === "category") return "category";
  if (clean === "level" || clean === "exam level") return "level";
  if (["state", "state name", "state name or code", "assigned state", "state code"].includes(clean)) return "state";
  if (clean === "conducted by" || clean === "conducting body") return "conductedBy";
  if (clean === "exam mode" || clean === "mode") return "examMode";
  if (clean === "official website" || clean === "website") return "officialWebsite";
  if (["description", "description overview", "overview"].includes(clean)) return "description";
  if (["application start date", "application start"].includes(clean)) return "applicationStart";
  if (["application end date", "application end", "application deadline"].includes(clean)) return "applicationEnd";
  if (clean === "exam date") return "examDate";
  if (clean === "result date") return "resultDate";
  if (["counselling start date", "counselling date"].includes(clean)) return "counsellingDate";
  if (["eligibility criteria", "eligibility"].includes(clean)) return "eligibility";
  if (["minimum qualification", "qualification"].includes(clean)) return "qualification";
  if (clean === "age limit") return "ageLimit";
  if (["application fee", "fee"].includes(clean)) return "applicationFee";
  if (["exam pattern", "pattern"].includes(clean)) return "pattern";
  if (clean === "total marks") return "totalMarks";
  if (["duration", "exam duration"].includes(clean)) return "duration";
  if (["syllabus topics", "syllabus"].includes(clean)) return "syllabus";
  if (clean === "preparation tips") return "preparationTips";
  if (clean === "important books") return "importantBooks";
  if (["faqs", "faq"].includes(clean)) return "faqs";
  if (clean === "status") return "status";
  if (clean === "featured") return "featured";
  if (["seo meta title", "seo title", "meta title"].includes(clean)) return "seoTitle";
  if (["seo meta description", "seo description", "meta description"].includes(clean)) return "seoDescription";
  if (["seo target keywords", "seo keywords", "keywords"].includes(clean)) return "seoKeywords";
  if (["seo canonical url", "canonical url"].includes(clean)) return "canonicalUrl";
  if (["seo meta robots", "meta robots", "robots"].includes(clean)) return "metaRobots";
  if (["seo open graph title", "og title"].includes(clean)) return "ogTitle";
  if (["seo open graph description", "og description"].includes(clean)) return "ogDescription";
  if (clean.startsWith("aeo direct answer") || clean === "ai summary") return "aiSummary";
  if (clean === "aeo tl dr one line summary" || clean === "tldr" || clean === "tl dr") return "tldr";
  if (clean === "aeo key takeaways" || clean === "key takeaways") return "keyTakeaways";
  if (clean.startsWith("aeo voice") || clean === "voice queries") return "voiceQueries";
  if (clean.startsWith("geo citation ready summary") || clean === "geo summary") return "geoSummary";
  if (clean === "geo entity tags" || clean === "entity tags") return "geoEntityTags";
  if (clean === "geo target region" || clean === "target region") return "geoTargetRegion";
  if (clean === "geo authoritative citation sources" || clean === "citations") return "citations";
  return null;
}

function normalizeLevel(raw: string, hasState: boolean): string {
  const val = String(raw || "").trim().toUpperCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  if (!val) return hasState ? "STATE" : "NATIONAL";
  if (["CENTRAL", "CENTRAL LEVEL", "CENTRAL GOVT", "CENTRE"].includes(val)) return "CENTRAL";
  if (["NATIONAL", "NATIONAL LEVEL", "ALL INDIA", "PAN INDIA"].includes(val)) return "NATIONAL";
  if (["STATE", "STATE LEVEL"].includes(val)) return "STATE";
  if (["PRIVATE", "UNIVERSITY", "INSTITUTE"].includes(val)) return "PRIVATE";
  if (["UG", "UNDERGRADUATE"].includes(val)) return "UG";
  if (["PG", "POSTGRADUATE"].includes(val)) return "PG";
  return val.replace(/\s+/g, "_");
}

function parseDateVal(val: any): { iso: string | null; invalid: boolean } {
  if (val === null || val === undefined || val === "") return { iso: null, invalid: false };
  if (val instanceof Date && !isNaN(val.getTime())) return { iso: val.toISOString(), invalid: false };
  if (typeof val === "number" && val > 20000 && val < 90000) {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const dt = new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
      if (!isNaN(dt.getTime())) return { iso: dt.toISOString(), invalid: false };
    }
  }
  const str = String(val).trim();
  if (!str) return { iso: null, invalid: false };
  const dmy = str.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
  if (dmy) {
    const dt = new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1])));
    if (!isNaN(dt.getTime())) return { iso: dt.toISOString(), invalid: false };
  }
  const dt = new Date(str);
  if (!isNaN(dt.getTime())) return { iso: dt.toISOString(), invalid: false };
  return { iso: null, invalid: true };
}

export async function validateExamUploadClient(
  file: File,
  autoEnrichSeo: boolean,
  statesList: StateRef[],
  existingExams: Exam[],
): Promise<BulkExamValidationResponse> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", cellDates: true });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes("exam")) || wb.SheetNames[0];
  if (!sheetName) {
    throw new Error("Uploaded spreadsheet has no readable sheets.");
  }
  const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[sheetName], {
    defval: "",
  });
  if (!rawRows.length) {
    throw new Error("Uploaded spreadsheet contains no data rows.");
  }

  const stateByName = new Map<string, StateRef>();
  const stateByCode = new Map<string, StateRef>();
  for (const st of statesList) {
    stateByName.set(st.name.trim().toLowerCase(), st);
    stateByCode.set(st.code.trim().toUpperCase(), st);
  }
  const resolveState = (raw: string): StateRef | null => {
    const clean = raw.trim();
    if (!clean) return null;
    if (stateByCode.has(clean.toUpperCase())) return stateByCode.get(clean.toUpperCase())!;
    const lower = clean.toLowerCase().replace(/\s*\([a-z]{2}\)\s*$/i, "").trim();
    if (stateByName.has(lower)) return stateByName.get(lower)!;
    const alias = STATE_NAME_ALIASES[lower];
    if (alias && stateByName.has(alias)) return stateByName.get(alias)!;
    return null;
  };

  const errors: BulkExamValidationResponse["errors"] = [];
  const duplicates: BulkExamValidationResponse["duplicates"] = [];
  const previewRows: BulkExamPreviewRow[] = [];
  const seenInFile: Array<{ rowIndex: number; examName: string; stateId: string | null }> = [];

  let validRows = 0;
  let invalidRows = 0;
  let duplicateRows = 0;
  let rowsToCreate = 0;
  let rowsToUpdate = 0;
  let centralCount = 0;
  let stateCount = 0;
  let totalSeo = 0;
  let totalAeo = 0;
  let totalGeo = 0;
  let scoredCount = 0;

  rawRows.forEach((rawRow, idx) => {
    const rowNum = idx + 2;
    const norm: Record<string, any> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      const mapped = mapHeader(k);
      if (mapped && (norm[mapped] === undefined || norm[mapped] === "")) {
        norm[mapped] = v;
      }
    }

    const rowErrors: string[] = [];
    const examName = String(norm.examName || "").trim();
    if (!examName) {
      rowErrors.push("Exam Name is required.");
      errors.push({ row: rowNum, examName: "", field: "examName", message: "Exam Name is required." });
    }

    let category = String(norm.category || "OTHER").trim().toUpperCase().replace(/[\s-]+/g, "_");
    if (category === "MBA") category = "MANAGEMENT";
    if (!VALID_CATEGORIES.has(category)) category = "OTHER";

    const rawState = String(norm.state || "").trim();
    const isAllIndia =
      !rawState ||
      ["all india", "national", "central", "pan india", "none", "na", "n/a", "-"].includes(rawState.toLowerCase());
    let resolvedState: StateRef | null = null;
    if (!isAllIndia) {
      resolvedState = resolveState(rawState);
      if (!resolvedState) {
        const msg = `Unknown state "${rawState}". Use a valid State Name/Code or leave blank for Central.`;
        rowErrors.push(msg);
        errors.push({ row: rowNum, examName, field: "state", message: msg });
      }
    }

    const level = normalizeLevel(String(norm.level || ""), Boolean(resolvedState));
    const isCentral = level === "CENTRAL" || level === "NATIONAL";
    if (level === "STATE" && !resolvedState) {
      const msg = "State Name or Code is required when Level is STATE.";
      rowErrors.push(msg);
      errors.push({ row: rowNum, examName, field: "state", message: msg });
    }
    if (isCentral && resolvedState) {
      const msg = `Level "${level}" is Central/National, so State ("${resolvedState.name}") must be blank/All India — or set Level to STATE.`;
      rowErrors.push(msg);
      errors.push({ row: rowNum, examName, field: "level", message: msg });
    }

    let examMode = String(norm.examMode || "ONLINE").trim().toUpperCase();
    if (examMode === "CBT") examMode = "ONLINE";
    if (!VALID_MODES.has(examMode)) examMode = "ONLINE";

    let status = String(norm.status || "PUBLISHED").trim().toUpperCase();
    if (!VALID_STATUSES.has(status)) status = "PUBLISHED";

    const appStart = parseDateVal(norm.applicationStart);
    const appEnd = parseDateVal(norm.applicationEnd);
    const exDate = parseDateVal(norm.examDate);
    const resDate = parseDateVal(norm.resultDate);
    const counDate = parseDateVal(norm.counsellingDate);
    if (appStart.invalid) rowErrors.push("Invalid Application Start Date");
    if (appEnd.invalid) rowErrors.push("Invalid Application End Date");
    if (exDate.invalid) rowErrors.push("Invalid Exam Date");
    if (resDate.invalid) rowErrors.push("Invalid Result Date");
    if (counDate.invalid) rowErrors.push("Invalid Counselling Date");

    const feeNum = norm.applicationFee !== "" && norm.applicationFee !== undefined
      ? Number(String(norm.applicationFee).replace(/[₹,\s]/g, ""))
      : undefined;
    const applicationFee = feeNum !== undefined && !isNaN(feeNum) && feeNum >= 0 ? feeNum : undefined;

    const marksNum = norm.totalMarks !== "" && norm.totalMarks !== undefined
      ? Math.round(Number(String(norm.totalMarks).replace(/[,\s]/g, "")))
      : undefined;
    const totalMarks = marksNum !== undefined && !isNaN(marksNum) && marksNum >= 0 ? marksNum : undefined;

    const splitList = (v: any, re: RegExp) =>
      String(v || "").split(re).map((s) => s.trim()).filter(Boolean);

    const syllabus = splitList(norm.syllabus, /[,|;]+/);
    const importantBooks = splitList(norm.importantBooks, /[,|;]+/);
    const faqs = String(norm.faqs || "")
      .split("|")
      .map((pair) => {
        const [q, ...rest] = pair.split("::");
        return { question: (q || "").trim(), answer: rest.join("::").trim() };
      })
      .filter((f) => f.question && f.answer);

    const scopeLabel = resolvedState
      ? `${resolvedState.name} State Level`
      : level === "CENTRAL"
        ? "Central Level"
        : "National Level";
    const conducting = String(norm.conductedBy || "").trim() || "Authorized Examination Body";
    const seoTitle =
      String(norm.seoTitle || "").trim() ||
      (autoEnrichSeo && examName ? `${examName}: Exam Date, Eligibility, Syllabus & Pattern`.slice(0, 68) : "");
    const seoDescription =
      String(norm.seoDescription || "").trim() ||
      (autoEnrichSeo && examName
        ? `Complete ${examName} (${scopeLabel}) guide by ${conducting}. Check dates, eligibility, fee, syllabus & colleges.`.slice(0, 160)
        : "");
    const seoKeywords = splitList(norm.seoKeywords, /[,|;]+/);
    const aiSummary =
      String(norm.aiSummary || "").trim() ||
      (autoEnrichSeo && examName ? `${examName} is a ${scopeLabel.toLowerCase()} entrance exam conducted by ${conducting} in ${examMode} mode.` : "");
    const tldr =
      String(norm.tldr || "").trim() ||
      (autoEnrichSeo && examName ? `${examName} (${scopeLabel}) by ${conducting} | ${examMode}` : "");
    const keyTakeaways = splitList(norm.keyTakeaways, /[|;]+/);
    const voiceQueries = splitList(norm.voiceQueries, /[|;]+/);
    const geoSummary =
      String(norm.geoSummary || "").trim() ||
      (autoEnrichSeo && examName ? `${examName} is overseen by ${conducting} for ${resolvedState ? `${resolvedState.name}, India` : "All India"}.` : "");
    const geoEntityTags = splitList(norm.geoEntityTags, /[,|;]+/);
    const geoTargetRegion =
      String(norm.geoTargetRegion || "").trim() ||
      (resolvedState ? `${resolvedState.name}, India` : "All India (Central / National)");
    const citations = splitList(norm.citations, /[|,;]+/);

    const seoScore = Math.min(100, (seoTitle ? 45 : 25) + (seoDescription ? 25 : 0) + (seoKeywords.length >= 2 || autoEnrichSeo ? 20 : 0) + 10);
    const aeoScore = Math.min(100, (aiSummary ? 45 : 20) + (tldr ? 15 : 0) + (keyTakeaways.length >= 2 || autoEnrichSeo ? 20 : 0) + (faqs.length >= 1 || autoEnrichSeo ? 20 : 0));
    const geoScore = Math.min(100, (geoSummary ? 45 : 20) + (geoEntityTags.length >= 2 || autoEnrichSeo ? 25 : 0) + (geoTargetRegion ? 15 : 0) + (citations.length >= 1 || norm.officialWebsite || autoEnrichSeo ? 15 : 0));

    let action: BulkExamPreviewRow["action"] = rowErrors.length > 0 ? "INVALID" : "CREATE";
    let isExistingDuplicate = false;
    let duplicateOfRow: number | undefined;
    let existingExamName: string | undefined;
    let existingExamId: string | undefined;

    if (rowErrors.length === 0 && examName) {
      const stateId = resolvedState?.id || null;
      const fileDup = seenInFile.find((p) =>
        isDuplicateExamScopeClient({ examName, stateId }, { examName: p.examName, stateId: p.stateId }),
      );
      if (fileDup) {
        action = "DUPLICATE";
        duplicateOfRow = fileDup.rowIndex;
        existingExamName = fileDup.examName;
        duplicates.push({
          row: rowNum,
          examName,
          level,
          stateName: resolvedState?.name || null,
          existingExamName: fileDup.examName,
          duplicateOfRow: fileDup.rowIndex,
          source: "FILE",
          message: `Duplicate of Row ${fileDup.rowIndex} ("${fileDup.examName}") in uploaded sheet.`,
        });
      } else {
        seenInFile.push({ rowIndex: rowNum, examName, stateId });
        const dbDup = existingExams.find((ex) =>
          isDuplicateExamScopeClient({ examName, stateId }, { examName: ex.examName, stateId: ex.stateId }),
        );
        if (dbDup) {
          action = "DUPLICATE";
          isExistingDuplicate = true;
          existingExamId = dbDup.id;
          existingExamName = dbDup.examName;
          duplicates.push({
            row: rowNum,
            examName,
            level,
            stateName: resolvedState?.name || null,
            existingExamId: dbDup.id,
            existingExamName: dbDup.examName,
            source: "DATABASE",
            message: `Exam "${dbDup.examName}" already exists in database.`,
          });
        }
      }
    }

    if (action === "INVALID") invalidRows++;
    else if (action === "DUPLICATE") {
      duplicateRows++;
      if (isExistingDuplicate) rowsToUpdate++;
      validRows++;
    } else {
      rowsToCreate++;
      validRows++;
    }

    if (rowErrors.length === 0) {
      if (isCentral) centralCount++;
      else if (level === "STATE") stateCount++;
    }
    totalSeo += seoScore;
    totalAeo += aeoScore;
    totalGeo += geoScore;
    scoredCount++;

    previewRows.push({
      rowIndex: rowNum,
      action,
      isExistingDuplicate,
      duplicateOfRow,
      existingExamName,
      examName: examName || `(Row ${rowNum})`,
      category,
      level,
      stateName: resolvedState?.name || null,
      examMode,
      conductedBy: String(norm.conductedBy || "").trim() || undefined,
      examDate: exDate.iso ? exDate.iso.split("T")[0] : null,
      applicationFee: applicationFee ?? null,
      status,
      seoScore,
      aeoScore,
      geoScore,
      overallSeoScore: Math.round((seoScore + aeoScore + geoScore) / 3),
      errors: rowErrors,
      sanitizedData:
        rowErrors.length === 0 && !(action === "DUPLICATE" && !isExistingDuplicate)
          ? {
              rowIndex: rowNum,
              existingExamId,
              examName,
              category,
              level,
              stateId: resolvedState?.id || undefined,
              stateName: resolvedState?.name || null,
              conductedBy: String(norm.conductedBy || "").trim() || undefined,
              examMode,
              officialWebsite: String(norm.officialWebsite || "").trim() || undefined,
              description: String(norm.description || "").trim() || undefined,
              applicationStart: appStart.iso || undefined,
              applicationEnd: appEnd.iso || undefined,
              examDate: exDate.iso || undefined,
              resultDate: resDate.iso || undefined,
              counsellingDate: counDate.iso || undefined,
              eligibility: String(norm.eligibility || "").trim() || undefined,
              qualification: String(norm.qualification || "").trim() || undefined,
              ageLimit: String(norm.ageLimit || "").trim() || undefined,
              applicationFee,
              pattern: String(norm.pattern || "").trim() || undefined,
              totalMarks,
              duration: String(norm.duration || "").trim() || undefined,
              syllabus,
              preparationTips: String(norm.preparationTips || "").trim() || undefined,
              importantBooks,
              faqs,
              status,
              featured: ["TRUE", "YES", "1"].includes(String(norm.featured || "").trim().toUpperCase()),
              seoTitle: seoTitle || undefined,
              seoDescription: seoDescription || undefined,
              seoKeywords,
              canonicalUrl: String(norm.canonicalUrl || "").trim() || undefined,
              metaRobots: String(norm.metaRobots || "").trim() || "index, follow",
              ogTitle: String(norm.ogTitle || "").trim() || undefined,
              ogDescription: String(norm.ogDescription || "").trim() || undefined,
              aiSummary: aiSummary || undefined,
              tldr: tldr || undefined,
              keyTakeaways,
              voiceQueries,
              geoSummary: geoSummary || undefined,
              geoEntityTags,
              geoTargetRegion,
              citations,
              autoOptimizeSeo: autoEnrichSeo,
            }
          : undefined,
    });
  });

  return {
    totalRows: rawRows.length,
    validRows,
    invalidRows,
    duplicateRows,
    rowsToCreate,
    rowsToUpdate,
    centralCount,
    stateCount,
    avgSeoScore: scoredCount ? Math.round(totalSeo / scoredCount) : 0,
    avgAeoScore: scoredCount ? Math.round(totalAeo / scoredCount) : 0,
    avgGeoScore: scoredCount ? Math.round(totalGeo / scoredCount) : 0,
    errors,
    duplicates,
    previewRows,
  };
}

export async function executeExamImportClient(
  rows: any[],
  updateStrategy: "SKIP_EXISTING" | "UPDATE_EXISTING",
  existingExams: Exam[],
  createExamFn: (payload: any) => Promise<Exam>,
  updateExamFn: (id: string, payload: any) => Promise<Exam>,
): Promise<BulkExamImportResponse> {
  const items: BulkExamImportResponse["items"] = [];
  const processed: Array<{ examName: string; stateId?: string | null }> = [];
  let successfullyCreated = 0;
  let successfullyUpdated = 0;
  let skipped = 0;
  let failed = 0;
  let duplicateRecords = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = row?.rowIndex || i + 2;
    const examName = String(row?.examName || "").trim();
    const stateId = row?.stateId || null;

    if (!examName) {
      failed++;
      items.push({
        row: rowNum,
        examName: `(Row ${rowNum})`,
        level: row?.level || "NATIONAL",
        stateName: row?.stateName || null,
        status: "FAILED",
        message: "Missing Exam Name",
      });
      continue;
    }

    const dupInBatch = processed.some((p) =>
      isDuplicateExamScopeClient({ examName, stateId }, { examName: p.examName, stateId: p.stateId }),
    );
    if (dupInBatch) {
      skipped++;
      duplicateRecords++;
      items.push({
        row: rowNum,
        examName,
        level: row?.level || "NATIONAL",
        stateName: row?.stateName || null,
        status: "SKIPPED",
        message: "Duplicate inside batch skipped.",
      });
      continue;
    }

    const dbMatch = existingExams.find((ex) =>
      isDuplicateExamScopeClient({ examName, stateId }, { examName: ex.examName, stateId: ex.stateId }),
    );

    const { rowIndex: _ri, existingExamId: _ee, stateName: _sn, ...payload } = row;

    try {
      if (dbMatch) {
        duplicateRecords++;
        if (updateStrategy === "SKIP_EXISTING") {
          skipped++;
          processed.push({ examName, stateId });
          items.push({
            row: rowNum,
            examName,
            level: row?.level || "NATIONAL",
            stateName: row?.stateName || null,
            status: "SKIPPED",
            examId: dbMatch.id,
            slug: dbMatch.slug,
            message: `Already exists ("${dbMatch.examName}"). Skipped.`,
          });
          continue;
        }
        const updated = await updateExamFn(dbMatch.id, payload);
        successfullyUpdated++;
        processed.push({ examName, stateId });
        items.push({
          row: rowNum,
          examName,
          level: row?.level || "NATIONAL",
          stateName: row?.stateName || null,
          status: "UPDATED",
          examId: updated?.id || dbMatch.id,
          slug: updated?.slug || dbMatch.slug,
          message: "Updated existing exam record.",
        });
        continue;
      }

      const created = await createExamFn(payload);
      successfullyCreated++;
      processed.push({ examName, stateId });
      existingExams.push(created);
      items.push({
        row: rowNum,
        examName,
        level: row?.level || "NATIONAL",
        stateName: row?.stateName || null,
        status: "CREATED",
        examId: created?.id,
        slug: created?.slug,
        message: "Created successfully.",
      });
    } catch (err: any) {
      failed++;
      items.push({
        row: rowNum,
        examName,
        level: row?.level || "NATIONAL",
        stateName: row?.stateName || null,
        status: "FAILED",
        message: err?.apiError?.userMessage || err?.response?.data?.message || err?.message || "Import error",
      });
    }
  }

  const csvCell = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const reportCsv = [
    "Row,Exam Name,Level,State,Status,Slug,Message",
    ...items.map((it) =>
      [it.row, csvCell(it.examName), it.level, csvCell(it.stateName || "All India"), it.status, it.slug || "", csvCell(it.message)].join(","),
    ),
  ].join("\n");

  return {
    totalProcessed: rows.length,
    successfullyCreated,
    successfullyUpdated,
    skipped,
    failed,
    duplicateRecords,
    items,
    reportCsv,
  };
}
