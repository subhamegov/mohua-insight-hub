import rawRows from "./raw/pmayu_projects.json";
import { cityProfile } from "../cities/registry";
import type { Project } from "../types";
import { agraSourceById } from "./sourceRegistry";

export interface AgraPmayuRawRow {
  body: string;
  lgd: string;
  mission: string;
  vertical: string;
  approved: string;
  sanctioned: string;
  completed: string;
  occupied: string;
  project_cost: string;
}

/** Parse either supplied day-first format. Invalid dates are rejected, never corrected. */
export function parseAgraApprovalDate(value: string): string {
  const match = /^(\d{2})([/-])(\d{2})\2(\d{4})$/.exec(value);
  if (!match) throw new Error(`Invalid approval date: ${value}`);
  const day = match[1];
  const month = match[3];
  const year = match[4];
  if (!day || !month || !year) throw new Error(`Incomplete approval date: ${value}`);
  const iso = `${year}-${month}-${day}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) {
    throw new Error(`Invalid approval date: ${value}`);
  }
  return iso;
}

export interface AgraPmayuProject {
  project_id: string;
  city_id: "CITY-AGRA";
  /** Application row reference, not a government project identifier. */
  source_row: number;
  source_record_id: null;
  lgd_code: string;
  body_name: string;
  source_body_name: string;
  mission: string;
  vertical: string;
  approved_date: string;
  sanctioned: number;
  completed: number;
  occupied: number;
  project_cost: number;
  project_cost_text: string;
  project_cost_unit: "Source units (unconfirmed)";
  physical_progress_percentage: null;
  financial_progress_percentage: null;
  service_readiness: null;
  geometry: null;
  record_type: "VERIFIED";
  data_classification: "PUBLIC_GOVERNMENT";
  provenance: "government_records";
  source_id: "SRC-AGRA-PMAYU-PROJECTS";
  observation_date: "2026-11-24";
  raw_attributes: Readonly<AgraPmayuRawRow>;
  data_issues: readonly string[];
}

const profile = cityProfile("CITY-AGRA");
const bodyByLgd = new Map([
  [profile.lgd_code, profile.urban_local_body],
  ...profile.additional_local_bodies.map((b): [string, string] => [b.lgd_code, b.name]),
]);

export function agraHousingIssues(values: { sanctioned: number; completed: number; occupied: number }): string[] {
  const issues: string[] = [];
  if (values.completed > values.sanctioned) issues.push("Completed houses exceed sanctioned houses in the source.");
  if (values.occupied > values.completed) issues.push("Occupied houses exceed completed houses in the source.");
  return issues;
}

function sourceNumber(value: string): number {
  if (!/^\d+(\.\d+)?$/.test(value)) throw new Error(`Invalid numeric source value: ${value}`);
  return Number(value);
}

export const AGRA_PMAYU_PROJECTS: AgraPmayuProject[] = rawRows.map((row, index) => {
  const body = bodyByLgd.get(row.lgd);
  if (!body) throw new Error(`Agra project has an unknown LGD code: ${row.lgd}`);
  const housing = {
    sanctioned: sourceNumber(row.sanctioned),
    completed: sourceNumber(row.completed),
    occupied: sourceNumber(row.occupied),
  };
  return {
    project_id: `PRJ-AGRA-PMAYU-${String(index + 1).padStart(3, "0")}`,
    city_id: "CITY-AGRA",
    source_row: index + 1,
    source_record_id: null,
    lgd_code: row.lgd,
    body_name: body,
    source_body_name: row.body,
    mission: row.mission,
    vertical: row.vertical,
    approved_date: parseAgraApprovalDate(row.approved),
    ...housing,
    project_cost: sourceNumber(row.project_cost),
    project_cost_text: row.project_cost,
    project_cost_unit: "Source units (unconfirmed)",
    physical_progress_percentage: null,
    financial_progress_percentage: null,
    service_readiness: null,
    geometry: null,
    record_type: "VERIFIED",
    data_classification: "PUBLIC_GOVERNMENT",
    provenance: "government_records",
    source_id: "SRC-AGRA-PMAYU-PROJECTS",
    observation_date: "2026-11-24",
    raw_attributes: row,
    data_issues: agraHousingIssues(housing),
  };
});

export function agraPmayuProjectById(id: string): AgraPmayuProject | null {
  return AGRA_PMAYU_PROJECTS.find((p) => p.project_id === id) ?? null;
}

export function agraPmayuBodySummary() {
  return [...bodyByLgd].map(([lgd, name]) => ({
    lgd_code: lgd,
    name,
    projects: AGRA_PMAYU_PROJECTS.filter((p) => p.lgd_code === lgd).length,
  }));
}

/** Shared navigation/search adapter. Unconfirmed costs never enter INR aggregates. */
export const AGRA_SHARED_PROJECTS: Project[] = AGRA_PMAYU_PROJECTS.map((p) => ({
  project_id: p.project_id,
  project_name: `${p.mission} ${p.vertical} · source row ${p.source_row}`,
  short_description: `${p.body_name} (LGD ${p.lgd_code}), approved ${p.approved_date}. Government project extract.`,
  sector: "Housing",
  asset_type: null,
  scheme: p.mission,
  funding_programme: null,
  central_ministry: null,
  state_department: null,
  implementing_agency: null,
  owning_agency: null,
  contractor: null,
  consultant: null,
  sanctioned_cost: null,
  contracted_cost: null,
  expenditure: null,
  funding_central: null,
  funding_state: null,
  funding_ulb: null,
  announcement_date: null,
  sanction_date: p.approved_date,
  tender_date: null,
  award_date: null,
  planned_start_date: null,
  planned_end_date: null,
  actual_start_date: null,
  actual_completion_date: null,
  status: "unknown",
  physical_progress_percentage: null,
  financial_progress_percentage: null,
  operational_status: null,
  delay_days: null,
  delay_reason: null,
  latitude: null,
  longitude: null,
  geometry: null,
  ward: null,
  locality: null,
  source_url: null,
  source_agency: null,
  source_date: agraSourceById(p.source_id)?.publication_date ?? null,
  evidence_quality: "government_report",
  last_verified: p.observation_date,
  notes: `Source: ${p.source_id}. Cost ${p.project_cost_text} in source units (unconfirmed). Construction does not establish service readiness.`,
  conflict_note: p.data_issues.length ? p.data_issues.join(" ") : null,
  record_updated: p.observation_date,
  source_record_id: null,
  source_cost_text: `${p.project_cost_text} (source units, unconfirmed)`,
  sanctioned_cost_cr: null,
  geography_scope: `${p.body_name} (LGD ${p.lgd_code})`,
  location_quality: "no_coordinate",
}));