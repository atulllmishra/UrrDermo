import React, { useMemo } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import {
  ALLERGY_OPTIONS,
  CONCERN_OPTIONS,
  CURRENT_ACTIVES_OPTIONS,
} from "../core/knowledgeBase";
import { extractClinicalSignals } from "../core/nlpExtractor";
import {
  BarrierStatus,
  ClinicalIntake,
  ConcernCategory,
  DurationBand,
  FacialZoneId,
  FitzpatrickType,
  LesionCountBand,
  OnsetPattern,
  OpticalTelemetry,
  SkinType,
} from "../core/types";
import { COLORS, ui } from "../theme";
import { FaceZoneMapSvg } from "./FaceZoneMapSvg";

interface IntakeViewProps {
  intake: ClinicalIntake;
  telemetry: OpticalTelemetry | null;
  submitting: boolean;
  errorMessage: string | null;
  onChange: (next: ClinicalIntake) => void;
  onBack: () => void;
  onSubmit: () => void;
}

const LESION_OPTS: LesionCountBand[] = ["0-5", "6-15", "16-30", "30+"];
const DURATION_OPTS: { id: DurationBand; label: string }[] = [
  { id: "under_2_weeks", label: "< 2 wks" },
  { id: "2_to_8_weeks", label: "2–8 wks" },
  { id: "2_to_6_months", label: "2–6 mos" },
  { id: "over_6_months", label: "6+ mos" },
];
const ONSET_OPTS: { id: OnsetPattern; label: string }[] = [
  { id: "sudden_flare", label: "Sudden" },
  { id: "gradual_progression", label: "Gradual" },
  { id: "cyclical_hormonal", label: "Hormonal" },
  { id: "chronic_persistent", label: "Chronic" },
];
const SKIN_TYPES: SkinType[] = [
  "oily",
  "combination",
  "normal",
  "dry",
  "sensitive",
];
const FITZ_OPTS: FitzpatrickType[] = ["I", "II", "III", "IV", "V", "VI"];
const BARRIER_OPTS: BarrierStatus[] = ["intact", "sensitized", "compromised"];

export function IntakeView({
  intake,
  telemetry,
  submitting,
  errorMessage,
  onChange,
  onBack,
  onSubmit,
}: IntakeViewProps) {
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

  const toggleActive = (act: string) => {
    const exists = intake.currentActives.includes(act);
    onChange({
      ...intake,
      currentActives: exists
        ? intake.currentActives.filter((a) => a !== act)
        : [...intake.currentActives, act],
    });
  };

  const toggleAllergy = (allergy: string) => {
    if (allergy === "No Known Drug Allergies (NKDA)") {
      onChange({ ...intake, safety: { ...intake.safety, allergies: [allergy] } });
      return;
    }
    const base = intake.safety.allergies.filter(
      (a) => a !== "No Known Drug Allergies (NKDA)"
    );
    const exists = base.includes(allergy);
    const next = exists ? base.filter((a) => a !== allergy) : [...base, allergy];
    onChange({
      ...intake,
      safety: {
        ...intake.safety,
        allergies: next.length ? next : ["No Known Drug Allergies (NKDA)"],
      },
    });
  };

  const applyNlp = () => {
    onChange({
      ...intake,
      affectedZones: Array.from(
        new Set([...intake.affectedZones, ...nlp.matchedZones.map((z) => z.zone)])
      ),
      primaryConcerns: Array.from(
        new Set([
          ...intake.primaryConcerns,
          ...nlp.matchedMorphologies.map((m) => m.category),
        ])
      ),
    });
  };

  const updateSymptom = (
    key: keyof ClinicalIntake["symptoms"],
    delta: number
  ) => {
    const next = Math.max(0, Math.min(10, intake.symptoms[key] + delta));
    onChange({
      ...intake,
      symptoms: { ...intake.symptoms, [key]: next },
    });
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.eyebrow}>Step 02 · Clinical Intake &amp; Extraction</Text>
        <Text style={ui.h2}>Describe Problems &amp; Clinical Profile</Text>
        {errorMessage && (
          <View style={[ui.softBox, { borderColor: COLORS.ink }]}>
            <Text style={[ui.small, { color: COLORS.ink, fontWeight: "600" }]}>
              {errorMessage}
            </Text>
          </View>
        )}

        <View style={{ gap: 6 }}>
          <View style={styles.rowBetween}>
            <Text style={ui.h3}>1. Facial Problem Description</Text>
            {(nlp.matchedZones.length > 0 ||
              nlp.matchedMorphologies.length > 0) && (
              <Pressable onPress={applyNlp} style={ui.chip}>
                <Text style={ui.chipText}>Auto-Tag Extracted</Text>
              </Pressable>
            )}
          </View>
          <TextInput
            multiline
            numberOfLines={4}
            value={intake.description}
            onChangeText={(text) => onChange({ ...intake, description: text })}
            placeholder="Describe bumps, cysts, dark/red marks, flaking, itching, stinging, and triggers..."
            placeholderTextColor={COLORS.subtle}
            style={[ui.input, { minHeight: 96, textAlignVertical: "top" }]}
          />
          {(nlp.matchedMorphologies.length > 0 ||
            nlp.matchedZones.length > 0 ||
            nlp.matchedTriggers.length > 0) && (
            <View style={ui.chipRow}>
              {nlp.matchedMorphologies.map((m) => (
                <View key={m.category} style={[ui.chip, ui.chipActive]}>
                  <Text style={[ui.chipText, ui.chipTextActive]}>
                    {m.label}
                  </Text>
                </View>
              ))}
              {nlp.matchedTriggers.map((t) => (
                <View key={t} style={ui.chip}>
                  <Text style={ui.chipText}>Trigger: {t}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      <View style={ui.card}>
        <Text style={ui.h3}>2. Anatomical Facial Zone Mapping</Text>
        <FaceZoneMapSvg
          selectedZones={intake.affectedZones}
          onToggleZone={toggleZone}
          zoneMetrics={telemetry?.zoneMetrics}
        />
      </View>

      <View style={ui.card}>
        <Text style={ui.h3}>3. Primary Concerns, Burden &amp; Symptoms</Text>
        <View style={ui.chipRow}>
          {CONCERN_OPTIONS.map((opt) => {
            const active = intake.primaryConcerns.includes(opt.id);
            return (
              <Pressable
                key={opt.id}
                onPress={() => toggleConcern(opt.id)}
                style={[ui.chip, active && ui.chipActive]}
              >
                <Text style={[ui.chipText, active && ui.chipTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={ui.eyebrow}>Active Lesion Count</Text>
        <View style={ui.chipRow}>
          {LESION_OPTS.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => onChange({ ...intake, lesionCount: opt })}
              style={[ui.chip, intake.lesionCount === opt && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.lesionCount === opt && ui.chipTextActive,
                ]}
              >
                {opt}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={ui.eyebrow}>Duration &amp; Flare Pattern</Text>
        <View style={ui.chipRow}>
          {DURATION_OPTS.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => onChange({ ...intake, duration: d.id })}
              style={[ui.chip, intake.duration === d.id && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.duration === d.id && ui.chipTextActive,
                ]}
              >
                {d.label}
              </Text>
            </Pressable>
          ))}
          {ONSET_OPTS.map((o) => (
            <Pressable
              key={o.id}
              onPress={() => onChange({ ...intake, onsetPattern: o.id })}
              style={[ui.chip, intake.onsetPattern === o.id && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.onsetPattern === o.id && ui.chipTextActive,
                ]}
              >
                {o.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={ui.eyebrow}>Symptom Severity (0–10)</Text>
        {(
          [
            ["painTenderness", "Pain / Tenderness"],
            ["itchPruritus", "Itch / Pruritus"],
            ["burningStinging", "Burning / Stinging"],
            ["tightnessFlaking", "Tightness / Flaking"],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.stepperRow}>
            <Text style={[ui.body, { flex: 1 }]}>{label}</Text>
            <View style={styles.stepperControls}>
              <Pressable
                onPress={() => updateSymptom(key, -1)}
                style={styles.stepBtn}
              >
                <Text style={styles.stepBtnText}>−</Text>
              </Pressable>
              <Text style={styles.stepVal}>{intake.symptoms[key]}/10</Text>
              <Pressable
                onPress={() => updateSymptom(key, 1)}
                style={styles.stepBtn}
              >
                <Text style={styles.stepBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      <View style={ui.card}>
        <Text style={ui.h3}>4. Patient Record &amp; Skin Telemetry</Text>
        <TextInput
          value={intake.patientName}
          onChangeText={(text) => {
            const initials = text
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .map((p) => p[0].toUpperCase())
              .join(".");
            onChange({
              ...intake,
              patientName: text,
              patientInitials: initials || intake.patientInitials,
            });
          }}
          placeholder="Patient Full Name (e.g. Aarohi Mehta)"
          placeholderTextColor={COLORS.subtle}
          style={ui.input}
        />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            value={intake.exactAge}
            keyboardType="numeric"
            maxLength={3}
            onChangeText={(text) =>
              onChange({ ...intake, exactAge: text.replace(/[^0-9]/g, "") })
            }
            placeholder="Age (yrs)"
            placeholderTextColor={COLORS.subtle}
            style={[ui.input, { flex: 1 }]}
          />
          <TextInput
            value={intake.patientContact}
            onChangeText={(text) =>
              onChange({ ...intake, patientContact: text })
            }
            placeholder="Contact / Email"
            placeholderTextColor={COLORS.subtle}
            style={[ui.input, { flex: 2 }]}
          />
        </View>

        <Text style={ui.eyebrow}>Biological Sex &amp; Skin Type</Text>
        <View style={ui.chipRow}>
          {(
            [
              ["female", "Female"],
              ["male", "Male"],
              ["intersex_unspecified", "Other"],
            ] as const
          ).map(([sex, label]) => (
            <Pressable
              key={sex}
              onPress={() => onChange({ ...intake, biologicalSex: sex })}
              style={[ui.chip, intake.biologicalSex === sex && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.biologicalSex === sex && ui.chipTextActive,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={ui.chipRow}>
          {SKIN_TYPES.map((st) => (
            <Pressable
              key={st}
              onPress={() => onChange({ ...intake, skinType: st })}
              style={[ui.chip, intake.skinType === st && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.skinType === st && ui.chipTextActive,
                ]}
              >
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={ui.eyebrow}>Fitzpatrick Type &amp; Barrier Status</Text>
        <View style={ui.chipRow}>
          {FITZ_OPTS.map((ft) => (
            <Pressable
              key={ft}
              onPress={() => onChange({ ...intake, fitzpatrick: ft })}
              style={[ui.chip, intake.fitzpatrick === ft && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.fitzpatrick === ft && ui.chipTextActive,
                ]}
              >
                Type {ft}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={ui.chipRow}>
          {BARRIER_OPTS.map((b) => (
            <Pressable
              key={b}
              onPress={() => onChange({ ...intake, barrierStatus: b })}
              style={[ui.chip, intake.barrierStatus === b && ui.chipActive]}
            >
              <Text
                style={[
                  ui.chipText,
                  intake.barrierStatus === b && ui.chipTextActive,
                ]}
              >
                Barrier: {b}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={ui.eyebrow}>Current Skincare Actives</Text>
        <View style={ui.chipRow}>
          {CURRENT_ACTIVES_OPTIONS.map((act) => {
            const active = intake.currentActives.includes(act);
            return (
              <Pressable
                key={act}
                onPress={() => toggleActive(act)}
                style={[ui.chip, active && ui.chipActive]}
              >
                <Text style={[ui.chipText, active && ui.chipTextActive]}>
                  {act}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={ui.card}>
        <Text style={ui.h3}>5. Safety Screening &amp; Allergies</Text>
        {(
          [
            ["pregnantOrNursing", "Pregnant or breastfeeding"],
            ["tryingToConceive", "Trying to conceive within 90 days"],
            ["topicalSteroidUse", "Recent facial steroid / hydrocortisone use"],
            ["recentProcedures", "Peel or laser in past 14 days"],
            [
              "suspiciousChangingLesion",
              "Red flag: Bleeding / evolving dark mole",
            ],
            [
              "systemicSymptoms",
              "Red flag: Fever or rapidly spreading swelling",
            ],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.switchRow}>
            <Text style={[ui.body, { flex: 1, paddingRight: 8 }]}>{label}</Text>
            <Switch
              value={intake.safety[key]}
              trackColor={{ false: COLORS.border, true: COLORS.ink }}
              thumbColor={COLORS.white}
              onValueChange={(val) =>
                onChange({
                  ...intake,
                  safety: { ...intake.safety, [key]: val },
                })
              }
            />
          </View>
        ))}

        <Text style={ui.eyebrow}>Allergies</Text>
        <View style={ui.chipRow}>
          {ALLERGY_OPTIONS.map((allergy) => {
            const active = intake.safety.allergies.includes(allergy);
            return (
              <Pressable
                key={allergy}
                onPress={() => toggleAllergy(allergy)}
                style={[ui.chip, active && ui.chipActive]}
              >
                <Text style={[ui.chipText, active && ui.chipTextActive]}>
                  {allergy}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable onPress={onBack} style={[ui.btnSecondary, { flex: 1 }]}>
          <Text style={ui.btnSecondaryText}>Back to Scan</Text>
        </Pressable>
        <Pressable
          onPress={onSubmit}
          disabled={submitting}
          style={[ui.btnPrimary, { flex: 2, opacity: submitting ? 0.6 : 1 }]}
        >
          <Text style={ui.btnPrimaryText}>
            {submitting ? "Generating Rx..." : "Generate Verified Rx →"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  stepperControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    fontSize: 16,
    color: COLORS.ink,
    fontWeight: "600",
  },
  stepVal: {
    width: 40,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.ink,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.mutedSurface,
  },
});
