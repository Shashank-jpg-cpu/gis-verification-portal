import { NextRequest, NextResponse } from "next/server";
import { addIssue, listIssues, NewVerificationIssue, updateIssue } from "@/lib/storage";

export const dynamic = "force-dynamic";

function parseIssuePayload(body: Record<string, unknown>): NewVerificationIssue | { error: string } {
  const circle = String(body.circle ?? "").trim();
  const division = String(body.division ?? "").trim();
  const name = String(body.name ?? "").trim();
  const rfRl = body.rfRl === "RL" ? "RL" : "RF";
  const geospatialMismatch =
    body.geospatialMismatch === "Heavy"
      ? "Heavy"
      : body.geospatialMismatch === "Slight" || body.geospatialMismatch === "Slite"
      ? "Slight"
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
      : body.surveyNotAvailable === "Both"
      ? "Both"
      : body.surveyNotAvailable === "NULL"
      ? "NULL"
      : "Notification";
  const surveyNoXx =
    body.surveyNoXx === "Full"
      ? "Full"
      : body.surveyNoXx === "Partially"
      ? "Partially"
      : "NULL";
  const otherIssues = String(body.otherIssues ?? "").trim();
  const verifiedBy = String(body.verifiedBy ?? "").trim();

  if (!circle || !division || !name || !verifiedBy) {
    return { error: "Circle, Division, Name, and Verified By are required." };
  }

  return {
    circle,
    division,
    name,
    rfRl,
    geospatialMismatch,
    areaMismatch: areaMismatch || "N/A",
    areaDiffPct,
    overlapSurvey,
    surveyNotAvailable,
    surveyNoXx,
    otherIssues,
    verifiedBy,
  };
}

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
    const body = (await req.json()) as Record<string, unknown>;
    const parsed = parseIssuePayload(body);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const result = await addIssue(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save issue";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing issue id" }, { status: 400 });
    }

    const parsed = parseIssuePayload(body);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const result = await updateIssue(id, parsed);
    if (!result.issue) {
      return NextResponse.json({ error: "Issue not found" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update issue";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
