"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LoginPortal from "@/sections/auth/LoginPortal";

function LoginContent() {
  const searchParams = useSearchParams();
  const role = searchParams.get("role") || "participant";
  const mode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const authError = searchParams.get("auth_error");

  return <LoginPortal initialRole={role} initialMode={mode} initialError={authError} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#ffffff" }} />}>
      <LoginContent />
    </Suspense>
  );
}
