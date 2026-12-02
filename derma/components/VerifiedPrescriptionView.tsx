"use client";

import Image from "next/image";
import React, { useMemo, useState } from "react";
import { buildDeterministicQrMatrix } from "@/lib/derma/qrMatrix";
import { VerificationResult, VerifiedPrescription } from "@/lib/derma/types";
import {
  AlertIcon,
  CheckIcon,
  DownloadIcon,
  FlaskIcon,
  PrinterIcon,
  ShieldCheckIcon,
  TrendIcon,
} from "./Icons";

interface VerifiedPrescriptionViewProps {
  prescription: VerifiedPrescription;
  alreadySavedToTracker: boolean;
  onSaveToTracker: () => void;
  onOpenRoutineTab: () => void;
  onBackToAssessment: () => void;
}

function UrrDermoOfficialStamp({
  rxId,
  receiptId,
  issuedDate,
  isReferralOnly,
}: {
  rxId: string;
  receiptId: string;
  issuedDate: string;
  isReferralOnly: boolean;
}) {
  return (
    <div
      className="relative w-36 h-36 select-none flex items-center justify-center shrink-0"
      aria-label="UrrDermo Official Authenticated Clinical Stamp"
    >
      <svg viewBox="0 0 140 140" className="w-full h-full text-neutral-800">
        <defs>
          <path
            id="urrdermo-stamp-top"
            d="M 22,70 A 48,48 0 1,1 118,70"
          />
          <path
            id="urrdermo-stamp-bottom"
            d="M 118,70 A 48,48 0 1,1 22,70"
          />
        </defs>
        <circle
          cx="70"
          cy="70"
          r="64"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle
          cx="70"
          cy="70"
          r="59"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeDasharray="2 2"
        />
        <circle
          cx="70"
          cy="70"
          r="39"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <text
          fill="currentColor"
          fontSize="7.4"
          fontWeight="600"
          letterSpacing="1.6"
          className="font-mono uppercase"
        >
          <textPath
            href="#urrdermo-stamp-top"
            startOffset="50%"
            textAnchor="middle"
          >
            URRDERMO CLINICAL RX
          </textPath>
        </text>
        <text
          fill="currentColor"
          fontSize="6.8"
          fontWeight="600"
          letterSpacing="1.3"
          className="font-mono uppercase"
        >
          <textPath
            href="#urrdermo-stamp-bottom"
            startOffset="50%"
            textAnchor="middle"
          >
            {isReferralOnly ? "REFERRAL VERIFIED" : "SITE AUTHENTICATED"}
          </textPath>
        </text>
        <text
          x="70"
          y="61"
          textAnchor="middle"
          fill="currentColor"
          fontSize="7"
          fontWeight="700"
          className="font-mono"
        >
          {isReferralOnly ? "REFER" : "VERIFIED"}
        </text>
        <text
          x="70"
          y="72"
          textAnchor="middle"
          fill="currentColor"
          fontSize="6"
          className="font-mono"
        >
          {rxId.slice(-11)}
        </text>
        <text
          x="70"
          y="82"
          textAnchor="middle"
          fill="currentColor"
          fontSize="5.5"
          className="font-mono"
        >
          {receiptId.slice(-11)}
        </text>
        <text
          x="70"
          y="91"
          textAnchor="middle"
          fill="currentColor"
          fontSize="5"
          className="font-mono opacity-80"
        >
          {issuedDate}
        </text>
      </svg>
    </div>
  );
}

export function VerifiedPrescriptionView({
  prescription,
  alreadySavedToTracker,
  onSaveToTracker,
  onOpenRoutineTab,
  onBackToAssessment,
}: VerifiedPrescriptionViewProps) {
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerificationResult | null>(
    null
  );

  const qrMatrix = useMemo(
    () => buildDeterministicQrMatrix(prescription.verificationHash, 21),
    [prescription.verificationHash]
  );

  const runLiveVerification = async () => {
    setVerifying(true);
    try {
      const res = await fetch("/api/prescriptions/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record: prescription }),
      });
      const data = (await res.json()) as VerificationResult;
      setVerifyResult(data);
    } catch {
      setVerifyResult({
        valid: false,
        status: "INVALID_SIGNATURE",
        message: "Network error while contacting UrrDermo verification endpoint.",
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setVerifying(false);
    }
  };

  const downloadSignedJson = () => {
    const blob = new Blob([JSON.stringify(prescription, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${prescription.rxId}_${prescription.receiptId}.signed.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isReferralOnly = prescription.status === "REFERRAL_ONLY";
  const issuedDateShort = new Date(prescription.issuedAt).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "short", day: "numeric" }
  );
  const expiresDateShort = new Date(prescription.expiresAt).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "short", day: "numeric" }
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar (hidden when printing) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Step 04 · Authenticated Clinical Dossier & Receipt
          </div>
          <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
            {isReferralOnly
              ? "In-Person Dermatology Referral Notice"
              : "UrrDermo Site-Verified Prescription & Clinical Plan"}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToAssessment}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
          >
            Back
          </button>
          <button
            type="button"
            onClick={runLiveVerification}
            disabled={verifying}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5"
          >
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            <span>{verifying ? "Authenticating..." : "Authenticate Rx"}</span>
          </button>
          <button
            type="button"
            onClick={onSaveToTracker}
            disabled={alreadySavedToTracker}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            {alreadySavedToTracker ? (
              <CheckIcon className="w-3.5 h-3.5" />
            ) : (
              <TrendIcon className="w-3.5 h-3.5" />
            )}
            <span>
              {alreadySavedToTracker ? "Saved to Tracker" : "Save to Tracker"}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenRoutineTab}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5"
          >
            <FlaskIcon className="w-3.5 h-3.5" />
            <span>Routine / INCI</span>
          </button>
          <button
            type="button"
            onClick={downloadSignedJson}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>Signed JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 inline-flex items-center gap-1.5"
          >
            <PrinterIcon className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Formal Printable Minimal Clinical Rx Sheet */}
      <article className="border border-neutral-200 rounded-lg bg-white p-6 sm:p-10 space-y-8">
        {/* Header with Official UrrDermo Stamp, Receipt ID & QR Verification */}
        <header className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-neutral-200">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-6 h-6 rounded border border-neutral-900 bg-neutral-900 text-white flex items-center justify-center font-mono text-xs font-semibold">
                U
              </div>
              <span className="text-lg font-semibold tracking-tight text-neutral-900">
                UrrDermo Clinical Prescription
              </span>
              <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded border border-neutral-900 text-neutral-900 inline-flex items-center gap-1">
                <ShieldCheckIcon className="w-3 h-3" />
                {isReferralOnly ? "REFERRAL DIRECTIVE" : "AUTHENTICATED"}
              </span>
            </div>

            <p className="text-xs text-neutral-500">
              {prescription.protocolVersion} · {prescription.issuerLabel}
            </p>

            {/* Identifiers & Receipt Ledger */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
              <div className="border-l-2 border-neutral-900 pl-2.5">
                <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
                  Rx Serial
                </span>
                <span className="font-mono font-semibold text-neutral-900">
                  {prescription.rxId}
                </span>
              </div>
              <div className="border-l-2 border-neutral-400 pl-2.5">
                <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
                  Receipt ID
                </span>
                <span className="font-mono font-semibold text-neutral-900">
                  {prescription.receiptId}
                </span>
              </div>
              <div className="border-l border-neutral-200 pl-2.5">
                <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
                  Issued Date
                </span>
                <span className="font-mono text-neutral-700">
                  {issuedDateShort}
                </span>
              </div>
              <div className="border-l border-neutral-200 pl-2.5">
                <span className="block text-[10px] uppercase tracking-wider text-neutral-400">
                  Valid Until
                </span>
                <span className="font-mono text-neutral-700">
                  {expiresDateShort}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Official UrrDermo Clinical Stamp + QR Matrix */}
          <div className="flex items-center gap-4 self-start shrink-0">
            <UrrDermoOfficialStamp
              rxId={prescription.rxId}
              receiptId={prescription.receiptId}
              issuedDate={issuedDateShort}
              isReferralOnly={isReferralOnly}
            />
            <div className="border border-neutral-200 rounded-md p-2.5 bg-neutral-50/50 flex flex-col items-center gap-1.5">
              <svg
                viewBox="0 0 21 21"
                className="w-16 h-16 bg-white p-1 border border-neutral-200"
                shapeRendering="crispEdges"
                aria-label="Prescription cryptographic verification QR matrix"
              >
                {qrMatrix.map((row, rIdx) =>
                  row.map((cell, cIdx) =>
                    cell ? (
                      <rect
                        key={`${rIdx}-${cIdx}`}
                        x={cIdx}
                        y={rIdx}
                        width={1}
                        height={1}
                        fill="#171717"
                      />
                    ) : null
                  )
                )}
              </svg>
              <div className="text-[9px] font-mono text-neutral-500 text-center leading-tight">
                SHA-256 SEAL
                <br />
                {prescription.verificationHash.slice(0, 10)}
              </div>
            </div>
          </div>
        </header>

        {/* Live Registry Authentication Confirmation Banner */}
        {verifyResult && (
          <div className="border border-neutral-900 bg-neutral-50/70 rounded-md px-4 py-3 flex items-start justify-between gap-3 text-xs">
            <div className="flex items-start gap-2">
              {verifyResult.valid ? (
                <ShieldCheckIcon className="w-4 h-4 text-neutral-900 mt-0.5 shrink-0" />
              ) : (
                <AlertIcon className="w-4 h-4 text-neutral-900 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="font-mono font-semibold text-neutral-900">
                  AUTHENTICATION CHECK: {verifyResult.status}
                </div>
                <div className="text-neutral-600 mt-0.5">
                  {verifyResult.message}
                </div>
              </div>
            </div>
            <span className="font-mono text-[10px] text-neutral-500 shrink-0">
              {new Date(verifyResult.checkedAt).toLocaleTimeString()}
            </span>
          </div>
        )}

        {/* Patient Record + Scanned Face Dossier */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-neutral-200">
          {/* Patient Details Table */}
          <div
            className={`${
              prescription.scanRecord ? "lg:col-span-8" : "lg:col-span-12"
            } space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
                Patient Record & Clinical Profile
              </h3>
              <span className="font-mono text-[11px] text-neutral-500">
                Patient ID: {prescription.patientSummary.patientId}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border border-neutral-200 rounded-md p-4 bg-neutral-50/40 text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Patient Full Name
                </span>
                <span className="font-semibold text-neutral-900 mt-0.5 block">
                  {prescription.patientSummary.fullName}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Age / Sex
                </span>
                <span className="font-mono text-neutral-800 mt-0.5 block capitalize">
                  {prescription.patientSummary.ageDisplay} ·{" "}
                  {prescription.patientSummary.biologicalSex}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Skin & Phototype
                </span>
                <span className="text-neutral-800 mt-0.5 block capitalize">
                  {prescription.patientSummary.skinType} · Fitzpatrick{" "}
                  {prescription.patientSummary.fitzpatrick}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Barrier & Clearance
                </span>
                <span className="font-mono text-neutral-800 mt-0.5 block capitalize">
                  {prescription.patientSummary.barrierStatus} ·{" "}
                  {prescription.patientSummary.pregnancyCleared
                    ? "Std Adult"
                    : "Preg-Safe"}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Primary Diagnosis / Indication
                </span>
                <span className="font-medium text-neutral-900 mt-0.5 block">
                  {prescription.primaryIndication}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Contact Ref
                </span>
                <span className="font-mono text-[11px] text-neutral-700 mt-0.5 block truncate">
                  {prescription.patientSummary.contactRef}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Allergies
                </span>
                <span className="font-mono text-[11px] text-neutral-800 mt-0.5 block">
                  {prescription.patientSummary.allergies.join(", ")}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-4 pt-2 border-t border-neutral-200 space-y-1">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 mr-2">
                    Affected Zones:
                  </span>
                  <span className="font-mono text-[11px] text-neutral-800">
                    {prescription.patientSummary.affectedZones.join(" · ")}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 mr-2">
                    Chief Complaint:
                  </span>
                  <span className="text-xs text-neutral-700">
                    {prescription.patientSummary.chiefComplaint}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Embedded Scanned Face + Optical Telemetry Card */}
          {prescription.scanRecord && (
            <div className="lg:col-span-4 border border-neutral-200 rounded-md p-3.5 bg-neutral-50/40 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
                  Authenticated Face Scan
                </span>
                <span className="font-mono text-[10px] text-neutral-500 uppercase">
                  {prescription.scanRecord.source} ·{" "}
                  {prescription.scanRecord.angleCount} angle(s)
                </span>
              </div>

              <div className="flex items-start gap-3">
                {prescription.scanRecord.snapshotDataUrl && (
                  <Image
                    src={prescription.scanRecord.snapshotDataUrl}
                    alt="Authenticated patient facial scan"
                    width={96}
                    height={112}
                    unoptimized
                    className="w-24 h-28 object-cover rounded border border-neutral-200 bg-white shrink-0"
                  />
                )}
                <div className="flex-1 space-y-1.5 text-[11px] font-mono text-neutral-700">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Erythema</span>
                    <span className="text-neutral-900">
                      {prescription.scanRecord.erythemaIndex}/100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Melanin Var</span>
                    <span className="text-neutral-900">
                      {prescription.scanRecord.melaninVariance}/100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Sebum Shine</span>
                    <span className="text-neutral-900">
                      {prescription.scanRecord.sebumShineIndex}/100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Texture</span>
                    <span className="text-neutral-900">
                      {prescription.scanRecord.texturePoreIndex}/100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">ITA° / Light</span>
                    <span className="text-neutral-900 capitalize">
                      {prescription.scanRecord.itaAngleDeg}° ·{" "}
                      {prescription.scanRecord.lightingQuality}
                    </span>
                  </div>
                </div>
              </div>

              {prescription.scanRecord.scanImageSha256 && (
                <div className="text-[9px] font-mono text-neutral-400 truncate border-t border-neutral-200 pt-1.5">
                  IMG SHA-256: {prescription.scanRecord.scanImageSha256}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Root Cause & Pathophysiology */}
        <section className="space-y-3 pb-6 border-b border-neutral-200">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
            Root Cause & Pathophysiology Analysis
          </h3>
          <p className="text-xs text-neutral-800 leading-relaxed">
            {prescription.rootCauseAnalysis.pathophysiology}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="border border-neutral-200 rounded-md p-3.5 bg-neutral-50/40 space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                Primary Biological & Optical Drivers
              </div>
              <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                {prescription.rootCauseAnalysis.primaryDrivers.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
            <div className="border border-neutral-200 rounded-md p-3.5 bg-neutral-50/40 space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                Identified Aggravating Cofactors
              </div>
              <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-4">
                {prescription.rootCauseAnalysis.aggravatingFactors.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Prescribed Actives & Chemical Compositions */}
        {isReferralOnly ? (
          <section className="border border-neutral-900 rounded-md p-5 bg-neutral-50 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
              <AlertIcon className="w-4 h-4" />
              <span>Topical Prescription Withheld — In-Person Exam Required</span>
            </div>
            <p className="text-xs text-neutral-700 leading-relaxed">
              Your clinical intake indicated an evolving/bleeding pigmented lesion
              or systemic symptoms. Under UrrDermo safety rules, automated topical
              prescriptions are not issued until an in-person board-certified
              dermatologist performs dermoscopy or physical evaluation.
            </p>
          </section>
        ) : (
          <section className="space-y-3 pb-6 border-b border-neutral-200">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
                ℞ Prescribed Medications & Exact Compositions ({prescription.items.length})
              </h3>
              <span className="font-mono text-[11px] text-neutral-500">
                Reassessment: Day {prescription.followUpDays}
              </span>
            </div>

            <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-md">
              {prescription.items.map((item, idx) => (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-neutral-400">
                        0{idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-neutral-900">
                        {item.activeName}
                      </span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-800">
                        {item.concentration}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-neutral-200 bg-white text-neutral-700">
                        {item.classification}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-neutral-900 text-white">
                        {item.timing}
                      </span>
                    </div>
                  </div>

                  {/* Full Chemical Composition & Mechanism */}
                  <div className="border border-neutral-200 rounded p-2.5 bg-neutral-50/50 space-y-1 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mr-1.5">
                        Composition:
                      </span>
                      <span className="font-mono text-[11px] text-neutral-900">
                        {item.composition}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mr-1.5">
                        Mechanism:
                      </span>
                      <span className="text-neutral-700">{item.mechanism}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-0.5">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Sig / Dosage
                      </span>
                      <span className="text-neutral-900">{item.dosage}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Ramp-Up Schedule
                      </span>
                      <span className="text-neutral-900">
                        {item.rampUpSchedule}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                        Dispense & Refills
                      </span>
                      <span className="font-mono text-neutral-900">
                        {item.dispenseQuantity} · {item.refillsAllowed} refills
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
                    <span>Clinical Note: {item.clinicalNotes}</span>
                    <span className="font-mono">
                      Pregnancy Safe: {item.pregnancySafe ? "YES" : "NO"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Important Daily Skincare & Compositions + Ingredients to Avoid */}
        <section className="space-y-4 pb-6 border-b border-neutral-200">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
            Important Skincare Essentials & Target Compositions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {prescription.importantSkincare.map((sk) => (
              <div
                key={sk.category}
                className="border border-neutral-200 rounded-md p-3.5 bg-neutral-50/40 space-y-1.5 text-xs"
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500">
                  {sk.category}
                </div>
                <div className="font-semibold text-neutral-900">
                  {sk.recommendedFormula}
                </div>
                <div className="font-mono text-[10px] text-neutral-700 leading-relaxed bg-white border border-neutral-200 rounded p-2">
                  {sk.chemicalComposition}
                </div>
                <p className="text-[11px] text-neutral-600">{sk.usageRule}</p>
              </div>
            ))}
          </div>

          <div className="border border-neutral-200 rounded-md p-3.5 bg-white text-xs">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block mb-1.5">
              Compositions & Actives to Strictly Avoid
            </span>
            <div className="flex flex-wrap gap-1.5">
              {prescription.avoidCompositions.map((av) => (
                <span
                  key={av}
                  className="px-2 py-1 rounded border border-neutral-200 bg-neutral-50 font-mono text-[11px] text-neutral-800"
                >
                  ✕ {av}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Prevention Protocol & Basic Clinical Diet Guidance */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-neutral-200">
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
              Prevention & Recurrence Protocol
            </h3>
            <ul className="space-y-1.5 text-xs text-neutral-700">
              {prescription.preventionProtocol.map((step, i) => (
                <li key={step} className="flex items-start gap-2">
                  <span className="font-mono text-[10px] text-neutral-400 mt-0.5">
                    0{i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 border border-neutral-200 rounded-md p-4 bg-neutral-50/40">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">
              Supportive Clinical Diet & Hydration
            </h3>
            <p className="text-xs text-neutral-800">
              {prescription.dietGuidance.clinicalFocus}
            </p>
            <div className="space-y-2 text-xs pt-1">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                  Recommended Foods
                </span>
                <ul className="list-disc pl-4 text-neutral-700 space-y-0.5 mt-0.5">
                  {prescription.dietGuidance.recommendedFoods.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">
                  Limit / Avoid Triggers
                </span>
                <ul className="list-disc pl-4 text-neutral-600 space-y-0.5 mt-0.5">
                  {prescription.dietGuidance.limitOrAvoid.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-1 border-t border-neutral-200 font-mono text-[11px] text-neutral-800">
                Hydration Target: {prescription.dietGuidance.hydrationTarget}
              </div>
            </div>
          </div>
        </section>

        {/* Integrated AM & PM Protocol Summary */}
        {!isReferralOnly && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b border-neutral-200">
            {(
              [
                { title: "Morning (AM) Sequence", steps: prescription.amRoutine },
                { title: "Evening (PM) Sequence", steps: prescription.pmRoutine },
              ] as const
            ).map((block) => (
              <div
                key={block.title}
                className="border border-neutral-200 rounded-md p-4 bg-neutral-50/30 space-y-2.5"
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-800">
                  {block.title}
                </div>
                <ol className="space-y-2">
                  {block.steps.map((s) => (
                    <li key={`${block.title}-${s.step}`} className="text-xs">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[11px] text-neutral-400">
                          0{s.step}
                        </span>
                        <span className="font-medium text-neutral-900">
                          {s.productOrActive}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 pl-6 mt-0.5">
                        {s.instruction}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </section>
        )}

        {/* Monitoring Milestones & Cryptographic Receipt Footer */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
              Clinical Monitoring Milestones
            </div>
            <div className="space-y-1.5">
              {prescription.monitoringMilestones.map((m) => (
                <div key={m.week} className="text-xs">
                  <span className="font-mono font-medium text-neutral-900">
                    {m.week}:
                  </span>{" "}
                  <span className="text-neutral-600">{m.expectation}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
              Safety Checks Cleared
            </div>
            <ul className="space-y-1 font-mono text-[11px] text-neutral-600">
              {prescription.contraindicationsScreened.map((c) => (
                <li key={c}>✓ {c}</li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="pt-4 border-t border-neutral-200 text-[10px] font-mono text-neutral-500 space-y-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span>
              STAMP CODE: {prescription.stampCode} · RECEIPT:{" "}
              {prescription.receiptId}
            </span>
            <span>HMAC-SHA256: {prescription.hmacSignature.slice(0, 24)}...</span>
          </div>
          <div className="break-all text-neutral-400">
            PAYLOAD DIGEST (SHA-256): {prescription.verificationHash}
          </div>
        </footer>
      </article>
    </div>
  );
}
