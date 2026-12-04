import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { checkInciMobile } from "../core/expoServices";
import { SAMPLE_INCI_PRESETS } from "../core/knowledgeBase";
import {
  ClinicalIntake,
  InciAnalysisResult,
  VerifiedPrescription,
} from "../core/types";
import { COLORS, ui } from "../theme";

interface RoutineInciViewProps {
  prescription: VerifiedPrescription | null;
  intake: ClinicalIntake;
  apiUrl: string;
}

export function RoutineInciView({
  prescription,
  intake,
  apiUrl,
}: RoutineInciViewProps) {
  const [inciText, setInciText] = useState(SAMPLE_INCI_PRESETS[0].inci);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InciAnalysisResult | null>(null);

  const activeRxNames =
    prescription?.items.map((i) => i.activeName) ?? intake.currentActives;

  const analyze = async (custom?: string) => {
    const text = (custom ?? inciText).trim();
    if (!text) return;
    setLoading(true);
    try {
      const data = await checkInciMobile({
        apiUrl,
        inciText: text,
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
      });
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.eyebrow}>Morning &amp; Evening Sequence</Text>
        <Text style={ui.h2}>Rx-Synced Routine Protocol</Text>
        {prescription ? (
          <>
            <View style={ui.softBox}>
              <Text style={ui.h3}>AM Routine</Text>
              {prescription.amRoutine.map((s) => (
                <Text key={`am-${s.step}`} style={ui.small}>
                  0{s.step}. {s.productOrActive} — {s.instruction}
                </Text>
              ))}
            </View>
            <View style={ui.softBox}>
              <Text style={ui.h3}>PM Routine</Text>
              {prescription.pmRoutine.map((s) => (
                <Text key={`pm-${s.step}`} style={ui.small}>
                  0{s.step}. {s.productOrActive} — {s.instruction}
                </Text>
              ))}
            </View>
          </>
        ) : (
          <Text style={ui.small}>
            Complete a consultation or load a demo preset to populate your
            personalized AM/PM layering schedule.
          </Text>
        )}
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>INCI Product &amp; Conflict Analyzer</Text>
        <Text style={ui.h3}>Check Cosmetic Ingredient List</Text>
        <View style={ui.chipRow}>
          {SAMPLE_INCI_PRESETS.map((p) => (
            <Pressable
              key={p.label}
              onPress={() => {
                setInciText(p.inci);
                analyze(p.inci);
              }}
              style={ui.chip}
            >
              <Text style={ui.chipText}>Load: {p.productType}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          multiline
          numberOfLines={3}
          value={inciText}
          onChangeText={setInciText}
          placeholder="Paste comma-separated INCI ingredients..."
          placeholderTextColor={COLORS.subtle}
          style={[ui.input, { minHeight: 82, textAlignVertical: "top" }]}
        />

        <Pressable
          onPress={() => analyze()}
          disabled={loading}
          style={[ui.btnPrimary, { opacity: loading ? 0.6 : 1 }]}
        >
          <Text style={ui.btnPrimaryText}>
            {loading ? "Analyzing INCI..." : "Analyze Ingredients"}
          </Text>
        </Pressable>

        {result && (
          <View style={{ gap: 10, paddingTop: 6 }}>
            <View style={styles.summaryRow}>
              <View style={[ui.softBox, { flex: 1 }]}>
                <Text style={ui.eyebrow}>Score</Text>
                <Text style={ui.h2}>{result.compatibilityScore}/100</Text>
              </View>
              <View style={[ui.softBox, { flex: 1 }]}>
                <Text style={ui.eyebrow}>Verdict</Text>
                <Text style={ui.h3}>{result.verdict}</Text>
                <Text style={ui.small}>{result.barrierImpact}</Text>
              </View>
            </View>

            {result.flaggedConflicts.length > 0 && (
              <View style={[ui.softBox, { borderColor: COLORS.ink }]}>
                <Text style={ui.h3}>Detected Conflicts</Text>
                {result.flaggedConflicts.map((c) => (
                  <Text key={c} style={ui.small}>
                    • {c}
                  </Text>
                ))}
              </View>
            )}

            {result.findings.map((f, idx) => (
              <View key={`${f.rawName}-${idx}`} style={ui.softBox}>
                <View style={styles.summaryRow}>
                  <Text style={[ui.h3, { flex: 1 }]}>{f.rawName}</Text>
                  <Text style={ui.small}>
                    C:{f.comedogenicity}/5 · I:{f.irritancy}/5
                  </Text>
                </View>
                <Text style={ui.small}>{f.role}</Text>
                <Text style={ui.small}>{f.rxConflicts[0] ?? f.note}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "space-between",
  },
});
