"use client";

import Image from "next/image";
import React, { useState } from "react";
import { LesionCountBand, TrackerEntry } from "@/lib/derma/types";
import { DownloadIcon, TrendIcon } from "./Icons";

interface ProgressTrackerProps {
  entries: TrackerEntry[];
  onAddManualLog: (entry: TrackerEntry) => void;
  onClearEntries: () => void;
}

const TRIGGER_TAGS = [
  "Sleep <6h",
  "High UV",
  "Stress Spike",
  "Hormonal Phase",
  "New Product",
  "Heat / Sauna",
  "Dry Air",
];

export function ProgressTracker({
  entries,
  onAddManualLog,
  onClearEntries,
}: ProgressTrackerProps) {
  const [notes, setNotes] = useState("");
  const [healthScore, setHealthScore] = useState(72);
  const [erythema, setErythema] = useState(38);
  const [barrier, setBarrier] = useState(75);
  const [lesionBand, setLesionBand] = useState<LesionCountBand>("0-5");
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>([]);

  const toggleTrigger = (t: string) => {
    setSelectedTriggers((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    onAddManualLog({
      id: `LOG-${Date.now()}`,
      createdAt: new Date().toISOString(),
      rxId: "DAILY-CHECKIN",
      primaryCondition: "Manual Progress Check-In",
      overallSkinHealth: healthScore,
      erythemaIndex: erythema,
      melaninVariance: 30,
      barrierIntegrity: barrier,
      inflammatoryLoad: Math.round(erythema * 0.9),
      lesionCount: lesionBand,
      notes: notes.trim() || "Daily skin observation logged.",
      triggersLogged: selectedTriggers,
    });
    setNotes("");
    setSelectedTriggers([]);
  };

  const exportLogJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "urrdermo-progress-log.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Build SVG polyline points chronologically
  const chronological = [...entries].reverse();
  const buildPolyline = (getter: (entry: TrackerEntry) => number) => {
    if (chronological.length === 0) return "";
    if (chronological.length === 1) {
      const y = 130 - (getter(chronological[0]) / 100) * 110;
      return `40,${y} 560,${y}`;
    }
    return chronological
      .map((item, idx) => {
        const x = 40 + (idx / (chronological.length - 1)) * 520;
        const y = 130 - (getter(item) / 100) * 110;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Derma Solution · Longitudinal Skin Telemetry
          </div>
          <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
            Progress Tracker & Flare Trigger Log
          </h2>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
            Track skin health index, erythema reduction, and barrier recovery
            across consultations and daily check-ins (stored locally in your
            browser).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {entries.length > 0 && (
            <>
              <button
                type="button"
                onClick={exportLogJson}
                className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 inline-flex items-center gap-1.5"
              >
                <DownloadIcon className="w-3.5 h-3.5" />
                <span>Export Log</span>
              </button>
              <button
                type="button"
                onClick={onClearEntries}
                className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Longitudinal Trend Chart */}
      <div className="border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-900">
            <TrendIcon className="w-4 h-4" />
            <span>Skin Health vs Erythema vs Barrier Trend</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-neutral-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-neutral-900 inline-block" /> Health
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-neutral-500 inline-block border-t border-dashed border-neutral-600" />{" "}
              Barrier
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-neutral-400 inline-block" />{" "}
              Erythema
            </span>
          </div>
        </div>

        {chronological.length === 0 ? (
          <div className="py-10 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 rounded-md">
            No saved assessments yet. Complete a consultation and click{" "}
            <span className="font-medium text-neutral-800">
              Save to Tracker
            </span>
            , or log a daily check-in below.
          </div>
        ) : (
          <svg
            viewBox="0 0 600 150"
            className="w-full h-40 bg-neutral-50/60 border border-neutral-200 rounded-md"
          >
            {[20, 47.5, 75, 102.5, 130].map((y) => (
              <line
                key={y}
                x1="36"
                y1={y}
                x2="564"
                y2={y}
                stroke="#e5e5e5"
                strokeWidth="1"
              />
            ))}
            <polyline
              fill="none"
              stroke="#a3a3a3"
              strokeWidth="1.5"
              points={buildPolyline((e) => e.erythemaIndex)}
            />
            <polyline
              fill="none"
              stroke="#525252"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              points={buildPolyline((e) => e.barrierIntegrity)}
            />
            <polyline
              fill="none"
              stroke="#171717"
              strokeWidth="2"
              points={buildPolyline((e) => e.overallSkinHealth)}
            />
            {chronological.map((item, idx) => {
              const x =
                chronological.length === 1
                  ? 300
                  : 40 + (idx / (chronological.length - 1)) * 520;
              const y = 130 - (item.overallSkinHealth / 100) * 110;
              return (
                <circle
                  key={item.id}
                  cx={x}
                  cy={y}
                  r="3.2"
                  fill="#171717"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              );
            })}
          </svg>
        )}
      </div>

      {/* Quick Daily Check-In + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveManual}
          className="lg:col-span-5 border border-neutral-200 rounded-lg bg-white p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-medium text-neutral-900">
              Log Daily Skin Check-In
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Record between-visit flare triggers and subjective improvement.
            </p>
          </div>

          <div className="space-y-3">
            {[
              { label: "Overall Skin Health", val: healthScore, set: setHealthScore },
              { label: "Visible Redness / Erythema", val: erythema, set: setErythema },
              { label: "Barrier Comfort", val: barrier, set: setBarrier },
            ].map((slider) => (
              <div key={slider.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-700">{slider.label}</span>
                  <span className="font-mono text-neutral-900 tabular-nums">
                    {slider.val}/100
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={98}
                  value={slider.val}
                  onChange={(e) => slider.set(Number(e.target.value))}
                  className="w-full accent-neutral-900 cursor-pointer"
                />
              </div>
            ))}

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-neutral-500 mb-1">
                Active Lesion Band
              </label>
              <select
                value={lesionBand}
                onChange={(e) =>
                  setLesionBand(e.target.value as LesionCountBand)
                }
                className="w-full rounded-md border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900"
              >
                <option value="0-5">0–5</option>
                <option value="6-15">6–15</option>
                <option value="16-30">16–30</option>
                <option value="30+">30+</option>
              </select>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-neutral-500 mb-1.5">
                Triggers Today
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TRIGGER_TAGS.map((t) => {
                  const active = selectedTriggers.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleTrigger(t)}
                      className={`px-2 py-1 rounded text-[11px] border ${
                        active
                          ? "bg-neutral-900 text-white border-neutral-900"
                          : "bg-white text-neutral-600 border-neutral-200"
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observations (e.g., less jawline tenderness on Week 3 of Adapalene)..."
              className="w-full rounded-md border border-neutral-200 bg-neutral-50/50 px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2 rounded-md bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800"
          >
            Append Check-In Entry
          </button>
        </form>

        <div className="lg:col-span-7 border border-neutral-200 rounded-lg bg-white p-5 space-y-3">
          <div className="text-sm font-medium text-neutral-900">
            Saved Clinical Timeline ({entries.length})
          </div>
          {entries.length === 0 ? (
            <p className="text-xs text-neutral-500 py-8 text-center">
              Your saved scans and check-ins will appear here chronologically.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-md">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-neutral-900">
                        {entry.primaryCondition}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-700">
                        {entry.rxId}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-neutral-500">
                      {new Date(entry.createdAt).toLocaleString()} · Health{" "}
                      {entry.overallSkinHealth}/100 · Erythema{" "}
                      {entry.erythemaIndex}/100 · Barrier{" "}
                      {entry.barrierIntegrity}/100
                    </div>
                    {entry.notes && (
                      <p className="text-xs text-neutral-600">{entry.notes}</p>
                    )}
                    {entry.triggersLogged.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {entry.triggersLogged.map((tr) => (
                          <span
                            key={tr}
                            className="text-[10px] px-1.5 py-0.5 rounded border border-neutral-200 bg-neutral-50 text-neutral-600"
                          >
                            {tr}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {entry.snapshotDataUrl && (
                    <Image
                      src={entry.snapshotDataUrl}
                      alt="Saved facial scan snapshot"
                      width={56}
                      height={56}
                      unoptimized
                      className="w-14 h-14 object-cover rounded border border-neutral-200 shrink-0"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
