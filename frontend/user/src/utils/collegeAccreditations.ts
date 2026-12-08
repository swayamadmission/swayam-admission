export interface AccreditationSource {
  approvals?: string[] | null;
  accreditation?: string | null;
  naacGrade?: string | null;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+]/g, "");
}

/**
 * Collects all distinct accreditations and statutory approvals for a college
 * from `approvals`, `accreditation`, and `naacGrade` without truncation.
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

  return items;
}
