import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { TrackerEntry } from "../core/types";
import { COLORS, ui } from "../theme";

interface TrackerViewProps {
  entries: TrackerEntry[];
  onAddManual: (entry: TrackerEntry) => void;
  onClear: () => void;
}

const TRIGGERS = [
  "Sleep <6h",
  "High UV",
  "Stress Spike",
  "Hormonal Phase",
  "New Product",
];

export function TrackerView({ entries, onAddManual, onClear }: TrackerViewProps) {
  const [notes, setNotes] = useState("");
  const [health, setHealth] = useState(74);
  const [erythema, setErythema] = useState(36);
  const [barrier, setBarrier] = useState(76);
  const [triggers, setTriggers] = useState<string[]>([]);

  const toggleTrigger = (t: string) => {
    setTriggers((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  };

  const logEntry = () => {
    onAddManual({
      id: `LOG-${Date.now()}`,
      createdAt: new Date().toISOString(),
      rxId: "MOBILE-CHECKIN",
      primaryCondition: "Daily Check-In",
      overallSkinHealth: health,
      erythemaIndex: erythema,
      melaninVariance: 30,
      barrierIntegrity: barrier,
      inflammatoryLoad: Math.round(erythema * 0.9),
      lesionCount: "0-5",
      notes: notes.trim() || "Daily skin observation logged.",
      triggersLogged: triggers,
    });
    setNotes("");
    setTriggers([]);
  };

  const chronological = [...entries].reverse();
  const buildPts = (fn: (e: TrackerEntry) => number) => {
    if (chronological.length === 0) return "";
    if (chronological.length === 1) {
      const y = 110 - (fn(chronological[0]) / 100) * 90;
      return `20,${y} 300,${y}`;
    }
    return chronological
      .map((item, idx) => {
        const x = 20 + (idx / (chronological.length - 1)) * 280;
        const y = 110 - (fn(item) / 100) * 90;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={ui.eyebrow}>Longitudinal Skin Telemetry</Text>
            <Text style={ui.h2}>Progress Tracker</Text>
          </View>
          {entries.length > 0 && (
            <Pressable onPress={onClear} style={ui.chip}>
              <Text style={ui.chipText}>Clear</Text>
            </Pressable>
          )}
        </View>

        {chronological.length === 0 ? (
          <View style={ui.softBox}>
            <Text style={ui.small}>
              No saved assessments yet. Save any Rx or log a daily check-in
              below.
            </Text>
          </View>
        ) : (
          <View style={styles.chartBox}>
            <Svg width="100%" height={125} viewBox="0 0 320 125">
              {[20, 50, 80, 110].map((y) => (
                <Line
                  key={y}
                  x1={16}
                  y1={y}
                  x2={304}
                  y2={y}
                  stroke="#E5E5E5"
                  strokeWidth={1}
                />
              ))}
              <Polyline
                fill="none"
                stroke="#A3A3A3"
                strokeWidth={1.5}
                points={buildPts((e) => e.erythemaIndex)}
              />
              <Polyline
                fill="none"
                stroke="#525252"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                points={buildPts((e) => e.barrierIntegrity)}
              />
              <Polyline
                fill="none"
                stroke="#171717"
                strokeWidth={2}
                points={buildPts((e) => e.overallSkinHealth)}
              />
              {chronological.map((item, idx) => {
                const x =
                  chronological.length === 1
                    ? 160
                    : 20 + (idx / (chronological.length - 1)) * 280;
                const y = 110 - (item.overallSkinHealth / 100) * 90;
                return (
                  <Circle
                    key={item.id}
                    cx={x}
                    cy={y}
                    r={3.5}
                    fill="#171717"
                    stroke="#FFFFFF"
                    strokeWidth={1.2}
                  />
                );
              })}
            </Svg>
            <Text style={ui.small}>
              Solid: Health · Dashed: Barrier · Grey: Erythema
            </Text>
          </View>
        )}
      </View>

      <View style={ui.card}>
        <Text style={ui.h3}>Log Daily Check-In</Text>
        {(
          [
            ["Health Score", health, setHealth],
            ["Erythema", erythema, setErythema],
            ["Barrier Comfort", barrier, setBarrier],
          ] as const
        ).map(([label, val, setter]) => (
          <View key={label} style={styles.rowBetween}>
            <Text style={ui.small}>{label}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Pressable
                onPress={() => setter(Math.max(10, val - 5))}
                style={styles.stepBtn}
              >
                <Text style={{ color: COLORS.ink, fontWeight: "600" }}>−</Text>
              </Pressable>
              <Text style={[ui.small, { color: COLORS.ink, fontWeight: "600" }]}>
                {val}/100
              </Text>
              <Pressable
                onPress={() => setter(Math.min(98, val + 5))}
                style={styles.stepBtn}
              >
                <Text style={{ color: COLORS.ink, fontWeight: "600" }}>+</Text>
              </Pressable>
            </View>
          </View>
        ))}

        <View style={ui.chipRow}>
          {TRIGGERS.map((t) => {
            const active = triggers.includes(t);
            return (
              <Pressable
                key={t}
                onPress={() => toggleTrigger(t)}
                style={[ui.chip, active && ui.chipActive]}
              >
                <Text style={[ui.chipText, active && ui.chipTextActive]}>
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Notes..."
          placeholderTextColor={COLORS.subtle}
          style={ui.input}
        />

        <Pressable onPress={logEntry} style={ui.btnPrimary}>
          <Text style={ui.btnPrimaryText}>Save Check-In</Text>
        </Pressable>
      </View>

      {entries.length > 0 && (
        <View style={ui.card}>
          <Text style={ui.h3}>Saved Timeline ({entries.length})</Text>
          {entries.map((e) => (
            <View key={e.id} style={styles.timelineRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={ui.h3}>{e.primaryCondition}</Text>
                <Text style={ui.small}>
                  {e.rxId} · {new Date(e.createdAt).toLocaleDateString()}
                </Text>
                <Text style={ui.small}>
                  Health {e.overallSkinHealth}/100 · Erythema {e.erythemaIndex}/100 ·
                  Barrier {e.barrierIntegrity}/100
                </Text>
                {e.notes ? <Text style={ui.small}>{e.notes}</Text> : null}
              </View>
              {e.snapshotDataUrl ? (
                <Image
                  source={{ uri: e.snapshotDataUrl }}
                  style={styles.thumb}
                />
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chartBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 8,
    gap: 4,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
  },
  timelineRow: {
    flexDirection: "row",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    alignItems: "center",
  },
  thumb: {
    width: 52,
    height: 58,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
