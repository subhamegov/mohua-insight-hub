import { useMemo, useState } from "react";
import { AGRA_OFFICIAL_MAP_LAYERS, AGRA_MAP_DEFAULTS } from "@/data/agra/mapLayerControls";
import { AGRA_ROADS } from "@/data/agra/roads";
import { AgraReferenceLayers, useAgraReferenceLayers } from "./AgraReferenceLayers";
import { AgraMasterPlanLayers } from "./AgraMasterPlanLayers";
import { AGRA_POI_ASSETS, AGRA_POI_LAYER_COUNTS } from "@/data/agra/poi";
import { AgraPoiLocations } from "./AgraPoiLocations";
import { Breadcrumbs } from "./Breadcrumbs";
import { PageHeader, Panel } from "./Primitives";
import { Button } from "@/components/ui/button";
import {agraLandUseMapLayer} from "@/data/agra/landUseChoropleth";
import {AgraLandUseChoropleth} from "./AgraLandUseChoropleth";
import {AgraBeneficiaryDensity} from "./AgraBeneficiaryDensity";
import {beneficiaryDensityMapLayer} from "@/data/agra/beneficiaryDensity";
import {AGRA_BENEFICIARY_DENSITY} from "@/data/agra/beneficiaryDensitySource";

export function AgraCityMap(){
  const [layer,setLayer]=useState("none");
  const [planLayers,setPlanLayers]=useState<string[]>([...AGRA_MAP_DEFAULTS]);
  const [roadBand,setRoadBand]=useState("all");
  const [references,setReferences]=useState<string[]>([]);
  const [density,setDensity]=useState(false);
  const reference=useAgraReferenceLayers(references);
  const sourceLayers=useMemo(()=>AGRA_OFFICIAL_MAP_LAYERS.filter(row=>planLayers.includes(row.layer)).map(row=>row.layer==="Proposed_Land_Use_2031_V9"?agraLandUseMapLayer():({layer:row.layer==="Road_4"&&roadBand!=="all"?`${row.layer} · ${roadBand} (${AGRA_ROADS.filter(r=>r.width_band===roadBand).length} source records)`:row.layer,crs:row.crs,features:[],geometry_pending:true})),[planLayers,roadBand]);
  const [selected,setSelected]=useState<string|null>(null);
  const mappedLayers=useMemo(()=>{const aggregate=density?beneficiaryDensityMapLayer(AGRA_BENEFICIARY_DENSITY):null;return aggregate?[...sourceLayers,aggregate]:sourceLayers;},[sourceLayers,density]);
  const active=AGRA_POI_ASSETS.find(a=>a.asset_id===selected);
  return <div className="min-w-0 space-y-4"><Breadcrumbs trail={[{label:"City Map"}]}/><PageHeader title="Agra City Map" subtitle="Agra Development Authority master-plan records and government assets, with OpenStreetMap reference geography underneath."/>
    <div className="flex flex-wrap items-center gap-2 text-sm"><label htmlFor="agra-map-layer">Asset layer</label><select id="agra-map-layer" value={layer} onChange={e=>{setLayer(e.target.value);setSelected(null);}} className="max-w-full rounded-sm border border-input bg-background p-2"><option value="none">Assets hidden</option><option value="all">All layers (417)</option>{AGRA_POI_LAYER_COUNTS.map(l=><option key={l.layer} value={l.layer}>{l.layer} ({l.rows})</option>)}</select><Button size="sm" variant="outline" onClick={()=>{setPlanLayers([...AGRA_MAP_DEFAULTS]);setReferences([]);setLayer("none");setRoadBand("all");setSelected(null);setDensity(false);}}>Reset map layers</Button></div>
    <AgraMasterPlanLayers selected={planLayers} onChange={setPlanLayers} onIsolate={ids=>{setPlanLayers(ids);setReferences([]);setLayer("none");setSelected(null);setDensity(false);}} roadBand={roadBand} onRoadBand={setRoadBand}/>
    <AgraBeneficiaryDensity active={density} onChange={setDensity} onIsolate={()=>{setDensity(true);setPlanLayers([]);setReferences([]);setLayer("none");setSelected(null);}}/>
    <AgraReferenceLayers active={references} onChange={setReferences} onIsolate={id=>{setReferences([id]);setPlanLayers([]);setLayer("none");setSelected(null);setDensity(false);}} errors={reference.errors} loading={reference.loading}/>
    <AgraPoiLocations layer={layer} selected={selected} onSelect={setSelected} sourceLayers={mappedLayers} referenceFeatures={reference.features}/>
    {planLayers.includes("Proposed_Land_Use_2031_V9")?<AgraLandUseChoropleth selected={selected} onSelect={setSelected}/>:null}
    {active?<Panel title={active.name_en??active.name_hi??"Unnamed in source"} right={<Button variant="outline" size="sm" onClick={()=>setSelected(null)}>Close record</Button>}><p className="text-sm">{active.asset_type} · {active.located?"Mappable":"Not mapped"}</p><p className="mt-2 text-xs text-muted-foreground">{active.source_id} · accessed {active.accessed_date} · {active.raw_attributes.source_file} · row {active.raw_attributes.source_row}</p><details className="mt-3"><summary className="cursor-pointer text-sm">Full source record and provenance</summary><pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(active,null,2)}</pre></details></Panel>:null}
  </div>;
}