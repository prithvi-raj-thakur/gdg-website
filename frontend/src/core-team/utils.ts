import type React from "react";
import type {
  CommunityEventItem,
  CreateCommunityEventPayload,
  EventParticipantItem,
} from "@/lib/auth";
import { CORE_EVENTS_STORAGE_KEY, GRADS, HUES, MONTHS } from "./data";
import type { CoreEvent, EventCategory, EventMode, SpeakerEntry } from "./types";

export function nf(n: number | string): string {
  return Number(n).toLocaleString("en-US");
}

export function uid(): string {
  return "e" + Math.random().toString(36).slice(2, 9);
}

export function hue(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % HUES.length;
  }
  return HUES[h];
}

export function gradVars(i: number): React.CSSProperties {
  const g = GRADS[i % GRADS.length];
  return {
    "--g1": g[0],
    "--g2": g[1],
  } as React.CSSProperties;
}

export function modeIcon(m: EventMode | string): string {
  if (m === "Online") return "video";
  if (m === "Hybrid") return "layers";
  return "pin";
}

export function fmtDate(v: string): string {
  if (!v) return "";
  const p = v.split("-");
  if (p.length < 3) return v;
  return `${MONTHS[Number(p[1]) - 1] || ""} ${Number(p[2])}, ${p[0]}`;
}

export function fmtTime(v: string): string {
  if (!v) return "";
  const p = v.split(":");
  if (p.length < 2) return v;
  const h = Number(p[0]);
  return `${h % 12 || 12}:${p[1]} ${h >= 12 ? "PM" : "AM"}`;
}

export function eventTimestamp(ev: Pick<CoreEvent, "date" | "time">): number {
  return new Date(`${ev.date}T${ev.time || "00:00"}`).getTime();
}

export function eventStatus(ev: Pick<CoreEvent, "date" | "time">): "Past" | "Upcoming" {
  return eventTimestamp(ev) < Date.now() ? "Past" : "Upcoming";
}

export function sortCoreEvents(list: CoreEvent[]): CoreEvent[] {
  return list.slice().sort((a, b) => {
    const pa = eventStatus(a) === "Past";
    const pb = eventStatus(b) === "Past";
    if (pa !== pb) return pa ? 1 : -1;
    return pa ? eventTimestamp(b) - eventTimestamp(a) : eventTimestamp(a) - eventTimestamp(b);
  });
}

export function xpRarity(x: number): [string, string] {
  if (x >= 85) return ["Legendary", "trophy"];
  if (x >= 65) return ["Epic", "rocket"];
  if (x >= 40) return ["Rare", "bolt"];
  return ["Common", "star"];
}

export function formatSpeakersSummary(source: {
  speakers?: SpeakerEntry[];
  spk?: string;
  role?: string;
}): string {
  const cleaned = (source.speakers || [])
    .map((s) => ({
      name: (s.name || "").trim(),
      role: (s.role || "").trim(),
    }))
    .filter((s) => s.name || s.role);

  if (cleaned.length > 0) {
    return cleaned
      .map((s) => {
        if (s.name && s.role) return `${s.name} (${s.role})`;
        return s.name || s.role;
      })
      .join(", ");
  }

  const spk = (source.spk || "").trim();
  const role = (source.role || "").trim();
  if (!spk && !role) return "";
  if (spk && role) return `${spk} · ${role}`;
  return spk || role;
}

export function todayIso(): string {
  const d = new Date();
  const mm = ("0" + (d.getMonth() + 1)).slice(-2);
  const dd = ("0" + d.getDate()).slice(-2);
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function eventsStorageKey(domain?: string | null): string {
  const clean = (domain || "").trim().toLowerCase();
  return clean ? `${CORE_EVENTS_STORAGE_KEY}:${clean}` : CORE_EVENTS_STORAGE_KEY;
}

export function loadStoredEvents(domain?: string | null): CoreEvent[] {
  if (typeof window === "undefined" || !domain?.trim()) return [];
  try {
    const raw = localStorage.getItem(eventsStorageKey(domain));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CoreEvent[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredEvents(
  events: CoreEvent[],
  onOversize?: () => void,
  domain?: string | null
): void {
  if (typeof window === "undefined" || !domain?.trim()) return;
  const key = eventsStorageKey(domain);
  try {
    localStorage.setItem(key, JSON.stringify(events));
  } catch {
    onOversize?.();
    const slim = events.map((x) =>
      x.img && x.img.length > 300000 ? { ...x, img: "" } : x
    );
    try {
      localStorage.setItem(key, JSON.stringify(slim));
    } catch {
      // ignore if still above quota
    }
  }
}

export function downscaleImageFile(
  file: File,
  onSuccess: (dataUrl: string) => void,
  onInvalid: () => void
): void {
  if (!file || !/^image\//.test(file.type)) {
    onInvalid();
    return;
  }
  const rd = new FileReader();
  rd.onload = () => {
    const im = new Image();
    im.onload = () => {
      const max = 900;
      const s = Math.min(1, max / im.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(im.width * s);
      canvas.height = Math.round(im.height * s);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
      onSuccess(canvas.toDataURL("image/jpeg", 0.8));
    };
    im.src = String(rd.result || "");
  };
  rd.readAsDataURL(file);
}

const CATEGORY_MAP: Record<string, EventCategory> = {
  hackathon: "Hackathon",
  hackathons: "Hackathon",
  seminar: "Seminar",
  seminars: "Seminar",
  workshop: "Workshop",
  workshops: "Workshop",
  challenge: "Challenges",
  challenges: "Challenges",
};

export function normalizeEventCategory(value?: string | null): EventCategory {
  if (!value) return "Workshop";
  const key = value.trim().toLowerCase();
  return CATEGORY_MAP[key] || "Workshop";
}

function normalizeEventMode(value?: string | null): EventMode {
  const key = (value || "").trim().toLowerCase();
  if (key === "online") return "Online";
  if (key === "hybrid") return "Hybrid";
  return "Offline";
}

export function coreEventToPayload(ev: CoreEvent): CreateCommunityEventPayload {
  const localDate = ev.date
    ? new Date(`${ev.date}T${ev.time || "00:00"}`)
    : new Date();
  const eventDate = Number.isNaN(localDate.getTime())
    ? new Date().toISOString()
    : localDate.toISOString();

  const cleanedSpeakers = (ev.speakers ?? [])
    .map((s) => ({ name: s.name.trim(), role: s.role.trim() }))
    .filter((s) => s.name || s.role);

  return {
    title: ev.name.trim(),
    description: ev.desc.trim(),
    category: normalizeEventCategory(ev.category),
    eventDate,
    eventTime: ev.time || undefined,
    duration: ev.dur || undefined,
    eventMode: ev.mode,
    location: ev.venue.trim(),
    coverImage: ev.img || undefined,
    googleFormUrl: ev.googleFormUrl?.trim() || undefined,
    registrationDeadline: ev.registrationDeadline?.trim()
      ? new Date(`${ev.registrationDeadline.trim()}T23:59:59`).toISOString()
      : undefined,
    participantLimit:
      ev.participantLimit && ev.participantLimit > 0
        ? Math.floor(ev.participantLimit)
        : undefined,
    keyPoints: ev.points.filter((p) => p.trim().length > 0),
    speakers: cleanedSpeakers,
    xpReward: Number(ev.xp),
  };
}

export function apiEventToCoreEvent(item: CommunityEventItem): CoreEvent {
  const d = new Date(item.eventDate);
  const valid = !Number.isNaN(d.getTime());
  const dateStr = valid
    ? `${d.getFullYear()}-${("0" + (d.getMonth() + 1)).slice(-2)}-${("0" + d.getDate()).slice(-2)}`
    : todayIso();
  const derivedTime = valid
    ? `${("0" + d.getHours()).slice(-2)}:${("0" + d.getMinutes()).slice(-2)}`
    : "10:00";

  const speakers: SpeakerEntry[] = (item.speakers ?? []).map((s) => ({
    name: (s.name || "").trim(),
    role: (s.role || "").trim(),
  }));

  const deadlineDt = item.registrationDeadline
    ? new Date(item.registrationDeadline)
    : null;
  const deadlineStr =
    deadlineDt && !Number.isNaN(deadlineDt.getTime())
      ? `${deadlineDt.getFullYear()}-${("0" + (deadlineDt.getMonth() + 1)).slice(-2)}-${("0" + deadlineDt.getDate()).slice(-2)}`
      : undefined;

  return {
    id: item.id,
    img: item.coverImage || "",
    name: item.title,
    category: normalizeEventCategory(item.category),
    desc: item.description || "",
    googleFormUrl: item.googleFormUrl || undefined,
    registrationDeadline: deadlineStr,
    participantLimit:
      typeof item.participantLimit === "number" && item.participantLimit > 0
        ? item.participantLimit
        : undefined,
    registeredCount: item.registeredCount ?? 0,
    attendedCount: item.eventAttendedCount ?? 0,
    registrationClosed: Boolean(item.registrationClosed),
    date: dateStr,
    time: item.eventTime || derivedTime,
    dur: item.duration || "1 hour",
    mode: normalizeEventMode(item.eventMode),
    venue: item.location || "",
    points: Array.isArray(item.keyPoints) ? item.keyPoints : [],
    speakers,
    announcements: Array.isArray(item.announcements) ? item.announcements : [],
    spk: speakers.map((s) => s.name).filter(Boolean).join(", "),
    role: speakers.map((s) => s.role).filter(Boolean).join(", "),
    xp: item.xpReward ?? 50,
    coreTeamDomain: item.coreTeamDomain || undefined,
  };
}

export function formatRegistrationDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatRegistrationTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportParticipantsToExcelCsv(
  eventName: string,
  participants: EventParticipantItem[]
): void {
  const headers = [
    "Serial No.",
    "Name",
    "Department",
    "Year",
    "GitHub",
    "LinkedIn",
    "Registration Date",
    "Registration Time",
  ];
  const rows = participants.map((p) => [
    p.serialNo,
    p.fullName,
    p.department || "",
    p.collegeYear || "",
    p.githubUrl || (p.githubUsername ? `https://github.com/${p.githubUsername}` : ""),
    p.linkedinUrl || "",
    formatRegistrationDate(p.registeredAt),
    formatRegistrationTime(p.registeredAt),
  ]);

  const csvContent =
    "\uFEFF" +
    [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const slug =
    eventName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "event";
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}-participants.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
