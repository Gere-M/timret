/**
 * RadioGroup — accessible card, list, or inline layout.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  label?: string;
  options: RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  layout?: "cards" | "list" | "inline";
  className?: string;
}

export function RadioGroup({
  name,
  label,
  options,
  value,
  onChange,
  error,
  helperText,
  required,
  layout = "cards",
  className,
}: RadioGroupProps) {
  const groupId = React.useId();

  return (
    <fieldset className={cn("w-full", className)}>
      {label && (
        <legend className="block text-sm font-medium text-gray-700 mb-2">
          {label}
          {required && <span className="text-primary-500 ml-1" aria-hidden="true">*</span>}
        </legend>
      )}

      <div
        role="radiogroup"
        aria-required={required}
        aria-invalid={!!error}
        className={cn(
          layout === "cards" && "grid grid-cols-2 gap-2",
          layout === "list" && "space-y-2",
          layout === "inline" && "flex flex-wrap gap-3"
        )}
      >
        {options.map((option) => {
          const isSelected = value === option.value;
          const optionId = `${groupId}-${option.value}`;

          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                "cursor-pointer transition-all duration-150 select-none",
                option.disabled && "opacity-50 cursor-not-allowed",
                layout === "cards" && cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-center",
                  isSelected
                    ? "border-primary-500 bg-primary-50"
                    : "border-gray-200 bg-white hover:border-primary-200 hover:bg-gray-50"
                ),
                layout === "list" && cn(
                  "flex items-start gap-3 p-3 rounded-xl border-2",
                  isSelected ? "border-primary-500 bg-primary-50" : "border-gray-200 bg-white hover:border-primary-200"
                ),
                layout === "inline" && "flex items-center gap-2 py-1"
              )}
            >
              <input
                type="radio"
                id={optionId}
                name={name}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange?.(option.value)}
                disabled={option.disabled}
                className={cn(
                  "text-primary-500 focus:ring-primary-500",
                  layout === "cards" && "sr-only"
                )}
                aria-describedby={option.description ? `${optionId}-desc` : undefined}
              />

              {/* Card layout indicator */}
              {layout === "cards" && (
                <div className={cn(
                  "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                  isSelected ? "border-primary-500" : "border-gray-300"
                )}>
                  {isSelected && <div className="w-2 h-2 rounded-full bg-primary-500" />}
                </div>
              )}

              {option.icon && <span aria-hidden="true">{option.icon}</span>}

              <div className={layout === "cards" ? "text-center" : "flex-1"}>
                <span className={cn(
                  "font-medium text-sm",
                  isSelected ? "text-primary-700" : "text-gray-700"
                )}>
                  {option.label}
                </span>
                {option.description && (
                  <p id={`${optionId}-desc`} className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                    {option.description}
                  </p>
                )}
              </div>
            </label>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-2 flex items-center gap-1 text-xs text-red-500">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />
          {error}
        </p>
      )}
      {helperText && !error && (
        <p className="mt-1.5 text-xs text-gray-500">{helperText}</p>
      )}
    </fieldset>
  );
}
