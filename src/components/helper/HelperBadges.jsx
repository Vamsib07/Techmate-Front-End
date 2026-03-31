import React from "react";
import { TrendingUp, Award, Star } from "lucide-react";

const BADGE_CONFIG = {
  rising_helper: {
    label: "Rising Helper",
    icon: TrendingUp,
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconClassName: "text-emerald-600",
  },
  top_rated_helper: {
    label: "Top Rated Helper",
    icon: Award,
    className: "bg-amber-50 text-amber-800 border-amber-200",
    iconClassName: "text-amber-600",
  },
  pro_helper: {
    label: "Pro Helper",
    icon: Star,
    className: "bg-violet-50 text-violet-700 border-violet-200",
    iconClassName: "text-violet-600",
  },
};

const ORDER = ["pro_helper", "top_rated_helper", "rising_helper"];

export default function HelperBadges({ badges = [], size = "sm", className = "" }) {
  if (!Array.isArray(badges) || badges.length === 0) return null;

  const sorted = [...badges].filter((b) => BADGE_CONFIG[b]).sort(
    (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)
  );
  if (sorted.length === 0) return null;

  const isTiny = size === "tiny";
  const isSm = size === "sm" || isTiny;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {sorted.map((key) => {
        const config = BADGE_CONFIG[key];
        const Icon = config.icon;
        return (
          <span
            key={key}
            className={`inline-flex items-center gap-1 rounded-full border font-medium ${
              isTiny ? "px-2 py-0.5 text-[10px]" : isSm ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"
            } ${config.className}`}
            title={config.label}
          >
            <Icon className={`${isTiny ? "w-2.5 h-2.5" : "w-3 h-3"} ${config.iconClassName}`} />
            <span>{config.label}</span>
          </span>
        );
      })}
    </div>
  );
}
