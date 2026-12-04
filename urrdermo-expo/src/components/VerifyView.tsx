import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { verifyPrescriptionMobile } from "../core/expoServices";
import { VerificationResult, VerifiedPrescription } from "../core/types";
import { COLORS, ui } from "../theme";

interface VerifyViewProps {
  apiUrl: string;
  onApiUrlChange: (url: string) => void;
  recentPrescriptions: VerifiedPrescription[];
}

export function VerifyView({
  apiUrl,
  onApiUrlChange,
  recentPrescriptions,
}: VerifyViewProps) {
  const [rxInput, setRxInput] = useState("");
  const [jsonInput, setJsonInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [healthStatus, setHealthStatus] = useState<string | null>(null);

  const lookup = async (idOverride?: string) => {
    const id = (idOverride ?? rxInput).trim();
    if (!id) return;
    setLoading(true);
    try {
      const res = await verifyPrescriptionMobile({
        apiUrl,
        rxId: id,
        localStore: recentPrescriptions,
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const verifyJson = async () => {
    if (!jsonInput.trim()) return;
    setLoading(true);
    try {
      const parsed = JSON.parse(jsonInput) as VerifiedPrescription;
      const res = await verifyPrescriptionMobile({
        apiUrl,
        record: parsed,
        localStore: recentPrescriptions,
      });
      setResult(res);
    } catch {
      setResult({
        valid: false,
        status: "INVALID_SIGNATURE",
        message: "Invalid JSON payload.",
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  const pingBackend = async () => {
    const base = apiUrl.trim().replace(/\/+$/, "");
    if (!base) return;
    setHealthStatus("Checking...");
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) {
        setHealthStatus(`Connected (${base}/api/health)`);
      } else {
        setHealthStatus(`Server responded ${res.status}`);
      }
    } catch {
      setHealthStatus("Unreachable — app running cleanly in On-Device mode");
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.eyebrow}>Cryptographic Verification Registry</Text>
        <Text style={ui.h2}>Authenticate Rx or Receipt ID</Text>
        <TextInput
          value={rxInput}
          onChangeText={setRxInput}
          placeholder="RX-UD-2026-... or RCP-UD-2026-..."
          placeholderTextColor={COLORS.subtle}
          style={ui.input}
        />
        <Pressable
          onPress={() => lookup()}
          disabled={loading}
          style={[ui.btnPrimary, { opacity: loading ? 0.6 : 1 }]}
        >
          <Text style={ui.btnPrimaryText}>Authenticate Identifier</Text>
        </Pressable>

        {recentPrescriptions.length > 0 && (
          <View style={ui.chipRow}>
            {recentPrescriptions.map((rx) => (
              <Pressable
                key={rx.rxId}
                onPress={() => {
                  setRxInput(rx.receiptId);
                  setJsonInput(JSON.stringify(rx));
                  lookup(rx.rxId);
                }}
                style={ui.chip}
              >
                <Text style={ui.chipText}>
                  {rx.rxId} · {rx.receiptId}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <View style={ui.card}>
        <Text style={ui.h3}>Verify Signed JSON Payload</Text>
        <TextInput
          multiline
          numberOfLines={3}
          value={jsonInput}
          onChangeText={setJsonInput}
          placeholder="Paste exported signed Rx JSON..."
          placeholderTextColor={COLORS.subtle}
          style={[ui.input, { minHeight: 80, textAlignVertical: "top" }]}
        />
        <Pressable onPress={verifyJson} style={ui.btnSecondary}>
          <Text style={ui.btnSecondaryText}>Verify Digest</Text>
        </Pressable>
      </View>

      {result && (
        <View style={[ui.card, { borderColor: COLORS.ink }]}>
          <Text style={ui.h3}>RESULT: {result.status}</Text>
          <Text style={ui.small}>{result.message}</Text>
          {result.record && (
            <View style={ui.softBox}>
              <Text style={ui.small}>
                {result.record.patientSummary.fullName} ·{" "}
                {result.record.primaryIndication}
              </Text>
              <Text style={ui.small}>
                Rx: {result.record.rxId} · Receipt: {result.record.receiptId}
              </Text>
              <Text style={{ fontSize: 10, color: COLORS.muted }}>
                SHA-256: {result.record.verificationHash}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={ui.card}>
        <Text style={ui.eyebrow}>Server Endpoint Settings</Text>
        <Text style={ui.small}>
          Connect to your local Next.js server or deployed HTTPS URL for
          server-side HMAC signing. Falls back automatically on-device when
          offline.
        </Text>
        <TextInput
          value={apiUrl}
          onChangeText={onApiUrlChange}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="http://10.160.217.160:3000"
          placeholderTextColor={COLORS.subtle}
          style={ui.input}
        />
        <Pressable onPress={pingBackend} style={ui.btnSecondary}>
          <Text style={ui.btnSecondaryText}>Test Connection</Text>
        </Pressable>
        {healthStatus && <Text style={ui.small}>{healthStatus}</Text>}
      </View>
    </View>
  );
}
