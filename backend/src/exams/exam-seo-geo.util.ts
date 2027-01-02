/**
 * Exam SEO, AEO (Answer Engine Optimization), GEO (Generative Engine Optimization)
 * and Canonical Deduplication Utilities.
 */

export interface ExamSeoAeoGeoInput {
  id?: string;
  examName: string;
  slug?: string;
  category?: string;
  level?: string;
  stateName?: string | null;
  stateCode?: string | null;
  conductedBy?: string | null;
  examMode?: string | null;
  eligibility?: string | null;
  qualification?: string | null;
  ageLimit?: string | null;
  applicationStart?: Date | string | null;
  applicationEnd?: Date | string | null;
  examDate?: Date | string | null;
  resultDate?: Date | string | null;
  counsellingDate?: Date | string | null;
  totalMarks?: number | null;
  duration?: string | null;
  applicationFee?: number | null;
  officialWebsite?: string | null;
  description?: string | null;
  pattern?: string | null;
  syllabus?: string[];
  preparationTips?: string | null;
  faqs?: Array<{ q?: string; a?: string; question?: string; answer?: string }> | any;

  // SEO
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string[] | null;
  canonicalUrl?: string | null;
  metaRobots?: string | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  ogImage?: string | null;
  twitterCard?: string | null;
  sitemapInclusion?: boolean;

  // AEO
  aiSummary?: string | null;
  tldr?: string | null;
  keyTakeaways?: string[] | null;
  aeoQuickAnswers?: Array<{ question: string; answer: string }> | null;
  voiceQueries?: string[] | null;

  // GEO
  geoSummary?: string | null;
  geoEntityTags?: string[] | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
  geoTargetRegion?: string | null;
  citations?: string[] | null;
}

export type ExamSeoAeoGeoScores = {
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallScore: number;
};

export interface ExamSeoAeoGeoBundle {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  canonicalUrl: string;
  metaRobots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  sitemapInclusion: boolean;
  aiSummary: string;
  tldr: string;
  keyTakeaways: string[];
  aeoQuickAnswers: Array<{ question: string; answer: string }>;
  voiceQueries: string[];
  geoSummary: string;
  geoEntityTags: string[];
  geoTargetRegion: string;
  citations: string[];
  schemaOrg: any[];
  scores: ExamSeoAeoGeoScores;
}

const SITE_URL =
  process.env.PUBLIC_SITE_URL ||
  process.env.FRONTEND_URL ||
  'https://swayam-admission.vercel.app';

/**
 * Normalizes an entrance exam name to catch duplicates like:
 * "JEE Main", "jee-main", "JEE  Main (UG)" -> "jee main" / "jee main ug"
 */
export function normalizeExamName(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Builds a canonical deduplication key combining normalized exam name and scope.
 * Central/National exams share the "CENTRAL" scope so NATIONAL & CENTRAL cannot duplicate.
 */
export function buildExamDedupeKey(
  examName: string,
  stateId?: string | null,
): string {
  const norm = normalizeExamName(examName);
  const scope = stateId && String(stateId).trim() ? String(stateId).trim() : 'CENTRAL';
  return `${norm}::${scope}`;
}

/**
 * Checks whether two exams represent the same exam (duplicate).
 * If either exam has no state (Central/National) and normalized names match,
 * or both share the exact same stateId and normalized names match, they are duplicates.
 */
export function isDuplicateExamScope(
  a: { examName: string; stateId?: string | null },
  b: { examName: string; stateId?: string | null },
): boolean {
  const normA = normalizeExamName(a.examName);
  const normB = normalizeExamName(b.examName);
  if (!normA || !normB || normA !== normB) return false;

  const stateA = a.stateId ? String(a.stateId).trim() : '';
  const stateB = b.stateId ? String(b.stateId).trim() : '';

  if (stateA === stateB) return true;
  if (!stateA || !stateB) return true;
  return false;
}

/**
 * Normalizes exam level labels for Central/National, State, Private, UG, PG.
 */
export function normalizeExamLevel(
  rawLevel?: string | null,
  hasState = false,
): string {
  const val = String(rawLevel || '')
    .trim()
    .toUpperCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!val) {
    return hasState ? 'STATE' : 'NATIONAL';
  }

  if (
    val === 'CENTRAL' ||
    val === 'CENTRAL LEVEL' ||
    val === 'CENTRAL GOVT' ||
    val === 'CENTRE'
  ) {
    return 'CENTRAL';
  }

  if (
    val === 'NATIONAL' ||
    val === 'NATIONAL LEVEL' ||
    val === 'ALL INDIA' ||
    val === 'PAN INDIA'
  ) {
    return 'NATIONAL';
  }

  if (val === 'STATE' || val === 'STATE LEVEL') {
    return 'STATE';
  }

  if (val === 'PRIVATE' || val === 'UNIVERSITY' || val === 'INSTITUTE') {
    return 'PRIVATE';
  }

  if (val === 'UG' || val === 'UNDERGRADUATE') return 'UG';
  if (val === 'PG' || val === 'POSTGRADUATE') return 'PG';

  return val.replace(/\s+/g, '_');
}

export function isCentralOrNationalLevel(level?: string | null): boolean {
  const norm = String(level || '').trim().toUpperCase();
  return norm === 'NATIONAL' || norm === 'CENTRAL';
}

export function generateExamSlugBase(examName: string): string {
  return String(examName || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function formatIsoDate(val?: Date | string | null): string | undefined {
  if (!val) return undefined;
  const d = new Date(val);
  if (isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

function formatHumanDate(val?: Date | string | null): string {
  if (!val) return 'TBA';
  const d = new Date(val);
  if (isNaN(d.getTime())) return 'TBA';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function normalizeFaqsList(
  faqs: any,
): Array<{ question: string; answer: string }> {
  if (!Array.isArray(faqs)) return [];
  return faqs
    .map((f) => ({
      question: String(f?.question || f?.q || '').trim(),
      answer: String(f?.answer || f?.a || '').trim(),
    }))
    .filter((f) => f.question && f.answer);
}

/**
 * Generates high-level SEO, AEO, GEO metadata and Schema.org JSON-LD for an Exam.
 * Preserves any user-provided fields and enriches missing ones intelligently.
 */
export function buildExamSeoAeoGeoBundle(
  exam: ExamSeoAeoGeoInput,
  autoEnrich = true,
): ExamSeoAeoGeoBundle {
  const name = exam.examName.trim();
  const slug = exam.slug || generateExamSlugBase(name);
  const categoryLabel = (exam.category || 'GENERAL').replace(/_/g, ' ');
  const isState = Boolean(exam.stateName) || exam.level === 'STATE';
  const scopeLabel = exam.stateName
    ? `${exam.stateName} State Level`
    : exam.level === 'CENTRAL'
      ? 'Central Level'
      : exam.level === 'PRIVATE'
        ? 'University / Private Level'
        : 'Central / National Level';
  const conducting = exam.conductedBy || 'Authorized Examination Body';
  const canonicalUrl =
    (exam.canonicalUrl && exam.canonicalUrl.trim()) ||
    `${SITE_URL}/exams/${slug}`;
  const currentYear = exam.examDate
    ? new Date(exam.examDate).getFullYear()
    : new Date().getFullYear();
  const safeYear = isNaN(currentYear) ? new Date().getFullYear() : currentYear;

  // SEO
  const defaultSeoTitle = `${name} ${safeYear}: Exam Date, Eligibility, Syllabus & Pattern | Swayam Admission`;
  const seoTitle =
    (exam.seoTitle && exam.seoTitle.trim()) ||
    (autoEnrich ? defaultSeoTitle.slice(0, 70) : '');

  const defaultSeoDesc = `Complete guide to ${name} (${scopeLabel}) conducted by ${conducting}. Check exam date (${formatHumanDate(exam.examDate)}), eligibility, syllabus, fee, and top colleges.`;
  const seoDescription =
    (exam.seoDescription && exam.seoDescription.trim()) ||
    (autoEnrich ? defaultSeoDesc.slice(0, 165) : '');

  const defaultKeywords = Array.from(
    new Set(
      [
        name,
        `${name} ${safeYear}`,
        `${name} eligibility`,
        `${name} syllabus`,
        `${name} exam date`,
        `${categoryLabel.toLowerCase()} entrance exam`,
        exam.stateName ? `${exam.stateName} entrance exam` : 'all india entrance exam',
        conducting,
      ].filter(Boolean),
    ),
  );
  const seoKeywords =
    Array.isArray(exam.seoKeywords) && exam.seoKeywords.length > 0
      ? exam.seoKeywords
      : autoEnrich
        ? defaultKeywords
        : [];

  const metaRobots = (exam.metaRobots && exam.metaRobots.trim()) || 'index, follow';
  const ogTitle = (exam.ogTitle && exam.ogTitle.trim()) || seoTitle || name;
  const ogDescription =
    (exam.ogDescription && exam.ogDescription.trim()) ||
    seoDescription ||
    exam.description ||
    defaultSeoDesc;
  const ogImage =
    (exam.ogImage && exam.ogImage.trim()) || `${SITE_URL}/assets/SA_logo.jpg`;
  const twitterCard = (exam.twitterCard && exam.twitterCard.trim()) || 'summary_large_image';
  const sitemapInclusion = exam.sitemapInclusion !== false;

  // AEO (Answer Engine Optimization)
  const defaultAiSummary = `${name} is a ${scopeLabel.toLowerCase()} ${categoryLabel.toLowerCase()} entrance exam conducted by ${conducting}${exam.examMode ? ` in ${exam.examMode} mode` : ''}. ${exam.eligibility ? `Eligibility: ${exam.eligibility}.` : ''} ${exam.examDate ? `Scheduled exam date: ${formatHumanDate(exam.examDate)}.` : ''}`.trim();
  const aiSummary =
    (exam.aiSummary && exam.aiSummary.trim()) ||
    (autoEnrich ? defaultAiSummary : '');

  const defaultTldr = `${name} (${scopeLabel}) by ${conducting} — ${exam.examMode || 'CBT/Written'} exam${exam.totalMarks ? ` of ${exam.totalMarks} marks` : ''}${exam.duration ? ` (${exam.duration})` : ''}. Application fee: ${exam.applicationFee !== undefined && exam.applicationFee !== null ? `₹${exam.applicationFee}` : 'Check official portal'}.`;
  const tldr =
    (exam.tldr && exam.tldr.trim()) || (autoEnrich ? defaultTldr : '');

  const defaultTakeaways = [
    `Conducting Authority: ${conducting}`,
    `Exam Scope & Level: ${scopeLabel}`,
    `Category & Mode: ${categoryLabel}${exam.examMode ? ` (${exam.examMode})` : ''}`,
    exam.eligibility ? `Eligibility: ${exam.eligibility}` : '',
    exam.examDate ? `Exam Date: ${formatHumanDate(exam.examDate)}` : '',
    exam.applicationFee !== undefined && exam.applicationFee !== null
      ? `Application Fee: ₹${exam.applicationFee}`
      : '',
  ].filter(Boolean);

  const keyTakeaways =
    Array.isArray(exam.keyTakeaways) && exam.keyTakeaways.length > 0
      ? exam.keyTakeaways
      : autoEnrich
        ? defaultTakeaways
        : [];

  const existingFaqs = normalizeFaqsList(exam.faqs);
  const existingQuick = normalizeFaqsList(exam.aeoQuickAnswers);
  const defaultQuickAnswers: Array<{ question: string; answer: string }> = [
    {
      question: `Who conducts ${name}?`,
      answer: `${name} is conducted by ${conducting} as a ${scopeLabel.toLowerCase()} ${categoryLabel.toLowerCase()} entrance examination.`,
    },
    {
      question: `What is the eligibility criteria for ${name}?`,
      answer:
        exam.eligibility ||
        `Candidates meeting ${exam.qualification || '10+2 or equivalent'} norms from a recognized board/university are eligible for ${name}.`,
    },
    {
      question: `What is the exam mode and pattern of ${name}?`,
      answer: `${name} is conducted in ${exam.examMode || 'online/offline'} mode${exam.pattern ? ` (${exam.pattern})` : ''}${exam.totalMarks ? ` for ${exam.totalMarks} total marks` : ''}${exam.duration ? ` with duration ${exam.duration}` : ''}.`,
    },
  ];

  const aeoQuickAnswers =
    existingQuick.length > 0
      ? existingQuick
      : existingFaqs.length > 0
        ? existingFaqs
        : autoEnrich
          ? defaultQuickAnswers
          : [];

  const defaultVoiceQueries = [
    `What is ${name} exam date ${safeYear}?`,
    `Who conducts ${name} entrance exam?`,
    `What is the eligibility and syllabus for ${name}?`,
    exam.stateName
      ? `Is ${name} a state level exam in ${exam.stateName}?`
      : `How to apply for ${name} online?`,
  ];
  const voiceQueries =
    Array.isArray(exam.voiceQueries) && exam.voiceQueries.length > 0
      ? exam.voiceQueries
      : autoEnrich
        ? defaultVoiceQueries
        : [];

  // GEO (Generative Engine Optimization)
  const geoTargetRegion =
    (exam.geoTargetRegion && exam.geoTargetRegion.trim()) ||
    (exam.stateName
      ? `${exam.stateName}, India`
      : 'All India (Central / National)');

  const defaultGeoSummary = `${name} is an official ${scopeLabel.toLowerCase()} entrance examination in ${geoTargetRegion} overseen by ${conducting}. ${exam.description ? exam.description.slice(0, 240) : defaultAiSummary}`;
  const geoSummary =
    (exam.geoSummary && exam.geoSummary.trim()) ||
    (autoEnrich ? defaultGeoSummary : '');

  const defaultEntities = Array.from(
    new Set(
      [
        name,
        conducting,
        categoryLabel,
        isState && exam.stateName ? exam.stateName : 'India',
        'Swayam Admission',
        exam.qualification || '',
      ].filter(Boolean),
    ),
  );
  const geoEntityTags =
    Array.isArray(exam.geoEntityTags) && exam.geoEntityTags.length > 0
      ? exam.geoEntityTags
      : autoEnrich
        ? defaultEntities
        : [];

  const defaultCitations = Array.from(
    new Set(
      [
        exam.officialWebsite || '',
        conducting ? `${conducting} Official Notification` : '',
        canonicalUrl,
      ].filter(Boolean),
    ),
  );
  const citations =
    Array.isArray(exam.citations) && exam.citations.length > 0
      ? exam.citations
      : autoEnrich
        ? defaultCitations
        : [];

  // Schema.org JSON-LD Graph for SEO + AEO + GEO
  const schemas: any[] = [];

  // 1. WebPage with Speakable (AEO Voice & AI Extraction)
  const dateModifiedIso = formatIsoDate(exam.updatedAt || exam.createdAt);
  const datePublishedIso = formatIsoDate(exam.createdAt);

  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': canonicalUrl,
    url: canonicalUrl,
    name: seoTitle || name,
    description: seoDescription || aiSummary,
    inLanguage: 'en-IN',
    ...(datePublishedIso ? { datePublished: datePublishedIso } : {}),
    ...(dateModifiedIso ? { dateModified: dateModifiedIso } : {}),
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.aeo-direct-answer', '.aeo-key-takeaways', 'h1'],
    },
    about: {
      '@type': 'Thing',
      name,
      description: geoSummary || aiSummary,
    },
    spatialCoverage: {
      '@type': isState ? 'AdministrativeArea' : 'Country',
      name: geoTargetRegion,
    },
    citation: citations,
  });

  // 2. EducationalOccupationalCredential / Exam Event Schema
  const examStartIso = formatIsoDate(exam.examDate);
  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalCredential',
    name,
    description: geoSummary || exam.description || seoDescription,
    credentialCategory: `${categoryLabel} Entrance Exam (${scopeLabel})`,
    url: canonicalUrl,
    recognizedBy: {
      '@type': 'Organization',
      name: conducting,
      ...(exam.officialWebsite ? { url: exam.officialWebsite } : {}),
    },
    ...(examStartIso ? { validFrom: examStartIso } : {}),
    educationalLevel: exam.qualification || exam.level || 'Higher Education',
  });

  if (examStartIso) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: `${name} Examination`,
      startDate: examStartIso,
      eventAttendanceMode:
        exam.examMode === 'ONLINE'
          ? 'https://schema.org/OnlineEventAttendanceMode'
          : exam.examMode === 'HYBRID'
            ? 'https://schema.org/MixedEventAttendanceMode'
            : 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: geoTargetRegion,
        address: {
          '@type': 'PostalAddress',
          addressRegion: exam.stateName || 'All India',
          addressCountry: 'IN',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: conducting,
        ...(exam.officialWebsite ? { url: exam.officialWebsite } : {}),
      },
    });
  }

  // 3. BreadcrumbList
  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Entrance Exams',
        item: `${SITE_URL}/exams`,
      },
      { '@type': 'ListItem', position: 3, name, item: canonicalUrl },
    ],
  });

  // 4. FAQPage Schema (AEO)
  const mergedFaqs =
    existingFaqs.length > 0 ? existingFaqs : aeoQuickAnswers;
  if (mergedFaqs.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: mergedFaqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  const scores = calculateExamSeoAeoGeoScores({
    ...exam,
    seoTitle,
    seoDescription,
    seoKeywords,
    canonicalUrl,
    metaRobots,
    aiSummary,
    tldr,
    keyTakeaways,
    aeoQuickAnswers: mergedFaqs,
    voiceQueries,
    geoSummary,
    geoEntityTags,
    geoTargetRegion,
    citations,
  });

  return {
    seoTitle,
    seoDescription,
    seoKeywords,
    canonicalUrl,
    metaRobots,
    ogTitle,
    ogDescription,
    ogImage,
    twitterCard,
    sitemapInclusion,
    aiSummary,
    tldr,
    keyTakeaways,
    aeoQuickAnswers: mergedFaqs,
    voiceQueries,
    geoSummary,
    geoEntityTags,
    geoTargetRegion,
    citations,
    schemaOrg: schemas,
    scores,
  };
}

export function calculateExamSeoAeoGeoScores(
  data: ExamSeoAeoGeoInput,
): ExamSeoAeoGeoScores {
  // SEO Score (0 - 100)
  let seoScore = 25;
  const titleLen = (data.seoTitle || '').trim().length;
  const descLen = (data.seoDescription || '').trim().length;
  if (titleLen >= 25 && titleLen <= 75) seoScore += 20;
  else if (titleLen > 0) seoScore += 10;
  if (descLen >= 80 && descLen <= 170) seoScore += 20;
  else if (descLen > 0) seoScore += 10;
  if (Array.isArray(data.seoKeywords) && data.seoKeywords.length >= 3) seoScore += 15;
  else if (Array.isArray(data.seoKeywords) && data.seoKeywords.length > 0) seoScore += 8;
  if (data.canonicalUrl) seoScore += 10;
  if ((data.metaRobots || 'index, follow').includes('index')) seoScore += 10;
  seoScore = Math.min(100, seoScore);

  // AEO Score (0 - 100)
  let aeoScore = 20;
  if ((data.aiSummary || '').trim().length >= 40) aeoScore += 25;
  else if ((data.aiSummary || '').trim().length > 0) aeoScore += 12;
  if ((data.tldr || '').trim().length >= 20) aeoScore += 15;
  if (Array.isArray(data.keyTakeaways) && data.keyTakeaways.length >= 3) aeoScore += 15;
  else if (Array.isArray(data.keyTakeaways) && data.keyTakeaways.length > 0) aeoScore += 8;
  const faqCount =
    (Array.isArray(data.aeoQuickAnswers) ? data.aeoQuickAnswers.length : 0) ||
    (Array.isArray(data.faqs) ? data.faqs.length : 0);
  if (faqCount >= 2) aeoScore += 15;
  else if (faqCount >= 1) aeoScore += 8;
  if (Array.isArray(data.voiceQueries) && data.voiceQueries.length >= 2) aeoScore += 10;
  aeoScore = Math.min(100, aeoScore);

  // GEO Score (0 - 100)
  let geoScore = 20;
  if ((data.geoSummary || '').trim().length >= 40) geoScore += 25;
  else if ((data.geoSummary || '').trim().length > 0) geoScore += 12;
  if (Array.isArray(data.geoEntityTags) && data.geoEntityTags.length >= 3) geoScore += 20;
  else if (Array.isArray(data.geoEntityTags) && data.geoEntityTags.length > 0) geoScore += 10;
  if ((data.geoTargetRegion || '').trim().length > 0) geoScore += 15;
  if (Array.isArray(data.citations) && data.citations.length >= 1) geoScore += 10;
  if (data.conductedBy || data.officialWebsite) geoScore += 10;
  geoScore = Math.min(100, geoScore);

  const overallScore = Math.round((seoScore + aeoScore + geoScore) / 3);

  return {
    seoScore,
    aeoScore,
    geoScore,
    overallScore,
  };
}
