/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AGRA_RELATIONSHIPS as links, AGRA_RELATIONSHIP_RECORDS as records } from "./relationships";
import { AGRA_PMAYU_PROJECTS } from "./pmayuProjects";
import { AGRA_SVANIDHI_RECORDS } from "./svanidhi";
import { AGRA_MRTS_STATIONS, AGRA_MASTERPLAN_STATIONS } from "./transport";

test("LGD 249062 confidently relates the same local body across 21 housing and three vendor-loan rows", () => {
  const link=links.find(r=>r.shared_identifier?.value==="249062");
  expect(link?.status).toBe("asserted");expect(link?.confidence).toBe("high");expect(link?.relationship_type).toBe("same_local_body");
  expect(link?.from_record_ids).toHaveLength(21);expect(link?.to_record_ids).toHaveLength(3);
  expect(link?.shared_identifier).toEqual({system:"LGD",value:"249062"});
});
test("asserted relationships use shared LGD only, grouped without a Cartesian fan-out", () => {
  const asserted=links.filter(r=>r.status==="asserted");expect(asserted).toHaveLength(2);
  expect(asserted.map(r=>r.shared_identifier?.value).sort()).toEqual(["249062","277255"]);
  for(const link of asserted){
    expect(link.basis_type).toBe("shared_identifier");expect(link.confidence).toBe("high");
    for(const id of link.from_record_ids)expect(AGRA_PMAYU_PROJECTS.find(p=>p.project_id===id)?.lgd_code).toBe(link.shared_identifier?.value);
    for(const id of link.to_record_ids)expect(AGRA_SVANIDHI_RECORDS.find(r=>r.id===id)?.lgd_code).toBe(link.shared_identifier?.value);
  }
});
test("all 25 supported station-name candidates stay low confidence, never asserted identity", () => {
  const candidates=links.filter(r=>r.status==="unverified_candidate");expect(candidates).toHaveLength(25);
  expect(candidates.filter(r=>r.basis_type==="exact_name")).toHaveLength(14);expect(candidates.filter(r=>r.basis_type==="explicit_spelling_candidate")).toHaveLength(11);
  for(const r of candidates){
    expect(r.confidence).toBe("low");expect(r.shared_identifier).toBeNull();
    const from=AGRA_MRTS_STATIONS.find(s=>s.id===r.from_record_ids[0]);const to=AGRA_MASTERPLAN_STATIONS.find(s=>s.id===r.to_record_ids[0]);
    if(!from||!to)throw new Error("Unresolved candidate");
    expect(r.basis.includes(from.name)).toBe(true);expect(r.basis.includes(to.name)).toBe(true);
    expect(from.government_station_id).toBeNull();expect(to.government_station_id).toBeNull();
  }
});
test("every relationship has confidence, explicit basis, confirmation requirements and resolving Agra evidence", () => {
  expect(new Set(links.map(r=>r.relationship_id)).size).toBe(27);
  for(const r of links){
    expect(r.city_id).toBe("CITY-AGRA");expect(r.record_type).toBe("DERIVED");expect(r.provenance).toBe("government_records");
    expect(r.basis.length).toBeGreaterThan(0);expect(r.confirming_identifier.length).toBeGreaterThan(0);expect(r.derived_from.length).toBeGreaterThan(0);
    for(const id of [...r.from_record_ids,...r.to_record_ids])expect(records.has(id)).toBe(true);
  }
});
test("absent project and polygon geometry produces no fabricated spatial relationship or bounding-box candidate", () => {
  expect(links.filter(r=>r.from_record_ids.some(id=>id.startsWith("LAND-"))||r.to_record_ids.some(id=>id.startsWith("LAND-")))).toHaveLength(0);
  expect(links.filter(r=>r.relationship_type!=="same_local_body"&&r.relationship_type!=="possible_same_station")).toHaveLength(0);
});