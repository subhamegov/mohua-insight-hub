import {AGRA_PMAYU_PROJECTS,agraPmayuBodySummary} from "./pmayuProjects";
import {AGRA_SVANIDHI_RECORDS} from "./svanidhi";
import {AGRA_POI_ASSETS} from "./poi";
import {AGRA_MRTS_STATIONS} from "./transport";
import {AGRA_LAND_USE} from "./landUse";
import {figureProvenance,type FigureProvenance} from "./figureProvenance";

const municipal=AGRA_PMAYU_PROJECTS.filter(p=>p.lgd_code==="249062");
const first=AGRA_SVANIDHI_RECORDS.find(r=>r.lgd_code==="249062"&&r.term==="first");
if(!first)throw new Error("Agra first-term loan source row is required for overview");
export const AGRA_OVERVIEW={
 bodies:agraPmayuBodySummary().map(b=>{if(b.lgd_code===null)throw new Error("Agra body requires a loaded LGD code");return {...b,lgd_code:b.lgd_code};}),projects:AGRA_PMAYU_PROJECTS.length,verticals:[...new Set(AGRA_PMAYU_PROJECTS.map(p=>p.vertical))],
 housing:{sanctioned:municipal.reduce((s,p)=>s+p.sanctioned,0),completed:municipal.reduce((s,p)=>s+p.completed,0),occupied:municipal.reduce((s,p)=>s+p.occupied,0)},
 loan:first,loanDrop:first.sanctioned-first.disbursed,
 poi:AGRA_POI_ASSETS.length,mappable:AGRA_POI_ASSETS.filter(a=>a.located).length,
 stations:AGRA_MRTS_STATIONS.length,corridors:[...new Set(AGRA_MRTS_STATIONS.map(s=>s.corridor))],
 polygons:AGRA_LAND_USE.records.length,classes:new Set(AGRA_LAND_USE.records.map(r=>r.operative_class)).size,
};
export type OverviewMeasure="bodies"|"projects"|"verticals"|"poi"|"mappable"|"stations"|"corridors"|"classes";
export function overviewFigure(measure:OverviewMeasure,lgd?:string):FigureProvenance {
 if(measure==="bodies"||measure==="projects"||measure==="verticals"){
  const rows=AGRA_PMAYU_PROJECTS.filter(r=>lgd===undefined||r.lgd_code===lgd);
  return figureProvenance({source_id:"SRC-AGRA-PMAYU-PROJECTS",record_type:"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:"2026-11-24",source_table:"pmayu_projects.json",source_columns:measure==="bodies"?["lgd"]:measure==="verticals"?["vertical"]:["lgd","mission","vertical"],derivation:measure==="bodies"?"Count distinct LGD codes across the 27 loaded Agra project rows; names are display labels, not joins.":measure==="verticals"?"Count distinct supplied vertical values, retaining legacy RAY and JnNURM alongside PMAY-U verticals.":`Count ${rows.length} loaded project source rows${lgd?` under LGD ${lgd}`:" across the three Agra local bodies"}; repeated rows are retained.`,record_ids:rows.map(r=>r.project_id),source_rows:rows.map(r=>({id:r.project_id,raw_attributes:r.raw_attributes})),limitations:"Source rows are not distinct physical sites. Government project identifiers and cost units are unavailable."});
 }
 if(measure==="poi"||measure==="mappable"){
  const rows=AGRA_POI_ASSETS.filter(r=>measure==="poi"||r.located);
  return figureProvenance({source_id:"SRC-AGRA-POI",record_type:"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:null,source_table:"agra-poi-master.tsv",source_columns:["source_file","source_row",...(measure==="mappable"?["geo_status","latitude","longitude"]:[])],derivation:measure==="poi"?"Count all 417 loaded POI rows across 19 source layers, including unlocated records.":"Count the 348 loaded POI rows with usable source coordinates (geo_status = ok); exclude missing, 0,0 and out-of-bounds locations.",record_ids:rows.map(r=>r.asset_id),source_rows:rows.map(r=>({id:r.asset_id,raw_attributes:r.raw_attributes})),limitations:"Source positions are not independently surveyed. Ownership and operator agency are unavailable."});
 }
 if(measure==="stations"||measure==="corridors")return figureProvenance({source_id:"SRC-AGRA-MRTS-STATIONS",record_type:"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:null,source_table:"mrts_stations.json",source_columns:measure==="stations"?["station"]:["corridor"],derivation:measure==="stations"?"Count the 28 loaded MRTS source station rows, without merging the separate master-plan station list.":"Count distinct corridor values in the 28 MRTS source rows.",record_ids:AGRA_MRTS_STATIONS.map(r=>r.id),source_rows:AGRA_MRTS_STATIONS.map(r=>({id:r.id,raw_attributes:r.raw_attributes})),limitations:"Neither station list carries an official station identifier. Names are not identity joins; original DMS strings are unavailable."});
 return figureProvenance({source_id:AGRA_LAND_USE.source_id,record_type:"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:null,source_table:"masterplan-land-use-2031.tsv",source_columns:["PLU_2031_9"],derivation:"Count 41 distinct PLU_2031_9 source values across 7,437 loaded land-use attribute records.",record_ids:AGRA_LAND_USE.records.map(r=>r.id),source_rows:AGRA_LAND_USE.records.map(r=>({id:r.id,PLU_2031_9:r.operative_class})),limitations:AGRA_LAND_USE.column_note+" Polygon geometry is not loaded."});
}