import QRCode from "qrcode";

export interface ReceiptDetails {
  receiptCode: string;
  feeTitle: string;
  amount: number;
  studentName: string;
  regNumber: string;
  school: string;
  department: string;
  level: string;
  classCode: string;
  paidAt: string;
  paymentMethod: string;
}

export function buildReceiptQrPayload(details: ReceiptDetails): string {
  return [
    "CAMPUSFEES OFFICIAL RECEIPT",
    `Receipt: ${details.receiptCode}`,
    `Status: PAID`,
    `Student: ${details.studentName}`,
    `Reg No: ${details.regNumber}`,
    `Class: ${details.department} (${details.level}) - ${details.classCode}`,
    `School: ${details.school}`,
    `Fee: ${details.feeTitle}`,
    `Amount: NGN ${details.amount.toLocaleString("en-NG")}`,
    `Method: ${details.paymentMethod}`,
    `Paid On: ${details.paidAt}`,
  ].join("\n");
}

export async function generateReceiptQrDataUrl(
  details: ReceiptDetails
): Promise<string> {
  return QRCode.toDataURL(buildReceiptQrPayload(details), {
    width: 320,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#344055",
      light: "#FFFFFF",
    },
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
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
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function downloadReceiptPng(
  details: ReceiptDetails
): Promise<void> {
  const width = 880;
  const height = 1140;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported in this browser.");

  // Outer subtle background
  ctx.fillStyle = "#F9FAFC";
  ctx.fillRect(0, 0, width, height);

  // Main white receipt card
  const pad = 40;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#E4E7F0";
  ctx.stroke();
  ctx.clip();

  // Top Navy Header Band
  const headerH = 152;
  ctx.fillStyle = "#344055";
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Brand wallet + coin logo mark
  try {
    const logoImg = await loadImage("/logo.svg");
    ctx.drawImage(logoImg, cardX + 44, cardY + 42, 54, 54);
  } catch {
    drawRoundedRect(ctx, cardX + 44, cardY + 42, 52, 52, 10);
    ctx.fillStyle = "#266DD3";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 22px monospace";
    ctx.fillText("CF", cardX + 56, cardY + 76);
  }

  // CampusFees wordmark
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText("CampusFees", cardX + 112, cardY + 66);

  ctx.fillStyle = "#DFC2F2";
  ctx.font = "600 13px monospace";
  ctx.fillText("OFFICIAL PAYMENT RECEIPT", cardX + 112, cardY + 92);

  // Right PAID pill in header
  drawRoundedRect(ctx, cardX + cardW - 186, cardY + 50, 142, 42, 8);
  ctx.fillStyle = "#ECFDF5";
  ctx.fill();
  ctx.fillStyle = "#059669";
  ctx.font = "700 15px monospace";
  ctx.fillText("●  PAID", cardX + cardW - 156, cardY + 77);

  // Amount & Fee Title section
  const amountY = cardY + headerH + 62;
  ctx.fillStyle = "#888098";
  ctx.font = "600 13px monospace";
  ctx.fillText("AMOUNT PAID", cardX + 44, amountY);

  ctx.fillStyle = "#344055";
  ctx.font = "800 50px monospace";
  ctx.fillText(
    `NGN ${details.amount.toLocaleString("en-NG")}`,
    cardX + 44,
    amountY + 58
  );

  ctx.fillStyle = "#266DD3";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText(details.feeTitle, cardX + 44, amountY + 96);

  // Hairline divider
  const gridTop = amountY + 126;
  ctx.strokeStyle = "#E4E7F0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 44, gridTop);
  ctx.lineTo(cardX + cardW - 44, gridTop);
  ctx.stroke();

  // Details 2-column grid
  const rows: [string, string, string, string][] = [
    ["STUDENT NAME", details.studentName, "REG / MATRIC NO.", details.regNumber],
    [
      "DEPARTMENT & LEVEL",
      `${details.department} (${details.level})`,
      "CLASS CODE",
      details.classCode,
    ],
    ["SCHOOL", details.school, "PAYMENT METHOD", details.paymentMethod],
    ["RECEIPT CODE", details.receiptCode, "DATE PAID", details.paidAt],
  ];

  let y = gridTop + 44;
  const col1X = cardX + 44;
  const col2X = cardX + cardW / 2 + 24;

  for (const [label1, val1, label2, val2] of rows) {
    ctx.fillStyle = "#888098";
    ctx.font = "600 12px monospace";
    ctx.fillText(label1, col1X, y);
    ctx.fillText(label2, col2X, y);

    ctx.fillStyle = "#344055";
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(truncateText(val1, 28), col1X, y + 28);
    ctx.fillText(truncateText(val2, 26), col2X, y + 28);

    y += 78;
  }

  // Dashed tear line
  const tearY = y + 10;
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "#CFB3CD";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 44, tearY);
  ctx.lineTo(cardX + cardW - 44, tearY);
  ctx.stroke();
  ctx.restore();

  // QR Code footer section
  const qrDataUrl = await generateReceiptQrDataUrl(details);
  const qrImg = await loadImage(qrDataUrl);
  const qrSize = 188;
  const qrX = cardX + 44;
  const qrY = tearY + 34;

  drawRoundedRect(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 12);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E4E7F0";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  const noteX = qrX + qrSize + 38;
  ctx.fillStyle = "#344055";
  ctx.font = "700 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Verified Digital Receipt", noteX, qrY + 46);

  ctx.fillStyle = "#888098";
  ctx.font = "400 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Scan this QR code to view the", noteX, qrY + 80);
  ctx.fillText("structured payment record for this", noteX, qrY + 104);
  ctx.fillText("student and class levy.", noteX, qrY + 128);

  ctx.fillStyle = "#266DD3";
  ctx.font = "700 15px monospace";
  ctx.fillText(details.receiptCode, noteX, qrY + 168);

  ctx.restore();

  // Trigger download
  const dataUrl = canvas.toDataURL("image/png");
  const safeReg = details.regNumber.replace(/[^a-zA-Z0-9_-]/g, "_");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `CampusFees-${details.receiptCode}-${safeReg}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}
