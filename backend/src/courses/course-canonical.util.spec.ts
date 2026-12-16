import { CourseCategory, CourseLevel } from '@prisma/client';
import {
  analyzeCanonicalCourse,
  findDuplicateCourseCandidates,
  getEligibleCategoriesForStream,
  getPdfDepartmentsForCourse,
  getStreamFilterAliases,
  getTargetCourseLevelsForEducation,
  inferCourseCategory,
  inferDefaultEligibilityTags,
  normalizeCourseText,
} from './course-canonical.util';

describe('Course Canonical Normalization & Deduplication Utility', () => {
  it('normalizes case, punctuation, spacing and MBBS aliases identically', () => {
    expect(normalizeCourseText('MBBS')).toBe('mbbs');
    expect(normalizeCourseText('m.b.b.s.')).toBe('mbbs');
    expect(normalizeCourseText('M. B. B. S')).toBe('mbbs');
    expect(normalizeCourseText('B.Tech CSE')).toBe(
      normalizeCourseText('b.tech computer science and engineering'),
    );
  });

  it('infers academic categories accurately without leaving courses in OTHER', () => {
    expect(inferCourseCategory('MBBS', 'OTHER')).toBe(CourseCategory.MEDICAL);
    expect(inferCourseCategory('MD (Doctor of Medicine)', 'OTHER')).toBe(
      CourseCategory.MEDICAL,
    );
    expect(
      inferCourseCategory('B.Tech Computer Science and Engineering', 'OTHER'),
    ).toBe(CourseCategory.ENGINEERING);
    expect(inferCourseCategory('B.A. LL.B. (Hons.)', 'OTHER')).toBe(
      CourseCategory.LAW,
    );
    expect(
      inferCourseCategory('BBA (Bachelor of Business Administration)', 'OTHER'),
    ).toBe(CourseCategory.MANAGEMENT);
    expect(inferCourseCategory('B.Com (Hons)', 'OTHER')).toBe(
      CourseCategory.COMMERCE,
    );
    expect(inferCourseCategory('B.S. (Research)', 'OTHER')).toBe(
      CourseCategory.SCIENCE,
    );
  });

  it('keeps distinct academic programs separate (MBBS != BDS, B.Tech != BCA, B.Com != B.Com Hons)', () => {
    const existingMasters = [
      {
        id: 'cm-mbbs',
        name: 'MBBS',
        slug: 'mbbs',
        normalizedName: 'mbbs',
        canonicalKey: 'mbbs::ug::mbbs',
        level: CourseLevel.UG,
        category: CourseCategory.MEDICAL,
        degreeType: 'MBBS',
        specialization: null,
        aliases: ['MBBS'],
      },
      {
        id: 'cm-btech-cse',
        name: 'B.Tech Computer Science and Engineering',
        slug: 'b-tech-computer-science-and-engineering',
        normalizedName: 'btech computer science and engineering',
        canonicalKey: 'btech::ug::btech computer science and engineering',
        level: CourseLevel.UG,
        category: CourseCategory.ENGINEERING,
        degreeType: 'B.Tech',
        specialization: 'Computer Science and Engineering',
        aliases: ['B.Tech CSE'],
      },
      {
        id: 'cm-bcom',
        name: 'B.Com',
        slug: 'b-com',
        normalizedName: 'bcom',
        canonicalKey: 'bcom::ug::bcom',
        level: CourseLevel.UG,
        category: CourseCategory.COMMERCE,
        degreeType: 'B.Com',
        specialization: null,
        aliases: ['B.Com (Commerce)'],
      },
    ];

    // Exact alias & case match for MBBS
    const mbbsDup = findDuplicateCourseCandidates(
      { name: 'm.b.b.s.', level: CourseLevel.UG },
      existingMasters,
    );
    expect(mbbsDup.exactMatch?.id).toBe('cm-mbbs');

    // Distinct medical degree BDS must NOT match MBBS
    const bdsCheck = findDuplicateCourseCandidates(
      { name: 'BDS', level: CourseLevel.UG },
      existingMasters,
    );
    expect(bdsCheck.exactMatch).toBeNull();
    expect(bdsCheck.nearMatches).toHaveLength(0);

    // Distinct computer program BCA must NOT match B.Tech CSE
    const bcaCheck = findDuplicateCourseCandidates(
      { name: 'BCA', level: CourseLevel.UG },
      existingMasters,
    );
    expect(bcaCheck.exactMatch).toBeNull();

    // Alias "B.Tech CSE" matches "B.Tech Computer Science and Engineering"
    const cseCheck = findDuplicateCourseCandidates(
      { name: 'B.Tech CSE', level: CourseLevel.UG },
      existingMasters,
    );
    expect(cseCheck.exactMatch?.id).toBe('cm-btech-cse');

    // Distinct engineering specialization Mechanical must NOT auto-match CSE
    const mechCheck = findDuplicateCourseCandidates(
      { name: 'B.Tech Mechanical Engineering', level: CourseLevel.UG },
      existingMasters,
    );
    expect(mechCheck.exactMatch).toBeNull();

    // B.Com (Hons) must NOT auto-merge into general B.Com, only warn as near-match
    const bcomHonsCheck = findDuplicateCourseCandidates(
      { name: 'B.Com (Hons)', level: CourseLevel.UG },
      existingMasters,
    );
    expect(bcomHonsCheck.exactMatch).toBeNull();
    expect(bcomHonsCheck.nearMatches[0]?.id).toBe('cm-bcom');
  });

  it('extracts degreeType cleanly for parenthetical programs like B.Com (Hons) and B.S. (Research)', () => {
    const bcomHons = analyzeCanonicalCourse({ name: 'B.Com (Hons)' });
    expect(bcomHons.degreeType).toBe('B.Com (Hons)');
    expect(bcomHons.category).toBe(CourseCategory.COMMERCE);

    const bsResearch = analyzeCanonicalCourse({ name: 'B.S. (Research)' });
    expect(bsResearch.degreeType).toBe('B.Sc/B.S.');
    expect(bsResearch.category).toBe(CourseCategory.SCIENCE);
  });

  it('resolves eligible target levels and stream categories for student ApplyNow eligibility', () => {
    expect(getTargetCourseLevelsForEducation('12th')).toContain(CourseLevel.UG);
    expect(getTargetCourseLevelsForEducation('12th')).not.toContain(CourseLevel.PG);
    expect(getTargetCourseLevelsForEducation('Undergraduate')).toContain(CourseLevel.PG);

    const scienceCats = getEligibleCategoriesForStream('Science', '12th') || [];
    expect(scienceCats).toContain(CourseCategory.ENGINEERING);
    expect(scienceCats).toContain(CourseCategory.MEDICAL);
    expect(scienceCats).toContain(CourseCategory.SCIENCE);
    expect(scienceCats).toContain(CourseCategory.COMMERCE);

    const commerceCats = getEligibleCategoriesForStream('Commerce', '12th') || [];
    expect(commerceCats).toContain(CourseCategory.COMMERCE);
    expect(commerceCats).toContain(CourseCategory.MANAGEMENT);
    expect(commerceCats).toContain(CourseCategory.LAW);
    expect(commerceCats).not.toContain(CourseCategory.ENGINEERING);
    expect(commerceCats).not.toContain(CourseCategory.MEDICAL);

    const tags = inferDefaultEligibilityTags(CourseLevel.UG, CourseCategory.MEDICAL, 'Medical');
    expect(tags.eligibleLevels).toContain('12th');
    expect(tags.eligibleStreams).toContain('Science');
  });

  it('implements PDF cross-stream rules and returns CSE/Civil specializations for B.Tech / B.E.', () => {
    const pcmCats = getEligibleCategoriesForStream('Science PCM', '12th') || [];
    expect(pcmCats).toContain(CourseCategory.ENGINEERING);
    expect(pcmCats).not.toContain(CourseCategory.MEDICAL);

    const pcbCats = getEligibleCategoriesForStream('Science PCB', '12th') || [];
    expect(pcbCats).toContain(CourseCategory.MEDICAL);
    expect(pcbCats).toContain(CourseCategory.NURSING);
    expect(pcbCats).not.toContain(CourseCategory.ENGINEERING);

    const commWithMaths = getEligibleCategoriesForStream('Commerce with Maths', '12th') || [];
    expect(commWithMaths).toContain(CourseCategory.COMMERCE);
    expect(commWithMaths).toContain(CourseCategory.COMPUTER_APPLICATIONS);

    const commWithoutMaths = getEligibleCategoriesForStream('Commerce without Maths', '12th') || [];
    expect(commWithoutMaths).toContain(CourseCategory.COMMERCE);
    expect(commWithoutMaths).not.toContain(CourseCategory.COMPUTER_APPLICATIONS);

    expect(getStreamFilterAliases('Science PCM')).toEqual(
      expect.arrayContaining(['Science PCM', 'Science - PCM']),
    );

    const btechSpecs = getPdfDepartmentsForCourse('B.Tech / B.E.', 'ENGINEERING', 'UG');
    expect(btechSpecs).toContain('Computer Science & Engineering (CSE)');
    expect(btechSpecs).toContain('Civil Engineering');
    expect(btechSpecs).toContain('Mechanical Engineering');
    expect(btechSpecs).toContain('Artificial Intelligence & Machine Learning (AI/ML)');
  });
});
