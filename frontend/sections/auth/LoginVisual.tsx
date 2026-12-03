"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type { RoleType } from "./LoginPortal";

interface LoginVisualProps {
  role: RoleType;
  mode?: "signin" | "signup";
}

const VISUAL_CONFIG: Record<
  RoleType,
  {
    src: string;
    alt: string;
    tag: string;
    quote: string;
    subtext: string;
    chips: string[];
  }
> = {
  participant: {
    src: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
    alt: "GDG on Campus NSEC - Student Developers collaborating at a hackathon",
    tag: "STUDENT DEVELOPER TRACK",
    quote: "“Come curious, leave inspired. Build something you are proud to show.”",
    subtext: "Netaji Subhash Engineering College · Kolkata",
    chips: ["2,400+ Members", "48+ Workshops", "Live Hackathons"],
  },
  "core-team": {
    src: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1200&q=80",
    alt: "GDG on Campus NSEC - Core Team Collaboration",
    tag: "CORE TEAM PORTAL",
    quote: "“Lead technical domains, mentor builders, and organize impactful campus events.”",
    subtext: "Core Team · Requires Admin Verification",
    chips: ["Domain Leads", "Event Operations", "Mentorship"],
  },
  admin: {
    src: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
    alt: "GDG on Campus NSEC - Chapter Admin Console",
    tag: "ADMIN CONSOLE",
    quote: "“Verify core team leads, govern chapter operations, and oversee the community.”",
    subtext: "Authorized Chapter Administrator · NSEC Kolkata",
    chips: ["Core Team Approval", "Chapter Governance", "System Console"],
  },
};

export default function LoginVisual({ role, mode = "signin" }: LoginVisualProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardBadgeRef = useRef<HTMLDivElement>(null);
  const topBadgeRef = useRef<HTMLDivElement>(null);
  const isParticipant = role === "participant";
  const currentConfig = VISUAL_CONFIG[role];

  // Preload images into memory
  useEffect(() => {
    Object.values(VISUAL_CONFIG).forEach((cfg) => {
      const img = new Image();
      img.src = cfg.src;
    });
  }, []);

  // GSAP animation when role or mode switches
  useEffect(() => {
    if (cardBadgeRef.current) {
      gsap.fromTo(
        cardBadgeRef.current.children,
        { y: 16, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 0.5, stagger: 0.06, ease: "power3.out" }
      );
    }
    if (topBadgeRef.current) {
      gsap.fromTo(
        topBadgeRef.current.children,
        { y: -10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: "power2.out" }
      );
    }
  }, [role, mode]);

  return (
    <div
      ref={containerRef}
      className="lg-visual-root"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        backgroundColor: "#04040A",
        borderRadius: "inherit",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "clamp(20px, 3vh, 32px)",
        color: "#ffffff",
        userSelect: "none",
        boxSizing: "border-box",
      }}
    >
      {/* Photo Layers with smooth GSAP / CSS crossfade */}
      {(["participant", "core-team", "admin"] as const).map((r) => {
        const isActive = role === r;
        const cfg = VISUAL_CONFIG[r];
        return (
          <div
            key={r}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              opacity: isActive ? 1 : 0,
              transition: "opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1)",
              zIndex: isActive ? 2 : 1,
              pointerEvents: "none",
            }}
          >
            {/* Real photo image */}
            <img
              src={cfg.src}
              alt={cfg.alt}
              loading="eager"
              decoding="async"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                display: "block",
                transform: isActive ? "scale(1)" : "scale(1.05)",
                transition: "transform 1.4s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            />
            {/* Atmospheric gradient overlay for contrast and sleek glass readability */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(16, 15, 38, 0.35) 0%, rgba(16, 15, 38, 0.08) 40%, rgba(10, 9, 24, 0.82) 100%)",
              }}
            />
          </div>
        );
      })}

      {/* TOP BAR: Frosted Chapter Badge */}
      <div
        ref={topBadgeRef}
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 14px",
            borderRadius: "999px",
            background: "rgba(255, 255, 255, 0.22)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            border: "1px solid rgba(255, 255, 255, 0.35)",
            fontSize: "12px",
            fontWeight: 600,
            letterSpacing: "-0.01em",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
          }}
        >
          {/* Mini 4-color GDG logo */}
          <svg width="22" height="14" viewBox="0 0 64 40" fill="none">
            <g stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round">
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#EA4335" transform="translate(17 11) rotate(-35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#4285F4" transform="translate(17 29) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#34A853" transform="translate(47 11) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#FBBC04" transform="translate(47 29) rotate(-35)" />
            </g>
          </svg>
          <span style={{ color: "#ffffff" }}>GDG on Campus · NSEC</span>
        </div>

        <span
          style={{
            fontSize: "10.5px",
            fontWeight: 700,
            letterSpacing: "0.08em",
            padding: "5px 12px",
            borderRadius: "999px",
            background: isParticipant ? "rgba(66, 133, 244, 0.35)" : "rgba(234, 67, 53, 0.35)",
            border: isParticipant
              ? "1px solid rgba(66, 133, 244, 0.65)"
              : "1px solid rgba(234, 67, 53, 0.65)",
            color: "#ffffff",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            textTransform: "uppercase",
            boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
          }}
        >
          {currentConfig.tag}
        </span>
      </div>

      {/* BOTTOM CARD: Frosted Glass Testimonial & Metric Badges */}
      <div
        ref={cardBadgeRef}
        style={{
          position: "relative",
          zIndex: 10,
          background: "rgba(16, 15, 38, 0.62)",
          backdropFilter: "blur(22px)",
          WebkitBackdropFilter: "blur(22px)",
          border: "1px solid rgba(255, 255, 255, 0.25)",
          borderRadius: "22px",
          padding: "clamp(18px, 2.4vh, 24px)",
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.35)",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: "clamp(13px, 1.6vh, 15px)",
            fontWeight: 500,
            lineHeight: 1.45,
            color: "#ffffff",
            fontStyle: "italic",
          }}
        >
          {currentConfig.quote}
        </p>

        <p
          style={{
            margin: 0,
            fontSize: "11px",
            fontWeight: 600,
            color: "rgba(255, 255, 255, 0.8)",
            letterSpacing: "0.02em",
          }}
        >
          {currentConfig.subtext}
        </p>

        {/* Community Chip Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
            paddingTop: "4px",
          }}
        >
          {currentConfig.chips.map((chip, idx) => (
            <span
              key={idx}
              style={{
                fontSize: "11px",
                fontWeight: 600,
                padding: "3px 10px",
                borderRadius: "999px",
                background: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                transition: "transform 0.2s ease",
              }}
            >
              <span
                style={{
                  width: "5px",
                  height: "5px",
                  borderRadius: "50%",
                  background: idx === 0 ? "#4285F4" : idx === 1 ? "#34A853" : "#FBBC04",
                }}
              />
              {chip}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
