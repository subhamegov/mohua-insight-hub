/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AGRA_SVANIDHI_RECORDS, AGRA_SVANIDHI_SOURCE_ROWS, castLoanNumber, loanAttrition } from "./svanidhi";

test("all nine source rows survive as six truth records and three conflicts", () => {
  expect(AGRA_SVANIDHI_SOURCE_ROWS).toHaveLength(9);
  expect(AGRA_SVANIDHI_RECORDS).toHaveLength(6);
  expect(new Set(AGRA_SVANIDHI_RECORDS.map((r) => r.id)).size).toBe(6);
  expect(AGRA_SVANIDHI_RECORDS.flatMap((r) => r.conflicts)).toHaveLength(3);
});
test("every numeric is cast successfully, including conflicting figures", () => {
  for (const r of AGRA_SVANIDHI_RECORDS) {
    for (const key of ["eligible", "sanctioned", "disbursed", "disbursed_amount"] as const) {
      expect(typeof r[key]).toBe("number");
      expect(r[key]).toBe(Number(r.source_row[key]));
      for (const c of r.conflicts) expect(c.figures[key]).toBe(Number(c.source_row[key]));
    }
  }
  for (const value of ["", "oops", "Infinity", "1,255", "-1", "1.5"]) expect(() => castLoanNumber(value)).toThrow();
  expect(castLoanNumber("249000.0", false)).toBe(249000);
});
test("LGD and term select Uttar Pradesh figures and retain the Delhi duplicates", () => {
  const rows = AGRA_SVANIDHI_RECORDS.filter((r) => r.lgd_code === "249062");
  expect(rows.map((r) => [r.eligible, r.sanctioned, r.disbursed, r.disbursed_amount])).toEqual([[3162,1255,26,249000],[14,2,2,40000],[1,1,1,47000]]);
  for (const r of rows) {
    expect(r.state).toBe("UTTAR PRADESH");
    expect(r.conflicts).toHaveLength(1);
    expect(r.conflicts[0]?.source_row.state).toBe("DELHI");
    expect(r.conflicts[0]?.figures).toEqual({ eligible: 0, sanctioned: 0, disbursed: 0, disbursed_amount: 0 });
  }
});
test("first-term attrition is computed from 3162, 1255 and 26", () => {
  const r = AGRA_SVANIDHI_RECORDS.find((r) => r.lgd_code === "249062" && r.term === "first");
  if (!r) throw new Error("First term missing");
  expect(loanAttrition(r).eligibleToSanctionedDrop).toBe(1907);
  expect(loanAttrition(r).sanctionedToDisbursedDrop).toBe(1229);
  expect(loanAttrition(r).sanctionedDisbursedPercent).toBeCloseTo(2.0717131474);
});
test("cantonment zeros stay zero, no development-authority record is invented", () => {
  expect(AGRA_SVANIDHI_RECORDS.filter((r) => r.lgd_code === "277255").map((r) => [r.eligible,r.sanctioned,r.disbursed])).toEqual([[1,0,0],[0,0,0],[0,0,0]]);
  expect(AGRA_SVANIDHI_RECORDS.some((r) => r.lgd_code === "770109")).toBe(false);
  expect(loanAttrition({eligible:0,sanctioned:0,disbursed:0}).sanctionedDisbursedPercent).toBeNull();
});
test("source metadata is government provenance with no invented observation date or unit", () => {
  for (const r of AGRA_SVANIDHI_RECORDS) {
    expect(r.source_id).toBe("SRC-AGRA-PMSVANIDHI-ULB");
    expect(r.record_type).toBe("VERIFIED");
    expect(r.data_classification).toBe("PUBLIC_GOVERNMENT");
    expect(r.provenance).toBe("government_records");
    expect(r.observation_date).toBeNull();
    expect(r.amount_unit).toBeNull();
    expect(r.accessed_date).toBe("2026-11-24");
  }
});