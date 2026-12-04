import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "urrdermo",
    protocolVersion: "2.4",
    endpoints: [
      "/api/consultations/analyze",
      "/api/prescriptions/verify",
      "/api/inci/check",
    ],
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
