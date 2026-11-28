/// <reference types="bun" />
import {expect,test} from "bun:test";
import {AGRA_ROADS as roads,AGRA_ROAD_SUMMARY,roadPlanVintage,roadWidthBand} from "./roads";
import raw from "./raw/roads.json";
test("487 unique segments and all 17 ROW strings remain intact",()=>{
  expect(roads).toHaveLength(487);expect(new Set(roads.map(r=>r.id)).size).toBe(487);
  expect(new Set(roads.map(r=>r.right_of_way)).size).toBe(17);
  for(const [i,r] of roads.entries()){
    const source=raw[i];if(!source)throw new Error("Missing road source row");
    expect(r.raw_attributes).toEqual(source);
  }
  expect(roads.filter(r=>r.right_of_way==="6 M")).toHaveLength(3);
});
test("right-of-way bands are deterministic and preserve raw strings",()=>{
  for(const [width,band] of [[9,"Under 18 M"],[18,"18–30 M"],[30,"18–30 M"],[36.6,"Over 30–45 M"],[45,"Over 30–45 M"],[60,"Over 45–60 M"],[100,"Over 60 M"]] as const)expect(roadWidthBand(width)).toBe(band);
  expect(roadWidthBand(null)).toBe("Not available");
  expect(roads.find(r=>r.right_of_way==="100M")?.right_of_way_width_m).toBe(100);
  expect(roads.find(r=>r.right_of_way==="30 m")?.right_of_way).toBe("30 m");
});
test("plan vintage preserves carry-over, proposed counts and source misspelling",()=>{
  expect(roads.filter(r=>r.type==="Proposed Road"&&r.right_of_way==="30 M")).toHaveLength(73);
  expect(roads.filter(r=>r.type==="Proposed Road"&&r.right_of_way==="45 M")).toHaveLength(70);
  expect(roads.filter(r=>r.plan_vintage==="2021 existing")).toHaveLength(310);
  expect(roads.filter(r=>r.plan_vintage==="2021 proposed carry-over")).toHaveLength(84);
  expect(roads.filter(r=>r.plan_vintage==="2031 proposed")).toHaveLength(93);
  expect(roads.filter(r=>r.remarks==="Master Plan 2031 Prposed Road")).toHaveLength(81);
  expect(roadPlanVintage("Unknown source value")).toBeNull();
});
test("length is typed, raw precision retained and no unit or geometry assumed",()=>{
  expect(AGRA_ROAD_SUMMARY.total_length_source_sum).toBe("524934.828900000000000");expect(AGRA_ROAD_SUMMARY.length_unit).toBeNull();
  for(const r of roads){expect(r.length).toBe(r.length_source===null?null:Number(r.length_source));expect(r.length_unit).toBeNull();expect(r.geometry).toBeNull();expect(r.crs).toBe("WGS_1984_UTM_Zone_44N");expect(r.source_id).toBe("SRC-AGRA-MASTERPLAN-2031");expect(r.accessed_date).toBe("2026-11-24");}
});