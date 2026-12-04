"use client";

import React from "react";
import {
  Bot,
  Braces,
  Cloud,
  Code2,
  Container,
  Cpu,
  Database,
  Flame,
  GitBranch,
  Globe,
  Layers,
  Palette,
  Server,
  Smartphone,
  Terminal,
  Wrench,
} from "lucide-react";
import { findTechMeta } from "../data/techStackDb";

interface TechIconProps {
  name: string;
  size?: number;
  active?: boolean;
}

function renderBrandSvg(id: string, color: string, size: number) {
  switch (id) {
    case "react":
    case "react-native":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill={color} />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke={color} strokeWidth="1.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke={color}
            strokeWidth="1.5"
            transform="rotate(60 12 12)"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke={color}
            strokeWidth="1.5"
            transform="rotate(120 12 12)"
          />
        </svg>
      );
    case "nextjs":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth="1.7" />
          <path d="M8.5 16V8l7.5 9.5M15.5 8v5" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "vuejs":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 5h4.2L12 13.5 16.8 5H21L12 20 3 5z" stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M7.5 5L12 12.6 16.5 5" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case "angular":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3l8 3-1.3 10.2L12 21l-6.7-4.8L4 6l8-3z" stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M9 15l3-7 3 7M10 13h4" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "tailwind":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 10c1-2.5 2.7-3.5 5-3 1.4.3 2.3 1.2 3.2 2 .9.8 1.8 1.5 3.3 1 1-.3 1.8-1 2.5-2-1 2.5-2.7 3.5-5 3-1.4-.3-2.3-1.2-3.2-2-.9-.8-1.8-1.5-3.3-1-1 .3-1.8 1-2.5 2zM3 16c1-2.5 2.7-3.5 5-3 1.4.3 2.3 1.2 3.2 2 .9.8 1.8 1.5 3.3 1 1-.3 1.8-1 2.5-2-1 2.5-2.7 3.5-5 3-1.4-.3-2.3-1.2-3.2-2-.9-.8-1.8-1.5-3.3-1-1 .3-1.8 1-2.5 2z"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "flutter":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M14 3L5 12l2.8 2.8L19.5 3H14zM14 11l-4.5 4.5L14 20h5.5l-4.5-4.5L19.5 11H14z" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case "docker":
      return <Container size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "git":
    case "github":
    case "gitlab":
      return <GitBranch size={size} strokeWidth={1.9} style={{ color }} aria-hidden="true" />;
    case "firebase":
    case "pytorch":
      return <Flame size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "mongodb":
    case "mysql":
    case "postgresql":
    case "sqlite":
    case "redis":
    case "supabase":
    case "sql":
      return <Database size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "aws":
    case "google-cloud":
    case "microsoft-azure":
      return <Cloud size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "linux":
      return <Terminal size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "figma":
    case "sass":
    case "css":
      return <Palette size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "android-dev":
    case "ios-dev":
    case "jetpack-compose":
      return <Smartphone size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "graphql":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" stroke={color} strokeWidth="1.6" />
          <polygon points="12,3 20,16.5 4,16.5" stroke={color} strokeWidth="1.4" />
        </svg>
      );
    case "unity":
    case "unreal-engine":
    case "kubernetes":
    case "solidity":
      return <Layers size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "tensorflow":
    case "scikit-learn":
    case "keras":
    case "opencv":
    case "numpy":
    case "pandas":
    case "matplotlib":
      return <Bot size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "rest-api":
    case "websocket":
    case "html":
    case "svelte":
    case "bootstrap":
      return <Globe size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "nodejs":
    case "expressjs":
    case "django":
    case "flask":
    case "fastapi":
    case "springboot":
    case "laravel":
    case "nestjs":
      return <Server size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "c":
    case "cpp":
    case "csharp":
    case "rust":
    case "go":
      return <Cpu size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "javascript":
    case "typescript":
    case "python":
    case "java":
    case "kotlin":
    case "swift":
    case "dart":
    case "php":
    case "ruby":
    case "r":
      return <Braces size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    case "jenkins":
      return <Wrench size={size} strokeWidth={1.85} style={{ color }} aria-hidden="true" />;
    default:
      return null;
  }
}

export function TechIcon({ name, size = 14, active = false }: TechIconProps) {
  const meta = findTechMeta(name);
  const accent = active ? "#ffffff" : "var(--accent, #7ea4ff)";
  const iconEl = meta ? renderBrandSvg(meta.id, accent, size) : null;

  return (
    <span className={`tech-ic${active ? " active" : ""}`} aria-hidden="true">
      {iconEl || <Code2 size={size} strokeWidth={1.85} style={{ color: accent }} />}
    </span>
  );
}
