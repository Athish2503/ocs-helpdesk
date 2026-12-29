"use client";

import React from "react";
import { Mail, Phone, Building2 } from "lucide-react";
import { CrmCustomerInfo, ProfileUser } from "./types";

interface CustomerInformationGridProps {
  user: ProfileUser;
  crmCustomer: CrmCustomerInfo | null;
}

interface InfoCellProps {
  icon: React.ElementType;
  label: string;
  value: string | null | undefined;
  fallback: string;
  breakAll?: boolean;
}

function InfoCell({ icon: Icon, label, value, fallback, breakAll = false }: InfoCellProps) {
  const cleanValue = typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

  return (
    <div className="flex items-start gap-2.5 min-w-0">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-[var(--portal-elevated)] border border-[var(--portal-border)] text-[var(--portal-text-secondary)] mt-0.5">
        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium uppercase tracking-wider text-[var(--portal-text-muted)]">
          {label}
        </span>
        {cleanValue ? (
          <p
            className={`text-[13px] font-medium text-[var(--portal-text)] mt-0.5 leading-snug ${
              breakAll ? "break-all" : "break-words"
            }`}
          >
            {cleanValue}
          </p>
        ) : (
          <p className="text-[13px] text-[var(--portal-text-muted)] italic mt-0.5">
            {fallback}
          </p>
        )}
      </div>
    </div>
  );
}

export function CustomerInformationGrid({ user, crmCustomer }: CustomerInformationGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-5 border-t border-[var(--portal-border)]">
      <InfoCell
        icon={Mail}
        label="Primary Email"
        value={user.email}
        fallback="Not provided"
        breakAll
      />
      <InfoCell
        icon={Mail}
        label="Secondary Email"
        value={crmCustomer?.secondaryEmail}
        fallback="None provided"
        breakAll
      />
      <InfoCell
        icon={Phone}
        label="Primary Phone"
        value={crmCustomer?.primaryPhone}
        fallback="None provided"
      />
      <InfoCell
        icon={Building2}
        label="Company / Organization"
        value={crmCustomer?.companyName}
        fallback="Individual Account"
      />
    </div>
  );
}
