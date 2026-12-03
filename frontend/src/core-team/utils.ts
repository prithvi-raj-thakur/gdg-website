import type React from "react";
import { CORE_EVENTS_STORAGE_KEY, GRADS, HUES, MONTHS } from "./data";
import type { CoreEvent, EventMode } from "./types";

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
  if (x >= 800) return ["Legendary", "trophy"];
  if (x >= 500) return ["Epic", "rocket"];
  if (x >= 250) return ["Rare", "bolt"];
  return ["Common", "star"];
}

export function todayIso(): string {
  const d = new Date();
  const mm = ("0" + (d.getMonth() + 1)).slice(-2);
  const dd = ("0" + d.getDate()).slice(-2);
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function loadStoredEvents(): CoreEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CORE_EVENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CoreEvent[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredEvents(events: CoreEvent[], onOversize?: () => void): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CORE_EVENTS_STORAGE_KEY, JSON.stringify(events));
  } catch {
    onOversize?.();
    const slim = events.map((x) =>
      x.img && x.img.length > 300000 ? { ...x, img: "" } : x
    );
    try {
      localStorage.setItem(CORE_EVENTS_STORAGE_KEY, JSON.stringify(slim));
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
