import { agraSourceById } from "./sourceRegistry";
import { AGRA_PMAYU_PROJECTS, type AgraPmayuProject } from "./pmayuProjects";
import type { VendorLoanRecord } from "./svanidhi";
import { AGRA_LAND_USE } from "./landUse";
import { AGRA_GEOGRAPHY_FEATURES } from "./referenceGeography";
import { AGRA_AGGREGATES, aggregateLabel, type AgraAggregateTable, type AggregateRow } from "./pmayuAggregates";

export interface FigureProvenance {
  source_id: string;
  source_title: string | null;
  accessed_date: string | null;
  record_type: "VERIFIED" | "DERIVED";
  data_classification: string;
  observation_date: string | null;
  source_table: string;
  source_columns: string[];
  derivation: string | null;
  record_ids: string[];
  source_rows: unknown;
  limitations: string;
}
export function figureProvenance(spec: Omit<FigureProvenance,"source_title"|"accessed_date"> & {accessed_date?:string|null}): FigureProvenance {
  const source=agraSourceById(spec.source_id);
  return {...spec,source_title:source?.title??null,accessed_date:spec.accessed_date??source?.accessed_date??null};
}
export type HousingMeasure="sanctioned"|"completed"|"occupied"|"project_cost";
export function housingFigure(column:HousingMeasure, project?:AgraPmayuProject):FigureProvenance {
  const rows=project?[project]:AGRA_PMAYU_PROJECTS.filter(p=>p.lgd_code==="249062");
  return figureProvenance({source_id:"SRC-AGRA-PMAYU-PROJECTS",record_type:project?"VERIFIED":"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:project?.observation_date??"2026-11-24",source_table:"pmayu_projects.json",source_columns:[column],
    derivation:project?null:`Sum of ${column} ${column==="project_cost"?"source cost values":"houses"} across ${rows.length} project records under LGD 249062.`,record_ids:rows.map(p=>p.project_id),source_rows:rows.map(p=>({record_id:p.project_id,source_row:p.source_row,raw_attributes:p.raw_attributes})),limitations:"Source count contradictions are retained. Cost units are unconfirmed; completion does not establish occupancy or services. Original ministry table name is not supplied; the named table is the loaded extract."});
}
export type LoanMeasure="eligible"|"sanctioned"|"disbursed"|"disbursed_amount"|"sanctioned_drop"|"eligible_drop"|"disbursed_percent";
export function loanFigure(row:VendorLoanRecord,column:LoanMeasure):FigureProvenance {
  const derived=column==="sanctioned_drop"||column==="eligible_drop"||column==="disbursed_percent";
  const columns=column==="eligible_drop"?["eligible","sanctioned"]:derived?["sanctioned","disbursed"]:[column];
  const method=column==="sanctioned_drop"?"Subtract disbursed applications from sanctioned applications":column==="eligible_drop"?"Subtract sanctioned applications from eligible applications":"Divide disbursed applications by sanctioned applications and multiply by 100; display rounded to two decimal places";
  return figureProvenance({source_id:row.source_id,accessed_date:row.accessed_date,record_type:derived?"DERIVED":row.record_type,data_classification:row.data_classification,observation_date:row.observation_date,source_table:"AGRA_SVANIDHI_SOURCE_ROWS (svanidhi.ts)",source_columns:columns,derivation:derived?`${method}, using the ${row.term}-term Uttar Pradesh source row under LGD ${row.lgd_code}.`:null,record_ids:[row.id],source_rows:{selected_source_row:row.source_row,conflicts:row.conflicts},limitations:"Reporting period and original ministry table name are not supplied. The named source table is the preserved in-code extract. Delhi conflicts are excluded from calculations. Amount units remain unconfirmed; loan terms are not summed as unique vendors."});
}
export function landUseFigure(kind:"area"|"count",className?:string):FigureProvenance {
  const rows=AGRA_LAND_USE.records.filter(r=>className===undefined||r.operative_class===className);
  return figureProvenance({source_id:AGRA_LAND_USE.source_id,record_type:"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:null,source_table:"masterplan-land-use-2031.tsv",source_columns:kind==="area"?["Area_Ha",...(className===undefined?[]:["PLU_2031_9"])]:["feature_id",...(className===undefined?[]:["PLU_2031_9"])],derivation:kind==="area"?`Exact decimal sum of Area_Ha across ${rows.length.toLocaleString("en-IN")} land-use feature records${className===undefined?"":` where PLU_2031_9 equals “${className}”`}; source strings are not rounded before summation.`:`Count of ${rows.length.toLocaleString("en-IN")} land-use feature records${className===undefined?"":` where PLU_2031_9 equals “${className}”`}.`,record_ids:rows.map(r=>r.id),source_rows:rows.map(r=>({record_id:r.id,feature_id:r.source_feature_id,Area_Ha:r.area_ha_source,PLU_2031_9:r.operative_class})),limitations:AGRA_LAND_USE.column_note+" Geometry is unavailable. Boundary Area has unknown units and is not reconciled to Area_Ha."});
}
export function boundaryAreaFigure():FigureProvenance {
  const row=AGRA_GEOGRAPHY_FEATURES.find(f=>f.properties.source_layer==="Master_Plan_Boundary_Updated");
  return figureProvenance({source_id:"SRC-AGRA-MASTERPLAN-2031",record_type:"VERIFIED",data_classification:"PUBLIC_GOVERNMENT",observation_date:row?.properties.observation_date??null,source_table:"masterplan-other-layers.tsv · Master_Plan_Boundary_Updated",source_columns:["Area"],derivation:null,record_ids:row?[row.id]:[],source_rows:row?.properties.raw_attributes??null,limitations:"Area units are not stated. No conversion or reconciliation with land-use hectares is performed."});
}

export function aggregateFigure(table:AgraAggregateTable,row?:AggregateRow):FigureProvenance {
  const rows=row?[row]:table.rows;
  return figureProvenance({source_id:AGRA_AGGREGATES.source_id,record_type:"DERIVED",data_classification:"PUBLIC_GOVERNMENT",observation_date:AGRA_AGGREGATES.observation_date,source_table:table.source_file,source_columns:["houses"],derivation:row?"Read the houses count from the supplied externally aggregated row. Aggregation was performed outside this application; individual beneficiary records are not loaded.":`Sum of houses across ${rows.length} published aggregate rows in ${table.title}; withheld rows are excluded.`,record_ids:rows.map(r=>`${table.id}:${aggregateLabel(r)}:${r["grouping"]??""}`),source_rows:rows,limitations:"Only externally aggregated rows with at least 10 houses are published. Sparse rows remain withheld and source reconciliation is incomplete. These are aggregate row references, not household identifiers."});
}