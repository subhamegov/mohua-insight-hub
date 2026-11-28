import { AGRA_POI_ASSETS, type AgraPoiAsset } from "./poi";

export function agraUnmappedReason(asset:AgraPoiAsset):string {
  if(asset.geo_status==="missing")return "No coordinates";
  if(asset.geo_status==="null-island")return "Recorded at 0,0";
  if(asset.geo_status==="out-of-bbox")return "Coordinate outside Agra’s source bounding box — reported 57 km north of the city near Mathura";
  return "No usable source coordinate";
}
export function agraPoiMapData(rows:readonly AgraPoiAsset[]=AGRA_POI_ASSETS){
  const mappable=rows.filter(a=>a.located && a.coordinate!==null && Number.isFinite(Number(a.coordinate.latitude)) && Number.isFinite(Number(a.coordinate.longitude)) && !(Number(a.coordinate.latitude)===0 && Number(a.coordinate.longitude)===0));
  const mappedIds=new Set(mappable.map(a=>a.asset_id));
  const unmapped=rows.filter(a=>!mappedIds.has(a.asset_id));
  return {total:rows.length,mappable,unmapped,groups:[...new Set(unmapped.map(a=>a.asset_type))].map(type=>({type,records:unmapped.filter(a=>a.asset_type===type).map(asset=>({asset,reason:agraUnmappedReason(asset)}))})).sort((a,b)=>b.records.length-a.records.length)};
}