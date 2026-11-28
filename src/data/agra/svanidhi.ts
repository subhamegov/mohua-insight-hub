import { cityProfile } from "../cities/registry";
import { agraSourceById } from "./sourceRegistry";

export type LoanTerm = "first" | "second" | "third";
export interface VendorLoanSourceRow {
  lgd: string;
  ulb: string;
  state: string;
  term: LoanTerm;
  eligible: string;
  sanctioned: string;
  disbursed: string;
  disbursed_amount: string;
}

export const AGRA_SVANIDHI_SOURCE_ROWS: readonly VendorLoanSourceRow[] = [
  { lgd: "249062", ulb: "Agra Municipal Corporations", state: "DELHI", term: "first", eligible: "0", sanctioned: "0", disbursed: "0", disbursed_amount: "0.0" },
  { lgd: "249062", ulb: "Agra Municipal Corporations", state: "DELHI", term: "second", eligible: "0", sanctioned: "0", disbursed: "0", disbursed_amount: "0.0" },
  { lgd: "249062", ulb: "Agra Municipal Corporations", state: "DELHI", term: "third", eligible: "0", sanctioned: "0", disbursed: "0", disbursed_amount: "0.0" },
  { lgd: "249062", ulb: "Agra Municipal Corporations", state: "UTTAR PRADESH", term: "first", eligible: "3162", sanctioned: "1255", disbursed: "26", disbursed_amount: "249000.0" },
  { lgd: "249062", ulb: "Agra Municipal Corporations", state: "UTTAR PRADESH", term: "second", eligible: "14", sanctioned: "2", disbursed: "2", disbursed_amount: "40000.0" },
  { lgd: "249062", ulb: "Agra Municipal Corporations", state: "UTTAR PRADESH", term: "third", eligible: "1", sanctioned: "1", disbursed: "1", disbursed_amount: "47000.0" },
  { lgd: "277255", ulb: "Agra Cantonment Board", state: "UTTAR PRADESH", term: "first", eligible: "1", sanctioned: "0", disbursed: "0", disbursed_amount: "0.0" },
  { lgd: "277255", ulb: "Agra Cantonment Board", state: "UTTAR PRADESH", term: "second", eligible: "0", sanctioned: "0", disbursed: "0", disbursed_amount: "0.0" },
  { lgd: "277255", ulb: "Agra Cantonment Board", state: "UTTAR PRADESH", term: "third", eligible: "0", sanctioned: "0", disbursed: "0", disbursed_amount: "0.0" },
];

export function castLoanNumber(value: string, integer = true): number {
  if (!/^\d+(?:\.\d+)?$/.test(value)) throw new Error(`Invalid loan number: ${value}`);
  const number = Number(value);
  if (!Number.isFinite(number) || (integer && !Number.isSafeInteger(number))) throw new Error(`Invalid loan number: ${value}`);
  return number;
}

function castRow(row: VendorLoanSourceRow) {
  return {
    eligible: castLoanNumber(row.eligible),
    sanctioned: castLoanNumber(row.sanctioned),
    disbursed: castLoanNumber(row.disbursed),
    disbursed_amount: castLoanNumber(row.disbursed_amount, false),
  };
}

export interface VendorLoanRecord {
  id: string;
  city_id: "CITY-AGRA";
  lgd_code: string;
  body_name: string;
  state: "UTTAR PRADESH";
  term: LoanTerm;
  eligible: number;
  sanctioned: number;
  disbursed: number;
  disbursed_amount: number;
  amount_unit: null;
  record_type: "VERIFIED";
  data_classification: "PUBLIC_GOVERNMENT";
  provenance: "government_records";
  source_id: "SRC-AGRA-PMSVANIDHI-ULB";
  observation_date: null;
  accessed_date: string;
  source_row: Readonly<VendorLoanSourceRow>;
  conflicts: readonly {
    type: "state_attribution";
    note: string;
    source_row: Readonly<VendorLoanSourceRow>;
    figures: ReturnType<typeof castRow>;
  }[];
}

const profile = cityProfile("CITY-AGRA");
const bodies = new Map([
  [profile.lgd_code, profile.urban_local_body],
  ...profile.additional_local_bodies.map((b): [string, string] => [b.lgd_code, b.name]),
]);
// Validate every row, including conflicting rows, before selecting records of truth.
const typedRows = AGRA_SVANIDHI_SOURCE_ROWS.map((source) => ({ source, figures: castRow(source) }));
export const AGRA_SVANIDHI_RECORDS: readonly VendorLoanRecord[] = typedRows
  .filter((row) => row.source.state === "UTTAR PRADESH")
  .map(({ source, figures }) => {
    const body = bodies.get(source.lgd);
    if (!body) throw new Error(`Unknown loan LGD code: ${source.lgd}`);
    return {
      id: `LOAN-AGRA-${source.lgd}-${source.term.toUpperCase()}`,
      city_id: "CITY-AGRA",
      lgd_code: source.lgd,
      body_name: body,
      state: "UTTAR PRADESH",
      term: source.term,
      ...figures,
      amount_unit: null,
      record_type: "VERIFIED",
      data_classification: "PUBLIC_GOVERNMENT",
      provenance: "government_records",
      source_id: "SRC-AGRA-PMSVANIDHI-ULB",
      observation_date: null,
      accessed_date: agraSourceById("SRC-AGRA-PMSVANIDHI-ULB")?.accessed_date ?? "2026-11-24",
      source_row: source,
      conflicts: typedRows.filter((r) => r.source.lgd === source.lgd && r.source.term === source.term && r.source.state !== source.state).map((r) => ({
        type: "state_attribution" as const,
        note: "The source attributes this LGD code to DELHI with zero figures. Agra is in Uttar Pradesh. The Uttar Pradesh row is used; the Delhi row remains as evidence of a source fault affecting 64 LGD codes nationally.",
        source_row: r.source,
        figures: r.figures,
      })),
    };
  });

export function loanAttrition(record: Pick<VendorLoanRecord, "eligible" | "sanctioned" | "disbursed">) {
  return {
    eligibleToSanctionedDrop: record.eligible - record.sanctioned,
    sanctionedToDisbursedDrop: record.sanctioned - record.disbursed,
    sanctionedDisbursedPercent: record.sanctioned > 0 ? record.disbursed / record.sanctioned * 100 : null,
  };
}