import { masterPlanCrs, MASTERPLAN_CRS_BASIS } from "./masterPlanCrs";
import type { DecisionSignal } from "../four-city/types";
import { AGRA_PMAYU_PROJECTS } from "./pmayuProjects";
import { AGRA_SVANIDHI_RECORDS } from "./svanidhi";
import { AGRA_POI_ASSETS } from "./poi";
import { AGRA_MRTS_STATIONS, AGRA_MASTERPLAN_STATIONS, AGRA_STATION_MATCHES } from "./transport";
import { AGRA_LAND_USE } from "./landUse";
import buffersRaw from "./raw/buffer_attributes.json";

export const AGRA_BUFFER_RECORDS = buffersRaw.map(r=>({...r,city_id:"CITY-AGRA",geometry:null,crs:masterPlanCrs(r.source_layer),crs_basis:MASTERPLAN_CRS_BASIS,source_id:"SRC-AGRA-MASTERPLAN-2031",source_file:"masterplan-other-layers.tsv",record_type:"VERIFIED",provenance:"government_records",accessed_date:"2026-11-24",observation_date:null}));
export interface AgraSignal extends DecisionSignal {
  title: string;
  record_type: "DERIVED";
  provenance: "government_records";
  derived_from: string;
  decision_bearing: string;
  validation_needed: string;
  evidence_limits: string[];
  source_ids: string[];
  accessed_date: string;
}
const projects=AGRA_PMAYU_PROJECTS.filter(p=>p.lgd_code==="249062");
const monuments=AGRA_POI_ASSETS.filter(a=>a.asset_type==="All Monument List");
const atmGroups=new Map<string,typeof AGRA_POI_ASSETS[number][]>();
for(const a of AGRA_POI_ASSETS.filter(a=>a.asset_type==="ATM"&&a.coordinate)){
  const key=`${a.coordinate?.latitude}|${a.coordinate?.longitude}`;
  atmGroups.set(key,[...(atmGroups.get(key)??[]),a]);
}
const repeatedAtms=[...atmGroups.values()].filter(g=>g.length>1).flat();
const housingTotals=projects.reduce((s,p)=>({sanctioned:s.sanctioned+p.sanctioned,completed:s.completed+p.completed,occupied:s.occupied+p.occupied}),{sanctioned:0,completed:0,occupied:0});
const exactNames=AGRA_STATION_MATCHES.filter(m=>m.match_confidence==="exact").length;
type Spec={title:string;condition:string;ids:string[];sources:string[];derived:string;decision:string;validation:string;limits:string[]};
const specs:Spec[]=[
  {title:"Housing pipeline counts contradict each other",condition:`Agra Municipal Corporation (LGD 249062) reports ${housingTotals.completed.toLocaleString("en-IN")} completed against ${housingTotals.sanctioned.toLocaleString("en-IN")} sanctioned, and ${housingTotals.occupied.toLocaleString("en-IN")} occupied against ${housingTotals.completed.toLocaleString("en-IN")} completed. The JnNURM row carries 0 sanctioned, 3,135 completed and 3,719 occupied.`,ids:projects.map(p=>p.project_id),sources:["SRC-AGRA-PMAYU-PROJECTS"],derived:"pmayu_projects.json: LGD 249062 sums and completed > sanctioned / occupied > completed checks; JnNURM row check",decision:"Whether these counts can support housing-delivery and occupancy reporting.",validation:"Ask the reporting local body to reconcile sanction, completion and occupancy definitions and the JnNURM row against its source register.",limits:["Counts are not corrected. Construction does not establish occupancy or service readiness."]},
  {title:"Agra LGD code has conflicting state attribution",condition:"LGD 249062 appears under Uttar Pradesh and Delhi in each of three PM-SVANidhi terms. Uttar Pradesh rows are selected; Delhi zero rows remain attached as source conflicts.",ids:AGRA_SVANIDHI_RECORDS.filter(r=>r.lgd_code==="249062").map(r=>r.id),sources:["SRC-AGRA-PMSVANIDHI-ULB"],derived:"PM-SVANidhi source rows: group by LGD and term, compare state labels; retained state_attribution conflicts",decision:"Which state’s loan funnel can be used for Agra and whether national state comparisons are trustworthy.",validation:"Validate LGD 249062 with the LGD directory and request correction of the duplicate state attribution from the source custodian.",limits:["The stated 64 affected LGD codes is national source context, not recalculated from this Agra-only extract."]},
  {title:"All monument records lack usable map locations",condition:`All ${monuments.length} monuments are unmappable: ${monuments.filter(a=>a.geo_status==="missing").length} have missing coordinates and ${monuments.filter(a=>a.geo_status==="null-island").length} have source coordinates at 0,0. Taj Mahal, Agra Fort, Fatehpur Sikri, Akbar’s Tomb and Itimad-ud-Daula are included in this layer.`,ids:monuments.map(a=>a.asset_id),sources:["SRC-AGRA-POI"],derived:"poi.json: layer = All Monument List; geo_status missing/null-island; located=false check",decision:"Whether heritage locations can be used in tourism, access and heritage-buffer maps.",validation:"Validate each named monument against the official monument register and obtain a usable source coordinate, without substituting centroids.",limits:["The source names are retained in evidence. No monument is placed at 0,0."]},
  {title:"ATM points repeat at two coordinates",condition:`${repeatedAtms.length} of 56 ATM records share just two exact coordinate pairs (groups of 11 and 7). The source does not state whether these are device positions or branch centroids.`,ids:repeatedAtms.map(a=>a.asset_id),sources:["SRC-AGRA-POI"],derived:"poi.json: ATM exact latitude/longitude string grouping; duplicate coordinate groups of 11 and 7",decision:"Whether these points can support cash-access coverage and device-level proximity analysis.",validation:"Ask the source custodian or banks to confirm branch-centroid versus device-level geocoding and provide device identifiers and validated locations.",limits:["The supplied claim that these are branch centroids is not established by loaded attributes. Repeated coordinates alone do not prove centroid use."]},
  {title:"Master-plan overlay needs coordinate-system validation",condition:"The supplied per-layer package table declares three coordinate systems. Buffer_Tajmahal and Buffer_Yamuna use UTM 43N; Proposed_Land_Use_2031_V9 uses UTM 44N. They require reprojection to WGS84. Source geometry has not been supplied, so actual overlay alignment remains unverified.",ids:[...AGRA_BUFFER_RECORDS.map(r=>r.id),...AGRA_LAND_USE.records.map(r=>r.id)],sources:["SRC-AGRA-MASTERPLAN-2031"],derived:"buffer_attributes.json and land_use.json plus supplied per-layer package CRS table: compare UTM 43N against 44N and check missing geometry before overlay",decision:"Whether heritage, river protection and proposed land-use layers can be overlaid for planning decisions.",validation:"Obtain each source shapefile and .prj definition, validate the supplied per-layer CRS declarations, reproject to WGS84 and test control points before accepting the overlay.",limits:["Per-layer CRS declarations are user-supplied package metadata. Geometry and original .prj files remain unavailable; projection tests are not evidence that actual source overlays align."]},
  {title:"Transport lists cannot establish station identity",condition:`The MRTS list has 28 rows and the master-plan list 30. Neither carries a station identifier. ${exactNames} MRTS names match exactly, not the stated 16. Other name links remain probable or unmatched, never identity joins.`,ids:[...AGRA_MRTS_STATIONS.map(r=>r.id),...AGRA_MASTERPLAN_STATIONS.map(r=>r.id)],sources:["SRC-AGRA-MRTS-STATIONS","SRC-AGRA-MASTERPLAN-2031"],derived:"mrts_stations.json and masterplan_stations.json: exact string name comparison and missing government_station_id checks",decision:"Whether station counts, interchange locations and transport-planning layers can be reconciled across sources.",validation:"Obtain stable station identifiers and an approved source crosswalk, including corridor and revision references. Confirm any probable spelling match individually.",limits:["14 exact text matches is the executed check. Original DMS strings remain unavailable. No fuzzy match is an identity match."]},
];
export const AGRA_DECISION_SIGNALS:AgraSignal[]=specs.map((s,i)=>({
  signal_id:`SIG-AGRA-${String(i+1).padStart(3,"0")}`,city_id:"CITY-AGRA",record_type:"DERIVED",provenance:"government_records",
  verification_status:"Derived checks; validation pending",source_record_id:null,source_url:null,observation_date:null,data_classification:"PUBLIC_GOVERNMENT",locality_id:null,
  geography_ids:[],related_missions:[],related_projects:i===0?s.ids:[],related_assets:i===2||i===3?s.ids:[],
  observed_condition:s.condition,supporting_records:s.ids.map(id=>({entity:"agra_source_record",id})),potential_implications:s.decision,data_gaps:s.limits,
  affected_population_estimate:null,affected_population_method:null,derived_from:s.derived,decision_bearing:s.decision,validation_needed:s.validation,evidence_limits:s.limits,source_ids:s.sources,accessed_date:"2026-11-24",title:s.title,
}));

const evidenceRows=[...AGRA_PMAYU_PROJECTS.map(r=>({id:r.project_id,label:`PMAY-U ${r.vertical}, row ${r.source_row}`,record:r})),...AGRA_SVANIDHI_RECORDS.map(r=>({id:r.id,label:`PM-SVANidhi ${r.term}, LGD ${r.lgd_code}`,record:r})),...AGRA_POI_ASSETS.map(r=>({id:r.asset_id,label:r.name_en??r.name_hi??"Unnamed",record:r})),...AGRA_BUFFER_RECORDS.map(r=>({id:r.id,label:`${r.source_layer}, feature ${r.source_feature_id}`,record:r})),...AGRA_LAND_USE.records.map(r=>({id:r.id,label:`Land use ${r.source_feature_id}: ${r.operative_class}`,record:r})),...[...AGRA_MRTS_STATIONS,...AGRA_MASTERPLAN_STATIONS].map(r=>({id:r.id,label:r.name,record:r}))];
export const AGRA_SIGNAL_EVIDENCE=new Map(evidenceRows.map(r=>[r.id,r]));