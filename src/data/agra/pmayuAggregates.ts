import raw from "./raw/pmayu_aggregates.json";

export const AGRA_AGGREGATE_NOTICE = "Aggregated from 25,596 PMAY-U beneficiary records at 250 m resolution. Individual records are not held in this application.";
export const AGRA_SUPPRESSION_NOTICE = "Only rows with at least 10 houses are published. Sparse grid cells were suppressed and merged into neighbouring cells outside this application. Small village and land-use groups were combined. Below-threshold supplied rows are withheld here, not merged or corrected.";

export type AggregateRow = Readonly<Record<string, string | null>>;
export interface AgraAggregateTable {
  id: string;
  title: string;
  source_file: string;
  source_row_count: number;
  source_total: number;
  withheld_row_count: number;
  rows: readonly AggregateRow[];
}

export const AGRA_AGGREGATES = raw;
export const AGRA_AGGREGATE_TABLES: readonly AgraAggregateTable[] = raw.tables;

export function aggregateHouses(row: AggregateRow): number {
  const houses = row["houses"];
  if (!houses || !/^\d+$/.test(houses)) throw new Error("Invalid aggregate house count");
  return Number(houses);
}

export function aggregateReconciliation(table: AgraAggregateTable) {
  const published = table.rows.reduce((total, row) => total + aggregateHouses(row), 0);
  return {
    published,
    sourceTotal: table.source_total,
    unpublished: table.source_total - published,
    unaccountedLocated: raw.source_geocoded - table.source_total,
    sourceWithoutCoordinates: raw.source_population - raw.source_geocoded,
    reconciles: table.source_total === raw.source_geocoded && table.withheld_row_count === 0,
  };
}

/** Non-village labels remain labels. Never use these source names as entity joins. */
export function aggregateLabel(row: AggregateRow): string {
  const label = row["cell_id"] ?? row["band_km"] ?? row["village"] ?? row["proposed_land_use_2031"] ?? "Unnamed";
  return label.startsWith("(no name in source:") ? "Unnamed in source" : label;
}

export function validateAgraAggregates() {
  const issues: string[] = [];
  for (const table of AGRA_AGGREGATE_TABLES) {
    if (table.rows.some((r) => aggregateHouses(r) < 10)) throw new Error(`Unsafe published aggregate in ${table.id}`);
    const status = aggregateReconciliation(table);
    if (status.unaccountedLocated) issues.push(`${table.title}: ${status.unaccountedLocated} located houses are not accounted for in the supplied table.`);
    if (table.withheld_row_count) issues.push(`${table.title}: ${table.withheld_row_count} below-threshold row withheld.`);
  }
  return issues;
}

export const AGRA_AGGREGATE_ISSUES = validateAgraAggregates();