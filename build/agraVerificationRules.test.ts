/// <reference types="bun" />
import {test,expect} from "bun:test";
import {assertion,exactCount,aggregateFailures,forbiddenIdentityPaths,recordEvidenceFailures,verificationExitCode} from "./agraVerificationRules";
import {agraPublicationGate} from "./agraPublicationGate";
test("a failed assertion must fail publication",()=>{expect(verificationExitCode([assertion("test","test",["missing"])] )).toBe(1);expect(verificationExitCode([])).toBe(1);expect(verificationExitCode([assertion("test","test",[])])).toBe(0);});
test("229 loaded water records are required, not a catalogue claim",()=>{expect(exactCount(0,229,"water")).toEqual(["water: expected 229, loaded 0"]);expect(exactCount(229,229,"water")).toEqual([]);});
test("25,596 reconciliation and ten-per-cell threshold are exact",()=>{expect(aggregateFailures(25596,[{id:"grid",rows:[{houses:25596}],withheld_row_count:0}])).toEqual([]);expect(aggregateFailures(25596,[{id:"grid",rows:[{houses:9},{houses:25587}],withheld_row_count:0}])).toContain("grid: invalid count or a cell below 10.");expect(aggregateFailures(25596,[{id:"grid",rows:[{houses:25462}],withheld_row_count:0}])).toContain("grid: published sum 25462, expected 25596.");});
test("individual beneficiary identifiers and dwelling coordinates fail without exposing values",()=>{expect(forbiddenIdentityPaths({beneficiary_name:"redacted",beneficiary_code:"redacted",dwelling_latitude:27})).toEqual(["beneficiary_name","beneficiary_code","dwelling_latitude"]);expect(forbiddenIdentityPaths({name_en:"Public institution",centre_lat:27,houses:10})).toEqual([]);});
test("gate is a production build hook in every mode",()=>{const gate=agraPublicationGate();expect(gate.apply).toBe("build");expect(gate.enforce).toBe("pre");expect(typeof gate.buildStart).toBe("function");});
test("every source identifier must resolve, including derived multi-source records",()=>{
 const registry=new Set(["source"]);
 expect(recordEvidenceFailures([{source_id:"missing",record_type:"VERIFIED"}],registry).sources.length).toBe(1);
 expect(recordEvidenceFailures([{source_ids:["source","missing"],record_type:"DERIVED"}],registry).sources.length).toBe(1);
 expect(recordEvidenceFailures([{source_ids:["source"],record_type:"DERIVED"}],registry).sources.length).toBe(0);
});
test("SYNTHETIC and missing record types cannot pass Agra verification",()=>{
 expect(recordEvidenceFailures([{source_id:"source",record_type:"SYNTHETIC"},{source_id:"source"}],new Set(["source"])).types.length).toBe(2);
 expect(recordEvidenceFailures([{source_id:"source",record_type:"VERIFIED"},{source_id:"source",record_type:"DERIVED"}],new Set(["source"])).types.length).toBe(0);
});
test("nested individual coordinates fail while anonymous counters do not represent beneficiary codes",()=>{
 expect(forbiddenIdentityPaths({beneficiaries:[{latitude:27,longitude:78}]})).toEqual(["beneficiaries[0].latitude","beneficiaries[0].longitude"]);
 expect(forbiddenIdentityPaths({anonymousHouseholdId:"fixture",dwellingId:"fixture"})).toEqual([]);
});