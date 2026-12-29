"use client";

import React, { useState } from "react";
import { History, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { CreditTransaction } from "./types";
import { EmptyState } from "./EmptyState";

interface CreditActivityTimelineProps {
  transactions: CreditTransaction[];
}

const INITIAL_LIMIT = 5;

function formatActivityDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function CreditActivityTimeline({ transactions }: CreditActivityTimelineProps) {
  const [showAll, setShowAll] = useState(false);

  // Backend stores latest first (orderBy createdAt desc), keep chronological latest-first order
  const visibleTransactions = showAll ? transactions : transactions.slice(0, INITIAL_LIMIT);
  const hasMore = transactions.length > INITIAL_LIMIT;

  return (
    <section aria-labelledby="credit-activity-heading" className="portal-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--portal-warning-subtle)] text-[var(--portal-warning)] shrink-0">
            <History className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <h3
            id="credit-activity-heading"
            className="text-[14px] font-semibold text-[var(--portal-text)] truncate"
          >
            Credit Activity
          </h3>
        </div>
        {transactions.length > 0 && (
          <span className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-text-secondary)] tabular-nums shrink-0">
            {transactions.length}
          </span>
        )}
      </div>

      {transactions.length > 0 ? (
        <>
          <ol
            className={`space-y-3 ${showAll ? "max-h-[420px] overflow-y-auto pr-1" : ""}`}
            aria-label="Credit transaction history"
          >
            {visibleTransactions.map((tx) => {
              // Backend convention:
              // - type === "USAGE": hours is stored as positive consumption magnitude (e.g. 1.0 hrs consumed).
              // - type === "ALLOCATION": hours is signed diff (+X credited, -X deducted).
              const normalizedType = (tx.type || "").toUpperCase();
              const isUsage = normalizedType === "USAGE" || tx.hours < 0;
              const absHours = Math.abs(tx.hours);
              const signedDisplay = isUsage
                ? `-${absHours.toFixed(1)} hrs`
                : `+${absHours.toFixed(1)} hrs`;

              return (
                <li
                  key={tx.id}
                  className="relative pl-5 pb-3 border-l border-[var(--portal-border)] last:pb-0"
                >
                  <span
                    className={`absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full border-2 border-[var(--portal-card)] ${
                      isUsage ? "bg-[var(--portal-warning)]" : "bg-[var(--portal-success)]"
                    }`}
                    aria-hidden="true"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[var(--portal-text-secondary)] font-medium">
                        {formatActivityDate(tx.createdAt)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-semibold text-xs tabular-nums ${
                          isUsage ? "text-[var(--portal-warning)]" : "text-[var(--portal-success)]"
                        }`}
                      >
                        {isUsage ? (
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <ArrowDownLeft className="w-3 h-3" aria-hidden="true" />
                        )}
                        {signedDisplay}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--portal-text)] leading-relaxed break-words">
                      {tx.description}
                    </p>

                    <span className="inline-block text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--portal-elevated)] text-[var(--portal-text-secondary)] border border-[var(--portal-border)]">
                      {normalizedType || (isUsage ? "USAGE" : "ALLOCATION")}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          {hasMore && (
            <div className="pt-2 border-t border-[var(--portal-border)]">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="w-full py-1.5 px-3 rounded-lg text-xs font-medium text-[var(--portal-accent)] hover:bg-[var(--portal-accent-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-accent)] cursor-pointer"
              >
                {showAll ? "Show recent activity" : `View all activity (${transactions.length})`}
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={History}
          title="No credit activity"
          description="Support credit allocations and usage logs will appear here."
          compact
        />
      )}
    </section>
  );
}
