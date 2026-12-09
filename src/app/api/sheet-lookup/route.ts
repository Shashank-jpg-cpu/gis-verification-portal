import { NextRequest, NextResponse } from "next/server";
import { lookupAreaDifference } from "@/lib/sheet";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const circle = searchParams.get("circle") ?? "";
    const division = searchParams.get("division") ?? "";
    const name = searchParams.get("name") ?? "";
    const rfRlRaw = (searchParams.get("rfRl") ?? "RF").toUpperCase();
    const rfRl = rfRlRaw === "RL" ? "RL" : "RF";

    const result = await lookupAreaDifference({
      circle,
      division,
      name,
      rfRl,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sheet lookup failed";
    return NextResponse.json(
      {
        found: false,
        sheet: "RF",
        suggestions: [],
        message,
      },
      { status: 500 }
    );
  }
}
