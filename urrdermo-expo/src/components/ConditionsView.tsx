import React, { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  ACTIVE_REFERENCE_MATRIX,
  CONDITION_LIBRARY,
  ConditionGuideItem,
} from "../core/knowledgeBase";
import { COLORS, ui } from "../theme";

interface ConditionsViewProps {
  onLoadCondition: (cond: ConditionGuideItem) => void;
}

export function ConditionsView({ onLoadCondition }: ConditionsViewProps) {
  const [tab, setTab] = useState<"conditions" | "actives">("conditions");
  const [query, setQuery] = useState("");

  const filteredConds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CONDITION_LIBRARY;
    return CONDITION_LIBRARY.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.firstLineActives.some((a) => a.toLowerCase().includes(q))
    );
  }, [query]);

  const filteredActives = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ACTIVE_REFERENCE_MATRIX;
    return ACTIVE_REFERENCE_MATRIX.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.targets.toLowerCase().includes(q) ||
        a.classLabel.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.eyebrow}>Clinical Reference Atlas</Text>
        <Text style={ui.h2}>Dermatoses &amp; Active Formulary</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => setTab("conditions")}
            style={[ui.chip, tab === "conditions" && ui.chipActive]}
          >
            <Text style={[ui.chipText, tab === "conditions" && ui.chipTextActive]}>
              Conditions ({CONDITION_LIBRARY.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("actives")}
            style={[ui.chip, tab === "actives" && ui.chipActive]}
          >
            <Text style={[ui.chipText, tab === "actives" && ui.chipTextActive]}>
              Actives ({ACTIVE_REFERENCE_MATRIX.length})
            </Text>
          </Pressable>
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search rosacea, acne, melasma, tretinoin..."
          placeholderTextColor={COLORS.subtle}
          style={ui.input}
        />
      </View>

      {tab === "conditions"
        ? filteredConds.map((c) => (
            <View key={c.id} style={ui.card}>
              <Text style={ui.eyebrow}>
                {c.category} · ICD {c.icdCode}
              </Text>
              <Text style={ui.h3}>{c.name}</Text>
              <Text style={ui.small}>{c.summary}</Text>
              <View style={ui.softBox}>
                <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink }]}>
                  First-Line Protocol:
                </Text>
                <Text style={ui.small}>{c.firstLineActives.join(" · ")}</Text>
                <Text style={[ui.small, { fontWeight: "600", color: COLORS.ink, marginTop: 4 }]}>
                  Avoid:
                </Text>
                <Text style={ui.small}>{c.avoidTriggers.join(", ")}</Text>
              </View>
              <Pressable
                onPress={() => onLoadCondition(c)}
                style={ui.btnSecondary}
              >
                <Text style={ui.btnSecondaryText}>
                  Start Consultation with Pattern →
                </Text>
              </Pressable>
            </View>
          ))
        : filteredActives.map((a) => (
            <View key={a.name} style={ui.card}>
              <Text style={ui.eyebrow}>
                {a.classLabel} · {a.evidenceGrade}
              </Text>
              <Text style={ui.h3}>
                {a.name} ({a.typicalConc})
              </Text>
              <Text style={ui.small}>Targets: {a.targets}</Text>
              <Text style={ui.small}>
                Pregnancy Safe: {a.pregnancySafe ? "YES" : "NO"} · Conflicts:{" "}
                {a.conflictWith.join("; ")}
              </Text>
            </View>
          ))}
    </View>
  );
}
