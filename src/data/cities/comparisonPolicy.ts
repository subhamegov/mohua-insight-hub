import {allDatasets,type CityDatasetProvenance} from "./datasets";
import type {CityId} from "./registry";
export type ComparisonScope="all"|"government_records";
export const COMPARISON_PROVENANCE_LABELS:Record<CityDatasetProvenance,string>={government_records:"Government records",curated:"Curated government sources",synthetic_prototype:"Synthetic prototype"};
export function defaultComparisonScope(cityId:string):ComparisonScope{return cityId==="CITY-AGRA"?"government_records":"all";}
export function comparisonDatasets(scope:ComparisonScope){return allDatasets().filter(d=>scope==="all"||d.provenance==="government_records");}
export function mixedComparison(classes:readonly CityDatasetProvenance[]){return new Set(classes).size>1;}
/** No league table is computed by the comparison page, even within a class. */
export function comparisonRankingAllowed(_cities:readonly CityId[]):boolean{return false;}