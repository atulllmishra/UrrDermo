import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { AssessmentView } from "./src/components/AssessmentView";
import { ConditionsView } from "./src/components/ConditionsView";
import { IntakeView } from "./src/components/IntakeView";
import { PrescriptionView } from "./src/components/PrescriptionView";
import { RoutineInciView } from "./src/components/RoutineInciView";
import { ScannerView } from "./src/components/ScannerView";
import { TrackerView } from "./src/components/TrackerView";
import { VerifyView } from "./src/components/VerifyView";
import {
  DEFAULT_API_URL,
  evaluateConsultationMobile,
} from "./src/core/expoServices";
import { ClinicalDemoCase, ConditionGuideItem } from "./src/core/knowledgeBase";
import {
  CapturedScanAngle,
  ClinicalAssessment,
  ClinicalIntake,
  ConsultationStep,
  OpticalTelemetry,
  TrackerEntry,
  VerifiedPrescription,
  WorkspaceTab,
} from "./src/core/types";
import { COLORS } from "./src/theme";

const DEFAULT_INTAKE: ClinicalIntake = {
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

const TRACKER_KEY = "urrdermo_expo_tracker_v1";
const API_URL_KEY = "urrdermo_expo_api_url_v1";

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: "consultation", label: "Scan & Rx" },
  { id: "routine", label: "Routine" },
  { id: "conditions", label: "Atlas" },
  { id: "tracker", label: "Tracker" },
  { id: "verify", label: "Verify" },
];

const STEPS: { id: ConsultationStep; label: string }[] = [
  { id: "scan", label: "01 Scan" },
  { id: "intake", label: "02 Intake" },
  { id: "assessment", label: "03 Triage" },
  { id: "prescription", label: "04 Rx" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("consultation");
  const [step, setStep] = useState<ConsultationStep>("scan");
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);

  const [telemetry, setTelemetry] = useState<OpticalTelemetry | null>(null);
  const [angles, setAngles] = useState<CapturedScanAngle[]>([]);
  const [intake, setIntake] = useState<ClinicalIntake>(DEFAULT_INTAKE);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [assessment, setAssessment] = useState<ClinicalAssessment | null>(null);
  const [prescription, setPrescription] = useState<VerifiedPrescription | null>(
    null
  );
  const [recentPrescriptions, setRecentPrescriptions] = useState<
    VerifiedPrescription[]
  >([]);
  const [trackerEntries, setTrackerEntries] = useState<TrackerEntry[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(TRACKER_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as TrackerEntry[];
          if (Array.isArray(parsed)) setTrackerEntries(parsed);
        } catch {
        }
      }
    });
    AsyncStorage.getItem(API_URL_KEY).then((url) => {
      if (url) setApiUrl(url);
    });
  }, []);

  const persistTracker = (next: TrackerEntry[]) => {
    setTrackerEntries(next);
    AsyncStorage.setItem(TRACKER_KEY, JSON.stringify(next)).catch(() => {});
  };

  const handleApiUrlChange = (url: string) => {
    setApiUrl(url);
    AsyncStorage.setItem(API_URL_KEY, url).catch(() => {});
  };

  const runEvaluation = async (
    targetIntake: ClinicalIntake,
    targetTelemetry: OpticalTelemetry | null,
    targetStep: ConsultationStep
  ) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const { response } = await evaluateConsultationMobile({
        apiUrl,
        intake: targetIntake,
        telemetry: targetTelemetry,
      });
      setAssessment(response.assessment);
      setPrescription(response.prescription);
      setRecentPrescriptions((prev) => [
        response.prescription,
        ...prev.filter((p) => p.rxId !== response.prescription.rxId),
      ]);
      setStep(targetStep);
    } catch {
      setSubmitError("Unable to evaluate clinical intake.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDemoCase = (demo: ClinicalDemoCase, autoGenerate: boolean) => {
    const nextTelemetry: OpticalTelemetry = {
      ...demo.telemetry,
      capturedAt: new Date().toISOString(),
    };
    setTelemetry(nextTelemetry);
    setAngles([]);
    setIntake(demo.intake);
    setAssessment(null);
    setPrescription(null);
    if (autoGenerate) {
      void runEvaluation(demo.intake, nextTelemetry, "prescription");
    } else {
      setStep("intake");
    }
  };

  const handleLoadCondition = (cond: ConditionGuideItem) => {
    setIntake((prev) => ({
      ...prev,
      affectedZones: cond.preferredZones,
      primaryConcerns: cond.presetConcerns,
      description:
        prev.description.trim() ||
        `Symptoms matching ${cond.name}: ${cond.hallmarkSigns[0]}.`,
    }));
    setActiveTab("consultation");
    setStep("intake");
  };

  const alreadySaved = Boolean(
    prescription &&
      trackerEntries.some((entry) => entry.rxId === prescription.rxId)
  );

  const saveToTracker = () => {
    if (!assessment || !prescription || alreadySaved) return;
    const entry: TrackerEntry = {
      id: `TRK-${Date.now()}`,
      createdAt: assessment.generatedAt,
      rxId: prescription.rxId,
      primaryCondition: assessment.primaryCondition.name,
      overallSkinHealth: assessment.axisScores.overallSkinHealth,
      erythemaIndex:
        telemetry?.erythemaIndex ?? assessment.axisScores.inflammatoryLoad,
      melaninVariance:
        telemetry?.melaninVariance ??
        100 - assessment.axisScores.pigmentUniformity,
      barrierIntegrity: assessment.axisScores.barrierIntegrity,
      inflammatoryLoad: assessment.axisScores.inflammatoryLoad,
      lesionCount: intake.lesionCount,
      notes: intake.description.slice(0, 140),
      triggersLogged: [],
      snapshotDataUrl: telemetry?.snapshotDataUrl,
    };
    persistTracker([entry, ...trackerEntries]);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={["top", "left", "right"]}>
        <StatusBar style="dark" />

        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoLetter}>U</Text>
            </View>
            <Text style={styles.brandTitle}>UrrDermo</Text>
            <Text style={styles.brandSub}>AI DERMATOLOGY</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabStrip}
          >
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {activeTab === "consultation" && (
            <View style={{ gap: 14 }}>
              <View style={styles.stepperRow}>
                {STEPS.map((s) => {
                  const current = step === s.id;
                  const enabled =
                    s.id === "scan" ||
                    s.id === "intake" ||
                    Boolean(assessment && prescription);
                  return (
                    <Pressable
                      key={s.id}
                      disabled={!enabled}
                      onPress={() => enabled && setStep(s.id)}
                      style={[
                        styles.stepPill,
                        current && styles.stepPillCurrent,
                        !enabled && { opacity: 0.4 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepText,
                          current && styles.stepTextCurrent,
                        ]}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {step === "scan" && (
                <ScannerView
                  telemetry={telemetry}
                  angles={angles}
                  generatingRx={submitting}
                  onTelemetryChange={(next) => {
                    setTelemetry(next);
                    if (next) {
                      setIntake((p) => ({
                        ...p,
                        fitzpatrick: next.estimatedFitzpatrick,
                      }));
                    }
                  }}
                  onAnglesChange={setAngles}
                  onLoadDemoCase={handleLoadDemoCase}
                  onNext={() => setStep("intake")}
                />
              )}

              {step === "intake" && (
                <IntakeView
                  intake={intake}
                  telemetry={telemetry}
                  submitting={submitting}
                  errorMessage={submitError}
                  onChange={setIntake}
                  onBack={() => setStep("scan")}
                  onSubmit={() => {
                    if (
                      !intake.description.trim() &&
                      intake.primaryConcerns.length === 0 &&
                      intake.affectedZones.length === 0
                    ) {
                      setSubmitError(
                        "Describe your skin issue, map a facial zone, or pick a concern."
                      );
                      return;
                    }
                    void runEvaluation(intake, telemetry, "assessment");
                  }}
                />
              )}

              {step === "assessment" && assessment && prescription && (
                <AssessmentView
                  assessment={assessment}
                  prescription={prescription}
                  onBackToIntake={() => setStep("intake")}
                  onProceedToRx={() => setStep("prescription")}
                />
              )}

              {step === "prescription" && prescription && (
                <PrescriptionView
                  prescription={prescription}
                  apiUrl={apiUrl}
                  alreadySavedToTracker={alreadySaved}
                  onSaveToTracker={saveToTracker}
                  onOpenRoutine={() => setActiveTab("routine")}
                  onBack={() => setStep("assessment")}
                />
              )}
            </View>
          )}

          {activeTab === "routine" && (
            <RoutineInciView
              prescription={prescription}
              intake={intake}
              apiUrl={apiUrl}
            />
          )}

          {activeTab === "conditions" && (
            <ConditionsView onLoadCondition={handleLoadCondition} />
          )}

          {activeTab === "tracker" && (
            <TrackerView
              entries={trackerEntries}
              onAddManual={(e) => persistTracker([e, ...trackerEntries])}
              onClear={() => persistTracker([])}
            />
          )}

          {activeTab === "verify" && (
            <VerifyView
              apiUrl={apiUrl}
              onApiUrlChange={handleApiUrlChange}
              recentPrescriptions={recentPrescriptions}
            />
          )}

          <Text style={styles.disclaimer}>
            UrrDermo Clinical Decision Support · Consult a board-certified
            dermatologist for urgent lesions or systemic therapy.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoBadge: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: COLORS.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.ink,
  },
  brandSub: {
    fontSize: 11,
    color: COLORS.subtle,
    letterSpacing: 0.7,
  },
  tabStrip: {
    gap: 6,
  },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabBtnActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "500",
    color: COLORS.secondary,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  stepperRow: {
    flexDirection: "row",
    gap: 6,
  },
  stepPill: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: "center",
    backgroundColor: COLORS.white,
  },
  stepPillCurrent: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surface,
  },
  stepText: {
    fontSize: 11,
    fontWeight: "500",
    color: COLORS.muted,
  },
  stepTextCurrent: {
    color: COLORS.ink,
    fontWeight: "600",
  },
  disclaimer: {
    fontSize: 11,
    color: COLORS.subtle,
    textAlign: "center",
    paddingTop: 8,
  },
});
