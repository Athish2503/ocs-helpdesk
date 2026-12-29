"use client";

import React from "react";

interface EmptyStateProps {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-[var(--portal-border)] bg-[var(--portal-elevated)]/40 ${
        compact ? "px-4 py-6" : "px-6 py-10"
      }`}
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-[var(--portal-elevated)] border border-[var(--portal-border)] text-[var(--portal-text-muted)] mb-2.5">
        <Icon className="w-4 h-4" aria-hidden="true" />
      </div>
      <p className="text-[13px] font-semibold text-[var(--portal-text)]">{title}</p>
      <p className="text-xs text-[var(--portal-text-secondary)] mt-1 max-w-[260px] leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
