"use client";

import React from "react";
import { FACIAL_ZONES } from "@/lib/derma/knowledgeBase";
import { FacialZoneId, ZoneOpticalMetrics } from "@/lib/derma/types";

interface FaceZoneMapProps {
  selectedZones: FacialZoneId[];
  onToggleZone: (zone: FacialZoneId) => void;
  zoneMetrics?: ZoneOpticalMetrics[];
}

interface ZoneShape {
  id: FacialZoneId;
  label: string;
  path: string;
  cx: number;
  cy: number;
}

const ZONE_SHAPES: ZoneShape[] = [
  {
    id: "forehead",
    label: "Forehead",
    path: "M 76 58 Q 140 32 204 58 L 194 94 Q 140 84 86 94 Z",
    cx: 140,
    cy: 68,
  },
  {
    id: "glabella",
    label: "Glabella",
    path: "M 122 96 L 158 96 L 154 122 L 126 122 Z",
    cx: 140,
    cy: 109,
  },
  {
    id: "temples",
    label: "Temples",
    path: "M 55 82 L 78 72 L 82 116 L 56 124 Z M 225 82 L 202 72 L 198 116 L 224 124 Z",
    cx: 67,
    cy: 98,
  },
  {
    id: "periorbital",
    label: "Under-Eye / Periorbital",
    path: "M 84 128 Q 104 120 120 128 Q 104 142 84 134 Z M 160 128 Q 176 120 196 128 Q 176 142 160 134 Z",
    cx: 102,
    cy: 131,
  },
  {
    id: "nose",
    label: "Nose",
    path: "M 128 124 L 152 124 L 156 176 Q 140 184 124 176 Z",
    cx: 140,
    cy: 152,
  },
  {
    id: "left_cheek",
    label: "Left Cheek",
    path: "M 64 144 L 116 146 L 112 202 Q 76 196 64 170 Z",
    cx: 88,
    cy: 172,
  },
  {
    id: "right_cheek",
    label: "Right Cheek",
    path: "M 216 144 L 164 146 L 168 202 Q 204 196 216 170 Z",
    cx: 192,
    cy: 172,
  },
  {
    id: "nasolabial",
    label: "Nasolabial",
    path: "M 114 174 L 126 178 L 118 214 L 106 208 Z M 166 174 L 154 178 L 162 214 L 174 208 Z",
    cx: 116,
    cy: 194,
  },
  {
    id: "perioral",
    label: "Perioral",
    path: "M 114 206 Q 140 198 166 206 L 162 232 Q 140 238 118 232 Z",
    cx: 140,
    cy: 218,
  },
  {
    id: "chin",
    label: "Chin",
    path: "M 114 238 Q 140 244 166 238 L 158 268 Q 140 274 122 268 Z",
    cx: 140,
    cy: 254,
  },
  {
    id: "jawline",
    label: "Jawline",
    path: "M 66 198 L 96 214 L 118 272 Q 82 256 66 198 Z M 214 198 L 184 214 L 162 272 Q 198 256 214 198 Z",
    cx: 88,
    cy: 240,
  },
];

export function FaceZoneMap({
  selectedZones,
  onToggleZone,
  zoneMetrics,
}: FaceZoneMapProps) {
  const selectedSet = new Set(selectedZones);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 items-start">
      <div className="border border-neutral-200 bg-neutral-50/70 rounded-lg p-3 flex flex-col items-center">
        <svg
          viewBox="0 0 280 310"
          className="w-full max-w-[220px] h-auto select-none"
          aria-label="Interactive facial zone anatomy map"
        >
          {/* Minimal outer head contour */}
          <path
            d="M 140 28 C 82 28 52 72 52 132 C 52 198 78 264 140 282 C 202 264 228 198 228 132 C 228 72 198 28 140 28 Z"
            fill="#ffffff"
            stroke="#d4d4d4"
            strokeWidth={1.2}
          />
          {/* Brow & eye minimal reference lines */}
          <path
            d="M 86 112 Q 104 106 120 112 M 160 112 Q 176 106 194 112"
            fill="none"
            stroke="#a3a3a3"
            strokeWidth={1.2}
            strokeLinecap="round"
          />
          <ellipse cx="103" cy="120" rx="13" ry="5" fill="none" stroke="#a3a3a3" strokeWidth={1} />
          <ellipse cx="177" cy="120" rx="13" ry="5" fill="none" stroke="#a3a3a3" strokeWidth={1} />
          {/* Lip line */}
          <path
            d="M 122 218 Q 140 224 158 218"
            fill="none"
            stroke="#a3a3a3"
            strokeWidth={1.2}
            strokeLinecap="round"
          />

          {ZONE_SHAPES.map((shape) => {
            const isSelected = selectedSet.has(shape.id);
            const optical = zoneMetrics?.find((z) => z.zone === shape.id);
            const highErythema = optical && optical.erythema >= 62;

            return (
              <g
                key={shape.id}
                onClick={() => onToggleZone(shape.id)}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Toggle ${shape.label}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onToggleZone(shape.id);
                  }
                }}
              >
                <path
                  d={shape.path}
                  fill={
                    isSelected
                      ? "#171717"
                      : highErythema
                        ? "#e5e5e5"
                        : "#f5f5f5"
                  }
                  fillOpacity={isSelected ? 0.86 : 0.72}
                  stroke={isSelected ? "#171717" : "#a3a3a3"}
                  strokeWidth={isSelected ? 1.5 : 0.9}
                  className="transition-colors duration-150 group-hover:fill-neutral-300"
                />
              </g>
            );
          })}
        </svg>
        <p className="text-[11px] text-neutral-500 mt-1 text-center">
          Click facial regions to map affected distribution
        </p>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
          Selected Zones ({selectedZones.length})
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FACIAL_ZONES.map((z) => {
            const active = selectedSet.has(z.id);
            const metric = zoneMetrics?.find((m) => m.zone === z.id);
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => onToggleZone(z.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors flex items-center gap-1.5 ${
                  active
                    ? "bg-neutral-900 text-white border-neutral-900"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                <span>{z.label}</span>
                {metric && (
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-neutral-300" : "text-neutral-400"
                    }`}
                  >
                    E:{metric.erythema}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {zoneMetrics && zoneMetrics.length > 0 && (
          <div className="mt-3 pt-3 border-t border-neutral-200">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 mb-2">
              Optical Zone Telemetry (0–100)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {zoneMetrics.map((m) => (
                <div
                  key={m.zone}
                  className="flex items-center justify-between text-xs border border-neutral-200 rounded px-2.5 py-1.5 bg-neutral-50/50"
                >
                  <span className="text-neutral-700 font-medium truncate pr-2">
                    {m.label}
                  </span>
                  <span className="font-mono text-[11px] text-neutral-500 tabular-nums shrink-0">
                    E:{m.erythema} · P:{m.pigmentVariance} · S:{m.sebumShine}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
