import * as XLSX from "xlsx";
import type {
  BulkScholarshipImportResponse,
  BulkScholarshipPreviewRow,
  BulkScholarshipValidationResponse,
  Scholarship,
} from "../api/scholarships.api";

export interface StateRef {
  id: string;
  name: string;
  code: string;
  type?: string;
}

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

export const SCHOLARSHIP_CLIENT_COLUMNS = [
  { key: "scholarshipName", label: "Scholarship Name *", example1: "NSP Central Sector Scheme of Scholarship", example2: "Bihar Post Matric Scholarship (PMS)", example3: "Reliance Foundation Undergraduate Scholarship" },
  { key: "provider", label: "Provider / Ministry / Organization", example1: "Ministry of Education, Govt. of India", example2: "Education Department, Govt. of Bihar", example3: "Reliance Foundation" },
  { key: "category", label: "Category (Central/State/Private/Corporate/NGO/University)", example1: "Central", example2: "State", example3: "Corporate" },
  { key: "scholarshipType", label: "Type (Merit Based/Need Based/Minority/Sports/Special Ability/General)", example1: "Merit Based", example2: "Need Based", example3: "Merit-cum-Means" },
  { key: "state", label: "State Name or Code (Leave blank or All India for Central/National)", example1: "All India", example2: "Bihar", example3: "All India" },
  { key: "gender", label: "Gender Eligibility (ALL/MALE/FEMALE/OTHER)", example1: "ALL", example2: "ALL", example3: "ALL" },
  { key: "amount", label: "Scholarship Amount (INR)", example1: "20000", example2: "50000", example3: "200000" },
  { key: "percentage", label: "Tuition Coverage (%)", example1: "50", example2: "100", example3: "100" },
  { key: "incomeLimit", label: "Annual Family Income Limit (INR)", example1: "450000", example2: "300000", example3: "1500000" },
  { key: "requiredMarks", label: "Minimum Required Marks (%)", example1: "80", example2: "50", example3: "60" },
  { key: "eligibility", label: "Eligibility Criteria Summary", example1: "Passed Class 12 with 80+ percentile in regular degree courses; family income below ₹4.5 LPA.", example2: "Domicile of Bihar belonging to BC/EBC/SC/ST studying in recognized post-matric institutions.", example3: "First-year full-time UG students across any stream in India with 60%+ in Class 12." },
  { key: "applicationMode", label: "Application Mode (ONLINE/OFFLINE/HYBRID)", example1: "ONLINE", example2: "ONLINE", example3: "ONLINE" },
  { key: "applicationStart", label: "Application Start Date (YYYY-MM-DD)", example1: "2026-08-01", example2: "2026-09-01", example3: "2026-08-15" },
  { key: "applicationEnd", label: "Application Deadline (YYYY-MM-DD)", example1: "2026-10-31", example2: "2026-12-15", example3: "2026-10-15" },
  { key: "renewalRequired", label: "Annual Renewal Required (TRUE/FALSE)", example1: "TRUE", example2: "TRUE", example3: "FALSE" },
  { key: "requiredDocuments", label: "Required Documents (Comma or | Separated)", example1: "Aadhaar Card, Class 12 Marksheet, Income Certificate, Bank Passbook, Bonafide Certificate", example2: "Bihar Domicile Certificate, Caste Certificate, Income Certificate, Fee Receipt, Aadhaar Card", example3: "Class 12 Marksheet, Family Income Proof, Current College Admission Proof, Passport Photo" },
  { key: "officialWebsite", label: "Official Website URL", example1: "https://scholarships.gov.in", example2: "https://pmsonline.bih.nic.in", example3: "https://www.scholarships.reliancefoundation.org" },
  { key: "description", label: "Description & Benefits Overview", example1: "Central Sector Scheme provides ₹12,000 to ₹20,000 per year directly via DBT through NSP.", example2: "Bihar Post Matric Scholarship supports SC, ST, BC, and EBC students with tuition & maintenance grants.", example3: "Reliance Foundation Undergraduate Scholarship awards up to ₹2,00,000 over degree duration." },
  { key: "faqs", label: "FAQs (Question :: Answer | Question :: Answer)", example1: "How is amount disbursed? :: Directly into Aadhaar-linked bank account via DBT. | Is renewal needed? :: Yes, 50% marks and 75% attendance required annually.", example2: "Who can apply for Bihar PMS? :: Permanent Bihar residents from SC/ST/BC/EBC categories. | Where to apply? :: Online at pmsonline.bih.nic.in.", example3: "Is aptitude test required? :: Yes, online aptitude test is part of selection. | Can it be combined? :: Subject to foundation norms." },
  { key: "status", label: "Status (PUBLISHED/DRAFT)", example1: "PUBLISHED", example2: "PUBLISHED", example3: "PUBLISHED" },
  { key: "featured", label: "Featured (TRUE/FALSE)", example1: "TRUE", example2: "TRUE", example3: "TRUE" },
  { key: "seoTitle", label: "SEO Meta Title (50-65 chars)", example1: "NSP Central Sector Scholarship 2026-27: Amount, Eligibility & Apply", example2: "Bihar Post Matric Scholarship 2026-27: PMS Online, Date & Documents", example3: "Reliance Foundation Scholarship 2026-27: ₹2 Lakh Grant & Apply Link" },
  { key: "seoDescription", label: "SEO Meta Description (120-160 chars)", example1: "Apply for NSP Central Sector Scholarship 2026-27 by Ministry of Education. Check ₹20,000/yr grant, eligibility & deadline.", example2: "Complete guide for Bihar Post Matric Scholarship (PMS): apply online, SC/ST/BC/EBC eligibility, documents & last date.", example3: "Apply for Reliance Foundation UG Scholarship 2026-27 up to ₹2,00,000. Check eligibility, aptitude test & deadline." },
  { key: "seoKeywords", label: "SEO Target Keywords (Comma Separated)", example1: "NSP scholarship, Central Sector Scholarship, Ministry of Education scholarship, DBT", example2: "Bihar Post Matric Scholarship, PMS Bihar online, Bihar SC ST BC EBC scholarship", example3: "Reliance Foundation Scholarship, UG scholarship India, 2 lakh scholarship" },
  { key: "canonicalUrl", label: "SEO Canonical URL (Optional - Auto-generated if blank)", example1: "", example2: "", example3: "" },
  { key: "metaRobots", label: "SEO Meta Robots (index, follow / noindex, follow)", example1: "index, follow", example2: "index, follow", example3: "index, follow" },
  { key: "ogTitle", label: "SEO Open Graph Title (Social Share)", example1: "NSP Central Sector Scholarship 2026-27 | Eligibility & Apply", example2: "Bihar Post Matric Scholarship (PMS) | Complete Student Guide", example3: "Reliance Foundation UG Scholarship | Up to ₹2,00,000 Grant" },
  { key: "ogDescription", label: "SEO Open Graph Description (Social Share)", example1: "Official Ministry of Education Central Sector Scholarship details, dates and documents.", example2: "Official Bihar Post Matric Scholarship portal steps, income criteria and last date.", example3: "Merit-cum-means UG scholarship of up to ₹2 Lakhs across India." },
  { key: "aiSummary", label: "AEO Direct Answer / AI Summary (40-60 words for Featured Snippets)", example1: "The NSP Central Sector Scholarship by Ministry of Education provides ₹12,000–₹20,000 per year to Class 12 top-20 percentile students with family income under ₹4.5 Lakh via scholarships.gov.in.", example2: "Bihar Post Matric Scholarship (PMS) is a Bihar Government DBT scheme covering tuition and maintenance fees for SC, ST, BC, and EBC students with family income up to ₹3 Lakh per year.", example3: "Reliance Foundation Undergraduate Scholarship grants up to ₹2,00,000 to 5,000 meritorious first-year UG students in India whose household income is below ₹15 Lakh." },
  { key: "tldr", label: "AEO TL;DR One-Line Summary", example1: "Central Govt Merit Aid | ₹12K–₹20K/yr | Income < ₹4.5L | Apply on NSP.", example2: "Bihar State Aid (PMS) | Up to 100% Tuition + Maintenance | SC/ST/BC/EBC | Income < ₹3L.", example3: "Corporate Merit-cum-Means Grant | Up to ₹2,00,000 | First-Year UG | Income < ₹15L." },
  { key: "keyTakeaways", label: "AEO Key Takeaways (| Separated Bullet Points)", example1: "₹12,000/yr for UG & ₹20,000/yr for PG via DBT | Family income below ₹4.5 LPA | Apply on National Scholarship Portal", example2: "Covers SC, ST, BC, and EBC students in Bihar | Tuition + maintenance allowance | Apply via pmsonline.bih.nic.in", example3: "Supports 5,000 UG scholars nationwide | Grant up to ₹2,00,000 | Selection via aptitude test & academics" },
  { key: "voiceQueries", label: "AEO Voice & People-Also-Ask Queries (| Separated)", example1: "What is last date for NSP Central Sector Scholarship? | How much money in CSSS? | Who is eligible for NSP?", example2: "How to apply for Bihar PMS online? | What is Bihar PMS income limit? | Documents needed for PMS Bihar?", example3: "How to apply for Reliance Foundation Scholarship? | What is Reliance UG scholarship amount?" },
  { key: "geoSummary", label: "GEO Citation-Ready Summary (For ChatGPT / Gemini / Perplexity)", example1: "Administered by Ministry of Education (India), the Central Sector Scheme awards 82,000 fresh scholarships annually via DBT.", example2: "Operated by Education Department, Government of Bihar via PMS Portal, Bihar PMS provides statutory fee reimbursement.", example3: "Funded by Reliance Foundation across India, this CSR flagship scholarship provides up to ₹2 Lakhs plus mentorship." },
  { key: "geoEntityTags", label: "GEO Entity Tags (Comma Separated Knowledge Graph Entities)", example1: "National Scholarship Portal, Ministry of Education, Central Sector Scheme, DBT, India", example2: "Bihar Post Matric Scholarship, Government of Bihar, SC ST BC EBC, DBT, Patna", example3: "Reliance Foundation, Undergraduate Scholarship, Merit-cum-Means, India, CSR" },
  { key: "geoTargetRegion", label: "GEO Target Region (e.g. All India / Bihar, Eastern India)", example1: "All India (Central / National)", example2: "Bihar, Eastern India", example3: "All India (National)" },
  { key: "citations", label: "GEO Authoritative Citation Sources (| or Comma Separated)", example1: "https://scholarships.gov.in | Ministry of Education Guidelines", example2: "https://pmsonline.bih.nic.in | Govt. of Bihar Notification", example3: "https://www.scholarships.reliancefoundation.org | Official Prospectus" },
];

export function normalizeScholarshipNameClient(name: string): string {
  return String(name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[()[\]{}]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeScopeClient(stateId?: string | null, state?: string | null): string {
  if (stateId && String(stateId).trim()) return String(stateId).trim().toLowerCase();
  const s = String(state || "").trim().toLowerCase();
  if (!s || ["all india", "national", "central", "pan india", "india", "none", "all"].includes(s)) {
    return "ALL_INDIA";
  }
  return s.replace(/[^a-z0-9]+/g, "_");
}

export function isDuplicateScholarshipScopeClient(
  a: { scholarshipName: string; stateId?: string | null; state?: string | null },
  b: { scholarshipName: string; stateId?: string | null; state?: string | null },
): boolean {
  const nA = normalizeScholarshipNameClient(a.scholarshipName);
  const nB = normalizeScholarshipNameClient(b.scholarshipName);
  if (!nA || !nB || nA !== nB) return false;
  const sA = normalizeScopeClient(a.stateId, a.state);
  const sB = normalizeScopeClient(b.stateId, b.state);
  return sA === sB || sA === "ALL_INDIA" || sB === "ALL_INDIA";
}

export function generateClientScholarshipTemplate(
  format: "xlsx" | "csv",
  statesList: StateRef[] = [],
) {
  const headers = SCHOLARSHIP_CLIENT_COLUMNS.map((c) => c.label);
  const row1 = SCHOLARSHIP_CLIENT_COLUMNS.map((c) => c.example1);
  const row2 = SCHOLARSHIP_CLIENT_COLUMNS.map((c) => c.example2);
  const row3 = SCHOLARSHIP_CLIENT_COLUMNS.map((c) => c.example3);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, row1, row2, row3]);
  ws["!cols"] = SCHOLARSHIP_CLIENT_COLUMNS.map((c) => ({
    wch: Math.min(Math.max(c.label.length + 2, 26), 54),
  }));
  XLSX.utils.book_append_sheet(wb, ws, "Scholarships Import");

  if (format === "csv") {
    const csvStr = "\ufeff" + XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
    triggerDownload(blob, "swayam_scholarships_bulk_template.csv");
    return;
  }

  const statesForGuide = statesList.length > 0 ? statesList : FALLBACK_STATES;
  const guideRows: string[][] = [
    ["SWAYAM ADMISSION — BULK SCHOLARSHIP IMPORT GUIDE", "", ""],
    ["Rule 1 (Zero Duplicates)", "Each scholarship can only be added ONCE per scope. Duplicate rows inside the Excel/CSV file or already in the database are automatically flagged and skipped.", ""],
    ["Rule 2 (Central vs State)", "For Central/All-India scholarships, leave State blank or 'All India'. For State scholarships, enter a valid State Name or Code below.", ""],
    ["Rule 3 (High-Level SEO / AEO / GEO)", "Fill SEO, AEO & GEO columns for custom search & AI ranking. Blank fields are automatically enriched on import.", ""],
    ["Valid Categories", "Central, State, Private, Corporate, NGO, University", ""],
    ["Valid Types", "Merit Based, Merit-cum-Means, Need Based, Minority, Sports, Special Ability, Women / Girl Child, General", ""],
    ["Valid Gender & Mode", "Gender: ALL, MALE, FEMALE, OTHER | Mode: ONLINE, OFFLINE, HYBRID", ""],
    ["", "", ""],
    ["VALID INDIAN STATES & UNION TERRITORIES", "State Code", "Type"],
    ...statesForGuide.map((s) => [s.name, s.code, s.type || "STATE"]),
  ];

  const guideWs = XLSX.utils.aoa_to_sheet(guideRows);
  guideWs["!cols"] = [{ wch: 44 }, { wch: 68 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, guideWs, "States & Guide");

  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, "swayam_scholarships_bulk_template.xlsx");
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
  if (["scholarship name", "scholarshipname", "name"].includes(clean)) return "scholarshipName";
  if (["provider", "provider ministry organization", "organization", "ministry"].includes(clean)) return "provider";
  if (clean === "category") return "category";
  if (clean === "type" || clean === "scholarship type") return "scholarshipType";
  if (["state", "state name", "state name or code", "state code"].includes(clean)) return "state";
  if (clean === "gender" || clean === "gender eligibility") return "gender";
  if (["scholarship amount", "amount", "grant amount"].includes(clean)) return "amount";
  if (clean === "tuition coverage" || clean === "percentage") return "percentage";
  if (["annual family income limit", "family income limit", "income limit"].includes(clean)) return "incomeLimit";
  if (["minimum required marks", "required marks", "min marks"].includes(clean)) return "requiredMarks";
  if (["eligibility criteria summary", "eligibility"].includes(clean)) return "eligibility";
  if (clean === "application mode" || clean === "mode") return "applicationMode";
  if (["application start date", "application start"].includes(clean)) return "applicationStart";
  if (["application deadline", "application end date", "application end", "deadline"].includes(clean)) return "applicationEnd";
  if (["annual renewal required", "renewal required", "renewal"].includes(clean)) return "renewalRequired";
  if (clean === "required documents" || clean === "documents") return "requiredDocuments";
  if (["official website url", "official website", "website"].includes(clean)) return "officialWebsite";
  if (["description benefits overview", "description", "overview"].includes(clean)) return "description";
  if (clean === "faqs" || clean === "faq") return "faqs";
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

export async function validateScholarshipUploadClient(
  file: File,
  autoEnrichSeo: boolean,
  statesList: StateRef[],
  existingScholarships: Scholarship[],
): Promise<BulkScholarshipValidationResponse> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", cellDates: true });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes("scholarship")) || wb.SheetNames[0];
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

  const errors: BulkScholarshipValidationResponse["errors"] = [];
  const duplicates: BulkScholarshipValidationResponse["duplicates"] = [];
  const previewRows: BulkScholarshipPreviewRow[] = [];
  const seenInFile: Array<{ rowIndex: number; scholarshipName: string; stateId: string | null; state: string | null }> = [];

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
    const scholarshipName = String(norm.scholarshipName || "").trim();
    if (!scholarshipName) {
      rowErrors.push("Scholarship Name is required.");
      errors.push({ row: rowNum, scholarshipName: "", field: "scholarshipName", message: "Scholarship Name is required." });
    }

    const rawState = String(norm.state || "").trim();
    const isAllIndia =
      !rawState ||
      ["all india", "national", "central", "pan india", "india", "none", "na", "n/a", "-"].includes(rawState.toLowerCase());
    let resolvedState: StateRef | null = null;
    if (!isAllIndia) {
      resolvedState = resolveState(rawState);
      if (!resolvedState) {
        const msg = `Unknown state "${rawState}". Use a valid State Name/Code or leave blank for All India.`;
        rowErrors.push(msg);
        errors.push({ row: rowNum, scholarshipName, field: "state", message: msg });
      }
    }

    const rawCat = String(norm.category || "").trim();
    const category = rawCat
      ? rawCat.toLowerCase().includes("state")
        ? "State"
        : rawCat.toLowerCase().includes("central") || rawCat.toLowerCase().includes("govt")
          ? "Central"
          : rawCat.toLowerCase().includes("corp")
            ? "Corporate"
            : rawCat.toLowerCase().includes("ngo")
              ? "NGO"
              : rawCat.toLowerCase().includes("univ")
                ? "University"
                : rawCat.toLowerCase().includes("priv")
                  ? "Private"
                  : rawCat
      : resolvedState
        ? "State"
        : "Central";

    const scholarshipType = String(norm.scholarshipType || "Merit Based").trim();
    const rawGender = String(norm.gender || "ALL").trim().toUpperCase();
    const gender = ["FEMALE", "GIRL", "GIRLS", "WOMEN"].includes(rawGender)
      ? "FEMALE"
      : ["MALE", "BOY", "BOYS"].includes(rawGender)
        ? "MALE"
        : rawGender === "OTHER"
          ? "OTHER"
          : "ALL";
    const rawMode = String(norm.applicationMode || "ONLINE").trim().toUpperCase();
    const applicationMode = rawMode.includes("OFFLINE") ? "OFFLINE" : rawMode.includes("HYBRID") ? "HYBRID" : "ONLINE";

    let status = String(norm.status || "PUBLISHED").trim().toUpperCase();
    if (!VALID_STATUSES.has(status)) status = "PUBLISHED";

    const appStart = parseDateVal(norm.applicationStart);
    const appEnd = parseDateVal(norm.applicationEnd);
    if (appStart.invalid) rowErrors.push("Invalid Application Start Date");
    if (appEnd.invalid) rowErrors.push("Invalid Application Deadline");

    const parseOptNum = (v: any) => {
      if (v === "" || v === undefined || v === null) return undefined;
      const n = Number(String(v).replace(/[₹,\s]/g, ""));
      return !isNaN(n) && n >= 0 ? n : undefined;
    };
    const amount = parseOptNum(norm.amount);
    const incomeLimit = parseOptNum(norm.incomeLimit);
    const requiredMarks = parseOptNum(norm.requiredMarks);
    const percentage = parseOptNum(norm.percentage);

    const splitList = (v: any, re: RegExp) =>
      String(v || "").split(re).map((s) => s.trim()).filter(Boolean);

    const requiredDocuments = splitList(norm.requiredDocuments, /[,|;]+/);
    const faqs = String(norm.faqs || "")
      .split("|")
      .map((pair) => {
        const [q, ...rest] = pair.split("::");
        return { question: (q || "").trim(), answer: rest.join("::").trim() };
      })
      .filter((f) => f.question && f.answer);

    const stateNameForSave = resolvedState ? resolvedState.name : "All India";
    const provider = String(norm.provider || "").trim() || "Authorized Scholarship Body";
    const seoTitle =
      String(norm.seoTitle || "").trim() ||
      (autoEnrichSeo && scholarshipName ? `${scholarshipName}: Eligibility, Amount & Apply`.slice(0, 68) : "");
    const seoDescription =
      String(norm.seoDescription || "").trim() ||
      (autoEnrichSeo && scholarshipName
        ? `Apply for ${scholarshipName} by ${provider}. Check amount, income limit, documents & deadline.`.slice(0, 160)
        : "");
    const seoKeywords = splitList(norm.seoKeywords, /[,|;]+/);
    const aiSummary =
      String(norm.aiSummary || "").trim() ||
      (autoEnrichSeo && scholarshipName
        ? `${scholarshipName} is a ${category.toLowerCase()} scholarship offered by ${provider}${amount ? ` providing ₹${amount.toLocaleString("en-IN")}` : ""}.`
        : "");
    const tldr =
      String(norm.tldr || "").trim() ||
      (autoEnrichSeo && scholarshipName ? `${scholarshipName} by ${provider} | ${stateNameForSave}` : "");
    const keyTakeaways = splitList(norm.keyTakeaways, /[|;]+/);
    const voiceQueries = splitList(norm.voiceQueries, /[|;]+/);
    const geoSummary =
      String(norm.geoSummary || "").trim() ||
      (autoEnrichSeo && scholarshipName ? `${scholarshipName} is administered by ${provider} for eligible students in ${stateNameForSave}.` : "");
    const geoEntityTags = splitList(norm.geoEntityTags, /[,|;]+/);
    const geoTargetRegion =
      String(norm.geoTargetRegion || "").trim() ||
      (resolvedState ? `${resolvedState.name}, India` : "All India (Central / National)");
    const citations = splitList(norm.citations, /[|,;]+/);

    const seoScore = Math.min(100, (seoTitle ? 45 : 25) + (seoDescription ? 25 : 0) + (seoKeywords.length >= 2 || autoEnrichSeo ? 20 : 0) + 10);
    const aeoScore = Math.min(100, (aiSummary ? 45 : 20) + (tldr ? 15 : 0) + (keyTakeaways.length >= 2 || autoEnrichSeo ? 20 : 0) + (faqs.length >= 1 || autoEnrichSeo ? 20 : 0));
    const geoScore = Math.min(100, (geoSummary ? 45 : 20) + (geoEntityTags.length >= 2 || autoEnrichSeo ? 25 : 0) + (geoTargetRegion ? 15 : 0) + (citations.length >= 1 || norm.officialWebsite || autoEnrichSeo ? 15 : 0));

    let action: BulkScholarshipPreviewRow["action"] = rowErrors.length > 0 ? "INVALID" : "CREATE";
    let isExistingDuplicate = false;
    let duplicateOfRow: number | undefined;
    let existingScholarshipName: string | undefined;
    let existingScholarshipId: string | undefined;

    if (rowErrors.length === 0 && scholarshipName) {
      const stateId = resolvedState?.id || null;
      const fileDup = seenInFile.find((p) =>
        isDuplicateScholarshipScopeClient(
          { scholarshipName, stateId, state: stateNameForSave },
          { scholarshipName: p.scholarshipName, stateId: p.stateId, state: p.state },
        ),
      );
      if (fileDup) {
        action = "DUPLICATE";
        duplicateOfRow = fileDup.rowIndex;
        existingScholarshipName = fileDup.scholarshipName;
        duplicates.push({
          row: rowNum,
          scholarshipName,
          category,
          stateName: stateNameForSave,
          existingScholarshipName: fileDup.scholarshipName,
          duplicateOfRow: fileDup.rowIndex,
          source: "FILE",
          message: `Duplicate of Row ${fileDup.rowIndex} ("${fileDup.scholarshipName}") in uploaded file.`,
        });
      } else {
        seenInFile.push({ rowIndex: rowNum, scholarshipName, stateId, state: stateNameForSave });
        const dbDup = existingScholarships.find((ex) =>
          isDuplicateScholarshipScopeClient(
            { scholarshipName, stateId, state: stateNameForSave },
            { scholarshipName: ex.scholarshipName, stateId: ex.stateId, state: ex.state },
          ),
        );
        if (dbDup) {
          action = "DUPLICATE";
          isExistingDuplicate = true;
          existingScholarshipId = dbDup.id;
          existingScholarshipName = dbDup.scholarshipName;
          duplicates.push({
            row: rowNum,
            scholarshipName,
            category,
            stateName: stateNameForSave,
            existingScholarshipId: dbDup.id,
            existingScholarshipName: dbDup.scholarshipName,
            source: "DATABASE",
            message: `Scholarship "${dbDup.scholarshipName}" already exists in database.`,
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
      if (resolvedState || category === "State") stateCount++;
      else centralCount++;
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
      existingScholarshipName,
      scholarshipName: scholarshipName || `(Row ${rowNum})`,
      provider: String(norm.provider || "").trim() || undefined,
      category,
      scholarshipType,
      stateName: stateNameForSave,
      amount: amount ?? null,
      applicationEnd: appEnd.iso ? appEnd.iso.split("T")[0] : null,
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
              existingScholarshipId,
              scholarshipName,
              provider: String(norm.provider || "").trim() || undefined,
              description: String(norm.description || "").trim() || undefined,
              scholarshipType,
              category,
              gender,
              state: stateNameForSave,
              stateId: resolvedState?.id || undefined,
              states: resolvedState ? [resolvedState.name] : [],
              country: "India",
              incomeLimit,
              requiredMarks,
              eligibility: String(norm.eligibility || "").trim() || undefined,
              amount,
              currency: "INR",
              percentage,
              applicationMode,
              applicationStart: appStart.iso || undefined,
              applicationEnd: appEnd.iso || undefined,
              renewalRequired: ["TRUE", "YES", "1"].includes(String(norm.renewalRequired || "").trim().toUpperCase()),
              requiredDocuments,
              officialWebsite: String(norm.officialWebsite || "").trim() || undefined,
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

export async function executeScholarshipImportClient(
  rows: any[],
  updateStrategy: "SKIP_EXISTING" | "UPDATE_EXISTING",
  existingScholarships: Scholarship[],
  createFn: (payload: any) => Promise<Scholarship>,
  updateFn: (id: string, payload: any) => Promise<Scholarship>,
): Promise<BulkScholarshipImportResponse> {
  const items: BulkScholarshipImportResponse["items"] = [];
  const processed: Array<{ scholarshipName: string; stateId?: string | null; state?: string | null }> = [];
  let successfullyCreated = 0;
  let successfullyUpdated = 0;
  let skipped = 0;
  let failed = 0;
  let duplicateRecords = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = row?.rowIndex || i + 2;
    const scholarshipName = String(row?.scholarshipName || "").trim();
    const stateId = row?.stateId || null;
    const state = row?.state || "All India";
    const category = row?.category || "Central";

    if (!scholarshipName) {
      failed++;
      items.push({
        row: rowNum,
        scholarshipName: `(Row ${rowNum})`,
        category,
        stateName: state,
        status: "FAILED",
        message: "Missing Scholarship Name",
      });
      continue;
    }

    const dupInBatch = processed.some((p) =>
      isDuplicateScholarshipScopeClient(
        { scholarshipName, stateId, state },
        { scholarshipName: p.scholarshipName, stateId: p.stateId, state: p.state },
      ),
    );
    if (dupInBatch) {
      skipped++;
      duplicateRecords++;
      items.push({
        row: rowNum,
        scholarshipName,
        category,
        stateName: state,
        status: "SKIPPED",
        message: "Duplicate inside batch skipped.",
      });
      continue;
    }

    const dbMatch = existingScholarships.find((ex) =>
      isDuplicateScholarshipScopeClient(
        { scholarshipName, stateId, state },
        { scholarshipName: ex.scholarshipName, stateId: ex.stateId, state: ex.state },
      ),
    );

    const { rowIndex: _ri, existingScholarshipId: _es, ...payload } = row;

    try {
      if (dbMatch) {
        duplicateRecords++;
        if (updateStrategy === "SKIP_EXISTING") {
          skipped++;
          processed.push({ scholarshipName, stateId, state });
          items.push({
            row: rowNum,
            scholarshipName,
            category,
            stateName: state,
            status: "SKIPPED",
            scholarshipId: dbMatch.id,
            slug: dbMatch.slug,
            message: `Already exists ("${dbMatch.scholarshipName}"). Skipped.`,
          });
          continue;
        }
        const updated = await updateFn(dbMatch.id, payload);
        successfullyUpdated++;
        processed.push({ scholarshipName, stateId, state });
        items.push({
          row: rowNum,
          scholarshipName,
          category,
          stateName: state,
          status: "UPDATED",
          scholarshipId: updated?.id || dbMatch.id,
          slug: updated?.slug || dbMatch.slug,
          message: "Updated existing scholarship.",
        });
        continue;
      }

      const created = await createFn(payload);
      successfullyCreated++;
      processed.push({ scholarshipName, stateId, state });
      existingScholarships.push(created);
      items.push({
        row: rowNum,
        scholarshipName,
        category,
        stateName: state,
        status: "CREATED",
        scholarshipId: created?.id,
        slug: created?.slug,
        message: "Created successfully.",
      });
    } catch (err: any) {
      failed++;
      items.push({
        row: rowNum,
        scholarshipName,
        category,
        stateName: state,
        status: "FAILED",
        message: err?.apiError?.userMessage || err?.response?.data?.message || err?.message || "Import error",
      });
    }
  }

  const csvCell = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const reportCsv = [
    "Row,Scholarship Name,Category,State,Status,Slug,Message",
    ...items.map((it) =>
      [it.row, csvCell(it.scholarshipName), csvCell(it.category), csvCell(it.stateName || "All India"), it.status, it.slug || "", csvCell(it.message)].join(","),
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
