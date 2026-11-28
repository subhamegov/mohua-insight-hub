import { useEffect, useState } from "react";
import { MAP_LAYERS } from "@/data/mapLayers";
import { fetchLayer, type OsmFeature } from "@/lib/overpass";
import { cityProfile } from "@/data/cities/registry";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { toggleMapLayer } from "@/data/agra/mapLayerControls";

export const OSM_REFERENCE_LAYERS=MAP_LAYERS.filter(row=>row.source==="osm"&&row.query.length>0);
export function useAgraReferenceLayers(active:readonly string[]){
  const [data,setData]=useState<Record<string,OsmFeature[]>>({});
  const [errors,setErrors]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState<string[]>([]);
  useEffect(()=>{
    let cancelled=false;
    const controller=new AbortController();
    const pending=OSM_REFERENCE_LAYERS.filter(row=>active.includes(row.id)&&!data[row.id]&&!errors[row.id]);
    setLoading(pending.map(row=>row.id));
    for(const row of pending){
      fetchLayer(row,controller.signal,cityProfile("CITY-AGRA").bbox).then(features=>{if(!cancelled)setData(prev=>({...prev,[row.id]:features}));}).catch(error=>{if(!cancelled)setErrors(prev=>({...prev,[row.id]:error instanceof Error?error.message:"Reference layer unavailable"}));});
    }
    return ()=>{cancelled=true;controller.abort();};
  },[active,data,errors]);
  return {features:active.flatMap(id=>data[id]??[]),errors,loading};
}
export function AgraReferenceLayers({active,onChange,onIsolate,errors,loading}:{active:readonly string[];onChange:(ids:string[])=>void;onIsolate:(id:string)=>void;errors:Readonly<Record<string,string>>;loading:readonly string[]}){
  return <details className="border-y border-border py-3"><summary className="cursor-pointer font-semibold">OpenStreetMap reference layers</summary><p className="my-2 text-xs text-muted-foreground">Reference geography only, underneath official records. No government status, ownership or master-plan classification is inferred from OSM.</p><div className="grid max-h-64 gap-2 overflow-auto sm:grid-cols-2">{OSM_REFERENCE_LAYERS.map(row=><div key={row.id} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 border-b border-border px-1 py-2 text-sm"><Checkbox aria-label={`OSM reference: ${row.label}`} checked={active.includes(row.id)} onCheckedChange={()=>onChange(toggleMapLayer(active,row.id))}/><span className="min-w-0 flex-1"><strong>{row.label}</strong><span className="block text-xs text-muted-foreground">Source: OpenStreetMap · reference geography</span>{row.caveat?<span className="block text-xs text-muted-foreground">{row.caveat}</span>:null}{loading.includes(row.id)?<span className="block text-xs">Loading…</span>:null}{errors[row.id]?<span className="block text-xs text-destructive">Reference unavailable: {errors[row.id]}</span>:null}</span><Button variant="ghost" size="sm" aria-label={`Show only OSM ${row.label}`} onClick={()=>onIsolate(row.id)}>Only</Button></div>)}</div></details>;
}