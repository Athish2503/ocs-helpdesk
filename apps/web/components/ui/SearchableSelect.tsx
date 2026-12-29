"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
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
  searchPlaceholder = "Search...",
  emptyText = "No matching results found",
  isDark = false,
  disabled = false,
  loading = false,
  clearable = true,
  icon,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUp: boolean }>({
    top: 0,
    left: 0,
    width: 0,
    openUp: false,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 280 && spaceAbove > spaceBelow;
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      openUp,
    });
  }, []);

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

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      updatePosition();
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
      return () => {
        window.removeEventListener("resize", updatePosition);
        window.removeEventListener("scroll", updatePosition, true);
      };
    }
  }, [open, updatePosition]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled || loading}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
          disabled || loading
            ? isDark
              ? "bg-slate-900/40 border-white/[0.06] text-slate-500 cursor-not-allowed"
              : "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
            : open
              ? isDark
                ? "bg-slate-900/90 border-[#38b1f7] ring-2 ring-[#38b1f7]/20 text-white"
                : "bg-white border-[#38b1f7] ring-2 ring-[#38b1f7]/15 text-slate-900"
              : isDark
                ? "bg-slate-900/70 border-white/10 hover:border-white/20 text-slate-100"
                : "bg-white border-slate-200 hover:border-slate-300 text-slate-900"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {icon && (
            <span className={`shrink-0 ${isDark ? "text-slate-400" : "text-slate-400"}`}>
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            {loading ? (
              <span className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Loading...
              </span>
            ) : selectedOption ? (
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-medium truncate">{selectedOption.label}</span>
                {selectedOption.badge && (
                  <span
                    className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                      BADGE_STYLES[selectedOption.badgeTone || "slate"][isDark ? "dark" : "light"]
                    }`}
                  >
                    {selectedOption.badge}
                  </span>
                )}
              </div>
            ) : (
              <span className={`text-xs truncate block ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                {placeholder}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {clearable && selectedOption && !disabled && !loading && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className={`p-0.5 rounded hover:bg-slate-500/20 ${isDark ? "text-slate-400" : "text-slate-400"}`}
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${open ? "rotate-180" : ""} ${
              isDark ? "text-slate-400" : "text-slate-400"
            }`}
          />
        </div>
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={dropdownRef}
                initial={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.99 }}
                transition={{ duration: 0.14 }}
                style={{
                  position: "fixed",
                  top: coords.openUp ? undefined : coords.top,
                  bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
                  left: coords.left,
                  width: coords.width,
                }}
                className={`z-[9999] rounded-xl border shadow-2xl overflow-hidden ${
                  isDark
                    ? "bg-[#0F172A] border-white/10 text-slate-100"
                    : "bg-white border-slate-200 text-slate-900"
                }`}
              >
                {/* Search input */}
                <div className={`p-2.5 border-b ${isDark ? "border-white/[0.06]" : "border-slate-100"}`}>
                  <div className="relative">
                    <Search
                      className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${
                        isDark ? "text-slate-500" : "text-slate-400"
                      }`}
                    />
                    <input
                      ref={inputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={searchPlaceholder}
                      className={`w-full pl-8 pr-3 py-2 rounded-lg text-xs outline-none border transition-colors ${
                        isDark
                          ? "bg-slate-900 border-white/10 text-white placeholder:text-slate-500 focus:border-[#38b1f7]"
                          : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#38b1f7] focus:bg-white"
                      }`}
                    />
                  </div>
                </div>

                {/* Options list */}
                <div className="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
                  {filteredOptions.length === 0 ? (
                    <div className={`py-6 text-center text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                      {emptyText}
                    </div>
                  ) : (
                    filteredOptions.map((opt) => {
                      const isSelected = opt.value === value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={opt.disabled}
                          onClick={() => {
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          className={`w-full flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-colors ${
                            opt.disabled
                              ? "opacity-45 cursor-not-allowed"
                              : isSelected
                                ? isDark
                                  ? "bg-[#38b1f7]/15 text-white"
                                  : "bg-sky-50 text-sky-900"
                                : isDark
                                  ? "hover:bg-white/[0.05] text-slate-200"
                                  : "hover:bg-slate-50 text-slate-800"
                          }`}
                        >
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
                                  isSelected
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
                          {isSelected && <Check className="w-4 h-4 text-[#38b1f7] shrink-0 mt-0.5" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
