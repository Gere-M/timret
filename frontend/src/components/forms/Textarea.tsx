/**
 * Textarea — accessible, with label, error, and character count.
 */
"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCount?: boolean;
  required?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, showCount = false, required, className, maxLength, value, id, ...props }, ref) => {
    const inputId = id || React.useId();
    const currentLength = typeof value === "string" ? value.length : 0;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 mb-1.5">
            {label}
            {required && <span className="text-primary-500 ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          required={required}
          maxLength={maxLength}
          value={value}
          aria-invalid={!!error}
          className={cn(
            "w-full rounded-xl border bg-white px-4 py-3 text-sm text-gray-900",
            "placeholder:text-gray-400 resize-none transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent",
            "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50",
            error ? "border-red-400 focus:ring-red-400" : "border-gray-200 hover:border-gray-300",
            className
          )}
          {...props}
        />
        <div className="flex items-start justify-between mt-1.5 gap-2">
          <div>
            {error && (
              <p role="alert" className="flex items-center gap-1 text-xs text-red-500">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                {error}
              </p>
            )}
            {helperText && !error && <p className="text-xs text-gray-500">{helperText}</p>}
          </div>
          {showCount && maxLength && (
            <p className={cn("text-xs flex-shrink-0",
              currentLength >= maxLength ? "text-red-500"
              : currentLength >= maxLength * 0.9 ? "text-amber-500"
              : "text-gray-400"
            )}>
              {currentLength}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
