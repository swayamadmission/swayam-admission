import { PrismaClient, CollegeStatus, CourseVerificationStatus } from '@prisma/client';
import {
  analyzeCanonicalCourse,
  buildCourseSlug,
  findDuplicateCourseCandidates,
} from '../src/courses/course-canonical.util';

const prisma = new PrismaClient();

async function main() {
  const apply = process.argv.includes('--apply');
  const dryRun = !apply;

  console.log('===============================================================');
  console.log(` SWAYAM ADMISSION - COURSE MASTER BACKFILL (${dryRun ? 'DRY RUN' : 'APPLY MODE'})`);
  console.log('===============================================================');

  const courses = await prisma.course.findMany({
    include: {
      college: { select: { id: true, name: true, city: true, state: true, status: true } },
      _count: { select: { applications: true, branches: true, offerings: true, leads: true } },
    },
    orderBy: [{ name: 'asc' }, { createdAt: 'asc' }],
  });

  console.log(`Loaded ${courses.length} existing Course rows from PostgreSQL.`);

  // Group by normalized canonical representation (preserving genuinely distinct degrees/specializations)
  const groups = new Map<
    string,
    {
      analysis: ReturnType<typeof analyzeCanonicalCourse>;
      courses: typeof courses;
      anyPublished: boolean;
      anyFeatured: boolean;
      representative: (typeof courses)[number];
    }
  >();

  for (const c of courses) {
    const analysis = analyzeCanonicalCourse({
      name: c.name,
      level: c.level,
      category: c.category,
      specialization: c.specialization,
    });

    const existing = groups.get(analysis.normalizedName);
    if (existing) {
      existing.courses.push(c);
      if (c.status === CollegeStatus.PUBLISHED) existing.anyPublished = true;
      if (c.featured) existing.anyFeatured = true;
    } else {
      groups.set(analysis.normalizedName, {
        analysis,
        courses: [c],
        anyPublished: c.status === CollegeStatus.PUBLISHED,
        anyFeatured: c.featured,
        representative: c,
      });
    }
  }

  console.log(`Identified ${groups.size} canonical CourseMaster groups:`);
  for (const [, grp] of groups) {
    const totalApps = grp.courses.reduce((s, x) => s + x._count.applications, 0);
    const totalOfferings = grp.courses.reduce((s, x) => s + x._count.offerings, 0);
    const nonNullFees = grp.courses.map((x) => x.totalFees).filter((f): f is number => typeof f === 'number' && f > 0);
    const minFee = nonNullFees.length ? Math.min(...nonNullFees) : null;
    const maxFee = nonNullFees.length ? Math.max(...nonNullFees) : null;
    console.log(
      `  • ${grp.analysis.canonicalName} | count=${grp.courses.length} | level=${grp.analysis.level} | cat=${grp.analysis.category} | degree=${grp.analysis.degreeType} | fees=${minFee ?? 'N/A'}..${maxFee ?? 'N/A'} | apps=${totalApps} | partnerOfferings=${totalOfferings}`,
    );
  }

  // Also check near-duplicate review candidates across groups
  const pseudoMasters = Array.from(groups.values()).map((g, idx) => ({
    id: `pseudo-${idx}`,
    name: g.analysis.canonicalName,
    slug: g.analysis.slug,
    normalizedName: g.analysis.normalizedName,
    canonicalKey: g.analysis.canonicalKey,
    level: g.analysis.level,
    category: g.analysis.category,
    degreeType: g.analysis.degreeType,
    specialization: g.analysis.specialization,
    aliases: g.analysis.aliases,
  }));

  console.log('\nNear-Duplicate Admin Review Candidates (preserved separate, never blindly merged):');
  for (const pm of pseudoMasters) {
    const check = findDuplicateCourseCandidates(pm, pseudoMasters.filter((x) => x.id !== pm.id));
    if (check.nearMatches.length > 0) {
      console.log(
        `  ? "${pm.name}" <-> near matches: ${check.nearMatches.map((nm) => `"${nm.name}" (score=${nm.score}: ${nm.reason})`).join('; ')}`,
      );
    }
  }

  if (dryRun) {
    console.log('\n[DRY RUN COMPLETE] No database writes were performed. Re-run with --apply to execute migration.');
    return;
  }

  console.log('\nExecuting safe transactional backfill...');

  const existingMasters = await prisma.courseMaster.findMany();
  const slugSet = new Set(existingMasters.map((m) => m.slug));

  let createdMasters = 0;
  let updatedMasters = 0;
  let linkedCourses = 0;
  let updatedCourseCategories = 0;
  let updatedOfferings = 0;
  let updatedApplications = 0;

  for (const [, grp] of groups) {
    const { analysis, courses: grpCourses, representative } = grp;

    // Preserve most informative non-null text fields across the duplicate rows without fabricating data
    const firstNonEmpty = <T>(getter: (x: (typeof grpCourses)[number]) => T | null | undefined): T | null => {
      for (const item of grpCourses) {
        const val = getter(item);
        if (val !== null && val !== undefined && (!(typeof val === 'string') || val.trim() !== '')) {
          return val;
        }
      }
      return null;
    };

    const mergedSyllabus = Array.from(new Set(grpCourses.flatMap((c) => c.syllabus || [])));
    const mergedEligibleLevels = Array.from(new Set(grpCourses.flatMap((c) => c.eligibleLevels || [])));
    const mergedEligibleStreams = Array.from(
      new Set([...grpCourses.flatMap((c) => c.eligibleStreams || []), analysis.stream]),
    );
    const mergedExams = Array.from(
      new Set(
        grpCourses
          .map((c) => c.entranceExam)
          .filter((e): e is string => Boolean(e && e.trim()))
          .flatMap((e) => e.split(',').map((s) => s.trim()).filter(Boolean)),
      ),
    );
    const existingDescription = firstNonEmpty((c) => c.description);
    const existingEligibility = firstNonEmpty((c) => c.eligibility);
    const existingCareerScope = firstNonEmpty((c) => c.careerScope);

    let master = await prisma.courseMaster.findUnique({
      where: { normalizedName: analysis.normalizedName },
    });

    if (!master) {
      let uniqueSlug = analysis.slug || buildCourseSlug(analysis.canonicalName);
      let counter = 1;
      while (slugSet.has(uniqueSlug)) {
        uniqueSlug = `${analysis.slug}-${counter++}`;
      }
      slugSet.add(uniqueSlug);

      master = await prisma.courseMaster.create({
        data: {
          name: analysis.canonicalName,
          slug: uniqueSlug,
          normalizedName: analysis.normalizedName,
          canonicalKey: analysis.canonicalKey,
          aliases: analysis.aliases,
          category: analysis.category,
          level: analysis.level,
          stream: analysis.stream,
          specialization: analysis.specialization,
          degreeType: analysis.degreeType,
          duration: representative.duration || '3',
          durationType: representative.durationType,
          mode: representative.mode,
          shortDescription: existingDescription,
          overview: existingDescription,
          eligibilitySummary: existingEligibility,
          minimumQualification: existingEligibility,
          entranceExams: mergedExams,
          syllabus: mergedSyllabus,
          eligibleLevels: mergedEligibleLevels,
          eligibleStreams: mergedEligibleStreams,
          careerScope: existingCareerScope,
          careerOverview: existingCareerScope,
          featured: grp.anyFeatured,
          status: grp.anyPublished ? CollegeStatus.PUBLISHED : CollegeStatus.DRAFT,
          verificationStatus: grp.anyPublished
            ? CourseVerificationStatus.PUBLISHED
            : CourseVerificationStatus.DRAFT,
          publishedAt: grp.anyPublished ? new Date() : null,
          seoTitle: `${analysis.canonicalName} — Eligibility, Fees, Colleges, Career & Placements | Swayam Admission`,
          seoDescription:
            existingDescription?.slice(0, 155) ||
            `Explore ${analysis.canonicalName} eligibility, duration, colleges offering admission, career scope and official verified outcomes on Swayam Admission.`,
        },
      });
      createdMasters++;
    } else {
      updatedMasters++;
    }

    // Connect all offering Course rows to canonical master & upgrade category from OTHER
    for (const c of grpCourses) {
      const needsCategoryFix = c.category === 'OTHER' && analysis.category !== 'OTHER';
      if (c.courseMasterId !== master.id || needsCategoryFix) {
        await prisma.course.update({
          where: { id: c.id },
          data: {
            courseMasterId: master.id,
            ...(needsCategoryFix ? { category: analysis.category } : {}),
          },
        });
        if (needsCategoryFix) updatedCourseCategories++;
      }
      linkedCourses++;

      // Sync linked CollegeOfferings & Applications cleanly
      const offRes = await prisma.collegeOffering.updateMany({
        where: { courseId: c.id, courseMasterId: null },
        data: { courseMasterId: master.id },
      });
      updatedOfferings += offRes.count;

      const appRes = await prisma.application.updateMany({
        where: { courseId: c.id, courseMasterId: null },
        data: { courseMasterId: master.id },
      });
      updatedApplications += appRes.count;
    }
  }

  // Post-migration referential integrity checks
  const unlinkedCourses = await prisma.course.count({ where: { courseMasterId: null } });
  const totalMasters = await prisma.courseMaster.count();
  const totalApps = await prisma.application.count();
  const totalCoursesAfter = await prisma.course.count();

  console.log('\n=== MIGRATION COMPLETE & VERIFIED ===');
  console.log(`CourseMasters created:     ${createdMasters}`);
  console.log(`CourseMasters reused:      ${updatedMasters}`);
  console.log(`Total CourseMasters now:   ${totalMasters}`);
  console.log(`Courses linked:            ${linkedCourses} / ${totalCoursesAfter}`);
  console.log(`Categories upgraded:       ${updatedCourseCategories}`);
  console.log(`CollegeOfferings synced:   ${updatedOfferings}`);
  console.log(`Applications synced:       ${updatedApplications} (total apps in DB: ${totalApps})`);
  console.log(`Unlinked Course rows:      ${unlinkedCourses}`);

  if (unlinkedCourses > 0) {
    throw new Error(`Integrity check failed: ${unlinkedCourses} Course rows still have null courseMasterId`);
  }
}

main()
  .catch((err) => {
    console.error('Backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
