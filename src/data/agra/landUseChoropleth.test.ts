/// <reference types="bun" />
import {describe,it,expect} from "bun:test";
import {AGRA_LAND_USE,AGRA_LAND_USE_SUMMARY,AGRA_PLAN_BOUNDARY_AREA} from "./landUse";
import {LAND_USE_CLASS_PARENT,LAND_USE_PARENTS,AGRA_LAND_USE_LEGEND,agraLandUseMapLayer,landUseParent} from "./landUseChoropleth";
import {prepareMapLayer} from "./reprojection";
describe("Agra land-use choropleth",()=>{
 it("covers exactly 41 source categories with ten display parents",()=>{
  expect(Object.keys(LAND_USE_CLASS_PARENT)).toHaveLength(41);
  expect(new Set(Object.values(LAND_USE_CLASS_PARENT)).size).toBe(10);
  expect(LAND_USE_PARENTS).toHaveLength(10);
  for(const row of AGRA_LAND_USE_SUMMARY.classes)expect(LAND_USE_CLASS_PARENT[row.class]).toBeDefined();
  expect(landUseParent("Residential")).toBe("Residential");
  expect(landUseParent("Agricultural Land")).toBe("Agricultural");
 });
 it("ranks all full classes by area with the supplied two largest first",()=>{
  expect(AGRA_LAND_USE_LEGEND).toHaveLength(41);
  expect(AGRA_LAND_USE_LEGEND.slice(0,2).map(c=>[c.class,Math.round(Number(c.area_ha))])).toEqual([["Agricultural Land",15216],["Residential",15167]]);
  for(let i=1;i<AGRA_LAND_USE_LEGEND.length;i++){const a=AGRA_LAND_USE_LEGEND[i-1],b=AGRA_LAND_USE_LEGEND[i];if(a&&b)expect(Number(a.area_ha)).toBeGreaterThanOrEqual(Number(b.area_ha));}
 });
 it("keeps hectares and boundary source units separate",()=>{
  expect(Number(AGRA_LAND_USE_SUMMARY.total_area_ha).toFixed(1)).toBe("59291.5");
  expect(Number(AGRA_PLAN_BOUNDARY_AREA).toFixed(2)).toBe("675.67");
 });
 it("retains every record and original class and refuses absent geometry",()=>{
  const layer=agraLandUseMapLayer();
  expect(layer.features).toHaveLength(7437);
  for(const [i,f] of layer.features.entries()){expect(f.properties?.["source_class"]).toBe(AGRA_LAND_USE.records[i]?.operative_class);expect(f.id).toBe(AGRA_LAND_USE.records[i]?.id);expect(f.geometry).toBeNull();}
  expect(prepareMapLayer(layer).status).toBe("blocked");
 });
});