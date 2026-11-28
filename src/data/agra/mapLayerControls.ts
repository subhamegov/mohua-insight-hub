import { AGRA_MASTERPLAN_LAYERS } from "./masterPlanCrs";
import { AGRA_ROADS, ROAD_WIDTH_BANDS } from "./roads";

export const AGRA_PLAN_SOURCE = "Agra Development Authority master plan package";
export const AGRA_MAP_DEFAULTS = ["Proposed_Land_Use_2031_V9", "Municipal_Boundary"];
const labels:Readonly<Record<string,string>>={
  Proposed_Land_Use_2031_V9:"Proposed land use 2031", Road_4:"Roads by right-of-way band", Village_Boundary_Updated:"Village boundaries", Water_Bodies:"Water bodies", Agra_Metro:"Metro alignment", Metro_Stations:"Metro stations", Buffer_Tajmahal:"Taj Mahal buffer zones", Buffer_Yamuna:"Yamuna buffer", TOD_Zone:"TOD zone", Greeb_Belt_Lebel:"Green belt", Municipal_Boundary:"Municipal boundary",
};
export const AGRA_OFFICIAL_MAP_LAYERS=AGRA_MASTERPLAN_LAYERS.map(row=>({...row,label:labels[row.layer]??row.layer,source:"official" as const,source_title:AGRA_PLAN_SOURCE,source_id:"SRC-AGRA-MASTERPLAN-2031",geometry_pending:true}));
export function officialLayersForCity(cityId:string){return cityId==="CITY-AGRA"?AGRA_OFFICIAL_MAP_LAYERS:[];}
export function toggleMapLayer(active:readonly string[],id:string){return active.includes(id)?active.filter(x=>x!==id):[...active,id];}
export function isolateMapLayer(id:string){return [id];}
export const AGRA_ROAD_BAND_COUNTS=ROAD_WIDTH_BANDS.map(band=>({band,count:AGRA_ROADS.filter(r=>r.width_band===band).length}));