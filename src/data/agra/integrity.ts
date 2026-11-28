import { AGRA_PMAYU_PROJECTS } from "./pmayuProjects";
import { AGRA_SVANIDHI_SOURCE_ROWS } from "./svanidhi";
import { AGRA_POI_ASSETS } from "./poi";
import { AGRA_GEOGRAPHY_FEATURES } from "./referenceGeography";
import { AGRA_LAND_USE } from "./landUse";
import { AGRA_ROADS } from "./roads";
import { AGRA_MRTS_STATIONS, AGRA_MASTERPLAN_STATIONS } from "./transport";
import { AGRA_AGGREGATES, AGRA_AGGREGATE_TABLES } from "./pmayuAggregates";
import { AGRA_BUFFER_RECORDS, AGRA_DECISION_SIGNALS } from "./signals";
import { AGRA_SOURCE_REGISTRY } from "./sourceRegistry";
import { AGRA_MISSION_REGISTRY } from "./missionRegistry";
import files from "./raw/source_format_evidence.json";
import { cityProfile } from "../cities/registry";
import { subtotalFields, numericStringFields, isIsoDate, jurisdictionIssue, integerMultiplePairs, sourceFormatIssue, coordinateIssues, sensitiveFields, type AttributeMap, type IntegrityStatus } from "./integrityRules";

export interface AgraIntegrityRecord {
  id:string;
  table_id:string;
  label:string;
  kind:"entity"|"aggregate"|"metadata"|"derived";
  payload:AttributeMap;
  source:AttributeMap;
  numeric_fields:string[];
  typed_numeric_fields:string[];
  date_fields:string[];
  stable_source_id:string|null;
  jurisdiction:{lgd:string|null;state:string|null}|null;
  coordinates:{latKey:string;lonKey:string;retained:{latitude:unknown;longitude:unknown}}|null;
  map_layer:string|null;
  crs:string|null;
}
export interface AgraIntegrityFinding {record_id:string;reasons:string[]}
export interface AgraIntegrityCheck {
  id:string;label:string;status:IntegrityStatus;method:string;offending_count:number;
  tested_count:number;findings:AgraIntegrityFinding[];checked_ids:string[];unverified:AgraIntegrityFinding[];
  unit:"records"|"files"|"tables"|"layers";
}
interface RowOptions {
  kind?:AgraIntegrityRecord["kind"];source?:AttributeMap;numeric?:string[];typedNumeric?:string[];dates?:string[];
  stable?:string|null;jurisdiction?:AgraIntegrityRecord["jurisdiction"];coordinates?:AgraIntegrityRecord["coordinates"];layer?:string|null;crs?:string|null;
}
function row(id:string,table:string,label:string,payload:AttributeMap,options:RowOptions={}):AgraIntegrityRecord{
  return {id,table_id:table,label,payload,source:options.source??payload,kind:options.kind??"entity",numeric_fields:options.numeric??[],typed_numeric_fields:options.typedNumeric??[],date_fields:options.dates??[],stable_source_id:options.stable??null,jurisdiction:options.jurisdiction??null,coordinates:options.coordinates??null,map_layer:options.layer??null,crs:options.crs??null};
}
const profile=cityProfile("CITY-AGRA");
export const AGRA_LGD_STATE:Readonly<Record<string,string>>={"249062":"UTTAR PRADESH","770109":"UTTAR PRADESH","277255":"UTTAR PRADESH"};
const bodies=[{lgd:profile.lgd_code,name:profile.urban_local_body},...profile.additional_local_bodies.map(b=>({lgd:b.lgd_code,name:b.name}))];
const data:AgraIntegrityRecord[]=[
  ...bodies.map(b=>row(`LGD-AGRA-${b.lgd}`,"local-bodies",b.name,{lgd_code:b.lgd,state:profile.state},{stable:b.lgd,jurisdiction:{lgd:b.lgd,state:profile.state}})),
  ...AGRA_PMAYU_PROJECTS.map(p=>row(p.project_id,"pmayu-projects",`${p.body_name}: ${p.vertical}, source row ${p.source_row}`,{...p},{source:{...p.raw_attributes},numeric:["sanctioned","completed","occupied","project_cost"],typedNumeric:["sanctioned","completed","occupied","project_cost"],dates:["approved"],jurisdiction:{lgd:p.lgd_code,state:profile.state}})),
  ...AGRA_SVANIDHI_SOURCE_ROWS.map((p,i)=>row(`LOAN-SOURCE-AGRA-${String(i+1).padStart(3,"0")}`,"svanidhi",`${p.state} · LGD ${p.lgd} · ${p.term}`,{...p},{numeric:["eligible","sanctioned","disbursed","disbursed_amount"],stable:`${p.lgd}|${p.term}`,jurisdiction:{lgd:p.lgd,state:p.state}})),
  ...AGRA_POI_ASSETS.map(p=>row(p.asset_id,`poi:${p.asset_type}`,p.name_en??p.name_hi??"Unnamed in source",{...p},{source:{...p.raw_attributes},numeric:["latitude","longitude"],coordinates:{latKey:"latitude",lonKey:"longitude",retained:{latitude:p.raw_attributes.latitude,longitude:p.raw_attributes.longitude}},layer:`poi:${p.asset_type}`})),
  ...AGRA_GEOGRAPHY_FEATURES.map(f=>row(f.id,`geography:${f.properties.source_layer}`,f.properties.name??"Unnamed in source",{...f},{source:{...f.properties.raw_attributes,observation_date:f.properties.observation_date},numeric:["Area","are","Shape_Leng","Shape_Area"].filter(k=>k in f.properties.raw_attributes),stable:f.properties.source_feature_id,dates:["observation_date"],jurisdiction:f.properties.feature_role!=="master_plan_boundary"?{lgd:null,state:profile.state}:null,layer:`geography:${f.properties.source_layer}`,crs:f.properties.crs})),
  ...AGRA_LAND_USE.records.map(p=>row(p.id,"land-use",`Feature ${p.source_feature_id}: ${p.operative_class??"Not available"}`,{...p},{source:{...p.raw_attributes},numeric:["Area_Ha"],typedNumeric:["area_ha"],stable:p.source_feature_id,layer:"land-use",crs:p.crs})),
  ...AGRA_ROADS.map(p=>row(p.id,"roads",`Feature ${p.source_feature_id}: ${p.label??p.type??"Unnamed"}`,{...p},{source:{...p.raw_attributes},numeric:["Width","Half","Length"],typedNumeric:["width","length","right_of_way_width_m"],stable:p.source_feature_id,layer:"roads",crs:p.crs})),
  ...AGRA_MRTS_STATIONS.map(p=>row(p.id,"mrts",p.name,{...p},{source:{...p.raw_attributes},numeric:["lat","lon"],typedNumeric:["latitude","longitude"],coordinates:{latKey:"lat",lonKey:"lon",retained:{latitude:p.latitude_decimal_source,longitude:p.longitude_decimal_source}},layer:"mrts"})),
  ...AGRA_MASTERPLAN_STATIONS.map(p=>row(p.id,"plan-stations",p.name,{...p},{source:{...p.raw_attributes},stable:p.source_feature_id,layer:"plan-stations",crs:p.crs})),
  ...AGRA_BUFFER_RECORDS.map(p=>row(p.id,`buffer:${p.source_layer}`,`${p.source_layer}, feature ${p.source_feature_id}`,{...p},{source:{...p.raw_attributes},stable:p.source_feature_id,layer:`buffer:${p.source_layer}`,crs:p.crs})),
  ...AGRA_AGGREGATE_TABLES.flatMap(t=>t.rows.map((p,i)=>row(`AGG-AGRA-${t.id}-${String(i+1).padStart(4,"0")}`,`aggregate:${t.id}`,String(p["cell_id"]??p["village"]??p["band_km"]??p["proposed_land_use_2031"]??`Row ${i+1}`),{...p},{kind:"aggregate",numeric:["houses","centre_lat","centre_lon","cell_size_m","share_pct","pct_of_located"].filter(k=>k in p),stable:p["cell_id"]??null,coordinates:"centre_lat" in p?{latKey:"centre_lat",lonKey:"centre_lon",retained:{latitude:p["centre_lat"],longitude:p["centre_lon"]}}:null,layer:t.id==="placement-250m"?"aggregate:placement-250m":null}))),
  ...AGRA_DECISION_SIGNALS.map(p=>row(p.signal_id,"signals",p.title,{...p},{kind:"derived",stable:p.signal_id})),
  ...AGRA_SOURCE_REGISTRY.map(p=>row(p.source_id,"source-registry",p.title,{...p},{kind:"metadata",stable:p.source_id,dates:["publication_date","accessed_date"]})),
  ...AGRA_MISSION_REGISTRY.map(p=>row(p.mission_id,"mission-registry",p.name,{...p},{kind:"metadata",stable:p.mission_id})),
];
export interface AgraIntegrityTable {id:string;title:string;reporting_period:string|null;row_ids:string[];kind:AgraIntegrityRecord["kind"]}
export const AGRA_INTEGRITY_TABLES:AgraIntegrityTable[]=[...new Set(data.map(r=>r.table_id))].map(id=>({id:`TABLE-AGRA-${id}`,title:id,reporting_period:null,row_ids:data.filter(r=>r.table_id===id).map(r=>r.id),kind:data.find(r=>r.table_id===id)?.kind??"entity"}));
const tableRows=AGRA_INTEGRITY_TABLES.map(t=>row(t.id,"table-metadata",t.title,{...t},{kind:"metadata",stable:t.id}));
const layerRows=[...new Set(data.map(r=>r.map_layer).filter(l=>l!==null))].map(layer=>{
  const rows=data.filter(r=>r.map_layer===layer);
  const declared=[...new Set(rows.map(r=>r.crs))];
  return row(`LAYER-AGRA-${layer}`,"map-layer-metadata",layer,{layer,declared_crs:declared,feature_count:rows.length,record_ids:rows.map(r=>r.id)},{kind:"metadata",stable:layer,crs:declared.length===1?declared[0]??null:null});
});
const sourceRows=files.map(f=>row(f.id,"file-metadata",f.filename,{...f},{kind:"metadata",stable:f.id}));
const unavailableFiles=[
  row("FILE-AGRA-PMAYU-ORIGINAL","file-metadata","Original PMAY-U ministry file",{filename:null,signature:null,reason:"Only pasted rows and converted JSON are loaded; original workbook not supplied"},{kind:"metadata"}),
  row("FILE-AGRA-SVANIDHI-ORIGINAL","file-metadata","Original PM-SVANidhi ministry file",{filename:null,signature:null,reason:"Only source rows embedded in the Agra module are loaded; original file not supplied"},{kind:"metadata"}),
  row("FILE-AGRA-MRTS-ORIGINAL","file-metadata","Original MRTS station file",{filename:null,signature:null,reason:"Pasted decimal extract available; original DMS file not supplied"},{kind:"metadata"}),
];
export const AGRA_INTEGRITY_RECORDS=[...data,...tableRows,...layerRows,...sourceRows,...unavailableFiles];
export const AGRA_INTEGRITY_BY_ID=new Map(AGRA_INTEGRITY_RECORDS.map(r=>[r.id,r]));
function check(n:number,label:string,method:string,records:AgraIntegrityRecord[],find:(r:AgraIntegrityRecord)=>string[],unit:AgraIntegrityCheck["unit"]="records",unverified:AgraIntegrityFinding[]=[]):AgraIntegrityCheck{
  const findings=records.map(r=>({record_id:r.id,reasons:find(r)})).filter(f=>f.reasons.length>0);
  return {id:`AGRA-CHECK-${String(n).padStart(2,"0")}`,label,method,unit,findings,offending_count:findings.length,tested_count:records.length,checked_ids:records.map(r=>r.id),unverified,status:findings.length?"fail":unverified.length||!records.length?"not_applicable":"pass"};
}
export function runAgraIntegrity():AgraIntegrityCheck[]{
  const numeric=data.filter(r=>r.numeric_fields.length||r.typed_numeric_fields.length);
  const dated=data.filter(r=>r.date_fields.some(k=>r.source[k]!==null&&r.source[k]!==undefined)||Object.entries(r.payload).some(([k,v])=>/^(approved_date|observation_date|accessed_date|publication_date)$/.test(k)&&v!==null));
  const jurisdiction=data.filter(r=>r.jurisdiction!==null);
  const measureFields=(r:AgraIntegrityRecord)=>r.numeric_fields.filter(k=>k!==r.coordinates?.latKey && k!==r.coordinates?.lonKey);
  const measures=data.filter(r=>measureFields(r).length>1);
  const coordinates=data.filter(r=>r.coordinates!==null);
  const entities=data.filter(r=>r.kind==="entity");
  const duplicateIds=new Map<string,number>();
  for(const r of entities)if(r.stable_source_id){const k=`${r.table_id}|${r.stable_source_id}`;duplicateIds.set(k,(duplicateIds.get(k)??0)+1);}
  return [
    check(1,"No total or subtotal rows inside a data body","Scan source row values for explicit Total, Subtotal and Grand Total labels. Independently stored summary tables and metadata are not data-body rows.",data.filter(r=>r.kind==="entity"||r.kind==="aggregate"),r=>subtotalFields(r.source).map(k=>`Subtotal label in ${k}`)),
    check(2,"Every numeric field is a number, never a string","Check declared numeric measures and coordinates in both source attributes and typed fields. Preserved source strings still fail; numeric identifiers and unit-bearing labels are not measures. Nulls stay unknown, not zero.",numeric,r=>[...numericStringFields(r.source,r.numeric_fields).map(k=>`Source ${k} is not a number`),...numericStringFields(r.payload,r.typed_numeric_fields).map(k=>`Typed ${k} is not a number`)]),
    check(3,"Every date uses one ISO-8601 format","Check supplied source dates and adapted dates against the single valid calendar format YYYY-MM-DD. Source DD/MM/YYYY or DD-MM-YYYY dates fail even when the adapted ISO date is valid. Missing reporting dates are addressed by check 9.",dated,r=>[...r.date_fields.filter(k=>r.source[k]!==null&&r.source[k]!==undefined&&!isIsoDate(r.source[k])).map(k=>`Non-ISO source date: ${k}`),...Object.entries(r.payload).filter(([k,v])=>/^(approved_date|observation_date|accessed_date|publication_date)$/.test(k)&&v!==null&&!isIsoDate(v)).map(([k])=>`Non-ISO date: ${k}`)]),
    check(4,"Every jurisdiction has LGD and a consistent state label","Check local-body source rows and administrative geography against the loaded Agra LGD reference. Retained Delhi loan rows fail. Village and municipal boundaries without LGD fail; names are not identity substitutes.",jurisdiction,r=>{const issue=jurisdictionIssue(r.jurisdiction?.lgd,r.jurisdiction?.state,AGRA_LGD_STATE);return issue?[issue]:[];}),
    check(5,"No measure is an exact integer multiple of another","Compare positive source measures within each row with exact decimal arithmetic, including 1× equality. Skip zero denominators and coordinate fields, not other measures in coordinate-bearing rows or source strings. A match fails this screen; it is a possible fan-out signature, not proof of a defective join. Check units and aggregation before concluding.",measures,r=>integerMultiplePairs(r.source,measureFields(r))),
    check(6,"Every source file has a genuine data format","Inspect supplied file signatures for HTML/table markup masquerading as XLS and for declared-format signatures. Converted JSON is not proof of the original workbook format. Original ministry files not supplied are untestable, never passed.",sourceRows,r=>{const issue=sourceFormatIssue(String(r.payload["signature"]),String(r.payload["extension"]));return issue?[issue]:[];},"files",unavailableFiles.map(r=>({record_id:r.id,reasons:[String(r.payload["reason"])]}))),
    check(7,"Coordinates retain source precision and none is 0,0","Compare retained source coordinate strings exactly and reject 0,0 or invalid ranges. Unlocated source records remain visible; no coordinates are invented. MRTS precision against unavailable original DMS is untestable.",coordinates,r=>r.coordinates?coordinateIssues(r.source,r.coordinates.latKey,r.coordinates.lonKey,r.coordinates.retained):[],"records",[{record_id:"FILE-AGRA-MRTS-ORIGINAL",reasons:["Original DMS strings unavailable; only supplied decimal strings can be checked"]}]),
    check(8,"Every map layer declares its CRS","Check each loaded map-capable layer’s explicit CRS declaration, even while geometry is pending. Never infer CRS from coordinate values or borrow another layer’s declaration.",layerRows,r=>r.crs?[]:["No explicit unambiguous CRS declared for this layer"],"layers"),
    check(9,"Every table states its reporting period","Check explicit reporting-period metadata on every loaded table. Accessed dates, approval dates, observation dates and plan vintages do not supply an unstated reporting period.",tableRows,r=>r.payload["reporting_period"]?[]:["Reporting period is not stated"],"tables"),
    check(10,"Every entity row carries a stable identifier","Check source identifiers and uniqueness within source tables. Application row numbers and source-file row addresses do not establish a stable entity ID. Source feature IDs count within their versioned layer; duplicated LGD + loan-term identities fail.",entities,r=>!r.stable_source_id?["Stable source entity identifier not supplied; application ID is only a traceability address"]:(duplicateIds.get(`${r.table_id}|${r.stable_source_id}`)??0)>1?["Duplicate source identity within the table"]:[]),
    check(11,"No Aadhaar number appears anywhere in loaded Agra records","Scan all loaded Agra records, preserved source attributes and metadata for Aadhaar/UID fields and 12-digit candidates (including spaced forms). Print only field paths if detected, never the number. Excluded personal files are not opened or claimed as inspected.",AGRA_INTEGRITY_RECORDS,r=>sensitiveFields(r.payload,"aadhaar").map(k=>`Sensitive candidate at ${k}; value withheld`)),
    check(12,"Personal data appears only where the question requires it","No Agra decision-support question requires personal data. Scan all loaded records for beneficiary/applicant names, dates of birth and person/dwelling contact or coordinate fields. Public institution names and institution contact details are not treated as personal identity. Approved aggregates remain threshold-safe; individual beneficiary records stay excluded.",AGRA_INTEGRITY_RECORDS,r=>[...sensitiveFields(r.payload,"personal").map(k=>`Unnecessary personal field at ${k}; value withheld`),...sensitiveFields(r.payload,"aadhaar").map(k=>`Unnecessary identity field at ${k}; value withheld`),...(r.kind==="aggregate"&&typeof r.source["houses"]!=="undefined"&&Number(r.source["houses"])<10?["Aggregate falls below the required ten-house threshold"]:[])]),
  ];
}