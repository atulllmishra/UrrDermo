"use client";

import React from "react";
import { ClinicalAssessment, VerifiedPrescription } from "@/lib/derma/types";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  ShieldCheckIcon,
} from "./Icons";

interface ClinicalAssessmentViewProps {
  assessment: ClinicalAssessment;
  prescription: VerifiedPrescription;
  onBackToIntake: () => void;
  onProceedToRx: () => void;
}

export function ClinicalAssessmentView({
  assessment,
  prescription,
  onBackToIntake,
  onProceedToRx,
}: ClinicalAssessmentViewProps) {
  const isUrgent = assessment.triageStatus === "urgent_in_person_referral";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Step 03 · Multi-Modal Clinical Synthesis
          </div>
          <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
            Dermatological Assessment & Safety Clearance
          </h2>
          <p className="text-xs font-mono text-neutral-500 mt-1">
            {assessment.id} · {assessment.aiNarrativeModel}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToIntake}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
          >
            Edit Intake
          </button>
          <button
            type="button"
            onClick={onProceedToRx}
            className="px-4 py-2 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 inline-flex items-center gap-1.5"
          >
            <span>
              {isUrgent
                ? "View Clinical Referral Directive"
                : "View Site-Verified Prescription"}
            </span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Triage Status Banner */}
      <div
        className={`rounded-lg border p-4 flex items-start gap-3 ${
          isUrgent
            ? "border-neutral-900 bg-neutral-100"
            : "border-neutral-200 bg-neutral-50"
        }`}
      >
        <div className="mt-0.5 text-neutral-900 shrink-0">
          {isUrgent ? (
            <AlertIcon className="w-5 h-5" />
          ) : (
            <ShieldCheckIcon className="w-5 h-5" />
          )}
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-neutral-900">
              {assessment.triageStatus.replace(/_/g, " ")}
            </span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-neutral-200 text-neutral-700">
              Rx ID: {prescription.rxId}
            </span>
          </div>
          <p className="text-xs text-neutral-700 leading-relaxed">
            {assessment.triageReason}
          </p>
        </div>
      </div>

      {/* Primary Impression + 4-Axis Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-3">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Primary Clinical Impression
                </div>
                <h3 className="text-lg font-medium text-neutral-900 mt-1">
                  {assessment.primaryCondition.name}
                </h3>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono text-xs text-neutral-500">
                  ICD-10 {assessment.primaryCondition.icdCode}
                </div>
                <div className="font-mono text-sm font-semibold text-neutral-900 mt-0.5 tabular-nums">
                  {assessment.primaryCondition.confidence}% match
                </div>
              </div>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              {assessment.primaryCondition.summary}
            </p>

            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-2">
                Attribution Drivers (Scan + Description)
              </div>
              <ul className="space-y-1.5">
                {assessment.primaryCondition.evidenceDrivers.map((d) => (
                  <li
                    key={d}
                    className="text-xs text-neutral-800 flex items-start gap-2"
                  >
                    <CheckIcon className="w-3.5 h-3.5 text-neutral-900 mt-0.5 shrink-0" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            {assessment.secondaryConditions.length > 0 && (
              <div className="pt-3 border-t border-neutral-200 space-y-2.5">
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                  Secondary / Overlapping Differentials
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {assessment.secondaryConditions.map((sec) => (
                    <div
                      key={sec.id}
                      className="border border-neutral-200 rounded-md p-3 bg-neutral-50/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-neutral-900">
                          {sec.name}
                        </span>
                        <span className="font-mono text-[11px] text-neutral-500 tabular-nums shrink-0">
                          {sec.confidence}%
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500 mt-1">
                        {sec.evidenceDrivers[0]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Zone Breakdown */}
          <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
              Anatomical Zone Telemetry
            </div>
            {assessment.zoneFindings.length === 0 ? (
              <p className="text-xs text-neutral-500">
                Generalized facial assessment (no specific focal zone marked).
              </p>
            ) : (
              <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-md">
                {assessment.zoneFindings.map((zf) => (
                  <div
                    key={zf.zone}
                    className="px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-medium text-neutral-900">
                        {zf.label}
                      </span>
                      <div className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                        {zf.finding}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded border border-neutral-200 bg-neutral-50 text-neutral-700 shrink-0">
                      {zf.intensity}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Axis Scorecard & Safety Audit */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-4">
            <div className="flex items-baseline justify-between border-b border-neutral-200 pb-3">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Composite Skin Health Index
                </div>
                <div className="text-3xl font-semibold tracking-tight text-neutral-900 font-mono tabular-nums mt-1">
                  {assessment.axisScores.overallSkinHealth}
                  <span className="text-sm font-normal text-neutral-400">
                    /100
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-neutral-500">
                Baseline Triage Score
              </span>
            </div>

            <div className="space-y-3">
              {[
                {
                  label: "Inflammatory Load (Lower is calmer)",
                  value: assessment.axisScores.inflammatoryLoad,
                },
                {
                  label: "Pigment & Tone Uniformity",
                  value: assessment.axisScores.pigmentUniformity,
                },
                {
                  label: "Epidermal Barrier Integrity",
                  value: assessment.axisScores.barrierIntegrity,
                },
                {
                  label: "Sebum & Pore Balance",
                  value: assessment.axisScores.sebumBalance,
                },
              ].map((axis) => (
                <div key={axis.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-700">{axis.label}</span>
                    <span className="font-mono text-neutral-900 tabular-nums">
                      {axis.value}/100
                    </span>
                  </div>
                  <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-neutral-900 rounded-full"
                      style={{ width: `${axis.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Safety Audit Log */}
          <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
              Clinical Safety & Contraindication Audit
            </div>
            <div className="space-y-2">
              {assessment.safetyAudit.map((entry) => (
                <div
                  key={entry.rule}
                  className="border border-neutral-200 rounded-md p-3 bg-neutral-50/50 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-900">
                      {entry.rule}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded border uppercase ${
                        entry.status === "urgent_escalation"
                          ? "bg-neutral-900 text-white border-neutral-900"
                          : entry.status === "excluded_contraindication"
                            ? "bg-neutral-200 text-neutral-900 border-neutral-300"
                            : "bg-white text-neutral-600 border-neutral-200"
                      }`}
                    >
                      {entry.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-600 leading-relaxed">
                    {entry.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Patient Guidance & Extracted Trace */}
          <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
              Clinical Adherence Notes
            </div>
            <ul className="space-y-1.5 text-xs text-neutral-700 list-disc pl-4">
              {assessment.patientGuidance.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <div className="pt-2 border-t border-neutral-200">
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-neutral-400 mb-1.5">
                Extracted Signal Trace
              </div>
              <div className="space-y-1">
                {assessment.extractedSignalsSummary.map((sig) => (
                  <div
                    key={sig}
                    className="font-mono text-[10px] text-neutral-500"
                  >
                    • {sig}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
