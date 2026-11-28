import { AGRA_LAND_USE, AGRA_LAND_USE_SUMMARY } from "./landUse";
import type { SourceMapLayer } from "./reprojection";

export const LAND_USE_PARENTS = ["Residential","Commercial","Industrial","Public and semi-public","Green and open","Water","Agricultural","Transport","Restricted","Undefined"] as const;
export type LandUseParent=typeof LAND_USE_PARENTS[number];
/** Display grouping only, not an authoritative recoding of PLU_2031_9. */
export const LAND_USE_CLASS_PARENT:Readonly<Record<string,LandUseParent>>={
 "Agricultural Land":"Agricultural", "Residential":"Residential", "Public Semi-public":"Public and semi-public", "Forest":"Green and open", "Undefined Area (Existing)":"Undefined", "Restricted Area":"Restricted", "Industrial":"Industrial", "Waterbody":"Water", "Green Belt":"Green and open", "Existing Road":"Transport", "Rural Abadi":"Residential", "Proposed Road":"Transport", "Sector Park":"Green and open", "UPSIDC":"Industrial", "Builtup Residential":"Residential", "Dayalbag Area":"Undefined", "Sub District Commercial Center":"Commercial", "Tourism":"Undefined", "Regional Park":"Green and open", "District Commercial Center":"Commercial", "Highway Facility Zone":"Transport", "Railway":"Transport", "Office":"Public and semi-public", "Recreational Park":"Green and open", "Truck Terminal":"Transport", "Sewage Farm":"Public and semi-public", "Zonal Park":"Green and open", "Bazar Street":"Commercial", "National Park":"Green and open", "Sector/Neighbourhood Commercial":"Commercial", "River Front Development":"Undefined", "Undefined Area (Proposed)":"Undefined", "Protected Area":"Restricted", "Wholesale":"Commercial", "District Park":"Green and open", "Trenching Ground":"Public and semi-public", "Bus Terminal":"Transport", "Plantation/Nursury":"Green and open", "Creamation/ Burial Ground":"Public and semi-public", "Airport":"Transport", "Interstate Bus Terminal":"Transport",
};
export const LAND_USE_STYLES:Readonly<Record<LandUseParent,{token:string;swatch:string;dash:string}>>={
 "Residential":{token:"--land-residential",swatch:"bg-land-residential",dash:""},
 "Commercial":{token:"--land-commercial",swatch:"bg-land-commercial",dash:"4 2"},
 "Industrial":{token:"--land-industrial",swatch:"bg-land-industrial",dash:"8 2"},
 "Public and semi-public":{token:"--land-public",swatch:"bg-land-public",dash:"2 2"},
 "Green and open":{token:"--land-open",swatch:"bg-land-open",dash:"10 3"},
 "Water":{token:"--land-water",swatch:"bg-land-water",dash:""},
 "Agricultural":{token:"--land-agricultural",swatch:"bg-land-agricultural",dash:"6 2 1 2"},
 "Transport":{token:"--land-transport",swatch:"bg-land-transport",dash:"12 2"},
 "Restricted":{token:"--land-restricted",swatch:"bg-land-restricted",dash:"1 3"},
 "Undefined":{token:"--land-undefined",swatch:"bg-land-undefined",dash:"3 3"},
};
export function landUseParent(sourceClass:string|null):LandUseParent{return sourceClass?LAND_USE_CLASS_PARENT[sourceClass]??"Undefined":"Undefined";}
export const AGRA_LAND_USE_LEGEND=[...AGRA_LAND_USE_SUMMARY.classes].sort((a,b)=>Number(b.area_ha)-Number(a.area_ha)).map(c=>({...c,parent:landUseParent(c.class)}));
export function agraLandUseMapLayer():SourceMapLayer {
 return {layer:"Proposed_Land_Use_2031_V9",crs:AGRA_LAND_USE.records[0]?.crs??null,geometry_pending:AGRA_LAND_USE.geometry_pending,features:AGRA_LAND_USE.records.map(r=>({type:"Feature",id:r.id,geometry:r.geometry,properties:{record_id:r.id,source_class:r.operative_class,parent_class:landUseParent(r.operative_class),area_ha:r.area_ha_source}}))};
}