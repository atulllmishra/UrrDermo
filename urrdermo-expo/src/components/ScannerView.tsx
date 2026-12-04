import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Ellipse, Line } from "react-native-svg";
import { buildMobileCaptureTelemetry } from "../core/expoServices";
import { ClinicalDemoCase, DEMO_CLINICAL_CASES } from "../core/knowledgeBase";
import { CapturedScanAngle, OpticalTelemetry } from "../core/types";
import { COLORS, ui } from "../theme";

interface ScannerViewProps {
  telemetry: OpticalTelemetry | null;
  angles: CapturedScanAngle[];
  generatingRx: boolean;
  onTelemetryChange: (telemetry: OpticalTelemetry | null) => void;
  onAnglesChange: (angles: CapturedScanAngle[]) => void;
  onLoadDemoCase: (demo: ClinicalDemoCase, autoGenerate: boolean) => void;
  onNext: () => void;
}

const ANGLE_OPTIONS: { key: CapturedScanAngle["angle"]; label: string }[] = [
  { key: "front", label: "Front Face" },
  { key: "left", label: "Left Cheek" },
  { key: "right", label: "Right Cheek" },
  { key: "closeup", label: "Close-Up" },
];

export function ScannerView({
  telemetry,
  angles,
  generatingRx,
  onTelemetryChange,
  onAnglesChange,
  onLoadDemoCase,
  onNext,
}: ScannerViewProps) {
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facing, setFacing] = useState<CameraType>("front");
  const [activeAngle, setActiveAngle] =
    useState<CapturedScanAngle["angle"]>("front");
  const [capturing, setCapturing] = useState(false);

  const openNativeCamera = async () => {
    if (!permission?.granted) {
      const granted = await requestPermission();
      if (!granted.granted) {
        Alert.alert(
          "Camera Permission Needed",
          "Allow camera access in Settings or upload a photo from your library."
        );
        return;
      }
    }
    setCameraOpen(true);
  };

  const handleFrame = (
    dataUrl: string,
    width: number,
    height: number,
    source: "camera" | "upload"
  ) => {
    const entry: CapturedScanAngle = {
      id: `${activeAngle}-${Date.now()}`,
      angle: activeAngle,
      dataUrl,
      width,
      height,
      capturedAt: new Date().toISOString(),
    };
    const nextAngles = [
      ...angles.filter((a) => a.angle !== activeAngle),
      entry,
    ];
    onAnglesChange(nextAngles);
    const frontUrl =
      nextAngles.find((a) => a.angle === "front")?.dataUrl ?? dataUrl;
    onTelemetryChange(
      buildMobileCaptureTelemetry({
        source,
        dataUrl: frontUrl,
        width,
        height,
        angleCount: nextAngles.length,
        fitzpatrickHint: telemetry?.estimatedFitzpatrick,
      })
    );
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const shot = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.7,
      });
      if (shot) {
        const dataUrl = shot.base64
          ? `data:image/jpeg;base64,${shot.base64}`
          : shot.uri;
        setCameraOpen(false);
        handleFrame(dataUrl, shot.width, shot.height, "camera");
      }
    } catch {
      Alert.alert("Capture Failed", "Unable to capture frame from camera.");
    } finally {
      setCapturing(false);
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Photo Access", "Allow photo library access to upload a scan.");
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      base64: true,
      quality: 0.75,
    });
    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      const dataUrl = asset.base64
        ? `data:image/jpeg;base64,${asset.base64}`
        : asset.uri;
      handleFrame(dataUrl, asset.width, asset.height, "upload");
    }
  };

  const activePreview =
    angles.find((a) => a.angle === activeAngle)?.dataUrl ??
    angles[0]?.dataUrl ??
    telemetry?.snapshotDataUrl;

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.eyebrow}>Step 01 · Native Optical Face Scan</Text>
        <Text style={ui.h2}>Facial Scan &amp; Optical Telemetry</Text>
        <Text style={ui.body}>
          Capture clear daylight skin photos with your phone camera or upload
          from gallery. UrrDermo captures facial regions and optical skin
          metrics prior to clinical synthesis.
        </Text>

        <View style={ui.chipRow}>
          {ANGLE_OPTIONS.map((slot) => {
            const captured = angles.some((a) => a.angle === slot.key);
            const selected = activeAngle === slot.key;
            return (
              <Pressable
                key={slot.key}
                onPress={() => setActiveAngle(slot.key)}
                style={[ui.chip, selected && ui.chipActive]}
              >
                <Text style={[ui.chipText, selected && ui.chipTextActive]}>
                  {captured ? "✓ " : ""}
                  {slot.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {cameraOpen ? (
          <View style={styles.cameraShell}>
            <CameraView
              ref={cameraRef}
              style={styles.cameraPreview}
              facing={facing}
            >
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 300 380"
                style={StyleSheet.absoluteFill}
              >
                <Ellipse
                  cx={150}
                  cy={185}
                  rx={88}
                  ry={118}
                  fill="none"
                  stroke="rgba(255,255,255,0.8)"
                  strokeWidth={1.5}
                  strokeDasharray="6 6"
                />
                <Line
                  x1={150}
                  y1={60}
                  x2={150}
                  y2={310}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth={1}
                />
                <Line
                  x1={56}
                  y1={185}
                  x2={244}
                  y2={185}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth={1}
                />
              </Svg>
            </CameraView>
            <View style={styles.rowBtns}>
              <Pressable
                onPress={() =>
                  setFacing((f) => (f === "front" ? "back" : "front"))
                }
                style={[ui.btnSecondary, { flex: 1 }]}
              >
                <Text style={ui.btnSecondaryText}>Flip</Text>
              </Pressable>
              <Pressable
                onPress={capturePhoto}
                disabled={capturing}
                style={[ui.btnPrimary, { flex: 2 }]}
              >
                <Text style={ui.btnPrimaryText}>
                  {capturing ? "Capturing..." : "Capture Frame"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCameraOpen(false)}
                style={[ui.btnSecondary, { flex: 1 }]}
              >
                <Text style={ui.btnSecondaryText}>Close</Text>
              </Pressable>
            </View>
          </View>
        ) : activePreview ? (
          <View style={{ gap: 10, alignItems: "center" }}>
            <Image source={{ uri: activePreview }} style={styles.previewImg} />
            <View style={styles.rowBtns}>
              <Pressable
                onPress={openNativeCamera}
                style={[ui.btnSecondary, { flex: 1 }]}
              >
                <Text style={ui.btnSecondaryText}>Retake Camera</Text>
              </Pressable>
              <Pressable
                onPress={pickFromGallery}
                style={[ui.btnSecondary, { flex: 1 }]}
              >
                <Text style={ui.btnSecondaryText}>Upload Photo</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.emptyViewport}>
            <Text style={[ui.h3, { textAlign: "center" }]}>
              Capture or Upload Facial Photo
            </Text>
            <Text style={[ui.small, { textAlign: "center" }]}>
              Multi-angle facial capture feeds directly into your authenticated
              prescription record.
            </Text>
            <View style={styles.rowBtns}>
              <Pressable
                onPress={openNativeCamera}
                style={[ui.btnPrimary, { flex: 1 }]}
              >
                <Text style={ui.btnPrimaryText}>Open Camera</Text>
              </Pressable>
              <Pressable
                onPress={pickFromGallery}
                style={[ui.btnSecondary, { flex: 1 }]}
              >
                <Text style={ui.btnSecondaryText}>Upload Photo</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.rowBtns}>
          {telemetry && (
            <Pressable
              onPress={() => {
                onAnglesChange([]);
                onTelemetryChange(null);
              }}
              style={[ui.btnSecondary, { flex: 1 }]}
            >
              <Text style={ui.btnSecondaryText}>Reset</Text>
            </Pressable>
          )}
          <Pressable onPress={onNext} style={[ui.btnPrimary, { flex: 2 }]}>
            <Text style={ui.btnPrimaryText}>
              {telemetry ? "Continue to Intake →" : "Skip Scan & Describe →"}
            </Text>
          </Pressable>
        </View>
      </View>

      {telemetry && (
        <View style={ui.card}>
          <Text style={ui.eyebrow}>
            Optical Telemetry · {telemetry.source.toUpperCase()} · Est.
            Fitzpatrick {telemetry.estimatedFitzpatrick}
          </Text>
          {[
            ["Erythema / Redness", telemetry.erythemaIndex],
            ["Melanin Variance", telemetry.melaninVariance],
            ["Sebum Shine", telemetry.sebumShineIndex],
            ["Texture / Pores", telemetry.texturePoreIndex],
          ].map(([label, val]) => (
            <View key={String(label)} style={{ gap: 4 }}>
              <View style={styles.metricRow}>
                <Text style={ui.body}>{label}</Text>
                <Text style={[ui.body, { fontWeight: "600", color: COLORS.ink }]}>
                  {val}/100
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Number(val)}%` }]} />
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={ui.card}>
        <Text style={ui.eyebrow}>
          Clinical Case Presets (Load or Generate Instant Authenticated Rx)
        </Text>
        {generatingRx && (
          <View style={styles.loadingBanner}>
            <ActivityIndicator size="small" color={COLORS.ink} />
            <Text style={ui.small}>Generating authenticated Rx &amp; receipt...</Text>
          </View>
        )}
        {DEMO_CLINICAL_CASES.map((demo) => (
          <View key={demo.id} style={ui.softBox}>
            <Text style={ui.h3}>{demo.title}</Text>
            <Text style={ui.small}>{demo.subtitle}</Text>
            <View style={[styles.rowBtns, { marginTop: 6 }]}>
              <Pressable
                onPress={() => onLoadDemoCase(demo, false)}
                style={[ui.btnSecondary, { flex: 1, paddingVertical: 8 }]}
              >
                <Text style={ui.btnSecondaryText}>Load Intake</Text>
              </Pressable>
              <Pressable
                onPress={() => onLoadDemoCase(demo, true)}
                disabled={generatingRx}
                style={[ui.btnPrimary, { flex: 1, paddingVertical: 8 }]}
              >
                <Text style={ui.btnPrimaryText}>Generate Rx</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraShell: {
    gap: 10,
    width: "100%",
  },
  cameraPreview: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#171717",
  },
  previewImg: {
    width: "100%",
    height: 280,
    borderRadius: 8,
    resizeMode: "cover",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyViewport: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    padding: 20,
    gap: 10,
    alignItems: "center",
  },
  rowBtns: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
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
  loadingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
});
