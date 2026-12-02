"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import LoginVisual from "./LoginVisual";
import SpecularButton from "@/components/SpecularButton";
import "./login.css";

export type RoleType = "participant" | "admin";
export type AuthMode = "signin" | "signup";

interface RoleConfig {
  key: RoleType;
  name: string;
  badge: string;
  titlePrimary: string;
  titleAccent: string;
  subtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  signInText: string;
  signUpText: string;
}

const ROLES: Record<RoleType, RoleConfig> = {
  participant: {
    key: "participant",
    name: "Participant",
    badge: "GDG on Campus NSEC · Student Developer Chapter",
    titlePrimary: "Participant",
    titleAccent: "Hub",
    subtitle: "Sign in to access workshops, hackathons, mentor sessions, and study jams.",
    emailLabel: "Email Address",
    emailPlaceholder: "student@nsec.ac.in or personal email",
    signInText: "Sign In as Participant",
    signUpText: "Join GDG as Participant",
  },
  admin: {
    key: "admin",
    name: "Admin / Core Team",
    badge: "GDG Core Team · Chapter Operations & Console",
    titlePrimary: "Admin",
    titleAccent: "Console",
    subtitle: "Lead console for hackathon evaluation, workshop scheduling, and speaker tracks.",
    emailLabel: "Core Team Email",
    emailPlaceholder: "lead.gdg@nsec.ac.in",
    signInText: "Authorize Admin Session",
    signUpText: "Apply for Core Team",
  },
};

const ROLE_KEYS: RoleType[] = ["participant", "admin"];

interface LoginPortalProps {
  initialRole?: RoleType | "college" | "official" | string;
  initialMode?: AuthMode;
  onClose?: () => void;
}

export default function LoginPortal({
  initialRole = "participant",
  initialMode = "signin",
  onClose,
}: LoginPortalProps) {
  const normalizedInitialRole: RoleType =
    initialRole === "admin" || initialRole === "official" ? "admin" : "participant";

  const [role, setRole] = useState<RoleType>(normalizedInitialRole);
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [department, setDepartment] = useState("CSE");
  const [year, setYear] = useState("1st Year");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  const pageRootRef = useRef<HTMLDivElement>(null);
  const formBoxRef = useRef<HTMLDivElement>(null);
  const currentRole = ROLES[role];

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

  // GSAP micro-transition on role or mode change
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
    setAuthSuccess(null);
    setTimeout(triggerTransition, 10);
  };

  const switchMode = (newMode: AuthMode) => {
    if (newMode === mode) return;
    setMode(newMode);
    setAuthSuccess(null);
    setTimeout(triggerTransition, 10);
  };

  // Initial mount entrance animation and Escape key listener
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

  const getTargetDashboard = () => (role === "admin" ? "/admin" : "/user");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const targetUrl = getTargetDashboard();
    setSubmitting(true);
    setAuthSuccess(
      role === "admin"
        ? "Bypassing auth — entering Admin Console..."
        : `Welcome${name ? `, ${name}` : ""}! Entering Student Dashboard...`
    );
    setTimeout(() => {
      if (onClose) onClose();
      window.location.href = targetUrl;
    }, 300);
  };

  const handleGoogleAuth = () => {
    if (submitting) return;
    const targetUrl = getTargetDashboard();
    setSubmitting(true);
    setAuthSuccess(
      role === "admin"
        ? "Google verified — entering Admin Console..."
        : "Google verified — entering Student Dashboard..."
    );
    setTimeout(() => {
      if (onClose) onClose();
      window.location.href = targetUrl;
    }, 300);
  };

  return (
    <div
      ref={pageRootRef}
      className={`login-page-root mode-${mode} role-${role}`}
      onWheel={(e) => e.stopPropagation()}
    >
      {/* LEFT COLUMN: Strictly NO scroll in Sign In, smooth scroll in Sign Up */}
      <div className="login-left-col" onWheel={(e) => e.stopPropagation()}>
        {/* Top Header Bar */}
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
            {/* Desktop Role Toggle Pills (Participant vs Admin) */}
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

            {/* Modal Close Button */}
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

        {/* Form Main Area (Vertically centered, roomy, responsive) */}
        <main className="login-main-section">
          <div ref={formBoxRef} className="login-form-box">
            {/* Mode Switch Pills (Sign In vs Sign Up) - Formatted IDENTICALLY to Participant / Admin */}
            <div className="login-mode-switch anim-target">
              <button
                type="button"
                className={`login-mode-btn ${mode === "signin" ? "active" : ""}`}
                onClick={() => switchMode("signin")}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`login-mode-btn ${mode === "signup" ? "active" : ""}`}
                onClick={() => switchMode("signup")}
              >
                Sign Up (Join)
              </button>
            </div>

            {/* Title & Badge */}
            <div className="login-badge anim-target">
              <span className="badge-dot" />
              <span>{currentRole.badge}</span>
            </div>

            <h1 className="login-title anim-target">
              {mode === "signin" ? (
                <>
                  Sign In to{" "}
                  <span className={role === "admin" ? "admin-title-accent" : "title-accent"}>
                    {currentRole.titlePrimary}
                  </span>
                </>
              ) : (
                <>
                  Join the{" "}
                  <span className={role === "admin" ? "admin-title-accent" : "title-accent"}>
                    {currentRole.titlePrimary} {currentRole.titleAccent}
                  </span>
                </>
              )}
            </h1>

            <p className="login-subtitle anim-target">
              {mode === "signin"
                ? currentRole.subtitle
                : "Create your student account to register for workshops, join project teams, and get mentored."}
            </p>

            {/* Success Banner */}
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
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span>✓</span>
                <span>{authSuccess}</span>
              </div>
            )}

            {/* Form Fields */}
            <form onSubmit={handleSubmit} noValidate className="login-form-el">
              {/* Full Name only on Sign Up */}
              {mode === "signup" && (
                <div className="login-field anim-target">
                  <label className="field-label" htmlFor="auth-name">
                    Full Name
                  </label>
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
                </div>
              )}

              {/* Email Address */}
              <div className="login-field anim-target">
                <label className="field-label" htmlFor="auth-email">
                  {currentRole.emailLabel}
                </label>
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
              </div>

              {/* Department & Year: Side-by-side on Sign Up */}
              {mode === "signup" && (
                <div className="field-row-2 anim-target">
                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-dept">
                      Department / Branch
                    </label>
                    <div className="input-wrap">
                      <select
                        id="auth-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                      >
                        <option value="CSE">CSE</option>
                        <option value="IT">IT</option>
                        <option value="ECE">ECE</option>
                        <option value="EE">EE</option>
                        <option value="AI & ML">AI & ML</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-year">
                      College Year
                    </label>
                    <div className="input-wrap">
                      <select
                        id="auth-year"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      >
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Password Fields */}
              {mode === "signup" ? (
                <div className="field-row-2 anim-target">
                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-pwd">
                      Password
                    </label>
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
                  </div>

                  <div className="login-field">
                    <label className="field-label" htmlFor="auth-pwd-confirm">
                      Confirm
                    </label>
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
                  </div>
                </div>
              ) : (
                <div className="login-field anim-target">
                  <label className="field-label" htmlFor="auth-pwd-single">
                    Password
                  </label>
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
                </div>
              )}

              {/* Aux Row: Remember me / Code of conduct */}
              <div className="login-aux-row anim-target">
                {mode === "signin" ? (
                  <>
                    <label className="checkbox-wrap">
                      <input
                        type="checkbox"
                        checked={keepSignedIn}
                        onChange={(e) => setKeepSignedIn(e.target.checked)}
                      />
                      <span>Keep me signed in</span>
                    </label>
                    <a
                      href="#forgot"
                      className="forgot-link"
                      onClick={(e) => {
                        e.preventDefault();
                        alert("Password recovery link sent to registered email address.");
                      }}
                    >
                      Forgot password?
                    </a>
                  </>
                ) : (
                  <label className="checkbox-wrap">
                    <input
                      type="checkbox"
                      required
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <span>I agree to the GDG Community Code of Conduct</span>
                  </label>
                )}
              </div>

              {/* SpecularButton Submit Pill - Arrow Shifted Far Right */}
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
                      ? "Authorizing..."
                      : mode === "signin"
                        ? currentRole.signInText
                        : currentRole.signUpText}
                  </span>
                  <span className="submit-arrow-circle">↗</span>
                </SpecularButton>
              </div>

              {/* Divider */}
              <div className="login-divider anim-target">
                <span>or continue with</span>
              </div>

              {/* Sign in with Google Button */}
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

              {/* Mode switch link */}
              <p className="login-register-prompt anim-target">
                {mode === "signin" ? (
                  <>
                    Don&apos;t have an account?{" "}
                    <button type="button" onClick={() => switchMode("signup")}>
                      Sign up for free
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
            </form>
          </div>
        </main>

        {/* Bottom Bar */}
        <footer className="login-bottom-bar">
          <span>© 2026 GDG on Campus NSEC · Developer Community Kolkata</span>
        </footer>
      </div>

      {/* RIGHT COLUMN: Real Image Card with smooth GSAP animations */}
      <div className="login-right-col">
        <div className="login-image-card">
          <LoginVisual role={role} mode={mode} />
        </div>
      </div>
    </div>
  );
}
