import { masterPlanCrs, MASTERPLAN_CRS_BASIS } from "./masterPlanCrs";
import raw from "./raw/roads.json";
import summary from "./raw/roads_summary.json";

export const ROAD_WIDTH_BANDS = ["Under 18 M", "18–30 M", "Over 30–45 M", "Over 45–60 M", "Over 60 M", "Not available"];
export function roadWidthBand(width: number | null): string {
  if (width === null) return "Not available";
  if (width < 18) return "Under 18 M";
  if (width <= 30) return "18–30 M";
  if (width <= 45) return "Over 30–45 M";
  if (width <= 60) return "Over 45–60 M";
  return "Over 60 M";
}
export function roadPlanVintage(remarks: string | null): string | null {
  if (remarks === "Master Plan 2021 Existing Road") return "2021 existing";
  if (remarks === "Master Plan 2021 Proposed Road") return "2021 proposed carry-over";
  if (remarks === "Master Plan 2031 Proposed Road" || remarks === "Master Plan 2031 Prposed Road") return "2031 proposed";
  return null;
}
function numeric(value: string | null): number | null {
  if (value === null) return null;
  if (value.trim() === "" || !Number.isFinite(Number(value))) throw new Error("Invalid road numeric source value");
  return Number(value);
}
export const AGRA_ROADS = raw.map((row) => {
  const match = row.ROW?.match(/^(\d+(?:\.\d+)?)\s*[Mm]$/);
  const rowWidth = match?.[1] ? numeric(match[1]) : null;
  return {
    id: `ROAD-AGRA-${row.feature_id}`,
    city_id: "CITY-AGRA" as const,
    source_feature_id: row.feature_id,
    type: row.Type,
    right_of_way: row.ROW,
    right_of_way_width_m: rowWidth,
    width_band: roadWidthBand(rowWidth),
    width: numeric(row.Width),
    width_source: row.Width,
    length: numeric(row.Length),
    length_source: row.Length,
    length_unit: null,
    label: row.Lebel,
    remarks: row.Remarks,
    plan_vintage: roadPlanVintage(row.Remarks),
    vintage_basis: row.Remarks === "Master Plan 2031 Prposed Road" ? "Derived from source spelling 'Prposed'; raw remark retained" : "Derived from source Remarks, not proof of construction or operation",
    geometry: null,
    crs: masterPlanCrs("Road_4"),
      crs_basis: MASTERPLAN_CRS_BASIS,
    record_type: "VERIFIED" as const,
    provenance: "government_records" as const,
    data_classification: "PUBLIC_GOVERNMENT" as const,
    source_id: "SRC-AGRA-MASTERPLAN-2031",
    source_file: "masterplan-roads.tsv",
    accessed_date: "2026-11-24",
    observation_date: null,
    raw_attributes: row,
  };
});
export type AgraRoad = typeof AGRA_ROADS[number];
export const AGRA_ROAD_SUMMARY = summary;
export const AGRA_ROAD_NOTES = [
  "The source has 17 distinct right-of-way strings, including 6 M and formatting variants such as 100M, 30 m and 45 m. The stated 9–100 M range omits three 6 M records. All source strings are retained.",
  "73 proposed records have the exact ROW string '30 M' and 70 have '45 M'. One additional proposed record has '30 m' and another has '45 m'. Width-band filters include these variants without changing the source strings.",
  "81 remarks read 'Master Plan 2031 Prposed Road'. Plan vintage interprets this source spelling as 2031 proposed, with the original remark and derivation note retained.",
];