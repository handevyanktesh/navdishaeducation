import Link from "next/link";
import type { ReactNode } from "react";

export function AuthCardLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#eef4fb] via-white to-emerald-50/30 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-3">
            <img
              src="/img/logo.jpg"
              alt="NavDisha Education"
              className="h-14 w-auto object-contain rounded-lg"
            />
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-[#0f1f4b]">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          {children}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href="/" className="font-semibold text-[#0f1f4b] hover:text-emerald-700">
            ← Back to NavDisha Education Home
          </Link>
        </p>
      </div>
    </div>
  );
}

export function PortalOpeningSoon() {
  return (
    <AuthCardLayout
      title="NavDisha Learning Portal"
      subtitle="Connected School & Learning Ecosystem"
    >
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-5 text-center space-y-2">
        <p className="text-base font-bold text-[#0f1f4b]">Portal opening soon</p>
        <p className="text-sm text-slate-600">
          Our school portal is currently being configured. Please check back shortly or contact{" "}
          <a
            href="mailto:navdishaeducation@gmail.com"
            className="font-semibold text-blue-700 hover:underline"
          >
            navdishaeducation@gmail.com
          </a>
          .
        </p>
      </div>
    </AuthCardLayout>
  );
}
