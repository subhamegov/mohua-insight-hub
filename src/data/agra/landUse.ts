import { masterPlanCrs, MASTERPLAN_CRS_BASIS } from "./masterPlanCrs";
import rows from "./raw/land_use.json";
import summary from "./raw/land_use_summary.json";
import { AGRA_GEOGRAPHY_FEATURES } from "./referenceGeography";

export const AGRA_LAND_USE_COLUMN_NOTE = "PLU_2031_9 is the operative display column, not a confirmed authoritative classification. PLU_2031_2 and PLU_2031_1 are retained for comparison. The nine class columns may reflect successive revision passes. Agra Development Authority must confirm which column is authoritative.";

export const AGRA_LAND_USE = {
  geometry_pending: true,
  geometry_note: "These are shapefile attribute records. Polygon geometry has not been converted. No centroid or other coordinate is invented.",
  operative_column: "PLU_2031_9",
  authoritative_column_confirmed: false,
  column_note: AGRA_LAND_USE_COLUMN_NOTE,
  source_id: "SRC-AGRA-MASTERPLAN-2031",
  accessed_date: "2026-11-24",
  records: rows.map((row) => {
    if (row.Area_Ha !== null && !Number.isFinite(Number(row.Area_Ha))) throw new Error("Invalid source land-use area");
    return {
      id: `LAND-AGRA-2031-${row.feature_id}`,
      city_id: "CITY-AGRA" as const,
      source_feature_id: row.feature_id,
      source_file: "masterplan-land-use-2031.tsv",
      source_id: "SRC-AGRA-MASTERPLAN-2031",
      accessed_date: "2026-11-24",
      observation_date: null,
      record_type: "VERIFIED" as const,
      provenance: "government_records" as const,
      data_classification: "PUBLIC_GOVERNMENT" as const,
      geometry: null,
      crs: masterPlanCrs("Proposed_Land_Use_2031_V9"),
      crs_basis: MASTERPLAN_CRS_BASIS,
      operative_class: row.PLU_2031_9,
      comparison_class_2: row.PLU_2031_2,
      comparison_class_1: row.PLU_2031_1,
      operative_column: "PLU_2031_9",
      authoritative_column_confirmed: false,
      area_ha_source: row.Area_Ha,
      area_ha: row.Area_Ha === null ? null : Number(row.Area_Ha),
      village: row.Village,
      sajra_number: row.Sajra_No,
      authority_1: row.Authority1,
      authority_2: row.Authority2,
      authority_3: row.Authority3,
      raw_attributes: row,
    };
  }),
};
export type AgraLandUseRecord = typeof AGRA_LAND_USE.records[number];
export const AGRA_LAND_USE_SUMMARY = summary;
export const AGRA_PLAN_BOUNDARY_AREA = AGRA_GEOGRAPHY_FEATURES.find((f)=>f.properties.source_layer === "Master_Plan_Boundary_Updated")?.properties.raw_attributes["Area"] ?? null;

export function agraLandUseColumnCoverage() {
  return ["PLU_2031_9", "PLU_2031_2", "PLU_2031_1"].map((column) => {
    const values = rows.map((r)=>r[column as "PLU_2031_9" | "PLU_2031_2" | "PLU_2031_1"]).filter((v)=>v !== null);
    return { column, populated: values.length, classes: new Set(values).size };
  });
}