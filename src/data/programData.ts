export interface CardDetail {
  id: string;
  number?: string;
  eyebrow?: string;
  title: string;
  summary: string;
  extendedNote?: string;
  iconName: string;
  accent: "blue" | "green" | "indigo" | "amber" | "red" | "teal";
  details: {
    overview: string;
    keyPoints: string[];
    impact: string;
    ctaLabel?: string;
  };
}

export const CHALLENGES: CardDetail[] = [
  {
    id: "coaching-reliance",
    number: "01",
    title: "Coaching Reliance",
    summary: "Rising dependency on external tuition centers after school hours.",
    extendedNote:
      "Students spend double the time in structured classes, leading to loss of independent thinking.",
    iconName: "Users",
    accent: "red",
    details: {
      overview:
        "When school teaching and competitive coaching are split across two different institutions, students end up sitting through 10–12 hours of passive lectures every day.",
      keyPoints: [
        "Redundant repetition of the same chapters in school and tuition.",
        "Zero bandwidth left for independent problem-solving or curiosity.",
        "Schools lose academic authority as students prioritize external coaching.",
      ],
      impact: "Integrated in-school coaching eliminates the need for external after-school tuitions.",
      ctaLabel: "See Our Integrated Solution",
    },
  },
  {
    id: "time-fatigue",
    number: "02",
    title: "Time Fatigue",
    summary: "Exhausting daily travel leaving zero time for self-study.",
    extendedNote:
      "Constant commuting causes physical burnout and reduces focus during regular school hours.",
    iconName: "Clock",
    accent: "amber",
    details: {
      overview:
        "Students lose 2 to 3+ hours daily commuting between home, school, and coaching centers—often in late-evening traffic.",
      keyPoints: [
        "Physical exhaustion lowers classroom attention and retention.",
        "No time for sports, rest, family, or self-paced revision.",
        "Increased safety concerns for parents during late-evening travel.",
      ],
      impact: "Saves students 3+ hours every single day by delivering coaching inside school hours.",
      ctaLabel: "Explore Time Management Model",
    },
  },
  {
    id: "syllabus-conflict",
    number: "03",
    title: "Syllabus Conflict",
    summary: "Mismatch between school pacing and coaching class topics.",
    extendedNote:
      "Unsynchronized teaching schedules create cognitive confusion and fragmented exam preparation.",
    iconName: "GitCompare",
    accent: "amber",
    details: {
      overview:
        "External coaching centers follow their own calendar without coordinating with school unit tests, practicals, or board exam schedules.",
      keyPoints: [
        "Students juggle two unrelated topics in the same week.",
        "School exams suffer when coaching rushes ahead or lags behind.",
        "Conflicting methods and notation create conceptual confusion.",
      ],
      impact: "One synchronized timetable aligns board mastery with competitive depth seamlessly.",
      ctaLabel: "View 4-Phase Curriculum",
    },
  },
  {
    id: "escalating-costs",
    number: "04",
    title: "Escalating Costs",
    summary: "Exorbitant coaching fees creating intense financial stress.",
    extendedNote:
      "High tuition costs place a heavy burden on families without guaranteeing academic outcomes.",
    iconName: "IndianRupee",
    accent: "indigo",
    details: {
      overview:
        "Traditional coaching institutes charge ₹30,000–₹40,000+ per year for Foundation (and significantly more for 11th–12th) on top of regular school fees.",
      keyPoints: [
        "Heavy financial burden on middle-income families.",
        "Additional hidden costs for transport, study material, and test series.",
        "No accountability or integration with the student's school performance.",
      ],
      impact: "NavDisha delivers superior in-school coaching at ~₹15,000/year—over 50% savings.",
      ctaLabel: "Compare Cost Value",
    },
  },
];

export const SOLUTIONS: CardDetail[] = [
  {
    id: "synchronized-learning",
    number: "01",
    title: "Synchronized Learning",
    summary: "School academics and competitive prep in one single timetable.",
    iconName: "CalendarCheck",
    accent: "blue",
    details: {
      overview:
        "We map our Foundation, Olympiad, NEET, JEE, and CET modules directly onto your school's academic calendar.",
      keyPoints: [
        "Zero duplication between school teachers and NavDisha faculty.",
        "Board fundamentals are taught first, then elevated to competitive application.",
        "Seamless alignment with school unit tests, term exams, and practicals.",
      ],
      impact: "Students master both board exams and competitive tests in one unified routine.",
    },
  },
  {
    id: "expert-faculty",
    number: "02",
    title: "Expert Faculty",
    summary: "Specialist master educators delivering deep conceptual clarity.",
    iconName: "GraduationCap",
    accent: "blue",
    details: {
      overview:
        "NavDisha deploys vetted, experienced subject specialists for Physics, Chemistry, Mathematics, Biology, and Mental Ability directly on your campus.",
      keyPoints: [
        "Trained mentors with proven track records in Olympiad, JEE, NEET, and CET.",
        "Focus on first-principles understanding rather than rote memorization.",
        "Consistent academic quality managed and audited by NavDisha's central team.",
      ],
      impact: "Schools gain tier-1 competitive coaching faculty without recruitment headaches.",
    },
  },
  {
    id: "structured-testing",
    number: "03",
    title: "Structured Testing",
    summary: "National-level benchmarking and micro-performance diagnostics.",
    iconName: "BarChart3",
    accent: "teal",
    details: {
      overview:
        "Regular subjective and objective assessments track every student's conceptual mastery, speed, and accuracy.",
      keyPoints: [
        "Chapter-wise quizzes, cumulative tests, and national-level benchmark series.",
        "Granular topic-level diagnostics to spot weak areas early.",
        "Actionable performance reports shared with school leadership and parents.",
      ],
      impact: "Data-driven interventions ensure no student falls behind.",
    },
  },
  {
    id: "active-mentorship",
    number: "04",
    title: "Active Mentorship",
    summary: "Continuous student engagement and dedicated doubt resolution.",
    iconName: "MessageSquareHeart",
    accent: "indigo",
    details: {
      overview:
        "Beyond lectures, our mentors guide students through study planning, exam temperament, and daily doubt clearing.",
      keyPoints: [
        "Structured daily doubt-solving counters inside school hours.",
        "Periodic motivation and study-technique workshops.",
        "1-on-1 academic counseling during Parent–Teacher Reviews.",
      ],
      impact: "Builds confident, independent learners with lower exam anxiety.",
    },
  },
];

export const OFFERINGS: CardDetail[] = [
  {
    id: "offer-faculty",
    title: "Expert Subject Faculty",
    summary: "Specialized, experienced educators for Physics, Chemistry, Mathematics, and Biology.",
    iconName: "GraduationCap",
    accent: "blue",
    details: {
      overview:
        "Dedicated subject specialists deployed on-campus to handle competitive and foundation modules.",
      keyPoints: [
        "Full coverage of Physics, Chemistry, Mathematics, Biology, and Mental Ability.",
        "Standardized lesson plans and pedagogy across all batches.",
        "Backup faculty support to ensure zero class cancellations.",
      ],
      impact: "Immediate elevation of your school's STEM teaching capability.",
    },
  },
  {
    id: "offer-syllabus",
    title: "Complete Syllabus Coverage",
    summary: "End-to-end mapping for both school core curriculum and advanced foundation concepts.",
    iconName: "BookOpenCheck",
    accent: "blue",
    details: {
      overview:
        "A unified academic planner that bridges CBSE/State Board textbooks with Olympiad, NEET, JEE, and CET syllabi.",
      keyPoints: [
        "Topic-by-topic synchronization with school teachers.",
        "Gradual progression from NCERT/Board basics to higher-order thinking.",
        "Planned revision buffers before school and national exams.",
      ],
      impact: "Higher board averages alongside competitive exam readiness.",
    },
  },
  {
    id: "offer-material",
    title: "Physical Study Material",
    summary: "Comprehensive printed foundation books and structured practice modules delivered to students.",
    iconName: "BookMarked",
    accent: "teal",
    details: {
      overview:
        "Well-researched, grade-specific printed workbooks and concept compendiums distributed directly to enrolled students.",
      keyPoints: [
        "Graded exercises: Level 1 (School/Board), Level 2 (Foundation), Level 3 (Olympiad/JEE/NEET).",
        "Formula handbooks and chapter-summary sheets.",
        "Zero extra procurement hassle for parents or school.",
      ],
      impact: "Everything students need in one structured, high-quality kit.",
    },
  },
  {
    id: "offer-digital",
    title: "Digital Platform Access",
    summary: "24/7 access to question banks, presentation slides, class timetables, and recorded video lectures.",
    iconName: "Laptop",
    accent: "indigo",
    details: {
      overview:
        "A companion digital learning portal that supports revision, absent-day catchup, and extra practice from home.",
      keyPoints: [
        "24/7 access to recorded video lectures and classroom slides.",
        "Extensive chapter-wise question banks with solutions.",
        "Live class timetables and exam schedules for parents and students.",
      ],
      impact: "Continuous learning support beyond classroom hours.",
    },
  },
  {
    id: "offer-testing",
    title: "Robust Testing Series",
    summary: "Regular subjective and objective evaluation series to track conceptual and competitive readiness.",
    iconName: "ClipboardCheck",
    accent: "amber",
    details: {
      overview:
        "A dual-format testing engine combining school-style subjective papers with OMR/CBT competitive mock tests.",
      keyPoints: [
        "Fortnightly and monthly cumulative assessments.",
        "Micro-performance diagnostics highlighting accuracy and time management.",
        "All-network ranking to benchmark students against peers.",
      ],
      impact: "Eliminates exam fear through consistent, measurable practice.",
    },
  },
  {
    id: "offer-olympiad",
    title: "Olympiad & Exam Drive",
    summary: "Active student participation push and mentoring for competitive exams like Olympiads.",
    iconName: "Trophy",
    accent: "green",
    details: {
      overview:
        "Structured encouragement, registration guidance, and targeted prep for national talent exams.",
      keyPoints: [
        "Dedicated prep for NSO, IMO, NTSE, and Dr. Homi Bhabha Balvaidnyanik Exam.",
        "Mock Olympiad papers and previous-year question marathons.",
        "Recognition and felicitation support for top performers.",
      ],
      impact: "Positions your school as a hub for national Olympiad achievers.",
    },
  },
  {
    id: "offer-ops",
    title: "Full Operational & Execution Support",
    summary: "Seamless day-to-day administrative coordination, scheduling management, and complete operational back-end management.",
    iconName: "Settings2",
    accent: "blue",
    details: {
      overview:
        "NavDisha acts as a true turnkey academic partner—handling operations so school leadership stays stress-free.",
      keyPoints: [
        "Timetable integration, attendance tracking, and faculty coordination.",
        "Transparent fee administration and billing documentation.",
        "Scheduled Parent–Teacher Reviews and academic audits.",
      ],
      impact: "Zero operational complexity for school management.",
    },
  },
];

export const FOUNDATION_TRACKS: CardDetail[] = [
  {
    id: "core-stem",
    number: "01",
    title: "Core STEM Subjects",
    summary: "Physics, Chemistry, Math, Biology and Mental Ability.",
    iconName: "FlaskConical",
    accent: "blue",
    details: {
      overview:
        "Strong conceptual grounding across all core science and reasoning disciplines for Classes 6–10.",
      keyPoints: [
        "Physics & Chemistry: Real-world phenomena, numericals, and lab-linked concepts.",
        "Mathematics: Algebra, Geometry, Number Theory, and speed calculation.",
        "Biology: Visual conceptual mastery building towards NEET.",
        "Mental Ability: Logical reasoning, pattern recognition, and analytical puzzles.",
      ],
      impact: "Prepares students effortlessly for both board exams and Classes 11–12 STEM tracks.",
    },
  },
  {
    id: "national-competitions",
    number: "02",
    title: "National Competitions",
    summary: "Dedicated prep for Olympiads and Homi Bhabha Scientist exams.",
    iconName: "Award",
    accent: "teal",
    details: {
      overview:
        "Early exposure to national-level competitive rigor builds confidence and sharp problem-solving habits.",
      keyPoints: [
        "National Olympiad Preparation (NSO, IMO, NSTSE).",
        "Homi Bhabha Balvaidnyanik (Scientist) Exam theory & practical guidance.",
        "Advanced Problem Solving workshops for high-aptitude learners.",
      ],
      impact: "Creates a culture of academic excellence and national recognition at school.",
    },
  },
  {
    id: "benchmark-tests",
    number: "03",
    title: "Benchmark Test Series",
    summary: "Periodic national testing with granular concept diagnostics.",
    iconName: "TrendingUp",
    accent: "indigo",
    details: {
      overview:
        "Scientific assessment framework that measures both conceptual depth and competitive exam temperament.",
      keyPoints: [
        "Periodic National Testing across partner schools.",
        "Granular Concept Diagnostics identifying exact chapter gaps.",
        "Performance Ranking Analysis shared with teachers and parents.",
      ],
      impact: "Turns test scores into clear, actionable improvement plans.",
    },
  },
];

export const SENIOR_TRACKS: CardDetail[] = [
  {
    id: "track-neet",
    eyebrow: "GRADES 11–12 · MEDICAL",
    title: "NEET Integrated",
    summary: "Physics, Chemistry & Biology aligned with Board + NTA NEET pattern.",
    iconName: "Stethoscope",
    accent: "green",
    details: {
      overview:
        "Intensive NCERT-first preparation for aspiring medical students, delivered inside the school timetable.",
      keyPoints: [
        "Line-by-line NCERT Biology mastery with assertion-reasoning drills.",
        "High-yield Physics numericals and Organic/Inorganic Chemistry mechanisms.",
        "Full-length 720-mark NTA pattern mock tests and error analysis.",
      ],
      impact: "Students crack NEET without sacrificing 12th Board scores or burning out in hostels.",
    },
  },
  {
    id: "track-jee",
    eyebrow: "GRADES 11–12 · ENGINEERING",
    title: "JEE (Main & Advanced)",
    summary: "Deep analytical problem-solving in Physics, Chemistry & Mathematics.",
    iconName: "Atom",
    accent: "blue",
    details: {
      overview:
        "Structured multi-level coaching for IIT/NIT aspirants integrated seamlessly with Senior Secondary academics.",
      keyPoints: [
        "Concept-to-application progression for JEE Main & Advanced.",
        "Daily Practice Problems (DPPs) and multi-concept mixed drills.",
        "CBT-mode mock test series with percentile benchmarking.",
      ],
      impact: "Builds analytical mastery right on your school campus.",
    },
  },
  {
    id: "track-cet",
    eyebrow: "GRADES 11–12 · STATE ENTRANCE",
    title: "MHT-CET / State CET",
    summary: "Speed, accuracy, and state-board aligned entrance preparation.",
    iconName: "Gauge",
    accent: "indigo",
    details: {
      overview:
        "Targeted preparation focused on high-scoring state engineering and pharmacy entrance exams.",
      keyPoints: [
        "100% alignment with State Board Class 11 & 12 textbook syllabus.",
        "Time-bound MCQ sprints to maximize attempts per minute.",
        "Previous-year paper banks and chapter-weightage strategy.",
      ],
      impact: "Maximizes top-college admissions for the broadest student base.",
    },
  },
];

export const CURRICULUM_PHASES: CardDetail[] = [
  {
    id: "phase-1",
    eyebrow: "PHASE 01",
    number: "01",
    title: "School Syllabus",
    summary: "Core textbook mastery with complete alignment to school classroom schedules.",
    iconName: "BookOpen",
    accent: "blue",
    details: {
      overview:
        "Every topic starts with 100% clarity on the school's core textbook (NCERT / State Board) so students excel in class.",
      keyPoints: [
        "Synchronized pacing with school academic calendar.",
        "Strong theoretical foundation before advancing to tricks.",
        "Zero conflict with school homework or unit tests.",
      ],
      impact: "Immediate boost in school test confidence.",
    },
  },
  {
    id: "phase-2",
    eyebrow: "PHASE 02",
    number: "02",
    title: "Concept Clarity",
    summary: "Deep practical foundation building conceptual depth and core problem solving.",
    iconName: "Lightbulb",
    accent: "blue",
    details: {
      overview:
        "Faculty bridge the gap between textbook definitions and real analytical thinking.",
      keyPoints: [
        "Visual demonstrations and first-principles derivations.",
        "Guided classroom problem solving from easy to moderate.",
        "Immediate doubt resolution during practice hours.",
      ],
      impact: "Eliminates rote learning and builds lasting STEM intuition.",
    },
  },
  {
    id: "phase-3",
    eyebrow: "PHASE 03",
    number: "03",
    title: "Competitive Prep",
    summary: "Advanced application techniques tailored for Olympiads and competitive exams.",
    iconName: "Trophy",
    accent: "teal",
    details: {
      overview:
        "Once concepts are solid, students tackle Olympiad, NEET, JEE, and CET level multi-concept problems.",
      keyPoints: [
        "Shortcut methods, elimination strategies, and time-saving heuristics.",
        "Graded Level-2 and Level-3 workbook modules.",
        "Exposure to national-level question patterns.",
      ],
      impact: "Turns strong school students into competitive rank-holders.",
    },
  },
  {
    id: "phase-4",
    eyebrow: "PHASE 04",
    number: "04",
    title: "Regular Testing",
    summary: "Real-time ranking analysis and periodic benchmark performance evaluation.",
    iconName: "CheckSquare",
    accent: "indigo",
    details: {
      overview:
        "Continuous feedback loops ensure concepts are retained and exam accuracy improves every month.",
      keyPoints: [
        "Objective + subjective evaluations.",
        "Detailed error analysis (conceptual vs silly mistakes).",
        "Transparent reporting to parents and school principal.",
      ],
      impact: "Consistent, measurable academic growth throughout the year.",
    },
  },
];

export const OPERATIONAL_SUPPORT: CardDetail[] = [
  {
    id: "ops-fee",
    number: "01",
    title: "Fee Administration",
    summary: "Transparent payment processing and complete billing documentation.",
    iconName: "Receipt",
    accent: "blue",
    details: {
      overview:
        "Clean, auditable fee collection and invoicing processes designed for institutional peace of mind.",
      keyPoints: [
        "GST-compliant receipts and transparent ledger tracking.",
        "Flexible installment options for parents if approved by the school.",
        "Automated reconciliation and monthly school share payouts.",
      ],
      impact: "Zero accounting friction for school administrators.",
    },
  },
  {
    id: "ops-ptm",
    number: "02",
    title: "Parent–Teacher Reviews",
    summary: "Periodic progress reporting and transparent performance counseling.",
    iconName: "UsersRound",
    accent: "blue",
    details: {
      overview:
        "NavDisha faculty actively participate in PTMs to present clear, data-backed student progress.",
      keyPoints: [
        "Individual student scorecards and attendance summaries.",
        "Actionable study plans shared directly with parents.",
        "Strengthens parent trust in the school's academic ecosystem.",
      ],
      impact: "High parent satisfaction and transparent communication.",
    },
  },
  {
    id: "ops-engagement",
    number: "03",
    title: "Student Engagement",
    summary: "Active motivation sessions and practical study technique workshops.",
    iconName: "Sparkles",
    accent: "teal",
    details: {
      overview:
        "We keep students inspired and disciplined through regular seminars and interactive workshops.",
      keyPoints: [
        "Goal-setting, time management, and memory technique sessions.",
        "Exam stress-management and confidence-building workshops.",
        "Peer recognition programs and Olympiad felicitation.",
      ],
      impact: "Motivated students who enjoy learning without burnout.",
    },
  },
  {
    id: "ops-doubt",
    number: "04",
    title: "Doubt Resolution Support",
    summary: "Structured daily doubt-solving counters and academic coordination.",
    iconName: "HelpCircle",
    accent: "indigo",
    details: {
      overview:
        "No student goes home with unresolved questions—our faculty stay accessible on campus.",
      keyPoints: [
        "Dedicated daily doubt-clearing slots inside school hours.",
        "1-on-1 attention for shy or struggling learners.",
        "Supplementary digital video solutions for home revision.",
      ],
      impact: "Ensures complete conceptual closure after every chapter.",
    },
  },
];

export const SCHOOL_BENEFITS: CardDetail[] = [
  {
    id: "school-retention",
    number: "01",
    title: "Student Retention",
    summary: "Prevents student migration to external integrated coaching centers.",
    iconName: "ShieldCheck",
    accent: "blue",
    details: {
      overview:
        "Many schools lose bright students after Class 8 or Class 10 to dummy schools and external coaching hubs. NavDisha stops that outflow.",
      keyPoints: [
        "Offers complete competitive prep right inside your campus.",
        "Retains top academic performers through Class 12.",
        "Protects and grows your school's long-term enrolment.",
      ],
      impact: "Keep your best students on your campus from Grade 6 to Grade 12.",
    },
  },
  {
    id: "school-positioning",
    number: "02",
    title: "Academic Positioning",
    summary: "Elevates school reputation as a high-performing academic hub.",
    iconName: "Trophy",
    accent: "blue",
    details: {
      overview:
        "Become the preferred institution in your city for parents seeking both holistic schooling and competitive excellence.",
      keyPoints: [
        "Stronger Olympiad, NEET, JEE, and CET selections.",
        "Differentiates your school from competing local institutions.",
        "Attracts ambitious new admissions every academic year.",
      ],
      impact: "Positions your school brand at the top of the local education market.",
    },
  },
  {
    id: "school-satisfaction",
    number: "03",
    title: "Parent Satisfaction",
    summary: "Delivers unmatched value within the existing campus boundaries.",
    iconName: "ThumbsUp",
    accent: "blue",
    details: {
      overview:
        "Parents save over 50% in coaching fees and eliminate risky late-evening commutes—and they credit your school for it.",
      keyPoints: [
        "Single point of accountability for school and competitive prep.",
        "Regular PTM insights and transparent performance tracking.",
        "Strong word-of-mouth referrals from happy families.",
      ],
      impact: "Builds deep, multi-year community trust.",
    },
  },
  {
    id: "school-results",
    number: "04",
    title: "Better Board Results",
    summary: "Stronger core fundamentals directly boost board exam averages.",
    iconName: "LineChart",
    accent: "blue",
    details: {
      overview:
        "When students understand concepts deeply for competitive exams, their school and board exam scores rise naturally.",
      keyPoints: [
        "Higher distinction and 90%+ rates in Class 10 & 12 Boards.",
        "Subjective answer-writing practice integrated into testing.",
        "Coordinated support for school teachers on challenging topics.",
      ],
      impact: "Measurable improvement in annual board exam results.",
    },
  },
];

export const IMPLEMENTATION_ROADMAP: CardDetail[] = [
  {
    id: "step-planning",
    number: "01",
    title: "Planning",
    summary: "Institutional partnership alignment and program goals.",
    iconName: "ClipboardList",
    accent: "blue",
    details: {
      overview:
        "We begin with a strategic discovery meeting with your school management and principal to tailor the program.",
      keyPoints: [
        "Define target grades (6–10 Foundation and/or 11–12 NEET/JEE/CET).",
        "Finalize batch sizes, fee structure, and school revenue share.",
        "Sign MoU with clear academic KPIs and service-level commitments.",
      ],
      impact: "A customized partnership blueprint ready in 1 week.",
    },
  },
  {
    id: "step-orientation",
    number: "02",
    title: "Orientation",
    summary: "Parent seminar, student enrolment and demo lectures.",
    iconName: "Presentation",
    accent: "blue",
    details: {
      overview:
        "Our academic leaders conduct engaging parent orientations and live demo classes on your campus.",
      keyPoints: [
        "Parent seminar explaining the cost, time, and safety benefits.",
        "Live demo lectures by NavDisha master faculty for students.",
        "Smooth student enrolment and study material distribution.",
      ],
      impact: "High parent buy-in and enthusiastic student sign-ups.",
    },
  },
  {
    id: "step-alignment",
    number: "03",
    title: "Alignment",
    summary: "Timetable integration and syllabus synchronization.",
    iconName: "RefreshCw",
    accent: "blue",
    details: {
      overview:
        "Before day one, our academic coordinators sync calendars with your school's head of department.",
      keyPoints: [
        "Zero-clash timetable integration within regular school hours.",
        "Joint chapter-pacing plan with school subject teachers.",
        "Digital portal onboarding for students, parents, and faculty.",
      ],
      impact: "Seamless operational readiness before classes begin.",
    },
  },
  {
    id: "step-launch",
    number: "04",
    title: "Launch",
    summary: "On-campus faculty deployment and classroom kickoff.",
    iconName: "Rocket",
    accent: "blue",
    details: {
      overview:
        "Vetted NavDisha educators begin delivering high-energy, concept-first classes right in your classrooms.",
      keyPoints: [
        "Printed foundation books and workbooks in every student's hands.",
        "Daily doubt-solving counters active from week one.",
        "Weekly coordinator check-ins with school leadership.",
      ],
      impact: "Smooth, energetic academic kickoff.",
    },
  },
  {
    id: "step-reviews",
    number: "05",
    title: "Reviews",
    summary: "Continuous testing, PTMs and academic audits.",
    iconName: "FileCheck2",
    accent: "blue",
    details: {
      overview:
        "Ongoing quality assurance through data-driven testing, parent-teacher meetings, and leadership reviews.",
      keyPoints: [
        "Monthly performance analytics shared with school management.",
        "Joint Parent–Teacher Reviews with actionable feedback.",
        "Annual academic audit and next-year growth planning.",
      ],
      impact: "Sustained long-term excellence and institutional growth.",
    },
  },
];

export const VISION_PILLARS: CardDetail[] = [
  {
    id: "vision-excellence",
    number: "01",
    title: "Academic Excellence",
    summary:
      "Rigorous curriculum, competitive exam preparation, and high academic standards driving student achievement.",
    iconName: "GraduationCap",
    accent: "blue",
    details: {
      overview:
        "Raising the bar for every student by combining board mastery with national competitive readiness.",
      keyPoints: [
        "Structured STEM & Medical/Engineering pathways from Grade 6 to 12.",
        "Continuous benchmarking and specialist faculty mentorship.",
      ],
      impact: "Consistent top-tier results across Boards, Olympiads, NEET, JEE, and CET.",
    },
  },
  {
    id: "vision-wellbeing",
    number: "02",
    title: "Student Wellbeing",
    summary:
      "Balanced daily schedules, reduced stress levels, and personalized mentorship within campus boundaries.",
    iconName: "HeartHandshake",
    accent: "teal",
    details: {
      overview:
        "Students thrive when they have time to rest, play, think independently, and learn in a safe environment.",
      keyPoints: [
        "Saves 3+ hours daily by eliminating after-school coaching commutes.",
        "Healthy, balanced routine with supportive daily doubt resolution.",
      ],
      impact: "Happier, healthier, more confident students.",
    },
  },
  {
    id: "vision-growth",
    number: "03",
    title: "Sustainable Growth",
    summary:
      "Long-term institutional value, enhanced school brand reputation, and financial viability with zero complexity.",
    iconName: "TrendingUp",
    accent: "amber",
    details: {
      overview:
        "A true win-win partnership that strengthens your school's academic brand and generates predictable institutional revenue.",
      keyPoints: [
        "₹2,000/student fixed school revenue share with turnkey execution.",
        "Higher student retention and stronger new admissions year over year.",
      ],
      impact: "Long-term institutional prosperity without operational burden.",
    },
  },
];
