import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GDG on Campus NSEC — Kolkata",
  description:
    "GDG on Campus NSEC, Kolkata: a student-led developer community where curious minds build, learn and grow together.",
};

const DASHBOARD_THEME_SCRIPT = `(function(){try{if(/^\\/(user|core-team|admin)(\\/|$)/.test(location.pathname)){var t=localStorage.getItem("gdg-theme");document.documentElement.setAttribute("data-theme",t==="light"?"light":"dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DASHBOARD_THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
