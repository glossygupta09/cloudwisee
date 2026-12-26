import { NextResponse } from "next/server";
import { buildHealthPayload } from "@/lib/system-info";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(buildHealthPayload(), { status: 200 });
}
