"use client";

import * as React from "react";
import { IconCheck, IconChevronDown, IconLoader2, IconSearch, IconX } from "@tabler/icons-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface HsCodeOption {
  hs_code: string;
  description: string;
}

interface FbrHsCodePickerProps {
  value: string;
  options: HsCodeOption[];
  onChange: (hsCode: string) => void;
  placeholder?: string;
  loading?: boolean;
}

export function FbrHsCodePicker({
  value,
  options,
  onChange,
  placeholder = "Select or search FBR HS Code (e.g. 0304.7400)",
  loading = false,
}: FbrHsCodePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  React.useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => window.clearTimeout(t);
    } else {
      setQuery("");
    }
  }, [open]);

  const selectedOption = React.useMemo(
    () => options.find((o) => o.hs_code === value),
    [options, value]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 80);
    const matches: HsCodeOption[] = [];
    for (let i = 0; i < options.length; i++) {
      const item = options[i];
      if (
        item.hs_code.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      ) {
        matches.push(item);
        if (matches.length >= 80) break;
      }
    }
    return matches;
  }, [options, query]);

  return (
    <div ref={containerRef} className="relative w-full min-w-0">
      <button
        type="button"
        disabled={loading}
        onClick={() => !loading && setOpen((prev) => !prev)}
        className={cn(
          "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-left text-xs shadow-2xs transition-colors hover:border-ring/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60",
          !value && "text-muted-foreground"
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          {loading ? (
            <span className="text-muted-foreground">Loading FBR HS Codes...</span>
          ) : value ? (
            <>
              <span className="font-mono font-semibold text-foreground">{value}</span>
              {selectedOption?.description && (
                <span className="ml-1.5 text-muted-foreground">
                  — {selectedOption.description}
                </span>
              )}
            </>
          ) : (
            placeholder
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {loading ? (
            <IconLoader2 className="h-3.5 w-3.5 animate-spin text-[#2CA01C]" />
          ) : (
            <>
              {value && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.stopPropagation();
                      onChange("");
                    }
                  }}
                  className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  title="Clear HS Code"
                >
                  <IconX className="h-3 w-3" />
                </span>
              )}
              <IconChevronDown
                className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", open && "rotate-180")}
              />
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 w-full overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg">
          <div className="border-b p-2 bg-muted/20">
            <div className="relative">
              <IconSearch className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (filtered.length > 0) {
                      onChange(filtered[0].hs_code);
                      setOpen(false);
                    } else if (query.trim()) {
                      onChange(query.trim());
                      setOpen(false);
                    }
                  }
                }}
                placeholder="Search code (0304.7400) or item name..."
                className="h-8 pl-8 text-xs bg-background"
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto overflow-x-hidden divide-y divide-border/50">
            {query.trim() && !options.some((o) => o.hs_code.toLowerCase() === query.trim().toLowerCase()) && (
              <button
                type="button"
                onClick={() => {
                  onChange(query.trim());
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-muted/60"
              >
                <span>
                  Use custom HS Code:{" "}
                  <strong className="font-mono text-primary">{query.trim()}</strong>
                </span>
              </button>
            )}

            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                No matching HS Code found. Type a code above to use it directly.
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = item.hs_code === value;
                return (
                  <button
                    key={item.hs_code}
                    type="button"
                    onClick={() => {
                      onChange(item.hs_code);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-start justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/60",
                      isSelected && "bg-primary/8"
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-mono text-xs font-bold text-foreground">
                        {item.hs_code}
                      </div>
                      {item.description && (
                        <p className="whitespace-normal break-words text-[11px] leading-snug text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <IconCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t bg-muted/20 px-3 py-1.5 text-[10.5px] text-muted-foreground flex items-center justify-between">
            <span>{options.length.toLocaleString()} HS codes available</span>
            <span>Showing top {filtered.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}

