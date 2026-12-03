import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify OTP · GDG on Campus NSEC",
  description: "Verify your 6-digit email OTP to activate your GDG on Campus NSEC participant account.",
};

export default function VerifyOtpLayout({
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
