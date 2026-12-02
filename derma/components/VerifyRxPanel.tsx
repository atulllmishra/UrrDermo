"use client";

import React, { useState } from "react";
import { VerificationResult, VerifiedPrescription } from "@/lib/derma/types";
import { AlertIcon, ShieldCheckIcon } from "./Icons";

interface VerifyRxPanelProps {
  recentPrescriptions: VerifiedPrescription[];
}

export function VerifyRxPanel({ recentPrescriptions }: VerifyRxPanelProps) {
  const [rxIdInput, setRxIdInput] = useState("");
  const [jsonPayload, setJsonPayload] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const verifyById = async (targetId?: string) => {
    const id = (targetId ?? rxIdInput).trim();
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/prescriptions/verify?rxId=${encodeURIComponent(id)}`
      );
      const data = (await res.json()) as VerificationResult;
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  const verifyByJson = async () => {
    if (!jsonPayload.trim()) return;
    setLoading(true);
    try {
      const parsed = JSON.parse(jsonPayload) as VerifiedPrescription;
      const res = await fetch("/api/prescriptions/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record: parsed }),
      });
      const data = (await res.json()) as VerificationResult;
      setResult(data);
    } catch {
      setResult({
        valid: false,
        status: "INVALID_SIGNATURE",
        message: "Invalid JSON format. Paste a complete exported .signed.json file.",
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-neutral-200">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
          Derma Solution · Cryptographic Registry
        </div>
        <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
          Prescription Authenticity & Signature Verifier
        </h2>
        <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
          Verify any UrrDermo prescription serial number or exported signed JSON
          document against the server SHA-256 and HMAC integrity registry.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lookup by Serial or Receipt ID */}
        <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-4">
          <h3 className="text-sm font-medium text-neutral-900">
            1. Lookup by Rx Serial or Receipt ID
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={rxIdInput}
              onChange={(e) => setRxIdInput(e.target.value)}
              placeholder="RX-UD-2026-... or RCP-UD-2026-..."
              className="flex-1 rounded-md border border-neutral-200 bg-neutral-50/50 px-3 py-2 text-xs font-mono text-neutral-900 focus:outline-none focus:border-neutral-900 focus:bg-white"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => verifyById()}
              className="px-4 py-2 rounded-md bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50"
            >
              Authenticate
            </button>
          </div>

          {recentPrescriptions.length > 0 && (
            <div className="pt-2 border-t border-neutral-200 space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-neutral-500">
                Issued in Current Session
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentPrescriptions.map((rx) => (
                  <button
                    key={rx.rxId}
                    type="button"
                    onClick={() => {
                      setRxIdInput(rx.receiptId || rx.rxId);
                      setJsonPayload(JSON.stringify(rx, null, 2));
                      verifyById(rx.rxId);
                    }}
                    className="px-2.5 py-1 rounded border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-[11px] font-mono text-neutral-800"
                  >
                    {rx.rxId} · {rx.receiptId}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Offline / Tamper-Proof JSON Verification */}
        <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
          <h3 className="text-sm font-medium text-neutral-900">
            2. Verify Exported Signed Rx JSON (Tamper Check)
          </h3>
          <textarea
            rows={4}
            value={jsonPayload}
            onChange={(e) => setJsonPayload(e.target.value)}
            placeholder='Paste exported {"rxId": "RX-UD-...", "verificationHash": "...", "hmacSignature": "..."} JSON...'
            className="w-full rounded-md border border-neutral-200 bg-neutral-50/50 px-3 py-2 text-[11px] font-mono text-neutral-900 focus:outline-none focus:border-neutral-900 focus:bg-white"
          />
          <button
            type="button"
            disabled={loading}
            onClick={verifyByJson}
            className="px-4 py-2 rounded-md border border-neutral-900 bg-white text-neutral-900 text-xs font-medium hover:bg-neutral-900 hover:text-white transition-colors"
          >
            Verify Cryptographic Digest
          </button>
        </div>
      </div>

      {result && (
        <div className="border border-neutral-300 rounded-lg bg-white p-5 space-y-4">
          <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-3">
            <div className="flex items-start gap-2.5">
              {result.valid ? (
                <ShieldCheckIcon className="w-5 h-5 text-neutral-900 mt-0.5 shrink-0" />
              ) : (
                <AlertIcon className="w-5 h-5 text-neutral-900 mt-0.5 shrink-0" />
              )}
              <div>
                <div className="font-mono text-sm font-semibold text-neutral-900">
                  VERIFICATION RESULT: {result.status}
                </div>
                <p className="text-xs text-neutral-600 mt-0.5">
                  {result.message}
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] text-neutral-400 shrink-0">
              {new Date(result.checkedAt).toLocaleTimeString()}
            </span>
          </div>

          {result.record && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="border border-neutral-200 rounded p-3 bg-neutral-50/50">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Rx, Receipt & Patient
                </div>
                <div className="font-mono text-neutral-900 mt-0.5">
                  {result.record.rxId}
                </div>
                <div className="font-mono text-[11px] text-neutral-600">
                  Receipt: {result.record.receiptId}
                </div>
                <div className="text-neutral-800 font-medium mt-1">
                  {result.record.patientSummary.fullName} ({result.record.patientSummary.patientId})
                </div>
                <div className="text-neutral-600 mt-0.5">
                  {result.record.primaryIndication}
                </div>
              </div>
              <div className="border border-neutral-200 rounded p-3 bg-neutral-50/50">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Formulations ({result.record.items.length})
                </div>
                <ul className="mt-1 space-y-0.5 text-neutral-800">
                  {result.record.items.map((item) => (
                    <li key={item.id} className="font-mono text-[11px]">
                      • {item.activeName} ({item.concentration})
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border border-neutral-200 rounded p-3 bg-neutral-50/50">
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Stamp & SHA-256 Digest
                </div>
                <div className="font-mono text-[10px] text-neutral-800 mt-0.5">
                  {result.record.stampCode}
                </div>
                <div className="font-mono text-[10px] break-all text-neutral-500 mt-1">
                  {result.record.verificationHash}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
