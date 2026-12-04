"use client";

import React, { useState, useSyncExternalStore } from "react";
import { ClinicalDemoCase, ConditionGuideItem } from "@/lib/derma/knowledgeBase";
import {
  CapturedScanAngle,
  ClinicalAssessment,
  ClinicalIntake as ClinicalIntakeData,
  ConsultationResponse,
  ConsultationStep,
  OpticalTelemetry,
  TrackerEntry,
  VerifiedPrescription,
  WorkspaceTab,
} from "@/lib/derma/types";
import { ClinicalAssessmentView } from "./ClinicalAssessmentView";
import { ClinicalIntake } from "./ClinicalIntake";
import { ConditionsLibrary } from "./ConditionsLibrary";
import { FaceScanner } from "./FaceScanner";
import {
  BookIcon,
  FlaskIcon,
  ScanIcon,
  ShieldCheckIcon,
  TrendIcon,
} from "./Icons";
import { ProgressTracker } from "./ProgressTracker";
import { RoutineInciPanel } from "./RoutineInciPanel";
import { VerifiedPrescriptionView } from "./VerifiedPrescriptionView";
import { VerifyRxPanel } from "./VerifyRxPanel";

const DEFAULT_INTAKE: ClinicalIntakeData = {
  patientName: "",
  patientInitials: "PT",
  exactAge: "",
  patientContact: "",
  ageGroup: "25-34",
  biologicalSex: "female",
  description: "",
  affectedZones: [],
  primaryConcerns: [],
  lesionCount: "6-15",
  duration: "2_to_6_months",
  onsetPattern: "gradual_progression",
  symptoms: {
    painTenderness: 2,
    itchPruritus: 1,
    burningStinging: 1,
    tightnessFlaking: 2,
  },
  skinType: "combination",
  fitzpatrick: "III",
  barrierStatus: "intact",
  currentActives: [],
  usesDailySpf: true,
  cleanserStyle: "gentle_hydrating",
  safety: {
    pregnantOrNursing: false,
    tryingToConceive: false,
    allergies: ["No Known Drug Allergies (NKDA)"],
    recentProcedures: false,
    topicalSteroidUse: false,
    keloidHistory: false,
    suspiciousChangingLesion: false,
    systemicSymptoms: false,
  },
  lifestyle: {
    uvExposure: "moderate",
    stressLevel: 3,
    sleepHours: "7-9h",
    climate: "temperate",
    maskOrFriction: false,
  },
};

const TRACKER_STORAGE_KEY = "urrdermo_tracker_entries_v1";
const EMPTY_ENTRIES: TrackerEntry[] = [];
let cachedRawTracker: string | null = null;
let cachedParsedTracker: TrackerEntry[] = EMPTY_ENTRIES;
const trackerListeners = new Set<() => void>();

function subscribeTracker(cb: () => void): () => void {
  trackerListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === TRACKER_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    trackerListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getTrackerSnapshot(): TrackerEntry[] {
  if (typeof window === "undefined") return EMPTY_ENTRIES;
  const raw = window.localStorage.getItem(TRACKER_STORAGE_KEY);
  if (raw === cachedRawTracker) return cachedParsedTracker;
  cachedRawTracker = raw;
  if (!raw) {
    cachedParsedTracker = EMPTY_ENTRIES;
    return cachedParsedTracker;
  }
  try {
    const parsed = JSON.parse(raw) as TrackerEntry[];
    cachedParsedTracker = Array.isArray(parsed) ? parsed : EMPTY_ENTRIES;
  } catch {
    cachedParsedTracker = EMPTY_ENTRIES;
  }
  return cachedParsedTracker;
}

function getTrackerServerSnapshot(): TrackerEntry[] {
  return EMPTY_ENTRIES;
}

function writeTrackerEntries(entries: TrackerEntry[]) {
  const serialized = JSON.stringify(entries);
  window.localStorage.setItem(TRACKER_STORAGE_KEY, serialized);
  cachedRawTracker = serialized;
  cachedParsedTracker = entries;
  trackerListeners.forEach((cb) => cb());
}

const TABS: {
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "consultation", label: "Scan & Rx", icon: ScanIcon },
  { id: "routine", label: "Routine & INCI", icon: FlaskIcon },
  { id: "conditions", label: "Conditions", icon: BookIcon },
  { id: "tracker", label: "Tracker", icon: TrendIcon },
  { id: "verify", label: "Verify Rx", icon: ShieldCheckIcon },
];

const CONSULT_STEPS: { id: ConsultationStep; number: string; label: string }[] = [
  { id: "scan", number: "01", label: "Face Scan" },
  { id: "intake", number: "02", label: "Describe & Extract" },
  { id: "assessment", number: "03", label: "Clinical Synthesis" },
  { id: "prescription", number: "04", label: "Verified Rx" },
];

export function DermaWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("consultation");
  const [step, setStep] = useState<ConsultationStep>("scan");

  const [telemetry, setTelemetry] = useState<OpticalTelemetry | null>(null);
  const [angles, setAngles] = useState<CapturedScanAngle[]>([]);
  const [intake, setIntake] = useState<ClinicalIntakeData>(DEFAULT_INTAKE);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [assessment, setAssessment] = useState<ClinicalAssessment | null>(null);
  const [prescription, setPrescription] = useState<VerifiedPrescription | null>(
    null
  );
  const [recentPrescriptions, setRecentPrescriptions] = useState<
    VerifiedPrescription[]
  >([]);

  const trackerEntries = useSyncExternalStore(
    subscribeTracker,
    getTrackerSnapshot,
    getTrackerServerSnapshot
  );

  const handleTelemetryChange = (nextTelemetry: OpticalTelemetry | null) => {
    setTelemetry(nextTelemetry);
    if (nextTelemetry) {
      setIntake((prev) => ({
        ...prev,
        fitzpatrick: nextTelemetry.estimatedFitzpatrick,
      }));
    }
  };

  const executeEvaluation = async (
    targetIntake: ClinicalIntakeData,
    targetTelemetry: OpticalTelemetry | null,
    targetStep: ConsultationStep
  ) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/consultations/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intake: targetIntake, telemetry: targetTelemetry }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error ?? "Evaluation request failed");
      }
      const data = (await res.json()) as ConsultationResponse;
      setAssessment(data.assessment);
      setPrescription(data.prescription);
      setRecentPrescriptions((prev) => [
        data.prescription,
        ...prev.filter((p) => p.rxId !== data.prescription.rxId),
      ]);
      setStep(targetStep);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to complete consultation."
      );
      setStep("intake");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDemoCase = (
    demo: ClinicalDemoCase,
    dataUrl: string,
    autoGenerate = false
  ) => {
    const now = new Date().toISOString();
    const angleEntry: CapturedScanAngle = {
      id: `demo-${demo.id}-${Date.now()}`,
      angle: "front",
      dataUrl,
      width: 480,
      height: 560,
      capturedAt: now,
    };
    const nextTelemetry: OpticalTelemetry = {
      ...demo.telemetry,
      capturedAt: now,
      snapshotDataUrl: dataUrl,
    };
    setAngles([angleEntry]);
    setTelemetry(nextTelemetry);
    setIntake(demo.intake);
    setAssessment(null);
    setPrescription(null);
    if (autoGenerate) {
      void executeEvaluation(demo.intake, nextTelemetry, "prescription");
    } else {
      setStep("intake");
    }
  };

  const handleLoadConditionIntoIntake = (cond: ConditionGuideItem) => {
    setIntake((prev) => ({
      ...prev,
      affectedZones: cond.preferredZones,
      primaryConcerns: cond.presetConcerns,
      description:
        prev.description.trim() ||
        `Experiencing symptoms matching ${cond.name}: ${cond.hallmarkSigns[0]}.`,
    }));
    setActiveTab("consultation");
    setStep("intake");
  };

  const handleRunEvaluation = async () => {
    setSubmitError(null);
    if (
      !intake.description.trim() &&
      intake.primaryConcerns.length === 0 &&
      intake.affectedZones.length === 0
    ) {
      setSubmitError(
        "Please describe your facial problem, map at least one zone, or select a primary concern."
      );
      return;
    }

    await executeEvaluation(intake, telemetry, "assessment");
  };

  const alreadySavedToTracker = Boolean(
    prescription &&
      trackerEntries.some((entry) => entry.rxId === prescription.rxId)
  );

  const handleSaveToTracker = () => {
    if (!assessment || !prescription || alreadySavedToTracker) return;
    const entry: TrackerEntry = {
      id: `TRK-${Date.now()}`,
      createdAt: assessment.generatedAt,
      rxId: prescription.rxId,
      primaryCondition: assessment.primaryCondition.name,
      overallSkinHealth: assessment.axisScores.overallSkinHealth,
      erythemaIndex: telemetry?.erythemaIndex ?? assessment.axisScores.inflammatoryLoad,
      melaninVariance: telemetry?.melaninVariance ?? 100 - assessment.axisScores.pigmentUniformity,
      barrierIntegrity: assessment.axisScores.barrierIntegrity,
      inflammatoryLoad: assessment.axisScores.inflammatoryLoad,
      lesionCount: intake.lesionCount,
      notes: intake.description.slice(0, 140),
      triggersLogged: [],
      snapshotDataUrl: telemetry?.snapshotDataUrl,
    };
    writeTrackerEntries([entry, ...trackerEntries]);
  };

  const canNavigateToStep = (target: ConsultationStep) => {
    if (target === "scan" || target === "intake") return true;
    return Boolean(assessment && prescription);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <header className="print:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 md:py-0 md:h-14 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded border border-neutral-900 bg-neutral-900 text-white flex items-center justify-center text-xs font-semibold">
                U
              </div>
              <div className="leading-none">
                <span className="text-sm font-semibold tracking-tight text-neutral-900">
                  UrrDermo
                </span>
                <span className="hidden sm:inline-block ml-2 text-[11px] font-medium tracking-wider text-neutral-400">
                  CLINICAL AI DERMATOLOGY
                </span>
              </div>
            </div>
          </div>

          <nav
            aria-label="Primary Derma Modules"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 md:pb-0 -mx-1 px-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                    active
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === "consultation" && (
          <div className="space-y-6">
            <div className="print:hidden grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CONSULT_STEPS.map((s) => {
                const isCurrent = step === s.id;
                const enabled = canNavigateToStep(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!enabled}
                    onClick={() => enabled && setStep(s.id)}
                    className={`px-3 py-2.5 rounded-md border text-left transition-colors ${
                      isCurrent
                        ? "border-neutral-900 bg-white text-neutral-900"
                        : enabled
                          ? "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
                          : "border-neutral-200 bg-neutral-50/60 text-neutral-400 cursor-not-allowed"
                    }`}
                  >
                    <div className="text-[10px] tracking-wider opacity-70 tabular-nums">
                      STEP {s.number}
                    </div>
                    <div className="text-xs font-medium mt-0.5">{s.label}</div>
                  </button>
                );
              })}
            </div>

            {step === "scan" && (
              <FaceScanner
                telemetry={telemetry}
                angles={angles}
                generatingRx={submitting}
                onTelemetryChange={handleTelemetryChange}
                onAnglesChange={setAngles}
                onLoadDemoCase={handleLoadDemoCase}
                onNext={() => setStep("intake")}
              />
            )}

            {step === "intake" && (
              <ClinicalIntake
                intake={intake}
                telemetry={telemetry}
                submitting={submitting}
                errorMessage={submitError}
                onChange={setIntake}
                onBack={() => setStep("scan")}
                onSubmit={handleRunEvaluation}
              />
            )}

            {step === "assessment" && assessment && prescription && (
              <ClinicalAssessmentView
                assessment={assessment}
                prescription={prescription}
                onBackToIntake={() => setStep("intake")}
                onProceedToRx={() => setStep("prescription")}
              />
            )}

            {step === "prescription" && prescription && (
              <VerifiedPrescriptionView
                prescription={prescription}
                alreadySavedToTracker={alreadySavedToTracker}
                onSaveToTracker={handleSaveToTracker}
                onOpenRoutineTab={() => setActiveTab("routine")}
                onBackToAssessment={() => setStep("assessment")}
              />
            )}
          </div>
        )}

        {activeTab === "routine" && (
          <RoutineInciPanel prescription={prescription} intake={intake} />
        )}

        {activeTab === "conditions" && (
          <ConditionsLibrary
            onLoadConditionIntoIntake={handleLoadConditionIntoIntake}
          />
        )}

        {activeTab === "tracker" && (
          <ProgressTracker
            entries={trackerEntries}
            onAddManualLog={(entry) =>
              writeTrackerEntries([entry, ...trackerEntries])
            }
            onClearEntries={() => writeTrackerEntries([])}
          />
        )}

        {activeTab === "verify" && (
          <VerifyRxPanel recentPrescriptions={recentPrescriptions} />
        )}
      </main>

      <footer className="print:hidden border-t border-neutral-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-neutral-500">
          <div>
            UrrDermo Clinical Protocol · Structured optical telemetry, NLP
            extraction & SHA-256 verified dermatology triage.
          </div>
          <div className="text-[11px] text-neutral-400">
            Clinical decision support only — consult a licensed dermatologist for
            in-person biopsy, oral isotretinoin, or urgent care.
          </div>
        </div>
      </footer>
    </div>
  );
}
