"use client";

import React, { useState } from "react";
import { SAMPLE_INCI_PRESETS } from "@/lib/derma/knowledgeBase";
import {
  ClinicalIntake,
  InciAnalysisResult,
  VerifiedPrescription,
} from "@/lib/derma/types";
import { AlertIcon, CheckIcon, FlaskIcon, MoonIcon, SunIcon } from "./Icons";

interface RoutineInciPanelProps {
  prescription: VerifiedPrescription | null;
  intake: ClinicalIntake;
}

export function RoutineInciPanel({
  prescription,
  intake,
}: RoutineInciPanelProps) {
  const [inciText, setInciText] = useState(SAMPLE_INCI_PRESETS[0].inci);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<InciAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeRxNames =
    prescription?.items.map((i) => i.activeName) ?? intake.currentActives;

  const runInciCheck = async (customText?: string) => {
    const payloadText = customText ?? inciText;
    if (!payloadText.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/inci/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inciText: payloadText,
          activeRxNames,
          allergies: intake.safety.allergies,
          pregnantOrNursing:
            intake.safety.pregnantOrNursing || intake.safety.tryingToConceive,
          barrierCompromised:
            intake.barrierStatus === "compromised" ||
            intake.symptoms.burningStinging >= 6,
          acneProne:
            intake.primaryConcerns.includes("inflammatory_acne") ||
            intake.primaryConcerns.includes("comedonal_acne") ||
            intake.skinType === "oily",
          seborrheic: intake.primaryConcerns.includes("seborrheic_flaking"),
        }),
      });
      if (!res.ok) throw new Error("Analysis request failed");
      const data = (await res.json()) as InciAnalysisResult;
      setAnalysis(data);
    } catch {
      setError("Could not evaluate INCI ingredient list.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-neutral-200">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
          Derma Solution · Routine Architecture & Formulation Audit
        </div>
        <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
          AM/PM Layering Protocol & INCI Ingredient Conflict Checker
        </h2>
        <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
          Verify any cleanser, serum, sunscreen, or moisturizer against your
          active prescription, barrier integrity, allergies, and pregnancy
          clearance.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5">
            <div className="flex items-center gap-2 text-sm font-medium text-neutral-900">
              <SunIcon className="w-4 h-4" />
              <span>Morning Protocol (AM)</span>
            </div>
            <span className="tabular-nums text-[10px] text-neutral-500">
              {prescription ? prescription.rxId : "Baseline Protective"}
            </span>
          </div>
          {prescription && prescription.amRoutine.length > 0 ? (
            <ol className="space-y-2.5">
              {prescription.amRoutine.map((s) => (
                <li
                  key={`am-${s.step}`}
                  className="border border-neutral-200 rounded-md p-3 bg-neutral-50/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-900">
                      0{s.step}. {s.productOrActive}
                    </span>
                    <span className="tabular-nums text-[10px] text-neutral-500">
                      {s.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-600 mt-1">
                    {s.instruction}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xs text-neutral-500 py-6 text-center">
              Complete a consultation to populate your Rx-synced morning routine,
              or use the INCI conflict checker below.
            </p>
          )}
        </div>

        <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5">
            <div className="flex items-center gap-2 text-sm font-medium text-neutral-900">
              <MoonIcon className="w-4 h-4" />
              <span>Evening Protocol (PM)</span>
            </div>
            <span className="tabular-nums text-[10px] text-neutral-500">
              {prescription ? "Rx Active Timing" : "Baseline Recovery"}
            </span>
          </div>
          {prescription && prescription.pmRoutine.length > 0 ? (
            <ol className="space-y-2.5">
              {prescription.pmRoutine.map((s) => (
                <li
                  key={`pm-${s.step}`}
                  className="border border-neutral-200 rounded-md p-3 bg-neutral-50/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-900">
                      0{s.step}. {s.productOrActive}
                    </span>
                    <span className="tabular-nums text-[10px] text-neutral-500">
                      {s.waitTime ?? s.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-600 mt-1">
                    {s.instruction}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xs text-neutral-500 py-6 text-center">
              Complete a consultation to populate your Rx-synced evening routine.
            </p>
          )}
        </div>
      </div>

      <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-neutral-900">
              <FlaskIcon className="w-4 h-4" />
              <span>INCI Product & Active Compatibility Analyzer</span>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              Cross-checked against:{" "}
              <span className="tabular-nums text-neutral-800">
                {activeRxNames.length > 0
                  ? activeRxNames.join(", ")
                  : "No active Rx selected (general safety check)"}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_INCI_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setInciText(preset.inci);
                  runInciCheck(preset.inci);
                }}
                className="px-2.5 py-1 text-[11px] rounded border border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
              >
                Load: {preset.productType}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          value={inciText}
          onChange={(e) => setInciText(e.target.value)}
          placeholder="Paste comma-separated INCI ingredient list from product packaging..."
          className="w-full rounded-md border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-base sm:text-xs text-neutral-900 focus:outline-none focus:border-neutral-900 focus:bg-white"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-[11px] text-neutral-500">
            Screens comedogenicity (0–5), irritancy, Malassezia triggers,
            allergens & active oxidation clashes.
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => runInciCheck()}
            className="min-h-[38px] px-4 py-2 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50 shrink-0"
          >
            {loading ? "Analyzing INCI..." : "Analyze Ingredients"}
          </button>
        </div>

        {error && (
          <p className="text-xs text-neutral-800 border border-neutral-300 bg-neutral-50 rounded p-3">
            {error}
          </p>
        )}

        {analysis && (
          <div className="pt-4 border-t border-neutral-200 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border border-neutral-200 rounded-md p-3 bg-neutral-50/60">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Compatibility
                </div>
                <div className="tabular-nums text-xl font-semibold text-neutral-900 mt-0.5 tabular-nums">
                  {analysis.compatibilityScore}/100
                </div>
              </div>
              <div className="border border-neutral-200 rounded-md p-3 bg-neutral-50/60">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Verdict
                </div>
                <div className="text-xs font-semibold text-neutral-900 mt-1">
                  {analysis.verdict}
                </div>
              </div>
              <div className="border border-neutral-200 rounded-md p-3 bg-neutral-50/60">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Barrier Impact
                </div>
                <div className="text-xs font-semibold text-neutral-900 mt-1">
                  {analysis.barrierImpact}
                </div>
              </div>
              <div className="border border-neutral-200 rounded-md p-3 bg-neutral-50/60">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Parsed Tokens
                </div>
                <div className="tabular-nums text-sm font-medium text-neutral-900 mt-1 tabular-nums">
                  {analysis.totalIngredients} ingredients
                </div>
              </div>
            </div>

            {analysis.flaggedConflicts.length > 0 && (
              <div className="border border-neutral-900 bg-neutral-50 rounded-md p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
                  <AlertIcon className="w-4 h-4" />
                  <span>Detected Regimen / Clinical Conflicts</span>
                </div>
                <ul className="space-y-1 text-xs text-neutral-800 list-disc pl-5">
                  {analysis.flaggedConflicts.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="md:hidden space-y-2.5">
              {analysis.findings.map((f, idx) => (
                <div
                  key={`m-${f.rawName}-${idx}`}
                  className="border border-neutral-200 rounded-md p-3 bg-white space-y-1.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-neutral-900">{f.rawName}</div>
                      <div className="text-[11px] text-neutral-500">{f.role}</div>
                    </div>
                    <div className="text-[11px] text-neutral-700 tabular-nums shrink-0">
                      C:{f.comedogenicity}/5 · I:{f.irritancy}/5
                    </div>
                  </div>
                  {(f.rxConflicts.length > 0 || f.fragranceOrSensitizer || f.malasseziaFlag || f.pregnancyCaution) && (
                    <div className="flex flex-wrap gap-1">
                      {f.rxConflicts.length > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-900 text-white">
                          CONFLICT
                        </span>
                      )}
                      {f.fragranceOrSensitizer && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 bg-neutral-100 text-neutral-800">
                          SENSITIZER
                        </span>
                      )}
                      {f.malasseziaFlag && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-200 bg-neutral-50 text-neutral-700">
                          MALASSEZIA
                        </span>
                      )}
                      {f.pregnancyCaution && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 bg-neutral-100 text-neutral-800">
                          PREG-CAUTION
                        </span>
                      )}
                    </div>
                  )}
                  <div className="text-[11px] text-neutral-600">
                    {f.rxConflicts[0] ?? f.note}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto border border-neutral-200 rounded-md">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-[10px] uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-3 py-2">Ingredient</th>
                    <th className="px-3 py-2">Class / Role</th>
                    <th className="px-3 py-2">Comed.</th>
                    <th className="px-3 py-2">Irrit.</th>
                    <th className="px-3 py-2">Flags & Clinical Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {analysis.findings.map((f, idx) => (
                    <tr key={`${f.rawName}-${idx}`} className="bg-white">
                      <td className="px-3 py-2 text-neutral-900 font-medium">
                        {f.rawName}
                      </td>
                      <td className="px-3 py-2 text-neutral-600">{f.role}</td>
                      <td className="px-3 py-2 tabular-nums text-neutral-700">
                        {f.comedogenicity}/5
                      </td>
                      <td className="px-3 py-2 tabular-nums text-neutral-700">
                        {f.irritancy}/5
                      </td>
                      <td className="px-3 py-2 text-neutral-600 space-y-1">
                        <div className="flex flex-wrap gap-1">
                          {f.rxConflicts.length > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-900 text-white">
                              CONFLICT
                            </span>
                          )}
                          {f.fragranceOrSensitizer && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 bg-neutral-100 text-neutral-800">
                              SENSITIZER
                            </span>
                          )}
                          {f.malasseziaFlag && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-200 bg-neutral-50 text-neutral-700">
                              MALASSEZIA
                            </span>
                          )}
                          {f.pregnancyCaution && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 bg-neutral-100 text-neutral-800">
                              PREG-CAUTION
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {f.rxConflicts[0] ?? f.note}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 rounded-md p-3 text-xs text-neutral-700 space-y-1">
              {analysis.recommendations.map((rec) => (
                <div key={rec} className="flex items-start gap-2">
                  <CheckIcon className="w-3.5 h-3.5 text-neutral-900 mt-0.5 shrink-0" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
