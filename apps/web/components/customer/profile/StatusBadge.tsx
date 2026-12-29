"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
  AlertCircle,
} from "lucide-react";

export type SemanticStatus =
  | "ACTIVE"
  | "EXPIRED"
  | "RENEWED"
  | "UPCOMING"
  | "VERIFIED"
  | "INACTIVE"
  | "CANCELLED"
  | "SUSPENDED"
  | string;

interface StatusBadgeProps {
  status: SemanticStatus;
  size?: "sm" | "md";
  showIcon?: boolean;
  className?: string;
}

interface StatusStyle {
  bg: string;
  text: string;
  border: string;
  dot: string;
  icon: React.ElementType;
  label: string;
}

function getStatusConfig(rawStatus: string): StatusStyle {
  const normalized = (rawStatus || "").trim().toUpperCase();

  switch (normalized) {
    case "ACTIVE":
    case "VERIFIED":
      return {
        bg: "bg-emerald-500/10 dark:bg-emerald-500/15",
        text: "text-emerald-700 dark:text-emerald-400",
        border: "border-emerald-500/25",
        dot: "bg-emerald-500",
        icon: CheckCircle2,
        label: normalized === "VERIFIED" ? "Verified" : "Active",
      };
    case "RENEWED":
      return {
        bg: "bg-indigo-500/10 dark:bg-indigo-500/15",
        text: "text-indigo-700 dark:text-indigo-400",
        border: "border-indigo-500/25",
        dot: "bg-indigo-500",
        icon: RefreshCw,
        label: "Renewed",
      };
    case "UPCOMING":
    case "PENDING":
      return {
        bg: "bg-amber-500/10 dark:bg-amber-500/15",
        text: "text-amber-700 dark:text-amber-400",
        border: "border-amber-500/25",
        dot: "bg-amber-500",
        icon: Clock,
        label: normalized === "PENDING" ? "Pending" : "Upcoming",
      };
    case "EXPIRED":
    case "CANCELLED":
    case "SUSPENDED":
      return {
        bg: "bg-rose-500/10 dark:bg-rose-500/15",
        text: "text-rose-700 dark:text-rose-400",
        border: "border-rose-500/25",
        dot: "bg-rose-500",
        icon: XCircle,
        label:
          normalized === "EXPIRED"
            ? "Expired"
            : normalized === "CANCELLED"
            ? "Cancelled"
            : "Suspended",
      };
    default:
      return {
        bg: "bg-slate-500/10 dark:bg-slate-500/15",
        text: "text-slate-700 dark:text-slate-300",
        border: "border-slate-500/25",
        dot: "bg-slate-400",
        icon: AlertCircle,
        label: rawStatus || "Unknown",
      };
  }
}

export function StatusBadge({
  status,
  size = "sm",
  showIcon = true,
  className = "",
}: StatusBadgeProps) {
  const cfg = getStatusConfig(status);
  const Icon = cfg.icon;

  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-md border whitespace-nowrap leading-none ${cfg.bg} ${cfg.text} ${cfg.border} ${sizeClasses} ${className}`}
    >
      {showIcon ? (
        <Icon className={size === "sm" ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} aria-hidden="true" />
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} aria-hidden="true" />
      )}
      <span>{cfg.label}</span>
    </span>
  );
}
