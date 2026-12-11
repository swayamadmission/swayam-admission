export interface AccreditationSource {
  approvals?: string[] | string | null;
  accreditation?: string | null;
  naacGrade?: string | null;
  nirfRanking?: number | null;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+]/g, "");
}

/**
 * Collects all distinct accreditations and statutory approvals for a college
 * from `approvals`, `accreditation`, `naacGrade`, and `nirfRanking` without truncation.
 */
export function getCollegeAccreditations(college: AccreditationSource): string[] {
  const items: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (raw?: string | null) => {
    const cleaned = typeof raw === "string" ? raw.trim() : "";
    if (!cleaned) return;
    const key = normalizeToken(cleaned);
    if (!key || seen.has(key)) return;
    seen.add(key);
    items.push(cleaned);
  };

  if (Array.isArray(college.approvals)) {
    for (const approval of college.approvals) {
      pushUnique(approval);
    }
  } else if (typeof college.approvals === "string" && college.approvals.trim()) {
    for (const part of college.approvals.split(/[,;|]+/)) {
      pushUnique(part);
    }
  }

  if (typeof college.accreditation === "string" && college.accreditation.trim()) {
    for (const part of college.accreditation.split(/[,;|]+/)) {
      pushUnique(part);
    }
  }

  if (typeof college.naacGrade === "string" && college.naacGrade.trim()) {
    const grade = college.naacGrade.trim();
    const naacLabel = /^naac\b/i.test(grade) ? grade : `NAAC ${grade}`;
    const alreadyHasNaacGrade = items.some((existing) => {
      const low = existing.toLowerCase();
      return low.includes("naac") && low.includes(grade.toLowerCase());
    });
    if (!alreadyHasNaacGrade) {
      pushUnique(naacLabel);
    }
  }

  if (college.nirfRanking !== undefined && college.nirfRanking !== null && Number(college.nirfRanking) > 0) {
    const alreadyHasNirf = items.some((existing) => existing.toLowerCase().includes("nirf"));
    if (!alreadyHasNirf) {
      pushUnique(`NIRF #${college.nirfRanking}`);
    }
  }

  return items;
}
