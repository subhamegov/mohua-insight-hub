import { masterPlanCrs, MASTERPLAN_CRS_BASIS } from "./masterPlanCrs";
import mrtsRaw from "./raw/mrts_stations.json";
import planRaw from "./raw/masterplan_stations.json";

export const AGRA_MRTS_STATIONS = mrtsRaw.map((r, index) => {
  const latitude = Number(r.lat), longitude = Number(r.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) throw new Error("Invalid MRTS coordinate");
  return {
    id: `TRN-AGRA-MRTS-${String(index + 1).padStart(3,"0")}`,
    city_id: "CITY-AGRA" as const,
    name: r.station,
    corridor: r.corridor,
    structure: r.structure,
    latitude, longitude,
    latitude_decimal_source: r.lat,
    longitude_decimal_source: r.lon,
    latitude_dms: null,
    longitude_dms: null,
    coordinate_basis: "Supplied decimal conversion; original DMS not supplied, conversion not independently checked",
    government_station_id: null,
    source_id: "SRC-AGRA-MRTS-STATIONS" as const,
    accessed_date: "2026-11-24",
    observation_date: null,
    record_type: "DERIVED" as const,
    provenance: "government_records" as const,
    data_classification: "PUBLIC_GOVERNMENT" as const,
    raw_attributes: r,
  };
});

export const AGRA_MASTERPLAN_STATIONS = planRaw.map((r) => ({
  id: `TRN-AGRA-MASTERPLAN-${r.feature_id}`,
  city_id: "CITY-AGRA" as const,
  name: r.Name,
  source_feature_id: r.feature_id,
  government_station_id: null,
  geometry: null,
  geometry_pending: true,
  crs: masterPlanCrs("Metro_Stations"),
      crs_basis: MASTERPLAN_CRS_BASIS,
  source_id: "SRC-AGRA-MASTERPLAN-2031" as const,
  source_file: "masterplan-metro-stations.tsv",
  accessed_date: "2026-11-24",
  observation_date: null,
  record_type: "VERIFIED" as const,
  provenance: "government_records" as const,
  data_classification: "PUBLIC_GOVERNMENT" as const,
  raw_attributes: r,
}));

// Explicit candidate spellings, never entity joins or substitutions of source names.
const probableNames: Record<string,string> = {
  "Sikandara":"Sikandra", "Mankameshwar":"Mankameshwer", "M.G. Road":"MG Road",
  "Agra Cantt":"Agra Cantt.", "Fatehabad Road":"Fatehbad Road", "RBS college":"RBS College",
  "Raja ki Mandi":"Raja Ki Mandi", "S.N. Medical college":"Medical College",
  "Agra college":"Agra College", "Hariparvat Chauraha":"Hariparwat Chauraha",
  "Sultanganj crossing":"Sultan Ganj",
};

export const AGRA_STATION_MATCHES = AGRA_MRTS_STATIONS.map((r) => {
  const exact = AGRA_MASTERPLAN_STATIONS.find((s) => s.name === r.name);
  const candidate = exact ?? AGRA_MASTERPLAN_STATIONS.find((s) => s.name === probableNames[r.name]);
  return {
    sourceEntityId:r.id,
    targetEntityId:candidate?.id ?? null,
    city_id:"CITY-AGRA" as const,
    match_confidence:exact ? "exact" as const : candidate ? "probable" as const : "unmatched" as const,
    identity_confirmed:false,
    basis:exact ? "Exact name text only. No shared station identifier." : candidate ? "Explicit spelling candidate only. Requires source confirmation." : "No supported name candidate.",
  };
});

export const AGRA_TRANSPORT_ISSUES = [
  "Original DMS coordinate strings are not supplied. Decimal conversions cannot yet be checked against the original.",
  "The uploaded masterplan-other-layers.tsv has no Metro_Stations layer. The 30 rows are loaded from masterplan-metro-stations.tsv instead, with their source feature IDs intact.",
  `The supplied lists have ${AGRA_STATION_MATCHES.filter((m)=>m.match_confidence==="exact").length} exact name matches, not the stated 16. Source names are retained without correction.`,
  "Neither source carries a station identifier. These lists cannot be reconciled into station identities. Probable links are not identity matches.",
];