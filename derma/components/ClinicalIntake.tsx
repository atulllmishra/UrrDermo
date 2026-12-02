"use client";

import React, { useMemo } from "react";
import {
  ALLERGY_OPTIONS,
  CONCERN_OPTIONS,
  CURRENT_ACTIVES_OPTIONS,
  FITZPATRICK_INFO,
} from "@/lib/derma/knowledgeBase";
import { extractClinicalSignals } from "@/lib/derma/nlpExtractor";
import {
  BarrierStatus,
  ClinicalIntake as ClinicalIntakeData,
  ConcernCategory,
  DurationBand,
  FacialZoneId,
  FitzpatrickType,
  LesionCountBand,
  OnsetPattern,
  OpticalTelemetry,
  SkinType,
} from "@/lib/derma/types";
import { FaceZoneMap } from "./FaceZoneMap";
import { AlertIcon, ArrowRightIcon, CheckIcon } from "./Icons";

interface ClinicalIntakeProps {
  intake: ClinicalIntakeData;
  telemetry: OpticalTelemetry | null;
  submitting: boolean;
  errorMessage: string | null;
  onChange: (next: ClinicalIntakeData) => void;
  onBack: () => void;
  onSubmit: () => void;
}

export function ClinicalIntake({
  intake,
  telemetry,
  submitting,
  errorMessage,
  onChange,
  onBack,
  onSubmit,
}: ClinicalIntakeProps) {
  const nlp = useMemo(
    () => extractClinicalSignals(intake.description),
    [intake.description]
  );

  const toggleZone = (zone: FacialZoneId) => {
    const exists = intake.affectedZones.includes(zone);
    onChange({
      ...intake,
      affectedZones: exists
        ? intake.affectedZones.filter((z) => z !== zone)
        : [...intake.affectedZones, zone],
    });
  };

  const toggleConcern = (concern: ConcernCategory) => {
    const exists = intake.primaryConcerns.includes(concern);
    onChange({
      ...intake,
      primaryConcerns: exists
        ? intake.primaryConcerns.filter((c) => c !== concern)
        : [...intake.primaryConcerns, concern],
    });
  };

  const toggleActive = (active: string) => {
    const exists = intake.currentActives.includes(active);
    onChange({
      ...intake,
      currentActives: exists
        ? intake.currentActives.filter((a) => a !== active)
        : [...intake.currentActives, active],
    });
  };

  const toggleAllergy = (allergy: string) => {
    if (allergy === "No Known Drug Allergies (NKDA)") {
      onChange({
        ...intake,
        safety: { ...intake.safety, allergies: [allergy] },
      });
      return;
    }
    const filtered = intake.safety.allergies.filter(
      (a) => a !== "No Known Drug Allergies (NKDA)"
    );
    const exists = filtered.includes(allergy);
    const next = exists
      ? filtered.filter((a) => a !== allergy)
      : [...filtered, allergy];
    onChange({
      ...intake,
      safety: {
        ...intake.safety,
        allergies: next.length ? next : ["No Known Drug Allergies (NKDA)"],
      },
    });
  };

  const applyNlpSuggestions = () => {
    const mergedZones = Array.from(
      new Set([
        ...intake.affectedZones,
        ...nlp.matchedZones.map((z) => z.zone),
      ])
    );
    const mergedConcerns = Array.from(
      new Set([
        ...intake.primaryConcerns,
        ...nlp.matchedMorphologies.map((m) => m.category),
      ])
    );
    onChange({
      ...intake,
      affectedZones: mergedZones,
      primaryConcerns: mergedConcerns,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Step 02 · Clinical Description & Data Extraction
          </div>
          <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
            Describe Face Concerns, Regimen & Safety Screening
          </h2>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
            Natural-language descriptions are automatically parsed for lesion
            morphology, triggers, and safety contraindications alongside
            structured clinical telemetry.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
          >
            Back to Scan
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onSubmit}
            className="px-4 py-2 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <span>
              {submitting ? "Synthesizing Rx..." : "Run Clinical Evaluation"}
            </span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="border border-neutral-900 bg-neutral-50 rounded-md px-4 py-3 text-xs text-neutral-900 flex items-center gap-2">
          <AlertIcon className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Section A: Free-Text Symptom Description + Live NLP Extractor */}
      <section className="border border-neutral-200 rounded-lg bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-neutral-900">
              1. Describe Your Facial Skin Problems
            </h3>
            <p className="text-xs text-neutral-500">
              Include location, texture (bumps, cysts, flat red/dark marks,
              flaking), pain/itch/stinging, triggers, and recent products.
            </p>
          </div>
          {(nlp.matchedZones.length > 0 || nlp.matchedMorphologies.length > 0) && (
            <button
              type="button"
              onClick={applyNlpSuggestions}
              className="px-2.5 py-1.5 rounded border border-neutral-300 bg-neutral-50 text-[11px] font-medium text-neutral-800 hover:bg-neutral-100 shrink-0"
            >
              Auto-Tag Extracted Fields
            </button>
          )}
        </div>

        <textarea
          rows={4}
          value={intake.description}
          onChange={(e) => onChange({ ...intake, description: e.target.value })}
          placeholder="Example: Painful deep bumps along my jawline before my period, lingering flat red marks on cheeks, forehead gets oily by noon, and salicylic acid stings..."
          className="w-full rounded-md border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 focus:bg-white transition-colors"
        />

        {/* Real-time NLP Extraction Display */}
        <div className="border-t border-neutral-200 pt-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 mb-2">
            Real-Time Extracted Clinical Signals
          </div>
          {nlp.matchedMorphologies.length === 0 &&
          nlp.matchedZones.length === 0 &&
          nlp.matchedTriggers.length === 0 &&
          nlp.matchedSymptoms.length === 0 &&
          nlp.matchedSafetyCues.length === 0 ? (
            <p className="text-xs text-neutral-400">
              Start typing above — morphologies, anatomical zones, triggers, and
              safety flags will be extracted automatically.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {nlp.matchedMorphologies.map((m) => (
                <span
                  key={m.category}
                  className="px-2 py-1 rounded bg-neutral-900 text-white text-[11px] font-mono"
                >
                  Morphology: {m.label}
                </span>
              ))}
              {nlp.matchedZones.map((z) => (
                <span
                  key={z.zone}
                  className="px-2 py-1 rounded bg-neutral-100 border border-neutral-300 text-neutral-800 text-[11px] font-mono"
                >
                  Zone: {z.zone.replace("_", " ")}
                </span>
              ))}
              {nlp.matchedTriggers.map((t) => (
                <span
                  key={t}
                  className="px-2 py-1 rounded bg-white border border-neutral-200 text-neutral-700 text-[11px]"
                >
                  Trigger: {t}
                </span>
              ))}
              {nlp.matchedSymptoms.map((s) => (
                <span
                  key={s}
                  className="px-2 py-1 rounded bg-white border border-neutral-200 text-neutral-700 text-[11px]"
                >
                  Symptom: {s}
                </span>
              ))}
              {nlp.matchedSafetyCues.map((c) => (
                <span
                  key={c.label}
                  className="px-2 py-1 rounded border border-neutral-900 bg-neutral-100 text-neutral-900 text-[11px] font-medium inline-flex items-center gap-1"
                >
                  <AlertIcon className="w-3 h-3" />
                  {c.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section B: Interactive Anatomical Face Mapping */}
      <section className="border border-neutral-200 rounded-lg bg-white p-5 space-y-4">
        <div>
          <h3 className="text-sm font-medium text-neutral-900">
            2. Facial Zone Distribution
          </h3>
          <p className="text-xs text-neutral-500">
            Select every anatomical region showing lesions, flushing, flaking,
            or hyperpigmentation.
          </p>
        </div>
        <FaceZoneMap
          selectedZones={intake.affectedZones}
          onToggleZone={toggleZone}
          zoneMetrics={telemetry?.zoneMetrics}
        />
      </section>

      {/* Section C: Structured Concerns, Severity & Chronology */}
      <section className="border border-neutral-200 rounded-lg bg-white p-5 space-y-5">
        <div>
          <h3 className="text-sm font-medium text-neutral-900">
            3. Primary Concerns, Morphology & Timeline
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {CONCERN_OPTIONS.map((opt) => {
            const active = intake.primaryConcerns.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleConcern(opt.id)}
                className={`p-2.5 rounded-md border text-left transition-colors ${
                  active
                    ? "bg-neutral-900 text-white border-neutral-900"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium">{opt.label}</span>
                  {active && <CheckIcon className="w-3.5 h-3.5 shrink-0" />}
                </div>
                <div
                  className={`text-[10px] font-mono mt-0.5 ${
                    active ? "text-neutral-300" : "text-neutral-400"
                  }`}
                >
                  {opt.clinicalTag}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-200">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Active Lesion Count
            </label>
            <select
              value={intake.lesionCount}
              onChange={(e) =>
                onChange({
                  ...intake,
                  lesionCount: e.target.value as LesionCountBand,
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="0-5">0–5 lesions (Minimal / Macular)</option>
              <option value="6-15">6–15 lesions (Mild–Moderate)</option>
              <option value="16-30">16–30 lesions (Moderate)</option>
              <option value="30+">30+ lesions (Extensive)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Condition Duration
            </label>
            <select
              value={intake.duration}
              onChange={(e) =>
                onChange({
                  ...intake,
                  duration: e.target.value as DurationBand,
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="under_2_weeks">Under 2 weeks (Acute)</option>
              <option value="2_to_8_weeks">2–8 weeks (Subacute)</option>
              <option value="2_to_6_months">2–6 months</option>
              <option value="over_6_months">Over 6 months (Chronic)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Onset & Flare Pattern
            </label>
            <select
              value={intake.onsetPattern}
              onChange={(e) =>
                onChange({
                  ...intake,
                  onsetPattern: e.target.value as OnsetPattern,
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="sudden_flare">Sudden onset / Trigger flare</option>
              <option value="gradual_progression">Gradual progression</option>
              <option value="cyclical_hormonal">Cyclical / Monthly hormonal</option>
              <option value="chronic_persistent">Chronic persistent baseline</option>
            </select>
          </div>
        </div>

        {/* Symptom Severity Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-neutral-200">
          {(
            [
              ["painTenderness", "Pain / Deep Tenderness"],
              ["itchPruritus", "Itch / Pruritus"],
              ["burningStinging", "Burning / Product Stinging"],
              ["tightnessFlaking", "Tightness / Flaking"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-700 font-medium">{label}</span>
                <span className="font-mono text-neutral-900 tabular-nums">
                  {intake.symptoms[key]}/10
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                value={intake.symptoms[key]}
                onChange={(e) =>
                  onChange({
                    ...intake,
                    symptoms: {
                      ...intake.symptoms,
                      [key]: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-neutral-900 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Section D: Patient Identification, Phototype & Current Regimen Audit */}
      <section className="border border-neutral-200 rounded-lg bg-white p-5 space-y-5">
        <div>
          <h3 className="text-sm font-medium text-neutral-900">
            4. Patient Identification, Skin Profile & Current Regimen Audit
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Included directly on the authenticated prescription and clinic receipt.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Patient Full Name
            </label>
            <input
              type="text"
              value={intake.patientName}
              onChange={(e) => {
                const name = e.target.value;
                const initials = name
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((p) => p[0].toUpperCase())
                  .join(".");
                onChange({
                  ...intake,
                  patientName: name,
                  patientInitials: initials || intake.patientInitials,
                });
              }}
              placeholder="e.g. Aarohi Mehta"
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Age (Years)
            </label>
            <input
              type="text"
              maxLength={3}
              value={intake.exactAge}
              onChange={(e) =>
                onChange({ ...intake, exactAge: e.target.value.replace(/[^0-9]/g, "") })
              }
              placeholder="e.g. 28"
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs font-mono text-neutral-900 focus:outline-none focus:border-neutral-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Biological Sex
            </label>
            <select
              value={intake.biologicalSex}
              onChange={(e) =>
                onChange({
                  ...intake,
                  biologicalSex: e.target.value as ClinicalIntakeData["biologicalSex"],
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="intersex_unspecified">Other / Prefer not to say</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-neutral-100">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Contact / Email Ref
            </label>
            <input
              type="text"
              value={intake.patientContact}
              onChange={(e) =>
                onChange({ ...intake, patientContact: e.target.value })
              }
              placeholder="patient@email.com"
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Age Bracket
            </label>
            <select
              value={intake.ageGroup}
              onChange={(e) =>
                onChange({
                  ...intake,
                  ageGroup: e.target.value as ClinicalIntakeData["ageGroup"],
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="13-17">13–17</option>
              <option value="18-24">18–24</option>
              <option value="25-34">25–34</option>
              <option value="35-44">35–44</option>
              <option value="45-54">45–54</option>
              <option value="55+">55+</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Skin Type
            </label>
            <select
              value={intake.skinType}
              onChange={(e) =>
                onChange({ ...intake, skinType: e.target.value as SkinType })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="oily">Oily</option>
              <option value="combination">Combination</option>
              <option value="normal">Normal</option>
              <option value="dry">Dry</option>
              <option value="sensitive">Sensitive / Reactive</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Barrier Integrity
            </label>
            <select
              value={intake.barrierStatus}
              onChange={(e) =>
                onChange({
                  ...intake,
                  barrierStatus: e.target.value as BarrierStatus,
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="intact">Intact (Tolerates actives)</option>
              <option value="sensitized">Mildly Sensitized</option>
              <option value="compromised">Compromised (Stings easily)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Fitzpatrick Phototype
            </label>
            <select
              value={intake.fitzpatrick}
              onChange={(e) =>
                onChange({
                  ...intake,
                  fitzpatrick: e.target.value as FitzpatrickType,
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              {(Object.keys(FITZPATRICK_INFO) as FitzpatrickType[]).map((ft) => (
                <option key={ft} value={ft}>
                  {FITZPATRICK_INFO[ft].label} — {FITZPATRICK_INFO[ft].description}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Current Actives */}
        <div className="pt-2 border-t border-neutral-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
              Current Skincare Actives & Medications Used
            </span>
            <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={intake.usesDailySpf}
                onChange={(e) =>
                  onChange({ ...intake, usesDailySpf: e.target.checked })
                }
                className="accent-neutral-900"
              />
              <span>Uses daily SPF 30+</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CURRENT_ACTIVES_OPTIONS.map((act) => {
              const active = intake.currentActives.includes(act);
              return (
                <button
                  key={act}
                  type="button"
                  onClick={() => toggleActive(act)}
                  className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                    active
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {act}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section E: Safety, Contraindications & Lifestyle */}
      <section className="border border-neutral-200 rounded-lg bg-white p-5 space-y-5">
        <div>
          <h3 className="text-sm font-medium text-neutral-900">
            5. Medical Contraindications, Allergies & Lifestyle Telemetry
          </h3>
          <p className="text-xs text-neutral-500">
            Mandatory safety clearance checked before issuing any verified
            topical prescription.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(
            [
              [
                "pregnantOrNursing",
                "Currently pregnant or breastfeeding (excludes retinoids / hydroquinone)",
              ],
              [
                "tryingToConceive",
                "Trying to conceive within next 90 days",
              ],
              [
                "topicalSteroidUse",
                "Used hydrocortisone or prescription steroid cream on face recently",
              ],
              [
                "recentProcedures",
                "Chemical peel, microneedling, or laser within last 14 days",
              ],
              [
                "suspiciousChangingLesion",
                "Red Flag: Asymmetric, bleeding, or rapidly changing dark mole/lesion",
              ],
              [
                "systemicSymptoms",
                "Red Flag: Fever, rapidly spreading warmth/swelling, or severe facial pain",
              ],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className={`flex items-start gap-2.5 p-2.5 rounded-md border text-xs cursor-pointer transition-colors ${
                intake.safety[key]
                  ? "border-neutral-900 bg-neutral-50 text-neutral-900 font-medium"
                  : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
              }`}
            >
              <input
                type="checkbox"
                checked={intake.safety[key]}
                onChange={(e) =>
                  onChange({
                    ...intake,
                    safety: { ...intake.safety, [key]: e.target.checked },
                  })
                }
                className="mt-0.5 accent-neutral-900"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="pt-2 border-t border-neutral-200 space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
            Known Allergies & Sensitivities
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ALLERGY_OPTIONS.map((allergy) => {
              const active = intake.safety.allergies.includes(allergy);
              return (
                <button
                  key={allergy}
                  type="button"
                  onClick={() => toggleAllergy(allergy)}
                  className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                    active
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {allergy}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-neutral-200">
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Daily UV Exposure
            </label>
            <select
              value={intake.lifestyle.uvExposure}
              onChange={(e) =>
                onChange({
                  ...intake,
                  lifestyle: {
                    ...intake.lifestyle,
                    uvExposure: e.target.value as "low" | "moderate" | "high",
                  },
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="low">Low (&lt;30 min/day)</option>
              <option value="moderate">Moderate (30–90 min/day)</option>
              <option value="high">High (2+ hrs outdoors)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Climate / Humidity
            </label>
            <select
              value={intake.lifestyle.climate}
              onChange={(e) =>
                onChange({
                  ...intake,
                  lifestyle: {
                    ...intake.lifestyle,
                    climate: e.target.value as "humid" | "temperate" | "dry_cold",
                  },
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="temperate">Temperate</option>
              <option value="humid">Hot / Humid</option>
              <option value="dry_cold">Dry / Cold</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              Sleep Duration
            </label>
            <select
              value={intake.lifestyle.sleepHours}
              onChange={(e) =>
                onChange({
                  ...intake,
                  lifestyle: {
                    ...intake.lifestyle,
                    sleepHours: e.target.value as "<6h" | "6-7h" | "7-9h",
                  },
                })
              }
              className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            >
              <option value="<6h">&lt; 6 hours</option>
              <option value="6-7h">6–7 hours</option>
              <option value="7-9h">7–9 hours</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 mb-1.5">
              <span>Stress Index</span>
              <span className="font-mono text-neutral-900">
                {intake.lifestyle.stressLevel}/5
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={intake.lifestyle.stressLevel}
              onChange={(e) =>
                onChange({
                  ...intake,
                  lifestyle: {
                    ...intake.lifestyle,
                    stressLevel: Number(e.target.value),
                  },
                })
              }
              className="w-full accent-neutral-900 mt-1.5 cursor-pointer"
            />
          </div>
        </div>
      </section>

      {/* Bottom Submit Action */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2.5 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
        >
          Back to Optical Scan
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={onSubmit}
          className="px-5 py-2.5 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50 inline-flex items-center gap-2"
        >
          <span>
            {submitting
              ? "Synthesizing Assessment & Signing Rx..."
              : "Generate Assessment & Verified Prescription"}
          </span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
