import crypto from "crypto";
import { VerificationResult, VerifiedPrescription } from "./types";

const SIGNING_SECRET =
  process.env.DERMA_RX_SECRET || "urrdermo-clinical-verification-key-v1";

// Persist across hot-reloads in Node runtime
const globalForRegistry = globalThis as typeof globalThis & {
  __urrdermoRxRegistry?: Map<string, VerifiedPrescription>;
};

const rxRegistry =
  globalForRegistry.__urrdermoRxRegistry ??
  new Map<string, VerifiedPrescription>();
globalForRegistry.__urrdermoRxRegistry = rxRegistry;

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex").toUpperCase();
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

function registerRecord(record: VerifiedPrescription) {
  rxRegistry.set(record.rxId.toUpperCase(), record);
  if (record.receiptId) {
    rxRegistry.set(record.receiptId.toUpperCase(), record);
  }
}

export function signPrescription(
  draft: Omit<VerifiedPrescription, "verificationHash" | "hmacSignature">
): VerifiedPrescription {
  const preparedDraft =
    draft.scanRecord?.snapshotDataUrl && !draft.scanRecord.scanImageSha256
      ? {
          ...draft,
          scanRecord: {
            ...draft.scanRecord,
            scanImageSha256: sha256Hex(draft.scanRecord.snapshotDataUrl),
          },
        }
      : draft;

  const payload = canonicalPayload(preparedDraft);
  const verificationHash = sha256Hex(payload);
  const hmacSignature = crypto
    .createHmac("sha256", SIGNING_SECRET)
    .update(verificationHash)
    .digest("hex")
    .toUpperCase();

  const signed: VerifiedPrescription = {
    ...preparedDraft,
    verificationHash,
    hmacSignature,
  };

  registerRecord(signed);
  return signed;
}

export function verifyPrescriptionRecord(input: {
  rxId?: string;
  record?: VerifiedPrescription;
}): VerificationResult {
  const checkedAt = new Date().toISOString();

  if (input.record) {
    const candidate = input.record;

    // If a face scan image is embedded, confirm it matches its signed SHA-256 digest
    if (
      candidate.scanRecord?.snapshotDataUrl &&
      candidate.scanRecord.scanImageSha256 &&
      sha256Hex(candidate.scanRecord.snapshotDataUrl) !==
        candidate.scanRecord.scanImageSha256
    ) {
      return {
        valid: false,
        status: "INVALID_SIGNATURE",
        message:
          "Scanned face image digest mismatch: attached facial scan does not match the signed record.",
        checkedAt,
        record: candidate,
      };
    }

    const expectedHash = sha256Hex(canonicalPayload(candidate));
    const expectedHmac = crypto
      .createHmac("sha256", SIGNING_SECRET)
      .update(expectedHash)
      .digest("hex")
      .toUpperCase();

    const sigBuf = Buffer.from(candidate.hmacSignature || "", "utf8");
    const expectedBuf = Buffer.from(expectedHmac, "utf8");
    const signatureValid =
      sigBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(sigBuf, expectedBuf) &&
      candidate.verificationHash === expectedHash;

    if (!signatureValid) {
      return {
        valid: false,
        status: "INVALID_SIGNATURE",
        message:
          "Cryptographic digest mismatch: prescription, receipt ID, or clinical content has been altered.",
        checkedAt,
        record: candidate,
      };
    }

    if (new Date(candidate.expiresAt).getTime() < Date.now()) {
      return {
        valid: false,
        status: "EXPIRED",
        message: "Prescription & receipt signature are authentic, but the 90-day validity window has expired.",
        checkedAt,
        record: candidate,
      };
    }

    registerRecord(candidate);
    return {
      valid: true,
      status: "VERIFIED",
      message: `Authenticated by UrrDermo Registry (${candidate.rxId} · ${candidate.receiptId}).`,
      checkedAt,
      record: candidate,
    };
  }

  const normalizedId = (input.rxId || "").trim().toUpperCase();
  if (!normalizedId) {
    return {
      valid: false,
      status: "NOT_FOUND",
      message: "Enter a valid RX-UD serial, RCP-UD receipt ID, or signed JSON payload.",
      checkedAt,
    };
  }

  const stored = rxRegistry.get(normalizedId);
  if (!stored) {
    return {
      valid: false,
      status: "NOT_FOUND",
      message: `Identifier ${normalizedId} was not found in the active server registry. Paste the exported Rx JSON to verify offline cryptographic signatures.`,
      checkedAt,
    };
  }

  return verifyPrescriptionRecord({ record: stored });
}

export function listRecentSignedIds(): string[] {
  const uniqueRxIds = new Set<string>();
  for (const record of rxRegistry.values()) {
    uniqueRxIds.add(record.rxId);
  }
  return Array.from(uniqueRxIds).slice(-8).reverse();
}
