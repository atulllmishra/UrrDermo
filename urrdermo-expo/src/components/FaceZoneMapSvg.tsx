import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Ellipse, Path } from "react-native-svg";
import { FACIAL_ZONES } from "../core/knowledgeBase";
import { FacialZoneId, ZoneOpticalMetrics } from "../core/types";
import { COLORS, ui } from "../theme";

interface FaceZoneMapSvgProps {
  selectedZones: FacialZoneId[];
  onToggleZone: (zone: FacialZoneId) => void;
  zoneMetrics?: ZoneOpticalMetrics[];
}

const ZONE_SHAPES: { id: FacialZoneId; path: string }[] = [
  { id: "forehead", path: "M 76 58 Q 140 32 204 58 L 194 94 Q 140 84 86 94 Z" },
  { id: "glabella", path: "M 122 96 L 158 96 L 154 122 L 126 122 Z" },
  { id: "temples", path: "M 55 82 L 78 72 L 82 116 L 56 124 Z M 225 82 L 202 72 L 198 116 L 224 124 Z" },
  { id: "periorbital", path: "M 84 128 Q 104 120 120 128 Q 104 142 84 134 Z M 160 128 Q 176 120 196 128 Q 176 142 160 134 Z" },
  { id: "nose", path: "M 128 124 L 152 124 L 156 176 Q 140 184 124 176 Z" },
  { id: "left_cheek", path: "M 64 144 L 116 146 L 112 202 Q 76 196 64 170 Z" },
  { id: "right_cheek", path: "M 216 144 L 164 146 L 168 202 Q 204 196 216 170 Z" },
  { id: "nasolabial", path: "M 114 174 L 126 178 L 118 214 L 106 208 Z M 166 174 L 154 178 L 162 214 L 174 208 Z" },
  { id: "perioral", path: "M 114 206 Q 140 198 166 206 L 162 232 Q 140 238 118 232 Z" },
  { id: "chin", path: "M 114 238 Q 140 244 166 238 L 158 268 Q 140 274 122 268 Z" },
  { id: "jawline", path: "M 66 198 L 96 214 L 118 272 Q 82 256 66 198 Z M 214 198 L 184 214 L 162 272 Q 198 256 214 198 Z" },
];

export function FaceZoneMapSvg({
  selectedZones,
  onToggleZone,
  zoneMetrics,
}: FaceZoneMapSvgProps) {
  const selectedSet = new Set(selectedZones);

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.svgBox}>
        <Svg width={200} height={224} viewBox="0 0 280 310">
          <Path
            d="M 140 28 C 82 28 52 72 52 132 C 52 198 78 264 140 282 C 202 264 228 198 228 132 C 228 72 198 28 140 28 Z"
            fill="#FFFFFF"
            stroke="#D4D4D4"
            strokeWidth={1.3}
          />
          <Path
            d="M 86 112 Q 104 106 120 112 M 160 112 Q 176 106 194 112"
            fill="none"
            stroke="#A3A3A3"
            strokeWidth={1.2}
          />
          <Ellipse cx={103} cy={120} rx={13} ry={5} fill="none" stroke="#A3A3A3" strokeWidth={1} />
          <Ellipse cx={177} cy={120} rx={13} ry={5} fill="none" stroke="#A3A3A3" strokeWidth={1} />
          <Path
            d="M 122 218 Q 140 224 158 218"
            fill="none"
            stroke="#A3A3A3"
            strokeWidth={1.2}
          />
          {ZONE_SHAPES.map((shape) => {
            const active = selectedSet.has(shape.id);
            const optical = zoneMetrics?.find((z) => z.zone === shape.id);
            const highErythema = Boolean(optical && optical.erythema >= 62);
            return (
              <Path
                key={shape.id}
                d={shape.path}
                fill={active ? "#171717" : highErythema ? "#E5E5E5" : "#F5F5F5"}
                fillOpacity={active ? 0.86 : 0.72}
                stroke={active ? "#171717" : "#A3A3A3"}
                strokeWidth={active ? 1.5 : 0.9}
                onPress={() => onToggleZone(shape.id)}
              />
            );
          })}
        </Svg>
        <Text style={ui.small}>Tap facial zones or chips below ({selectedZones.length} selected)</Text>
      </View>

      <View style={ui.chipRow}>
        {FACIAL_ZONES.map((z) => {
          const active = selectedSet.has(z.id);
          const m = zoneMetrics?.find((item) => item.zone === z.id);
          return (
            <Pressable
              key={z.id}
              onPress={() => onToggleZone(z.id)}
              style={[ui.chip, active && ui.chipActive]}
            >
              <Text style={[ui.chipText, active && ui.chipTextActive]}>
                {z.label}
                {m ? ` · E:${m.erythema}` : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  svgBox: {
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
});
