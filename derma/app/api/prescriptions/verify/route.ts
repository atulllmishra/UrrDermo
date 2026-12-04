import { NextRequest, NextResponse } from "next/server";
import {
  listRecentSignedIds,
  verifyPrescriptionRecord,
} from "@/lib/derma/serverVerification";
import { VerifiedPrescription } from "@/lib/derma/types";

export async function GET(req: NextRequest) {
  const rxId = req.nextUrl.searchParams.get("rxId");
  if (!rxId) {
    return NextResponse.json({
      recentIds: listRecentSignedIds(),
    });
  }

  const result = verifyPrescriptionRecord({ rxId });
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      rxId?: string;
      record?: VerifiedPrescription;
    };
    const result = verifyPrescriptionRecord({
      rxId: body.rxId,
      record: body.record,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      {
        valid: false,
        status: "INVALID_SIGNATURE",
        message: "Malformed verification payload.",
        checkedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
