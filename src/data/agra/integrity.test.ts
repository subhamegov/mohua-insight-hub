/// <reference types="bun" />
import { expect, test } from "bun:test";
import { runAgraIntegrity, AGRA_INTEGRITY_BY_ID } from "./integrity";
import { subtotalFields, numericStringFields, isIsoDate, jurisdictionIssue, integerMultiplePairs, sourceFormatIssue, coordinateIssues, sensitiveFields, redactSensitive } from "./integrityRules";
const checks=runAgraIntegrity();
function result(n:number){const c=checks.find(c=>c.id===`AGRA-CHECK-${String(n).padStart(2,"0")}`);if(!c)throw new Error("Missing check");return c;}
test("all twelve checks have full uncapped counts and resolving checked, offending and untestable record IDs",()=>{
  expect(checks).toHaveLength(12);
  expect(checks.filter(c=>c.status==="pass")).toHaveLength(3);expect(checks.filter(c=>c.status==="fail")).toHaveLength(8);expect(checks.filter(c=>c.status==="not_applicable")).toHaveLength(1);
  for(const c of checks){expect(c.offending_count).toBe(c.findings.length);expect(c.tested_count).toBe(c.checked_ids.length);for(const id of [...c.checked_ids,...c.unverified.map(f=>f.record_id)])expect(AGRA_INTEGRITY_BY_ID.has(id)).toBe(true);for(const f of c.findings){expect(c.checked_ids.includes(f.record_id)).toBe(true);expect(f.reasons.length).toBeGreaterThan(0);}}
});
test("1: total and subtotal labels fail the data-body detector; loaded data has no such row",()=>{
  for(const value of ["Total","Subtotal","Grand Total","sub-total"])expect(subtotalFields({label:value})).toEqual(["label"]);
  expect(subtotalFields({village:"Totalpur",source_total:25512})).toEqual([]);expect(result(1).status).toBe("pass");expect(result(1).offending_count).toBe(0);
});
test("2: numeric strings fail even when convertible; adapted numbers do not hide source strings",()=>{
  expect(numericStringFields({houses:"441",area:1.2,unknown:null},["houses","area","unknown"])).toEqual(["houses"]);
  expect(result(2).status).toBe("fail");expect(result(2).offending_count).toBe(9067);expect(result(2).findings.some(f=>f.record_id==="PRJ-AGRA-PMAYU-001")).toBe(true);
});
test("3: only valid YYYY-MM-DD dates pass; all 27 original project dates fail",()=>{
  expect(isIsoDate("2026-11-24")).toBe(true);for(const s of ["24/11/2026","24-11-2026","2026-02-30","2026-11-24T00:00:00Z"])expect(isIsoDate(s)).toBe(false);
  expect(result(3).status).toBe("fail");expect(result(3).offending_count).toBe(27);
});
test("4: missing LGD and Delhi labels fail, while LGD 249062 Uttar Pradesh passes",()=>{
  const reference={"249062":"UTTAR PRADESH"};expect(jurisdictionIssue("249062","Uttar Pradesh",reference)).toBeNull();expect(jurisdictionIssue("249062","DELHI",reference)).not.toBeNull();expect(jurisdictionIssue(null,"Uttar Pradesh",reference)).not.toBeNull();
  expect(result(4).offending_count).toBe(164);expect(result(4).findings.filter(f=>f.record_id.startsWith("LOAN-SOURCE"))).toHaveLength(3);
});
test("5: exact integer multiples including equality fail the screen without rounding near-multiples",()=>{
  expect(integerMultiplePairs({a:"6",b:"3"},["a","b"])).toEqual(["a = 2 × b"]);expect(integerMultiplePairs({a:3,b:3},["a","b"])).toEqual(["a = 1 × b"]);expect(integerMultiplePairs({a:"0.30",b:"0.1"},["a","b"])).toEqual(["a = 3 × b"]);
  expect(integerMultiplePairs({a:"0.30000000000000001",b:"0.1"},["a","b"])).toEqual([]);expect(integerMultiplePairs({a:1,b:0},["a","b"])).toEqual([]);expect(result(5).status).toBe("fail");expect(result(5).offending_count).toBe(533);expect(result(5).findings.filter(f=>f.record_id.startsWith("AGG-AGRA-placement"))).toHaveLength(21);
});
test("6: renamed HTML XLS fails; TSV signatures pass but absent originals cannot pass",()=>{
  expect(sourceFormatIssue('<html><table><tr><td>1</td></tr></table></html>',"xls")).not.toBeNull();expect(sourceFormatIssue("field\tvalue\n1\t2","tsv")).toBeNull();expect(sourceFormatIssue("not a workbook","xls")).not.toBeNull();
  expect(result(6).status).toBe("not_applicable");expect(result(6).offending_count).toBe(0);expect(result(6).tested_count).toBe(12);expect(result(6).unverified).toHaveLength(3);
});
test("7: source 0,0 and changed precision fail; all eight null-island monument rows are reported",()=>{
  expect(coordinateIssues({lat:"0",lon:"0"},"lat","lon")).toEqual(["Source coordinates are 0,0"]);
  expect(coordinateIssues({lat:"27.00010",lon:"78.0010"},"lat","lon",{latitude:"27.0001",longitude:"78.001"})).toEqual(["Coordinate source precision changed"]);expect(coordinateIssues({lat:null,lon:null},"lat","lon")).toEqual([]);
  expect(result(7).status).toBe("fail");expect(result(7).offending_count).toBe(8);
});
test("8: missing CRS fails pending layers rather than inferring a shared CRS",()=>{
  expect(result(8).status).toBe("fail");expect(result(8).offending_count).toBe(21);expect(result(8).tested_count).toBe(29);
  expect(result(8).findings.some(f=>f.record_id==="LAYER-AGRA-land-use")).toBe(false);expect(result(8).findings.some(f=>f.record_id==="LAYER-AGRA-geography:Villages")).toBe(false);
});
test("9: explicit reporting periods are absent for all 39 tables, regardless of access dates",()=>{
  expect(result(9).status).toBe("fail");expect(result(9).offending_count).toBe(39);expect(result(9).findings.some(f=>f.record_id==="TABLE-AGRA-pmayu-projects")).toBe(true);
  const p=AGRA_INTEGRITY_BY_ID.get("PRJ-AGRA-PMAYU-001");expect(p?.payload["observation_date"]).toBe("2026-11-24");
});
test("10: application addresses do not satisfy missing stable source IDs; duplicate loan identities fail",()=>{
  expect(result(10).status).toBe("fail");expect(result(10).offending_count).toBe(478);expect(result(10).findings.filter(f=>f.record_id.startsWith("TRN-AGRA-MRTS"))).toHaveLength(28);expect(result(10).findings.filter(f=>f.record_id.startsWith("LOAN-SOURCE"))).toHaveLength(6);
  expect(result(10).findings.some(f=>f.record_id.startsWith("LAND-AGRA"))).toBe(false);
});
test("11: Aadhaar-key and twelve-digit candidates are detected, redacted and absent from loaded Agra graph",()=>{
  const candidate=["1234","5678","9012"].join(" ");expect(sensitiveFields({nested:{aadhaar_number:candidate}},"aadhaar").length).toBeGreaterThan(0);expect(sensitiveFields({note:candidate},"aadhaar")).toEqual(["note"]);
  expect(sensitiveFields({longitude:"78.013251234567"},"aadhaar")).toEqual([]);expect(redactSensitive({aadhaar_number:candidate})).not.toEqual({aadhaar_number:candidate});expect(result(11).status).toBe("pass");expect(result(11).offending_count).toBe(0);
});
test("12: unnecessary household/person fields fail, institution names and threshold-safe aggregates do not",()=>{
  expect(sensitiveFields({beneficiary_name:"Example",household_address:"Withheld"},"personal")).toEqual(["beneficiary_name","household_address"]);expect(sensitiveFields({name_en:"Public hospital",phone:"Institution contact",houses:10},"personal")).toEqual([]);expect(redactSensitive({dob:"2000-01-01"})).toBe("Sensitive payload withheld; record ID and offending field paths only.");
  expect(result(12).status).toBe("pass");expect(result(12).offending_count).toBe(0);
});