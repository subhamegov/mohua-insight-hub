/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AGRA_AGGREGATES, AGRA_AGGREGATE_TABLES, aggregateHouses, aggregateLabel, aggregateReconciliation, validateAgraAggregates } from "./pmayuAggregates";

test("every published row in all five tables meets the ten-house threshold", () => {
  expect(AGRA_AGGREGATE_TABLES).toHaveLength(5);
  for (const table of AGRA_AGGREGATE_TABLES) for (const row of table.rows) expect(aggregateHouses(row)).toBeGreaterThanOrEqual(10);
});
test("source population is 25596, geocoded 25512, without coordinates 84", () => {
  expect(AGRA_AGGREGATES.source_population).toBe(25596);
  expect(AGRA_AGGREGATES.source_geocoded).toBe(25512);
  expect(AGRA_AGGREGATES.source_population - AGRA_AGGREGATES.source_geocoded).toBe(84);
});
test("539 grid cells remain, with source discrepancy of 50 located houses", () => {
  const table = AGRA_AGGREGATE_TABLES.find((t) => t.id === "placement-250m");
  if (!table) throw new Error("Grid missing");
  expect(table.rows).toHaveLength(539);
  expect(aggregateReconciliation(table).published).toBe(25462);
  expect(aggregateReconciliation(table).unaccountedLocated).toBe(50);
  expect(aggregateReconciliation(table).reconciles).toBe(false);
});
test("village grouping missing 143 outside-plan houses is reported, not invented", () => {
  const table = AGRA_AGGREGATE_TABLES.find((t) => t.id === "village-by-grouping");
  if (!table) throw new Error("Grouping missing");
  expect(table.source_total).toBe(25369);
  expect(aggregateReconciliation(table).unaccountedLocated).toBe(143);
});
test("both supplied below-threshold rows are withheld, not silently corrected", () => {
  const land = AGRA_AGGREGATE_TABLES.find((t) => t.id === "by-land-use");
  const bands = AGRA_AGGREGATE_TABLES.find((t) => t.id === "distance-bands");
  if (!land || !bands) throw new Error("Tables missing");
  expect(land.withheld_row_count).toBe(1);
  expect(aggregateReconciliation(land).unpublished).toBe(3);
  expect(bands.withheld_row_count).toBe(1);
  expect(aggregateReconciliation(bands).unpublished).toBe(2);
  expect(validateAgraAggregates()).toHaveLength(4);
});
test("no individual identifiers or dwelling coordinate fields enter the aggregate", () => {
  const forbidden = ["beneficiary_id", "beneficiary_name", "name", "dwelling_lat", "dwelling_lon", "latitude", "longitude", "address"];
  for (const table of AGRA_AGGREGATE_TABLES) for (const row of table.rows) {
    for (const field of forbidden) expect(Object.keys(row)).not.toContain(field);
  }
  expect(aggregateLabel({ village: "(no name in source: centroid 27.179N 78.011E)" })).toBe("Unnamed in source");
});