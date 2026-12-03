"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";
import { BlobCard, EmailStep, OtpStep } from "@/components/otp";
import { resendVerificationEmail, verifyParticipantOtp } from "@/lib/auth";
import "@/components/otp/verify-otp.css";

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = (searchParams.get("email") || "").trim();

  const [email, setEmail] = useState(initialEmail);
  const [step, setStep] = useState<"otp" | "email">(initialEmail ? "otp" : "email");

  const stageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tween = gsap.fromTo(
      stage,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.85, ease: "expo.out", clearProps: "opacity,transform" }
    );

    return () => {
      tween.kill();
    };
  }, []);

  const handleVerifyOtp = async (otpCode: string) => {
    await verifyParticipantOtp(email, otpCode);
  };

  const handleResendOtp = async () => {
    const res = await resendVerificationEmail(email);
    return res.message;
  };

  const handleEmailSubmit = async (nextEmail: string) => {
    await resendVerificationEmail(nextEmail);
    setEmail(nextEmail);
    setStep("otp");
  };

  return (
    <div className="otp-page" data-theme="dark">
      <main ref={stageRef} className="otp-stage">
        <BlobCard headerHeight={176}>
          {step === "otp" ? (
            <OtpStep
              key={email}
              email={email}
              initialCooldown={30}
              onVerify={handleVerifyOtp}
              onResend={handleResendOtp}
              onChangeEmail={() => setStep("email")}
              onSuccessComplete={() => router.push("/user")}
            />
          ) : (
            <EmailStep
              initialEmail={email}
              onSubmit={handleEmailSubmit}
              onCancel={email ? () => setStep("otp") : undefined}
            />
          )}
        </BlobCard>
      </main>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#07070b" }} />}>
      <VerifyOtpContent />
    </Suspense>
  );
}
