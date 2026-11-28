import run from "./raw/quality_reconciliation.json";
import {AGRA_POI_ASSETS} from "./poi";

export const AGRA_QUALITY_LIMITATIONS = [
  {id:"AGRA-LIMIT-01",title:"The monument layer is entirely ungeocoded",detail:"All 68 monument records are unmappable: 60 have no coordinates and 8 are recorded at 0,0. No replacement locations are invented.",route:"/assets"},
  {id:"AGRA-LIMIT-02",title:"The master plan spans three coordinate systems",detail:"UTM 43N, UTM 44N and geographic WGS84 are declared. Reprojection safeguards exist, but actual overlay alignment remains unverified because source geometry is not loaded.",route:"/map"},
  {id:"AGRA-LIMIT-03",title:"The authoritative land-use column is unconfirmed",detail:"PLU_2031_9 is used for display only. The source also contains PLU_2031_2 and PLU_2031_1; authoritative operative-column confirmation is outstanding.",route:"/localities"},
  {id:"AGRA-LIMIT-04",title:"The MRTS and master-plan station lists share no identifier",detail:"28 MRTS rows and 30 master-plan rows remain separate. Name candidates do not establish station identity.",route:"/livelihoods"},
  {id:"AGRA-LIMIT-05",title:"Service readiness is recorded nowhere",detail:"Housing completion cannot be read as service delivery. Water, sewerage and waste-service readiness are not recorded in the loaded Agra housing records.",route:"/housing"},
].map(item=>({...item,status:"open" as const}));

export function qualitySummary(rowResults:readonly {status:string}[],spotResults:readonly {status:string}[],openLimitations:number){
  const passed=[...rowResults,...spotResults].filter(c=>c.status==="pass").length;
  const failed=[...rowResults,...spotResults].filter(c=>c.status==="fail").length;
  const allPassed=failed===0&&openLimitations===0&&passed===rowResults.length+spotResults.length;
  return {passed,failed,open:openLimitations,allPassed,status:failed>0?"fail":allPassed?"pass":"open"};
}
export const AGRA_QUALITY_ROW_CHECKS=run.row_checks.map(c=>({...c,status:c.source_count===c.retained_count+c.withheld_count&&c.status==="pass"?"pass":"fail"}));
export const AGRA_QUALITY_SPOT_CHECKS=run.spot_checks.map(c=>{
  const record=AGRA_POI_ASSETS.find(p=>p.raw_attributes.source_file===c.record_source_file&&p.raw_attributes.source_row===c.record_source_row);
  const fields=["name_en","name_hi","latitude","longitude"] as const;
  const exact=record&&fields.every(key=>(record.raw_attributes[key]??"")===c.fields[key]);
  return {...c,record_id:record?.asset_id??null,status:c.status==="pass"&&exact?"pass":"fail"};
});
export const AGRA_QUALITY_REPORT={reference_date:run.reference_date,basis:run.basis,row_checks:AGRA_QUALITY_ROW_CHECKS,spot_checks:AGRA_QUALITY_SPOT_CHECKS,limitations:AGRA_QUALITY_LIMITATIONS,...qualitySummary(AGRA_QUALITY_ROW_CHECKS,AGRA_QUALITY_SPOT_CHECKS,AGRA_QUALITY_LIMITATIONS.length)};