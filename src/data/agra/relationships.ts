import { AGRA_PMAYU_PROJECTS } from "./pmayuProjects";
import { AGRA_SVANIDHI_RECORDS } from "./svanidhi";
import { AGRA_MASTERPLAN_STATIONS, AGRA_MRTS_STATIONS, AGRA_STATION_MATCHES } from "./transport";

export interface AgraRelationship {
  relationship_id: string;
  city_id: "CITY-AGRA";
  record_type: "DERIVED";
  provenance: "government_records";
  status: "asserted" | "unverified_candidate";
  confidence: "high" | "low";
  relationship_type: "same_local_body" | "possible_same_station";
  from_label: string;
  to_label: string;
  from_record_ids: string[];
  to_record_ids: string[];
  shared_identifier: { system: "LGD"; value: string } | null;
  basis_type: "shared_identifier" | "exact_name" | "explicit_spelling_candidate";
  basis: string;
  confirming_identifier: string;
  limitations: string;
  source_ids: string[];
  derived_from: string;
}
const provenance = { city_id: "CITY-AGRA", record_type: "DERIVED", provenance: "government_records" } as const;

/** One local-body relationship per shared LGD, not a project × loan Cartesian join. */
const localBodyLinks: AgraRelationship[] = [...new Set(AGRA_PMAYU_PROJECTS.map(p => p.lgd_code))].flatMap(lgd => {
  const projects = AGRA_PMAYU_PROJECTS.filter(p => p.lgd_code === lgd);
  const loans = AGRA_SVANIDHI_RECORDS.filter(r => r.lgd_code === lgd);
  if (!projects.length || !loans.length) return [];
  return [{ ...provenance, relationship_id: `REL-AGRA-LGD-${lgd}`, status: "asserted", confidence: "high", relationship_type: "same_local_body",
    from_label: `PMAY-U · ${projects[0]?.body_name ?? lgd}`, to_label: `PM-SVANidhi · ${loans[0]?.body_name ?? lgd}`,
    from_record_ids: projects.map(p => p.project_id), to_record_ids: loans.map(r => r.id), shared_identifier: { system: "LGD", value: lgd }, basis_type: "shared_identifier",
    basis: `Both source record sets explicitly carry LGD ${lgd}. This asserts the same local body only; source names are not used as join keys.`,
    confirming_identifier: `Shared LGD ${lgd} is present in both source sets.`,
    limitations: "No household–vendor identity, project financing, service delivery or project–loan pairing is implied. Uttar Pradesh loan rows are used; any Delhi state-attribution conflicts remain attached to their source records.",
    source_ids: ["SRC-AGRA-PMAYU-PROJECTS", "SRC-AGRA-PMSVANIDHI-ULB"], derived_from: "pmayu_projects.json lgd and PM-SVANidhi source lgd: exact identifier equality; group by LGD without record-pair fan-out",
  }];
});

const stationCandidates: AgraRelationship[] = AGRA_STATION_MATCHES.flatMap(match => {
  if (!match.targetEntityId) return [];
  const from = AGRA_MRTS_STATIONS.find(r => r.id === match.sourceEntityId);
  const to = AGRA_MASTERPLAN_STATIONS.find(r => r.id === match.targetEntityId);
  if (!from || !to) throw new Error("Agra relationship evidence missing");
  return [{ ...provenance, relationship_id: `REL-AGRA-STATION-${from.id}`, status: "unverified_candidate", confidence: "low", relationship_type: "possible_same_station",
    from_label: `MRTS · ${from.name}`, to_label: `Master plan · ${to.name}`, from_record_ids: [from.id], to_record_ids: [to.id], shared_identifier: null,
    basis_type: match.match_confidence === "exact" ? "exact_name" : "explicit_spelling_candidate",
    basis: `${match.basis} Source text: MRTS “${from.name}” → master plan “${to.name}”.`,
    confirming_identifier: "A common official station identifier in both sources, or an approved crosswalk mapping their official station identifiers with corridor and revision references.",
    limitations: "Neither source supplies a station identifier. A master-plan feature ID and an application row ID are not shared station identifiers. No identity join, coordinate borrowing or deduplicated station count is asserted.",
    source_ids: [from.source_id, to.source_id], derived_from: "mrts_stations.json and masterplan_stations.json: explicit AGRA_STATION_MATCHES exact text / named spelling candidates, never identity joins",
  }];
});
export const AGRA_RELATIONSHIPS: AgraRelationship[] = [...localBodyLinks, ...stationCandidates];
export const AGRA_RELATIONSHIP_RECORDS = new Map<string, { label: string; record: unknown }>([
  ...AGRA_PMAYU_PROJECTS.map(p => [p.project_id, { label: `${p.mission} ${p.vertical} · source row ${p.source_row}`, record: p }] as const),
  ...AGRA_SVANIDHI_RECORDS.map(r => [r.id, { label: `PM-SVANidhi ${r.term} · LGD ${r.lgd_code}`, record: r }] as const),
  ...[...AGRA_MRTS_STATIONS, ...AGRA_MASTERPLAN_STATIONS].map(r => [r.id, { label: r.name, record: r }] as const),
]);

export const AGRA_RELATIONSHIP_GAPS = [
  { title: "PMAY-U project → covering land-use polygon", status: "Not evaluated — no candidate pair established", basis: "All 27 project geometries and all 7,437 land-use polygon geometries are unavailable. No bounding-box intersection or point-in-polygon check has been executed.", required: "Official project identifier with public project geometry; land-use layer plus source feature identifier and geometry, reprojected through the declared per-layer CRS guard. Validate coverage before asserting a spatial relationship." },
  { title: "Unmatched MRTS station rows", status: `${AGRA_STATION_MATCHES.filter(r => r.targetEntityId === null).length} rows without a supported candidate`, basis: AGRA_STATION_MATCHES.filter(r => r.targetEntityId === null).map(r => AGRA_MRTS_STATIONS.find(s => s.id === r.sourceEntityId)?.name ?? r.sourceEntityId).join(" · "), required: "Official station identifiers and an approved source crosswalk. No target station is guessed." },
  { title: "AMRUT 2.0 → LGD-based missions", status: "Not evaluated — Census-to-LGD crosswalk absent", basis: "AMRUT city_census and state_census use Census codes, not LGD. No Agra AMRUT records or verified crosswalk are loaded.", required: "Verified Census-to-LGD crosswalk and the corresponding mission source records." },
];