"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Mail, Send, AlertCircle } from "lucide-react";

interface EnquiryFormProps {
  preselectedTopic?: string;
}

const ENQUIRY_TYPES = [
  "School Partnership & Demo",
  "School Syllabus + Foundation (Grades 5–10)",
  "Olympiad Preparation (Grades 5–10)",
  "Parent / Student Admission Enquiry",
];

export function EnquiryForm({ preselectedTopic }: EnquiryFormProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Principal / Management");
  const [schoolName, setSchoolName] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [enquiryType, setEnquiryType] = useState(ENQUIRY_TYPES[0]);
  const [grades, setGrades] = useState("Grades 5 to 10 (School Syllabus, Foundation & Olympiad)");
  const [studentCount, setStudentCount] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (preselectedTopic) {
      setMessage((prev) =>
        prev
          ? prev
          : `Interested in learning more about: ${preselectedTopic}. Please schedule a demo/call.`
      );
    }
  }, [preselectedTopic]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role,
          schoolName,
          city,
          email,
          phone,
          enquiryType,
          grades,
          studentCount,
          message,
          website,
        }),
      });

      const data = (await res.json()) as { success?: boolean; error?: string };

      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Could not send enquiry. Please try again.");
        return;
      }

      setStatus("success");
      setFeedback(
        "Thank you! Your enquiry has been sent to the NavDisha Education team. We will reach out shortly."
      );
      setName("");
      setSchoolName("");
      setCity("");
      setEmail("");
      setPhone("");
      setStudentCount("");
      setMessage("");
    } catch {
      setStatus("error");
      setFeedback("Network error while sending enquiry. Please check your connection.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm border border-slate-200 space-y-4"
    >
      <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold uppercase tracking-wider">
        <Mail className="w-4 h-4" />
        <span>Instant Email Notification to NavDisha Team</span>
      </div>

      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        aria-hidden="true"
        autoComplete="off"
        style={{
          position: "absolute",
          left: "-9999px",
          width: "1px",
          height: "1px",
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Your Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rajesh Kulkarni"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Role / Designation *
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            <option>Principal / Management</option>
            <option>Trustee / Director</option>
            <option>Academic Coordinator</option>
            <option>Parent / Guardian</option>
            <option>Other</option>
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            School / Institution Name *
          </label>
          <input
            type="text"
            required
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="e.g. Vidya Mandir High School"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            City / District
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune, Maharashtra"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@school.edu.in"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Phone / WhatsApp Number *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Enquiry Type
          </label>
          <select
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {ENQUIRY_TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Target Grades
          </label>
          <select
            value={grades}
            onChange={(e) => setGrades(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            <option>Grades 5 to 10 (School Syllabus, Foundation &amp; Olympiad)</option>
            <option>Grades 5 to 7 (School Syllabus &amp; Foundation)</option>
            <option>Grades 8 to 10 (Foundation &amp; Olympiad)</option>
          </select>
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Est. Student Strength
          </label>
          <input
            type="text"
            value={studentCount}
            onChange={(e) => setStudentCount(e.target.value)}
            placeholder="e.g. 300"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
          Message / Demo Requirements
        </label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your school's timetable, preferred demo date, or any specific questions..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      {status === "success" && (
        <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {status === "error" && (
        <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm px-8 py-3.5 transition cursor-pointer shadow-sm"
      >
        {status === "submitting" ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Sending Enquiry...</span>
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            <span>Send Partnership Enquiry</span>
          </>
        )}
      </button>
    </form>
  );
}
