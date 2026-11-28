import {cityProfile,type CityId,type CityProfile} from "./registry";
import {AGRA_GEOGRAPHY_FEATURES,AGRA_REFERENCE_GEOGRAPHY} from "../agra/referenceGeography";
import {localities} from "../four-city/dataset";
import {wardAreas} from "../wards";
import type {WardArea} from "../wards";
import type {AgraGeographyFeature} from "../agra/referenceGeography";
import type {Locality} from "../four-city/types";

export interface CityGeographyRecord {id:string;city_id:CityId;name:string|null;label:string;basis:string;geometry_pending:boolean;source:string|null;record:AgraGeographyFeature|Locality|WardArea}

export function geographyLabel(city:Pick<CityProfile,"geography_unit">){return {ward:{singular:"Ward",plural:"Wards",view:"Ward View"},village:{singular:"Village",plural:"Villages",view:"Village View"},locality:{singular:"Locality",plural:"Localities",view:"Locality View"}}[city.geography_unit];}
export const AGRA_VILLAGE_NOTICE="Ward boundaries are not loaded for Agra. 160 master-plan village boundaries are shown instead.";
export function geographyRecords(cityId:CityId):CityGeographyRecord[]{
 const city=cityProfile(cityId);
 if(city.geography_unit==="village")return cityId==="CITY-AGRA"?AGRA_GEOGRAPHY_FEATURES.filter(f=>f.properties.feature_role==="village_boundary").map(f=>({id:f.id,city_id:cityId,name:f.properties.name,label:f.properties.name??"Unnamed",basis:"Master-plan village boundary",geometry_pending:AGRA_REFERENCE_GEOGRAPHY.geometry_pending,source:f.properties.source_file,record:f})):[];
 if(city.geography_unit==="locality")return localities.filter(l=>l.city_id===cityId).map(l=>({id:l.id,city_id:cityId,name:l.name,label:l.name,basis:"Recorded locality · synthetic prototype",geometry_pending:false,source:l.source_record_id,record:l}));
 return cityId==="CITY-JALANDHAR"?wardAreas().map(a=>({id:a.id,city_id:cityId,name:a.label,label:a.label,basis:a.basis,geometry_pending:true,source:"Jalandhar curated records",record:a})):[];
}
export function geographyRecord(cityId:CityId,id:string){return geographyRecords(cityId).find(r=>r.id===id);}