"use client";

import React, { useState } from "react";
import { Shield, Server } from "lucide-react";
import { CrmService, CrmSubscription } from "./types";
import { SubscriptionCard } from "./SubscriptionCard";
import { ServiceItem } from "./ServiceItem";
import { EmptyState } from "./EmptyState";

interface SubscriptionSectionProps {
  subscriptions: CrmSubscription[];
  services: CrmService[];
}

const INITIAL_VISIBLE_COUNT = 4;

export function SubscriptionSection({ subscriptions, services }: SubscriptionSectionProps) {
  const [showAll, setShowAll] = useState(false);

  const visibleSubscriptions = showAll
    ? subscriptions
    : subscriptions.slice(0, INITIAL_VISIBLE_COUNT);
  const hasMore = subscriptions.length > INITIAL_VISIBLE_COUNT;

  return (
    <section aria-labelledby="subscriptions-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--portal-success-subtle)] text-[var(--portal-success)]">
            <Shield className="w-4 h-4" aria-hidden="true" />
          </div>
          <h3
            id="subscriptions-heading"
            className="text-base font-semibold tracking-tight text-[var(--portal-text)]"
          >
            My Subscriptions &amp; Services
          </h3>
        </div>
        {subscriptions.length > 0 && (
          <span className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-text-secondary)] tabular-nums">
            {subscriptions.length} Plan{subscriptions.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {subscriptions.length > 0 ? (
        <div className="space-y-3.5">
          {visibleSubscriptions.map((sub, idx) => (
            <SubscriptionCard
              key={sub.id || sub.crmSubscriptionId || `sub-${idx}`}
              subscription={sub}
              fallbackServices={services}
              defaultExpanded={idx === 0}
            />
          ))}

          {hasMore && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[var(--portal-border)] bg-[var(--portal-card)] hover:bg-[var(--portal-elevated)] text-[var(--portal-text)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-accent)] cursor-pointer"
              >
                {showAll
                  ? "Show fewer subscriptions"
                  : `Show all ${subscriptions.length} subscriptions`}
              </button>
            </div>
          )}
        </div>
      ) : services.length > 0 ? (
        <div className="portal-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-[var(--portal-accent)]" aria-hidden="true" />
            <h4 className="text-[13px] font-semibold text-[var(--portal-text)]">
              Active Services ({services.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {services.map((svc, idx) => (
              <ServiceItem
                key={svc.id || svc.crmServiceId || `svc-${idx}`}
                name={svc.name}
                status={svc.status}
                domainName={svc.domainName}
              />
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Shield}
          title="No active subscriptions found"
          description="Your account does not have any registered service plans yet. Contact support to activate a plan."
        />
      )}
    </section>
  );
}
