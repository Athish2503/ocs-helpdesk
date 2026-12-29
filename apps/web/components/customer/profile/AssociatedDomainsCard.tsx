"use client";

import React, { useState } from "react";
import { Globe, Copy, Check } from "lucide-react";
import { CrmDomain } from "./types";
import { StatusBadge } from "./StatusBadge";
import { EmptyState } from "./EmptyState";

interface AssociatedDomainsCardProps {
  domains: CrmDomain[];
  onCopyDomain?: (domainName: string) => void;
}

export function AssociatedDomainsCard({ domains, onCopyDomain }: AssociatedDomainsCardProps) {
  const [selectedDomain, setSelectedDomain] = useState<CrmDomain | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleDomainClick = (dom: CrmDomain) => {
    setSelectedDomain((prev) => (prev?.crmDomainId === dom.crmDomainId ? null : dom));
  };

  const handleCopy = (e: React.MouseEvent, dom: CrmDomain) => {
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(dom.domainName).catch(() => {});
    }
    setCopiedId(dom.crmDomainId || dom.id);
    onCopyDomain?.(dom.domainName);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <section aria-labelledby="domains-heading" className="portal-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--portal-secondary-subtle)] text-[var(--portal-secondary)] shrink-0">
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <h3
            id="domains-heading"
            className="text-[14px] font-semibold text-[var(--portal-text)] truncate"
          >
            Associated Domains
          </h3>
        </div>
        <span className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--portal-border)] bg-[var(--portal-elevated)] text-[var(--portal-text-secondary)] tabular-nums shrink-0">
          {domains.length} Domain{domains.length !== 1 ? "s" : ""}
        </span>
      </div>

      {domains.length > 0 ? (
        <ul className="space-y-2" aria-label="Associated domain list">
          {domains.map((dom, idx) => {
            const key = dom.id || dom.crmDomainId || `dom-${idx}`;
            const isExpanded = selectedDomain?.crmDomainId === dom.crmDomainId && selectedDomain?.domainName === dom.domainName;
            const isCopied = copiedId === (dom.crmDomainId || dom.id);

            return (
              <li key={key}>
                <div className="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-elevated)]/40 hover:border-[var(--portal-border-strong)] transition-colors">
                  <div className="flex items-center justify-between gap-2 p-2.5">
                    <button
                      type="button"
                      onClick={() => handleDomainClick(dom)}
                      aria-expanded={isExpanded}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-accent)] rounded cursor-pointer"
                    >
                      <Globe
                        className="w-3.5 h-3.5 text-[var(--portal-secondary)] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-[13px] font-medium font-mono text-[var(--portal-text)] truncate">
                        {dom.domainName}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge status="VERIFIED" size="sm" />
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, dom)}
                        aria-label={`Copy ${dom.domainName}`}
                        title="Copy domain name"
                        className="p-1.5 rounded-md text-[var(--portal-text-muted)] hover:text-[var(--portal-text)] hover:bg-[var(--portal-elevated)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--portal-accent)] cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[var(--portal-success)]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-3 pb-2.5 pt-2 border-t border-[var(--portal-border)] text-[11px] text-[var(--portal-text-secondary)] flex items-center justify-between gap-2">
                      <span>Registrar / Provider:</span>
                      <span className="font-medium text-[var(--portal-text)]">
                        {dom.registeredWith || "OCS Managed"}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={Globe}
          title="No domains linked"
          description="No verified domains are currently associated with this account."
          compact
        />
      )}
    </section>
  );
}
