"use client";

import { ArrowUpRight } from "lucide-react";
import type { CardDetail } from "@/data/programData";
import { CardIcon } from "./IconMapper";

interface InteractiveCardProps {
  card: CardDetail;
  onSelect: (card: CardDetail) => void;
  variant?: "light" | "dark";
}

const TOP_BAR_COLORS: Record<CardDetail["accent"], string> = {
  blue: "border-t-blue-600",
  green: "border-t-emerald-600",
  indigo: "border-t-indigo-600",
  amber: "border-t-amber-500",
  red: "border-t-rose-500",
  teal: "border-t-teal-600",
};

const ICON_BOX_COLORS: Record<CardDetail["accent"], string> = {
  blue: "bg-blue-50 text-blue-700",
  green: "bg-emerald-50 text-emerald-700",
  indigo: "bg-indigo-50 text-indigo-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-rose-50 text-rose-700",
  teal: "bg-teal-50 text-teal-700",
};

export function InteractiveCard({
  card,
  onSelect,
  variant = "light",
}: InteractiveCardProps) {
  if (variant === "dark") {
    return (
      <button
        type="button"
        onClick={() => onSelect(card)}
        className={`group text-left w-full rounded-2xl bg-[#16223d] border border-slate-700/80 border-t-4 ${TOP_BAR_COLORS[card.accent]} p-6 transition-all duration-200 hover:-translate-y-1 hover:border-slate-500 hover:shadow-xl cursor-pointer flex flex-col justify-between`}
      >
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-300">
              <CardIcon name={card.iconName} className="w-5 h-5" />
            </div>
            {card.number && (
              <span className="text-xs font-bold text-slate-400">{card.number}</span>
            )}
          </div>
          <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition">
            {card.title}
          </h3>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">{card.summary}</p>
        </div>
        <div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 group-hover:gap-2 transition-all">
          <span>Click for details</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(card)}
      className={`group text-left w-full rounded-2xl bg-white border border-slate-200 border-t-4 ${TOP_BAR_COLORS[card.accent]} p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-slate-300 cursor-pointer flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-center justify-between mb-4">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${ICON_BOX_COLORS[card.accent]}`}
          >
            <CardIcon name={card.iconName} className="w-5 h-5" />
          </div>
          {card.number && (
            <span className="text-xs font-bold text-slate-400">{card.number}</span>
          )}
        </div>
        {card.eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 mb-1">
            {card.eyebrow}
          </p>
        )}
        <h3 className="text-base sm:text-lg font-bold text-[#0f1f4b] group-hover:text-blue-700 transition">
          {card.title}
        </h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.summary}</p>
        {card.extendedNote && (
          <p className="mt-2.5 text-xs text-slate-400 leading-relaxed">{card.extendedNote}</p>
        )}
      </div>

      <div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 opacity-80 group-hover:opacity-100 group-hover:gap-1.5 transition-all">
        <span>View details</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </div>
    </button>
  );
}
