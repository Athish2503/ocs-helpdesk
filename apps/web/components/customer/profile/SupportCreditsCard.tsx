"use client";

import React from "react";
import { Zap, AlertTriangle } from "lucide-react";
import { CustomerCredits } from "./types";

interface SupportCreditsCardProps {
  credits: CustomerCredits | null;
  hasDomains: boolean;
}

export function SupportCreditsCard({ credits, hasDomains }: SupportCreditsCardProps) {
  const allocated = credits?.allocatedHours ?? 0;
  const used = credits?.usedHours ?? 0;
  const remaining = credits?.remainingHours ?? 0;
  const billable = credits?.billableHours ?? 0;

  const hasAllocation = allocated > 0;
  const remainingRatio = hasAllocation ? Math.max(0, Math.min(1, remaining / allocated)) : 0;
  const remainingPercent = Math.round(remainingRatio * 100);

  const isDepleted = hasAllocation && remaining <= 0;
  const isLow = hasAllocation && !isDepleted && (remainingRatio <= 0.2 || remaining <= 2);

  const barColor = isDepleted
    ? "bg-[var(--portal-error)]"
    : isLow
    ? "bg-[var(--portal-warning)]"
    : "bg-[var(--portal-accent)]";

  return (
    <div className="portal-card p-5 flex flex-col justify-between min-h-[168px] border-t-2 border-t-[var(--portal-accent)]">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--portal-accent-subtle)] text-[var(--portal-accent)] shrink-0">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <h3 className="text-[13px] font-semibold text-[var(--portal-text)] truncate">
              Support Credits
            </h3>
          </div>

          {isDepleted ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--portal-error-subtle)] text-[var(--portal-error)] border border-[var(--portal-error)]/25">
              Depleted
            </span>
          ) : isLow ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--portal-warning-subtle)] text-[var(--portal-warning)] border border-[var(--portal-warning)]/25">
              Low Balance
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--portal-success-subtle)] text-[var(--portal-success)] border border-[var(--portal-success)]/25">
              {hasAllocation ? `${remainingPercent}% left` : "0 hrs"}
            </span>
          )}
        </div>

        {/* Primary Metric */}
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[28px] font-bold tracking-tight text-[var(--portal-text)] leading-none tabular-nums">
              {remaining}
            </span>
            <span className="text-xs font-medium text-[var(--portal-text-secondary)]">
              hrs remaining
            </span>
          </div>
          {hasAllocation && (
            <span className="text-xs font-medium text-[var(--portal-text-secondary)] tabular-nums">
              of {allocated} hrs
            </span>
          )}
        </div>

        {/* Horizontal Progress Bar */}
        {hasAllocation ? (
          <div className="space-y-1.5">
            <div
              className="w-full h-2 rounded-full bg-[var(--portal-elevated)] overflow-hidden"
              role="progressbar"
              aria-valuenow={remaining}
              aria-valuemin={0}
              aria-valuemax={allocated}
              aria-label="Remaining support credit hours"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                style={{ width: `${remainingPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[var(--portal-text-secondary)] tabular-nums">
              <span>Remaining: <strong className="text-[var(--portal-text)]">{remaining} hrs</strong></span>
              <span>Used: <strong className="text-[var(--portal-text)]">{used} hrs</strong></span>
              <span>Total: <strong className="text-[var(--portal-text)]">{allocated} hrs</strong></span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--portal-text-muted)]">
            No support credit hours allocated to this account yet.
          </p>
        )}
      </div>

      <div className="pt-3 mt-3 border-t border-[var(--portal-border)] space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[var(--portal-text-secondary)] tabular-nums">
          <span>
            Consumed: <strong className="font-semibold text-[var(--portal-text)]">{used} hrs</strong>
          </span>
          <span>
            Billable:{" "}
            <strong className={`font-semibold ${billable > 0 ? "text-[var(--portal-warning)]" : "text-[var(--portal-text)]"}`}>
              {billable} hrs
            </strong>
          </span>
        </div>

        {!hasDomains && (
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--portal-warning)]">
            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Min billing 1/2 hour applies for external domains</span>
          </div>
        )}
      </div>
    </div>
  );
}
