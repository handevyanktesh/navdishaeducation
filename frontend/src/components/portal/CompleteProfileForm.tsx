"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
] as const;

export function CompleteProfileForm({
  userId,
  initialFullName,
}: {
  userId: string;
  initialFullName: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [gender, setGender] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const cleanName = fullName.trim();
    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }

    if (!GENDER_OPTIONS.some((opt) => opt.value === gender)) {
      setError("Please select your gender.");
      return;
    }

    setSaving(true);
    setError("");

    const { error: profileErr } = await supabase
      .from("profiles")
      .update({ full_name: cleanName })
      .eq("id", userId);

    if (profileErr) {
      setError(profileErr.message);
      setSaving(false);
      return;
    }

    const { error: detailsErr } = await supabase
      .from("user_private_details")
      .upsert({ user_id: userId, gender }, { onConflict: "user_id" });

    if (detailsErr) {
      setError(detailsErr.message);
      setSaving(false);
      return;
    }

    setSaved(true);
    setSaving(false);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs"
    >
      <div>
        <h2 className="text-base font-bold text-[#0f1f4b]">Complete your profile</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Please confirm your name and gender so administrators can review your account.
        </p>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name</label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your full name"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Gender</label>
        <select
          required
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        >
          <option value="">Select gender...</option>
          {GENDER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[11px] text-slate-500">
          Used only for school records and visible only to administrators.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {saved && (
        <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>Profile details saved.</span>
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0f1f4b] hover:bg-blue-900 disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 transition cursor-pointer"
      >
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Saving...</span>
          </>
        ) : (
          <span>Save Profile Details</span>
        )}
      </button>
    </form>
  );
}
