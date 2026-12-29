"use client";

import React from "react";
import { CustomerProfileHeader } from "./CustomerProfileHeader";
import { AccountOverviewCard } from "./AccountOverviewCard";
import { SupportCreditsCard } from "./SupportCreditsCard";
import { TicketStatisticsCard } from "./TicketStatisticsCard";
import { SubscriptionSection } from "./SubscriptionSection";
import { AssociatedDomainsCard } from "./AssociatedDomainsCard";
import { CreditActivityTimeline } from "./CreditActivityTimeline";
import { ProfileLoadingSkeleton } from "./LoadingSkeleton";
import {
  CrmDetails,
  CustomerCredits,
  ProfileUser,
} from "./types";

interface CustomerProfileViewProps {
  user: ProfileUser;
  crmDetails: CrmDetails;
  loadingCrm: boolean;
  credits: CustomerCredits | null;
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  resolutionRate: number;
  isDark: boolean;
  formatJoinedDate: (dateString: string) => string;
  onCopyDomain?: (domainName: string) => void;
}

export function CustomerProfileView({
  user,
  crmDetails,
  loadingCrm,
  credits,
  totalTickets,
  openTickets,
  resolvedTickets,
  resolutionRate,
  isDark,
  formatJoinedDate,
  onCopyDomain,
}: CustomerProfileViewProps) {
  const isInitialLoading = loadingCrm && !crmDetails.customer && crmDetails.subscriptions.length === 0 && crmDetails.domains.length === 0;

  if (isInitialLoading) {
    return (
      <div className="customer-portal">
        <ProfileLoadingSkeleton isDark={isDark} />
      </div>
    );
  }

  return (
    <div className="customer-portal space-y-6">
      {/* 1. Customer Identity & Contact Information */}
      <CustomerProfileHeader
        user={user}
        crmCustomer={crmDetails.customer}
        formatJoinedDate={formatJoinedDate}
      />

      {/* 2. Account Overview Metrics (3 Cards) */}
      <section aria-label="Account overview metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        <AccountOverviewCard subscriptions={crmDetails.subscriptions} />
        <SupportCreditsCard
          credits={credits}
          hasDomains={crmDetails.domains.length > 0}
        />
        <TicketStatisticsCard
          totalTickets={totalTickets}
          openTickets={openTickets}
          resolvedTickets={resolvedTickets}
          resolutionRate={resolutionRate}
        />
      </section>

      {/* 3. Main 12-Column Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 min-w-0">
          <SubscriptionSection
            subscriptions={crmDetails.subscriptions}
            services={crmDetails.services}
          />
        </div>

        <aside className="lg:col-span-4 space-y-6 min-w-0" aria-label="Domains and credit activity">
          <AssociatedDomainsCard
            domains={crmDetails.domains}
            onCopyDomain={onCopyDomain}
          />
          <CreditActivityTimeline
            transactions={credits?.transactions || []}
          />
        </aside>
      </div>
    </div>
  );
}
