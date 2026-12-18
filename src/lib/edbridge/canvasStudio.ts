import type {
  AllyCertificateStatus,
  BroadcastCardFormat,
  DisclosureLevel,
  Opportunity,
  SupportRequest,
} from "./types";
import { DISBURSEMENT_META, PHOTO_URL, peopleById, ugx } from "./data";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : `${last}…`;
  }
  return lines;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  font = "700 26px Plus Jakarta Sans, Inter, sans-serif",
  padX = 28,
  height = 54,
): number {
  ctx.save();
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width + padX * 2);
  drawRoundedRect(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + height / 2 + 1);
  ctx.restore();
  return width;
}

export type CardStudioTarget =
  | { kind: "support-request"; request: SupportRequest }
  | { kind: "student-business"; business: Opportunity };

export async function renderBroadcastCardDataUrl(
  target: CardStudioTarget,
  format: BroadcastCardFormat,
): Promise<{ dataUrl: string; blob: Blob | null }> {
  const width = 1080;
  const height = format === "story-9x16" ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl: "", blob: null };

  const logoImg = await loadImage("/assets/edbridge/img_edbridge_logo.png");
  const isStory = format === "story-9x16";

  if (target.kind === "support-request") {
    const req = target.request;
    const person = peopleById[req.personId];
    const disclosure: DisclosureLevel = req.disclosureLevel;
    const isShielded = disclosure === "shielded-alias";
    const isCircle = disclosure === "circle-trusted";
    const coverImg =
      !isShielded && person?.photoKey && PHOTO_URL[person.photoKey]
        ? await loadImage(PHOTO_URL[person.photoKey])
        : null;

    // Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    if (isShielded) {
      bgGrad.addColorStop(0, "#0A1912");
      bgGrad.addColorStop(0.55, "#132B1F");
      bgGrad.addColorStop(1, "#0E2319");
    } else if (isCircle) {
      bgGrad.addColorStop(0, "#10281C");
      bgGrad.addColorStop(0.6, "#183D2B");
      bgGrad.addColorStop(1, "#0E2017");
    } else {
      bgGrad.addColorStop(0, "#F5FAF7");
      bgGrad.addColorStop(0.5, "#FFFFFF");
      bgGrad.addColorStop(1, "#E8F8EE");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle atmospheric glow
    const orb = ctx.createRadialGradient(
      width * 0.85,
      height * 0.14,
      20,
      width * 0.85,
      height * 0.14,
      440,
    );
    orb.addColorStop(
      0,
      isShielded || isCircle ? "rgba(2, 169, 92, 0.34)" : "rgba(2, 169, 92, 0.18)",
    );
    orb.addColorStop(1, "transparent");
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, width, height);

    // Subtle architectural outer frame
    drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 46);
    ctx.strokeStyle =
      isShielded || isCircle ? "rgba(206, 248, 166, 0.24)" : "rgba(2, 169, 92, 0.22)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Header bar: Brand + Verified Seal
    const padX = 80;
    let cursorY = isStory ? 96 : 74;

    drawRoundedRect(ctx, padX, cursorY, 72, 72, 18);
    ctx.fillStyle = "#132B1F";
    ctx.fill();
    ctx.strokeStyle = "rgba(206,248,166,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (logoImg) {
      ctx.drawImage(logoImg, padX + 10, cursorY + 10, 52, 52);
    }

    ctx.fillStyle = isShielded || isCircle ? "#FFFFFF" : "#132B1F";
    ctx.font = "800 34px Plus Jakarta Sans, Inter, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText("Ed-Bridge", padX + 92, cursorY + 4);

    ctx.fillStyle = isShielded || isCircle ? "#CEF8A6" : "#018749";
    ctx.font = "600 22px Inter, sans-serif";
    ctx.fillText("MAKERERE VERIFIED SAFETY NET", padX + 92, cursorY + 44);

    cursorY += 108;

    // Privacy / Identity Tier Pill
    if (isShielded) {
      drawPill(ctx, padX, cursorY, "SHIELDED ALIAS · FACE & NAME PROTECTED", "#CEF8A6", "#132B1F");
    } else if (isCircle) {
      drawPill(
        ctx,
        padX,
        cursorY,
        "CIRCLE TRUSTED · SHARE IN ALUMNI & CIRCLE GROUPS",
        "#FEF3C7",
        "#78350F",
      );
    } else {
      drawPill(ctx, padX, cursorY, "PUBLIC VERIFIED STUDENT · OPEN SHARE", "#02A95C", "#FFFFFF");
    }

    cursorY += isStory ? 96 : 78;

    // Identity block (strictly obeys disclosure level)
    if (isShielded) {
      drawRoundedRect(ctx, padX, cursorY, width - padX * 2, isStory ? 200 : 150, 30);
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(206, 248, 166, 0.25)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Shield emblem circle
      ctx.beginPath();
      ctx.arc(padX + 68, cursorY + (isStory ? 100 : 75), 42, 0, Math.PI * 2);
      ctx.fillStyle = "#02A95C";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 32px Plus Jakarta Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EB", padX + 68, cursorY + (isStory ? 102 : 77));
      ctx.textAlign = "left";

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 32px Plus Jakarta Sans, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(req.aliasLabel, padX + 132, cursorY + (isStory ? 52 : 34));

      ctx.fillStyle = "#CEF8A6";
      ctx.font = "500 24px Inter, sans-serif";
      ctx.fillText(
        "Real name & photo kept private from classmates",
        padX + 132,
        cursorY + (isStory ? 102 : 80),
      );
      cursorY += isStory ? 245 : 178;
    } else {
      const boxH = isStory ? 210 : 154;
      drawRoundedRect(ctx, padX, cursorY, width - padX * 2, boxH, 30);
      ctx.fillStyle = isCircle ? "rgba(255,255,255,0.09)" : "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = isCircle ? "rgba(206,248,166,0.28)" : "#D1E8DA";
      ctx.lineWidth = 2;
      ctx.stroke();

      const avatarR = isStory ? 62 : 48;
      const cx = padX + 34 + avatarR;
      const cy = cursorY + boxH / 2;
      if (coverImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, avatarR, 0, Math.PI * 2);
        ctx.clip();
        drawImageCover(ctx, coverImg, cx - avatarR, cy - avatarR, avatarR * 2, avatarR * 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, avatarR, 0, Math.PI * 2);
        ctx.fillStyle = "#02A95C";
        ctx.fill();
      }

      const textX = padX + 34 + avatarR * 2 + 28;
      ctx.fillStyle = isCircle ? "#FFFFFF" : "#132B1F";
      ctx.font = "800 34px Plus Jakarta Sans, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(person?.name ?? req.aliasLabel, textX, cursorY + (isStory ? 56 : 36));

      ctx.fillStyle = isCircle ? "#CEF8A6" : "#018749";
      ctx.font = "600 24px Inter, sans-serif";
      ctx.fillText(
        person?.headline ?? "Makerere University",
        textX,
        cursorY + (isStory ? 106 : 82),
      );

      cursorY += boxH + (isStory ? 44 : 26);
    }

    // Request Category & Title
    ctx.fillStyle = isShielded || isCircle ? "#CEF8A6" : "#018749";
    ctx.font = "700 25px Inter, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(`${req.category.toUpperCase()} · VERIFIED NEED`, padX, cursorY);
    cursorY += 44;

    ctx.fillStyle = isShielded || isCircle ? "#FFFFFF" : "#132B1F";
    ctx.font = isStory
      ? "800 56px Plus Jakarta Sans, sans-serif"
      : "800 44px Plus Jakarta Sans, sans-serif";
    const titleLines = wrapLines(ctx, req.title, width - padX * 2, isStory ? 3 : 2);
    for (const line of titleLines) {
      ctx.fillText(line, padX, cursorY);
      cursorY += isStory ? 68 : 54;
    }

    cursorY += isStory ? 22 : 12;

    ctx.fillStyle = isShielded || isCircle ? "rgba(255,255,255,0.84)" : "#475550";
    ctx.font = isStory ? "500 32px Inter, sans-serif" : "500 26px Inter, sans-serif";
    const needLines = wrapLines(ctx, req.need, width - padX * 2, isStory ? 4 : 2);
    for (const line of needLines) {
      ctx.fillText(line, padX, cursorY);
      cursorY += isStory ? 44 : 34;
    }

    // Progress Box
    if (req.amountNeeded && req.amountNeeded > 0) {
      cursorY += isStory ? 48 : 22;
      const raised = req.amountRaised ?? 0;
      const pct = Math.min(100, Math.round((raised / req.amountNeeded) * 100));
      const boxH = isStory ? 210 : 152;

      drawRoundedRect(ctx, padX, cursorY, width - padX * 2, boxH, 32);
      ctx.fillStyle = isShielded || isCircle ? "rgba(255,255,255,0.08)" : "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = isShielded || isCircle ? "rgba(206,248,166,0.22)" : "#D5E5DC";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = isShielded || isCircle ? "#FFFFFF" : "#132B1F";
      ctx.font = "800 38px Plus Jakarta Sans, sans-serif";
      ctx.fillText(`${ugx(raised)} raised`, padX + 34, cursorY + (isStory ? 36 : 24));

      ctx.fillStyle = isShielded || isCircle ? "#CEF8A6" : "#018749";
      ctx.font = "700 28px Inter, sans-serif";
      ctx.fillText(
        `of ${ugx(req.amountNeeded)} (${pct}%) · ${req.supporters} supporters`,
        padX + 34,
        cursorY + (isStory ? 88 : 68),
      );

      // Progress bar
      const barY = cursorY + (isStory ? 148 : 112);
      const barW = width - padX * 2 - 68;
      drawRoundedRect(ctx, padX + 34, barY, barW, 22, 11);
      ctx.fillStyle = isShielded || isCircle ? "rgba(255,255,255,0.16)" : "#E4EBE7";
      ctx.fill();

      drawRoundedRect(ctx, padX + 34, barY, Math.max(28, (barW * pct) / 100), 22, 11);
      ctx.fillStyle = "#02A95C";
      ctx.fill();
    }

    // Bottom Direct Settlement Guarantee & Link Bar
    const footerY = height - (isStory ? 270 : 178);
    drawRoundedRect(ctx, padX, footerY, width - padX * 2, isStory ? 190 : 118, 28);
    ctx.fillStyle = isShielded || isCircle ? "#CEF8A6" : "#132B1F";
    ctx.fill();

    ctx.fillStyle = isShielded || isCircle ? "#132B1F" : "#CEF8A6";
    ctx.font = "800 28px Plus Jakarta Sans, sans-serif";
    ctx.fillText(
      `Planned: ${DISBURSEMENT_META[req.disbursementMode].badge}`,
      padX + 34,
      footerY + (isStory ? 34 : 24),
    );

    ctx.fillStyle = isShielded || isCircle ? "#1B4D3E" : "#FFFFFF";
    ctx.font = "600 24px Inter, sans-serif";
    ctx.fillText(
      `Zero cash leaked · Verify & contribute on edbridge.mak/support/${req.id}`,
      padX + 34,
      footerY + (isStory ? 82 : 66),
    );

    if (isStory) {
      ctx.fillStyle = isShielded || isCircle ? "#132B1F" : "#A8F0C4";
      ctx.font = "700 22px Inter, sans-serif";
      ctx.fillText(
        "Tap link in bio / reply to back with MTN MoMo or Mentorship",
        padX + 34,
        footerY + 132,
      );
    }
  } else {
    // STUDENT SMALL BUSINESS SPOTLIGHT CARD
    const biz = target.business;
    const coverImg = biz.imageUrl ? await loadImage(biz.imageUrl) : null;
    const padX = 80;

    // Top cover photo hero
    const photoH = isStory ? 920 : 510;
    if (coverImg) {
      drawImageCover(ctx, coverImg, 0, 0, width, photoH);
    } else {
      ctx.fillStyle = "#132B1F";
      ctx.fillRect(0, 0, width, photoH);
    }

    // Smooth dark forest fade into card body
    const scrim = ctx.createLinearGradient(0, 0, 0, height);
    scrim.addColorStop(0, "rgba(10, 25, 18, 0.55)");
    scrim.addColorStop(photoH / height - 0.08, "rgba(19, 43, 31, 0.72)");
    scrim.addColorStop(photoH / height + 0.02, "#132B1F");
    scrim.addColorStop(1, "#0B1912");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);

    // Header brand badge
    let cursorY = isStory ? 82 : 58;
    drawRoundedRect(ctx, padX, cursorY, 70, 70, 18);
    ctx.fillStyle = "#132B1F";
    ctx.fill();
    if (logoImg) ctx.drawImage(logoImg, padX + 10, cursorY + 10, 50, 50);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 32px Plus Jakarta Sans, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(
      biz.kind === "Student Business" ? "Ed-Bridge Campus Ventures" : "Ed-Bridge Verified Pathway",
      padX + 88,
      cursorY + 6,
    );
    ctx.fillStyle = "#CEF8A6";
    ctx.font = "600 21px Inter, sans-serif";
    ctx.fillText(
      biz.kind === "Student Business"
        ? "SUPPORT STUDENT FOUNDERS · FUEL PEER HIRING"
        : "FAIR ACCESS · TRANSPARENT MAKERERE OPPORTUNITY",
      padX + 88,
      cursorY + 42,
    );

    // Floating badges on photo bottom
    const badgeY = photoH - 110;
    const w1 = drawPill(ctx, padX, badgeY, biz.businessCategory ?? biz.kind, "#FFFFFF", "#132B1F");
    if (biz.hiringStudents) {
      drawPill(ctx, padX + w1 + 18, badgeY, "HIRING PEERS", "#CEF8A6", "#132B1F");
    }

    // Body content
    cursorY = photoH + (isStory ? 44 : 26);
    ctx.fillStyle = "#CEF8A6";
    ctx.font = "700 26px Inter, sans-serif";
    ctx.fillText(`${biz.founderLabel ?? biz.org} · ${biz.location}`, padX, cursorY);
    cursorY += 44;

    ctx.fillStyle = "#FFFFFF";
    ctx.font = isStory
      ? "800 58px Plus Jakarta Sans, sans-serif"
      : "800 44px Plus Jakarta Sans, sans-serif";
    const lines = wrapLines(ctx, biz.title, width - padX * 2, 2);
    for (const line of lines) {
      ctx.fillText(line, padX, cursorY);
      cursorY += isStory ? 70 : 54;
    }

    cursorY += 14;
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = isStory ? "500 31px Inter, sans-serif" : "500 24px Inter, sans-serif";
    const sumLines = wrapLines(ctx, biz.summary, width - padX * 2, isStory ? 3 : 2);
    for (const line of sumLines) {
      ctx.fillText(line, padX, cursorY);
      cursorY += isStory ? 42 : 32;
    }

    // Price & Patron Strip
    cursorY += isStory ? 34 : 18;
    const wOffer = drawPill(ctx, padX, cursorY, biz.compensation, "#02A95C", "#FFFFFF");
    drawPill(
      ctx,
      padX + wOffer + 18,
      cursorY,
      `${biz.patronsCount ?? 0} Patrons · ${biz.boostedCount ?? 0} Boosts`,
      "rgba(255,255,255,0.12)",
      "#CEF8A6",
    );

    // Footer CTA
    const footerY = height - (isStory ? 230 : 136);
    drawRoundedRect(ctx, padX, footerY, width - padX * 2, isStory ? 150 : 92, 26);
    ctx.fillStyle = "#CEF8A6";
    ctx.fill();
    ctx.fillStyle = "#132B1F";
    ctx.font = "800 28px Plus Jakarta Sans, sans-serif";
    ctx.fillText(
      "Order, Refer a Peer & Boost on Ed-Bridge",
      padX + 32,
      footerY + (isStory ? 32 : 20),
    );
    ctx.font = "600 22px Inter, sans-serif";
    ctx.fillStyle = "#1B4D3E";
    ctx.fillText(
      "edbridge.mak/opportunities · Verified Student Business",
      padX + 32,
      footerY + (isStory ? 80 : 54),
    );
  }

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), "image/png"));
  return { dataUrl, blob };
}

export async function renderCertificateDataUrl(params: {
  recipientName: string;
  recipientHeadline: string;
  certificate: AllyCertificateStatus;
  impactCount: number;
}): Promise<{ dataUrl: string; blob: Blob | null }> {
  const width = 1600;
  const height = 1130;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl: "", blob: null };

  const logoImg = await loadImage("/assets/edbridge/img_edbridge_logo.png");
  const { recipientName, recipientHeadline, certificate, impactCount } = params;

  // Crisp archival ivory backdrop
  ctx.fillStyle = "#FAFBF8";
  ctx.fillRect(0, 0, width, height);

  // Subtle top-right & bottom-left forest corner accents
  ctx.fillStyle = "#132B1F";
  ctx.fillRect(0, 0, 120, height);

  // Mint vertical accent strip next to forest spine
  ctx.fillStyle = "#02A95C";
  ctx.fillRect(120, 0, 14, height);

  // Subtle decorative lattice watermark in background
  ctx.save();
  ctx.strokeStyle = "rgba(19, 43, 31, 0.035)";
  ctx.lineWidth = 2;
  for (let x = 220; x < width - 80; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 80);
    ctx.lineTo(x, height - 80);
    ctx.stroke();
  }
  ctx.restore();

  // Outer Champagne Gold & Deep Forest double frame
  ctx.strokeStyle = "#C9A227";
  ctx.lineWidth = 4;
  ctx.strokeRect(172, 48, width - 220, height - 96);

  ctx.strokeStyle = "#132B1F";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(186, 62, width - 248, height - 124);

  // Corner gold brackets
  const corners = [
    [172, 48, 1, 1],
    [width - 48, 48, -1, 1],
    [172, height - 48, 1, -1],
    [width - 48, height - 48, -1, -1],
  ];
  ctx.strokeStyle = "#C9A227";
  ctx.lineWidth = 6;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 32 * dy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 32 * dx, cy);
    ctx.stroke();
  }

  // Left Forest Spine vertical branding & logo
  drawRoundedRect(ctx, 26, 56, 68, 68, 16);
  ctx.fillStyle = "#1B3D2C";
  ctx.fill();
  ctx.strokeStyle = "#CEF8A6";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (logoImg) ctx.drawImage(logoImg, 35, 65, 50, 50);

  ctx.save();
  ctx.translate(60, height - 90);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#CEF8A6";
  ctx.font = "700 20px Inter, sans-serif";
  ctx.fillText("ED-BRIDGE · MAKERERE UNIVERSITY SAFETY NET · VERIFIED CREDENTIAL", 0, 0);
  ctx.restore();

  const centerX = 186 + (width - 248) / 2;

  // Top Header Crest
  drawPill(
    ctx,
    centerX - 245,
    102,
    "OFFICIAL VERIFIED IMPACT CREDENTIAL",
    "#E8F8EE",
    "#018749",
    "700 20px Inter, sans-serif",
    28,
    46,
  );

  // Main Certificate Heading
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#132B1F";
  ctx.font = "700 54px Georgia, Times New Roman, serif";
  ctx.fillText("Certificate of Campus Impact & Allyship", centerX, 178);

  ctx.fillStyle = "#5C6663";
  ctx.font = "600 22px Inter, sans-serif";
  ctx.fillText("THIS RECOGNITION IS OFFICIALLY CONFERRED UPON", centerX, 264);

  // Recipient Name
  ctx.fillStyle = "#0F241A";
  ctx.font = "700 72px Georgia, Times New Roman, serif";
  ctx.fillText(recipientName, centerX, 316);

  // Gold divider under name
  ctx.strokeStyle = "#C9A227";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX - 280, 408);
  ctx.lineTo(centerX + 280, 408);
  ctx.stroke();

  ctx.fillStyle = "#018749";
  ctx.font = "600 24px Inter, sans-serif";
  ctx.fillText(recipientHeadline, centerX, 426);

  // Designation Title
  ctx.fillStyle = "#132B1F";
  ctx.font = "800 32px Plus Jakarta Sans, Inter, sans-serif";
  ctx.fillText(certificate.tierTitle, centerX, 488);

  // Formal citation paragraph
  ctx.fillStyle = "#414C48";
  ctx.font = "500 24px Inter, sans-serif";
  const citation =
    `For advancing dignified student continuity at Makerere University by verifying and amplifying ` +
    `${certificate.totalShares} shielded tuition requests and student-founded small businesses across ` +
    `campus and alumni networks—driving transparent support and peer hiring with student dignity protected.`;
  const citLines = wrapLines(ctx, citation, 1080, 3);
  let citY = 550;
  for (const line of citLines) {
    ctx.fillText(line, centerX, citY);
    citY += 38;
  }

  // 3 Credential Pillar Boxes
  const boxW = 330;
  const boxH = 112;
  const gap = 28;
  const startX = centerX - (boxW * 3 + gap * 2) / 2;
  const pillars = [
    { val: `${certificate.totalShares} Verified`, lbl: "Shielded Social Broadcasts" },
    { val: `${impactCount} Logged`, lbl: "Passport Impact Actions" },
    { val: "Privacy First", lbl: "Dignity & Verified Records Standard" },
  ];

  pillars.forEach((p, idx) => {
    const bx = startX + idx * (boxW + gap);
    const by = 694;
    drawRoundedRect(ctx, bx, by, boxW, boxH, 18);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#D4E5DB";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#018749";
    ctx.font = "800 30px Plus Jakarta Sans, sans-serif";
    ctx.fillText(p.val, bx + boxW / 2, by + 22);

    ctx.fillStyle = "#5C6663";
    ctx.font = "600 18px Inter, sans-serif";
    ctx.fillText(p.lbl, bx + boxW / 2, by + 66);
  });

  // Bottom Signature & Gold Embossed Seal Row
  const sigY = 890;
  ctx.textAlign = "left";
  ctx.strokeStyle = "#132B1F";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(250, sigY + 46);
  ctx.lineTo(590, sigY + 46);
  ctx.stroke();

  ctx.fillStyle = "#132B1F";
  ctx.font = "700 22px Georgia, serif";
  ctx.fillText("Ed-Bridge Governance Desk", 250, sigY + 12);
  ctx.fillStyle = "#5C6663";
  ctx.font = "500 18px Inter, sans-serif";
  ctx.fillText("Verification & Safeguarding Lead · Makerere Pilot", 250, sigY + 60);

  // Embossed Gold & Forest Seal (Center)
  const sealX = centerX;
  const sealY = sigY + 34;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 72, 0, Math.PI * 2);
  ctx.fillStyle = "#C9A227";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(sealX, sealY, 60, 0, Math.PI * 2);
  ctx.fillStyle = "#132B1F";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(sealX, sealY, 54, 0, Math.PI * 2);
  ctx.strokeStyle = "#CEF8A6";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#CEF8A6";
  ctx.font = "800 18px Inter, sans-serif";
  ctx.fillText("ED-BRIDGE", sealX, sealY - 26);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 22px Plus Jakarta Sans, sans-serif";
  ctx.fillText("VERIFIED", sealX, sealY - 2);
  ctx.fillStyle = "#E9D180";
  ctx.font = "700 16px Inter, sans-serif";
  ctx.fillText("2026 ALLY", sealX, sealY + 26);

  // Right Metadata Block (LinkedIn Credential ID & Verification)
  ctx.textAlign = "right";
  ctx.fillStyle = "#132B1F";
  ctx.font = "700 20px Inter, sans-serif";
  ctx.fillText(`Credential ID: ${certificate.credentialId}`, width - 108, sigY + 6);
  ctx.fillStyle = "#5C6663";
  ctx.font = "500 18px Inter, sans-serif";
  ctx.fillText(`Issued: ${certificate.issuedDate}`, width - 108, sigY + 38);
  ctx.fillStyle = "#018749";
  ctx.font = "600 18px Inter, sans-serif";
  ctx.fillText("Verify: edbridge.mak/impact", width - 108, sigY + 68);

  // Locked Specimen Watermark if under 10 shares
  if (!certificate.unlocked) {
    ctx.save();
    ctx.translate(centerX, height / 2);
    ctx.rotate(-0.28);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(19, 43, 31, 0.14)";
    ctx.font = "800 62px Plus Jakarta Sans, sans-serif";
    ctx.fillText(`SPECIMEN PREVIEW · ${certificate.remainingSteps} MORE SHARES TO UNLOCK`, 0, 0);
    ctx.restore();
  }

  ctx.textAlign = "left";
  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), "image/png"));
  return { dataUrl, blob };
}
