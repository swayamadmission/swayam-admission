import React from "react";
import { Skeleton } from "../ui/skeleton";

const repeat = (count: number) => Array.from({ length: count }, (_, i) => i);

export function HomeCoursesSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3"
      role="status"
      aria-label="Loading popular courses"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="flex flex-col items-center gap-2 p-3 bg-white rounded-2xl border border-gray-100 text-center justify-between"
        >
          <div className="flex flex-col items-center gap-2 w-full">
            <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
            <Skeleton className="h-3 w-4/5 rounded-md" />
            <Skeleton className="h-3 w-3/5 rounded-md" />
          </div>
          <div className="w-full pt-1.5 border-t border-gray-50 flex flex-col items-center gap-1">
            <Skeleton className="h-2.5 w-14 rounded-md" />
            <Skeleton className="h-2 w-10 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomeStatesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
      role="status"
      aria-label="Loading top states"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="flex flex-col items-center gap-2 p-5 bg-white rounded-2xl border border-gray-100 text-center"
        >
          <Skeleton className="w-12 h-12 rounded-2xl mb-1" />
          <Skeleton className="h-3.5 w-20 rounded-md" />
          <Skeleton className="h-2.5 w-14 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function CollegeCardGridSkeleton({
  count = 6,
  gridClassName = "grid sm:grid-cols-2 lg:grid-cols-3 gap-5",
}: {
  count?: number;
  gridClassName?: string;
}) {
  return (
    <div
      className={gridClassName}
      role="status"
      aria-label="Loading colleges"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col justify-between"
        >
          <div>
            <div className="h-44 relative bg-slate-100">
              <Skeleton className="w-full h-full rounded-none" />
              <div className="absolute top-3 left-3">
                <Skeleton className="h-4 w-16 rounded-full" />
              </div>
              <div className="absolute top-3 right-3">
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0 space-y-1.5 pt-0.5">
                  <Skeleton className="h-4 w-4/5 rounded-md" />
                  <Skeleton className="h-3 w-1/2 rounded-md" />
                </div>
              </div>
              <div className="flex gap-1.5 mb-3">
                <Skeleton className="h-5 w-20 rounded-lg" />
                <Skeleton className="h-5 w-16 rounded-lg" />
              </div>
              <div className="flex items-center justify-between mb-3 pt-2 border-t border-gray-50">
                <div className="space-y-1">
                  <Skeleton className="h-2.5 w-14 rounded" />
                  <Skeleton className="h-3.5 w-20 rounded" />
                </div>
                <Skeleton className="h-6 w-12 rounded-lg" />
              </div>
            </div>
          </div>
          <div className="p-4 pt-0">
            <div className="flex gap-2">
              <Skeleton className="flex-1 h-8 rounded-xl" />
              <Skeleton className="flex-1 h-8 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomeTestimonialsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
      role="status"
      aria-label="Loading student stories"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between space-y-5"
        >
          <div>
            <div className="flex gap-1 mb-4">
              {repeat(5).map((s) => (
                <Skeleton key={s} className="w-3.5 h-3.5 rounded-sm" />
              ))}
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-full rounded" />
              <Skeleton className="h-3 w-11/12 rounded" />
              <Skeleton className="h-3 w-3/4 rounded" />
            </div>
          </div>
          <div className="flex items-center gap-3 pt-3 border-t border-gray-50">
            <Skeleton className="w-11 h-11 rounded-full shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-2.5 w-36 rounded" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StudyMaterialGridSkeleton({
  count = 4,
  gridClassName = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
}: {
  count?: number;
  gridClassName?: string;
}) {
  return (
    <div
      className={gridClassName}
      role="status"
      aria-label="Loading study materials"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="flex flex-col justify-between bg-white rounded-2xl border border-gray-100 overflow-hidden"
        >
          <div>
            <Skeleton className="h-32 w-full rounded-none" />
            <div className="p-4 space-y-2.5">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-4 w-14 rounded-full" />
                <Skeleton className="h-3.5 w-20 rounded" />
              </div>
              <Skeleton className="h-3.5 w-full rounded" />
              <Skeleton className="h-3.5 w-4/5 rounded" />
              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-3 w-12 rounded" />
              </div>
            </div>
          </div>
          <div className="p-4 pt-2 border-t border-gray-50 flex items-center gap-2">
            <Skeleton className="h-7 w-20 rounded-xl" />
            <Skeleton className="h-7 flex-1 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlogCardGridSkeleton({
  count = 3,
  gridClassName = "grid sm:grid-cols-2 lg:grid-cols-3 gap-5",
  imageHeightClass = "h-40",
  withExcerpt = false,
}: {
  count?: number;
  gridClassName?: string;
  imageHeightClass?: string;
  withExcerpt?: boolean;
}) {
  return (
    <div
      className={gridClassName}
      role="status"
      aria-label="Loading articles"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col justify-between"
        >
          <div>
            <Skeleton className={`${imageHeightClass} w-full rounded-none`} />
            <div className="p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-16 rounded-full" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-3/4 rounded" />
              {withExcerpt && (
                <div className="pt-1 space-y-1.5">
                  <Skeleton className="h-3 w-full rounded" />
                  <Skeleton className="h-3 w-5/6 rounded" />
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CourseCardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
      role="status"
      aria-label="Loading courses"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col"
        >
          <div className="flex items-start justify-between mb-3">
            <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex flex-col items-end gap-1.5">
              <Skeleton className="h-4 w-16 rounded-full" />
              <Skeleton className="h-4 w-24 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-4 w-3/4 rounded mb-2" />
          <Skeleton className="h-3 w-32 rounded mb-4" />
          <div className="grid grid-cols-2 gap-2 mb-4">
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
          </div>
          <div className="space-y-1.5 mb-3">
            <Skeleton className="h-2.5 w-20 rounded" />
            <Skeleton className="h-3 w-4/5 rounded" />
          </div>
          <div className="space-y-1.5 mb-4 flex-1">
            <Skeleton className="h-2.5 w-28 rounded" />
            <Skeleton className="h-3 w-full rounded" />
          </div>
          <div className="flex gap-2 mt-auto">
            <Skeleton className="flex-1 h-9 rounded-xl" />
            <Skeleton className="flex-1 h-9 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExamCardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
      role="status"
      aria-label="Loading exams"
    >
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="w-12 h-12 rounded-2xl shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-2/3 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
            </div>
            <Skeleton className="h-5 w-14 rounded-xl shrink-0 ml-2" />
          </div>
          <div className="space-y-1.5 mb-4">
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-3 w-5/6 rounded" />
          </div>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {repeat(4).map((box) => (
              <Skeleton key={box} className="h-12 rounded-xl" />
            ))}
          </div>
          <div className="flex items-center gap-2 mb-4">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-3 w-32 rounded" />
          </div>
          <div className="flex gap-2 mt-auto">
            <Skeleton className="flex-1 h-9 rounded-xl" />
            <Skeleton className="flex-1 h-9 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ScholarshipListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading scholarships">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col sm:flex-row gap-4 items-start"
        >
          <Skeleton className="w-12 h-12 rounded-xl shrink-0" />
          <div className="flex-1 min-w-0 w-full space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-4 w-48 rounded" />
              <Skeleton className="h-4 w-20 rounded-full" />
            </div>
            <Skeleton className="h-3 w-36 rounded" />
            <Skeleton className="h-3 w-full rounded" />
          </div>
          <div className="shrink-0 w-full sm:w-32 flex sm:flex-col items-center sm:items-end justify-between gap-2">
            <div className="space-y-1 sm:text-right">
              <Skeleton className="h-5 w-20 rounded" />
              <Skeleton className="h-3 w-14 rounded sm:ml-auto" />
            </div>
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FaqListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading questions and answers">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-[#F8FAFC] rounded-2xl border border-gray-100 p-5 flex items-center justify-between gap-4"
        >
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-4/5 rounded" />
            <Skeleton className="h-3 w-2/5 rounded" />
          </div>
          <Skeleton className="w-5 h-5 rounded-md shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function RankingListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading rankings">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-4"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 w-full">
              <Skeleton className="w-14 h-14 rounded-2xl shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-2/3 rounded" />
                <Skeleton className="h-3 w-1/3 rounded" />
              </div>
            </div>
            <Skeleton className="h-10 w-24 rounded-xl shrink-0" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100">
            {repeat(4).map((pill) => (
              <Skeleton key={pill} className="h-10 rounded-xl" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CareerListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading available positions">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-2 flex-1">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="h-5 w-2/3 rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
            </div>
            <Skeleton className="h-10 w-32 rounded-xl shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            <Skeleton className="h-6 w-24 rounded-lg" />
            <Skeleton className="h-6 w-28 rounded-lg" />
            <Skeleton className="h-6 w-20 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SearchResultsSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Searching database">
      {repeat(3).map((group) => (
        <div key={group} className="space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-44 rounded-lg" />
            <Skeleton className="h-4 w-20 rounded-lg" />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {repeat(3).map((card) => (
              <div
                key={card}
                className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-4/5 rounded" />
                    <Skeleton className="h-3 w-1/2 rounded" />
                  </div>
                </div>
                <Skeleton className="h-3 w-full rounded" />
                <Skeleton className="h-3 w-3/4 rounded" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailPageSkeleton({
  withHero = true,
  withSidebar = true,
}: {
  withHero?: boolean;
  withSidebar?: boolean;
}) {
  return (
    <div
      className="min-h-screen bg-[#F8FAFC] pb-16"
      role="status"
      aria-label="Loading page details"
    >
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
          <Skeleton className="h-3.5 w-48 rounded" />
          {withHero && <Skeleton className="h-52 sm:h-64 w-full rounded-2xl" />}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Skeleton className="w-16 h-16 rounded-2xl shrink-0" />
            <div className="flex-1 space-y-2.5">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="h-7 w-3/4 max-w-xl rounded-lg" />
              <Skeleton className="h-4 w-1/2 max-w-md rounded" />
            </div>
            <Skeleton className="h-10 w-32 rounded-xl shrink-0" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-gray-100">
            {repeat(4).map((stat) => (
              <Skeleton key={stat} className="h-14 rounded-xl" />
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div
          className={`grid gap-6 ${
            withSidebar ? "grid-cols-1 lg:grid-cols-3" : "grid-cols-1 max-w-4xl mx-auto"
          }`}
        >
          <div className={`${withSidebar ? "lg:col-span-2" : ""} space-y-5`}>
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
              <Skeleton className="h-5 w-44 rounded" />
              <div className="space-y-2.5">
                <Skeleton className="h-3.5 w-full rounded" />
                <Skeleton className="h-3.5 w-11/12 rounded" />
                <Skeleton className="h-3.5 w-5/6 rounded" />
                <Skeleton className="h-3.5 w-3/4 rounded" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
              <Skeleton className="h-5 w-52 rounded" />
              <div className="grid sm:grid-cols-2 gap-3">
                {repeat(4).map((box) => (
                  <Skeleton key={box} className="h-20 rounded-xl" />
                ))}
              </div>
            </div>
          </div>

          {withSidebar && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
                <Skeleton className="h-5 w-40 rounded" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CompactListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading items">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-20 rounded-full" />
              <Skeleton className="h-3 w-24 rounded" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-4 w-4/5 rounded" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function LegalDocumentSkeleton() {
  return (
    <div className="space-y-4 py-4" role="status" aria-label="Loading document">
      <Skeleton className="h-6 w-2/3 rounded-lg" />
      <Skeleton className="h-4 w-1/3 rounded" />
      <div className="space-y-2.5 pt-4">
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-11/12 rounded" />
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-4/5 rounded" />
      </div>
      <div className="space-y-2.5 pt-4">
        <Skeleton className="h-5 w-48 rounded" />
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-5/6 rounded" />
        <Skeleton className="h-3.5 w-3/4 rounded" />
      </div>
    </div>
  );
}

export function ComparisonSkeleton() {
  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20" role="status" aria-label="Loading comparison">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-3">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-8 w-80 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-96 max-w-full rounded" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {repeat(3).map((col) => (
            <div key={col} className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-5 w-3/4 rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
              <div className="space-y-2 pt-2 border-t border-gray-100">
                {repeat(4).map((row) => (
                  <Skeleton key={row} className="h-9 w-full rounded-xl" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ApplicationFormSkeleton() {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6"
      role="status"
      aria-label="Loading application form"
    >
      <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-56 rounded" />
          <Skeleton className="h-3 w-72 max-w-full rounded" />
        </div>
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {repeat(6).map((field) => (
          <div key={field} className="space-y-2">
            <Skeleton className="h-3 w-28 rounded" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <Skeleton className="h-10 w-28 rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
    </div>
  );
}

export function ReferralDashboardSkeleton() {
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6" role="status" aria-label="Loading rewards dashboard">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
        <Skeleton className="h-6 w-56 rounded-lg" />
        <Skeleton className="h-4 w-80 max-w-full rounded" />
        <Skeleton className="h-12 w-full max-w-md rounded-xl" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {repeat(4).map((s) => (
          <div key={s} className="bg-white rounded-2xl border border-gray-100 p-4 space-y-2">
            <Skeleton className="h-3 w-20 rounded" />
            <Skeleton className="h-6 w-16 rounded" />
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-3">
        <Skeleton className="h-5 w-44 rounded" />
        {repeat(3).map((row) => (
          <Skeleton key={row} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function DashboardAuthSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]" role="status" aria-label="Loading dashboard">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Skeleton className="w-14 h-14 rounded-2xl shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-48 rounded" />
              <Skeleton className="h-3 w-36 rounded" />
            </div>
          </div>
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {repeat(4).map((k) => (
            <Skeleton key={k} className="h-24 rounded-2xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
