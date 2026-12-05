import React from "react";
import Script from "next/script";
import ClientInit from "@/components/ClientInit";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <link rel="stylesheet" href="/style.css?v=12" />
      <ClientInit />
      {children}
      <Script src="/gdg.js?v=6" strategy="afterInteractive" />
    </>
  );
}
