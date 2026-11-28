/// <reference types="bun" />
import {expect,test} from "bun:test";
import {AGRA_LAND_USE as data,AGRA_LAND_USE_SUMMARY as summary,AGRA_PLAN_BOUNDARY_AREA,agraLandUseColumnCoverage} from "./landUse";
import raw from "./raw/land_use.json";

test("all 7437 polygons retain distinct source IDs and 41 operative classes",()=>{
  expect(data.records).toHaveLength(7437);
  expect(new Set(data.records.map(r=>r.id)).size).toBe(7437);
  expect(new Set(data.records.map(r=>r.operative_class)).size).toBe(41);
  expect(summary.classes).toHaveLength(41);
  expect(summary.classes.reduce((s,c)=>s+c.polygons,0)).toBe(7437);
});
test("operative column is explicitly unconfirmed and comparisons retain source values",()=>{
  expect(data.operative_column).toBe("PLU_2031_9");expect(data.authoritative_column_confirmed).toBe(false);
  expect(agraLandUseColumnCoverage()).toEqual([{column:"PLU_2031_9",populated:7437,classes:41},{column:"PLU_2031_2",populated:7437,classes:41},{column:"PLU_2031_1",populated:2859,classes:26}]);
  for(const [i,r] of data.records.entries()){
    const source=raw[i];if(!source)throw new Error("Missing source");
    expect(r.authoritative_column_confirmed).toBe(false);
    expect(r.operative_class).toBe(source.PLU_2031_9);
    expect(r.comparison_class_2).toBe(source.PLU_2031_2);
    expect(r.comparison_class_1).toBe(source.PLU_2031_1);
    expect(r.raw_attributes).toEqual(source);
  }
});
test("area totals retain exact source arithmetic, boundary kept separately without unit conversion",()=>{
  expect(summary.total_area_ha).toBe("59291.508703952658480");
  expect(AGRA_PLAN_BOUNDARY_AREA).toBe("675.674077544627");
  expect(summary.classes.find(c=>c.class==="Agricultural Land")?.polygons).toBe(899);
  expect(summary.classes.find(c=>c.class==="Green Belt")?.polygons).toBe(3456);
  for(const r of data.records)expect(r.area_ha).toBe(r.area_ha_source===null?null:Number(r.area_ha_source));
});
test("source authority fields, village and sajra preserved, no polygon or CRS invented",()=>{
  expect(data.geometry_pending).toBe(true);
  for(const r of data.records){
    expect(r.geometry).toBeNull();expect(r.crs).toBe("WGS_1984_UTM_Zone_44N");
    expect(r.village).toBe(r.raw_attributes.Village);expect(r.sajra_number).toBe(r.raw_attributes.Sajra_No);
    expect([r.authority_1,r.authority_2,r.authority_3]).toEqual([r.raw_attributes.Authority1,r.raw_attributes.Authority2,r.raw_attributes.Authority3]);
    expect(r.source_id).toBe("SRC-AGRA-MASTERPLAN-2031");expect(r.provenance).toBe("government_records");expect(r.accessed_date).toBe("2026-11-24");expect(r.observation_date).toBeNull();
  }
});