import { CourseCategory, CourseLevel } from '@prisma/client';

export interface CanonicalCourseAnalysis {
  canonicalName: string;
  normalizedName: string;
  canonicalKey: string;
  slug: string;
  degreeType: string | null;
  specialization: string | null;
  level: CourseLevel;
  category: CourseCategory;
  stream: string;
  aliases: string[];
}

export interface CourseMasterMatchCandidate {
  id: string;
  name: string;
  slug: string;
  normalizedName: string;
  canonicalKey: string;
  level: string;
  category: string;
  degreeType?: string | null;
  specialization?: string | null;
  aliases?: string[];
}

export interface DuplicateCheckResult {
  exactMatch: CourseMasterMatchCandidate | null;
  nearMatches: Array<CourseMasterMatchCandidate & { score: number; reason: string }>;
  normalizedInput: CanonicalCourseAnalysis;
}

const DEGREE_PREFIX_RULES: Array<{
  pattern: RegExp;
  degreeType: string;
  defaultLevel?: CourseLevel;
  defaultCategory?: CourseCategory;
}> = [
  {
    pattern: /^(m\.?\s*b\.?\s*b\.?\s*s\.?|bachelor\s+of\s+medicine\s*(?:&|and)\s*bachelor\s+of\s+surgery)\b/i,
    degreeType: 'MBBS',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.MEDICAL,
  },
  {
    pattern: /^(b\.?\s*d\.?\s*s\.?|m\.?\s*d\.?\s*s\.?|bachelor\s+of\s+dental\s+surgery|master\s+of\s+dental\s+surgery)\b/i,
    degreeType: 'BDS',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.DENTAL,
  },
  {
    pattern: /^(b\.?\s*v\.?\s*sc\.?|m\.?\s*v\.?\s*sc\.?|bachelor\s+of\s+veterinary)\b/i,
    degreeType: 'B.V.Sc',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.VETERINARY,
  },
  {
    pattern: /^(b\.?\s*a\.?\s*m\.?\s*s\.?|bachelor\s+of\s+ayurvedic)\b/i,
    degreeType: 'BAMS',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.AYURVEDA,
  },
  {
    pattern: /^(b\.?\s*u\.?\s*m\.?\s*s\.?|bachelor\s+of\s+unani)\b/i,
    degreeType: 'BUMS',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.UNANI,
  },
  {
    pattern: /^(b\.?\s*h\.?\s*m\.?\s*s\.?|bachelor\s+of\s+homeopath)/i,
    degreeType: 'BHMS',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.HOMEOPATHY,
  },
  {
    pattern: /^(b\.?\s*p\.?\s*t\.?|m\.?\s*p\.?\s*t\.?|b\.?\s*m\.?\s*l\.?\s*t\.?|d\.?\s*m\.?\s*l\.?\s*t\.?|b\.?\s*o\.?\s*t\.?)\b/i,
    degreeType: 'Paramedical',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.PARAMEDICAL,
  },
  {
    pattern: /^(m\.?\s*d\.?\s*(?:\(doctor\s+of\s+medicine\))?|doctor\s+of\s+medicine)\b/i,
    degreeType: 'MD',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.MEDICAL,
  },
  {
    pattern: /^(m\.?\s*s\.?\s*(?:\(master\s+of\s+surgery\))?)\b/i,
    degreeType: 'MS',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.MEDICAL,
  },
  {
    pattern: /^(b\.?\s*tech\.?|bachelor\s+of\s+technology)\b/i,
    degreeType: 'B.Tech',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.ENGINEERING,
  },
  {
    pattern: /^(m\.?\s*tech\.?|master\s+of\s+technology)\b/i,
    degreeType: 'M.Tech',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.ENGINEERING,
  },
  {
    pattern: /^(b\.?\s*e\.?|bachelor\s+of\s+engineering)\b/i,
    degreeType: 'B.E.',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.ENGINEERING,
  },
  {
    pattern: /^(b\.?\s*arch\.?|bachelor\s+of\s+architecture)\b/i,
    degreeType: 'B.Arch',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.ENGINEERING,
  },
  {
    pattern: /^(b\.?\s*pharm\.?|bachelor\s+of\s+pharmacy)\b/i,
    degreeType: 'B.Pharm',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.PHARMACY,
  },
  {
    pattern: /^(m\.?\s*pharm\.?|master\s+of\s+pharmacy)\b/i,
    degreeType: 'M.Pharm',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.PHARMACY,
  },
  {
    pattern: /^(b\.?\s*c\.?\s*a\.?|bachelor\s+of\s+computer\s+applications?)\b/i,
    degreeType: 'BCA',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.COMPUTER_APPLICATIONS,
  },
  {
    pattern: /^(m\.?\s*c\.?\s*a\.?|master\s+of\s+computer\s+applications?)\b/i,
    degreeType: 'MCA',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.COMPUTER_APPLICATIONS,
  },
  {
    pattern: /^(b\.?\s*b\.?\s*a\.?\s*\(bachelor\s+of\s+business\s+administration\)|b\.?\s*b\.?\s*a\.?|bachelor\s+of\s+business\s+administration)\b/i,
    degreeType: 'BBA',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.MANAGEMENT,
  },
  {
    pattern: /^(m\.?\s*b\.?\s*a\.?|master\s+of\s+business\s+administration)\b/i,
    degreeType: 'MBA',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.MANAGEMENT,
  },
  {
    pattern: /^(post\s+graduate\s+programme\s+in\s+management|p\.?\s*g\.?\s*p\.?|pgdm)\b/i,
    degreeType: 'PGP/PGDM',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.MANAGEMENT,
  },
  {
    pattern: /^(b\.?\s*a\.?\s*ll\.?\s*b\.?\s*\(hons\.?\)|b\.?\s*a\.?\s*ll\.?\s*b\.?)/i,
    degreeType: 'B.A. LL.B.',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.LAW,
  },
  {
    pattern: /^(ll\.?\s*b\.?|bachelor\s+of\s+laws?)\b/i,
    degreeType: 'LL.B.',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.LAW,
  },
  {
    pattern: /^(ll\.?\s*m\.?|master\s+of\s+laws?)\b/i,
    degreeType: 'LL.M.',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.LAW,
  },
  {
    pattern: /^(b\.?\s*com\.?\s*\(hons\.?\)|b\.?\s*com\.?\s*honours\b)/i,
    degreeType: 'B.Com (Hons)',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.COMMERCE,
  },
  {
    pattern: /^(b\.?\s*com\.?|bachelor\s+of\s+commerce)\b/i,
    degreeType: 'B.Com',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.COMMERCE,
  },
  {
    pattern: /^(m\.?\s*com\.?|master\s+of\s+commerce)\b/i,
    degreeType: 'M.Com',
    defaultLevel: CourseLevel.PG,
    defaultCategory: CourseCategory.COMMERCE,
  },
  {
    pattern: /^(b\.?\s*sc\.?\s*nursing|post\s+basic\s+b\.?\s*sc\.?\s*nursing)\b/i,
    degreeType: 'B.Sc Nursing',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.NURSING,
  },
  {
    pattern: /^(g\.?\s*n\.?\s*m\.?|a\.?\s*n\.?\s*m\.?)\b/i,
    degreeType: 'GNM/ANM',
    defaultLevel: CourseLevel.DIPLOMA,
    defaultCategory: CourseCategory.NURSING,
  },
  {
    pattern: /^(b\.?\s*s\.?\s*\(research\)|b\.?\s*sc\.?\b|bachelor\s+of\s+science\b)/i,
    degreeType: 'B.Sc/B.S.',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.SCIENCE,
  },
  {
    pattern: /^(b\.?\s*a\.?\s*\(hons\.?\))/i,
    degreeType: 'B.A. (Hons)',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.ARTS,
  },
  {
    pattern: /^(b\.?\s*a\.?|bachelor\s+of\s+arts)\b/i,
    degreeType: 'B.A.',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.ARTS,
  },
  {
    pattern: /^(diploma\s+in|polytechnic)\b/i,
    degreeType: 'Diploma',
    defaultLevel: CourseLevel.DIPLOMA,
    defaultCategory: CourseCategory.ENGINEERING,
  },
  {
    pattern: /^(b\.?\s*h\.?\s*m\.?|bachelor\s+of\s+hotel\s+management)\b/i,
    degreeType: 'BHM',
    defaultLevel: CourseLevel.UG,
    defaultCategory: CourseCategory.HOTEL_MANAGEMENT,
  },
];

const SPECIALIZATION_SYNONYMS: Array<[RegExp, string]> = [
  [/\bcse\b/gi, 'computer science and engineering'],
  [/\bcs\s*&\s*e\b/gi, 'computer science and engineering'],
  [/\bece\b/gi, 'electronics and communication engineering'],
  [/\beee\b/gi, 'electrical and electronics engineering'],
  [/\bme\b/gi, 'mechanical engineering'],
  [/\bce\b/gi, 'civil engineering'],
  [/\bit\b/gi, 'information technology'],
  [/\bai\s*(?:&|and)\s*ml\b/gi, 'artificial intelligence and machine learning'],
  [/\bhons\.?\b/gi, 'hons'],
  [/\bhonours\b/gi, 'hons'],
];

export function buildCourseSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || 'course'
  );
}

export function normalizeCourseText(raw: string): string {
  let text = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/[()[\],/\\:;|]+/g, ' ')
    .replace(/\./g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Recombine compact degree tokens like "b tech" -> "btech", "b e" -> "be", "b com" -> "bcom", "ll b" -> "llb"
  text = text
    .replace(/\bm\s+b\s+b\s+s\b/g, 'mbbs')
    .replace(/\bb\s+d\s+s\b/g, 'bds')
    .replace(/\bb\s+a\s+m\s+s\b/g, 'bams')
    .replace(/\bb\s+h\s+m\s+s\b/g, 'bhms')
    .replace(/\bb\s+tech\b/g, 'btech')
    .replace(/\bm\s+tech\b/g, 'mtech')
    .replace(/\bb\s+e\b/g, 'be')
    .replace(/\bb\s+arch\b/g, 'barch')
    .replace(/\bb\s+pharm\b/g, 'bpharm')
    .replace(/\bm\s+pharm\b/g, 'mpharm')
    .replace(/\bb\s+c\s+a\b/g, 'bca')
    .replace(/\bm\s+c\s+a\b/g, 'mca')
    .replace(/\bb\s+b\s+a\b/g, 'bba')
    .replace(/\bm\s+b\s+a\b/g, 'mba')
    .replace(/\bb\s+com\b/g, 'bcom')
    .replace(/\bm\s+com\b/g, 'mcom')
    .replace(/\bb\s+sc\b/g, 'bsc')
    .replace(/\bm\s+sc\b/g, 'msc')
    .replace(/\bb\s+a\b/g, 'ba')
    .replace(/\bb\s+s\b/g, 'bs')
    .replace(/\bll\s+b\b/g, 'llb')
    .replace(/\bll\s+m\b/g, 'llm')
    .replace(/\bp\s+g\s+p\b/g, 'pgp');

  // Remove redundant parenthetical expansion of BBA if already prefixed
  text = text.replace(/\bbba bachelor of business administration\b/g, 'bba');
  text = text.replace(/\bmd doctor of medicine\b/g, 'md');
  text = text.replace(/\bbcom commerce\b/g, 'bcom');

  for (const [pattern, replacement] of SPECIALIZATION_SYNONYMS) {
    text = text.replace(pattern, replacement);
  }

  return text.replace(/\s+/g, ' ').trim();
}

export function inferCourseCategory(
  name: string,
  currentCategory?: string | null,
): CourseCategory {
  if (
    currentCategory &&
    currentCategory !== 'OTHER' &&
    Object.values(CourseCategory).includes(currentCategory as CourseCategory)
  ) {
    return currentCategory as CourseCategory;
  }

  const lower = (name || '').toLowerCase();
  for (const rule of DEGREE_PREFIX_RULES) {
    if (rule.pattern.test(lower) && rule.defaultCategory) {
      return rule.defaultCategory;
    }
  }

  if (/dental|\bbds\b|\bmds\b/.test(lower)) return CourseCategory.DENTAL;
  if (/veterinary|\bb\.?v\.?sc\b|\bm\.?v\.?sc\b/.test(lower)) return CourseCategory.VETERINARY;
  if (/ayurved|\bbams\b/.test(lower)) return CourseCategory.AYURVEDA;
  if (/unani|\bbums\b/.test(lower)) return CourseCategory.UNANI;
  if (/homeopath|\bhomoeopath|\bbhms\b/.test(lower)) return CourseCategory.HOMEOPATHY;
  if (/paramedical|physiotherapy|\bbpt\b|\bmpt\b|dmlt|bmlt|optometry|radiology|dialysis/.test(lower)) {
    return CourseCategory.PARAMEDICAL;
  }
  if (/nursing|gnm|anm|midwifery/.test(lower)) return CourseCategory.NURSING;
  if (/pharm|b\.?pharm|m\.?pharm|d\.?pharm/.test(lower)) return CourseCategory.PHARMACY;
  if (/mbbs|md\b|ms\b|medical|surgery|medicine/.test(lower)) {
    return CourseCategory.MEDICAL;
  }
  if (/b\.?tech|m\.?tech|\bb\.?e\b|engineering|polytechnic|diploma in|computer\s+engineering/.test(lower)) {
    return CourseCategory.ENGINEERING;
  }
  if (/bca|mca|computer\s+applications/.test(lower)) return CourseCategory.COMPUTER_APPLICATIONS;
  if (/mba|bba|pgdm|pgp|management|business\s+administration/.test(lower)) {
    return CourseCategory.MANAGEMENT;
  }
  if (/llb|ll\.?b|llm|ll\.?m|law|legal/.test(lower)) return CourseCategory.LAW;
  if (/b\.?com|m\.?com|commerce|accounting|chartered/.test(lower)) return CourseCategory.COMMERCE;
  if (/hotel|hospitality|tourism|culinary|bhm/.test(lower)) return CourseCategory.HOTEL_MANAGEMENT;
  if (/b\.?sc|\bb\.?s\b|m\.?sc|science|research|physics|chemistry|biotech/.test(lower)) {
    return CourseCategory.SCIENCE;
  }
  if (/b\.?a\b|m\.?a\b|english|economics|history|political|humanities|arts/.test(lower)) {
    return CourseCategory.ARTS;
  }
  if (/b\.?ed|m\.?ed|education/.test(lower)) return CourseCategory.EDUCATION;
  if (/b\.?des|m\.?des|design|fashion/.test(lower)) return CourseCategory.DESIGN;
  if (/agri|agriculture/.test(lower)) return CourseCategory.AGRICULTURE;

  return CourseCategory.OTHER;
}

export function inferStreamLabel(category: CourseCategory, level: CourseLevel): string {
  if (level === CourseLevel.DIPLOMA && category === CourseCategory.ENGINEERING) {
    return 'Polytechnic';
  }
  switch (category) {
    case CourseCategory.ENGINEERING:
      return 'Engineering';
    case CourseCategory.MANAGEMENT:
      return 'Management';
    case CourseCategory.MEDICAL:
      return 'Medical';
    case CourseCategory.DENTAL:
      return 'Dental';
    case CourseCategory.VETERINARY:
      return 'Veterinary';
    case CourseCategory.AYURVEDA:
      return 'Ayurveda';
    case CourseCategory.UNANI:
      return 'Unani';
    case CourseCategory.HOMEOPATHY:
      return 'Homeopath';
    case CourseCategory.PARAMEDICAL:
      return 'Paramedical';
    case CourseCategory.LAW:
      return 'Law';
    case CourseCategory.COMMERCE:
      return 'Commerce';
    case CourseCategory.SCIENCE:
      return 'Sciences';
    case CourseCategory.ARTS:
      return 'Arts & Humanities';
    case CourseCategory.PHARMACY:
      return 'Pharmacy';
    case CourseCategory.NURSING:
      return 'Nursing';
    case CourseCategory.HOTEL_MANAGEMENT:
      return 'Hotel Management';
    case CourseCategory.COMPUTER_APPLICATIONS:
      return 'Computer Applications';
    case CourseCategory.DESIGN:
      return 'Design';
    case CourseCategory.EDUCATION:
      return 'Education';
    case CourseCategory.AGRICULTURE:
      return 'Agriculture';
    default:
      return 'General';
  }
}

export function analyzeCanonicalCourse(input: {
  name: string;
  level?: string | null;
  category?: string | null;
  specialization?: string | null;
  degreeType?: string | null;
}): CanonicalCourseAnalysis {
  const cleanName = (input.name || '').trim().replace(/\s+/g, ' ');
  let matchedDegree: string | null = input.degreeType?.trim() || null;
  let inferredLevel: CourseLevel =
    input.level && Object.values(CourseLevel).includes(input.level as CourseLevel)
      ? (input.level as CourseLevel)
      : CourseLevel.UG;
  let remainingSpec = '';

  for (const rule of DEGREE_PREFIX_RULES) {
    const match = cleanName.match(rule.pattern);
    if (match) {
      if (!matchedDegree) matchedDegree = rule.degreeType;
      if (!input.level && rule.defaultLevel) inferredLevel = rule.defaultLevel;
      remainingSpec = cleanName.slice(match[0].length).replace(/^[\s\-:–—]+/, '').trim();
      break;
    }
  }

  // Strip wrapper "(Commerce)" on "B.Com (Commerce)" etc. when specialization is just repeating the degree domain
  let specialization = input.specialization?.trim() || remainingSpec || null;
  if (specialization) {
    if (
      matchedDegree === 'B.Com' &&
      /^\(commerce\)$/i.test(specialization)
    ) {
      specialization = null;
    } else if (
      matchedDegree === 'BBA' &&
      /^\(bachelor of business administration\)$/i.test(specialization)
    ) {
      specialization = null;
    } else if (
      matchedDegree === 'MD' &&
      /^\(doctor of medicine\)$/i.test(specialization)
    ) {
      specialization = null;
    }
  }

  const category = inferCourseCategory(cleanName, input.category);
  const stream = inferStreamLabel(category, inferredLevel);
  const normalizedName = normalizeCourseText(cleanName);

  const canonicalKey = [
    (matchedDegree || 'general').toLowerCase().replace(/[^a-z0-9]+/g, ''),
    inferredLevel.toLowerCase(),
    normalizedName,
  ].join('::');

  const aliases = Array.from(
    new Set(
      [
        cleanName,
        matchedDegree && specialization ? `${matchedDegree} ${specialization}` : null,
      ].filter((x): x is string => Boolean(x && x.trim())),
    ),
  );

  return {
    canonicalName: cleanName,
    normalizedName,
    canonicalKey,
    slug: buildCourseSlug(cleanName),
    degreeType: matchedDegree,
    specialization,
    level: inferredLevel,
    category,
    stream,
    aliases,
  };
}

function tokenJaccard(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter((w) => w.length > 1));
  const setB = new Set(b.split(' ').filter((w) => w.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function findDuplicateCourseCandidates(
  input: {
    name: string;
    level?: string | null;
    category?: string | null;
    specialization?: string | null;
    degreeType?: string | null;
  },
  existingMasters: CourseMasterMatchCandidate[],
): DuplicateCheckResult {
  const normalizedInput = analyzeCanonicalCourse(input);

  // 1. Exact canonical match (same normalizedName OR same canonicalKey OR alias match + compatible level)
  let exactMatch: CourseMasterMatchCandidate | null = null;
  for (const m of existingMasters) {
    const aliasNormalized = (m.aliases || []).map((a) => normalizeCourseText(a));
    if (
      m.canonicalKey === normalizedInput.canonicalKey ||
      m.normalizedName === normalizedInput.normalizedName ||
      (aliasNormalized.includes(normalizedInput.normalizedName) &&
        m.level === normalizedInput.level)
    ) {
      exactMatch = m;
      break;
    }
  }

  // 2. Near-duplicate warning candidates (different exact key, but high similarity AND non-conflicting degree program)
  const nearMatches: Array<CourseMasterMatchCandidate & { score: number; reason: string }> = [];
  for (const m of existingMasters) {
    if (exactMatch && m.id === exactMatch.id) continue;

    // Never suggest merging distinct levels (UG vs PG) or completely incompatible core degrees like MBBS vs BDS or B.Tech vs BCA
    if (m.level !== normalizedInput.level) continue;

    const sim = tokenJaccard(m.normalizedName, normalizedInput.normalizedName);
    const sameCategory = m.category === normalizedInput.category;

    const isCompatibleDegree =
      !m.degreeType ||
      !normalizedInput.degreeType ||
      m.degreeType === normalizedInput.degreeType ||
      (new Set(['B.Tech', 'B.E.']).has(m.degreeType) &&
        new Set(['B.Tech', 'B.E.']).has(normalizedInput.degreeType)) ||
      (new Set(['B.Com', 'B.Com (Hons)']).has(m.degreeType) &&
        new Set(['B.Com', 'B.Com (Hons)']).has(normalizedInput.degreeType)) ||
      (new Set(['B.A.', 'B.A. (Hons)']).has(m.degreeType) &&
        new Set(['B.A.', 'B.A. (Hons)']).has(normalizedInput.degreeType));

    // Only flag genuine near matches (e.g., B.Tech Computer Engineering vs B.Tech CSE, or UIET variant)
    if (isCompatibleDegree && sameCategory && sim >= 0.45) {
      let reason = 'High syllabus & title similarity within same degree level';
      if (m.degreeType && normalizedInput.degreeType && m.degreeType !== normalizedInput.degreeType) {
        reason = `Equivalent engineering degree variant (${m.degreeType} vs ${normalizedInput.degreeType})`;
      } else if (
        m.normalizedName.includes(normalizedInput.normalizedName) ||
        normalizedInput.normalizedName.includes(m.normalizedName)
      ) {
        reason = 'Specialization / campus variant of existing course';
      }

      nearMatches.push({
        ...m,
        score: Number(sim.toFixed(2)),
        reason,
      });
    }
  }

  nearMatches.sort((a, b) => b.score - a.score);

  return {
    exactMatch,
    nearMatches: nearMatches.slice(0, 5),
    normalizedInput,
  };
}

export function getTargetCourseLevelsForEducation(
  educationLevel?: string | null,
): CourseLevel[] | null {
  if (!educationLevel) return null;
  const lvl = educationLevel.trim().toLowerCase();
  if (!lvl || lvl === 'other') return null;

  if (lvl.includes('10') || lvl === 'tenth' || lvl === 'matric') {
    return [CourseLevel.DIPLOMA, CourseLevel.CERTIFICATE];
  }
  if (lvl.includes('12') || lvl === 'twelfth' || lvl === '10+2') {
    return [
      CourseLevel.UG,
      CourseLevel.DIPLOMA,
      CourseLevel.CERTIFICATE,
      CourseLevel.INTEGRATED,
    ];
  }
  if (lvl.includes('diploma') || lvl === 'polytechnic') {
    return [
      CourseLevel.UG,
      CourseLevel.DIPLOMA,
      CourseLevel.CERTIFICATE,
      CourseLevel.INTEGRATED,
    ];
  }
  if (lvl.includes('postgrad') || lvl === 'pg' || lvl.includes('master') || lvl.includes('doctor')) {
    return [CourseLevel.PHD, CourseLevel.PG, CourseLevel.CERTIFICATE];
  }
  if (lvl.includes('undergrad') || lvl === 'ug' || lvl.includes('graduat')) {
    return [CourseLevel.PG, CourseLevel.CERTIFICATE];
  }
  return null;
}

export function getStreamFilterAliases(stream?: string | null): string[] {
  if (!stream) return [];
  const raw = stream.trim();
  const st = raw.toLowerCase();
  const set = new Set<string>([raw]);

  if (st.includes('pcmb')) {
    ['Science PCMB', 'Science - PCMB', 'Science'].forEach((s) => set.add(s));
  } else if (st.includes('pcm')) {
    ['Science PCM', 'Science - PCM'].forEach((s) => set.add(s));
  } else if (st.includes('pcb')) {
    ['Science PCB', 'Science - PCB'].forEach((s) => set.add(s));
  } else if (st === 'commerce with maths') {
    ['Commerce with Maths', 'Commerce'].forEach((s) => set.add(s));
  } else if (st === 'commerce without maths') {
    ['Commerce without Maths'].forEach((s) => set.add(s));
  } else if (st.includes('art') || st.includes('humanit')) {
    ['Arts / Humanities', 'Humanity / Arts', 'Arts'].forEach((s) => set.add(s));
  } else if (st.includes('vocational') || st.includes('agriculture')) {
    ['Vocational / Agriculture', 'Vocational'].forEach((s) => set.add(s));
  }
  return Array.from(set);
}

export function getEligibleCategoriesForStream(
  stream?: string | null,
  educationLevel?: string | null,
): CourseCategory[] | null {
  if (!stream) return null;
  const st = stream.trim().toLowerCase();
  if (
    !st ||
    st === 'all' ||
    st === 'all_streams' ||
    st === 'other' ||
    st === 'not applicable' ||
    st === 'general' ||
    st === 'general / all subjects'
  ) {
    return null;
  }

  // PDF Section 4: Science PCB (Biology) -> Medical, Nursing, Pharmacy, Agri, Sciences, Cross-stream UG (excludes B.Tech)
  if (st.includes('pcb') && !st.includes('pcmb')) {
    return [
      CourseCategory.MEDICAL,
      CourseCategory.DENTAL,
      CourseCategory.VETERINARY,
      CourseCategory.AYURVEDA,
      CourseCategory.UNANI,
      CourseCategory.HOMEOPATHY,
      CourseCategory.PARAMEDICAL,
      CourseCategory.PHARMACY,
      CourseCategory.NURSING,
      CourseCategory.AGRICULTURE,
      CourseCategory.SCIENCE,
      CourseCategory.COMPUTER_APPLICATIONS,
      CourseCategory.MANAGEMENT,
      CourseCategory.LAW,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.DESIGN,
      CourseCategory.EDUCATION,
      CourseCategory.COMMERCE,
      CourseCategory.ARTS,
    ];
  }

  // PDF Section 4: Science PCM (Maths) -> Engineering, B.Arch, BCA, Sciences, Pharmacy, Agri, Cross-stream UG (excludes MBBS/Nursing)
  if (st.includes('pcm') && !st.includes('pcmb')) {
    return [
      CourseCategory.ENGINEERING,
      CourseCategory.COMPUTER_APPLICATIONS,
      CourseCategory.SCIENCE,
      CourseCategory.PHARMACY,
      CourseCategory.AGRICULTURE,
      CourseCategory.MANAGEMENT,
      CourseCategory.LAW,
      CourseCategory.COMMERCE,
      CourseCategory.ARTS,
      CourseCategory.DESIGN,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.EDUCATION,
    ];
  }

  // PDF Section 4: Science PCMB or generic Science -> Broadest PCM + PCB access
  if (st === 'science' || st.includes('pcmb') || st.includes('science (')) {
    if (st.includes('b.sc')) {
      return [
        CourseCategory.SCIENCE,
        CourseCategory.COMPUTER_APPLICATIONS,
        CourseCategory.AGRICULTURE,
        CourseCategory.MANAGEMENT,
        CourseCategory.EDUCATION,
        CourseCategory.LAW,
      ];
    }
    return [
      CourseCategory.ENGINEERING,
      CourseCategory.MEDICAL,
      CourseCategory.SCIENCE,
      CourseCategory.COMPUTER_APPLICATIONS,
      CourseCategory.PHARMACY,
      CourseCategory.NURSING,
      CourseCategory.AGRICULTURE,
      CourseCategory.MANAGEMENT,
      CourseCategory.LAW,
      CourseCategory.DESIGN,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.EDUCATION,
      CourseCategory.COMMERCE,
      CourseCategory.ARTS,
    ];
  }

  // PDF Section 4: Commerce with Maths vs Commerce without Maths
  if (st.includes('commerce without maths')) {
    return [
      CourseCategory.COMMERCE,
      CourseCategory.MANAGEMENT,
      CourseCategory.LAW,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.DESIGN,
      CourseCategory.EDUCATION,
      CourseCategory.ARTS,
    ];
  }

  if (
    st.includes('commerce') ||
    st.includes('b.com') ||
    st.includes('bba') ||
    st.includes('bms')
  ) {
    return [
      CourseCategory.COMMERCE,
      CourseCategory.MANAGEMENT,
      CourseCategory.LAW,
      CourseCategory.COMPUTER_APPLICATIONS,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.DESIGN,
      CourseCategory.EDUCATION,
      CourseCategory.ARTS,
    ];
  }

  // PDF Section 4 & 6: Arts / Humanities & BA PG pathway
  if (st.includes('art') || st.includes('humanit') || st.startsWith('ba')) {
    return [
      CourseCategory.ARTS,
      CourseCategory.LAW,
      CourseCategory.MANAGEMENT,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.DESIGN,
      CourseCategory.EDUCATION,
      CourseCategory.COMMERCE,
      CourseCategory.COMPUTER_APPLICATIONS,
    ];
  }

  // Vocational / Agriculture
  if (st.includes('vocational') || st.includes('agriculture')) {
    return [
      CourseCategory.AGRICULTURE,
      CourseCategory.DESIGN,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.MANAGEMENT,
      CourseCategory.ARTS,
      CourseCategory.COMMERCE,
      CourseCategory.COMPUTER_APPLICATIONS,
      CourseCategory.EDUCATION,
      CourseCategory.OTHER,
    ];
  }

  // PDF Section 6 & Diploma: B.Tech / B.E. or Engineering / Polytechnic
  if (
    st.includes('engineering') ||
    st.includes('polytechnic') ||
    st.includes('b.tech') ||
    st.includes('b.e.')
  ) {
    const lvlLower = (educationLevel || '').toLowerCase();
    const isGrad = lvlLower.includes('undergrad') || lvlLower.includes('postgrad');
    return isGrad
      ? [
          CourseCategory.ENGINEERING,
          CourseCategory.COMPUTER_APPLICATIONS,
          CourseCategory.MANAGEMENT,
          CourseCategory.SCIENCE,
          CourseCategory.DESIGN,
        ]
      : [
          CourseCategory.ENGINEERING,
          CourseCategory.COMPUTER_APPLICATIONS,
          CourseCategory.DESIGN,
          CourseCategory.SCIENCE,
        ];
  }

  if (
    st.includes('medical') ||
    st.includes('paramedical') ||
    st.includes('nursing') ||
    st.includes('mbbs') ||
    st.includes('bds') ||
    st.includes('ayush')
  ) {
    return [
      CourseCategory.MEDICAL,
      CourseCategory.PHARMACY,
      CourseCategory.NURSING,
      CourseCategory.SCIENCE,
      CourseCategory.MANAGEMENT,
    ];
  }

  if (st.includes('pharmacy') || st.includes('b.pharm')) {
    return [
      CourseCategory.PHARMACY,
      CourseCategory.MEDICAL,
      CourseCategory.SCIENCE,
      CourseCategory.MANAGEMENT,
    ];
  }

  if (st.includes('management') || st.includes('business')) {
    return [
      CourseCategory.MANAGEMENT,
      CourseCategory.COMMERCE,
      CourseCategory.HOTEL_MANAGEMENT,
      CourseCategory.LAW,
    ];
  }

  if (
    st.includes('computer') ||
    st.includes('bca') ||
    st.includes('b.sc cs') ||
    st.includes(' it')
  ) {
    return [
      CourseCategory.COMPUTER_APPLICATIONS,
      CourseCategory.ENGINEERING,
      CourseCategory.SCIENCE,
      CourseCategory.MANAGEMENT,
    ];
  }

  if (st.includes('law') || st.includes('ll.b') || st.includes('llb')) {
    return [CourseCategory.LAW, CourseCategory.MANAGEMENT, CourseCategory.ARTS];
  }

  if (st.includes('hotel') || st.includes('hospitality')) {
    return [CourseCategory.HOTEL_MANAGEMENT, CourseCategory.MANAGEMENT];
  }

  if (
    st.includes('design') ||
    st.includes('fashion') ||
    st.includes('b.des') ||
    st.includes('bfa') ||
    st.includes('media')
  ) {
    return [CourseCategory.DESIGN, CourseCategory.ARTS, CourseCategory.MANAGEMENT];
  }

  if (st.includes('education') || st.includes('teaching')) {
    return [CourseCategory.EDUCATION, CourseCategory.ARTS, CourseCategory.SCIENCE];
  }

  return null;
}

/**
 * PDF Sections 3, 5, 6 & 9: Authoritative course -> department / specialization catalog.
 */
export function getPdfDepartmentsForCourse(
  courseName?: string | null,
  category?: string | null,
  level?: string | null,
): string[] {
  const n = (courseName || '').toLowerCase();
  const cat = (category || '').toUpperCase();
  const lvl = (level || '').toUpperCase();

  // PG Engineering (M.Tech / M.E.)
  if (
    /\bm\.?\s*tech\b|\bm\.?\s*e\b|master of technology|master of engineering/.test(n) ||
    (cat === 'ENGINEERING' && lvl === 'PG')
  ) {
    return [
      'Computer Science & Engineering (CSE)',
      'Artificial Intelligence & Machine Learning (AI/ML)',
      'Data Science',
      'Cyber Security',
      'VLSI Design & Embedded Systems',
      'Power Systems',
      'Structural Engineering',
      'Manufacturing Engineering',
      'Robotics & Automation',
      'Product / Project Management',
      'Civil Engineering',
      'Mechanical Engineering',
      'Electronics & Communication (ECE)',
    ];
  }

  // Diploma / Polytechnic
  if (lvl === 'DIPLOMA' && (cat === 'ENGINEERING' || n.includes('polytechnic') || n.includes('engineering'))) {
    return [
      'Computer Science & Engineering (CSE)',
      'Civil Engineering',
      'Mechanical Engineering',
      'Electrical Engineering',
      'Electronics & Communication (ECE)',
      'Information Technology (IT)',
      'Automobile Engineering',
      'Chemical Engineering',
      'Agricultural Engineering',
    ];
  }

  // UG Engineering & Technology (B.Tech / B.E.)
  if (
    /\bb\.?\s*tech\b|\bb\.?\s*e\.?\b|bachelor of technology|bachelor of engineering/.test(n) ||
    cat === 'ENGINEERING'
  ) {
    return [
      'Computer Science & Engineering (CSE)',
      'Information Technology (IT)',
      'Artificial Intelligence & Machine Learning (AI/ML)',
      'Data Science',
      'Cyber Security',
      'Computer Science & Business Systems',
      'Electronics & Communication (ECE)',
      'Electrical Engineering',
      'Mechanical Engineering',
      'Civil Engineering',
      'Chemical Engineering',
      'Automobile Engineering',
      'Aerospace / Aeronautical Engineering',
      'Biotechnology Engineering',
      'Biomedical Engineering',
      'Food Technology',
      'Agricultural Engineering',
      'Dairy Technology',
      'Environmental Engineering',
      'Mining / Metallurgical / Production Engineering',
    ];
  }

  // Computer Applications (MCA / BCA / M.Sc CS / B.Sc CS / IT)
  if (/\bmca\b|\bm\.?\s*sc\.?\s*(cs|it|computer|data)/.test(n) || (cat === 'COMPUTER_APPLICATIONS' && lvl === 'PG')) {
    return [
      'Software Engineering',
      'Artificial Intelligence & Machine Learning (AI/ML)',
      'Cloud Computing',
      'Cyber Security',
      'Data Analytics & Data Science',
      'Computer Networks',
      'Information Systems',
    ];
  }
  if (/\bbca\b/.test(n) || cat === 'COMPUTER_APPLICATIONS') {
    return [
      'General',
      'Software Development',
      'Cloud Computing',
      'Cyber Security',
      'Data Analytics',
      'AI & Machine Learning',
      'Web & Mobile Application Development',
      'Networking',
      'Database Management & Systems',
      'Game Development',
      'UI / UX and Human-Computer Interaction',
    ];
  }

  // Physiotherapy / Occupational Therapy (PDF Page 9)
  if (/\bbpt\b|\bmpt\b|\bbot\b|physiotherapy|occupational therapy/.test(n)) {
    return [
      'Musculoskeletal Physiotherapy',
      'Neurology Physiotherapy',
      'Cardiopulmonary Physiotherapy',
      'Sports Physiotherapy',
      'Community Physiotherapy',
      'Occupational Therapy',
    ];
  }

  // Nursing (PDF Page 8)
  if (n.includes('nursing') || cat === 'NURSING') {
    return [
      'Medical-Surgical Nursing',
      'Community Health Nursing',
      'Child Health (Paediatric) Nursing',
      'Mental Health (Psychiatric) Nursing',
      'Obstetrics & Gynaecological Nursing',
    ];
  }

  // Pharmacy (PDF Page 4 & 8 & 10)
  if (n.includes('pharm') || cat === 'PHARMACY') {
    return [
      'Pharmaceutics',
      'Pharmaceutical Chemistry',
      'Pharmacology',
      'Pharmacognosy',
      'Pharmaceutical Analysis',
      'Quality Assurance',
      'Regulatory Affairs',
      'Pharmacy Practice',
      'Industrial Pharmacy',
    ];
  }

  // Medical & Allied Health (PDF Page 4)
  if (cat === 'MEDICAL' || /\bmbbs\b|\bbds\b|\bbams\b|\bbhms\b|\bbums\b|\bbsms\b|paramedical|mlt/.test(n)) {
    return [
      'MBBS – Medicine & Surgery',
      'BDS – Dental Surgery',
      'BAMS – Ayurveda',
      'BHMS – Homoeopathy',
      'BUMS – Unani Medicine',
      'BSMS – Siddha Medicine',
      'Medical Laboratory Technology (MLT)',
      'Radiology / Medical Imaging Technology',
      'Operation Theatre Technology',
      'Anaesthesia Technology',
      'Optometry',
      'Dialysis Technology',
      'Cardiac Care Technology',
      'Respiratory Therapy',
      'Emergency & Trauma Care',
      'Nutrition & Dietetics',
      'Audiology & Speech-Language Pathology',
    ];
  }

  // Agriculture & Veterinary (PDF Page 5)
  if (cat === 'AGRICULTURE' || n.includes('agricult') || n.includes('veterinary') || n.includes('horticult')) {
    return [
      'Agriculture',
      'Horticulture',
      'Forestry',
      'Fisheries Science',
      'Community Science',
      'Food Nutrition & Dietetics',
      'Sericulture',
      'Natural Farming',
      'Agribusiness Management',
      'Dairy Technology',
      'Food Technology',
      'Veterinary Science & Animal Husbandry',
    ];
  }

  // Commerce (B.Com / M.Com)
  if (cat === 'COMMERCE' || /\bb\.?\s*com\b|\bm\.?\s*com\b/.test(n)) {
    return [
      'General',
      'Accounting & Finance',
      'Banking & Insurance',
      'Taxation',
      'Auditing',
      'Financial Markets',
      'Economics',
      'Business Analytics',
      'International Business',
      'E-Commerce',
      'FinTech',
      'Corporate Accounting',
      'Investment / Wealth Management',
      'CA / CS / CMA Pathway',
    ];
  }

  // Management (BBA / BMS / BBM / MBA / PGDM)
  if (cat === 'MANAGEMENT' || /\bbba\b|\bbms\b|\bbbm\b|\bmba\b|\bpgdm\b/.test(n)) {
    return [
      'General Management',
      'Marketing',
      'Finance',
      'Human Resource Management (HR)',
      'International Business',
      'Business Analytics',
      'Operations & Supply Chain',
      'Entrepreneurship',
      'Retail Management',
      'Digital Marketing',
      'Logistics & Supply Chain',
      'Healthcare / Hospital Management',
      'Event Management',
      'Sports Management',
      'Aviation Management',
    ];
  }

  // Law (Integrated Law / LL.B / LL.M)
  if (cat === 'LAW' || /\bll\.?\s*b\b|\bll\.?\s*m\b|law\b/.test(n)) {
    if (/\bll\.?\s*m\b/.test(n)) {
      return [
        'Corporate Law',
        'Criminal Law',
        'Constitutional Law',
        'International Law',
        'Intellectual Property Rights (IPR)',
        'Taxation Law',
        'Human Rights',
      ];
    }
    return [
      'BA LL.B',
      'BBA LL.B',
      'B.Com LL.B',
      'B.Sc LL.B',
      'BLS LL.B',
      'LL.B (3-Year Graduate Entry)',
    ];
  }

  // Hotel & Hospitality (PDF Page 6 & 8 & 10)
  if (cat === 'HOTEL_MANAGEMENT' || /\bbhm\b|\bbhmct\b|hospitality|hotel|culinary|tourism/.test(n)) {
    return [
      'Food Production / Culinary Arts',
      'Food & Beverage Service',
      'Front Office',
      'Housekeeping',
      'Hospitality Operations',
      'Hospitality Management',
      'Travel & Tourism',
      'Event & Convention Management',
      'Bakery & Confectionery',
      'Cruise / Airline Hospitality',
    ];
  }

  // Design, Fine Arts & Creative Media (PDF Page 6 & 8 & 10)
  if (cat === 'DESIGN' || /\bb\.?\s*des\b|\bm\.?\s*des\b|\bbfa\b|\bmfa\b|design/.test(n)) {
    return [
      'Communication / Graphic Design',
      'Product / Industrial Design',
      'Fashion Design',
      'Textile Design',
      'Interior / Spatial Design',
      'UI / UX Design',
      'Animation',
      'Game Design',
      'Film & Video',
      'Photography',
      'Illustration',
      'Ceramic / Jewellery Design',
      'Applied Arts',
      'Lifestyle Accessory Design',
    ];
  }

  // Education & Teaching (PDF Page 7)
  if (cat === 'EDUCATION' || /\bb\.?\s*ed\b|\bd\.?\s*el\.?\s*ed\b|education|teaching/.test(n)) {
    return [
      '4-Year Integrated Teacher Education (ITEP)',
      'Elementary Education (D.El.Ed)',
      'Special Education',
      'Physical Education',
      'Early Childhood Care & Education',
      'B.Ed (After Graduation)',
    ];
  }

  // Journalism, Media & Communication (PDF Page 6)
  if (/\bbjmc\b|\bbmm\b|journalism|mass comm|media/.test(n)) {
    return [
      'Print Journalism',
      'Broadcast Journalism',
      'Digital Media',
      'Advertising',
      'Public Relations',
      'Film & Television',
      'Radio',
      'Content & Social Media',
      'Media Production',
      'Corporate Communication',
    ];
  }

  // Pure Sciences (B.Sc / M.Sc)
  if (cat === 'SCIENCE' || /\bb\.?\s*sc\b|\bm\.?\s*sc\b/.test(n)) {
    return [
      'Physics',
      'Chemistry',
      'Mathematics',
      'Statistics',
      'Computer Science',
      'Information Technology (IT)',
      'Biology',
      'Botany',
      'Zoology',
      'Microbiology',
      'Biotechnology',
      'Environmental Science',
      'Agriculture',
      'Horticulture',
    ];
  }

  // Arts, Humanities & Social Sciences (BA / MA / BSW / MSW)
  if (cat === 'ARTS' || /\bb\.?\s*a\.?\b|\bm\.?\s*a\.?\b|\bbsw\b|\bmsw\b|humanit|arts/.test(n)) {
    return [
      'English',
      'Hindi / Regional Languages',
      'History',
      'Political Science',
      'Sociology',
      'Psychology',
      'Economics',
      'Geography',
      'Philosophy',
      'Public Administration',
      'Anthropology',
      'Social Work',
      'International Relations',
      'Development Studies',
      'Journalism & Mass Communication',
      'Languages',
    ];
  }

  return [];
}

export function inferDefaultEligibilityTags(
  level: CourseLevel,
  category: CourseCategory,
  primaryStream?: string | null,
): { eligibleLevels: string[]; eligibleStreams: string[] } {
  let eligibleLevels: string[] = ['12th', 'Diploma'];
  if (level === CourseLevel.PG) {
    eligibleLevels = ['Undergraduate', 'Postgraduate'];
  } else if (level === CourseLevel.PHD) {
    eligibleLevels = ['Postgraduate'];
  } else if (level === CourseLevel.DIPLOMA || level === CourseLevel.CERTIFICATE) {
    eligibleLevels = ['10th', '12th'];
  }

  const streams = new Set<string>();
  if (primaryStream) streams.add(primaryStream);

  switch (category) {
    case CourseCategory.ENGINEERING:
      ['Science', 'Science - PCM', 'Engineering & Technology', 'Engineering / Polytechnic'].forEach((s) =>
        streams.add(s),
      );
      break;
    case CourseCategory.MEDICAL:
    case CourseCategory.DENTAL:
    case CourseCategory.VETERINARY:
    case CourseCategory.AYURVEDA:
    case CourseCategory.UNANI:
    case CourseCategory.HOMEOPATHY:
    case CourseCategory.PARAMEDICAL:
    case CourseCategory.NURSING:
      ['Science', 'Science - PCB', 'Medical & Allied Health', 'Medical / Paramedical'].forEach((s) =>
        streams.add(s),
      );
      break;
    case CourseCategory.PHARMACY:
      ['Science', 'Science - PCB', 'Science - PCM', 'Pharmacy'].forEach((s) => streams.add(s));
      break;
    case CourseCategory.SCIENCE:
    case CourseCategory.AGRICULTURE:
      ['Science', 'Science - PCM', 'Science - PCB'].forEach((s) => streams.add(s));
      break;
    case CourseCategory.COMPUTER_APPLICATIONS:
      ['Science', 'Commerce', 'Computer Applications', 'Engineering & Technology'].forEach((s) =>
        streams.add(s),
      );
      break;
    case CourseCategory.COMMERCE:
      ['Commerce', 'Science'].forEach((s) => streams.add(s));
      break;
    case CourseCategory.MANAGEMENT:
      ['Management', 'Commerce', 'Science', 'Humanity / Arts', 'Engineering & Technology'].forEach((s) =>
        streams.add(s),
      );
      break;
    case CourseCategory.LAW:
      ['Law', 'Humanity / Arts', 'Commerce', 'Science'].forEach((s) => streams.add(s));
      break;
    case CourseCategory.ARTS:
    case CourseCategory.EDUCATION:
      ['Humanity / Arts', 'Arts', 'Commerce', 'Science'].forEach((s) => streams.add(s));
      break;
    case CourseCategory.HOTEL_MANAGEMENT:
    case CourseCategory.DESIGN:
      ['Humanity / Arts', 'Commerce', 'Science', 'Hotel Management', 'Design'].forEach((s) =>
        streams.add(s),
      );
      break;
    default:
      ['Science', 'Commerce', 'Humanity / Arts'].forEach((s) => streams.add(s));
      break;
  }

  return {
    eligibleLevels,
    eligibleStreams: Array.from(streams),
  };
}

/** Normalize comma-separated or array student credit card states into Title Case unique values. */
export function normalizeStudentCreditCardStates(
  input?: string[] | string | null,
  includeBihar?: boolean,
): string[] {
  const rawList: string[] = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(/[,;|/]+/)
      : [];
  const seen = new Map<string, string>();
  for (const raw of rawList) {
    const trimmed = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    const formatted = trimmed.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
    if (!seen.has(key)) seen.set(key, formatted);
  }
  if (includeBihar && !seen.has('bihar')) {
    seen.set('bihar', 'Bihar');
  }
  return Array.from(seen.values());
}

/** Return case variants for PostgreSQL String[] array `hasSome` matching. */
export function buildStateMatchVariants(state: string): string[] {
  const trimmed = (state || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return [];
  const title = trimmed.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
  return Array.from(
    new Set([trimmed, title, trimmed.toLowerCase(), trimmed.toUpperCase()]),
  );
}

/** Map any stream label / enum slug to normalized category token + keyword aliases for filtering. */
export function resolveCategoryFilterSpec(rawCategory?: string | null): {
  enumCategory?: CourseCategory;
  keywords: string[];
} {
  if (!rawCategory) return { keywords: [] };
  const cleaned = rawCategory.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (!cleaned || cleaned === 'ALL') return { keywords: [] };

  const aliasToEnum: Record<string, CourseCategory> = {
    SCIENCES: CourseCategory.SCIENCE,
    HOMEOPATH: CourseCategory.HOMEOPATHY,
    HOSPITALITY: CourseCategory.HOTEL_MANAGEMENT,
    MEDICAL_AND_ALLIED: CourseCategory.MEDICAL,
  };
  const resolvedEnum =
    aliasToEnum[cleaned] ||
    (Object.values(CourseCategory).includes(cleaned as CourseCategory)
      ? (cleaned as CourseCategory)
      : undefined);

  const keywordMap: Record<string, string[]> = {
    ENGINEERING: ['B.Tech', 'B.E.', 'M.Tech', 'Engineering', 'Technology', 'B.Arch'],
    MANAGEMENT: ['MBA', 'BBA', 'PGDM', 'PGP', 'Management', 'Business'],
    MEDICAL: ['MBBS', 'MD ', 'MD(', 'MS ', 'Doctor of Medicine', 'Medical', 'Medicine'],
    DENTAL: ['BDS', 'MDS', 'Dental'],
    VETERINARY: ['Veterinary', 'B.V.Sc', 'M.V.Sc', 'BVSc'],
    AYURVEDA: ['Ayurveda', 'Ayurvedic', 'BAMS'],
    UNANI: ['Unani', 'BUMS'],
    HOMEOPATHY: ['Homeopath', 'Homoeopath', 'BHMS'],
    PARAMEDICAL: ['Paramedical', 'Physiotherapy', 'BPT', 'MPT', 'DMLT', 'BMLT', 'Optometry', 'Radiology'],
    PHARMACY: ['Pharmacy', 'B.Pharm', 'M.Pharm', 'D.Pharm', 'Pharm.D'],
    NURSING: ['Nursing', 'B.Sc Nursing', 'GNM', 'ANM', 'Midwifery'],
    AGRICULTURE: ['Agriculture', 'Agri', 'Horticulture', 'Forestry'],
    LAW: ['LL.B', 'LLB', 'LL.M', 'LLM', 'Law', 'Legal'],
    SCIENCE: ['B.Sc', 'M.Sc', 'B.S.', 'Science', 'Physics', 'Chemistry', 'Biotech'],
    COMPUTER_APPLICATIONS: ['BCA', 'MCA', 'Computer Application', 'Data Science', 'Cyber'],
    HOTEL_MANAGEMENT: ['Hotel', 'Hospitality', 'Culinary', 'BHM', 'BHMCT', 'Tourism'],
    EDUCATION: ['B.Ed', 'M.Ed', 'D.El.Ed', 'Education', 'Teaching'],
    COMMERCE: ['B.Com', 'M.Com', 'Commerce', 'Accounting', 'Finance'],
    ARTS: ['B.A.', 'M.A.', 'Arts', 'Humanities', 'Economics', 'English'],
    POLYTECHNIC: ['Polytechnic', 'Diploma'],
  };

  const lookupKey = resolvedEnum || cleaned;
  return {
    enumCategory: resolvedEnum,
    keywords: keywordMap[lookupKey] || [],
  };
}
