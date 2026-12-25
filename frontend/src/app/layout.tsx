import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NavDisha Education – Integrated School Partnership Program",
  description:
    "Empowering Schools. Enriching Students. Bridging school curriculum with Foundation and Olympiad preparation for Grades 5 to 10.",
  keywords: [
    "NavDisha Education",
    "Integrated School Partnership Program",
    "Foundation Class 5 to 10",
    "School Syllabus Foundation Olympiad",
    "Olympiad Preparation",
    "In-school competitive coaching",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="antialiased selection:bg-green-100 selection:text-[#0f1f4b]">
        {children}
      </body>
    </html>
  );
}
