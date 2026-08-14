/**
 * RangeSlider — single or dual-thumb range slider with labels.
 */
"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface RangeSliderProps {
  label?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  helperText?: string;
  error?: string;
  showValue?: boolean;
  className?: string;
}

export function RangeSlider({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  formatValue = (v) => String(v),
  helperText,
  error,
  showValue = true,
  className,
}: RangeSliderProps) {
  const id = React.useId();
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between mb-2">
          {label && (
            <label htmlFor={id} className="text-sm font-medium text-gray-700">
              {label}
            </label>
          )}
          {showValue && (
            <span className="text-sm font-bold text-primary-600">
              {formatValue(value)}
            </span>
          )}
        </div>
      )}

      <div className="relative h-5 flex items-center">
        {/* Track background */}
        <div className="absolute w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-500 rounded-full transition-all duration-150"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Input */}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={cn(
            "relative w-full h-2 appearance-none bg-transparent cursor-pointer",
            "[&::-webkit-slider-thumb]:appearance-none",
            "[&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5",
            "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white",
            "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary-500",
            "[&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab",
            "[&::-webkit-slider-thumb]:transition-transform",
            "[&::-webkit-slider-thumb]:hover:scale-110",
            "[&::-webkit-slider-thumb]:active:cursor-grabbing",
            "[&:focus]:outline-none",
            "[&:focus-visible::-webkit-slider-thumb]:ring-2",
            "[&:focus-visible::-webkit-slider-thumb]:ring-primary-500",
            "[&:focus-visible::-webkit-slider-thumb]:ring-offset-2"
          )}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={formatValue(value)}
        />
      </div>

      {/* Min/Max labels */}
      <div className="flex justify-between mt-1">
        <span className="text-xs text-gray-400">{formatValue(min)}</span>
        <span className="text-xs text-gray-400">{formatValue(max)}</span>
      </div>

      {error && <p role="alert" className="mt-1.5 text-xs text-red-500">{error}</p>}
      {helperText && !error && <p className="mt-1 text-xs text-gray-500">{helperText}</p>}
    </div>
  );
}

// ─── Dual Range Slider ─────────────────────────────────────────────────────────

export interface DualRangeSliderProps {
  label?: string;
  min: number;
  max: number;
  step?: number;
  valueMin: number;
  valueMax: number;
  onChangeMin: (v: number) => void;
  onChangeMax: (v: number) => void;
  formatValue?: (v: number) => string;
  helperText?: string;
  className?: string;
}

export function DualRangeSlider({
  label,
  min,
  max,
  step = 1,
  valueMin,
  valueMax,
  onChangeMin,
  onChangeMax,
  formatValue = (v) => String(v),
  helperText,
  className,
}: DualRangeSliderProps) {
  const percentMin = ((valueMin - min) / (max - min)) * 100;
  const percentMax = ((valueMax - min) / (max - min)) * 100;

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">{label}</span>
          <span className="text-sm font-bold text-primary-600">
            {formatValue(valueMin)} – {formatValue(valueMax)}
          </span>
        </div>
      )}

      <div className="relative h-5 flex items-center">
        {/* Track */}
        <div className="absolute w-full h-2 bg-gray-200 rounded-full" />
        {/* Active range */}
        <div
          className="absolute h-2 bg-primary-500 rounded-full transition-all duration-150"
          style={{ left: `${percentMin}%`, right: `${100 - percentMax}%` }}
        />

        {/* Min thumb */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={valueMin}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v <= valueMax - step) onChangeMin(v);
          }}
          aria-label={`Minimum ${label}`}
          aria-valuemin={min}
          aria-valuemax={valueMax}
          aria-valuenow={valueMin}
          className={cn(
            "absolute w-full h-2 appearance-none bg-transparent cursor-pointer pointer-events-none",
            "[&::-webkit-slider-thumb]:pointer-events-auto",
            "[&::-webkit-slider-thumb]:appearance-none",
            "[&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5",
            "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white",
            "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary-500",
            "[&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab",
            "[&:focus]:outline-none"
          )}
        />

        {/* Max thumb */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={valueMax}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v >= valueMin + step) onChangeMax(v);
          }}
          aria-label={`Maximum ${label}`}
          aria-valuemin={valueMin}
          aria-valuemax={max}
          aria-valuenow={valueMax}
          className={cn(
            "absolute w-full h-2 appearance-none bg-transparent cursor-pointer pointer-events-none",
            "[&::-webkit-slider-thumb]:pointer-events-auto",
            "[&::-webkit-slider-thumb]:appearance-none",
            "[&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5",
            "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white",
            "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary-500",
            "[&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-grab",
            "[&:focus]:outline-none"
          )}
        />
      </div>

      <div className="flex justify-between mt-1">
        <span className="text-xs text-gray-400">{formatValue(min)}</span>
        <span className="text-xs text-gray-400">{formatValue(max)}</span>
      </div>

      {helperText && <p className="mt-1 text-xs text-gray-500">{helperText}</p>}
    </div>
  );
}
