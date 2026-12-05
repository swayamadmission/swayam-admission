import React from "react";
import { Skeleton } from "../ui/skeleton";

const repeat = (count: number) => Array.from({ length: count }, (_, i) => i);

export function AdminAppShellSkeleton() {
  return (
    <div className="min-h-screen flex bg-[#F8FAFC]" role="status" aria-label="Loading CRM workspace">
      <div className="hidden md:flex w-64 flex-col border-r border-slate-200 bg-white p-4 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
          </div>
        </div>
        <div className="space-y-2.5 pt-2">
          {repeat(10).map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl" />
          ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-9 w-72 hidden sm:block rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
        </div>
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {repeat(4).map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <AdminTableSkeleton rows={6} />
        </div>
      </div>
    </div>
  );
}

export function AdminTableSkeleton({
  rows = 6,
  cols = 5,
  embeddedInTable = false,
}: {
  rows?: number;
  cols?: number;
  embeddedInTable?: boolean;
}) {
  if (embeddedInTable) {
    return (
      <>
        {repeat(rows).map((r) => (
          <tr key={r} aria-hidden="true">
            {repeat(cols).map((c) => (
              <td key={c} className="px-4 py-3.5">
                <Skeleton className={`h-4 rounded ${c === 0 ? "w-40" : "w-24"}`} />
              </td>
            ))}
          </tr>
        ))}
      </>
    );
  }

  return (
    <div
      className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden"
      role="status"
      aria-label="Loading records"
    >
      <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center gap-4">
        <Skeleton className="h-3.5 w-32 rounded" />
        <Skeleton className="h-3.5 w-24 rounded hidden sm:block" />
        <Skeleton className="h-3.5 w-28 rounded hidden md:block" />
        <Skeleton className="h-3.5 w-20 rounded ml-auto" />
      </div>
      <div className="divide-y divide-slate-100">
        {repeat(rows).map((i) => (
          <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0">
                <Skeleton className="h-3.5 w-2/5 max-w-xs rounded" />
                <Skeleton className="h-3 w-1/3 max-w-[200px] rounded" />
              </div>
            </div>
            <Skeleton className="h-6 w-20 rounded-full hidden sm:block" />
            <Skeleton className="h-4 w-24 rounded hidden md:block" />
            <Skeleton className="h-8 w-20 rounded-xl shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCardGridSkeleton({
  count = 6,
  colsClass = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4",
}: {
  count?: number;
  colsClass?: string;
}) {
  return (
    <div className={colsClass} role="status" aria-label="Loading items">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
            </div>
            <Skeleton className="h-5 w-16 rounded-full shrink-0" />
          </div>
          <div className="space-y-2 pt-1">
            <Skeleton className="h-3 w-full rounded" />
            <Skeleton className="h-3 w-4/5 rounded" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <Skeleton className="h-4 w-24 rounded" />
            <div className="flex gap-2">
              <Skeleton className="h-7 w-16 rounded-lg" />
              <Skeleton className="h-7 w-16 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminStatsRowSkeleton({
  count = 4,
  colsClass = "grid grid-cols-2 lg:grid-cols-4 gap-4",
}: {
  count?: number;
  colsClass?: string;
}) {
  return (
    <div className={colsClass} role="status" aria-label="Loading summary metrics">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-2"
        >
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="h-6 w-16 rounded" />
          <Skeleton className="h-2.5 w-28 rounded" />
        </div>
      ))}
    </div>
  );
}

export function AdminListRowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading list">
      {repeat(count).map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-4 w-2/3 max-w-sm rounded" />
              <Skeleton className="h-3 w-1/2 max-w-xs rounded" />
            </div>
          </div>
          <Skeleton className="h-8 w-24 rounded-xl shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function AdminDrawerSkeleton() {
  return (
    <div className="p-6 space-y-5" role="status" aria-label="Loading details">
      <div className="flex items-center gap-4">
        <Skeleton className="w-14 h-14 rounded-2xl shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3 rounded" />
          <Skeleton className="h-3.5 w-1/2 rounded" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {repeat(4).map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
      <div className="space-y-2.5 pt-2">
        <Skeleton className="h-4 w-36 rounded" />
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-11/12 rounded" />
        <Skeleton className="h-3.5 w-3/4 rounded" />
      </div>
      <div className="space-y-2.5 pt-2">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}
