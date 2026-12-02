"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  analyzeImageDataUrl,
  createDemoClinicalPortraitUrl,
  OverlayMode,
  renderDiagnosticOverlay,
} from "@/lib/derma/imageAnalysis";
import { ClinicalDemoCase, DEMO_CLINICAL_CASES } from "@/lib/derma/knowledgeBase";
import { CapturedScanAngle, OpticalTelemetry } from "@/lib/derma/types";
import {
  ArrowRightIcon,
  CameraIcon,
  CheckIcon,
  ScanIcon,
  UploadIcon,
} from "./Icons";

interface FaceScannerProps {
  telemetry: OpticalTelemetry | null;
  angles: CapturedScanAngle[];
  generatingRx?: boolean;
  onTelemetryChange: (telemetry: OpticalTelemetry | null) => void;
  onAnglesChange: (angles: CapturedScanAngle[]) => void;
  onLoadDemoCase: (
    demo: ClinicalDemoCase,
    dataUrl: string,
    autoGenerate?: boolean
  ) => void;
  onNext: () => void;
}

const ANGLE_SLOTS: { key: CapturedScanAngle["angle"]; label: string }[] = [
  { key: "front", label: "Front Face" },
  { key: "left", label: "Left Cheek" },
  { key: "right", label: "Right Cheek" },
  { key: "closeup", label: "Lesion Close-Up" },
];

export function FaceScanner({
  telemetry,
  angles,
  generatingRx = false,
  onTelemetryChange,
  onAnglesChange,
  onLoadDemoCase,
  onNext,
}: FaceScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeAngle, setActiveAngle] =
    useState<CapturedScanAngle["angle"]>("front");
  const [overlayMode, setOverlayMode] = useState<OverlayMode>("grid");
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const activePreviewUrl =
    angles.find((a) => a.id === selectedPreviewId)?.dataUrl ??
    angles[0]?.dataUrl ??
    telemetry?.snapshotDataUrl ??
    null;

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !activePreviewUrl || cameraActive) return;
    let cancelled = false;
    renderDiagnosticOverlay(canvas, activePreviewUrl, overlayMode).catch(() => {
      if (!cancelled) {
        // Fallback silently if image fails to draw
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activePreviewUrl, overlayMode, cameraActive]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser camera API unavailable. Please upload a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1080 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError(
        "Camera permission denied or unavailable. Use photo upload or load a clinical sample below."
      );
    }
  };

  const processCapturedDataUrl = async (
    dataUrl: string,
    angle: CapturedScanAngle["angle"],
    source: "camera" | "upload"
  ) => {
    setAnalyzing(true);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Invalid image"));
        img.src = dataUrl;
      });

      const entry: CapturedScanAngle = {
        id: `${angle}-${Date.now()}`,
        angle,
        dataUrl,
        width: img.width,
        height: img.height,
        capturedAt: new Date().toISOString(),
      };

      const updatedAngles = [
        ...angles.filter((a) => a.angle !== angle),
        entry,
      ];
      onAnglesChange(updatedAngles);
      setSelectedPreviewId(entry.id);

      const frontOrLatest =
        updatedAngles.find((a) => a.angle === "front")?.dataUrl ?? dataUrl;
      const result = await analyzeImageDataUrl(
        frontOrLatest,
        source,
        updatedAngles.length
      );
      onTelemetryChange(result);
    } finally {
      setAnalyzing(false);
    }
  };

  const captureFromVideo = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 640;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    stopCamera();
    await processCapturedDataUrl(dataUrl, activeAngle, "camera");
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        await processCapturedDataUrl(reader.result, activeAngle, "upload");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDemoClick = (demo: ClinicalDemoCase, autoGenerate = false) => {
    stopCamera();
    const portraitUrl = createDemoClinicalPortraitUrl(demo.palette);
    onLoadDemoCase(demo, portraitUrl, autoGenerate);
  };

  const clearScan = () => {
    onAnglesChange([]);
    onTelemetryChange(null);
    setSelectedPreviewId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-200">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Step 01 · Optical Skin Acquisition
          </div>
          <h2 className="text-xl font-medium tracking-tight text-neutral-900 mt-1">
            Facial Scan & Optical Telemetry Extraction
          </h2>
          <p className="text-sm text-neutral-500 mt-1 max-w-2xl">
            Capture or upload clear daylight photos. UrrDermo extracts local
            erythema, melanin variance, sebum sheen, pore contrast, and ITA°
            phototype directly in-browser before clinical synthesis.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {telemetry && (
            <button
              type="button"
              onClick={clearScan}
              className="px-3 py-2 text-xs font-medium rounded-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
            >
              Reset Scan
            </button>
          )}
          <button
            type="button"
            onClick={onNext}
            className="px-4 py-2 text-xs font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 inline-flex items-center gap-1.5"
          >
            <span>{telemetry ? "Continue to Intake" : "Skip Scan & Describe"}</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Scanner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Capture & Preview Viewport */}
        <div className="lg:col-span-7 space-y-4">
          {/* Angle Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {ANGLE_SLOTS.map((slot) => {
                const captured = angles.find((a) => a.angle === slot.key);
                const selected = activeAngle === slot.key;
                return (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => {
                      setActiveAngle(slot.key);
                      if (captured) setSelectedPreviewId(captured.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors inline-flex items-center gap-1.5 ${
                      selected
                        ? "bg-neutral-900 text-white border-neutral-900"
                        : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    {captured && <CheckIcon className="w-3 h-3" />}
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>

            {activePreviewUrl && !cameraActive && (
              <div className="flex items-center gap-1 bg-neutral-100 p-0.5 rounded-md border border-neutral-200">
                {(["original", "grid", "erythema", "pigment"] as OverlayMode[]).map(
                  (mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setOverlayMode(mode)}
                      className={`px-2 py-1 text-[11px] rounded font-medium capitalize transition-colors ${
                        overlayMode === mode
                          ? "bg-white text-neutral-900 shadow-2xs"
                          : "text-neutral-500 hover:text-neutral-900"
                      }`}
                    >
                      {mode}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          {/* Viewport */}
          <div
            className="relative border border-neutral-200 rounded-lg bg-neutral-50 overflow-hidden min-h-[360px] flex flex-col items-center justify-center p-4"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files?.[0]);
            }}
          >
            {cameraActive ? (
              <div className="relative w-full flex flex-col items-center">
                <div className="relative w-full max-w-[420px] aspect-[4/5] rounded-md overflow-hidden bg-neutral-900 border border-neutral-300">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                  {/* Minimal Clinical Reticle Overlay */}
                  <svg
                    viewBox="0 0 320 400"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <ellipse
                      cx="160"
                      cy="195"
                      rx="92"
                      ry="124"
                      fill="none"
                      stroke="rgba(255,255,255,0.75)"
                      strokeWidth="1.2"
                      strokeDasharray="5 5"
                    />
                    <line
                      x1="160"
                      y1="60"
                      x2="160"
                      y2="330"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="1"
                    />
                    <line
                      x1="60"
                      y1="195"
                      x2="260"
                      y2="195"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="1"
                    />
                  </svg>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={captureFromVideo}
                    className="px-4 py-2 rounded-md bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 inline-flex items-center gap-1.5"
                  >
                    <CameraIcon className="w-3.5 h-3.5" />
                    <span>Capture {activeAngle.toUpperCase()} Frame</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-2 rounded-md border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : activePreviewUrl ? (
              <div className="w-full flex flex-col items-center">
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full max-h-[380px] rounded border border-neutral-200 bg-white"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-100 inline-flex items-center gap-1.5"
                  >
                    <CameraIcon className="w-3.5 h-3.5" />
                    <span>Retake via Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-100 inline-flex items-center gap-1.5"
                  >
                    <UploadIcon className="w-3.5 h-3.5" />
                    <span>Upload Another Angle</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center max-w-sm py-8">
                <div className="w-11 h-11 rounded-full border border-neutral-300 bg-white mx-auto flex items-center justify-center text-neutral-700 mb-3">
                  <ScanIcon className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-neutral-900">
                  Align face in neutral daylight or upload photo
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  Images are analyzed locally on your device for erythema,
                  pigment distribution, sebum shine, and texture metrics.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-3.5 py-2 rounded-md bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 inline-flex items-center gap-1.5"
                  >
                    <CameraIcon className="w-3.5 h-3.5" />
                    <span>Start Live Scan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-md border border-neutral-200 bg-white text-neutral-800 text-xs font-medium hover:bg-neutral-100 inline-flex items-center gap-1.5"
                  >
                    <UploadIcon className="w-3.5 h-3.5" />
                    <span>Upload Face Photo</span>
                  </button>
                </div>
                {cameraError && (
                  <p className="text-xs text-neutral-600 mt-3 border border-neutral-200 bg-white rounded px-3 py-2">
                    {cameraError}
                  </p>
                )}
              </div>
            )}

            {(analyzing || generatingRx) && (
              <div className="absolute inset-0 bg-white/85 backdrop-blur-[1px] flex items-center justify-center">
                <div className="border border-neutral-300 bg-white px-4 py-2.5 rounded-md text-xs font-mono text-neutral-800">
                  {generatingRx
                    ? "GENERATING AUTHENTICATED RX & RECEIPT..."
                    : "EXTRACTING OPTICAL DERMAL TELEMETRY..."}
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </div>

          {/* Demo Clinical Profiles for instant walkthrough */}
          <div className="border border-neutral-200 rounded-lg p-4 bg-white">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 mb-2">
              Clinical Case Presets (Edit Intake or Generate Authenticated Rx)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {DEMO_CLINICAL_CASES.map((demo) => (
                <div
                  key={demo.id}
                  className="p-2.5 rounded-md border border-neutral-200 bg-neutral-50/40 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="text-xs font-medium text-neutral-900">
                      {demo.title}
                    </div>
                    <div className="text-[11px] text-neutral-500 mt-0.5 line-clamp-2">
                      {demo.subtitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 border-t border-neutral-200/80">
                    <button
                      type="button"
                      onClick={() => handleDemoClick(demo, false)}
                      className="flex-1 py-1 px-2 rounded border border-neutral-200 bg-white hover:bg-neutral-100 text-[11px] font-medium text-neutral-700"
                    >
                      Load Intake
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDemoClick(demo, true)}
                      className="flex-1 py-1 px-2 rounded bg-neutral-900 hover:bg-neutral-800 text-[11px] font-medium text-white"
                    >
                      Generate Rx
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Extracted Optical Telemetry Readout */}
        <div className="lg:col-span-5 space-y-4">
          <div className="border border-neutral-200 rounded-lg bg-white p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Optical Extraction Readout
                </div>
                <div className="text-sm font-medium text-neutral-900 mt-0.5">
                  {telemetry
                    ? `${telemetry.source.toUpperCase()} · ${telemetry.angleCount} Angle(s)`
                    : "Awaiting Face Frame"}
                </div>
              </div>
              {telemetry && (
                <span className="font-mono text-[11px] px-2 py-1 rounded bg-neutral-100 border border-neutral-200 text-neutral-700">
                  Fitzpatrick ~{telemetry.estimatedFitzpatrick}
                </span>
              )}
            </div>

            {telemetry ? (
              <>
                <div className="space-y-3">
                  {[
                    {
                      label: "Erythema / Vascular Redness Index",
                      val: telemetry.erythemaIndex,
                      note: "R-G hemoglobin reflectance delta",
                    },
                    {
                      label: "Melanin / Pigment Variance",
                      val: telemetry.melaninVariance,
                      note: "Luminance dispersion across skin ROI",
                    },
                    {
                      label: "Sebum / Specular Shine Index",
                      val: telemetry.sebumShineIndex,
                      note: "High-luminance low-chroma ratio",
                    },
                    {
                      label: "Texture & Pore Contrast",
                      val: telemetry.texturePoreIndex,
                      note: "Local edge gradient density",
                    },
                    {
                      label: "Periorbital Luminance Delta",
                      val: telemetry.periorbitalDelta,
                      note: "Under-eye vs malar brightness gap",
                    },
                  ].map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-medium text-neutral-800">
                          {item.label}
                        </span>
                        <span className="font-mono text-neutral-900 tabular-nums">
                          {item.val}/100
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-neutral-900 rounded-full transition-all duration-300"
                          style={{ width: `${item.val}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-neutral-400">
                        {item.note}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-neutral-200 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="border border-neutral-200 rounded p-2.5 bg-neutral-50/50">
                    <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                      Lighting / Exposure
                    </div>
                    <div className="font-mono text-neutral-900 mt-0.5 capitalize">
                      {telemetry.lightingQuality} ({telemetry.ambientLuminance})
                    </div>
                  </div>
                  <div className="border border-neutral-200 rounded p-2.5 bg-neutral-50/50">
                    <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                      Sharpness / Skin ROI
                    </div>
                    <div className="font-mono text-neutral-900 mt-0.5 tabular-nums">
                      {telemetry.sharpnessScore}% · {telemetry.skinCoveragePct}%
                    </div>
                  </div>
                  <div className="border border-neutral-200 rounded p-2.5 bg-neutral-50/50">
                    <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                      ITA° Colorimetry
                    </div>
                    <div className="font-mono text-neutral-900 mt-0.5 tabular-nums">
                      {telemetry.itaAngleDeg}° (Est. Type {telemetry.estimatedFitzpatrick})
                    </div>
                  </div>
                  <div className="border border-neutral-200 rounded p-2.5 bg-neutral-50/50">
                    <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                      Resolution
                    </div>
                    <div className="font-mono text-neutral-900 mt-0.5 tabular-nums">
                      {telemetry.imageWidth}×{telemetry.imageHeight}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-10 text-center space-y-2">
                <p className="text-xs text-neutral-500">
                  No facial telemetry extracted yet.
                </p>
                <p className="text-[11px] text-neutral-400 max-w-xs mx-auto">
                  Capture a frame, upload a photo, or choose a Clinical Case
                  Preset to populate optical skin markers.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
