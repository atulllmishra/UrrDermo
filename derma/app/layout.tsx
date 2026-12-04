import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UrrDermo — Minimal AI Dermatology & Verified Prescriptions",
  description:
    "Clinical optical face scan, structured symptom & NLP extraction, site-verified SHA-256 dermatology prescriptions, INCI compatibility checker, and progress tracker.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-neutral-900 overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
