import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GDG on Campus NSEC — Kolkata",
  description:
    "GDG on Campus NSEC, Kolkata: a student-led developer community where curious minds build, learn and grow together.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
