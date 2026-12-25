import { Clock, ShieldCheck } from "lucide-react";

export function ComingSoonCard({
  title,
  description,
  note,
}: {
  title: string;
  description: string;
  note?: string;
}) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-xs space-y-4">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-[#eef2fb] text-[#22357A] flex items-center justify-center">
        <Clock className="w-6 h-6" />
      </div>
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
          Coming soon
        </span>
        <h2 className="text-xl font-bold text-[#0f1f4b] pt-2">{title}</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">{description}</p>
      </div>
      {note && (
        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-2.5 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-[#22357A] shrink-0" />
          <span>{note}</span>
        </div>
      )}
    </div>
  );
}
