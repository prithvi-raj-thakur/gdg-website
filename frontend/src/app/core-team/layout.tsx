import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GDG on Campus NSEC – Core Team",
  description: "Verified Core Team workspace and event launchpad for GDG on Campus NSEC",
};

export default function CoreTeamLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <link
        href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600&family=Geist:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      {children}
    </>
  );
}
