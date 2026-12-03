import { db } from "../records/client";
import { breweries, datasetSyncs } from "./schema";
import { BREWERY_DATASET_URL } from "./source";

export type SyncResult = {
  rowCount: number;
  skipped: number;
};

// =========================================================================
// #region 1. ENTRY POINT
// Download the bulk file and replace the local catalog
// =========================================================================

export async function syncBreweries(): Promise<SyncResult> {
  const response = await fetch(BREWERY_DATASET_URL, {
    headers: { accept: "text/csv", "user-agent": "cellar-index" },
  });
  if (!response.ok) {
    throw new Error(`Brewery download failed (${response.status}).`);
  }
  const csv = await response.text();
  if (!csv.startsWith("id,")) {
    throw new Error("Brewery download was not the expected CSV.");
  }
  const { rows, skipped } = parseBreweries(csv);
  if (rows.length === 0) {
    throw new Error("Brewery download contained no rows.");
  }

  db.transaction((tx) => {
    tx.delete(breweries).run();
    for (const chunk of chunks(rows, 200)) {
      tx.insert(breweries).values(chunk).run();
    }
    tx.insert(datasetSyncs)
      .values({
        id: crypto.randomUUID(),
        source: BREWERY_DATASET_URL,
        rowCount: rows.length,
        syncedAt: new Date(),
      })
      .run();
  });

  return { rowCount: rows.length, skipped };
}

// #endregion

// =========================================================================
// #region 2. CSV
// RFC-style quotes, then map columns onto the brewery table
// =========================================================================

type BreweryInsert = typeof breweries.$inferInsert;

function parseBreweries(csv: string) {
  const table = parseCsv(csv);
  const [header, ...body] = table;
  if (!header) {
    return { rows: [], skipped: 0 };
  }
  const index = new Map(header.map((name, position) => [name.trim(), position]));
  const rows: BreweryInsert[] = [];
  let skipped = 0;
  for (const cells of body) {
    const row = toBrewery(cells, index);
    if (row) rows.push(row);
    else skipped += 1;
  }
  return { rows, skipped };
}

function toBrewery(cells: string[], index: Map<string, number>): BreweryInsert | null {
  const read = (name: string) => cells[index.get(name) ?? -1]?.trim() ?? "";
  const id = read("id");
  const name = read("name");
  const city = read("city");
  const stateProvince = read("state_province") || read("state");
  const country = read("country");
  const breweryType = read("brewery_type");
  if (!id || !name || !city || !stateProvince || !country || !breweryType) {
    return null;
  }
  return {
    id,
    name,
    breweryType,
    address1: emptyToNull(read("address_1") || read("street")),
    city,
    stateProvince,
    postalCode: read("postal_code"),
    country,
    phone: emptyToNull(read("phone")),
    websiteUrl: emptyToNull(read("website_url")),
    longitude: numberOrNull(read("longitude")),
    latitude: numberOrNull(read("latitude")),
  };
}

function parseCsv(csv: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const char = csv[i];
    if (quoted) {
      if (char === '"') {
        if (csv[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }
    if (char !== "\r") field += char;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim().length > 0));
}

function emptyToNull(value: string) {
  return value.length > 0 ? value : null;
}

function numberOrNull(value: string) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function chunks<T>(items: T[], size: number) {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    groups.push(items.slice(index, index + size));
  }
  return groups;
}

// #endregion
