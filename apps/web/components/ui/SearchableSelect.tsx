"use client";

import React, { useState, useMemo } from "react";
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOptions,
  ComboboxOption,
} from "@headlessui/react";
import { Search, ChevronDown, Check, X } from "lucide-react";

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  badgeTone?: "sky" | "emerald" | "amber" | "slate" | "violet";
  keywords?: string;
  disabled?: boolean;
}

interface SearchableSelectProps {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  isDark?: boolean;
  disabled?: boolean;
  loading?: boolean;
  clearable?: boolean;
  icon?: React.ReactNode;
}

const BADGE_STYLES: Record<NonNullable<SearchableOption["badgeTone"]>, { light: string; dark: string }> = {
  sky: {
    light: "bg-sky-50 text-sky-700 border-sky-200",
    dark: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  emerald: {
    light: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dark: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  amber: {
    light: "bg-amber-50 text-amber-700 border-amber-200",
    dark: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  violet: {
    light: "bg-violet-50 text-violet-700 border-violet-200",
    dark: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
  slate: {
    light: "bg-slate-100 text-slate-600 border-slate-200",
    dark: "bg-slate-800 text-slate-300 border-slate-700",
  },
};

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Type to search...",
  emptyText = "No matching results found",
  isDark = false,
  disabled = false,
  loading = false,
  clearable = true,
  icon,
}: SearchableSelectProps) {
  const [query, setQuery] = useState("");

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const haystack = `${o.label} ${o.sublabel || ""} ${o.badge || ""} ${o.keywords || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query]);

  return (
    <Combobox
      value={selectedOption}
      onChange={(opt) => {
        onChange(opt ? opt.value : "");
        setQuery("");
      }}
      onClose={() => setQuery("")}
      disabled={disabled || loading}
      immediate
    >
      <div className="relative w-full">
        <div
          className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            disabled || loading
              ? isDark
                ? "bg-slate-900/40 border-white/[0.06] text-slate-500 cursor-not-allowed"
                : "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
              : isDark
                ? "bg-slate-900/70 border-white/10 focus-within:border-[#38b1f7] focus-within:ring-2 focus-within:ring-[#38b1f7]/20 text-slate-100"
                : "bg-white border-slate-200 focus-within:border-[#38b1f7] focus-within:ring-2 focus-within:ring-[#38b1f7]/15 text-slate-900"
          }`}
        >
          <span className={`shrink-0 ${isDark ? "text-slate-400" : "text-slate-400"}`}>
            {icon || <Search className="w-3.5 h-3.5" />}
          </span>

          <ComboboxInput
            aria-label={placeholder}
            displayValue={(opt: SearchableOption | null) => (opt ? opt.label : "")}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={loading ? "Loading..." : selectedOption ? selectedOption.label : searchPlaceholder || placeholder}
            className={`w-full bg-transparent text-xs font-medium outline-none py-1 ${
              isDark ? "text-slate-100 placeholder:text-slate-500" : "text-slate-900 placeholder:text-slate-400"
            }`}
          />

          {selectedOption?.badge && !query && (
            <span
              className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                BADGE_STYLES[selectedOption.badgeTone || "slate"][isDark ? "dark" : "light"]
              }`}
            >
              {selectedOption.badge}
            </span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {clearable && selectedOption && !disabled && !loading && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                  setQuery("");
                }}
                className={`p-0.5 rounded hover:bg-slate-500/20 ${isDark ? "text-slate-400" : "text-slate-400"}`}
                title="Clear selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <ComboboxButton className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <ChevronDown className="w-4 h-4" />
            </ComboboxButton>
          </div>
        </div>

        <ComboboxOptions
          anchor={{ to: "bottom start", gap: 6 }}
          portal
          className={`z-[9999] w-[var(--input-width)] min-w-[240px] max-h-80 overflow-y-auto rounded-xl border p-1.5 shadow-2xl outline-none empty:invisible ${
            isDark
              ? "bg-[#0F172A] border-white/10 text-slate-100"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          {filteredOptions.length === 0 ? (
            <div className={`py-6 text-center text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}>
              {emptyText}
            </div>
          ) : (
            filteredOptions.map((opt) => (
              <ComboboxOption
                key={opt.value}
                value={opt}
                disabled={opt.disabled}
                className={({ focus, selected }) =>
                  `w-full flex items-start justify-between gap-2 px-3 py-2 rounded-lg text-left cursor-pointer select-none transition-colors ${
                    opt.disabled
                      ? "opacity-45 cursor-not-allowed"
                      : selected
                        ? isDark
                          ? "bg-[#38b1f7]/15 text-white"
                          : "bg-sky-50 text-sky-900"
                        : focus
                          ? isDark
                            ? "bg-white/[0.06] text-white"
                            : "bg-slate-100 text-slate-900"
                          : isDark
                            ? "text-slate-200"
                            : "text-slate-800"
                  }`
                }
              >
                {({ selected }) => (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold truncate">{opt.label}</span>
                        {opt.badge && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                              BADGE_STYLES[opt.badgeTone || "slate"][isDark ? "dark" : "light"]
                            }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.sublabel && (
                        <p
                          className={`text-[11px] mt-0.5 leading-snug ${
                            selected
                              ? isDark
                                ? "text-sky-200/80"
                                : "text-sky-700"
                              : isDark
                                ? "text-slate-400"
                                : "text-slate-500"
                          }`}
                        >
                          {opt.sublabel}
                        </p>
                      )}
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#38b1f7] shrink-0 mt-0.5" />}
                  </>
                )}
              </ComboboxOption>
            ))
          )}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
}
