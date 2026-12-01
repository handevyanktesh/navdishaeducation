"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  GraduationCap,
  Menu,
  PhoneCall,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  CHALLENGES,
  CURRICULUM_PHASES,
  FOUNDATION_TRACKS,
  IMPLEMENTATION_ROADMAP,
  OFFERINGS,
  OPERATIONAL_SUPPORT,
  SCHOOL_BENEFITS,
  SENIOR_TRACKS,
  SOLUTIONS,
  VISION_PILLARS,
  type CardDetail,
} from "@/data/programData";
import { InteractiveCard } from "@/components/InteractiveCard";
import { CardDetailModal } from "@/components/CardDetailModal";
import { EnquiryForm } from "@/components/EnquiryForm";
import { CardIcon } from "@/components/IconMapper";

const NAV_LINKS = [
  { href: "#home", label: "Home" },
  { href: "#challenges", label: "Why Integrated" },
  { href: "#offerings", label: "What We Provide" },
  { href: "#curriculum", label: "Curriculum" },
  { href: "#roadmap", label: "Partnership" },
  { href: "#contact", label: "Contact Us" },
];

export default function HomePage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CardDetail | null>(null);
  const [preselectedTopic, setPreselectedTopic] = useState<string | undefined>();

  function scrollToContact(topic?: string) {
    if (topic) setPreselectedTopic(topic);
    const el = document.getElementById("contact");
    el?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0f1f4b]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="h-1 w-full bg-gradient-to-r from-[#0f1f4b] via-blue-600 to-emerald-500" />
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
          <a href="#home" className="group flex items-center gap-3 shrink-0">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 shadow-2xs group-hover:border-emerald-300 transition">
              <img
                src="/img/logo.jpg"
                alt="NavDisha Education"
                className="h-10 sm:h-11 w-auto object-contain rounded-md"
              />
            </div>
            <div className="hidden xl:flex flex-col border-l border-slate-200 pl-3 leading-tight">
              <span className="text-[11px] font-extrabold tracking-wider text-[#0f1f4b] uppercase">
                NavDisha Education
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-emerald-700">
                Empowering Schools. Enriching Students.
              </span>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-1 rounded-full bg-slate-100/80 border border-slate-200/80 p-1.5 text-xs xl:text-sm font-medium text-slate-600">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-3.5 py-1.5 hover:bg-white hover:text-[#0f1f4b] hover:shadow-2xs transition-all"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#contact"
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white text-sm font-semibold px-5 py-2.5 transition shadow-sm hover:shadow-md"
            >
              <span>Enquire Now</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-600"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-2 block text-center rounded-full bg-emerald-600 text-white text-sm font-semibold px-5 py-3"
            >
              Enquire Now →
            </a>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Page 1: Educational Intro Hero (PDF Page 1) + Target Cohort */}
        <section
          id="home"
          className="bg-gradient-to-b from-[#eef4fb] via-white to-emerald-50/30 border-b border-slate-100"
        >
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                    Your School&apos;s Digital Transformation Partner
                  </span>
                  <span className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold text-emerald-800">
                    Powered by NavDisha Education
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#0f1f4b] leading-[1.15]">
                  Transform Your School Into a Smarter, More Connected Learning Institution.
                </h1>

                <p className="text-lg sm:text-xl font-bold italic text-blue-600">
                  Empowering Schools. Enriching Students.
                </p>

                <p className="text-base text-slate-600 max-w-xl leading-relaxed">
                  An integrated digital school and learning ecosystem bridging classroom curriculum
                  with conceptual mastery and competitive exam readiness.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#roadmap"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0f1f4b] hover:bg-[#19337a] text-white text-sm font-semibold px-6 py-3.5 transition shadow-sm"
                  >
                    <span>Partner With Us</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#curriculum"
                    className="inline-flex items-center gap-2 rounded-full border border-[#0f1f4b] bg-white hover:bg-slate-50 text-[#0f1f4b] text-sm font-semibold px-6 py-3.5 transition"
                  >
                    <span>Explore Programs</span>
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 px-2 py-2"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <PhoneCall className="w-4 h-4" />
                    </span>
                    <span>Book a Demo</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-[#0f1f4b]">
                  <div className="relative h-64 sm:h-80 lg:h-[340px] w-full">
                    <img
                      src="/img/hero-classroom.jpg"
                      alt="Teacher guiding students at an interactive smartboard in a connected classroom"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="bg-[#0f1f4b] px-4 py-3 text-center">
                    <p className="text-[11px] sm:text-xs font-bold tracking-wider text-white uppercase">
                      Digital Learning <span className="text-emerald-400 mx-1.5">•</span> Teacher
                      Empowerment <span className="text-emerald-400 mx-1.5">•</span> Academic
                      Analytics <span className="text-emerald-400 mx-1.5">•</span> Parent Connect
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Intro Pillars from PDF Page 1 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Digital Learning",
                  desc: "Content that extends learning",
                  border: "border-t-emerald-500",
                  titleColor: "text-emerald-700",
                  bg: "bg-emerald-50/40",
                },
                {
                  label: "Teacher Enablement",
                  desc: "Tools that support teaching",
                  border: "border-t-blue-600",
                  titleColor: "text-blue-700",
                  bg: "bg-blue-50/40",
                },
                {
                  label: "Academic Insights",
                  desc: "Data-informed decisions",
                  border: "border-t-emerald-500",
                  titleColor: "text-emerald-700",
                  bg: "bg-emerald-50/40",
                },
                {
                  label: "Student Development",
                  desc: "Learning beyond marks",
                  border: "border-t-blue-600",
                  titleColor: "text-blue-700",
                  bg: "bg-blue-50/40",
                },
              ].map((pillar) => (
                <div
                  key={pillar.label}
                  className={`rounded-2xl border border-slate-200 border-t-4 ${pillar.border} ${pillar.bg} p-4 sm:p-5`}
                >
                  <p className={`text-xs font-extrabold uppercase tracking-wider ${pillar.titleColor}`}>
                    {pillar.label}
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-slate-700">{pillar.desc}</p>
                </div>
              ))}
            </div>

            {/* The NavDisha Promise Banner (PDF Page 1) */}
            <div className="rounded-2xl bg-[#0f1f4b] text-white p-6 sm:p-7 border-b-4 border-emerald-500 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  The NavDisha Promise
                </p>
                <p className="mt-1.5 text-base sm:text-xl font-bold leading-snug">
                  Bring digital learning, classroom resources, teacher support and academic
                  insights into one connected school ecosystem.
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">
                  Technology should strengthen the teacher, connect the school community and make
                  learning more accessible.
                </p>
              </div>
            </div>

            {/* Target Cohort Card (Preserved) */}
            <div className="rounded-2xl bg-white border border-slate-200 border-t-4 border-t-emerald-600 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Target Cohort
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f1f4b] mt-0.5">
                      Grades 6 to 12
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Foundation, Olympiad and NEET, JEE, CET preparation
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {[
                    { label: "Foundation", cardId: "core-stem", target: FOUNDATION_TRACKS[0] },
                    { label: "Olympiad", cardId: "national-competitions", target: FOUNDATION_TRACKS[1] },
                    { label: "NEET", cardId: "track-neet", target: SENIOR_TRACKS[0] },
                    { label: "JEE", cardId: "track-jee", target: SENIOR_TRACKS[1] },
                    { label: "CET", cardId: "track-cet", target: SENIOR_TRACKS[2] },
                  ].map((track) => (
                    <button
                      key={track.label}
                      type="button"
                      onClick={() => setSelectedCard(track.target)}
                      className="rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-600 hover:text-white px-4 py-2 text-xs sm:text-sm font-semibold text-blue-800 transition cursor-pointer"
                    >
                      {track.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Page 2: Industry Reality & Challenges */}
        <section id="challenges" className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Industry Reality &amp; Challenges
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                The Changing Education Landscape
              </h2>
              <p className="mt-2 text-slate-600">
                Current systemic friction points impacting student growth and wellbeing. Click any
                card to explore how our model solves it.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-3 gap-6">
              {CHALLENGES.map((card) => (
                <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
              ))}
            </div>
          </div>
        </section>

        {/* Page 3: Strategic Answer - Our Integrated Solution */}
        <section id="solution" className="py-16 sm:py-20 bg-[#f3f7fc]">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Strategic Answer
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                Our Integrated Solution
              </h2>
              <p className="mt-2 text-slate-600">
                A unified academic model combining school curriculum with competitive edge.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-3 gap-6">
              {SOLUTIONS.map((card) => (
                <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
              ))}
            </div>
          </div>
        </section>

        {/* Page 4: Program Offerings - What We Provide */}
        <section id="offerings" className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Program Offerings
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                What We Provide
              </h2>
              <p className="mt-2 text-slate-600">
                Comprehensive end-to-end academic &amp; operational support for complete student
                success. Click any offering for full deliverables.
              </p>
            </div>

            <div className="mt-10 space-y-3.5">
              {OFFERINGS.map((item, index) => {
                const isHighlighted = index === OFFERINGS.length - 1;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedCard(item)}
                    className={`w-full text-left rounded-2xl border p-4 sm:p-5 flex items-center justify-between gap-4 transition hover:shadow-md cursor-pointer ${
                      isHighlighted
                        ? "bg-blue-50/70 border-blue-200 hover:border-blue-400"
                        : "bg-white border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100/70 text-blue-700">
                        <CardIcon name={item.iconName} className="w-5 h-5" />
                      </div>
                      <p className="text-sm sm:text-base text-slate-700">
                        <span className="font-bold text-[#0f1f4b]">{item.title}</span> —{" "}
                        {item.summary}
                      </p>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-blue-600 shrink-0">
                      Details <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Page 5 & Page 6: Curriculum Architecture & Integrated Time Management */}
        <section id="curriculum" className="py-16 sm:py-20 bg-[#f3f7fc]">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 space-y-16">
            {/* Foundation 6-10 */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Curriculum Architecture
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                Foundation Program | Classes 6–10
              </h2>
              <div className="mt-8 grid md:grid-cols-3 gap-6">
                {FOUNDATION_TRACKS.map((card) => (
                  <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
                ))}
              </div>
            </div>

            {/* Senior Secondary 11-12 */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Senior Secondary Tracks
              </p>
              <h3 className="mt-1 text-xl sm:text-3xl font-extrabold text-[#0f1f4b]">
                Competitive Entrance | Classes 11–12 (NEET, JEE &amp; CET)
              </h3>
              <div className="mt-8 grid md:grid-cols-3 gap-6">
                {SENIOR_TRACKS.map((card) => (
                  <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
                ))}
              </div>
            </div>

            {/* Page 6: Operational Efficiency - 4-Phase Curriculum */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Operational Efficiency
              </p>
              <h3 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
                Integrated Curriculum &amp; Time Management
              </h3>
              <p className="mt-2 text-slate-600">
                A synchronized four-phase academic structure designed to eliminate redundant study
                and maximize learning output.
              </p>

              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {CURRICULUM_PHASES.map((card) => (
                  <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-blue-200 border-l-4 border-l-blue-600 bg-blue-50/80 p-5 sm:p-6 flex items-start sm:items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-bold text-[#0f1f4b]">
                    Zero Duplication &amp; Zero Commute Time
                  </h4>
                  <p className="text-sm text-blue-900/80 mt-0.5">
                    Aligning coaching lessons directly with school lectures saves students{" "}
                    <strong>3+ hours every single day</strong> while keeping learning seamless.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Page 7: Complete Operational Support */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                End-to-End Execution
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                Complete Operational Support
              </h2>
              <p className="mt-2 text-slate-600">
                Turnkey academic administration handled smoothly by NavDisha Education.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-2 gap-6">
              {OPERATIONAL_SUPPORT.map((card) => (
                <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
              ))}
            </div>
          </div>
        </section>

        {/* Page 10 & Page 11: Benefits for School, Students & Parents */}
        <section className="py-16 sm:py-20 bg-[#f3f7fc]">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 space-y-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Institutional Edge
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                Benefits for the School
              </h2>
              <p className="mt-2 text-slate-600">
                Strategic advantages that elevate institutional reputation, student success, and
                community trust.
              </p>
              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {SCHOOL_BENEFITS.map((card) => (
                  <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
                ))}
              </div>
            </div>

            {/* Page 11: Stakeholder Impact */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Stakeholder Impact
              </p>
              <h3 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
                Benefits for Students and Parents
              </h3>
              <p className="mt-2 text-slate-600">
                Tailored advantages designed for academic growth, student wellbeing, and family
                peace of mind.
              </p>

              <div className="mt-8 grid md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 border-t-4 border-t-blue-600 bg-white p-6 sm:p-7">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <h4 className="text-xl font-bold text-[#0f1f4b]">For Students</h4>
                  </div>
                  <div className="space-y-3">
                    {[
                      {
                        title: "Unified Routine",
                        desc: "Single timetable with balanced daily study hours.",
                      },
                      {
                        title: "Early Readiness",
                        desc: "Confident exposure to national Olympiads & entrances.",
                      },
                      {
                        title: "Personal Mentorship",
                        desc: "In-school access to specialist faculty daily.",
                      },
                    ].map((row) => (
                      <div
                        key={row.title}
                        className="rounded-xl bg-slate-50 border border-slate-100 p-4"
                      >
                        <p className="text-sm font-bold text-[#0f1f4b]">{row.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{row.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 border-t-4 border-t-emerald-600 bg-white p-6 sm:p-7">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h4 className="text-xl font-bold text-[#0f1f4b]">For Parents</h4>
                  </div>
                  <div className="space-y-3">
                    {[
                      {
                        title: "Direct Savings",
                        desc: "Over 95% cost reduction compared to private coaching.",
                      },
                      {
                        title: "Safety & Convenience",
                        desc: "Zero hazardous late-evening commutes.",
                      },
                      {
                        title: "Transparent Monitoring",
                        desc: "Real-time performance insights and PTMs.",
                      },
                    ].map((row) => (
                      <div
                        key={row.title}
                        className="rounded-xl bg-slate-50 border border-slate-100 p-4"
                      >
                        <p className="text-sm font-bold text-[#0f1f4b]">{row.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{row.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Page 12: Partnership Implementation Model */}
        <section id="roadmap" className="py-16 sm:py-20 bg-[#f3f7fc]">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Roadmap to Launch
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                Partnership Implementation Model
              </h2>
              <p className="mt-2 text-slate-600">
                A structured 5-phase journey for seamless onboarding, alignment, and long-term
                success. Click any phase for timeline details.
              </p>
            </div>

            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {IMPLEMENTATION_ROADMAP.map((card) => (
                <InteractiveCard key={card.id} card={card} onSelect={setSelectedCard} />
              ))}
            </div>
          </div>
        </section>

        {/* Page 13: Partnership Vision (Dark Section) */}
        <section className="py-16 sm:py-20 bg-[#0b132b] text-white">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                Partnership Vision
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-4xl font-extrabold">
                Together, Building a Stronger Academic Future
              </h2>
              <p className="mt-2 text-slate-300">
                A shared commitment to academic excellence, student wellbeing, and sustainable
                school growth.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-3 gap-6">
              {VISION_PILLARS.map((card) => (
                <InteractiveCard
                  key={card.id}
                  card={card}
                  onSelect={setSelectedCard}
                  variant="dark"
                />
              ))}
            </div>

            <div className="mt-10 rounded-2xl border border-sky-500/40 bg-[#111c3a] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Next Steps
                </p>
                <h3 className="mt-1 text-xl sm:text-2xl font-bold text-white">
                  Let&apos;s Build a Successful Academic Partnership
                </h3>
                <p className="text-lg font-bold italic text-amber-400 mt-0.5">
                  with NavDisha Education
                </p>
              </div>
              <a
                href="#contact"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0f1f4b] font-bold text-sm px-7 py-3.5 transition shrink-0"
              >
                <span>Schedule a Partnership Call</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* Contact & Real Enquiry Form */}
        <section id="contact" className="py-16 sm:py-20 bg-[#f3f7fc]">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10">
            <div className="grid lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Partner With NavDisha
                </p>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0f1f4b]">
                  Start Your School&apos;s Integrated Program
                </h2>
                <p className="text-slate-600 leading-relaxed">
                  Submit your school or enquiry details below. Our academic leadership team will
                  receive an instant email notification and connect with you to arrange a live
                  presentation and demo lectures.
                </p>

                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-sm">
                  <p className="font-bold text-[#0f1f4b]">What happens after you enquire?</p>
                  <ul className="space-y-2 text-slate-600">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>15-minute discovery call with NavDisha partnership lead.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Custom timetable &amp; academic integration plan for your school.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>On-campus parent seminar &amp; student demo lectures.</span>
                    </li>
                  </ul>
                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                    Direct Email:{" "}
                    <a
                      href="mailto:navdishaeducation@gmail.com"
                      className="font-semibold text-blue-700 hover:underline"
                    >
                      navdishaeducation@gmail.com
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <EnquiryForm preselectedTopic={preselectedTopic} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0f1f4b] text-slate-300 py-8 border-t border-slate-800">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm">
          <p>© {new Date().getFullYear()} NavDisha Education. All rights reserved.</p>
          <p className="text-slate-400">
            Integrated School Partnership Program · Grades 6–12 (Foundation, Olympiad, NEET, JEE,
            CET)
          </p>
        </div>
      </footer>

      {/* Clickable Card Detail Modal */}
      <CardDetailModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onEnquire={(topic) => scrollToContact(topic)}
      />
    </div>
  );
}
