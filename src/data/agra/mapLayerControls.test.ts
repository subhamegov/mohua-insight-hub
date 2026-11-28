/// <reference types="bun" />
import {expect,test} from "bun:test";
import {AGRA_MAP_DEFAULTS,AGRA_PLAN_SOURCE,AGRA_ROAD_BAND_COUNTS,officialLayersForCity,isolateMapLayer,toggleMapLayer} from "./mapLayerControls";
test("Agra defaults are land use plus municipal boundary only",()=>{
 expect(AGRA_MAP_DEFAULTS).toEqual(["Proposed_Land_Use_2031_V9","Municipal_Boundary"]);
});
test("official master-plan layers exist only for Agra and all declare the ADA package",()=>{
 const rows=officialLayersForCity("CITY-AGRA");expect(rows).toHaveLength(18);
 for(const city of ["CITY-SURAT","CITY-JALANDHAR","CITY-THANE","CITY-KARNAL","CITY-AHMEDABAD","CITY-GUWAHATI","ALL"])expect(officialLayersForCity(city)).toHaveLength(0);
 for(const row of rows){expect(row.source).toBe("official");expect(row.source_title).toBe("Agra Development Authority master plan package");expect(row.source_id).toBe("SRC-AGRA-MASTERPLAN-2031");expect(row.crs.length).toBeGreaterThan(0);expect(row.geometry_pending).toBe(true);}
 expect(AGRA_PLAN_SOURCE).toBe("Agra Development Authority master plan package");
 for(const id of ["Proposed_Land_Use_2031_V9","Road_4","Village_Boundary_Updated","Water_Bodies","Agra_Metro","Metro_Stations","Buffer_Tajmahal","Buffer_Yamuna","TOD_Zone","Greeb_Belt_Lebel","Municipal_Boundary"])expect(rows.some(row=>row.layer===id)).toBe(true);
});
test("isolation replaces all selected layers and toggling removes only its own layer",()=>{
 expect(isolateMapLayer("Buffer_Tajmahal")).toEqual(["Buffer_Tajmahal"]);
 expect(toggleMapLayer(AGRA_MAP_DEFAULTS,"Municipal_Boundary")).toEqual(["Proposed_Land_Use_2031_V9"]);
 expect(toggleMapLayer(AGRA_MAP_DEFAULTS,"Road_4")).toEqual(["Proposed_Land_Use_2031_V9","Municipal_Boundary","Road_4"]);
});
test("road bands preserve all 487 source segments, including unknown-width records",()=>{
 expect(AGRA_ROAD_BAND_COUNTS.reduce((sum,r)=>sum+r.count,0)).toBe(487);
 expect(AGRA_ROAD_BAND_COUNTS.map(r=>r.band)).toEqual(["Under 18 M","18–30 M","Over 30–45 M","Over 45–60 M","Over 60 M","Not available"]);
});