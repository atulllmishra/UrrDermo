import {
  FacialZoneId,
  FitzpatrickType,
  OpticalTelemetry,
  ZoneOpticalMetrics,
} from "./types";

export type OverlayMode = "original" | "erythema" | "pigment" | "grid";

const ZONE_BOXES: {
  zone: FacialZoneId;
  label: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}[] = [
  { zone: "forehead", label: "Forehead", x0: 0.3, y0: 0.16, x1: 0.7, y1: 0.34 },
  { zone: "left_cheek", label: "Left Malar Cheek", x0: 0.22, y0: 0.44, x1: 0.42, y1: 0.64 },
  { zone: "right_cheek", label: "Right Malar Cheek", x0: 0.58, y0: 0.44, x1: 0.78, y1: 0.64 },
  { zone: "nose", label: "Nasal Bridge & Ala", x0: 0.43, y0: 0.38, x1: 0.57, y1: 0.62 },
  { zone: "chin", label: "Chin / Mentum", x0: 0.36, y0: 0.69, x1: 0.64, y1: 0.85 },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rgbToLab(r: number, g: number, b: number): { l: number; a: number; bLab: number } {
  const srgb = [r / 255, g / 255, b / 255].map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  const [rl, gl, bl] = srgb;
  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047;
  const y = (rl * 0.2126 + gl * 0.7152 + bl * 0.0722) / 1.0;
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    bLab: 200 * (fy - fz),
  };
}

function itaToFitzpatrick(itaDeg: number): FitzpatrickType {
  if (itaDeg > 55) return "I";
  if (itaDeg > 41) return "II";
  if (itaDeg > 28) return "III";
  if (itaDeg > 10) return "IV";
  if (itaDeg > -30) return "V";
  return "VI";
}

function isYCbCrSkin(r: number, g: number, b: number): boolean {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 77 && cb <= 128 && cr >= 132 && cr <= 175;
}

interface RegionStats {
  erythema: number;
  pigmentVariance: number;
  sebumShine: number;
  textureContrast: number;
  meanLuminance: number;
  itaDeg: number;
  skinPixels: number;
  totalPixels: number;
  sharpness: number;
}

function analyzeBox(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x0Frac: number,
  y0Frac: number,
  x1Frac: number,
  y1Frac: number
): RegionStats {
  const xStart = Math.max(1, Math.floor(width * x0Frac));
  const yStart = Math.max(1, Math.floor(height * y0Frac));
  const xEnd = Math.min(width - 2, Math.floor(width * x1Frac));
  const yEnd = Math.min(height - 2, Math.floor(height * y1Frac));

  const luminances: number[] = [];
  const itaValues: number[] = [];
  let erythemaSum = 0;
  let specularCount = 0;
  let gradientSum = 0;
  let laplacianSum = 0;
  let skinCount = 0;
  let totalCount = 0;

  // First pass: skin mask detection
  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      totalCount++;

      if (isYCbCrSkin(r, g, b)) {
        skinCount++;
      }
    }
  }

  const useMask = skinCount > totalCount * 0.18;

  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      if (useMask && !isYCbCrSkin(r, g, b)) continue;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      luminances.push(lum);

      // Normalized red-green erythema differential
      const rgDiff = clamp(((r - g) / (r + g + 1)) * 220, 0, 100);
      erythemaSum += rgDiff;

      // High-luminance, low-saturation specular shine
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      if (lum > 205 && sat < 0.22) {
        specularCount++;
      }

      // Local edge gradient & Laplacian for texture/sharpness
      const idxRight = (y * width + (x + 1)) * 4;
      const idxDown = ((y + 1) * width + x) * 4;
      const idxLeft = (y * width + (x - 1)) * 4;
      const idxUp = ((y - 1) * width + x) * 4;

      const lumRight =
        0.299 * data[idxRight] + 0.587 * data[idxRight + 1] + 0.114 * data[idxRight + 2];
      const lumDown =
        0.299 * data[idxDown] + 0.587 * data[idxDown + 1] + 0.114 * data[idxDown + 2];
      const lumLeft =
        0.299 * data[idxLeft] + 0.587 * data[idxLeft + 1] + 0.114 * data[idxLeft + 2];
      const lumUp =
        0.299 * data[idxUp] + 0.587 * data[idxUp + 1] + 0.114 * data[idxUp + 2];

      gradientSum += Math.abs(lumRight - lum) + Math.abs(lumDown - lum);
      laplacianSum += Math.abs(4 * lum - lumRight - lumLeft - lumUp - lumDown);

      if (luminances.length % 7 === 0) {
        const { l, bLab } = rgbToLab(r, g, b);
        const ita = (Math.atan2(l - 50, Math.max(1, bLab)) * 180) / Math.PI;
        itaValues.push(ita);
      }
    }
  }

  const n = Math.max(1, luminances.length);
  const meanLum = luminances.reduce((acc, v) => acc + v, 0) / n;
  const variance =
    luminances.reduce((acc, v) => acc + (v - meanLum) * (v - meanLum), 0) / n;
  const stdLum = Math.sqrt(variance);

  itaValues.sort((a, b) => a - b);
  const medianIta =
    itaValues.length > 0 ? itaValues[Math.floor(itaValues.length / 2)] : 28;

  return {
    erythema: Math.round(clamp(erythemaSum / n, 8, 98)),
    pigmentVariance: Math.round(clamp((stdLum / 38) * 100, 10, 96)),
    sebumShine: Math.round(clamp((specularCount / n) * 420 + 12, 8, 95)),
    textureContrast: Math.round(clamp((gradientSum / n) * 4.5, 10, 95)),
    meanLuminance: Math.round(meanLum),
    itaDeg: Math.round(medianIta),
    skinPixels: skinCount,
    totalPixels: Math.max(1, totalCount),
    sharpness: Math.round(clamp((laplacianSum / n) * 3.8, 12, 98)),
  };
}

export async function analyzeImageDataUrl(
  dataUrl: string,
  source: "camera" | "upload" | "preset",
  angleCount = 1
): Promise<OpticalTelemetry> {
  const img = new Image();
  img.crossOrigin = "anonymous";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Unable to decode image frame"));
    img.src = dataUrl;
  });

  const targetW = 320;
  const targetH = Math.max(200, Math.round((img.height / Math.max(1, img.width)) * targetW));
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const { data } = ctx.getImageData(0, 0, targetW, targetH);

  const central = analyzeBox(data, targetW, targetH, 0.2, 0.16, 0.8, 0.85);
  const periorbital = analyzeBox(data, targetW, targetH, 0.27, 0.35, 0.73, 0.44);
  const cheekL = analyzeBox(data, targetW, targetH, 0.22, 0.44, 0.42, 0.64);
  const cheekR = analyzeBox(data, targetW, targetH, 0.58, 0.44, 0.78, 0.64);

  const malarMean = (cheekL.meanLuminance + cheekR.meanLuminance) / 2;
  const periorbitalDelta = Math.round(
    clamp(Math.abs(malarMean - periorbital.meanLuminance) * 1.4, 5, 85)
  );

  const zoneMetrics: ZoneOpticalMetrics[] = ZONE_BOXES.map((box) => {
    const z = analyzeBox(data, targetW, targetH, box.x0, box.y0, box.x1, box.y1);
    return {
      zone: box.zone,
      label: box.label,
      erythema: z.erythema,
      pigmentVariance: z.pigmentVariance,
      sebumShine: z.sebumShine,
      textureContrast: z.textureContrast,
    };
  });

  const lightingQuality: OpticalTelemetry["lightingQuality"] =
    central.meanLuminance < 82
      ? "underexposed"
      : central.meanLuminance > 215
        ? "overexposed"
        : "optimal";

  const skinCoveragePct = Math.round(
    clamp((central.skinPixels / central.totalPixels) * 100, 12, 95)
  );

  return {
    capturedAt: new Date().toISOString(),
    source,
    angleCount,
    imageWidth: img.width,
    imageHeight: img.height,
    skinCoveragePct,
    ambientLuminance: central.meanLuminance,
    lightingQuality,
    sharpnessScore: central.sharpness,
    estimatedFitzpatrick: itaToFitzpatrick(central.itaDeg),
    itaAngleDeg: central.itaDeg,
    erythemaIndex: central.erythema,
    melaninVariance: central.pigmentVariance,
    sebumShineIndex: central.sebumShine,
    texturePoreIndex: central.textureContrast,
    periorbitalDelta,
    zoneMetrics,
    snapshotDataUrl: dataUrl,
  };
}

export function renderDiagnosticOverlay(
  canvas: HTMLCanvasElement,
  dataUrl: string,
  mode: OverlayMode
): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = 420;
      const h = Math.max(280, Math.round((img.height / Math.max(1, img.width)) * w));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return resolve();

      ctx.drawImage(img, 0, 0, w, h);

      if (mode === "erythema" || mode === "pigment") {
        const frame = ctx.getImageData(0, 0, w, h);
        const px = frame.data;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i];
          const g = px[i + 1];
          const b = px[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          if (mode === "erythema") {
            const redness = clamp((r - g) * 2.4, 0, 255);
            const baseGrey = lum * 0.45;
            px[i] = clamp(baseGrey + redness * 0.72, 0, 255);
            px[i + 1] = clamp(baseGrey + 12, 0, 255);
            px[i + 2] = clamp(baseGrey + 12, 0, 255);
          } else {
            // High-contrast monochrome melanin/luminance variance map
            const contrast = clamp((lum - 128) * 1.45 + 128, 0, 255);
            px[i] = contrast;
            px[i + 1] = contrast;
            px[i + 2] = contrast;
          }
        }
        ctx.putImageData(frame, 0, 0);
      }

      if (mode === "grid") {
        ctx.strokeStyle = "rgba(23, 23, 23, 0.55)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        // Central facial alignment ellipse
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.5, w * 0.29, h * 0.37, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.font = "10px monospace";
        ctx.fillStyle = "rgba(23, 23, 23, 0.85)";
        for (const box of ZONE_BOXES) {
          const bx = box.x0 * w;
          const by = box.y0 * h;
          const bw = (box.x1 - box.x0) * w;
          const bh = (box.y1 - box.y0) * h;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx.fillRect(bx, by - 13, 56, 13);
          ctx.fillStyle = "#171717";
          ctx.fillText(box.zone.replace("_", " ").toUpperCase(), bx + 3, by - 3);
        }
      }
      resolve();
    };
    img.onerror = () => reject(new Error("Overlay decode failed"));
    img.src = dataUrl;
  });
}

export function createDemoClinicalPortraitUrl(palette: {
  base: string;
  blush: string;
  spot: string;
}): string {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#f5f5f5";
  ctx.fillRect(0, 0, 480, 560);

  // Subtle clinical measurement grid
  ctx.strokeStyle = "#e5e5e5";
  ctx.lineWidth = 1;
  for (let i = 40; i < 480; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 560);
    ctx.stroke();
  }
  for (let j = 40; j < 560; j += 40) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(480, j);
    ctx.stroke();
  }

  // Facial silhouette
  ctx.fillStyle = palette.base;
  ctx.beginPath();
  ctx.ellipse(240, 275, 135, 178, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft malar erythema / pigment zones
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = palette.blush;
  ctx.beginPath();
  ctx.ellipse(165, 295, 38, 28, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(315, 295, 38, 28, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Focal texture spots for telemetry realism
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = palette.spot;
  const markers = [
    [160, 290, 5],
    [176, 312, 4],
    [310, 298, 5],
    [225, 395, 6],
    [258, 405, 5],
    [215, 165, 4],
    [262, 170, 3],
  ];
  for (const [cx, cy, r] of markers) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Minimal anatomical wireframe lines
  ctx.strokeStyle = "rgba(23,23,23,0.22)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(185, 232, 24, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(295, 232, 24, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(240, 228);
  ctx.lineTo(232, 310);
  ctx.lineTo(248, 310);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(205, 360);
  ctx.quadraticCurveTo(240, 372, 275, 360);
  ctx.stroke();

  return canvas.toDataURL("image/png");
}
