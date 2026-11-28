import proj4 from "proj4";
import type {SourceMapLayer} from "./reprojection";

export const BENEFICIARY_DENSITY_LAYER="Agra beneficiary density";
export const BENEFICIARY_DENSITY_CAPTION="Aggregated from 25,596 PMAY-U beneficiary records. Individual records are not held in this application.";
export const BENEFICIARY_DENSITY_SUPPRESSION="Cells below 10 beneficiaries were merged for disclosure control.";
export const BENEFICIARY_DENSITY_BANDS=[{min:10,max:49,label:"10–49",token:"--density-low",swatch:"bg-density-low"},{min:50,max:99,label:"50–99",token:"--density-medium",swatch:"bg-density-medium"},{min:100,max:249,label:"100–249",token:"--density-high",swatch:"bg-density-high"},{min:250,max:Infinity,label:"250+",token:"--density-highest",swatch:"bg-density-highest"}] as const;
export function densityBand(count:number){return BENEFICIARY_DENSITY_BANDS.find(b=>count>=b.min&&count<=b.max);}
interface DensityCell {id:string;lat:number;lon:number;count:number}
export type BeneficiaryDensityState={status:"unavailable";note:string}|{status:"ready";cells:readonly DensityCell[];sourceFile:string};
function object(value:unknown):Record<string,unknown>|null{return value!==null&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:null;}
function numeric(value:unknown):number {return typeof value==="number"?value:typeof value==="string"&&value.trim()!==""?Number(value):NaN;}

/** Accept only the externally suppressed prompt-9 aggregate. No secondary sources or runtime seeding. */
export function readBeneficiaryDensity(payload:unknown):BeneficiaryDensityState {
 const unavailable=(note:string):BeneficiaryDensityState=>({status:"unavailable",note});
 if(payload===undefined)return unavailable("The disclosure-controlled aggregate file is absent. No other source is used.");
 const data=object(payload);
 if(!data||data["city_id"]!=="CITY-AGRA"||data["source_id"]!=="SRC-AGRA-PMAYU-BENEFICIARIES"||data["record_type"]!=="DERIVED"||data["data_classification"]!=="PUBLIC_GOVERNMENT"||data["source_population"]!==25596||data["minimum_houses"]!==10)return unavailable("The supplied file does not declare the required Agra public, disclosure-controlled aggregate. No other source is used.");
 if(data["resolution_m"]!==500)return unavailable(`The supplied prompt-9 aggregate declares ${numeric(data["resolution_m"])}-metre cells, not 500 metres. A disclosure-controlled 500-metre aggregate is required; existing cells are not enlarged, regrouped or relabelled. No other source is used.`);
 if(!Array.isArray(data["tables"]))return unavailable("The aggregate contains no cell table. No other source is used.");
 const table=data["tables"].map(object).find(t=>t?.["id"]==="placement-500m");
 if(!table||!Array.isArray(table["rows"])||!table["rows"].length)return unavailable("The suppressed 500-metre cell table is absent or empty. No other source is used.");
 const cells:DensityCell[]=[];const ids=new Set<string>();
 const allowed=new Set(["cell_id","centre_lat","centre_lon","cell_size_m","houses","merged_from_sparse","sanction_years"]);
 for(const value of table["rows"]){
  const r=object(value);if(!r||Object.keys(r).some(k=>!allowed.has(k)))return unavailable("The aggregate contains unexpected fields and cannot be displayed. No other source is used.");
  const id=r["cell_id"],lat=numeric(r["centre_lat"]),lon=numeric(r["centre_lon"]),count=numeric(r["houses"]);
  if(typeof id!=="string"||!/^AGR-CELL-\d+$/.test(id)||ids.has(id)||numeric(r["cell_size_m"])!==500||!Number.isSafeInteger(count)||count<10||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<26.9||lat>27.4||lon<77.7||lon>78.4||!["yes","no"].includes(String(r["merged_from_sparse"])))return unavailable("At least one aggregate cell has an invalid centroid, count, identifier, suppression flag or resolution. The entire density layer is disabled; no other source is used.");
  ids.add(id);cells.push({id,lat,lon,count});
 }
 if(cells.reduce((sum,c)=>sum+c.count,0)>25596)return unavailable("Aggregate cell counts exceed the stated source population. The layer is disabled without correction or fallback.");
 return {status:"ready",cells,sourceFile:"prompt-9 suppressed aggregate · placement-500m"};
}

/** Derived 500 m square glyphs around supplied aggregate centroids, not surveyed cell boundaries. */
export function beneficiaryDensityMapLayer(state:BeneficiaryDensityState):SourceMapLayer|null {
 if(state.status!=="ready")return null;
 const converter=proj4("EPSG:4326","+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs");
 return {layer:BENEFICIARY_DENSITY_LAYER,crs:"EPSG:4326",features:state.cells.map(cell=>{
  const [x,y]=converter.forward([cell.lon,cell.lat]);
  if(x===undefined||y===undefined)throw new Error("Cannot project aggregate centroid");
  const coordinates=[[-250,-250],[250,-250],[250,250],[-250,250],[-250,-250]].map(offset=>converter.inverse([x+(offset[0]??0),y+(offset[1]??0)]));
  return {type:"Feature",id:cell.id,geometry:{type:"Polygon",coordinates:[coordinates]},properties:{beneficiary_count:cell.count,cell_id:cell.id,suppression:BENEFICIARY_DENSITY_SUPPRESSION}};
 })};
}