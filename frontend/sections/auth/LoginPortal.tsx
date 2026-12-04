"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import LoginVisual from "./LoginVisual";
import SpecularButton from "@/components/SpecularButton";
import BorderGlow from "@/components/BorderGlow";
import { LiquidSelect } from "@/components/LiquidSelect";
import {
  AuthApiError,
  getGoogleParticipantAuthUrl,
  loginAdmin,
  loginCoreTeam,
  loginParticipant,
  registerCoreTeam,
  registerParticipant,
  resendVerificationEmail,
} from "@/lib/auth";
import "./login.css";

const AUTH_FIELD_GLOW_PROPS = {
  theme: "light" as const,
  className: "input-wrap-glow",
  backgroundColor: "#f2f1fa",
  borderColor: "#d4d3ee",
  borderRadius: 13,
  glowRadius: 22,
  glowIntensity: 0.72,
  fillOpacity: 0.24,
  edgeSensitivity: 8,
  coneSpread: 34,
  boxShadow: "0 1px 3px rgba(16, 15, 38, 0.03)",
} as const;

export type RoleType = "participant" | "core-team" | "admin";
export type AuthMode = "signin" | "signup";

interface RoleConfig {
  key: RoleType;
  name: string;
  badge: string;
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  signupSubtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  signInText: string;
  signUpText: string;
}

const CORE_TEAM_DOMAINS = [
  "Web Development",
  "AI / ML",
  "Social and Creative Media",
  "Competitive Programming",
  "Cyber Security",
  "Blockchain",
  "PR and Outreach",
  "Cloud",
  "Open Source",
  "Lead Organizers",
];

const ROLES: Record<RoleType, RoleConfig> = {
  participant: {
    key: "participant",
    name: "Participant",
    badge: "GDG on Campus NSEC · Student Developer Chapter",
    titlePrimary: "Participant",
    titleAccent: "Hub",
    subtitle: "Sign in to access workshops, hackathons, mentor sessions, and study jams.",
    signupSubtitle: "Create your student account to register for workshops, join project teams, and get mentored.",
    emailLabel: "Email Address",
    emailPlaceholder: "student@nsec.ac.in or personal email",
    signInText: "Sign In as Participant",
    signUpText: "Join GDG as Participant",
  },
  "core-team": {
    key: "core-team",
    name: "Core Team",
    badge: "GDG Core Team · Domain Leads & Coordinators",
    titlePrimary: "Core Team",
    titleAccent: "Portal",
    subtitle: "Sign in after your Core Team request has been verified by an Admin.",
    signupSubtitle: "Apply as a Core Team member with your domain. Admin approval is required before access.",
    emailLabel: "Core Team Email",
    emailPlaceholder: "member@nsec.ac.in",
    signInText: "Sign In to Core Team",
    signUpText: "Register as Core Team",
  },
  admin: {
    key: "admin",
    name: "Admin",
    badge: "GDG Admin · Chapter Governance & Verification",
    titlePrimary: "Admin",
    titleAccent: "Console",
    subtitle: "Authorized Admin sign-in to manage chapter operations and verify Core Team requests.",
    signupSubtitle: "",
    emailLabel: "Admin Email",
    emailPlaceholder: "admin@gdgnsec.org",
    signInText: "Sign In as Admin",
    signUpText: "",
  },
};

const ROLE_KEYS: RoleType[] = ["participant", "core-team", "admin"];

interface LoginPortalProps {
  initialRole?: RoleType | "college" | "official" | string;
  initialMode?: AuthMode;
  initialError?: string | null;
  onClose?: () => void;
}

export default function LoginPortal({
  initialRole = "participant",
  initialMode = "signin",
  initialError = null,
  onClose,
}: LoginPortalProps) {
  const normalizedInitialRole: RoleType =
    initialRole === "admin" || initialRole === "official"
      ? "admin"
      : initialRole === "core-team" || initialRole === "coreteam"
        ? "core-team"
        : "participant";

  const [role, setRole] = useState<RoleType>(normalizedInitialRole);
  const [mode, setMode] = useState<AuthMode>(
    normalizedInitialRole === "admin" ? "signin" : initialMode
  );

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [department, setDepartment] = useState("CSE");
  const [year, setYear] = useState("1st Year");
  const [coreDomain, setCoreDomain] = useState(CORE_TEAM_DOMAINS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(initialError);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  const pageRootRef = useRef<HTMLDivElement>(null);
  const formBoxRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const currentRole = ROLES[role];
  const effectiveMode: AuthMode = role === "admin" ? "signin" : mode;
  const allowSignup = role !== "admin";
  const showGoogleAuth = role === "participant";

  // Lock website/body scroll completely while auth portal is open
  useEffect(() => {
    const origBodyOverflow = document.body.style.overflow;
    const origHtmlOverflow = document.documentElement.style.overflow;
    const origBodyOverscroll = document.body.style.overscrollBehavior;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = origBodyOverflow;
      document.documentElement.style.overflow = origHtmlOverflow;
      document.body.style.overscrollBehavior = origBodyOverscroll;
    };
  }, []);

  const triggerTransition = () => {
    if (formBoxRef.current) {
      const animEls = formBoxRef.current.querySelectorAll(".anim-target");
      if (animEls.length) {
        gsap.fromTo(
          animEls,
          { y: 12, opacity: 0, scale: 0.98 },
          { y: 0, opacity: 1, scale: 1, duration: 0.38, stagger: 0.03, ease: "power3.out" }
        );
      }
    }
  };

  const switchRole = (newRole: RoleType) => {
    if (newRole === role) return;
    setRole(newRole);
    if (newRole === "admin") {
      setMode("signin");
    }
    setAuthSuccess(null);
    setAuthError(null);
    setVerificationEmail(null);
    setTimeout(triggerTransition, 10);
  };

  const switchMode = (newMode: AuthMode) => {
    if (!allowSignup && newMode === "signup") return;
    if (newMode === mode) return;
    setMode(newMode);
    setAuthSuccess(null);
    setAuthError(null);
    setVerificationEmail(null);
    setTimeout(triggerTransition, 10);
  };

  useEffect(() => {
    if (formBoxRef.current) {
      const animEls = formBoxRef.current.querySelectorAll(".anim-target");
      if (animEls.length) {
        gsap.fromTo(
          animEls,
          { y: 20, opacity: 0, scale: 0.97 },
          { y: 0, opacity: 1, scale: 1, duration: 0.5, stagger: 0.04, ease: "power3.out", delay: 0.05 }
        );
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleResendVerification = async () => {
    const targetEmail = (verificationEmail || email).trim();
    if (!targetEmail || resending) return;
    setResending(true);
    setAuthError(null);
    try {
      const res = await resendVerificationEmail(targetEmail);
      setAuthSuccess(res.message);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Failed to resend verification email."
      );
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setAuthError(null);
    setAuthSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setAuthError("Please enter your email address.");
      return;
    }

    // 1. ADMIN SIGN IN ONLY
    if (role === "admin") {
      if (!password) {
        setAuthError("Please enter your Admin password.");
        return;
      }
      setSubmitting(true);
      try {
        await loginAdmin({
          email: trimmedEmail,
          password,
          keepSignedIn,
        });
        setAuthSuccess("Admin verified! Entering Admin Console...");
        setTimeout(() => {
          if (onClose) onClose();
          router.push("/admin");
        }, 250);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : "Invalid Admin credentials."
        );
        setSubmitting(false);
      }
      return;
    }

    // 2. CORE TEAM SIGN UP (Name, Domain, Email, Password — no email OTP, Admin approval needed)
    if (role === "core-team" && effectiveMode === "signup") {
      if (!name.trim()) {
        setAuthError("Please enter your full name.");
        return;
      }
      if (!coreDomain.trim()) {
        setAuthError("Please select your Core Team domain.");
        return;
      }
      if (password.length < 8) {
        setAuthError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setAuthError("Passwords do not match.");
        return;
      }

      setSubmitting(true);
      try {
        await registerCoreTeam({
          fullName: name.trim(),
          domain: coreDomain.trim(),
          email: trimmedEmail,
          password,
        });
        setPassword("");
        setConfirmPassword("");
        if (onClose) onClose();
        router.push("/core-team");
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : "Core Team registration failed."
        );
        setSubmitting(false);
      }
      return;
    }

    // 3. CORE TEAM SIGN IN
    if (role === "core-team") {
      if (!password) {
        setAuthError("Please enter your password.");
        return;
      }
      setSubmitting(true);
      try {
        await loginCoreTeam({
          email: trimmedEmail,
          password,
          keepSignedIn,
        });
        setTimeout(() => {
          if (onClose) onClose();
          router.push("/core-team");
        }, 200);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : "Unable to sign in to Core Team."
        );
        setSubmitting(false);
      }
      return;
    }

    // 4. PARTICIPANT SIGN UP
    if (effectiveMode === "signup") {
      if (!name.trim()) {
        setAuthError("Please enter your full name.");
        return;
      }
      if (password.length < 8) {
        setAuthError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setAuthError("Passwords do not match.");
        return;
      }
      if (!agreeTerms) {
        setAuthError("Please agree to the GDG Community Code of Conduct.");
        return;
      }

      setSubmitting(true);
      try {
        const res = await registerParticipant({
          fullName: name.trim(),
          email: trimmedEmail,
          department,
          collegeYear: year,
          password,
          agreedCodeOfConduct: agreeTerms,
        });
        const registeredEmail = res.user?.email || trimmedEmail;
        setAuthSuccess(res.message);
        setPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          if (onClose) onClose();
          router.push(`/verify-otp?email=${encodeURIComponent(registeredEmail)}`);
        }, 350);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : "Registration failed. Please try again."
        );
        setSubmitting(false);
      }
      return;
    }

    // 5. PARTICIPANT SIGN IN
    if (!password) {
      setAuthError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await loginParticipant({
        email: trimmedEmail,
        password,
        keepSignedIn,
      });
      setAuthSuccess("Welcome back! Entering Participant Dashboard...");
      setTimeout(() => {
        if (onClose) onClose();
        router.push("/user");
      }, 250);
    } catch (err) {
      if (err instanceof AuthApiError && err.code === "EMAIL_NOT_VERIFIED") {
        setVerificationEmail(trimmedEmail);
      }
      setAuthError(
        err instanceof Error ? err.message : "Invalid email or password."
      );
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = () => {
    if (submitting || role !== "participant") return;
    setAuthError(null);
    setSubmitting(true);
    window.location.href = getGoogleParticipantAuthUrl();
  };

  return (
    <div
      ref={pageRootRef}
      className={`login-page-root mode-${effectiveMode} role-${role}`}
      onWheel={(e) => e.stopPropagation()}
    >
      <div className="login-left-col" onWheel={(e) => e.stopPropagation()}>
        <header className="login-header-bar">
          <Link href="/" className="login-logo-link" title="GDG on Campus NSEC Kolkata">
            <svg width="28" height="18" viewBox="0 0 64 40" fill="none" aria-hidden="true">
              <g stroke="#100f26" strokeWidth="2.2" strokeLinejoin="round">
                <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#EA4335" transform="translate(17 11) rotate(-35)" />
                <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#4285F4" transform="translate(17 29) rotate(35)" />
                <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#34A853" transform="translate(47 11) rotate(35)" />
                <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#FBBC04" transform="translate(47 29) rotate(-35)" />
              </g>
            </svg>
            <span>GDG NSEC</span>
          </Link>

          <div className="login-header-actions">
            <div className="login-role-pills">
              {ROLE_KEYS.map((k) => {
                const isActive = k === role;
                return (
                  <button
                    key={k}
                    type="button"
                    className={`login-role-tab ${isActive ? "active" : ""}`}
                    onClick={() => switchRole(k)}
                  >
                    {ROLES[k].name}
                  </button>
                );
              })}
            </div>

            {onClose && (
              <button
                type="button"
                className="login-close-btn"
                onClick={onClose}
                aria-label="Close auth dialog"
                title="Close"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            )}
          </div>
        </header>

        <main className="login-main-section">
          <div ref={formBoxRef} className="login-form-box">
            {allowSignup && (
              <div className="login-mode-switch anim-target">
                <button
                  type="button"
                  className={`login-mode-btn ${effectiveMode === "signin" ? "active" : ""}`}
                  onClick={() => switchMode("signin")}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`login-mode-btn ${effectiveMode === "signup" ? "active" : ""}`}
                  onClick={() => switchMode("signup")}
                >
                  Sign Up (Join)
                </button>
              </div>
            )}

            <div className="login-badge anim-target">
              <span className="badge-dot" />
              <span>{currentRole.badge}</span>
            </div>

            <h1 className="login-title anim-target">
              {effectiveMode === "signin" ? (
                <>
                  Sign In to{" "}
                  <span className={role === "admin" ? "admin-title-accent" : "title-accent"}>
                    {currentRole.titlePrimary}
                  </span>
                </>
              ) : (
                <>
                  Join the{" "}
                  <span className="title-accent">
                    {currentRole.titlePrimary} {currentRole.titleAccent}
                  </span>
                </>
              )}
            </h1>

            <p className="login-subtitle anim-target">
              {effectiveMode === "signin" ? currentRole.subtitle : currentRole.signupSubtitle}
            </p>

            {authSuccess && (
              <div
                className="anim-target"
                style={{
                  padding: "12px 16px",
                  borderRadius: "12px",
                  background: "#e6f4ea",
                  border: "1px solid #34a853",
                  color: "#137333",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>✓</span>
                  <span>{authSuccess}</span>
                </div>
                {verificationEmail && (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resending}
                      style={{
                        background: "#ffffff",
                        color: "#137333",
                        border: "1px solid #34a853",
                        borderRadius: "999px",
                        padding: "5px 12px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: resending ? "not-allowed" : "pointer",
                      }}
                    >
                      {resending ? "Resending..." : "Resend verification email"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {authError && (
              <div
                className="anim-target"
                role="alert"
                style={{
                  padding: "12px 16px",
                  borderRadius: "12px",
                  background: "#fce8e6",
                  border: "1px solid #ea4335",
                  color: "#a50e0e",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <span>{authError}</span>
                {verificationEmail && (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => {
                        if (onClose) onClose();
                        router.push(`/verify-otp?email=${encodeURIComponent(verificationEmail)}`);
                      }}
                      style={{
                        background: "#100f26",
                        color: "#ffffff",
                        border: "1px solid #100f26",
                        borderRadius: "999px",
                        padding: "5px 12px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Enter OTP →
                    </button>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resending}
                      style={{
                        background: "#ffffff",
                        color: "#a50e0e",
                        border: "1px solid #ea4335",
                        borderRadius: "999px",
                        padding: "5px 12px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: resending ? "not-allowed" : "pointer",
                      }}
                    >
                      {resending ? "Resending..." : "Resend OTP"}
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="login-form-el">
              {effectiveMode === "signup" && (
                <div className="login-field anim-target">
                  <label className="field-label" htmlFor="auth-name">
                    Full Name
                  </label>
                  <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                    <div className="input-wrap">
                      <input
                        id="auth-name"
                        type="text"
                        required
                        placeholder="e.g. Priyanshu Sharma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                  </BorderGlow>
                </div>
              )}

              {role === "core-team" && effectiveMode === "signup" && (
                <div className="login-field anim-target">
                  <label className="field-label" htmlFor="auth-domain">
                    Core Team Domain
                  </label>
                  <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                    <div className="input-wrap">
                      <LiquidSelect
                        id="auth-domain"
                        light
                        value={coreDomain}
                        options={CORE_TEAM_DOMAINS.map((d) => ({ value: d, label: d }))}
                        onChange={setCoreDomain}
                        triggerStyle={{ padding: "10px 14px" }}
                      />
                    </div>
                  </BorderGlow>
                </div>
              )}

              <div className="login-field anim-target">
                <label className="field-label" htmlFor="auth-email">
                  {currentRole.emailLabel}
                </label>
                <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                  <div className="input-wrap">
                    <input
                      id="auth-email"
                      type="email"
                      required
                      placeholder={currentRole.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </BorderGlow>
              </div>

              {role === "participant" && effectiveMode === "signup" && (
                <div className="field-row-2 anim-target">
                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-dept">
                      Department / Branch
                    </label>
                    <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                      <div className="input-wrap">
                        <LiquidSelect
                          id="auth-dept"
                          light
                          value={department}
                          options={[
                            { value: "CSE", label: "CSE" },
                            { value: "IT", label: "IT" },
                            { value: "ECE", label: "ECE" },
                            { value: "EE", label: "EE" },
                            { value: "AI & ML", label: "AI & ML" },
                            { value: "Other", label: "Other" },
                          ]}
                          onChange={setDepartment}
                          triggerStyle={{ padding: "10px 14px" }}
                        />
                      </div>
                    </BorderGlow>
                  </div>

                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-year">
                      College Year
                    </label>
                    <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                      <div className="input-wrap">
                        <LiquidSelect
                          id="auth-year"
                          light
                          value={year}
                          options={[
                            { value: "1st Year", label: "1st Year" },
                            { value: "2nd Year", label: "2nd Year" },
                            { value: "3rd Year", label: "3rd Year" },
                            { value: "4th Year", label: "4th Year" },
                          ]}
                          onChange={setYear}
                          triggerStyle={{ padding: "10px 14px" }}
                        />
                      </div>
                    </BorderGlow>
                  </div>
                </div>
              )}

              {effectiveMode === "signup" ? (
                <div className="field-row-2 anim-target">
                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-pwd">
                      Password
                    </label>
                    <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                      <div className="input-wrap">
                        <input
                          id="auth-pwd"
                          type={showPassword ? "text" : "password"}
                          required
                          placeholder="Min. 8 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="password-toggle-btn"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                              <line x1="1" y1="1" x2="23" y2="23"></line>
                            </svg>
                          ) : (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                              <circle cx="12" cy="12" r="3"></circle>
                            </svg>
                          )}
                        </button>
                      </div>
                    </BorderGlow>
                  </div>

                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-pwd-confirm">
                      Confirm
                    </label>
                    <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                      <div className="input-wrap">
                        <input
                          id="auth-pwd-confirm"
                          type={showPassword ? "text" : "password"}
                          required
                          placeholder="Re-enter password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                      </div>
                    </BorderGlow>
                  </div>
                </div>
              ) : (
                <div className="login-field anim-target">
                  <label className="field-label" htmlFor="auth-pwd-single">
                    Password
                  </label>
                  <BorderGlow {...AUTH_FIELD_GLOW_PROPS}>
                    <div className="input-wrap">
                      <input
                        id="auth-pwd-single"
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                            <line x1="1" y1="1" x2="23" y2="23"></line>
                          </svg>
                        ) : (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                        )}
                      </button>
                    </div>
                  </BorderGlow>
                </div>
              )}

              <div className="login-aux-row anim-target">
                {effectiveMode === "signin" ? (
                  <>
                    <label className="checkbox-wrap">
                      <input
                        type="checkbox"
                        checked={keepSignedIn}
                        onChange={(e) => setKeepSignedIn(e.target.checked)}
                      />
                      <span>Keep me signed in</span>
                    </label>
                    <span style={{ fontSize: "12px", color: "#8b88a8" }}>
                      {role === "core-team"
                        ? "Admin verification required"
                        : role === "admin"
                          ? "Admin access only"
                          : "Email verified? Sign in directly"}
                    </span>
                  </>
                ) : role === "participant" ? (
                  <label className="checkbox-wrap">
                    <input
                      type="checkbox"
                      required
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <span>I agree to the GDG Community Code of Conduct</span>
                  </label>
                ) : (
                  <span style={{ fontSize: "12px", color: "#746fb9", fontWeight: 500 }}>
                    No email OTP needed — Admin approval unlocks access.
                  </span>
                )}
              </div>

              <div className="login-specular-wrap anim-target">
                <SpecularButton
                  type="submit"
                  size="lg"
                  radius={999}
                  tint="#100f26"
                  tintOpacity={1}
                  textColor="#ffffff"
                  disabled={submitting}
                >
                  <span className="submit-label-text">
                    {submitting
                      ? effectiveMode === "signin"
                        ? "Signing In..."
                        : "Submitting..."
                      : effectiveMode === "signin"
                        ? currentRole.signInText
                        : currentRole.signUpText}
                  </span>
                  <span className="submit-arrow-circle">↗</span>
                </SpecularButton>
              </div>

              {showGoogleAuth && (
                <>
                  <div className="login-divider anim-target">
                    <span>or continue with</span>
                  </div>

                  <button
                    type="button"
                    className="login-google-btn anim-target"
                    onClick={handleGoogleAuth}
                    disabled={submitting}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </>
              )}

              {allowSignup && (
                <p className="login-register-prompt anim-target">
                  {effectiveMode === "signin" ? (
                    <>
                      Don&apos;t have an account?{" "}
                      <button type="button" onClick={() => switchMode("signup")}>
                        {role === "core-team" ? "Register for Core Team" : "Sign up for free"}
                      </button>
                    </>
                  ) : (
                    <>
                      Already registered?{" "}
                      <button type="button" onClick={() => switchMode("signin")}>
                        Sign in to account
                      </button>
                    </>
                  )}
                </p>
              )}
            </form>
          </div>
        </main>

        <footer className="login-bottom-bar">
          <span>© 2026 GDG on Campus NSEC · Developer Community Kolkata</span>
        </footer>
      </div>

      <div className="login-right-col">
        <div className="login-image-card">
          <LoginVisual role={role} mode={effectiveMode} />
        </div>
      </div>
    </div>
  );
}
