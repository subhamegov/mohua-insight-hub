/// <reference types="bun" />
import { expect,test } from "bun:test";
import { agraPoiMapData, agraUnmappedReason } from "./poiMap";
import { AGRA_POI_ASSETS } from "./poi";
test("Agra map coverage is 348 of 417 with all 69 excluded records accounted for",()=>{
 const data=agraPoiMapData();expect(data.total).toBe(417);expect(data.mappable).toHaveLength(348);expect(data.unmapped).toHaveLength(69);expect(data.groups.map(g=>[g.type,g.records.length])).toEqual([["All Monument List",68],["Private Hospital",1]]);
 expect(new Set([...data.mappable,...data.unmapped].map(a=>a.asset_id)).size).toBe(417);
});
test("60 missing and 8 zero-coordinate monuments retain their reasons and source evidence",()=>{
 const rows=agraPoiMapData().groups.find(g=>g.type==="All Monument List")?.records??[];expect(rows).toHaveLength(68);expect(rows.filter(r=>r.reason==="No coordinates")).toHaveLength(60);expect(rows.filter(r=>r.reason==="Recorded at 0,0")).toHaveLength(8);expect(rows.some(r=>r.asset.name_en==="Taj Groupof Monument (Tajganj , Agra)")).toBe(true);
 for(const r of rows.filter(r=>r.reason==="Recorded at 0,0")){expect(Number(r.asset.raw_attributes.latitude)).toBe(0);expect(Number(r.asset.raw_attributes.longitude)).toBe(0);expect(r.asset.coordinate).toBeNull();}
});
test("Sapphire Hospital is excluded for its out-of-city source coordinate rather than missing coordinates",()=>{
 const hospital=agraPoiMapData().unmapped.find(a=>a.name_en==="Sapphire Hospital");if(!hospital)throw new Error("Missing hospital");expect(hospital.geo_status).toBe("out-of-bbox");expect(hospital.raw_attributes.latitude).toBe("27.703843583971");expect(hospital.raw_attributes.longitude).toBe("77.976871730991");expect(agraUnmappedReason(hospital)).toContain("57 km north");
});
test("all plotted points have usable source coordinates, never 0,0; monument filter has no points",()=>{
 for(const a of agraPoiMapData().mappable){expect(a.located).toBe(true);expect(a.coordinate).not.toBeNull();expect(Number.isFinite(Number(a.coordinate?.latitude))).toBe(true);expect(Number(a.coordinate?.latitude)===0&&Number(a.coordinate?.longitude)===0).toBe(false);}
 expect(agraPoiMapData(AGRA_POI_ASSETS.filter(a=>a.asset_type==="All Monument List")).mappable).toHaveLength(0);
});