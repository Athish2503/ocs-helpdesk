"use client";

import React from "react";

interface LoadingSkeletonProps {
  isDark: boolean;
}

export function ProfileLoadingSkeleton({ isDark }: LoadingSkeletonProps) {
  const pulse = isDark ? "skeleton" : "skeleton-light";

  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading profile information">
      {/* Identity Card Skeleton */}
      <div className="portal-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-xl shrink-0 ${pulse}`} />
            <div className="space-y-2">
              <div className={`h-5 w-44 rounded ${pulse}`} />
              <div className={`h-3.5 w-32 rounded ${pulse}`} />
            </div>
          </div>
          <div className="flex flex-col md:items-end gap-2">
            <div className={`h-4 w-28 rounded ${pulse}`} />
            <div className={`h-3.5 w-36 rounded ${pulse}`} />
          </div>
        </div>
        <div className="h-px bg-[var(--portal-border)]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className={`h-3 w-20 rounded ${pulse}`} />
              <div className={`h-4 w-40 rounded ${pulse}`} />
            </div>
          ))}
        </div>
      </div>

      {/* 3 Metric Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="portal-card p-5 space-y-4 min-h-[156px]">
            <div className="flex justify-between items-center">
              <div className={`h-3.5 w-28 rounded ${pulse}`} />
              <div className={`h-5 w-16 rounded ${pulse}`} />
            </div>
            <div className={`h-7 w-32 rounded ${pulse}`} />
            <div className={`h-3 w-full rounded ${pulse}`} />
          </div>
        ))}
      </div>

      {/* 12-Col Main Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className={`h-5 w-48 rounded ${pulse}`} />
          <div className="portal-card p-5 space-y-4">
            <div className={`h-5 w-52 rounded ${pulse}`} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`h-12 rounded-lg ${pulse}`} />
              <div className={`h-12 rounded-lg ${pulse}`} />
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="portal-card p-5 space-y-3">
            <div className={`h-4 w-36 rounded ${pulse}`} />
            <div className={`h-10 rounded-lg ${pulse}`} />
            <div className={`h-10 rounded-lg ${pulse}`} />
          </div>
          <div className="portal-card p-5 space-y-3">
            <div className={`h-4 w-32 rounded ${pulse}`} />
            <div className={`h-12 rounded-lg ${pulse}`} />
            <div className={`h-12 rounded-lg ${pulse}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
