"use client";

import React from "react";
import * as Select from "@radix-ui/react-select";
import { ChevronDown, Check } from "lucide-react";

export interface AppSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface AppSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: AppSelectOption[];
  placeholder?: string;
  isDark?: boolean;
  disabled?: boolean;
  className?: string;
}

// Radix Select forbids empty string `""` as an item value, so we map `""` <-> `"__empty__"`.
const EMPTY_SENTINEL = "__empty__";

export default function AppSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  isDark = false,
  disabled = false,
  className = "",
}: AppSelectProps) {
  const mappedValue = value === "" ? EMPTY_SENTINEL : value;

  return (
    <Select.Root
      value={mappedValue}
      onValueChange={(val) => onChange(val === EMPTY_SENTINEL ? "" : val)}
      disabled={disabled}
    >
      <Select.Trigger
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium outline-none transition-all ${
          disabled
            ? isDark
              ? "bg-slate-900/40 border-white/[0.06] text-slate-500 cursor-not-allowed"
              : "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
            : isDark
              ? "bg-slate-900/70 border-white/10 hover:border-white/20 focus:border-[#38b1f7] focus:ring-2 focus:ring-[#38b1f7]/20 text-slate-100"
              : "bg-white border-slate-200 hover:border-slate-300 focus:border-[#38b1f7] focus:ring-2 focus:ring-[#38b1f7]/15 text-slate-900"
        } ${className}`}
      >
        <span className="truncate">
          <Select.Value placeholder={placeholder} />
        </span>
        <Select.Icon className="shrink-0 text-slate-400">
          <ChevronDown className="w-3.5 h-3.5" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className={`z-[9999] min-w-[var(--radix-select-trigger-width)] max-h-72 overflow-hidden rounded-xl border shadow-2xl ${
            isDark
              ? "bg-[#0F172A] border-white/10 text-slate-100"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          <Select.Viewport className="p-1.5 max-h-72 overflow-y-auto">
            {options.map((opt) => {
              const itemVal = opt.value === "" ? EMPTY_SENTINEL : opt.value;
              return (
                <Select.Item
                  key={itemVal}
                  value={itemVal}
                  disabled={opt.disabled}
                  className={`relative flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer select-none outline-none transition-colors ${
                    opt.disabled
                      ? "opacity-45 cursor-not-allowed"
                      : isDark
                        ? "text-slate-200 data-[highlighted]:bg-white/[0.06] data-[state=checked]:bg-[#38b1f7]/15 data-[state=checked]:text-white"
                        : "text-slate-800 data-[highlighted]:bg-slate-100 data-[state=checked]:bg-sky-50 data-[state=checked]:text-sky-900"
                  }`}
                >
                  <Select.ItemText>{opt.label}</Select.ItemText>
                  <Select.ItemIndicator className="text-[#38b1f7]">
                    <Check className="w-3.5 h-3.5" />
                  </Select.ItemIndicator>
                </Select.Item>
              );
            })}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
