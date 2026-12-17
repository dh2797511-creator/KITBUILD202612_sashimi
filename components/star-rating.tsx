"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarDisplayProps {
  value: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/** 1〜5の星評価を表示するコンポーネント */
export function StarDisplay({
  value,
  size = "md",
  className,
}: StarDisplayProps) {
  const iconSize = {
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  }[size];

  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-label={`評価 ${value} / 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        return (
          <Star
            key={star}
            className={cn(
              iconSize,
              filled
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-slate-400",
            )}
          />
        );
      })}
    </div>
  );
}

interface StarInputProps {
  value: number;
  onChange: (nextValue: number) => void;
}

/** 1〜5の星評価をクリックで選択するコンポーネント */
export function StarInput({ value, onChange }: StarInputProps) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="総合評価">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${star}点`}
            className="rounded p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
          >
            <Star
              className={cn(
                "h-6 w-6",
                active
                  ? "fill-amber-400 text-amber-400"
                  : "fill-transparent text-slate-400",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

interface MetricBarProps {
  label: string;
  value: number;
  colorClass: string;
  trackClass?: string;
}

/** 5.0点満点の横棒インジケータ（楽単度・満足度・時間対効果用） */
export function MetricBar({
  label,
  value,
  colorClass,
  trackClass = "bg-slate-100",
}: MetricBarProps) {
  const percentage = Math.max(0, Math.min(100, (value / 5) * 100));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-medium text-slate-700">
        <span>{label}</span>
        <span className="tabular-nums text-slate-600">{value.toFixed(1)} / 5.0</span>
      </div>
      <div className={cn("h-2 w-full overflow-hidden rounded-full", trackClass)}>
        <div
          className={cn("h-full rounded-full transition-all", colorClass)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
