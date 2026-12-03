"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
import type { FacetItem } from "@/types/company";

interface FacetFilterSectionProps {
  title: string;
  items: FacetItem[];
  selected: string[];
  onToggle: (value: string) => void;
  onClear?: () => void;
  defaultOpen?: boolean;
  searchable?: boolean;
  placeholder?: string;
  extraHeader?: React.ReactNode;
}

export function FacetFilterSection({
  title,
  items,
  selected,
  onToggle,
  onClear,
  defaultOpen = true,
  searchable = true,
  placeholder = "Filter...",
  extraHeader,
}: FacetFilterSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.value.toLowerCase().includes(q));
  }, [items, query]);

  const visibleItems = showAll ? filtered : filtered.slice(0, 10);

  return (
    <div className="border-b border-slate-200/80 py-3.5 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold tracking-wide text-slate-700 uppercase hover:text-indigo-600"
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          )}
          <span>{title}</span>
          {selected.length > 0 && (
            <span className="ml-1 inline-flex items-center rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
              {selected.length}
            </span>
          )}
        </button>
        {selected.length > 0 && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-medium text-slate-400 hover:text-rose-600"
            title="Clear filter"
          >
            Clear
          </button>
        )}
      </div>

      {open && (
        <div className="mt-2.5 space-y-2">
          {extraHeader}
          {searchable && items.length > 8 && (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <div className="max-h-52 space-y-0.5 overflow-y-auto pr-1">
            {visibleItems.length === 0 ? (
              <p className="py-2 text-center text-xs text-slate-400">
                No matching options
              </p>
            ) : (
              visibleItems.map((item) => {
                const checked = selected.includes(item.value);
                return (
                  <label
                    key={item.value}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1 text-xs transition-colors ${
                      checked
                        ? "bg-indigo-50/90 font-medium text-indigo-800"
                        : "text-slate-600 hover:bg-slate-100/80"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(item.value)}
                        className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="truncate" title={item.value}>
                        {item.value}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 text-[11px] tabular-nums ${
                        checked ? "text-indigo-600" : "text-slate-400"
                      }`}
                    >
                      {item.count}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          {filtered.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAll((s) => !s)}
              className="w-full pt-0.5 text-left text-[11px] font-medium text-indigo-600 hover:text-indigo-800"
            >
              {showAll
                ? "Show fewer"
                : `Show all ${filtered.length} options`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
