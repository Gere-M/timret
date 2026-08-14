/**
 * MultiSelect — tag-style multi-selection with optional search.
 */
"use client";
import * as React from "react";
import { X, ChevronDown, Search, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MultiSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export interface MultiSelectProps {
  label?: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  maxSelections?: number;
  searchable?: boolean;
  className?: string;
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "Select options...",
  error,
  helperText,
  required,
  maxSelections,
  searchable = false,
  className,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const id = React.useId();
  const containerRef = React.useRef<HTMLDivElement>(null);

  const filtered = searchable
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  const toggle = (optValue: string) => {
    if (value.includes(optValue)) {
      onChange(value.filter((v) => v !== optValue));
    } else {
      if (maxSelections && value.length >= maxSelections) return;
      onChange([...value, optValue]);
    }
  };

  const remove = (optValue: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== optValue));
  };

  // Close on outside click
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selectedOptions = options.filter((o) => value.includes(o.value));

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      {label && (
        <label id={`${id}-label`} className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
          {required && <span className="text-primary-500 ml-1" aria-hidden="true">*</span>}
          {maxSelections && (
            <span className="text-gray-400 font-normal ml-1">
              ({value.length}/{maxSelections})
            </span>
          )}
        </label>
      )}

      {/* Trigger */}
      <div
        role="combobox"
        aria-expanded={open}
        aria-labelledby={label ? `${id}-label` : undefined}
        aria-haspopup="listbox"
        tabIndex={0}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") setOpen(!open);
          if (e.key === "Escape") setOpen(false);
        }}
        className={cn(
          "min-h-[46px] w-full rounded-xl border px-3 py-2 bg-white cursor-pointer",
          "flex flex-wrap items-center gap-1.5",
          "transition-colors duration-150",
          "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
          open ? "border-primary-500 ring-2 ring-primary-500" : "border-gray-200 hover:border-gray-300",
          error && "border-red-400"
        )}
      >
        {selectedOptions.length === 0 ? (
          <span className="text-sm text-gray-400 flex-1">{placeholder}</span>
        ) : (
          selectedOptions.map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1 bg-primary-100 text-primary-700 text-xs font-medium px-2 py-0.5 rounded-full"
            >
              {opt.icon}
              {opt.label}
              <button
                type="button"
                onClick={(e) => remove(opt.value, e)}
                aria-label={`Remove ${opt.label}`}
                className="ml-0.5 hover:text-primary-900 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
        <div className="ml-auto pl-1 text-gray-400 flex-shrink-0">
          <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
        </div>
      </div>

      {/* Dropdown */}
      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={label}
          className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-hidden"
          style={{ minWidth: "100%" }}
        >
          {searchable && (
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-500"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}
          <ul className="overflow-y-auto max-h-44 py-1">
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-sm text-gray-400 text-center">No options found</li>
            ) : (
              filtered.map((opt) => {
                const isSelected = value.includes(opt.value);
                const isDisabled = !isSelected && maxSelections != null && value.length >= maxSelections;
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => !isDisabled && toggle(opt.value)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 text-sm cursor-pointer transition-colors",
                      isSelected ? "bg-primary-50 text-primary-700 font-medium" : "text-gray-700 hover:bg-gray-50",
                      isDisabled && "opacity-40 cursor-not-allowed"
                    )}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                      isSelected ? "bg-primary-500 border-primary-500" : "border-gray-300"
                    )}>
                      {isSelected && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12">
                          <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
                    {opt.label}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          {error}
        </p>
      )}
      {helperText && !error && <p className="mt-1.5 text-xs text-gray-500">{helperText}</p>}
    </div>
  );
}
