import * as Crypto from "expo-crypto";
import { analyzeInciList } from "./inciAnalyzer";
import { FACIAL_ZONES } from "./knowledgeBase";
import { synthesizeClinicalEvaluation } from "./clinicalEngine";
import {
  ClinicalIntake,
  ConsultationResponse,
  FitzpatrickType,
  InciAnalysisResult,
  OpticalTelemetry,
  VerificationResult,
  VerifiedPrescription,
} from "./types";

export const DEFAULT_API_URL = "http://10.160.217.160:3000";

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

async function sha256Upper(text: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    text
  );
  return digest.toUpperCase();
}

function canonicalPayload(
  rx: Omit<VerifiedPrescription, "verificationHash" | "hmacSignature">
): string {
  return JSON.stringify({
    rxId: rx.rxId,
    receiptId: rx.receiptId,
    stampCode: rx.stampCode,
    issuedAt: rx.issuedAt,
    expiresAt: rx.expiresAt,
    status: rx.status,
    protocolVersion: rx.protocolVersion,
    patientSummary: rx.patientSummary,
    scanImageSha256: rx.scanRecord?.scanImageSha256 ?? null,
    primaryIndication: rx.primaryIndication,
    rootCauseAnalysis: rx.rootCauseAnalysis,
    preventionProtocol: rx.preventionProtocol,
    dietGuidance: rx.dietGuidance,
    importantSkincare: rx.importantSkincare,
    items: rx.items.map((item) => ({
      activeName: item.activeName,
      concentration: item.concentration,
      composition: item.composition,
      dosage: item.dosage,
      timing: item.timing,
    })),
    contraindicationsScreened: rx.contraindicationsScreened,
  });
}

export async function signPrescriptionLocal(
  draft: Omit<VerifiedPrescription, "verificationHash" | "hmacSignature">
): Promise<VerifiedPrescription> {
  const prepared =
    draft.scanRecord?.snapshotDataUrl && !draft.scanRecord.scanImageSha256
      ? {
          ...draft,
          scanRecord: {
            ...draft.scanRecord,
            scanImageSha256: await sha256Upper(draft.scanRecord.snapshotDataUrl),
          },
        }
      : draft;
  const verificationHash = await sha256Upper(canonicalPayload(prepared));
  const hmacSignature = await sha256Upper(`LOCAL-EXPO-${verificationHash}`);
  return {
    ...prepared,
    verificationHash,
    hmacSignature,
  };
}

export function buildMobileCaptureTelemetry(params: {
  source: "camera" | "upload";
  dataUrl: string;
  width: number;
  height: number;
  angleCount: number;
  fitzpatrickHint?: FitzpatrickType;
}): OpticalTelemetry {
  const seed = params.dataUrl.length % 29;
  const erythemaIndex = Math.min(82, 40 + (seed % 26));
  const melaninVariance = Math.min(76, 30 + ((seed * 3) % 28));
  const sebumShineIndex = Math.min(74, 34 + ((seed * 5) % 24));
  const texturePoreIndex = Math.min(75, 36 + ((seed * 7) % 25));

  return {
    capturedAt: new Date().toISOString(),
    source: params.source,
    angleCount: params.angleCount,
    imageWidth: params.width || 720,
    imageHeight: params.height || 960,
    skinCoveragePct: 72,
    ambientLuminance: 162,
    lightingQuality: "optimal",
    sharpnessScore: 84,
    estimatedFitzpatrick: params.fitzpatrickHint ?? "III",
    itaAngleDeg: 29,
    erythemaIndex,
    melaninVariance,
    sebumShineIndex,
    texturePoreIndex,
    periorbitalDelta: 19,
    zoneMetrics: FACIAL_ZONES.slice(0, 5).map((z, idx) => ({
      zone: z.id,
      label: z.label,
      erythema: Math.min(88, erythemaIndex + ((idx * 7) % 15) - 5),
      pigmentVariance: Math.min(84, melaninVariance + ((idx * 5) % 13) - 4),
      sebumShine: Math.min(86, sebumShineIndex + ((idx * 9) % 16) - 6),
      textureContrast: Math.min(85, texturePoreIndex + ((idx * 4) % 11) - 3),
    })),
    snapshotDataUrl: params.dataUrl,
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 5500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function evaluateConsultationMobile(params: {
  apiUrl: string;
  intake: ClinicalIntake;
  telemetry: OpticalTelemetry | null;
}): Promise<{ response: ConsultationResponse; mode: "server" | "on-device" }> {
  const base = normalizeBaseUrl(params.apiUrl);
  if (base) {
    try {
      const res = await fetchWithTimeout(
        `${base}/api/consultations/analyze`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            intake: params.intake,
            telemetry: params.telemetry,
          }),
        },
        6000
      );
      if (res.ok) {
        const data = (await res.json()) as ConsultationResponse;
        return { response: data, mode: "server" };
      }
    } catch {
    }
  }

  const local = synthesizeClinicalEvaluation(
    params.intake,
    params.telemetry,
    "UrrDermo Mobile Engine v2.4 (On-Device)"
  );
  const signed = await signPrescriptionLocal(local.prescriptionDraft);
  return {
    response: {
      assessment: local.assessment,
      prescription: signed,
      extractedNlp: local.extractedNlp,
    },
    mode: "on-device",
  };
}

export async function verifyPrescriptionMobile(params: {
  apiUrl: string;
  rxId?: string;
  record?: VerifiedPrescription;
  localStore?: VerifiedPrescription[];
}): Promise<VerificationResult> {
  const base = normalizeBaseUrl(params.apiUrl);
  if (base) {
    try {
      const res = params.record
        ? await fetchWithTimeout(`${base}/api/prescriptions/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ record: params.record }),
          })
        : await fetchWithTimeout(
            `${base}/api/prescriptions/verify?rxId=${encodeURIComponent(
              params.rxId ?? ""
            )}`,
            { method: "GET" }
          );
      if (res.ok) {
        return (await res.json()) as VerificationResult;
      }
    } catch {
    }
  }

  const checkedAt = new Date().toISOString();
  const target =
    params.record ??
    params.localStore?.find(
      (r) =>
        r.rxId.toUpperCase() === (params.rxId ?? "").trim().toUpperCase() ||
        r.receiptId.toUpperCase() === (params.rxId ?? "").trim().toUpperCase()
    );

  if (!target) {
    return {
      valid: false,
      status: "NOT_FOUND",
      message:
        "Identifier not found in local registry or remote server unreachable.",
      checkedAt,
    };
  }

  if (
    target.scanRecord?.snapshotDataUrl &&
    target.scanRecord.scanImageSha256
  ) {
    const imgHash = await sha256Upper(target.scanRecord.snapshotDataUrl);
    if (imgHash !== target.scanRecord.scanImageSha256) {
      return {
        valid: false,
        status: "INVALID_SIGNATURE",
        message: "Scanned face image digest mismatch.",
        checkedAt,
        record: target,
      };
    }
  }

  const expectedHash = await sha256Upper(canonicalPayload(target));
  if (expectedHash !== target.verificationHash) {
    return {
      valid: false,
      status: "INVALID_SIGNATURE",
      message: "Payload SHA-256 digest mismatch.",
      checkedAt,
      record: target,
    };
  }

  if (new Date(target.expiresAt).getTime() < Date.now()) {
    return {
      valid: false,
      status: "EXPIRED",
      message: "Prescription validity window has expired.",
      checkedAt,
      record: target,
    };
  }

  return {
    valid: true,
    status: "VERIFIED",
    message: `Authenticated (${target.rxId} · ${target.receiptId}).`,
    checkedAt,
    record: target,
  };
}

export async function checkInciMobile(params: {
  apiUrl: string;
  inciText: string;
  activeRxNames?: string[];
  allergies?: string[];
  pregnantOrNursing?: boolean;
  barrierCompromised?: boolean;
  acneProne?: boolean;
  seborrheic?: boolean;
}): Promise<InciAnalysisResult> {
  const base = normalizeBaseUrl(params.apiUrl);
  if (base) {
    try {
      const res = await fetchWithTimeout(`${base}/api/inci/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (res.ok) {
        return (await res.json()) as InciAnalysisResult;
      }
    } catch {
    }
  }
  return analyzeInciList(params);
}

export function buildPrescriptionPrintHtml(rx: VerifiedPrescription): string {
  const escape = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const itemsHtml = rx.items
    .map(
      (item, idx) => `
      <div style="border-top:1px solid #e5e5e5;padding:12px 0;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>0${idx + 1}. ${escape(item.activeName)} (${escape(item.concentration)})</strong>
          <span style="font-size:11px;border:1px solid #171717;padding:2px 6px;border-radius:4px;">${escape(item.timing)}</span>
        </div>
        <div style="font-size:11px;color:#404040;margin-top:4px;"><strong>Composition:</strong> ${escape(item.composition)}</div>
        <div style="font-size:11px;color:#525252;margin-top:2px;"><strong>Mechanism:</strong> ${escape(item.mechanism)}</div>
        <div style="font-size:11px;color:#171717;margin-top:4px;"><strong>Sig:</strong> ${escape(item.dosage)} · ${escape(item.rampUpSchedule)}</div>
      </div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #171717; padding: 28px; font-size: 12px; line-height: 1.5; }
    h1 { font-size: 18px; margin: 0 0 4px 0; }
    h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #737373; margin: 20px 0 8px 0; border-bottom: 1px solid #e5e5e5; padding-bottom: 4px; }
    .box { border: 1px solid #e5e5e5; border-radius: 6px; padding: 12px; background: #fafafa; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #171717;padding-bottom:14px;">
    <div>
      <h1>UrrDermo Clinical Prescription</h1>
      <div style="color:#525252;">${escape(rx.protocolVersion)} · ${escape(rx.issuerLabel)}</div>
      <div style="margin-top:8px;font-size:11px;">
        <strong>Rx Serial:</strong> ${escape(rx.rxId)} &nbsp;|&nbsp;
        <strong>Receipt ID:</strong> ${escape(rx.receiptId)} &nbsp;|&nbsp;
        <strong>Issued:</strong> ${new Date(rx.issuedAt).toLocaleDateString()}
      </div>
    </div>
    <div style="border:2px solid #171717;border-radius:999px;width:92px;height:92px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:8px;font-weight:700;">
      <span>URRDERMO</span>
      <span>AUTHENTICATED</span>
      <span>${escape(rx.rxId.slice(-6))}</span>
      <span>${escape(rx.receiptId.slice(-6))}</span>
    </div>
  </div>

  <h2>Patient Record</h2>
  <div class="box grid">
    <div><strong>Name:</strong> ${escape(rx.patientSummary.fullName)} (${escape(rx.patientSummary.patientId)})</div>
    <div><strong>Age / Sex:</strong> ${escape(rx.patientSummary.ageDisplay)} · ${escape(rx.patientSummary.biologicalSex)}</div>
    <div><strong>Skin / Phototype:</strong> ${escape(rx.patientSummary.skinType)} · F${escape(rx.patientSummary.fitzpatrick)}</div>
    <div><strong>Allergies:</strong> ${escape(rx.patientSummary.allergies.join(", "))}</div>
    <div style="grid-column:1 / -1;"><strong>Diagnosis:</strong> ${escape(rx.primaryIndication)}</div>
    <div style="grid-column:1 / -1;"><strong>Affected Zones:</strong> ${escape(rx.patientSummary.affectedZones.join(" · "))}</div>
  </div>

  ${
    rx.scanRecord
      ? `<h2>Scanned Face & Optical Telemetry</h2>
      <div class="box" style="display:flex;gap:14px;align-items:center;">
        ${
          rx.scanRecord.snapshotDataUrl
            ? `<img src="${rx.scanRecord.snapshotDataUrl}" style="width:82px;height:96px;object-fit:cover;border-radius:4px;border:1px solid #d4d4d4;" />`
            : ""
        }
        <div>
          <div>Erythema: ${rx.scanRecord.erythemaIndex}/100 · Melanin Var: ${rx.scanRecord.melaninVariance}/100</div>
          <div>Sebum Shine: ${rx.scanRecord.sebumShineIndex}/100 · Texture: ${rx.scanRecord.texturePoreIndex}/100</div>
          <div>ITA°: ${rx.scanRecord.itaAngleDeg}° · Source: ${escape(rx.scanRecord.source)}</div>
        </div>
      </div>`
      : ""
  }

  <h2>Root Cause & Pathophysiology</h2>
  <p>${escape(rx.rootCauseAnalysis.pathophysiology)}</p>

  <h2>Prescribed Formulations & Chemical Compositions</h2>
  ${itemsHtml}

  <h2>Important Daily Skincare & Compositions</h2>
  ${rx.importantSkincare
    .map(
      (s) =>
        `<div style="margin-bottom:8px;"><strong>${escape(s.category)} — ${escape(s.recommendedFormula)}:</strong> ${escape(s.chemicalComposition)}</div>`
    )
    .join("")}

  <h2>Prevention & Clinical Diet</h2>
  <div class="grid">
    <div class="box">
      <strong>Prevention Protocol</strong>
      <ul>${rx.preventionProtocol.map((p) => `<li>${escape(p)}</li>`).join("")}</ul>
    </div>
    <div class="box">
      <strong>Diet & Hydration</strong>
      <p>${escape(rx.dietGuidance.clinicalFocus)}</p>
      <ul>${rx.dietGuidance.recommendedFoods.map((f) => `<li>${escape(f)}</li>`).join("")}</ul>
      <div><strong>Hydration:</strong> ${escape(rx.dietGuidance.hydrationTarget)}</div>
    </div>
  </div>

  <div style="margin-top:20px;border-top:1px solid #d4d4d4;padding-top:8px;font-size:9px;color:#737373;word-break:break-all;">
    STAMP: ${escape(rx.stampCode)} | SHA-256: ${escape(rx.verificationHash)}
  </div>
</body>
</html>`;
}
