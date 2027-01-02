/**
 * Scholarship SEO, AEO (Answer Engine Optimization), GEO (Generative Engine Optimization)
 * and Canonical Deduplication Utilities.
 */

export interface ScholarshipSeoAeoGeoInput {
  id?: string;
  scholarshipName: string;
  slug?: string;
  provider?: string | null;
  description?: string | null;
  scholarshipType?: string | null;
  category?: string | null;
  gender?: string | null;
  state?: string | null;
  stateId?: string | null;
  states?: string[] | null;
  country?: string | null;
  incomeLimit?: number | null;
  requiredMarks?: number | null;
  eligibility?: string | null;
  amount?: number | null;
  currency?: string | null;
  percentage?: number | null;
  applicationMode?: string | null;
  applicationStart?: Date | string | null;
  applicationEnd?: Date | string | null;
  renewalRequired?: boolean;
  requiredDocuments?: string[] | null;
  officialWebsite?: string | null;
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
  geoTargetRegion?: string | null;
  citations?: string[] | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
}

export type ScholarshipSeoAeoGeoScores = {
  seoScore: number;
  aeoScore: number;
  geoScore: number;
  overallScore: number;
};

export interface ScholarshipSeoAeoGeoBundle {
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
  scores: ScholarshipSeoAeoGeoScores;
}

const SITE_URL =
  process.env.PUBLIC_SITE_URL ||
  process.env.FRONTEND_URL ||
  'https://swayam-admission.vercel.app';

export function normalizeScholarshipName(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeScholarshipStateScope(
  stateId?: string | null,
  state?: string | null,
): string {
  if (stateId && String(stateId).trim()) {
    return String(stateId).trim().toLowerCase();
  }
  const cleanState = String(state || '')
    .trim()
    .toLowerCase();
  if (
    !cleanState ||
    ['all india', 'national', 'central', 'pan india', 'india', 'none', 'all'].includes(
      cleanState,
    )
  ) {
    return 'ALL_INDIA';
  }
  return cleanState.replace(/[^a-z0-9]+/g, '_');
}

export function buildScholarshipDedupeKey(
  scholarshipName: string,
  stateId?: string | null,
  state?: string | null,
): string {
  return `${normalizeScholarshipName(scholarshipName)}::${normalizeScholarshipStateScope(stateId, state)}`;
}

/**
 * Checks whether two scholarships represent the same scheme (duplicate).
 * Matches when normalized name matches AND either both are All-India/Central
 * or share the same state scope (or one has unspecified state scope).
 */
export function isDuplicateScholarshipScope(
  a: { scholarshipName: string; stateId?: string | null; state?: string | null },
  b: { scholarshipName: string; stateId?: string | null; state?: string | null },
): boolean {
  const normA = normalizeScholarshipName(a.scholarshipName);
  const normB = normalizeScholarshipName(b.scholarshipName);
  if (!normA || !normB || normA !== normB) return false;

  const scopeA = normalizeScholarshipStateScope(a.stateId, a.state);
  const scopeB = normalizeScholarshipStateScope(b.stateId, b.state);
  if (scopeA === scopeB) return true;
  if (scopeA === 'ALL_INDIA' || scopeB === 'ALL_INDIA') return true;
  return false;
}

export function generateScholarshipSlugBase(name: string): string {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function normalizeScholarshipCategory(raw?: string | null): string {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return 'Central';
  if (val.includes('central') || val.includes('govt') || val.includes('government') || val === 'nsp') {
    return 'Central';
  }
  if (val.includes('state')) return 'State';
  if (val.includes('corporate') || val.includes('csr')) return 'Corporate';
  if (val.includes('ngo') || val.includes('trust') || val.includes('foundation')) return 'NGO';
  if (val.includes('univ') || val.includes('college') || val.includes('institute')) return 'University';
  if (val.includes('private')) return 'Private';
  return raw!.trim();
}

export function normalizeScholarshipType(raw?: string | null): string {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return 'Merit Based';
  if (val.includes('merit') && val.includes('means')) return 'Merit-cum-Means';
  if (val.includes('merit')) return 'Merit Based';
  if (val.includes('need') || val.includes('income') || val.includes('ews')) return 'Need Based';
  if (val.includes('minor')) return 'Minority';
  if (val.includes('sport')) return 'Sports';
  if (val.includes('special') || val.includes('pwd') || val.includes('disab')) return 'Special Ability';
  if (val.includes('girl') || val.includes('women') || val.includes('female')) return 'Women / Girl Child';
  return raw!.trim();
}

export function normalizeScholarshipGender(raw?: string | null): string {
  const val = String(raw || '').trim().toUpperCase();
  if (['FEMALE', 'GIRL', 'GIRLS', 'WOMEN', 'WOMAN'].includes(val)) return 'FEMALE';
  if (['MALE', 'BOY', 'BOYS', 'MEN'].includes(val)) return 'MALE';
  if (val === 'OTHER' || val === 'TRANSGENDER') return 'OTHER';
  return 'ALL';
}

export function normalizeApplicationMode(raw?: string | null): string {
  const val = String(raw || '').trim().toUpperCase();
  if (val.includes('OFFLINE') || val.includes('PAPER') || val.includes('DRCC')) return 'OFFLINE';
  if (val.includes('HYBRID') || val.includes('BOTH')) return 'HYBRID';
  return 'ONLINE';
}

function formatHumanDate(val?: Date | string | null): string {
  if (!val) return 'Check Official Portal';
  const d = new Date(val);
  if (isNaN(d.getTime())) return 'Check Official Portal';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatIsoDate(val?: Date | string | null): string | undefined {
  if (!val) return undefined;
  const d = new Date(val);
  if (isNaN(d.getTime())) return undefined;
  return d.toISOString();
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

export function buildScholarshipSeoAeoGeoBundle(
  s: ScholarshipSeoAeoGeoInput,
  autoEnrich = true,
): ScholarshipSeoAeoGeoBundle {
  const name = s.scholarshipName.trim();
  const slug = s.slug || generateScholarshipSlugBase(name);
  const provider = s.provider?.trim() || 'Authorized Scholarship Body';
  const category = s.category?.trim() || 'Central';
  const scholarshipType = s.scholarshipType?.trim() || 'Merit Based';
  const stateLabel =
    s.state && !['all india', 'national', 'central'].includes(s.state.toLowerCase())
      ? s.state.trim()
      : null;
  const scopeLabel = stateLabel ? `${stateLabel} State` : `${category} (All India)`;
  const canonicalUrl =
    (s.canonicalUrl && s.canonicalUrl.trim()) ||
    `${SITE_URL}/scholarships/${slug}`;
  const currentYear = s.applicationEnd
    ? new Date(s.applicationEnd).getFullYear()
    : new Date().getFullYear();
  const safeYear = isNaN(currentYear) ? new Date().getFullYear() : currentYear;
  const amountText = s.amount
    ? `₹${Number(s.amount).toLocaleString('en-IN')}`
    : s.percentage
      ? `${s.percentage}% Tuition Coverage`
      : 'Financial Aid';

  // SEO
  const defaultSeoTitle = `${name} ${safeYear}: Eligibility, Amount (${amountText}), Last Date & Apply`;
  const seoTitle =
    (s.seoTitle && s.seoTitle.trim()) ||
    (autoEnrich ? defaultSeoTitle.slice(0, 70) : '');

  const defaultSeoDesc = `Apply for ${name} ${safeYear} by ${provider}. Award: ${amountText}. Check eligibility, income limit, documents & last date (${formatHumanDate(s.applicationEnd)}).`;
  const seoDescription =
    (s.seoDescription && s.seoDescription.trim()) ||
    (autoEnrich ? defaultSeoDesc.slice(0, 165) : '');

  const defaultKeywords = Array.from(
    new Set(
      [
        name,
        `${name} ${safeYear}`,
        `${name} eligibility`,
        `${name} last date`,
        `${name} amount`,
        `${category.toLowerCase()} scholarship`,
        stateLabel ? `${stateLabel} scholarship` : 'india scholarship',
        provider,
      ].filter(Boolean),
    ),
  );
  const seoKeywords =
    Array.isArray(s.seoKeywords) && s.seoKeywords.length > 0
      ? s.seoKeywords
      : autoEnrich
        ? defaultKeywords
        : [];

  const metaRobots = (s.metaRobots && s.metaRobots.trim()) || 'index, follow';
  const ogTitle = (s.ogTitle && s.ogTitle.trim()) || seoTitle || name;
  const ogDescription =
    (s.ogDescription && s.ogDescription.trim()) ||
    seoDescription ||
    s.description ||
    defaultSeoDesc;
  const ogImage =
    (s.ogImage && s.ogImage.trim()) || `${SITE_URL}/assets/SA_logo.jpg`;
  const twitterCard = (s.twitterCard && s.twitterCard.trim()) || 'summary_large_image';
  const sitemapInclusion = s.sitemapInclusion !== false;

  // AEO
  const defaultAiSummary = `${name} is a ${scopeLabel.toLowerCase()} ${scholarshipType.toLowerCase()} scholarship offered by ${provider} providing ${amountText}. ${s.eligibility ? `Eligibility: ${s.eligibility}.` : ''} ${s.applicationEnd ? `Application deadline: ${formatHumanDate(s.applicationEnd)}.` : ''}`.trim();
  const aiSummary =
    (s.aiSummary && s.aiSummary.trim()) ||
    (autoEnrich ? defaultAiSummary : '');

  const defaultTldr = `${name} by ${provider} | Award: ${amountText} | Scope: ${scopeLabel} | Mode: ${s.applicationMode || 'ONLINE'}${s.incomeLimit ? ` | Income Limit: ₹${Number(s.incomeLimit).toLocaleString('en-IN')}` : ''}.`;
  const tldr =
    (s.tldr && s.tldr.trim()) || (autoEnrich ? defaultTldr : '');

  const defaultTakeaways = [
    `Provider: ${provider}`,
    `Award Benefit: ${amountText}`,
    `Category & Scope: ${category} • ${scopeLabel}`,
    s.incomeLimit
      ? `Family Income Limit: Up to ₹${Number(s.incomeLimit).toLocaleString('en-IN')}/year`
      : '',
    s.requiredMarks ? `Minimum Marks Required: ${s.requiredMarks}%` : '',
    s.applicationEnd ? `Deadline: ${formatHumanDate(s.applicationEnd)}` : '',
  ].filter(Boolean);
  const keyTakeaways =
    Array.isArray(s.keyTakeaways) && s.keyTakeaways.length > 0
      ? s.keyTakeaways
      : autoEnrich
        ? defaultTakeaways
        : [];

  const existingFaqs = normalizeFaqsList(s.faqs);
  const existingQuick = normalizeFaqsList(s.aeoQuickAnswers);
  const defaultQuickAnswers: Array<{ question: string; answer: string }> = [
    {
      question: `How much scholarship amount is given under ${name}?`,
      answer: `${name} provides ${amountText}${s.renewalRequired ? ' with annual renewal subject to academic performance' : ''}.`,
    },
    {
      question: `Who is eligible for ${name}?`,
      answer:
        s.eligibility ||
        `Students satisfying ${scopeLabel} domicile/category norms${s.incomeLimit ? ` with annual family income up to ₹${Number(s.incomeLimit).toLocaleString('en-IN')}` : ''} can apply.`,
    },
    {
      question: `How can students apply for ${name}?`,
      answer: `Applications are submitted in ${s.applicationMode || 'ONLINE'} mode${s.officialWebsite ? ` via ${s.officialWebsite}` : ' through the official scholarship portal'} before ${formatHumanDate(s.applicationEnd)}.`,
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
    `What is ${name} ${safeYear} last date?`,
    `How much money is given in ${name}?`,
    `Who can apply for ${name} scholarship?`,
    stateLabel
      ? `Is ${name} available for ${stateLabel} students?`
      : `How to apply online for ${name}?`,
  ];
  const voiceQueries =
    Array.isArray(s.voiceQueries) && s.voiceQueries.length > 0
      ? s.voiceQueries
      : autoEnrich
        ? defaultVoiceQueries
        : [];

  // GEO
  const geoTargetRegion =
    (s.geoTargetRegion && s.geoTargetRegion.trim()) ||
    (stateLabel ? `${stateLabel}, India` : 'All India (Central / National)');

  const defaultGeoSummary = `${name} is a verified ${category.toLowerCase()} student financial aid scheme administered by ${provider} for eligible students in ${geoTargetRegion}, offering ${amountText}. ${s.description ? s.description.slice(0, 220) : ''}`.trim();
  const geoSummary =
    (s.geoSummary && s.geoSummary.trim()) ||
    (autoEnrich ? defaultGeoSummary : '');

  const defaultEntities = Array.from(
    new Set(
      [
        name,
        provider,
        category,
        scholarshipType,
        stateLabel || 'All India',
        'Swayam Admission',
      ].filter(Boolean),
    ),
  );
  const geoEntityTags =
    Array.isArray(s.geoEntityTags) && s.geoEntityTags.length > 0
      ? s.geoEntityTags
      : autoEnrich
        ? defaultEntities
        : [];

  const defaultCitations = Array.from(
    new Set(
      [
        s.officialWebsite || '',
        provider ? `${provider} Official Guidelines` : '',
        canonicalUrl,
      ].filter(Boolean),
    ),
  );
  const citations =
    Array.isArray(s.citations) && s.citations.length > 0
      ? s.citations
      : autoEnrich
        ? defaultCitations
        : [];

  // Schema.org JSON-LD Graph (SEO + AEO + GEO)
  const dateModifiedIso = formatIsoDate(s.updatedAt || s.createdAt);
  const datePublishedIso = formatIsoDate(s.createdAt);
  const schemas: any[] = [];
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
      '@type': 'FinancialProduct',
      name,
      description: geoSummary || aiSummary,
      provider: {
        '@type': 'Organization',
        name: provider,
        ...(s.officialWebsite ? { url: s.officialWebsite } : {}),
      },
      ...(s.amount
        ? {
            amount: {
              '@type': 'MonetaryAmount',
              currency: s.currency || 'INR',
              value: s.amount,
            },
          }
        : {}),
    },
    spatialCoverage: {
      '@type': stateLabel ? 'AdministrativeArea' : 'Country',
      name: geoTargetRegion,
    },
    citation: citations,
  });

  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'MonetaryGrant',
    name,
    description: geoSummary || s.description || seoDescription,
    url: canonicalUrl,
    funder: {
      '@type': 'Organization',
      name: provider,
      ...(s.officialWebsite ? { url: s.officialWebsite } : {}),
    },
    ...(s.amount
      ? {
          amount: {
            '@type': 'MonetaryAmount',
            currency: s.currency || 'INR',
            value: s.amount,
          },
        }
      : {}),
    ...(formatIsoDate(s.applicationEnd)
      ? { validThrough: formatIsoDate(s.applicationEnd) }
      : {}),
  });

  schemas.push({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Scholarships',
        item: `${SITE_URL}/scholarships`,
      },
      { '@type': 'ListItem', position: 3, name, item: canonicalUrl },
    ],
  });

  const mergedFaqs = existingFaqs.length > 0 ? existingFaqs : aeoQuickAnswers;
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

  const scores = calculateScholarshipSeoAeoGeoScores({
    ...s,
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

export function calculateScholarshipSeoAeoGeoScores(
  data: ScholarshipSeoAeoGeoInput,
): ScholarshipSeoAeoGeoScores {
  let seoScore = 25;
  const tLen = (data.seoTitle || '').trim().length;
  const dLen = (data.seoDescription || '').trim().length;
  if (tLen >= 25 && tLen <= 75) seoScore += 20;
  else if (tLen > 0) seoScore += 10;
  if (dLen >= 80 && dLen <= 170) seoScore += 20;
  else if (dLen > 0) seoScore += 10;
  if (Array.isArray(data.seoKeywords) && data.seoKeywords.length >= 3) seoScore += 15;
  else if (Array.isArray(data.seoKeywords) && data.seoKeywords.length > 0) seoScore += 8;
  if (data.canonicalUrl) seoScore += 10;
  if ((data.metaRobots || 'index, follow').includes('index')) seoScore += 10;
  seoScore = Math.min(100, seoScore);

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

  let geoScore = 20;
  if ((data.geoSummary || '').trim().length >= 40) geoScore += 25;
  else if ((data.geoSummary || '').trim().length > 0) geoScore += 12;
  if (Array.isArray(data.geoEntityTags) && data.geoEntityTags.length >= 3) geoScore += 20;
  else if (Array.isArray(data.geoEntityTags) && data.geoEntityTags.length > 0) geoScore += 10;
  if ((data.geoTargetRegion || '').trim().length > 0) geoScore += 15;
  if (Array.isArray(data.citations) && data.citations.length >= 1) geoScore += 10;
  if (data.provider || data.officialWebsite) geoScore += 10;
  geoScore = Math.min(100, geoScore);

  const overallScore = Math.round((seoScore + aeoScore + geoScore) / 3);
  return { seoScore, aeoScore, geoScore, overallScore };
}
