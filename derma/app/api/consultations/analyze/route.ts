import { NextRequest, NextResponse } from "next/server";
import { synthesizeClinicalEvaluation } from "@/lib/derma/clinicalEngine";
import { signPrescription } from "@/lib/derma/serverVerification";
import { ClinicalIntake, OpticalTelemetry } from "@/lib/derma/types";

interface AnalyzeRequestBody {
  intake: ClinicalIntake;
  telemetry: OpticalTelemetry | null;
}

async function tryOptionalClinicalEnrichment(
  intake: ClinicalIntake,
  primaryConditionName: string,
  triageStatus: string
): Promise<{ extraGuidance?: string; modelLabel?: string }> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return {};

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const prompt = [
      "You are a concise clinical dermatology assistant.",
      `Primary working impression: ${primaryConditionName}. Triage: ${triageStatus}.`,
      `Skin type: ${intake.skinType}, Fitzpatrick: ${intake.fitzpatrick}, Barrier: ${intake.barrierStatus}.`,
      `Patient description: ${intake.description.slice(0, 400)}`,
      "Write 1 concise two-sentence clinical adherence tip tailored to these triggers/actives. No markdown, plain text.",
    ].join("\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 120, temperature: 0.2 },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) return {};
    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return {};
    return {
      extraGuidance: text,
      modelLabel: "UrrDermo Clinical Engine v2.4 + Gemini 2.5 Flash Synthesis",
    };
  } catch {
    return {};
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AnalyzeRequestBody;
    if (!body?.intake || typeof body.intake.description !== "string") {
      return NextResponse.json(
        { error: "Invalid clinical intake payload." },
        { status: 400 }
      );
    }

    const { assessment, prescriptionDraft, extractedNlp } =
      synthesizeClinicalEvaluation(body.intake, body.telemetry ?? null);

    const enrichment = await tryOptionalClinicalEnrichment(
      body.intake,
      assessment.primaryCondition.name,
      assessment.triageStatus
    );

    if (enrichment.extraGuidance) {
      assessment.patientGuidance.push(enrichment.extraGuidance);
    }
    if (enrichment.modelLabel) {
      assessment.aiNarrativeModel = enrichment.modelLabel;
    }

    const prescription = signPrescription(prescriptionDraft);

    return NextResponse.json({
      assessment,
      prescription,
      extractedNlp,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process dermatological consultation." },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
