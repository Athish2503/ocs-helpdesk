"use client";

import React from "react";
import { BarChart2 } from "lucide-react";

interface TicketStatisticsCardProps {
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  resolutionRate: number;
}

export function TicketStatisticsCard({
  totalTickets,
  openTickets,
  resolvedTickets,
  resolutionRate,
}: TicketStatisticsCardProps) {
  return (
    <div className="portal-card p-5 flex flex-col justify-between min-h-[168px]">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--portal-elevated)] border border-[var(--portal-border)] text-[var(--portal-text-secondary)] shrink-0">
              <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <h3 className="text-[13px] font-semibold text-[var(--portal-text-secondary)] truncate">
              Ticket Statistics
            </h3>
          </div>
          {totalTickets > 0 && (
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[var(--portal-accent-subtle)] text-[var(--portal-accent)] border border-[var(--portal-accent)]/20 tabular-nums">
              {resolutionRate}% resolved
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-lg p-2.5 bg-[var(--portal-elevated)]/70 border border-[var(--portal-border)] text-center">
            <span className="block text-xl font-bold tracking-tight text-[var(--portal-text)] tabular-nums leading-tight">
              {totalTickets}
            </span>
            <span className="block text-[11px] font-medium text-[var(--portal-text-secondary)] mt-0.5">
              Total
            </span>
          </div>

          <div className="rounded-lg p-2.5 bg-[var(--portal-warning-subtle)] border border-[var(--portal-warning)]/20 text-center">
            <span className="block text-xl font-bold tracking-tight text-[var(--portal-warning)] tabular-nums leading-tight">
              {openTickets}
            </span>
            <span className="block text-[11px] font-medium text-[var(--portal-text-secondary)] mt-0.5">
              Open
            </span>
          </div>

          <div className="rounded-lg p-2.5 bg-[var(--portal-success-subtle)] border border-[var(--portal-success)]/20 text-center">
            <span className="block text-xl font-bold tracking-tight text-[var(--portal-success)] tabular-nums leading-tight">
              {resolvedTickets}
            </span>
            <span className="block text-[11px] font-medium text-[var(--portal-text-secondary)] mt-0.5">
              Resolved
            </span>
          </div>
        </div>
      </div>

      <div className="pt-3 mt-4 border-t border-[var(--portal-border)] text-[11px] text-[var(--portal-text-secondary)]">
        {totalTickets > 0
          ? `${resolvedTickets} of ${totalTickets} support requests resolved.`
          : "No support tickets submitted yet."}
      </div>
    </div>
  );
}
