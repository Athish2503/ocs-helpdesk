"use client";

import React from "react";
import { Building2, Calendar, CheckCircle2, ShieldAlert } from "lucide-react";
import { CrmCustomerInfo, ProfileUser } from "./types";
import { StatusBadge } from "./StatusBadge";
import { CustomerInformationGrid } from "./CustomerInformationGrid";

interface CustomerProfileHeaderProps {
  user: ProfileUser;
  crmCustomer: CrmCustomerInfo | null;
  formatJoinedDate: (dateString: string) => string;
}

export function CustomerProfileHeader({
  user,
  crmCustomer,
  formatJoinedDate,
}: CustomerProfileHeaderProps) {
  const initials = (user.name || "C")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  const accountStatus = crmCustomer?.customerStatus || (user.isActive ? "ACTIVE" : "INACTIVE");
  const formattedRole = user.role
    ? user.role.toLowerCase().replace(/_/g, " ")
    : "customer";

  return (
    <section
      aria-labelledby="customer-identity-heading"
      className="portal-card p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* LEFT: Avatar, Name, Company, Role, Status */}
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 bg-[var(--portal-accent-subtle)] text-[var(--portal-accent)] border border-[var(--portal-accent)]/20"
            aria-hidden="true"
          >
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="customer-identity-heading"
                className="text-lg sm:text-xl font-semibold tracking-tight text-[var(--portal-text)] truncate"
              >
                {user.name}
              </h2>
              <StatusBadge status={accountStatus} size="sm" />
              {user.emailVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--portal-elevated)] text-[var(--portal-text-secondary)] border border-[var(--portal-border)]">
                  <CheckCircle2 className="w-3 h-3 text-[var(--portal-success)]" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--portal-text-secondary)]">
              {crmCustomer?.companyName && (
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--portal-text)]">
                  <Building2 className="w-3.5 h-3.5 text-[var(--portal-accent)] shrink-0" aria-hidden="true" />
                  <span className="truncate">{crmCustomer.companyName}</span>
                </span>
              )}
              <span className="capitalize">
                Role: <strong className="font-semibold text-[var(--portal-text)]">{formattedRole}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Verification Indicator & Member Since */}
        <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-[var(--portal-border)] shrink-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium">
            {user.emailVerified ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--portal-success)]" aria-hidden="true" />
                <span className="text-[var(--portal-success)]">Verified Account</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--portal-warning)]" aria-hidden="true" />
                <span className="text-[var(--portal-warning)]">Verification Pending</span>
              </>
            )}
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--portal-text-secondary)]">
            <Calendar className="w-3.5 h-3.5 text-[var(--portal-text-muted)]" aria-hidden="true" />
            <span>
              Member since <span className="font-medium text-[var(--portal-text)]">{formatJoinedDate(user.createdAt)}</span>
            </span>
          </div>
        </div>
      </div>

      <CustomerInformationGrid user={user} crmCustomer={crmCustomer} />
    </section>
  );
}
