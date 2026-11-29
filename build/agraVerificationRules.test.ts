/// <reference types="bun" />
import {test,expect} from "bun:test";
import {assertion,exactCount,aggregateFailures,forbiddenIdentityPaths,isoDateFailures,jurisdictionLgdFailures,mapLayerCrsFailures,recordEvidenceFailures,typedNumericFailures,verificationExitCode} from "./agraVerificationRules";
import {agraPublicationGate} from "./agraPublicationGate";
test("a failed assertion must fail publication",()=>{expect(verificationExitCode([assertion("test","test",["missing"])] )).toBe(1);expect(verificationExitCode([])).toBe(1);expect(verificationExitCode([assertion("test","test",[])])).toBe(0);});
test("229 loaded water records are required, not a catalogue claim",()=>{expect(exactCount(0,229,"water")).toEqual(["water: expected 229, loaded 0"]);expect(exactCount(229,229,"water")).toEqual([]);});
test("25,596 reconciliation and ten-per-cell threshold are exact",()=>{
 const meta={source_population:25596,source_geocoded:25512,minimum_houses:10};
 expect(aggregateFailures(meta,[{id:"by-village",source_total:25512,withheld_row_count:0,rows:[{houses:25512}]}])).toEqual([]);
 expect(aggregateFailures(meta,[{id:"by-village",source_total:25512,withheld_row_count:0,rows:[{houses:9},{houses:25503}]}])).toContain("by-village: invalid count or a cell below 10.");
 expect(aggregateFailures(meta,[{id:"grid",source_total:25462,withheld_row_count:0,rows:[{houses:25462}]}])).toContain("No aggregate table reconciles published rows plus ungeocoded records to 25,596 without withholding.");
 expect(aggregateFailures({...meta,source_population:25595},[{id:"by-village",source_total:25512,withheld_row_count:0,rows:[{houses:25512}]}])).toContain("Source population must be 25,596.");
});
test("LGD, ISO-8601 dates, typed numerics and map layer CRS rules reject defects",()=>{
 expect(jurisdictionLgdFailures([{id:"a",lgd_code:"249062"},{id:"b",lgd_code:null}],new Set(["249062"]))).toEqual(["b: missing or unrecognised LGD code."]);
 expect(isoDateFailures([{id:"p1",dates:{approved:"2021-01-21"}},{id:"p2",dates:{approved:"21/01/2021"}}])).toEqual(["p2.approved: non-ISO date."]);
 expect(typedNumericFailures([{id:"p1",fields:{count:10}},{id:"p2",fields:{count:"10"}}])).toEqual(["p2.count: expected number, got string."]);
 expect(mapLayerCrsFailures([{layer:"L1",crs:"EPSG:4326"},{layer:"L2",crs:null}])).toEqual(["L2: missing CRS declaration."]);
});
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