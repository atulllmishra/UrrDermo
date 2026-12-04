import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ClinicalAssessment, VerifiedPrescription } from "../core/types";
import { COLORS, ui } from "../theme";

interface AssessmentViewProps {
  assessment: ClinicalAssessment;
  prescription: VerifiedPrescription;
  onBackToIntake: () => void;
  onProceedToRx: () => void;
}

export function AssessmentView({
  assessment,
  prescription,
  onBackToIntake,
  onProceedToRx,
}: AssessmentViewProps) {
  const isUrgent = assessment.triageStatus === "urgent_in_person_referral";

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.eyebrow}>Step 03 · Clinical Synthesis</Text>
        <Text style={ui.h2}>{assessment.primaryCondition.name}</Text>
        <Text style={ui.small}>
          ICD-10 {assessment.primaryCondition.icdCode} ·{" "}
          {assessment.primaryCondition.confidence}% match · Rx{" "}
          {prescription.rxId}
        </Text>
        <Text style={ui.body}>{assessment.primaryCondition.summary}</Text>

        <View
          style={[
            ui.softBox,
            isUrgent && { borderColor: COLORS.ink, backgroundColor: "#F5F5F5" },
          ]}
        >
          <Text style={[ui.h3, { textTransform: "uppercase", fontSize: 11 }]}>
            {assessment.triageStatus.replace(/_/g, " ")}
          </Text>
          <Text style={ui.small}>{assessment.triageReason}</Text>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={ui.eyebrow}>Evidence Drivers</Text>
          {assessment.primaryCondition.evidenceDrivers.map((d) => (
            <Text key={d} style={ui.body}>
              • {d}
            </Text>
          ))}
        </View>
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>Composite Skin Health Scorecard</Text>
        <Text style={styles.bigScore}>
          {assessment.axisScores.overallSkinHealth}/100
        </Text>
        {[
          ["Inflammatory Load", assessment.axisScores.inflammatoryLoad],
          ["Pigment Uniformity", assessment.axisScores.pigmentUniformity],
          ["Barrier Integrity", assessment.axisScores.barrierIntegrity],
          ["Sebum Balance", assessment.axisScores.sebumBalance],
        ].map(([label, val]) => (
          <View key={String(label)} style={{ gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text style={ui.small}>{label}</Text>
              <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink }]}>
                {val}/100
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Number(val)}%` }]} />
            </View>
          </View>
        ))}
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>Safety &amp; Contraindication Audit</Text>
        {assessment.safetyAudit.map((entry) => (
          <View key={entry.rule} style={ui.softBox}>
            <View style={styles.rowBetween}>
              <Text style={[ui.h3, { flex: 1 }]}>{entry.rule}</Text>
              <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink }]}>
                {entry.status.replace(/_/g, " ").toUpperCase()}
              </Text>
            </View>
            <Text style={ui.small}>{entry.detail}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable onPress={onBackToIntake} style={[ui.btnSecondary, { flex: 1 }]}>
          <Text style={ui.btnSecondaryText}>Edit Intake</Text>
        </Pressable>
        <Pressable onPress={onProceedToRx} style={[ui.btnPrimary, { flex: 2 }]}>
          <Text style={ui.btnPrimaryText}>
            {isUrgent ? "View Referral Directive →" : "Open Verified Rx →"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bigScore: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.ink,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  track: {
    height: 6,
    borderRadius: 99,
    backgroundColor: COLORS.mutedSurface,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: COLORS.ink,
    borderRadius: 99,
  },
});
