import { StyleSheet } from "react-native";

export const COLORS = {
  bg: "#FFFFFF",
  surface: "#FAFAFA",
  mutedSurface: "#F5F5F5",
  border: "#E5E5E5",
  borderStrong: "#171717",
  ink: "#171717",
  secondary: "#525252",
  muted: "#737373",
  subtle: "#A3A3A3",
  white: "#FFFFFF",
};

export const ui = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 16,
    gap: 12,
  },
  softBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    gap: 6,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: COLORS.muted,
  },
  h2: {
    fontSize: 19,
    fontWeight: "600",
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ink,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.secondary,
  },
  small: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.muted,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  btnPrimary: {
    backgroundColor: COLORS.ink,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
  },
  btnSecondary: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  btnSecondaryText: {
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: "500",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  chipText: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: "500",
  },
  chipTextActive: {
    color: COLORS.white,
  },
});
