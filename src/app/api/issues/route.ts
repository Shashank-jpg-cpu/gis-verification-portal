import { NextRequest, NextResponse } from "next/server";
import { addIssue, deleteIssue, listIssues } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listIssues();
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load issues";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const circle = String(body.circle ?? "").trim();
    const division = String(body.division ?? "").trim();
    const name = String(body.name ?? "").trim();
    const rfRl = body.rfRl === "RL" ? "RL" : "RF";
    const geospatialMismatch =
      body.geospatialMismatch === "Heavy"
        ? "Heavy"
        : body.geospatialMismatch === "NULL"
        ? "NULL"
        : "Moderate";
    const areaMismatch = String(body.areaMismatch ?? "").trim();
    const areaDiffPct =
      typeof body.areaDiffPct === "number" && Number.isFinite(body.areaDiffPct)
        ? body.areaDiffPct
        : null;
    const overlapSurvey = body.overlapSurvey === "Yes" ? "Yes" : "No";
    const surveyNotAvailable =
      body.surveyNotAvailable === "Portal"
        ? "Portal"
        : body.surveyNotAvailable === "NULL"
        ? "NULL"
        : "Notification";
    const otherIssues = String(body.otherIssues ?? "").trim();
    const verifiedBy = String(body.verifiedBy ?? "").trim();

    if (!circle || !division || !name || !verifiedBy) {
      return NextResponse.json(
        { error: "Circle, Division, Name, and Verified By are required." },
        { status: 400 }
      );
    }

    const result = await addIssue({
      circle,
      division,
      name,
      rfRl,
      geospatialMismatch,
      areaMismatch: areaMismatch || "N/A",
      areaDiffPct,
      overlapSurvey,
      surveyNotAvailable,
      otherIssues,
      verifiedBy,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save issue";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing issue id" }, { status: 400 });
    }
    const result = await deleteIssue(id);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete issue";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
