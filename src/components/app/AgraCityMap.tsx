import { useMemo, useState } from "react";
import { AGRA_MASTERPLAN_LAYERS } from "@/data/agra/masterPlanCrs";
import { AgraMasterPlanLayers } from "./AgraMasterPlanLayers";
import { AGRA_POI_ASSETS, AGRA_POI_LAYER_COUNTS } from "@/data/agra/poi";
import { AgraPoiLocations } from "./AgraPoiLocations";
import { Breadcrumbs } from "./Breadcrumbs";
import { PageHeader, Panel } from "./Primitives";
import { Button } from "@/components/ui/button";

export function AgraCityMap(){
  const [layer,setLayer]=useState("all");
  const [planLayers,setPlanLayers]=useState<string[]>(["Proposed_Land_Use_2031_V9", "Buffer_Tajmahal", "Buffer_Yamuna"]);
  const sourceLayers=useMemo(()=>AGRA_MASTERPLAN_LAYERS.filter(row=>planLayers.includes(row.layer)).map(row=>({layer:row.layer,crs:row.crs,features:[],geometry_pending:true})),[planLayers]);
  const [selected,setSelected]=useState<string|null>(null);
  const active=AGRA_POI_ASSETS.find(a=>a.asset_id===selected);
  return <div className="min-w-0 space-y-4"><Breadcrumbs trail={[{label:"City Map"}]}/><PageHeader title="Agra City Map" subtitle="Government point-of-interest records. Missing or unusable locations remain visible beside the map."/>
    <div className="flex flex-wrap items-center gap-2 text-sm"><label htmlFor="agra-map-layer">Asset layer</label><select id="agra-map-layer" value={layer} onChange={e=>{setLayer(e.target.value);setSelected(null);}} className="max-w-full rounded-sm border border-input bg-background p-2"><option value="all">All layers (417)</option>{AGRA_POI_LAYER_COUNTS.map(l=><option key={l.layer} value={l.layer}>{l.layer} ({l.rows})</option>)}</select></div>
    <AgraMasterPlanLayers selected={planLayers} onChange={setPlanLayers}/>
    <AgraPoiLocations layer={layer} selected={selected} onSelect={setSelected} sourceLayers={sourceLayers}/>
    {active?<Panel title={active.name_en??active.name_hi??"Unnamed in source"} right={<Button variant="outline" size="sm" onClick={()=>setSelected(null)}>Close record</Button>}><p className="text-sm">{active.asset_type} · {active.located?"Mappable":"Not mapped"}</p><p className="mt-2 text-xs text-muted-foreground">{active.source_id} · accessed {active.accessed_date} · {active.raw_attributes.source_file} · row {active.raw_attributes.source_row}</p><details className="mt-3"><summary className="cursor-pointer text-sm">Full source record and provenance</summary><pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(active,null,2)}</pre></details></Panel>:null}
  </div>;
}