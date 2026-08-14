/**
 * Checkbox — accessible, styled with label and optional description.
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
  error?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, className, id, checked, onChange, ...props }, ref) => {
    const inputId = id || React.useId();

    return (
      <div className="flex items-start gap-3">
        <div className="relative mt-0.5 flex-shrink-0">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            className="sr-only peer"
            aria-invalid={!!error}
            {...props}
          />
          <label
            htmlFor={inputId}
            className={cn(
              "flex w-5 h-5 items-center justify-center rounded-md border-2 cursor-pointer",
              "transition-all duration-150",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500 peer-focus-visible:ring-offset-1",
              "peer-disabled:opacity-50 peer-disabled:cursor-not-allowed",
              checked
                ? "bg-primary-500 border-primary-500"
                : "bg-white border-gray-300 hover:border-primary-400",
              error && !checked && "border-red-400",
              className
            )}
          >
            {checked && <Check className="w-3 h-3 text-white stroke-[3]" aria-hidden="true" />}
          </label>
        </div>
        <div>
          <label htmlFor={inputId} className="text-sm font-medium text-gray-700 cursor-pointer leading-tight">
            {label}
          </label>
          {description && <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{description}</p>}
          {error && <p role="alert" className="text-xs text-red-500 mt-0.5">{error}</p>}
        </div>
      </div>
    );
  }
);
Checkbox.displayName = "Checkbox";
