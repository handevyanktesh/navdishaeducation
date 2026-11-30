"use client";

import { useState } from "react";
import { Building2, Calculator, ChevronDown, ChevronUp, LockOpen, ArrowRight } from "lucide-react";

interface RevenueProposalSectionProps {
  onRequestProposal: (studentCount: number) => void;
}

function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function RevenueProposalSection({ onRequestProposal }: RevenueProposalSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [students, setStudents] = useState(300);

  const feePerStudent = 15000;
  const schoolSharePerStudent = 2000;
  const materialPerStudent = 2000;

  const grossCollection = students * feePerStudent;
  // Matches the PDF sample: 45,00,000 -> GST 6,86,440 (18% inclusive: gross * 18 / 118)
  const gstDeduction = Math.round((grossCollection * 18) / 118);
  const netRevenue = grossCollection - gstDeduction;
  const schoolShare = students * schoolSharePerStudent;
  const studyMaterialCost = students * materialPerStudent;
  // Faculty salary scales around the 300-student benchmark of 20,00,000
  const facultySalary = Math.round((students / 300) * 2000000);

  return (
    <div className="mt-10 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 bg-gradient-to-r from-[#0f1f4b] to-[#173072] text-white">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-semibold text-emerald-300 border border-emerald-400/30">
              <LockOpen className="w-3.5 h-3.5" />
              SCHOOL PARTNER PROPOSAL
            </span>
            <h3 className="mt-2 text-xl sm:text-2xl font-bold">
              Financial Model &amp; School Revenue Sharing
            </h3>
            <p className="mt-1 text-sm text-slate-200 max-w-2xl">
              Are you a School Principal, Trustee, or Management Representative? View our
              transparent institutional revenue-sharing model and batch calculator.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0f1f4b] font-semibold text-sm px-6 py-3 transition shrink-0 cursor-pointer shadow-md"
        >
          <Calculator className="w-4 h-4" />
          <span>{isOpen ? "Hide Revenue Model" : "View School Partner Revenue Model"}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {isOpen && (
        <div className="p-6 sm:p-8 bg-slate-50/70 border-t border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-white p-5 border border-slate-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Interactive Batch Calculator
              </p>
              <h4 className="text-lg font-bold text-[#0f1f4b] mt-0.5">
                Sample Batch Size: <span className="text-emerald-600">{students} Students</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust slider to estimate revenue sharing for your school&apos;s cohort (Grades 6–12).
              </p>
            </div>
            <div className="w-full sm:w-72">
              <input
                type="range"
                min={100}
                max={1000}
                step={50}
                value={students}
                onChange={(e) => setStudents(Number(e.target.value))}
                aria-label="Estimated student batch size"
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-1 font-medium">
                <span>100</span>
                <span>300 (Sample)</span>
                <span>600</span>
                <span>1,000</span>
              </div>
            </div>
          </div>

          {/* 3. Fixed School Revenue Share Highlight */}
          <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/60 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-emerald-200/80 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                  FIXED SCHOOL SHARE
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  3. School Revenue Share
                </span>
              </div>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-emerald-700">
                {formatINR(schoolShare)}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Direct institutional profit with zero operational complexity.
              </p>
            </div>

            <div className="rounded-xl bg-white border border-emerald-200 px-6 py-4 min-w-[220px]">
              <p className="text-xs font-medium text-slate-500">Per Student Share</p>
              <p className="text-2xl font-bold text-emerald-700 mt-0.5">
                {formatINR(schoolSharePerStudent)}{" "}
                <span className="text-sm font-normal text-slate-500">/ Student</span>
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-1">
                {students} Students × {formatINR(schoolSharePerStudent)}
              </p>
            </div>
          </div>

          {/* 1. Gross Collection & 2. Operational Expenses */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-blue-600 p-6">
              <h4 className="text-base font-bold text-[#0f1f4b]">1. Gross Collection</h4>
              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Student Base &amp; Fee
                  </p>
                  <p className="text-base font-bold text-[#0f1f4b] mt-1">
                    {students} Students × {formatINR(feePerStudent)} ={" "}
                    <span className="text-blue-700">{formatINR(grossCollection)}</span>
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50/70 p-4 border border-rose-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                    Tax Deduction (GST 18% Inclusive)
                  </p>
                  <p className="text-lg font-bold text-rose-600 mt-0.5">
                    - {formatINR(gstDeduction)}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mt-2">
                    Net Revenue (After GST)
                  </p>
                  <p className="text-lg font-bold text-[#0f1f4b]">{formatINR(netRevenue)}</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-amber-500 p-6">
              <h4 className="text-base font-bold text-[#0f1f4b]">
                2. Operational Expenses (Borne by NavDisha)
              </h4>
              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-amber-50/70 p-4 border border-amber-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                    Study Material Cost
                  </p>
                  <p className="text-xl font-bold text-amber-700 mt-1">
                    {formatINR(studyMaterialCost)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Printed foundation books &amp; practice modules
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-4 border border-amber-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                    Estimated Faculty Salary
                  </p>
                  <p className="text-xl font-bold text-amber-700 mt-1">
                    {formatINR(facultySalary)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    On-campus specialist STEM educators &amp; mentors
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500">
              * Indicative model based on ₹15,000/year Foundation fee. Final proposal is tailored
              to your school&apos;s grade mix (6–10 &amp; 11–12) and local market dynamics.
            </p>
            <button
              type="button"
              onClick={() => onRequestProposal(students)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0f1f4b] hover:bg-[#19337a] text-white text-sm font-semibold px-6 py-3 transition shrink-0 cursor-pointer"
            >
              <span>Request Custom School Proposal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
