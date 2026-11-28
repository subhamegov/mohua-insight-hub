import raw from "./raw/poi.json";
import type { Asset } from "../types";

export interface AgraPoiSourceRow {
  source_file: string;
  source_row: string;
  layer: string;
  name_en: string | null;
  name_hi: string | null;
  address: string | null;
  zone: string | null;
  ward: string | null;
  latitude: string | null;
  longitude: string | null;
  geo_status: string;
  website: string | null;
  phone: string | null;
  email: string | null;
}

export interface AgraPoiAsset {
  asset_id: string;
  city_id: "CITY-AGRA";
  asset_type: string;
  name_en: string | null;
  name_hi: string | null;
  /** Exact source strings. Numeric conversion happens only at the map boundary. */
  coordinate: { latitude: string; longitude: string } | null;
  located: boolean;
  geo_status: string;
  owner: null;
  operator_agency: null;
  record_type: "VERIFIED";
  provenance: "government_records";
  data_classification: "PUBLIC_GOVERNMENT";
  source_id: "SRC-AGRA-POI";
  accessed_date: "2026-11-24";
  observation_date: null;
  raw_attributes: AgraPoiSourceRow;
}

function sourceCoordinate(row: AgraPoiSourceRow): AgraPoiAsset["coordinate"] {
  if (row.geo_status !== "ok") return null;
  const { latitude, longitude } = row;
  if (latitude === null || longitude === null || latitude.trim() === "" || longitude.trim() === "") throw new Error("Located POI is missing coordinates");
  const lat = Number(latitude), lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) throw new Error("Invalid located POI coordinates");
  return { latitude, longitude };
}

export const AGRA_POI_ASSETS: readonly AgraPoiAsset[] = raw.map((row) => {
  const coordinate = sourceCoordinate(row);
  return {
    // Application identifier derived from source file and row, not from a name.
    asset_id: `AST-AGRA-POI-${encodeURIComponent(row.source_file)}-${row.source_row}`,
    city_id: "CITY-AGRA",
    asset_type: row.layer,
    name_en: row.name_en,
    name_hi: row.name_hi,
    coordinate,
    located: coordinate !== null,
    geo_status: row.geo_status,
    owner: null,
    operator_agency: null,
    record_type: "VERIFIED",
    provenance: "government_records",
    data_classification: "PUBLIC_GOVERNMENT",
    source_id: "SRC-AGRA-POI",
    accessed_date: "2026-11-24",
    observation_date: null,
    raw_attributes: row,
  };
});

export const AGRA_POI_LAYER_COUNTS = [...new Set(AGRA_POI_ASSETS.map((a) => a.asset_type))].map((layer) => {
  const rows = AGRA_POI_ASSETS.filter((a) => a.asset_type === layer);
  return { layer, rows: rows.length, mappable: rows.filter((a) => a.located).length };
});

/** Only safe shared fields. Keep raw bilingual metadata and precision in the typed module. */
export const AGRA_SHARED_ASSETS: Asset[] = AGRA_POI_ASSETS.map((a) => ({
  asset_id: a.asset_id,
  asset_name: a.name_en ?? a.name_hi ?? "Unnamed in source",
  asset_type: a.asset_type,
  sector: null,
  owning_agency: null,
  operating_agency: null,
  commissioning_date: null,
  operational_status: null,
  capacity: null,
  capacity_unit: null,
  latitude: a.coordinate ? Number(a.coordinate.latitude) : null,
  longitude: a.coordinate ? Number(a.coordinate.longitude) : null,
  geometry: null,
  ward: a.raw_attributes.ward,
  related_projects: [],
  data_source: a.source_id,
  last_verified: null,
}));