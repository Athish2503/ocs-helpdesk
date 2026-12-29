"use client";

import React, { useState, useId } from "react";
import { Shield, Calendar, ChevronDown, Server, RefreshCw } from "lucide-react";
import { CrmService, CrmSubscription } from "./types";
import { StatusBadge } from "./StatusBadge";
import { ServiceItem } from "./ServiceItem";

interface SubscriptionCardProps {
  subscription: CrmSubscription;
  fallbackServices: CrmService[];
  defaultExpanded?: boolean;
}

function formatDate(dateStr?: string | null): string | null {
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
}

export function SubscriptionCard({
  subscription,
  fallbackServices,
  defaultExpanded = false,
}: SubscriptionCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const servicesPanelId = useId();

  const mappedServices =
    subscription.services && subscription.services.length > 0
      ? subscription.services.map((s) => ({
          name: s.serviceName || s.SKU,
          status: s.status || subscription.status || "ACTIVE",
          domainName: s.domainName ?? null,
        }))
      : fallbackServices.map((s) => ({
          name: s.name,
          status: s.status || "ACTIVE",
          domainName: s.domainName ?? null,
        }));

  const startFormatted = formatDate(subscription.startDate);
  const endFormatted = formatDate(subscription.endDate);
  const isAutoRenew = !subscription.endDate && subscription.status.toUpperCase() === "ACTIVE";

  return (
    <article className="portal-card portal-card-interactive p-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--portal-border)]">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-[var(--portal-success-subtle)] text-[var(--portal-success)] border border-[var(--portal-success)]/20">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-[14px] font-semibold text-[var(--portal-text)] truncate">
                {subscription.planName}
              </h4>
              <StatusBadge status={subscription.status} size="sm" />
              {isAutoRenew && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--portal-elevated)] text-[var(--portal-text-secondary)] border border-[var(--portal-border)]">
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  Auto-renew
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-[var(--portal-text-secondary)]">
              {startFormatted && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[var(--portal-text-muted)]" aria-hidden="true" />
                  Start: {startFormatted}
                </span>
              )}
              {endFormatted ? (
                <span>End: {endFormatted}</span>
              ) : (
                <span>Ongoing term</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={servicesPanelId}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--portal-border)] bg-[var(--portal-elevated)]/60 hover:bg-[var(--portal-elevated)] text-[var(--portal-text)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-accent)] shrink-0 self-start sm:self-center cursor-pointer"
        >
          <Server className="w-3.5 h-3.5 text-[var(--portal-accent)]" aria-hidden="true" />
          <span>
            {mappedServices.length} Service{mappedServices.length !== 1 ? "s" : ""}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[var(--portal-text-muted)] transition-transform duration-200 ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Expandable Services List */}
      {expanded && (
        <div id={servicesPanelId} className="pt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--portal-text-muted)]">
              Included Services ({mappedServices.length})
            </span>
          </div>

          {mappedServices.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {mappedServices.map((svc, idx) => (
                <ServiceItem
                  key={`${svc.name}-${idx}`}
                  name={svc.name}
                  status={svc.status}
                  domainName={svc.domainName}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--portal-text-muted)] italic py-2">
              Standard plan services included.
            </p>
          )}
        </div>
      )}
    </article>
  );
}
