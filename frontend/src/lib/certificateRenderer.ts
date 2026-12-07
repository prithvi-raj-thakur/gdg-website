import QRCode from "qrcode";
import { jsPDF } from "jspdf";

export interface CertificateRenderInput {
  certificateCode: string;
  certificateType?: string | null;
  recipientName: string;
  eventTitle: string;
  eventCategory?: string | null;
  coreTeamDomain?: string | null;
  eventDate: string;
  issuedAt?: string;
  templateImage?: string | null;
  nameX?: number;
  nameY?: number;
  nameColor?: string;
  fontScale?: number;
  qrPosition?: string;
}

export function getCertificateVerifyUrl(code: string): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/verify-certificate?code=${encodeURIComponent(code)}`;
  }
  return `/verify-certificate?code=${encodeURIComponent(code)}`;
}

function formatDisplayDate(iso?: string): string {
  if (!iso) return "2026";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load certificate template image."));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawGdgEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const seg = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string
  ) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();
  };

  seg(22, 6, 6, 20, "#EA4335");
  seg(6, 20, 22, 34, "#4285F4");
  seg(42, 6, 58, 20, "#FBBC05");
  seg(58, 20, 42, 34, "#34A853");

  ctx.restore();
}

function drawQrBadge(
  ctx: CanvasRenderingContext2D,
  qrCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  boxSize: number,
  code: string
) {
  const pad = Math.round(boxSize * 0.1);
  const labelH = Math.round(boxSize * 0.18);
  const totalW = boxSize + pad * 2;
  const totalH = boxSize + pad * 2 + labelH;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRect(ctx, x, y, totalW, totalH, Math.round(boxSize * 0.12));
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, totalW, totalH, Math.round(boxSize * 0.12));
  ctx.strokeStyle = "rgba(15, 23, 42, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.drawImage(qrCanvas, x + pad, y + pad, boxSize, boxSize);

  ctx.fillStyle = "#0f172a";
  ctx.font = `700 ${Math.max(11, Math.round(boxSize * 0.1))}px "Geist Mono", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(code, x + totalW / 2, y + pad + boxSize + labelH * 0.42);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderCertificateToCanvas(
  canvas: HTMLCanvasElement,
  data: CertificateRenderInput
): Promise<void> {
  const verifyUrl = getCertificateVerifyUrl(data.certificateCode);
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, verifyUrl, {
    width: 260,
    margin: 1,
    color: {
      dark: "#0b1120",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
  });

  if (data.templateImage) {
    const templateImg = await loadImage(data.templateImage);
    const targetW = 1600;
    const ratio =
      templateImg.naturalWidth > 0
        ? templateImg.naturalHeight / templateImg.naturalWidth
        : 1131 / 1600;
    const targetH = Math.max(720, Math.min(2000, Math.round(targetW * ratio)));

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(templateImg, 0, 0, targetW, targetH);

    // Draw student name on uploaded template
    const nameX = Math.max(5, Math.min(95, data.nameX ?? 50));
    const nameY = Math.max(8, Math.min(92, data.nameY ?? 52));
    const fontScale = Math.max(50, Math.min(180, data.fontScale ?? 100));
    const nameColor = data.nameColor || "#0f172a";

    const pxX = (nameX / 100) * targetW;
    const pxY = (nameY / 100) * targetH;
    const basePx = Math.round(72 * (fontScale / 100));

    ctx.save();
    ctx.fillStyle = nameColor;
    ctx.font = `700 ${basePx}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const maxNameW = targetW * 0.78;
    let fittedPx = basePx;
    while (ctx.measureText(data.recipientName).width > maxNameW && fittedPx > 28) {
      fittedPx -= 3;
      ctx.font = `700 ${fittedPx}px Georgia, "Times New Roman", serif`;
    }
    ctx.fillText(data.recipientName, pxX, pxY);
    ctx.restore();

    // Draw scannable QR verification card
    const qrBox = Math.round(Math.min(targetW, targetH) * 0.145);
    const totalW = qrBox + Math.round(qrBox * 0.2);
    const totalH = qrBox + Math.round(qrBox * 0.38);
    const margin = Math.round(targetW * 0.032);

    let qrX = targetW - totalW - margin;
    let qrY = targetH - totalH - margin;
    if (data.qrPosition === "bottom-left") {
      qrX = margin;
      qrY = targetH - totalH - margin;
    } else if (data.qrPosition === "bottom-center") {
      qrX = Math.round((targetW - totalW) / 2);
      qrY = targetH - totalH - margin;
    } else if (data.qrPosition === "top-right") {
      qrX = targetW - totalW - margin;
      qrY = margin;
    }

    drawQrBadge(ctx, qrCanvas, qrX, qrY, qrBox, data.certificateCode);
    return;
  }

  // Automatic official GDG on Campus NSEC Certificate
  const W = 1600;
  const H = 1131;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Deep slate gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#080d1a");
  bg.addColorStop(0.55, "#0f172a");
  bg.addColorStop(1, "#091020");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow circles
  const glow1 = ctx.createRadialGradient(260, 180, 10, 260, 180, 480);
  glow1.addColorStop(0, "rgba(66, 133, 244, 0.18)");
  glow1.addColorStop(1, "rgba(66, 133, 244, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W - 220, H - 160, 10, W - 220, H - 160, 520);
  glow2.addColorStop(0, "rgba(52, 168, 83, 0.14)");
  glow2.addColorStop(1, "rgba(52, 168, 83, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Outer card frame + inner hairline
  drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 28);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 20);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Four-color top accent bar
  const barColors = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];
  const segW = 110;
  barColors.forEach((col, i) => {
    ctx.fillStyle = col;
    drawRoundedRect(ctx, 112 + i * (segW + 10), 104, segW, 6, 3);
    ctx.fill();
  });

  // Top Header: GDG Emblem + Chapter title + Domain badge
  drawGdgEmblem(ctx, 112, 146, 1.35);

  ctx.fillStyle = "#f8fafc";
  ctx.font = '700 28px "Inter", system-ui, -apple-system, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("Google Developer Groups on Campus", 216, 146);

  ctx.fillStyle = "#94a3b8";
  ctx.font = '500 18px "Inter", system-ui, -apple-system, sans-serif';
  ctx.fillText("Netaji Subhash Engineering College · Official Verified Credential", 216, 184);

  if (data.coreTeamDomain || data.eventCategory) {
    const badgeLabel = [data.coreTeamDomain, data.eventCategory]
      .filter(Boolean)
      .join(" · ")
      .toUpperCase();
    ctx.font = '600 15px "Geist Mono", ui-monospace, monospace';
    const bw = ctx.measureText(badgeLabel).width + 38;
    const bx = W - 112 - bw;
    drawRoundedRect(ctx, bx, 150, bw, 40, 20);
    ctx.fillStyle = "rgba(66, 133, 244, 0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(66, 133, 244, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#93c5fd";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeLabel, bx + bw / 2, 170);
  }

  // Center Certificate Heading
  const certType = (data.certificateType || "Participation").trim();
  const isParticipation = certType.toLowerCase() === "participation";
  const headingText = (
    isParticipation
      ? "CERTIFICATE OF PARTICIPATION"
      : `${certType.toUpperCase()} CERTIFICATE`
  )
    .split("")
    .join(" ")
    .replace(/\s{3,}/g, "   ");

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isParticipation ? "#60a5fa" : "#fbbf24";
  ctx.font = '700 20px "Geist Mono", ui-monospace, monospace';
  ctx.fillText(headingText, W / 2, 315);

  ctx.fillStyle = "#94a3b8";
  ctx.font = '400 24px "Inter", system-ui, -apple-system, sans-serif';
  ctx.fillText("This certificate is proudly presented to", W / 2, 392);

  // Student Full Name
  let nameSize = 84;
  ctx.font = `700 ${nameSize}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(data.recipientName).width > W - 280 && nameSize > 44) {
    nameSize -= 4;
    ctx.font = `700 ${nameSize}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(data.recipientName, W / 2, 488);

  // Divider line under name
  const divW = Math.min(720, Math.max(380, ctx.measureText(data.recipientName).width + 80));
  const divGrad = ctx.createLinearGradient(W / 2 - divW / 2, 0, W / 2 + divW / 2, 0);
  divGrad.addColorStop(0, "rgba(66, 133, 244, 0)");
  divGrad.addColorStop(0.5, "rgba(96, 165, 250, 0.85)");
  divGrad.addColorStop(1, "rgba(52, 168, 83, 0)");
  ctx.fillStyle = divGrad;
  ctx.fillRect(W / 2 - divW / 2, 548, divW, 2.5);

  // Event participation / achievement description
  ctx.fillStyle = "#cbd5e1";
  ctx.font = '400 25px "Inter", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    isParticipation
      ? "for actively participating in and completing verified attendance for"
      : `in recognition of ${certType} achievement in`,
    W / 2,
    608
  );

  ctx.fillStyle = "#f8fafc";
  ctx.font = '700 38px "Inter", system-ui, -apple-system, sans-serif';
  const titleLines = wrapTextLines(ctx, data.eventTitle, W - 340).slice(0, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 668 + idx * 46);
  });

  const dateLineY = 668 + titleLines.length * 46 + 18;
  ctx.fillStyle = "#94a3b8";
  ctx.font = '500 21px "Geist Mono", ui-monospace, monospace';
  ctx.fillText(
    `Held on ${formatDisplayDate(data.eventDate)} · Issued ${formatDisplayDate(data.issuedAt || data.eventDate)}`,
    W / 2,
    dateLineY
  );

  // Footer left: Signature & Credential ID
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(116, H - 184);
  ctx.lineTo(436, H - 184);
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = '600 20px "Inter", system-ui, -apple-system, sans-serif';
  ctx.fillText("GDG on Campus NSEC Core Team", 116, H - 152);

  ctx.fillStyle = "#64748b";
  ctx.font = '500 16px "Geist Mono", ui-monospace, monospace';
  ctx.fillText(`Credential ID: ${data.certificateCode}`, 116, H - 122);

  // Footer center-left: Verified stamp
  drawRoundedRect(ctx, 510, H - 196, 280, 66, 14);
  ctx.fillStyle = "rgba(52, 168, 83, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(52, 168, 83, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#4ade80";
  ctx.font = '700 17px "Inter", system-ui, -apple-system, sans-serif';
  ctx.fillText("QR Verified Attendance", 538, H - 166);
  ctx.fillStyle = "#86efac";
  ctx.font = '400 14px "Geist Mono", ui-monospace, monospace';
  ctx.fillText("Scan code to authenticate", 538, H - 143);

  // Footer right: QR Verification Card
  const qrSize = 156;
  const qrTotalW = qrSize + Math.round(qrSize * 0.2);
  const qrTotalH = qrSize + Math.round(qrSize * 0.38);
  drawQrBadge(ctx, qrCanvas, W - 112 - qrTotalW, H - 104 - qrTotalH, qrSize, data.certificateCode);
}

function slugFilePart(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "certificate"
  );
}

export async function downloadCertificatePng(
  data: CertificateRenderInput
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderCertificateToCanvas(canvas, data);
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  const typeSlug = slugFilePart(data.certificateType || "participation");
  a.download = `${slugFilePart(data.eventTitle)}-${slugFilePart(data.recipientName)}-${typeSlug}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function downloadCertificatePdf(
  data: CertificateRenderInput
): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderCertificateToCanvas(canvas, data);
  const imgData = canvas.toDataURL("image/jpeg", 0.94);
  const orientation = canvas.width >= canvas.height ? "landscape" : "portrait";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [canvas.width, canvas.height],
    compress: true,
  });
  pdf.addImage(imgData, "JPEG", 0, 0, canvas.width, canvas.height);
  const typeSlug = slugFilePart(data.certificateType || "participation");
  pdf.save(`${slugFilePart(data.eventTitle)}-${slugFilePart(data.recipientName)}-${typeSlug}.pdf`);
}
