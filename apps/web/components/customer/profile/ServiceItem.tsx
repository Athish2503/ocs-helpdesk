"use client";

import React from "react";
import { Server } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

interface ServiceItemProps {
  name: string;
  status?: string;
  domainName?: string | null;
}

export function ServiceItem({ name, status = "ACTIVE", domainName }: ServiceItemProps) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)]/50 hover:border-[var(--portal-border-strong)] transition-colors min-w-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <Server
          className="w-3.5 h-3.5 text-[var(--portal-accent)] shrink-0"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-[var(--portal-text)] truncate">
            {name}
          </p>
          {domainName && (
            <p className="text-[11px] text-[var(--portal-text-secondary)] truncate">
              {domainName}
            </p>
          )}
        </div>
      </div>
      <StatusBadge status={status} size="sm" showIcon={false} className="shrink-0" />
    </div>
  );
}
