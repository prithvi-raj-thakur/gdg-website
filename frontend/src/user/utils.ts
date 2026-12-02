export function nf(n: number): string {
  return n.toLocaleString("en-US");
}

export function hue(name: string): "blue" | "red" | "green" | "yellow" | "purple" {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 5;
  return (["blue", "red", "green", "yellow", "purple"] as const)[h];
}

export function dialBlueColor(t: number): string {
  const lerp = (a: number, b: number, p: number) => Math.round(a + (b - a) * p);
  let c: [number, number, number];
  if (t < 0.55) {
    const u = t / 0.55;
    c = [lerp(26, 61, u), lerp(79, 123, u), lerp(214, 255, u)];
  } else {
    const u2 = (t - 0.55) / 0.45;
    c = [lerp(61, 157, u2), lerp(123, 194, u2), 255];
  }
  return `rgb(${c.join(",")})`;
}

export function fmtCount(
  v: number,
  options?: { dec?: number; suf?: string; comma?: boolean }
): string {
  const d = options?.dec || 0;
  const suf = options?.suf || "";
  const n = d ? v.toFixed(d) : Math.round(v);
  return (options?.comma ? nf(+n) : String(n)) + suf;
}

export function uid(): string {
  return "u" + Math.random().toString(36).slice(2, 8);
}

export function formatGithubStat(
  connected: boolean,
  value?: number | null
): string {
  if (!connected || value == null) return "N/A";
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return nf(value);
}
