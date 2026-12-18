export interface SheetRow {
  circle: string;
  division: string;
  name: string;
  colF: number | null;
  colK: number | null;
}

export interface AreaLookupResult {
  found: boolean;
  sheet: "RF" | "RL";
  matchedName?: string;
  circle?: string;
  division?: string;
  colF?: number | null;
  colK?: number | null;
  diffPct?: number | null;
  formattedDiff?: string;
  exceedsFivePercent?: boolean;
  suggestions: string[];
  message?: string;
}

const SPREADSHEET_ID = "1r0rRxR5_5MG7Yt4p1x8Q1gusoA3DAbh4pyy6KWTxaEw";
const SHEET_GIDS: Record<"RF" | "RL", string> = {
  RF: "1204036234",
  RL: "561166940",
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\r") {
        // ignore CR
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function normalizeText(val: string): string {
  return val
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCircle(val: string): string {
  const n = normalizeText(val);
  if (n.startsWith("smtr")) return "smtr";
  if (n.startsWith("atr")) return "atr";
  if (n.startsWith("str")) return "str";
  if (n.startsWith("kmtr")) return "kmtr";
  if (n.startsWith("mtr")) return "mtr";
  if (n === "trichy" || n === "tiruchirappalli" || n === "tiruchirapalli") {
    return "trichy";
  }
  if (n === "viluppuram" || n === "villupuram") {
    return "viluppuram";
  }
  return n;
}

function normalizeDivision(val: string): string {
  const n = normalizeText(val)
    .replace(/\s+division$/i, "")
    .replace(/\s+forest$/i, "")
    .trim();

  if (n === "wl__chennai" || n === "chennai_wl" || n === "wl chennai") {
    return "chennai_wl";
  }
  if (n.startsWith("ramanathapuram wl") || n === "wl ramanathapuram") {
    return "wl_ramanathapuram";
  }
  if (n.startsWith("ramanathapuram")) {
    return "ramanathapuram";
  }
  if (n === "tiruvallur" || n === "thiruvallur") {
    return "thiruvallur";
  }
  if (n === "kanchipuram" || n === "kancheepuram") {
    return "kancheepuram";
  }
  if (n === "wl_nagapattinam" || n === "nagapattinam") {
    return "nagapattinam";
  }
  if (n === "kalakad" || n === "kalakkad") {
    return "kalakkad";
  }
  if (n === "nilgiris" || n === "nilgiris forest") {
    return "nilgiris";
  }
  return n.replace(/\s*\\.*$/, "").trim();
}

function parseNumber(val: string | undefined): number | null {
  if (!val) return null;
  const cleaned = val.replace(/,/g, "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

const cache: Record<string, { fetchedAt: number; rows: SheetRow[] }> = {};
const CACHE_TTL_MS = 60_000; // 1 minute cache for fast live typing

export async function fetchSheetRows(sheetType: "RF" | "RL"): Promise<SheetRow[]> {
  const now = Date.now();
  const cached = cache[sheetType];
  if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.rows;
  }

  const gid = SHEET_GIDS[sheetType];
  const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=${gid}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${sheetType} sheet (${res.status})`);
  }

  const csvText = await res.text();
  const parsed = parseCsv(csvText);

  const rows: SheetRow[] = [];
  for (let i = 1; i < parsed.length; i++) {
    const r = parsed[i];
    if (!r || r.length < 4) continue;
    const circle = (r[1] ?? "").trim();
    const division = (r[2] ?? "").trim();
    const name = (r[3] ?? "").trim();
    if (!circle || !division || !name) continue;
    if (normalizeText(circle) === "circle") continue;

    rows.push({
      circle,
      division,
      name,
      colF: parseNumber(r[5]),
      colK: parseNumber(r[10]),
    });
  }

  cache[sheetType] = { fetchedAt: now, rows };
  return rows;
}

export async function lookupAreaDifference(params: {
  circle: string;
  division: string;
  name: string;
  rfRl: "RF" | "RL";
}): Promise<AreaLookupResult> {
  const { circle, division, name, rfRl } = params;
  const rows = await fetchSheetRows(rfRl);

  const targetCircle = normalizeCircle(circle);
  const targetDivision = normalizeDivision(division);
  const targetName = normalizeText(name);

  // Filter rows matching Circle + Division
  const divRows = rows.filter((r) => {
    const cMatch = !targetCircle || normalizeCircle(r.circle) === targetCircle;
    const dMatch =
      !targetDivision ||
      normalizeDivision(r.division) === targetDivision ||
      normalizeText(r.division) === normalizeText(division);
    return cMatch && dMatch;
  });

  const pool = divRows.length > 0 ? divRows : rows;

  const suggestions = Array.from(
    new Set(
      divRows
        .map((r) => r.name)
        .filter((n) => !targetName || normalizeText(n).includes(targetName))
    )
  ).slice(0, 200);

  if (!targetName) {
    return {
      found: false,
      sheet: rfRl,
      suggestions,
      message: "Enter RF/RL name to calculate area difference",
    };
  }

  // Exact normalized match first, then startsWith
  const exact =
    pool.find((r) => normalizeText(r.name) === targetName) ??
    divRows.find((r) => normalizeText(r.name).startsWith(targetName));

  if (!exact) {
    return {
      found: false,
      sheet: rfRl,
      suggestions,
      message: `No matching ${rfRl} entry found in ${division || circle || "sheet"}`,
    };
  }

  if (exact.colF === null || exact.colF === 0 || exact.colK === null) {
    return {
      found: true,
      sheet: rfRl,
      matchedName: exact.name,
      circle: exact.circle,
      division: exact.division,
      colF: exact.colF,
      colK: exact.colK,
      diffPct: null,
      formattedDiff: "N/A",
      exceedsFivePercent: false,
      suggestions,
      message:
        exact.colK === null
          ? "Polygon Area (Col K) is missing in sheet"
          : "Division Area (Col F) is missing or zero in sheet",
    };
  }

  const diffPct = ((exact.colK - exact.colF) / exact.colF) * 100;
  const rounded = Math.round(diffPct * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  const formattedDiff = `${sign}${rounded.toFixed(1)}%`;
  const exceedsFivePercent = Math.abs(diffPct) > 5;

  return {
    found: true,
    sheet: rfRl,
    matchedName: exact.name,
    circle: exact.circle,
    division: exact.division,
    colF: exact.colF,
    colK: exact.colK,
    diffPct: rounded,
    formattedDiff,
    exceedsFivePercent,
    suggestions,
  };
}
