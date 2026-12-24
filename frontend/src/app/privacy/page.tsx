import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | NavDisha Education",
  description:
    "Privacy Policy for NavDisha Education web portal and Android mobile application (com.navdishaeducation.app).",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#f3f7fc] text-[#0f1f4b] py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to NavDisha Education
          </Link>
          <span className="text-xs font-semibold text-slate-500">
            Effective: December 2026
          </span>
        </div>

        <article className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6">
          <header className="space-y-2 border-b border-slate-200 pb-5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              NavDisha Education
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f1f4b]">
              Privacy Policy
            </h1>
            <p className="text-sm text-slate-600">
              This Privacy Policy applies to the NavDisha Education website (
              <span className="font-medium">https://www.navdishaeducation.com</span>) and the
              NavDisha Education Android mobile application (
              <span className="font-mono text-xs">com.navdishaeducation.app</span>).
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0f1f4b]">1. Information We Collect</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              We collect only the information required to provide school-managed educational access
              for invited students and teachers:
            </p>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5 leading-relaxed">
              <li>
                <strong>Account &amp; Profile Information:</strong> Full name, email address, user
                role (student or teacher), account status, and partner school affiliation.
              </li>
              <li>
                <strong>Educational &amp; Enrolment Data:</strong> Course enrolments, assigned
                subjects, chapters, and scheduled live-class metadata.
              </li>
              <li>
                <strong>Optional Web Profile Details:</strong> Gender, only if voluntarily provided
                during web registration, stored separately with strict access controls.
              </li>
              <li>
                <strong>Partnership Enquiries:</strong> Name, role, school name, city, email, and
                phone number submitted voluntarily through the website enquiry form.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0f1f4b]">
              2. Information We Do Not Collect
            </h2>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1.5 leading-relaxed">
              <li>No third-party advertisements or ad-tracking SDKs.</li>
              <li>No third-party behavioural analytics or cross-app tracking.</li>
              <li>No precise or background device location tracking.</li>
              <li>No in-app payments or payment card collection.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0f1f4b]">
              3. How We Use &amp; Protect Information
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Your information is used strictly to authenticate your account, verify school
              enrolment, and display your assigned courses and live classes. All network traffic is
              encrypted in transit via HTTPS/TLS. On Android, authentication session tokens are
              stored encrypted on the device using Android Keystore-backed secure storage. Database
              access is enforced with PostgreSQL Row Level Security (RLS) so students can access
              only their own enrolments and entitled courses.
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">
              We do <strong>not</strong> sell, rent, or share personal information with third-party
              advertisers or data brokers. Infrastructure providers (Supabase for authentication and
              database hosting, Vercel for web hosting, and Resend for transactional emails) process
              data solely to operate the service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0f1f4b]">
              4. Children&apos;s &amp; Student Privacy
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              NavDisha Education serves partner schools across Grades 5 to 12. Student accounts are
              activated only by school invitation and administrator approval on{" "}
              <span className="font-medium">navdishaeducation.com</span>. The mobile app has no
              public sign-up, no public chat, and no user-generated public content. Students cannot
              view other students&apos; personal details or enrolments.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0f1f4b]">
              5. Account &amp; Data Deletion Requests
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Students, parents/guardians, teachers, or school administrators may request account
              deactivation or permanent deletion of personal data at any time by emailing{" "}
              <a
                href="mailto:navdishaeducation@gmail.com?subject=Data%20Deletion%20Request"
                className="text-blue-700 font-semibold hover:underline"
              >
                navdishaeducation@gmail.com
              </a>{" "}
              from the registered email address (or through the school coordinator) with the subject{" "}
              <strong>Data Deletion Request</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#0f1f4b]">6. Contact Us</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              For any privacy questions or concerns, contact:{" "}
              <a
                href="mailto:navdishaeducation@gmail.com"
                className="text-blue-700 font-semibold hover:underline"
              >
                navdishaeducation@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
