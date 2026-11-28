import { lazy, useMemo, useState } from "react";
import { AGRA_POI_ASSETS } from "@/data/agra/poi";
import { agraPoiMapData } from "@/data/agra/poiMap";
import { ClientOnly } from "@/components/map/ClientOnly";
import { Button } from "@/components/ui/button";
import type { SourceMapLayer } from "@/data/agra/reprojection";
import type { OsmFeature } from "@/lib/overpass";

const PointMap=lazy(()=>import("@/components/map/PointMap"));
const centre:[number,number]=[27.1767,78.0081];
const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]??c));

export function AgraPoiLocations({layer="all",selected=null,onSelect,sourceLayers=[],referenceFeatures=[]}:{layer?:string;selected?:string|null;onSelect:(id:string)=>void;sourceLayers?:readonly SourceMapLayer[];referenceFeatures?:readonly OsmFeature[]}){
  const all=useMemo(()=>agraPoiMapData(),[]);
  const [open,setOpen]=useState(all.unmapped.length>0);
  const visible=useMemo(()=>agraPoiMapData(AGRA_POI_ASSETS.filter(a=>layer==="all"||a.asset_type===layer)),[layer]);
  const points=useMemo(()=>visible.mappable.flatMap(a=>a.coordinate?[{id:a.asset_id,name:escapeHtml(a.name_en??a.name_hi??"Unnamed in source"),sub:escapeHtml(`${a.name_hi??""} · ${a.asset_type}`),lat:Number(a.coordinate.latitude),lon:Number(a.coordinate.longitude),verified:true,positionLabel:"Source POI position: not independently surveyed"}]:[]),[visible]);
  return <div className="min-w-0 space-y-3">
    <div aria-label="Map legend" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border pb-2 text-sm"><strong>{all.mappable.length} of {all.total} records mappable</strong><span className="text-muted-foreground">{all.unmapped.length} records not mapped</span>{layer==="none"?<span className="text-muted-foreground">Asset markers hidden</span>:layer!=="all"?<span className="text-muted-foreground">Selected layer: {visible.mappable.length} of {visible.total} mappable</span>:null}</div>
    <div className={`grid min-w-0 items-start gap-4 ${open?"lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]":""}`}>
      <div className="min-w-0"><div className="h-96 w-full overflow-hidden rounded-sm border border-border"><ClientOnly fallback={<p className="p-3 text-sm text-muted-foreground">Loading map…</p>}><PointMap points={points} centre={centre} zoom={12} selectedId={selected} onSelect={onSelect} sourceLayers={sourceLayers} referenceFeatures={referenceFeatures}/></ClientOnly></div><p className="mt-2 text-xs text-muted-foreground">Supplied POI positions are not independently surveyed. A point does not establish ownership, operation or service delivery. No unlocated record is plotted at 0,0.</p></div>
      <aside aria-label="Unmapped Agra records" className="min-w-0 border-l-2 border-border pl-3"><h2><Button variant="ghost" className="h-auto w-full justify-between whitespace-normal px-0 py-2 text-left" aria-expanded={open} aria-controls="agra-unmapped-records" onClick={()=>setOpen(v=>!v)}><span className="font-semibold">Unmapped records ({all.unmapped.length})</span><span aria-hidden="true">{open?"−":"+"}</span></Button></h2>
      {open?<div id="agra-unmapped-records"><p className="mb-3 text-xs text-muted-foreground">Present in the register; source location is missing or unusable. All unmapped records stay listed, regardless of the selected map layer.</p><div className="max-h-96 space-y-4 overflow-y-auto pr-2">{all.groups.map(group=><section key={group.type}><h3 className="border-b border-border pb-1 text-sm font-semibold">{group.type} ({group.records.length})</h3><ul className="divide-y divide-border">{group.records.map(({asset,reason})=><li key={asset.asset_id} className="py-2"><Button variant="link" className="h-auto max-w-full whitespace-normal p-0 text-left text-sm" onClick={()=>onSelect(asset.asset_id)}>{asset.name_en??asset.name_hi??"Unnamed in source"}</Button>{asset.name_hi?<p lang="hi" className="mt-1 break-words text-xs text-muted-foreground">{asset.name_hi}</p>:null}<p className="mt-1 text-xs text-destructive">{reason}</p><p className="mt-1 break-words text-xs text-muted-foreground">Source: {asset.raw_attributes.source_file} · row {asset.raw_attributes.source_row}</p></li>)}</ul></section>)}</div></div>:null}</aside>
    </div>
  </div>;
}