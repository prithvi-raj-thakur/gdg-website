import type React from "react";
import { GRAD, HUES } from "./data";

export function nf(n: number): string {
  return n.toLocaleString("en-US");
}

export function kf(v: number): string {
  return v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, "") + "K" : String(Math.round(v));
}

export function uid(): string {
  return "x" + Math.random().toString(36).slice(2, 8);
}

export function hue(s: string): (typeof HUES)[number] {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 5;
  return HUES[h];
}

export function gradStyle(i: number): React.CSSProperties {
  const g = GRAD[i % GRAD.length];
  return { "--g1": g[0], "--g2": g[1] } as React.CSSProperties;
}

export function pdate(s: string): number {
  return Date.parse(s.replace(",", "")) || 0;
}

export function fmtDate(v: string): string {
  if (!v) return "";
  const p = v.split("-");
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return M[+p[1] - 1] + " " + +p[2] + ", " + p[0];
}

export function fmtTime(v: string): string {
  if (!v) return "12:00 PM";
  const p = v.split(":");
  const h = +p[0];
  return (h % 12 || 12) + ":" + p[1] + " " + (h >= 12 ? "PM" : "AM");
}

export function csvRows(rows: Array<Array<string | number>>): string {
  return rows
    .map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(","))
    .join("\n");
}

export function downloadFile(name: string, text: string, type = "text/csv"): void {
  const b = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 600);
}

export function certPNG(title: string, date: string): void {
  const c = document.createElement("canvas");
  c.width = 1400;
  c.height = 990;
  const x = c.getContext("2d");
  if (!x) return;
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, 1400, 990);
  x.strokeStyle = "#5b5fe0";
  x.lineWidth = 6;
  x.strokeRect(40, 40, 1320, 910);
  x.lineWidth = 2;
  x.strokeRect(62, 62, 1276, 866);
  x.lineCap = "round";
  x.lineWidth = 22;
  (
    [
      ["#ea4335", 640, 150, 600, 190],
      ["#4285f4", 600, 190, 640, 230],
      ["#34a853", 760, 150, 800, 190],
      ["#fbbc04", 800, 190, 760, 230],
    ] as const
  ).forEach((s) => {
    x.strokeStyle = s[0];
    x.beginPath();
    x.moveTo(s[1], s[2]);
    x.lineTo(s[3], s[4]);
    x.stroke();
  });
  x.textAlign = "center";
  x.fillStyle = "#0c0d10";
  x.font = "600 34px system-ui, sans-serif";
  x.fillText("GDG on Campus NSEC", 700, 300);
  x.font = "300 74px system-ui, sans-serif";
  x.fillText("Certificate of Participation", 700, 430);
  x.font = "400 30px system-ui, sans-serif";
  x.fillStyle = "#6b6f7a";
  x.fillText("This certificate is proudly presented for", 700, 520);
  x.fillStyle = "#0c0d10";
  x.font = "600 58px system-ui, sans-serif";
  x.fillText(title, 700, 620);
  x.fillStyle = "#6b6f7a";
  x.font = "400 28px system-ui, sans-serif";
  x.fillText("Issued on " + date, 700, 710);
  x.fillStyle = "#5b5fe0";
  x.font = "500 26px system-ui, sans-serif";
  x.fillText("Build. Learn. Grow.", 700, 850);
  c.toBlob((b) => {
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = title.replace(/[^\w ]+/g, "") + ".png";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 600);
  });
}

export function monotone(p: Array<[number, number]>): string {
  const n = p.length;
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
  }
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  }
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  let path = "M" + p[0][0] + "," + p[0][1];
  for (let i = 0; i < n - 1; i++) {
    const h = p[i + 1][0] - p[i][0];
    path +=
      " C" +
      (p[i][0] + h / 3) +
      "," +
      (p[i][1] + (m[i] * h) / 3) +
      " " +
      (p[i + 1][0] - h / 3) +
      "," +
      (p[i + 1][1] - (m[i + 1] * h) / 3) +
      " " +
      p[i + 1][0] +
      "," +
      p[i + 1][1];
  }
  return path;
}

export function fmtStatDisplay(
  value: number,
  options?: { fmt?: "k" | string; comma?: boolean; suf?: string; dec?: number }
): string {
  const suf = options?.suf || "";
  if (options?.fmt === "k") return kf(value) + suf;
  const d = options?.dec || 0;
  const rounded = d ? Number(value.toFixed(d)) : Math.round(value);
  return (options?.comma ? nf(rounded) : String(rounded)) + suf;
}
