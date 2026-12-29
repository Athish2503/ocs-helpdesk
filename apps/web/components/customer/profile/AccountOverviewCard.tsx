"use client";

import React from "react";
import { Shield, Calendar, RefreshCw } from "lucide-react";
import { CrmSubscription } from "./types";
import { StatusBadge } from "./StatusBadge";

interface AccountOverviewCardProps {
  subscriptions: CrmSubscription[];
}

export function AccountOverviewCard({ subscriptions }: AccountOverviewCardProps) {
  const activeSub =
    subscriptions.find((s) => s.status.toUpperCase() === "ACTIVE") || subscriptions[0] || null;

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null;
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return null;
    }
  };

  return (
    <div className="portal-card p-5 flex flex-col justify-between min-h-[168px]">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--portal-secondary-subtle)] text-[var(--portal-secondary)] shrink-0">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <h3 className="text-[13px] font-semibold text-[var(--portal-text-secondary)] truncate">
              Active Subscription
            </h3>
          </div>
          {activeSub ? (
            <StatusBadge status={activeSub.status} size="sm" />
          ) : (
            <span className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-text-muted)]">
              None
            </span>
          )}
        </div>

        {activeSub ? (
          <div className="space-y-1.5">
            <p className="text-lg font-semibold tracking-tight text-[var(--portal-text)] leading-snug line-clamp-2">
              {activeSub.planName}
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-[var(--portal-text-secondary)]">
              <RefreshCw className="w-3 h-3 text-[var(--portal-text-muted)]" aria-hidden="true" />
              <span>
                {activeSub.endDate ? "Fixed-term subscription" : "Auto-renewing plan"}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-[var(--portal-text-muted)] mt-2">
            No active subscription registered on this account.
          </p>
        )}
      </div>

      {activeSub ? (
        <div className="pt-3 mt-4 border-t border-[var(--portal-border)] flex items-center justify-between gap-2 text-[11px] text-[var(--portal-text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3 h-3 text-[var(--portal-text-muted)]" aria-hidden="true" />
            Start: <strong className="font-medium text-[var(--portal-text)]">{formatDate(activeSub.startDate) || "—"}</strong>
          </span>
          <span>
            {activeSub.endDate ? (
              <>
                Expiry: <strong className="font-medium text-[var(--portal-text)]">{formatDate(activeSub.endDate)}</strong>
              </>
            ) : (
              <span className="text-[var(--portal-text-muted)]">Ongoing</span>
            )}
          </span>
        </div>
      ) : (
        <div className="pt-3 mt-4 border-t border-[var(--portal-border)] text-[11px] text-[var(--portal-text-muted)]">
          Contact support to activate a plan.
        </div>
      )}
    </div>
  );
}
