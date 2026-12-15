import { neon } from "@neondatabase/serverless";
import { Redis } from "@upstash/redis";
import fs from "fs/promises";
import path from "path";

export interface VerificationIssue {
  id: string;
  slNo: number;
  circle: string;
  division: string;
  name: string;
  rfRl: "RF" | "RL";
  geospatialMismatch: "Moderate" | "Slight" | "Heavy" | "NULL";
  areaMismatch: string;
  areaDiffPct: number | null;
  overlapSurvey: "Yes" | "No";
  surveyNotAvailable: "Notification" | "Portal" | "Both" | "NULL";
  surveyNoXx: "Full" | "Partially" | "NULL";
  otherIssues: string;
  verifiedBy: string;
  createdAt: string;
}

export type NewVerificationIssue = Omit<VerificationIssue, "id" | "slNo" | "createdAt">;

export type StorageMode = "postgres" | "redis" | "local";

export function getStorageMode(): StorageMode {
  if (process.env.DATABASE_URL || process.env.POSTGRES_URL) {
    return "postgres";
  }
  if (
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
  ) {
    return "redis";
  }
  return "local";
}

function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("Missing DATABASE_URL / POSTGRES_URL");
  return neon(url);
}

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Missing Redis REST credentials");
  return new Redis({ url, token });
}

const LOCAL_FILE = path.join(process.cwd(), ".data", "issues.json");
const REDIS_KEY = "gis_verification_issues_v1";

async function ensurePostgresTable() {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS verification_issues (
      id TEXT PRIMARY KEY,
      sl_no SERIAL,
      circle TEXT NOT NULL,
      division TEXT NOT NULL,
      name TEXT NOT NULL,
      rf_rl TEXT NOT NULL,
      geospatial_mismatch TEXT NOT NULL,
      area_mismatch TEXT NOT NULL,
      area_diff_pct DOUBLE PRECISION,
      overlap_survey TEXT NOT NULL,
      survey_not_available TEXT NOT NULL,
      survey_no_xx TEXT NOT NULL DEFAULT 'NULL',
      other_issues TEXT NOT NULL DEFAULT '',
      verified_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  await sql`
    ALTER TABLE verification_issues
    ADD COLUMN IF NOT EXISTS survey_no_xx TEXT NOT NULL DEFAULT 'NULL';
  `;
  await sql`
    UPDATE verification_issues
    SET geospatial_mismatch = 'Slight'
    WHERE geospatial_mismatch = 'Slite';
  `;
}

export async function listIssues(): Promise<{ issues: VerificationIssue[]; mode: StorageMode }> {
  const mode = getStorageMode();

  if (mode === "postgres") {
    await ensurePostgresTable();
    const sql = getSql();
    const rows = await sql`
      SELECT id, sl_no, circle, division, name, rf_rl, geospatial_mismatch,
             area_mismatch, area_diff_pct, overlap_survey, survey_not_available,
             survey_no_xx, other_issues, verified_by, created_at
      FROM verification_issues
      ORDER BY sl_no ASC;
    `;
    return {
      mode,
      issues: rows.map((r, idx) => ({
        id: String(r.id),
        slNo: idx + 1,
        circle: String(r.circle),
        division: String(r.division),
        name: String(r.name),
        rfRl: r.rf_rl as "RF" | "RL",
        geospatialMismatch: r.geospatial_mismatch as "Moderate" | "Slight" | "Heavy" | "NULL",
        areaMismatch: String(r.area_mismatch),
        areaDiffPct: r.area_diff_pct !== null ? Number(r.area_diff_pct) : null,
        overlapSurvey: r.overlap_survey as "Yes" | "No",
        surveyNotAvailable: r.survey_not_available as "Notification" | "Portal" | "Both" | "NULL",
        surveyNoXx: (r.survey_no_xx ?? "NULL") as "Full" | "Partially" | "NULL",
        otherIssues: String(r.other_issues ?? ""),
        verifiedBy: String(r.verified_by),
        createdAt: new Date(String(r.created_at)).toISOString(),
      })),
    };
  }

  if (mode === "redis") {
    const redis = getRedis();
    const raw = await redis.get<VerificationIssue[]>(REDIS_KEY);
    const items = Array.isArray(raw) ? raw : [];
    return {
      mode,
      issues: items.map((item, idx) => ({ ...item, slNo: idx + 1 })),
    };
  }

  // Local fallback for dev before cloud DB env vars are linked
  try {
    const text = await fs.readFile(LOCAL_FILE, "utf-8");
    const items = JSON.parse(text) as VerificationIssue[];
    return {
      mode,
      issues: items.map((item, idx) => ({ ...item, slNo: idx + 1 })),
    };
  } catch {
    return { mode, issues: [] };
  }
}

export async function addIssue(input: NewVerificationIssue): Promise<{ issue: VerificationIssue; mode: StorageMode }> {
  const mode = getStorageMode();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  if (mode === "postgres") {
    await ensurePostgresTable();
    const sql = getSql();
    await sql`
      INSERT INTO verification_issues (
        id, circle, division, name, rf_rl, geospatial_mismatch,
        area_mismatch, area_diff_pct, overlap_survey, survey_not_available,
        survey_no_xx, other_issues, verified_by, created_at
      ) VALUES (
        ${id}, ${input.circle}, ${input.division}, ${input.name}, ${input.rfRl},
        ${input.geospatialMismatch}, ${input.areaMismatch}, ${input.areaDiffPct},
        ${input.overlapSurvey}, ${input.surveyNotAvailable}, ${input.surveyNoXx},
        ${input.otherIssues}, ${input.verifiedBy}, ${createdAt}
      );
    `;
    const { issues } = await listIssues();
    const created = issues.find((i) => i.id === id) ?? {
      ...input,
      id,
      slNo: issues.length,
      createdAt,
    };
    return { mode, issue: created };
  }

  if (mode === "redis") {
    const redis = getRedis();
    const existing = (await redis.get<VerificationIssue[]>(REDIS_KEY)) ?? [];
    const next: VerificationIssue = {
      ...input,
      id,
      slNo: existing.length + 1,
      createdAt,
    };
    const updated = [...existing, next];
    await redis.set(REDIS_KEY, updated);
    return { mode, issue: next };
  }

  // Local fallback
  const { issues: existing } = await listIssues();
  const next: VerificationIssue = {
    ...input,
    id,
    slNo: existing.length + 1,
    createdAt,
  };
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify([...existing, next], null, 2), "utf-8");
  return { mode, issue: next };
}

export async function updateIssue(
  id: string,
  input: NewVerificationIssue
): Promise<{ issue: VerificationIssue | null; mode: StorageMode }> {
  const mode = getStorageMode();

  if (mode === "postgres") {
    await ensurePostgresTable();
    const sql = getSql();
    await sql`
      UPDATE verification_issues
      SET circle = ${input.circle},
          division = ${input.division},
          name = ${input.name},
          rf_rl = ${input.rfRl},
          geospatial_mismatch = ${input.geospatialMismatch},
          area_mismatch = ${input.areaMismatch},
          area_diff_pct = ${input.areaDiffPct},
          overlap_survey = ${input.overlapSurvey},
          survey_not_available = ${input.surveyNotAvailable},
          survey_no_xx = ${input.surveyNoXx},
          other_issues = ${input.otherIssues},
          verified_by = ${input.verifiedBy}
      WHERE id = ${id};
    `;
    const { issues } = await listIssues();
    const updated = issues.find((i) => i.id === id) ?? null;
    return { mode, issue: updated };
  }

  if (mode === "redis") {
    const redis = getRedis();
    const existing = (await redis.get<VerificationIssue[]>(REDIS_KEY)) ?? [];
    let updatedItem: VerificationIssue | null = null;
    const nextList = existing.map((item, idx) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, ...input, slNo: idx + 1 };
      return updatedItem;
    });
    if (updatedItem) {
      await redis.set(REDIS_KEY, nextList);
    }
    return { mode, issue: updatedItem };
  }

  const { issues: existing } = await listIssues();
  let updatedItem: VerificationIssue | null = null;
  const nextList = existing.map((item, idx) => {
    if (item.id !== id) return item;
    updatedItem = { ...item, ...input, slNo: idx + 1 };
    return updatedItem;
  });
  if (updatedItem) {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, JSON.stringify(nextList, null, 2), "utf-8");
  }
  return { mode, issue: updatedItem };
}
