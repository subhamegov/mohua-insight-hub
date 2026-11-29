import { masterPlanCrs, MASTERPLAN_CRS_BASIS } from "./masterPlanCrs";
import raw from "./raw/water_bodies.json";

function parseNumeric(value: string | null): number | null {
  if (value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) throw new Error(`Invalid water-body numeric value: ${value}`);
  return parsed;
}

export const AGRA_WATER_BODIES = raw.map((row) => ({
  id: `WATER-AGRA-${row.feature_id}`,
  city_id: "CITY-AGRA" as const,
  source_feature_id: row.feature_id,
  class_j: row.Class_J,
  sub_class: row.Sub_Class,
  code: row.Code,
  land_use: row.LU,
  shape_area: parseNumeric(row.SHAPE_Area),
  shape_length: parseNumeric(row.SHAPE_Leng),
  geometry: null,
  geometry_pending: true,
  crs: masterPlanCrs("Water_Bodies"),
  crs_basis: MASTERPLAN_CRS_BASIS,
  source_id: "SRC-AGRA-MASTERPLAN-2031" as const,
  source_file: "masterplan-water-bodies.tsv" as const,
  accessed_date: "2026-11-24" as const,
  observation_date: null,
  record_type: "VERIFIED" as const,
  provenance: "government_records" as const,
  data_classification: "PUBLIC_GOVERNMENT" as const,
  raw_attributes: row,
}));