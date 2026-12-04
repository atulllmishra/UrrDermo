import { NextRequest, NextResponse } from "next/server";
import { analyzeInciList } from "@/lib/derma/inciAnalyzer";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      inciText: string;
      activeRxNames?: string[];
      allergies?: string[];
      pregnantOrNursing?: boolean;
      barrierCompromised?: boolean;
      acneProne?: boolean;
      seborrheic?: boolean;
    };

    if (!body || typeof body.inciText !== "string" || !body.inciText.trim()) {
      return NextResponse.json(
        { error: "Provide an INCI ingredient list to analyze." },
        { status: 400 }
      );
    }

    const analysis = analyzeInciList(body);
    return NextResponse.json(analysis);
  } catch {
    return NextResponse.json(
      { error: "INCI analysis failed." },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
