import {useState} from "react";
import {AGRA_LAND_USE,AGRA_LAND_USE_SUMMARY,AGRA_PLAN_BOUNDARY_AREA} from "@/data/agra/landUse";
import {AGRA_LAND_USE_LEGEND,LAND_USE_STYLES,landUseParent} from "@/data/agra/landUseChoropleth";
import {landUseFigure,boundaryAreaFigure} from "@/data/agra/figureProvenance";
import {AgraFigure} from "./AgraFigure";
import {Button} from "@/components/ui/button";
import {DataTable} from "./DataTable";
import {Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription} from "@/components/ui/sheet";

export function AgraLandUseChoropleth({selected,onSelect}:{selected:string|null;onSelect:(id:string|null)=>void}){
 const [sourceClass,setSourceClass]=useState("all");
 const active=AGRA_LAND_USE.records.find(r=>r.id===selected);
 const records=AGRA_LAND_USE.records.filter(r=>sourceClass==="all"||r.operative_class===sourceClass);
 return <section aria-label="Land-use choropleth" className="min-w-0 space-y-4 border-y border-border py-4">
  <h2 className="text-lg font-semibold">Land use 2031</h2>
  <p className="text-sm">Government source: Agra Development Authority master plan package · 7,437 polygon records · 41 source classes · 10 display groups</p>
  <div className="grid gap-3 sm:grid-cols-2"><div><p className="field-label">Land-use area</p><AgraFigure label="Land-use total" provenance={()=>landUseFigure("area")}>{Number(AGRA_LAND_USE_SUMMARY.total_area_ha).toLocaleString("en-GB",{maximumFractionDigits:1,minimumFractionDigits:1})} hectares</AgraFigure></div><div><p className="field-label">Boundary layer Area — separate source units</p><AgraFigure label="Boundary layer Area" provenance={boundaryAreaFigure}>{Number(AGRA_PLAN_BOUNDARY_AREA).toFixed(2)} source units</AgraFigure></div></div>
  <p className="text-xs text-muted-foreground">Boundary units are not stated. No conversion or reconciliation with hectares. Rounded display only; exact source figures remain in provenance.</p>
  {AGRA_LAND_USE.geometry_pending?<p role="status" className="text-sm text-destructive">Land-use polygons not plotted: source geometry is not available. The 7,437 attribute records remain accessible below.</p>:null}
  <p className="text-xs text-muted-foreground">PLU_2031_9 is unconfirmed as the authoritative column. Parent groups are derived display groupings, not official recoding. Dayalbag Area, Tourism and River Front Development remain Undefined pending classification confirmation.</p>
  <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(260px,360px)_minmax(0,1fr)]">
   <div><h3 className="mb-2 text-sm font-semibold">Legend — source classes by area</h3><ol aria-label="Land-use area legend" className="max-h-96 overflow-y-auto divide-y divide-border">{AGRA_LAND_USE_LEGEND.map(c=><li key={c.class}><Button variant="ghost" onClick={()=>setSourceClass(c.class)} className="h-auto w-full justify-start gap-3 whitespace-normal px-1 py-2 text-left"><span aria-hidden="true" className={`h-5 w-5 shrink-0 border border-foreground ${LAND_USE_STYLES[c.parent].swatch}`}/><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{c.class}</span><span className="block text-xs text-muted-foreground">{c.parent} · {c.polygons.toLocaleString("en-GB")} polygons</span></span><span className="num shrink-0 text-xs">{Number(c.area_ha).toLocaleString("en-GB",{maximumFractionDigits:0})} ha</span></Button></li>)}</ol></div>
   <div className="min-w-0"><label className="mb-3 flex flex-col gap-1 text-sm">Full source class<select aria-label="Full land-use class" value={sourceClass} onChange={e=>setSourceClass(e.target.value)} className="min-w-0 max-w-full rounded-sm border border-input bg-background p-2"><option value="all">All 41 classes</option>{AGRA_LAND_USE_LEGEND.map(c=><option key={c.class}>{c.class}</option>)}</select></label>
   <DataTable key={sourceClass} rows={records} getRowKey={r=>r.id} pageSize={10} searchPlaceholder="Search land-use records" columns={[{key:"id",header:"Feature",value:r=>r.source_feature_id,render:r=><Button variant="link" className="h-auto p-0" onClick={()=>onSelect(r.id)}>Feature {r.source_feature_id}</Button>},{key:"class",header:"Full source class",value:r=>r.operative_class},{key:"parent",header:"Parent fill",value:r=>landUseParent(r.operative_class)},{key:"area",header:"Hectares",value:r=>r.area_ha}]}/></div>
  </div>
  <Sheet open={Boolean(active)} onOpenChange={open=>{if(!open)onSelect(null);}}><SheetContent className="w-full overflow-y-auto"><SheetHeader><SheetTitle>Land-use feature {active?.source_feature_id}</SheetTitle><SheetDescription>Agra Development Authority master plan package</SheetDescription></SheetHeader>{active?<div className="mt-5 space-y-3"><p className="text-sm font-semibold">{active.operative_class??"Not available"}</p><p className="text-sm">Parent fill: {landUseParent(active.operative_class)}</p><p className="num text-sm">{active.area_ha_source??"Not available"} hectares</p><p className="text-xs text-muted-foreground">VERIFIED source row · Government records · Accessed {active.accessed_date} · Observation date: Not available · PLU_2031_9 unconfirmed. Parent grouping: DERIVED.</p><details><summary className="cursor-pointer text-sm">Full source fields and IDs</summary><pre className="mt-2 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(active,null,2)}</pre></details></div>:null}</SheetContent></Sheet>
 </section>;
}