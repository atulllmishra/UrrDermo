import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useMemo, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Rect, Text as SvgText } from "react-native-svg";
import {
  buildPrescriptionPrintHtml,
  verifyPrescriptionMobile,
} from "../core/expoServices";
import { buildDeterministicQrMatrix } from "../core/qrMatrix";
import { VerificationResult, VerifiedPrescription } from "../core/types";
import { COLORS, ui } from "../theme";

interface PrescriptionViewProps {
  prescription: VerifiedPrescription;
  apiUrl: string;
  alreadySavedToTracker: boolean;
  onSaveToTracker: () => void;
  onOpenRoutine: () => void;
  onBack: () => void;
}

export function PrescriptionView({
  prescription,
  apiUrl,
  alreadySavedToTracker,
  onSaveToTracker,
  onOpenRoutine,
  onBack,
}: PrescriptionViewProps) {
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerificationResult | null>(
    null
  );
  const [exporting, setExporting] = useState(false);

  const qrMatrix = useMemo(
    () => buildDeterministicQrMatrix(prescription.verificationHash, 21),
    [prescription.verificationHash]
  );

  const issuedShort = new Date(prescription.issuedAt).toLocaleDateString();
  const expiresShort = new Date(prescription.expiresAt).toLocaleDateString();
  const isReferral = prescription.status === "REFERRAL_ONLY";

  const authenticate = async () => {
    setVerifying(true);
    try {
      const res = await verifyPrescriptionMobile({
        apiUrl,
        record: prescription,
      });
      setVerifyResult(res);
    } finally {
      setVerifying(false);
    }
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      const html = buildPrescriptionPrintHtml(prescription);
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: `Share ${prescription.rxId}`,
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch {
      Alert.alert("Export Error", "Unable to generate PDF prescription.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.actionsGrid}>
        <Pressable onPress={onBack} style={[ui.btnSecondary, styles.actionBtn]}>
          <Text style={ui.btnSecondaryText}>Back</Text>
        </Pressable>
        <Pressable
          onPress={authenticate}
          disabled={verifying}
          style={[ui.btnSecondary, styles.actionBtn]}
        >
          <Text style={ui.btnSecondaryText}>
            {verifying ? "Checking..." : "Authenticate"}
          </Text>
        </Pressable>
        <Pressable
          onPress={onSaveToTracker}
          disabled={alreadySavedToTracker}
          style={[
            ui.btnSecondary,
            styles.actionBtn,
            alreadySavedToTracker && { opacity: 0.55 },
          ]}
        >
          <Text style={ui.btnSecondaryText}>
            {alreadySavedToTracker ? "Saved ✓" : "Save Tracker"}
          </Text>
        </Pressable>
        <Pressable
          onPress={onOpenRoutine}
          style={[ui.btnSecondary, styles.actionBtn]}
        >
          <Text style={ui.btnSecondaryText}>Routine / INCI</Text>
        </Pressable>
        <Pressable
          onPress={exportPdf}
          disabled={exporting}
          style={[ui.btnPrimary, { width: "100%" }]}
        >
          <Text style={ui.btnPrimaryText}>
            {exporting ? "Generating PDF..." : "Export Authenticated PDF"}
          </Text>
        </Pressable>
      </View>

      {verifyResult && (
        <View style={[ui.softBox, { borderColor: COLORS.ink }]}>
          <Text style={ui.h3}>AUTHENTICATION: {verifyResult.status}</Text>
          <Text style={ui.small}>{verifyResult.message}</Text>
        </View>
      )}

      <View style={ui.card}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={ui.h2}>UrrDermo Clinical Prescription</Text>
            <Text style={ui.small}>
              {prescription.protocolVersion} · {prescription.issuerLabel}
            </Text>
            <View style={{ paddingTop: 6, gap: 2 }}>
              <Text style={styles.metaText}>
                Rx Serial: {prescription.rxId}
              </Text>
              <Text style={styles.metaText}>
                Receipt ID: {prescription.receiptId}
              </Text>
              <Text style={ui.small}>
                Issued: {issuedShort} · Valid: {expiresShort}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.sealRow}>
          <Svg width={104} height={104} viewBox="0 0 120 120">
            <Circle
              cx={60}
              cy={60}
              r={55}
              fill="none"
              stroke="#171717"
              strokeWidth={1.6}
            />
            <Circle
              cx={60}
              cy={60}
              r={49}
              fill="none"
              stroke="#171717"
              strokeWidth={0.7}
              strokeDasharray="3 3"
            />
            <SvgText
              x={60}
              y={35}
              textAnchor="middle"
              fill="#171717"
              fontSize="7.5"
              fontWeight="700"
            >
              URRDERMO CLINIC
            </SvgText>
            <SvgText
              x={60}
              y={54}
              textAnchor="middle"
              fill="#171717"
              fontSize="8.5"
              fontWeight="700"
            >
              {isReferral ? "REFERRAL" : "AUTHENTICATED"}
            </SvgText>
            <SvgText
              x={60}
              y={68}
              textAnchor="middle"
              fill="#171717"
              fontSize="6.5"
            >
              {prescription.rxId.slice(-11)}
            </SvgText>
            <SvgText
              x={60}
              y={80}
              textAnchor="middle"
              fill="#525252"
              fontSize="6.2"
            >
              {prescription.receiptId.slice(-11)}
            </SvgText>
            <SvgText
              x={60}
              y={94}
              textAnchor="middle"
              fill="#737373"
              fontSize="5.8"
            >
              {issuedShort}
            </SvgText>
          </Svg>

          <View style={styles.qrBox}>
            <Svg width={72} height={72} viewBox="0 0 21 21">
              {qrMatrix.map((row, rIdx) =>
                row.map((cell, cIdx) =>
                  cell ? (
                    <Rect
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
            </Svg>
            <Text style={{ fontSize: 10, color: COLORS.muted }}>
              {prescription.verificationHash.slice(0, 10)}
            </Text>
          </View>
        </View>
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>
          Patient Record · {prescription.patientSummary.patientId}
        </Text>
        <View style={ui.softBox}>
          <Text style={ui.h3}>{prescription.patientSummary.fullName}</Text>
          <Text style={ui.small}>
            Age/Sex: {prescription.patientSummary.ageDisplay} ·{" "}
            {prescription.patientSummary.biologicalSex}
          </Text>
          <Text style={ui.small}>
            Skin: {prescription.patientSummary.skinType} · Fitzpatrick{" "}
            {prescription.patientSummary.fitzpatrick} · Barrier{" "}
            {prescription.patientSummary.barrierStatus}
          </Text>
          <Text style={ui.small}>
            Allergies: {prescription.patientSummary.allergies.join(", ")}
          </Text>
          <Text style={ui.small}>
            Clearance:{" "}
            {prescription.patientSummary.pregnancyCleared
              ? "Standard Adult"
              : "Pregnancy-Safe Only"}
          </Text>
          <Text style={[ui.body, { fontWeight: "600", color: COLORS.ink }]}>
            Diagnosis: {prescription.primaryIndication}
          </Text>
          <Text style={ui.small}>
            Zones: {prescription.patientSummary.affectedZones.join(" · ")}
          </Text>
          <Text style={ui.small}>
            Complaint: {prescription.patientSummary.chiefComplaint}
          </Text>
        </View>

        {prescription.scanRecord && (
          <View style={styles.scanRow}>
            {prescription.scanRecord.snapshotDataUrl && (
              <Image
                source={{ uri: prescription.scanRecord.snapshotDataUrl }}
                style={styles.scanThumb}
              />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={ui.eyebrow}>
                Authenticated Face Scan ({prescription.scanRecord.source})
              </Text>
              <Text style={ui.small}>
                Erythema: {prescription.scanRecord.erythemaIndex}/100 · Melanin
                Var: {prescription.scanRecord.melaninVariance}/100
              </Text>
              <Text style={ui.small}>
                Sebum: {prescription.scanRecord.sebumShineIndex}/100 · Texture:{" "}
                {prescription.scanRecord.texturePoreIndex}/100
              </Text>
              <Text style={ui.small}>
                ITA°: {prescription.scanRecord.itaAngleDeg}° · Lighting:{" "}
                {prescription.scanRecord.lightingQuality}
              </Text>
              {prescription.scanRecord.scanImageSha256 && (
                <Text numberOfLines={1} style={{ fontSize: 10, color: COLORS.muted }}>
                  IMG SHA-256: {prescription.scanRecord.scanImageSha256}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>Root Cause &amp; Pathophysiology</Text>
        <Text style={ui.body}>
          {prescription.rootCauseAnalysis.pathophysiology}
        </Text>
        <View style={ui.softBox}>
          <Text style={ui.h3}>Primary Drivers</Text>
          {prescription.rootCauseAnalysis.primaryDrivers.map((d) => (
            <Text key={d} style={ui.small}>
              • {d}
            </Text>
          ))}
        </View>
        <View style={ui.softBox}>
          <Text style={ui.h3}>Aggravating Cofactors</Text>
          {prescription.rootCauseAnalysis.aggravatingFactors.map((a) => (
            <Text key={a} style={ui.small}>
              • {a}
            </Text>
          ))}
        </View>
      </View>

      {!isReferral && (
        <View style={ui.card}>
          <Text style={ui.eyebrow}>
            ℞ Prescribed Actives &amp; Compositions ({prescription.items.length})
          </Text>
          {prescription.items.map((item, idx) => (
            <View key={item.id} style={ui.softBox}>
              <View style={styles.headerRow}>
                <Text style={[ui.h3, { flex: 1 }]}>
                  0{idx + 1}. {item.activeName} ({item.concentration})
                </Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.timing}</Text>
                </View>
              </View>
              <Text style={ui.small}>
                <Text style={{ fontWeight: "600", color: COLORS.ink }}>
                  Composition:{" "}
                </Text>
                {item.composition}
              </Text>
              <Text style={ui.small}>
                <Text style={{ fontWeight: "600", color: COLORS.ink }}>
                  Mechanism:{" "}
                </Text>
                {item.mechanism}
              </Text>
              <Text style={ui.small}>
                Sig: {item.dosage} · {item.rampUpSchedule}
              </Text>
              <Text style={ui.small}>
                Dispense: {item.dispenseQuantity} · {item.refillsAllowed}{" "}
                refills · Pregnancy Safe: {item.pregnancySafe ? "YES" : "NO"}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={ui.card}>
        <Text style={ui.eyebrow}>
          Important Daily Skincare &amp; Compositions
        </Text>
        {prescription.importantSkincare.map((sk) => (
          <View key={sk.category} style={ui.softBox}>
            <Text style={ui.eyebrow}>{sk.category}</Text>
            <Text style={ui.h3}>{sk.recommendedFormula}</Text>
            <Text style={[ui.small, { color: COLORS.ink }]}>
              {sk.chemicalComposition}
            </Text>
            <Text style={ui.small}>{sk.usageRule}</Text>
          </View>
        ))}
        <View style={ui.softBox}>
          <Text style={ui.h3}>Compositions to Avoid</Text>
          {prescription.avoidCompositions.map((av) => (
            <Text key={av} style={ui.small}>
              ✕ {av}
            </Text>
          ))}
        </View>
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>Prevention Protocol &amp; Supportive Diet</Text>
        <View style={ui.softBox}>
          <Text style={ui.h3}>Prevention Steps</Text>
          {prescription.preventionProtocol.map((step, i) => (
            <Text key={step} style={ui.small}>
              0{i + 1}. {step}
            </Text>
          ))}
        </View>
        <View style={ui.softBox}>
          <Text style={ui.h3}>Clinical Diet &amp; Hydration</Text>
          <Text style={ui.small}>{prescription.dietGuidance.clinicalFocus}</Text>
          <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink }]}>
            Recommended:
          </Text>
          {prescription.dietGuidance.recommendedFoods.map((f) => (
            <Text key={f} style={ui.small}>
              • {f}
            </Text>
          ))}
          <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink }]}>
            Limit / Avoid:
          </Text>
          {prescription.dietGuidance.limitOrAvoid.map((l) => (
            <Text key={l} style={ui.small}>
              • {l}
            </Text>
          ))}
          <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink }]}>
            Hydration Target: {prescription.dietGuidance.hydrationTarget}
          </Text>
        </View>
      </View>

      <View style={ui.card}>
        <Text style={ui.eyebrow}>Cryptographic Seal &amp; Stamp Ledger</Text>
        <Text style={ui.small}>Stamp: {prescription.stampCode}</Text>
        <Text style={ui.small}>Receipt: {prescription.receiptId}</Text>
        <Text style={{ fontSize: 10, color: COLORS.muted }}>
          SHA-256: {prescription.verificationHash}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionBtn: {
    width: "48%",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.ink,
  },
  sealRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  qrBox: {
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 8,
    backgroundColor: COLORS.surface,
  },
  scanRow: {
    flexDirection: "row",
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
  },
  scanThumb: {
    width: 78,
    height: 92,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "600",
  },
});
