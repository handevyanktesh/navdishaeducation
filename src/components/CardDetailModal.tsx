"use client";

import { useEffect } from "react";
import { ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";
import type { CardDetail } from "@/data/programData";
import { CardIcon } from "./IconMapper";

interface CardDetailModalProps {
  card: CardDetail | null;
  onClose: () => void;
  onEnquire: (topic: string) => void;
}

const ACCENT_BG: Record<CardDetail["accent"], string> = {
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-rose-50 text-rose-700 border-rose-200",
  teal: "bg-teal-50 text-teal-700 border-teal-200",
};

const ACCENT_TOP_BAR: Record<CardDetail["accent"], string> = {
  blue: "bg-blue-600",
  green: "bg-emerald-600",
  indigo: "bg-indigo-600",
  amber: "bg-amber-500",
  red: "bg-rose-500",
  teal: "bg-teal-600",
};

export function CardDetailModal({ card, onClose, onEnquire }: CardDetailModalProps) {
  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [card, onClose]);

  if (!card) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1f4b]/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
    >
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`h-1.5 w-full ${ACCENT_TOP_BAR[card.accent]}`} />

        <button
          onClick={onClose}
          aria-label="Close details"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4 pr-8">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${ACCENT_BG[card.accent]}`}
            >
              <CardIcon name={card.iconName} className="w-6 h-6" />
            </div>
            <div>
              {(card.eyebrow || card.number) && (
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  {card.eyebrow ?? `ITEM ${card.number}`}
                </p>
              )}
              <h3 id="card-modal-title" className="text-xl sm:text-2xl font-bold text-[#0f1f4b]">
                {card.title}
              </h3>
            </div>
          </div>

          <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            {card.details.overview}
          </p>

          <div className="mt-5 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Key Highlights
            </p>
            <ul className="space-y-2">
              {card.details.keyPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 rounded-xl bg-emerald-50/80 border border-emerald-200 p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Institutional Impact
              </p>
              <p className="text-sm font-medium text-[#0f1f4b] mt-0.5">{card.details.impact}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onEnquire(card.title);
                onClose();
              }}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition cursor-pointer shadow-sm"
            >
              <span>{card.details.ctaLabel ?? `Enquire about ${card.title}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
