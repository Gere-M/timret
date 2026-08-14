/**
 * TagInput — free-form tag entry with Enter/comma to add, ✕ to remove.
 */
"use client";
import * as React from "react";
import { X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TagInputProps {
  label?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
  maxLength?: number;
  error?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
}

export function TagInput({
  label,
  value,
  onChange,
  placeholder = "Type and press Enter...",
  maxTags,
  maxLength = 30,
  error,
  helperText,
  required,
  className,
}: TagInputProps) {
  const [input, setInput] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const id = React.useId();
  const isAtMax = maxTags != null && value.length >= maxTags;

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/,+$/, "");
    if (!tag || value.includes(tag) || isAtMax) return;
    if (tag.length > maxLength) return;
    onChange([...value, tag]);
    setInput("");
  };

  const removeTag = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && !input && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1.5">
          {label}
          {required && <span className="text-primary-500 ml-1" aria-hidden="true">*</span>}
          {maxTags && (
            <span className="text-gray-400 font-normal ml-1">
              ({value.length}/{maxTags})
            </span>
          )}
        </label>
      )}

      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "min-h-[46px] flex flex-wrap items-center gap-1.5 px-3 py-2",
          "w-full rounded-xl border bg-white cursor-text",
          "transition-colors duration-150 focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-transparent",
          error ? "border-red-400" : "border-gray-200 hover:border-gray-300"
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 bg-primary-100 text-primary-700 text-xs font-medium px-2 py-0.5 rounded-full"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              aria-label={`Remove ${tag}`}
              className="hover:text-primary-900 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}

        {!isAtMax && (
          <input
            ref={inputRef}
            id={id}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => input.trim() && addTag(input)}
            placeholder={value.length === 0 ? placeholder : ""}
            className="flex-1 min-w-[120px] text-sm bg-transparent border-none outline-none placeholder:text-gray-400"
            aria-invalid={!!error}
            aria-required={required}
          />
        )}
      </div>

      <p className="mt-1.5 text-xs text-gray-400">
        Press Enter or comma to add a tag
      </p>

      {error && (
        <p role="alert" className="mt-1 flex items-center gap-1 text-xs text-red-500">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          {error}
        </p>
      )}
      {helperText && !error && <p className="text-xs text-gray-500">{helperText}</p>}
    </div>
  );
}
