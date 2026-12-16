export const EDUCATION_LEVELS = [
  "10th",
  "12th",
  "Diploma",
  "Undergraduate",
  "Postgraduate",
  "Doctorate",
  "Other",
] as const;

export const EDUCATION_LEVEL_LABELS: Record<string, string> = {
  "10th": "10th (Matric)",
  "12th": "12th Pass",
  Diploma: "Diploma / Polytechnic",
  Undergraduate: "Undergraduate (Pursuing / Completed)",
  Postgraduate: "Postgraduate",
  Doctorate: "Doctorate",
  Other: "Other",
};

export const STREAMS = [
  "Science PCM",
  "Science PCB",
  "Science PCMB",
  "Commerce with Maths",
  "Commerce without Maths",
  "Arts / Humanities",
  "Vocational / Agriculture",
  "Other",
  "Not Applicable",
] as const;

export const BUDGET_OPTIONS = [
  "Below ₹1L",
  "₹1L–₹2L",
  "₹2L–₹3L",
  "₹3L–₹5L",
  "₹5L+",
] as const;

/**
 * Dynamically computes passing years relative to the current system year.
 * Future-proof: In 2026 it produces [2028, 2027, 2026, 2025, ..., 2014],
 * in 2027 it automatically produces [2029, 2028, 2027, ...], requiring 0 manual code updates.
 */
export function getDynamicPassingYears(): number[] {
  const currentYear = new Date().getFullYear();
  const maxYear = currentYear + 2; // e.g. 2028 when currentYear is 2026
  const totalYears = 16;
  return Array.from({ length: totalYears }, (_, i) => maxYear - i);
}

/**
 * PDF Section 7 & Section 2/6: Stream / Background choices per Education Level.
 */
export const EDUCATION_LEVEL_STREAMS: Record<string, string[]> = {
  "10th": ["General / All Subjects", "Not Applicable"],
  "12th": [
    "Science PCM",
    "Science PCB",
    "Science PCMB",
    "Commerce with Maths",
    "Commerce without Maths",
    "Arts / Humanities",
    "Vocational / Agriculture",
    "Other",
  ],
  Diploma: [
    "Engineering / Polytechnic",
    "Medical / Paramedical",
    "Pharmacy",
    "Hotel Management",
    "Design & Fashion",
    "Vocational / Agriculture",
    "Other",
  ],
  Undergraduate: [
    "B.Tech / B.E.",
    "BCA / B.Sc CS / IT",
    "B.Com / BBA / BMS / Economics",
    "BA / Humanities / Social Sciences",
    "MBBS / BDS / AYUSH / Nursing / Allied Health",
    "B.Pharm",
    "B.Des / BFA / Media",
    "Hotel Management / Hospitality",
    "Science (B.Sc)",
    "Law (LL.B)",
    "Other",
  ],
  Postgraduate: [
    "Engineering & Technology",
    "Management",
    "Computer Applications",
    "Commerce, Accounting & Finance",
    "Science",
    "Arts, Humanities & Social Sciences",
    "Pharmacy",
    "Medical & Allied Health",
    "Law",
    "Design & Media",
    "Education & Teaching",
    "Other",
  ],
  Doctorate: [
    "Engineering & Technology",
    "Management",
    "Computer Applications",
    "Commerce, Accounting & Finance",
    "Science",
    "Arts, Humanities & Social Sciences",
    "Pharmacy",
    "Medical & Allied Health",
    "Law",
    "Other",
  ],
  Other: ["General", "Other"],
};

export function getStreamsForEducationLevel(level?: string): string[] {
  if (!level) return [...STREAMS];
  const trimmed = level.trim();
  if (EDUCATION_LEVEL_STREAMS[trimmed]) {
    return EDUCATION_LEVEL_STREAMS[trimmed];
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes("10") || lower === "tenth") return EDUCATION_LEVEL_STREAMS["10th"];
  if (lower.includes("diploma") || lower === "polytechnic") return EDUCATION_LEVEL_STREAMS["Diploma"];
  if (lower.includes("12") || lower === "twelfth") return EDUCATION_LEVEL_STREAMS["12th"];
  if (lower.includes("undergrad") || lower === "ug" || lower === "graduation") return EDUCATION_LEVEL_STREAMS["Undergraduate"];
  if (lower.includes("postgrad") || lower === "pg") return EDUCATION_LEVEL_STREAMS["Postgraduate"];
  if (lower.includes("doctor") || lower.includes("phd")) return EDUCATION_LEVEL_STREAMS["Doctorate"];
  return [...STREAMS];
}

export interface CatalogCourseOption {
  name: string;
  level: string;
  category: string;
  aliases?: string[];
}

const STANDARD_12TH_PCM_COURSES: CatalogCourseOption[] = [
  { name: "B.Tech / B.E.", level: "UG", category: "ENGINEERING", aliases: ["b.tech", "b.e.", "btech", "bachelor of technology", "bachelor of engineering"] },
  { name: "B.Arch / B.Plan", level: "UG", category: "ENGINEERING", aliases: ["b.arch", "b.plan", "architecture"] },
  { name: "Diploma / Polytechnic Engineering", level: "DIPLOMA", category: "ENGINEERING", aliases: ["polytechnic", "diploma engineering"] },
  { name: "BCA", level: "UG", category: "COMPUTER_APPLICATIONS", aliases: ["bachelor of computer applications"] },
  { name: "B.Sc. (Computer Science / IT / Physics / Chemistry / Maths)", level: "UG", category: "SCIENCE", aliases: ["b.sc", "bsc"] },
  { name: "B.Pharm", level: "UG", category: "PHARMACY", aliases: ["b.pharm", "bpharm"] },
  { name: "B.Com / B.Com (Hons.)", level: "UG", category: "COMMERCE", aliases: ["b.com", "bcom"] },
  { name: "BBA / BMS", level: "UG", category: "MANAGEMENT", aliases: ["bba", "bms", "bbm"] },
  { name: "Integrated Law (BA LL.B / BBA LL.B / B.Sc LL.B)", level: "INTEGRATED", category: "LAW", aliases: ["ll.b", "llb", "integrated law", "ba llb", "bba llb"] },
  { name: "BA / BA (Hons.)", level: "UG", category: "ARTS", aliases: ["b.a.", "ba "] },
  { name: "B.Des / BFA", level: "UG", category: "DESIGN", aliases: ["b.des", "bfa", "design"] },
  { name: "BHM / B.Sc Hospitality & Hotel Administration", level: "UG", category: "HOTEL_MANAGEMENT", aliases: ["bhm", "bhmct", "hotel management", "hospitality"] },
  { name: "BJMC / BA Journalism & Mass Communication", level: "UG", category: "ARTS", aliases: ["bjmc", "bmm", "journalism"] },
];

const STANDARD_12TH_PCB_COURSES: CatalogCourseOption[] = [
  { name: "MBBS", level: "UG", category: "MEDICAL", aliases: ["mbbs"] },
  { name: "BDS / BAMS / BHMS / BUMS / BSMS", level: "UG", category: "MEDICAL", aliases: ["bds", "bams", "bhms", "bums", "bsms", "ayush"] },
  { name: "B.Sc Nursing", level: "UG", category: "NURSING", aliases: ["nursing", "b.sc nursing"] },
  { name: "BPT / BOT / Allied Health & Paramedical", level: "UG", category: "MEDICAL", aliases: ["bpt", "bot", "physiotherapy", "mlt", "allied health", "paramedical"] },
  { name: "B.Pharm / D.Pharm / Pharm.D", level: "UG", category: "PHARMACY", aliases: ["b.pharm", "d.pharm", "pharm.d", "pharmacy"] },
  { name: "B.Sc. (Hons.) Agriculture & Allied", level: "UG", category: "AGRICULTURE", aliases: ["agriculture", "veterinary"] },
  { name: "B.Sc. (Biology / Biotech / Microbiology / Zoology / Botany)", level: "UG", category: "SCIENCE", aliases: ["b.sc", "bsc"] },
  { name: "BCA", level: "UG", category: "COMPUTER_APPLICATIONS", aliases: ["bca"] },
  { name: "B.Com / B.Com (Hons.)", level: "UG", category: "COMMERCE", aliases: ["b.com", "bcom"] },
  { name: "BBA / BMS", level: "UG", category: "MANAGEMENT", aliases: ["bba", "bms"] },
  { name: "Integrated Law (BA LL.B / BBA LL.B / B.Sc LL.B)", level: "INTEGRATED", category: "LAW", aliases: ["ll.b", "llb", "integrated law"] },
  { name: "BA / BA (Hons.)", level: "UG", category: "ARTS", aliases: ["b.a.", "ba "] },
  { name: "B.Des / BFA", level: "UG", category: "DESIGN", aliases: ["b.des", "bfa"] },
  { name: "BHM / B.Sc Hospitality & Hotel Administration", level: "UG", category: "HOTEL_MANAGEMENT", aliases: ["bhm", "hotel management", "hospitality"] },
];

const STANDARD_12TH_PCMB_COURSES: CatalogCourseOption[] = [
  { name: "B.Tech / B.E.", level: "UG", category: "ENGINEERING", aliases: ["b.tech", "b.e.", "btech"] },
  ...STANDARD_12TH_PCB_COURSES.filter((c) => c.name !== "B.Tech / B.E."),
  { name: "B.Arch / B.Plan", level: "UG", category: "ENGINEERING", aliases: ["b.arch", "b.plan"] },
];

const STANDARD_COMMERCE_MATHS_COURSES: CatalogCourseOption[] = [
  { name: "B.Com / B.Com (Hons.)", level: "UG", category: "COMMERCE", aliases: ["b.com", "bcom"] },
  { name: "BBA / BMS / BBM", level: "UG", category: "MANAGEMENT", aliases: ["bba", "bms", "bbm"] },
  { name: "BCA", level: "UG", category: "COMPUTER_APPLICATIONS", aliases: ["bca"] },
  { name: "Integrated Law (BA LL.B / BBA LL.B / B.Com LL.B)", level: "INTEGRATED", category: "LAW", aliases: ["ll.b", "llb", "integrated law"] },
  { name: "BA / BA (Hons.) (Economics / Humanities)", level: "UG", category: "ARTS", aliases: ["b.a.", "economics"] },
  { name: "B.Des / BFA", level: "UG", category: "DESIGN", aliases: ["b.des", "bfa"] },
  { name: "BHM / B.Sc Hospitality & Hotel Administration", level: "UG", category: "HOTEL_MANAGEMENT", aliases: ["bhm", "hotel management", "hospitality"] },
  { name: "BJMC / BA Journalism & Mass Communication", level: "UG", category: "ARTS", aliases: ["bjmc", "journalism"] },
];

const STANDARD_COMMERCE_NO_MATHS_COURSES: CatalogCourseOption[] = [
  { name: "B.Com / B.Com (Hons.)", level: "UG", category: "COMMERCE", aliases: ["b.com", "bcom"] },
  { name: "BBA / BMS / BBM", level: "UG", category: "MANAGEMENT", aliases: ["bba", "bms", "bbm"] },
  { name: "Integrated Law (BA LL.B / BBA LL.B / B.Com LL.B)", level: "INTEGRATED", category: "LAW", aliases: ["ll.b", "llb", "integrated law"] },
  { name: "BA / BSW / Social Sciences", level: "UG", category: "ARTS", aliases: ["b.a.", "bsw"] },
  { name: "B.Des / BFA", level: "UG", category: "DESIGN", aliases: ["b.des", "bfa"] },
  { name: "BHM / B.Sc Hospitality & Hotel Administration", level: "UG", category: "HOTEL_MANAGEMENT", aliases: ["bhm", "hotel management", "hospitality"] },
  { name: "BJMC / BA Journalism & Mass Communication", level: "UG", category: "ARTS", aliases: ["bjmc", "journalism"] },
];

const STANDARD_ARTS_COURSES: CatalogCourseOption[] = [
  { name: "BA / BA (Hons.)", level: "UG", category: "ARTS", aliases: ["b.a.", "ba "] },
  { name: "BSW (Bachelor of Social Work)", level: "UG", category: "ARTS", aliases: ["bsw", "social work"] },
  { name: "Integrated Law (BA LL.B / BBA LL.B / BLS LL.B)", level: "INTEGRATED", category: "LAW", aliases: ["ll.b", "llb", "integrated law"] },
  { name: "BBA / Management", level: "UG", category: "MANAGEMENT", aliases: ["bba", "bms"] },
  { name: "BJMC / BA Journalism & Mass Communication", level: "UG", category: "ARTS", aliases: ["bjmc", "bmm", "journalism"] },
  { name: "B.Des / BFA", level: "UG", category: "DESIGN", aliases: ["b.des", "bfa"] },
  { name: "BHM / B.Sc Hospitality & Hotel Administration", level: "UG", category: "HOTEL_MANAGEMENT", aliases: ["bhm", "hotel management", "hospitality"] },
  { name: "4-Year Integrated Teacher Education (ITEP)", level: "INTEGRATED", category: "EDUCATION", aliases: ["itep", "education"] },
];

/**
 * PDF Sections 4 & 6: Returns standard course families eligible for a given Education Level + Stream.
 * Used in ApplyNowPage alongside published DB courses so all PDF pathways & specializations are selectable.
 */
export function getCatalogCoursesForLevelAndStream(
  educationLevel?: string,
  stream?: string,
): CatalogCourseOption[] {
  const lvl = (educationLevel || "").trim().toLowerCase();
  const st = (stream || "").trim().toLowerCase();

  if (lvl.includes("10")) {
    return [
      { name: "Diploma / Polytechnic Engineering", level: "DIPLOMA", category: "ENGINEERING", aliases: ["polytechnic", "diploma"] },
      { name: "ITI Trades & Vocational Certificate", level: "CERTIFICATE", category: "OTHER", aliases: ["iti"] },
      { name: "Paramedical / Allied Health Diploma", level: "DIPLOMA", category: "MEDICAL", aliases: ["paramedical", "dmlt"] },
    ];
  }

  if (lvl.includes("undergrad") || lvl.includes("postgrad") || lvl.includes("doctor")) {
    if (st.includes("b.tech") || st.includes("b.e.") || st.includes("engineering")) {
      return [
        { name: "M.Tech / M.E.", level: "PG", category: "ENGINEERING", aliases: ["m.tech", "m.e."] },
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba", "pgdm"] },
        { name: "MCA", level: "PG", category: "COMPUTER_APPLICATIONS", aliases: ["mca"] },
        { name: "M.Des", level: "PG", category: "DESIGN", aliases: ["m.des"] },
      ];
    }
    if (st.includes("bca") || st.includes("b.sc cs") || st.includes("computer")) {
      return [
        { name: "MCA", level: "PG", category: "COMPUTER_APPLICATIONS", aliases: ["mca"] },
        { name: "M.Sc. Computer Science / IT / Data Science", level: "PG", category: "COMPUTER_APPLICATIONS", aliases: ["m.sc"] },
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba", "pgdm"] },
      ];
    }
    if (st.includes("b.com") || st.includes("bba") || st.includes("bms") || st.includes("commerce") || st.includes("management")) {
      return [
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba", "pgdm"] },
        { name: "M.Com", level: "PG", category: "COMMERCE", aliases: ["m.com"] },
        { name: "LL.B (3-Year Graduate Entry)", level: "PG", category: "LAW", aliases: ["ll.b", "llb"] },
      ];
    }
    if (st.includes("ba ") || st.includes("humanit") || st.includes("arts")) {
      return [
        { name: "MA / MSW", level: "PG", category: "ARTS", aliases: ["m.a.", "msw"] },
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba", "pgdm"] },
        { name: "LL.B (3-Year Graduate Entry)", level: "PG", category: "LAW", aliases: ["ll.b", "llb"] },
        { name: "B.Ed (Post-Graduation)", level: "PG", category: "EDUCATION", aliases: ["b.ed"] },
      ];
    }
    if (st.includes("b.pharm") || st.includes("pharmacy")) {
      return [
        { name: "M.Pharm", level: "PG", category: "PHARMACY", aliases: ["m.pharm"] },
        { name: "MBA (Pharmaceutical / Healthcare Management)", level: "PG", category: "MANAGEMENT", aliases: ["mba"] },
      ];
    }
    if (st.includes("b.des") || st.includes("bfa") || st.includes("media") || st.includes("design")) {
      return [
        { name: "M.Des / MFA", level: "PG", category: "DESIGN", aliases: ["m.des", "mfa"] },
        { name: "MA / PG in Media & Communication", level: "PG", category: "ARTS", aliases: ["media"] },
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba"] },
      ];
    }
    if (st.includes("hotel") || st.includes("hospitality")) {
      return [
        { name: "M.Sc. Hospitality Administration", level: "PG", category: "HOTEL_MANAGEMENT", aliases: ["hospitality"] },
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba"] },
      ];
    }
    if (st.includes("law")) {
      return [
        { name: "LL.M", level: "PG", category: "LAW", aliases: ["ll.m", "llm"] },
        { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba"] },
      ];
    }
    if (st.includes("mbbs") || st.includes("bds") || st.includes("nursing") || st.includes("medical")) {
      return [
        { name: "MD / MS / MDS / Clinical PG", level: "PG", category: "MEDICAL", aliases: ["md", "ms", "mds"] },
        { name: "M.Sc. Nursing / MPT", level: "PG", category: "NURSING", aliases: ["nursing", "mpt"] },
        { name: "MBA (Healthcare & Hospital Management)", level: "PG", category: "MANAGEMENT", aliases: ["mba"] },
      ];
    }
    return [
      { name: "MBA / PGDM", level: "PG", category: "MANAGEMENT", aliases: ["mba", "pgdm"] },
      { name: "M.Tech / M.E.", level: "PG", category: "ENGINEERING", aliases: ["m.tech"] },
      { name: "MCA", level: "PG", category: "COMPUTER_APPLICATIONS", aliases: ["mca"] },
      { name: "M.Sc.", level: "PG", category: "SCIENCE", aliases: ["m.sc"] },
      { name: "M.Com", level: "PG", category: "COMMERCE", aliases: ["m.com"] },
      { name: "MA / MSW", level: "PG", category: "ARTS", aliases: ["ma", "msw"] },
    ];
  }

  if (lvl.includes("diploma")) {
    if (st.includes("engineering") || st.includes("polytechnic")) {
      return [
        { name: "B.Tech / B.E. (Lateral Entry / Regular)", level: "UG", category: "ENGINEERING", aliases: ["b.tech", "b.e."] },
        { name: "Diploma / Polytechnic Engineering", level: "DIPLOMA", category: "ENGINEERING", aliases: ["diploma", "polytechnic"] },
      ];
    }
    if (st.includes("pharmacy")) {
      return [
        { name: "D.Pharm", level: "DIPLOMA", category: "PHARMACY", aliases: ["d.pharm"] },
        { name: "B.Pharm (Lateral Entry / Regular)", level: "UG", category: "PHARMACY", aliases: ["b.pharm"] },
      ];
    }
  }

  // Default 12th / stream mapping (PDF Section 4)
  if (st.includes("pcmb")) return STANDARD_12TH_PCMB_COURSES;
  if (st.includes("pcb")) return STANDARD_12TH_PCB_COURSES;
  if (st.includes("pcm") || st === "science") return STANDARD_12TH_PCM_COURSES;
  if (st.includes("commerce without maths")) return STANDARD_COMMERCE_NO_MATHS_COURSES;
  if (st.includes("commerce")) return STANDARD_COMMERCE_MATHS_COURSES;
  if (st.includes("art") || st.includes("humanit")) return STANDARD_ARTS_COURSES;
  if (st.includes("vocational") || st.includes("agriculture")) {
    return [
      { name: "B.Sc. (Hons.) Agriculture & Allied", level: "UG", category: "AGRICULTURE", aliases: ["agriculture"] },
      { name: "B.Voc / Skill & Hospitality", level: "UG", category: "HOTEL_MANAGEMENT", aliases: ["b.voc", "hospitality"] },
      { name: "BBA / Management", level: "UG", category: "MANAGEMENT", aliases: ["bba"] },
      { name: "BA / Design", level: "UG", category: "ARTS", aliases: ["ba", "design"] },
    ];
  }

  return STANDARD_12TH_PCMB_COURSES;
}

/**
 * PDF Sections 3, 5, 6 & 9: Complete Course -> Department / Specialization options.
 */
export function getPdfSpecializationsForCourse(
  courseName?: string | null,
  category?: string | null,
  level?: string | null,
): string[] {
  const n = (courseName || "").toLowerCase();
  const cat = (category || "").toUpperCase();
  const lvl = (level || "").toUpperCase();

  // PG Engineering
  if (
    /\bm\.?\s*tech\b|\bm\.?\s*e\b|master of technology|master of engineering/.test(n) ||
    (cat === "ENGINEERING" && lvl === "PG")
  ) {
    return [
      "Computer Science & Engineering (CSE)",
      "Artificial Intelligence & Machine Learning (AI/ML)",
      "Data Science",
      "Cyber Security",
      "VLSI Design & Embedded Systems",
      "Power Systems",
      "Structural Engineering",
      "Manufacturing Engineering",
      "Robotics & Automation",
      "Product / Project Management",
      "Civil Engineering",
      "Mechanical Engineering",
      "Electronics & Communication (ECE)",
    ];
  }

  // Diploma / Polytechnic
  if (lvl === "DIPLOMA" && (cat === "ENGINEERING" || n.includes("polytechnic") || n.includes("engineering"))) {
    return [
      "Computer Science & Engineering (CSE)",
      "Civil Engineering",
      "Mechanical Engineering",
      "Electrical Engineering",
      "Electronics & Communication (ECE)",
      "Information Technology (IT)",
      "Automobile Engineering",
      "Chemical Engineering",
      "Agricultural Engineering",
    ];
  }

  // UG Engineering (B.Tech / B.E.) — PDF Page 4 & Page 8
  if (
    /\bb\.?\s*tech\b|\bb\.?\s*e\.?\b|bachelor of technology|bachelor of engineering/.test(n) ||
    cat === "ENGINEERING"
  ) {
    if (n.includes("arch") || n.includes("plan")) {
      return ["Architecture (B.Arch)", "Urban & Regional Planning (B.Plan)", "Interior Architecture"];
    }
    return [
      "Computer Science & Engineering (CSE)",
      "Information Technology (IT)",
      "Artificial Intelligence & Machine Learning (AI/ML)",
      "Data Science",
      "Cyber Security",
      "Computer Science & Business Systems",
      "Electronics & Communication (ECE)",
      "Electrical Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Chemical Engineering",
      "Automobile Engineering",
      "Aerospace / Aeronautical Engineering",
      "Biotechnology Engineering",
      "Biomedical Engineering",
      "Food Technology",
      "Agricultural Engineering",
      "Dairy Technology",
      "Environmental Engineering",
      "Mining / Metallurgical / Production Engineering",
    ];
  }

  // Computer Applications (MCA / M.Sc CS / BCA)
  if (/\bmca\b|\bm\.?\s*sc\.?\s*(cs|it|computer|data)/.test(n) || (cat === "COMPUTER_APPLICATIONS" && lvl === "PG")) {
    return [
      "Software Engineering",
      "Artificial Intelligence & Machine Learning (AI/ML)",
      "Cloud Computing",
      "Cyber Security",
      "Data Analytics & Data Science",
      "Computer Networks",
      "Information Systems",
    ];
  }
  if (/\bbca\b/.test(n) || cat === "COMPUTER_APPLICATIONS") {
    return [
      "General",
      "Software Development",
      "Cloud Computing",
      "Cyber Security",
      "Data Analytics",
      "AI & Machine Learning",
      "Web & Mobile Apps",
      "Networking",
      "Database Systems",
      "Game Development",
      "UI / UX and Human-Computer Interaction",
    ];
  }

  // Physiotherapy (PDF Page 9)
  if (/\bbpt\b|\bmpt\b|\bbot\b|physiotherapy|occupational therapy/.test(n)) {
    return [
      "Musculoskeletal Physiotherapy",
      "Neurology Physiotherapy",
      "Cardiopulmonary Physiotherapy",
      "Sports Physiotherapy",
      "Community Physiotherapy",
      "Occupational Therapy",
    ];
  }

  // Nursing (PDF Page 8)
  if (n.includes("nursing") || cat === "NURSING") {
    return [
      "Medical-Surgical Nursing",
      "Community Health Nursing",
      "Child Health (Paediatric) Nursing",
      "Mental Health (Psychiatric) Nursing",
      "Obstetrics & Gynaecological Nursing",
    ];
  }

  // Pharmacy (PDF Page 4 & Page 8)
  if (n.includes("pharm") || cat === "PHARMACY") {
    return [
      "Pharmaceutics",
      "Pharmaceutical Chemistry",
      "Pharmacology",
      "Pharmacognosy",
      "Pharmaceutical Analysis",
      "Quality Assurance",
      "Regulatory Affairs",
      "Pharmacy Practice",
      "Industrial Pharmacy",
    ];
  }

  // Medical & Allied Health (PDF Page 4)
  if (cat === "MEDICAL" || /\bmbbs\b|\bbds\b|\bbams\b|\bbhms\b|\bbums\b|\bbsms\b|paramedical|allied health|mlt/.test(n)) {
    return [
      "MBBS – Medicine & Surgery",
      "BDS – Dental Surgery",
      "BAMS – Ayurveda",
      "BHMS – Homoeopathy",
      "BUMS – Unani Medicine",
      "BSMS – Siddha Medicine",
      "Medical Laboratory Technology (MLT)",
      "Radiology / Medical Imaging Technology",
      "Operation Theatre Technology",
      "Anaesthesia Technology",
      "Optometry",
      "Dialysis Technology",
      "Cardiac Care Technology",
      "Respiratory Therapy",
      "Emergency & Trauma Care",
      "Nutrition & Dietetics",
      "Audiology & Speech-Language Pathology",
    ];
  }

  // Agriculture & Veterinary (PDF Page 5)
  if (cat === "AGRICULTURE" || n.includes("agricult") || n.includes("veterinary") || n.includes("horticult")) {
    return [
      "Agriculture",
      "Horticulture",
      "Forestry",
      "Fisheries Science",
      "Community Science",
      "Food Nutrition & Dietetics",
      "Sericulture",
      "Natural Farming",
      "Agribusiness Management",
      "Dairy Technology",
      "Food Technology",
      "Veterinary Science & Animal Husbandry",
    ];
  }

  // Commerce (B.Com / M.Com)
  if (cat === "COMMERCE" || /\bb\.?\s*com\b|\bm\.?\s*com\b/.test(n)) {
    return [
      "General",
      "Accounting & Finance",
      "Banking & Insurance",
      "Taxation",
      "Auditing",
      "Financial Markets",
      "Economics",
      "Business Analytics",
      "International Business",
      "E-Commerce",
      "FinTech",
      "Corporate Accounting",
      "Investment / Wealth Management",
      "CA / CS / CMA Pathway",
    ];
  }

  // Management (BBA / BMS / BBM / MBA / PGDM)
  if (cat === "MANAGEMENT" || /\bbba\b|\bbms\b|\bbbm\b|\bmba\b|\bpgdm\b/.test(n)) {
    return [
      "General",
      "Marketing",
      "Finance",
      "Human Resource Management (HR)",
      "International Business",
      "Business Analytics",
      "Operations & Supply Chain",
      "Entrepreneurship",
      "Retail Management",
      "Digital Marketing",
      "Logistics & Supply Chain",
      "Healthcare / Hospital Management",
      "Event Management",
      "Sports Management",
      "Aviation Management",
    ];
  }

  // Law (Integrated Law / LL.B / LL.M)
  if (cat === "LAW" || /\bll\.?\s*b\b|\bll\.?\s*m\b|\blaw\b/.test(n)) {
    if (/\bll\.?\s*m\b/.test(n)) {
      return [
        "Corporate Law",
        "Criminal Law",
        "Constitutional Law",
        "International Law",
        "Intellectual Property Rights (IPR)",
        "Taxation Law",
        "Human Rights",
      ];
    }
    return [
      "BA LL.B",
      "BBA LL.B",
      "B.Com LL.B",
      "B.Sc LL.B",
      "BLS LL.B",
      "LL.B (3-Year Graduate Entry)",
    ];
  }

  // Hotel, Hospitality & Culinary (PDF Page 6 & Page 8)
  if (cat === "HOTEL_MANAGEMENT" || /\bbhm\b|\bbhmct\b|hospitality|hotel|culinary|tourism/.test(n)) {
    return [
      "Food Production / Culinary Arts",
      "Food & Beverage Service",
      "Front Office",
      "Housekeeping",
      "Hospitality Operations",
      "Hospitality Management",
      "Travel & Tourism",
      "Event & Convention Management",
      "Bakery & Confectionery",
      "Cruise / Airline Hospitality",
    ];
  }

  // Design, Fine Arts & Creative Media (PDF Page 6 & Page 8)
  if (cat === "DESIGN" || /\bb\.?\s*des\b|\bm\.?\s*des\b|\bbfa\b|\bmfa\b|design/.test(n)) {
    return [
      "Communication / Graphic Design",
      "Product / Industrial Design",
      "Fashion Design",
      "Textile Design",
      "Interior / Spatial Design",
      "UI / UX Design",
      "Animation",
      "Game Design",
      "Film & Video",
      "Photography",
      "Illustration",
      "Ceramic / Jewellery Design",
      "Applied Arts",
      "Lifestyle Accessory Design",
    ];
  }

  // Education & Teaching (PDF Page 7)
  if (cat === "EDUCATION" || /\bb\.?\s*ed\b|\bd\.?\s*el\.?\s*ed\b|\bitep\b|education|teaching/.test(n)) {
    return [
      "4-Year Integrated Teacher Education (ITEP)",
      "Elementary Education (D.El.Ed)",
      "Special Education",
      "Physical Education",
      "Early Childhood Care & Education",
      "B.Ed (After Graduation)",
    ];
  }

  // Journalism, Media & Communication (PDF Page 6)
  if (/\bbjmc\b|\bbmm\b|journalism|mass comm|media/.test(n)) {
    return [
      "Print Journalism",
      "Broadcast Journalism",
      "Digital Media",
      "Advertising",
      "Public Relations",
      "Film & Television",
      "Radio",
      "Content & Social Media",
      "Media Production",
      "Corporate Communication",
    ];
  }

  // Sciences (B.Sc / M.Sc)
  if (cat === "SCIENCE" || /\bb\.?\s*sc\b|\bm\.?\s*sc\b/.test(n)) {
    return [
      "Physics",
      "Chemistry",
      "Mathematics",
      "Statistics",
      "Computer Science",
      "Information Technology (IT)",
      "Biology",
      "Botany",
      "Zoology",
      "Microbiology",
      "Biotechnology",
      "Environmental Science",
      "Agriculture",
      "Horticulture",
    ];
  }

  // Arts, Humanities & Social Sciences (BA / MA / BSW / MSW)
  if (cat === "ARTS" || /\bb\.?\s*a\.?\b|\bm\.?\s*a\.?\b|\bbsw\b|\bmsw\b|humanit|arts/.test(n)) {
    return [
      "English",
      "Hindi / Regional Languages",
      "History",
      "Political Science",
      "Sociology",
      "Psychology",
      "Economics",
      "Geography",
      "Philosophy",
      "Public Administration",
      "Anthropology",
      "Social Work",
      "International Relations",
      "Development Studies",
      "Journalism & Languages",
    ];
  }

  return [];
}

/**
 * Concise PDF Section 4 & Section 8 eligibility guidance shown in ApplyNowPage.
 */
export function getStreamCourseEligibilityNote(
  educationLevel?: string,
  stream?: string,
  courseName?: string,
): string | null {
  if (!courseName) return null;
  const n = courseName.toLowerCase();
  const st = (stream || "").toLowerCase();

  if (/\bb\.?\s*tech\b|\bb\.?\s*e\.?\b|\bb\.?\s*arch\b/.test(n)) {
    return "Subject rule: Standard Engineering/B.Arch programmes require Physics & Mathematics in 10+2 (AICTE / JEE / state counselling rules apply).";
  }
  if (/\bmbbs\b|\bbds\b|\bbams\b|\bbhms\b|\bbums\b|\bbsms\b|nursing|\bbpt\b/.test(n)) {
    return "Regulator rule: Medical, Dental, AYUSH & Nursing routes require Biology (PCB) in 10+2 and NEET-UG / council criteria.";
  }
  if (/\bpharm\b/.test(n)) {
    return "PCI rule: D.Pharm / B.Pharm / Pharm.D commonly require Physics & Chemistry with Mathematics or Biology in 10+2.";
  }
  if (/\bbca\b/.test(n) && (st.includes("without maths") || st.includes("art") || st.includes("pcb"))) {
    return "University check: Some BCA programmes accept any stream while others require Mathematics / Computer Science in Class 12.";
  }
  if (/\bll\.?\s*b\b|law/.test(n) && !educationLevel?.toLowerCase().includes("undergrad")) {
    return "BCI rule: 5-Year Integrated Law is open to any 10+2 stream subject to entrance test (CLAT/AILET/university) and minimum marks.";
  }
  return null;
}
