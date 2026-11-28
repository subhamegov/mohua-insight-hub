import { lazy, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AGRA_POI_ASSETS, AGRA_POI_LAYER_COUNTS, type AgraPoiAsset } from "@/data/agra/poi";
import { agraSourceById } from "@/data/agra/sourceRegistry";
import { ClientOnly } from "@/components/map/ClientOnly";
import { downloadCsv, toCsv } from "@/lib/exportData";
import { text } from "@/lib/format";
import { Breadcrumbs } from "./Breadcrumbs";
import { DataTable, type Column } from "./DataTable";
import { PageHeader, Panel } from "./Primitives";

const PointMap = lazy(() => import("@/components/map/PointMap"));
const centre: [number, number] = [27.1767,78.0081];
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));

export function AgraPoiAssets() {
  const [layer,setLayer]=useState("all");
  const [selected,setSelected]=useState<string|null>(null);
  const source=agraSourceById("SRC-AGRA-POI");
  const rows=useMemo(()=>AGRA_POI_ASSETS.filter((a)=>layer==="all" || a.asset_type===layer),[layer]);
  const points=useMemo(()=>rows.flatMap((a)=>a.coordinate ? [{id:a.asset_id,name:escapeHtml(a.name_en ?? a.name_hi ?? "Unnamed in source"),sub:escapeHtml(`${a.name_hi ?? ""} · ${a.asset_type}`),lat:Number(a.coordinate.latitude),lon:Number(a.coordinate.longitude),verified:true,positionLabel:"Source POI position: not independently surveyed"}] : []),[rows]);
  const active=AGRA_POI_ASSETS.find((a)=>a.asset_id===selected);
  const columns: Column<AgraPoiAsset>[] = [
    {key:"name",header:"Asset / English",value:(a)=>a.name_en,render:(a)=><Button variant="link" className="h-auto max-w-full whitespace-normal p-0 text-left" onClick={()=>setSelected(a.asset_id)}>{text(a.name_en)}</Button>},
    {key:"hindi",header:"Hindi name",value:(a)=>a.name_hi,render:(a)=><span lang="hi">{text(a.name_hi)}</span>},
    {key:"type",header:"Asset type",value:(a)=>a.asset_type},
    {key:"located",header:"Location",value:(a)=>a.located?"Located":"Unlocated",render:(a)=><span>{a.located?"Located":"Unlocated"}<span className="block text-xs text-muted-foreground">{a.geo_status}</span></span>},
    {key:"latitude",header:"Latitude (source precision)",value:(a)=>a.coordinate?.latitude ?? null,render:(a)=><span className="num">{text(a.coordinate?.latitude ?? null)}</span>},
    {key:"longitude",header:"Longitude (source precision)",value:(a)=>a.coordinate?.longitude ?? null,render:(a)=><span className="num">{text(a.coordinate?.longitude ?? null)}</span>},
    {key:"owner",header:"Owner",value:(a)=>a.owner,render:()=>"Not available"},
    {key:"operator",header:"Operator agency",value:(a)=>a.operator_agency,render:()=>"Not available"},
  ];
  return <div className="min-w-0 space-y-4">
    <Breadcrumbs trail={[{label:"Assets"}]} />
    <PageHeader title="Agra: asset layer" subtitle="417 point-of-interest records across 19 layers. 348 located, 69 unlocated." note="Government records · VERIFIED · Public government data" />
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline" size="sm"><Link to="/" search={{city:"CITY-AGRA"} as never}>Return to Agra overview</Link></Button>
      <Button variant="outline" size="sm" onClick={()=>downloadCsv("agra-poi-assets.csv",toCsv(["asset_id","source_file","source_row","layer","name_en","name_hi","latitude_source","longitude_source","geo_status","located","map_latitude","map_longitude","owner","operator_agency","source_id","accessed_date"],rows.map((a)=>[a.asset_id,a.raw_attributes.source_file,a.raw_attributes.source_row,a.asset_type,a.name_en,a.name_hi,a.raw_attributes.latitude,a.raw_attributes.longitude,a.geo_status,a.located,a.coordinate?.latitude ?? null,a.coordinate?.longitude ?? null,a.owner,a.operator_agency,a.source_id,a.accessed_date])))}><Download className="h-4 w-4" />Export source rows</Button>
    </div>
    <p className="break-words text-xs text-muted-foreground">Source: {source?.title} · {source?.source_id} · Accessed {source?.accessed_date} · Publication and observation dates: Not available · Public URL: {text(source?.url ?? null)}</p>
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor="agra-asset-layer">Asset layer</label>
      <select id="agra-asset-layer" className="max-w-full rounded-sm border border-input bg-background p-2 text-foreground" value={layer} onChange={(e)=>{setLayer(e.target.value);setSelected(null);}}>
        <option value="all">All layers (417)</option>
        {AGRA_POI_LAYER_COUNTS.map((l)=><option key={l.layer} value={l.layer}>{l.layer} ({l.rows})</option>)}
      </select>
    </div>
    <Panel title="Asset locations" description={`${points.length} source locations plotted, ${rows.length-points.length} records without a usable location.`}>
      <div className="h-80 w-full"><ClientOnly fallback={<p className="text-sm text-muted-foreground">Loading map…</p>}><PointMap points={points} centre={centre} zoom={12} selectedId={selected} onSelect={setSelected} /></ClientOnly></div>
      <p className="mt-3 text-xs text-muted-foreground">Positions are supplied POI coordinates, not independently surveyed by this application. All 68 monuments and Sapphire Hospital remain unlocated. No unlocated record is plotted at 0,0. Ownership, operation and service delivery are not established by a point.</p>
    </Panel>
    {active ? <Panel title={active.name_en ?? "Unnamed in source"} right={<Button variant="outline" size="sm" onClick={()=>setSelected(null)}>Close record</Button>}>
      <p lang="hi" className="text-sm">{text(active.name_hi)}</p>
      <p className="mt-2 text-sm">{active.asset_type} · {active.located?"Located":"Unlocated"} · {active.geo_status}</p>
      <p className="mt-2 text-xs">Source: {active.source_id} · Accessed {active.accessed_date} · Source file: {active.raw_attributes.source_file} · Row {active.raw_attributes.source_row}</p>
      <details className="mt-3"><summary className="cursor-pointer text-sm">Full source record and provenance</summary><pre className="mt-2 max-w-full overflow-x-auto bg-muted p-3 text-xs">{JSON.stringify(active,null,2)}</pre></details>
    </Panel>:null}
    <Panel title="Asset register" description={`${rows.length} records in selected layers, including unlocated records.`}>
      <DataTable rows={[...rows]} columns={columns} getRowKey={(a)=>a.asset_id} searchPlaceholder="Search English or Hindi name, type or source file" searchValues={(a)=>[a.raw_attributes.source_file]} filters={[{key:"located",label:"Location",options:["Located","Unlocated"],match:(a,s)=>(a.located?"Located":"Unlocated")===s}]} />
    </Panel>
    <details><summary className="cursor-pointer text-sm font-medium">Layer counts and location checks</summary>
      <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left"><th className="p-2">Layer</th><th className="p-2">Rows</th><th className="p-2">Mappable</th></tr></thead><tbody>{AGRA_POI_LAYER_COUNTS.map((l)=><tr key={l.layer} className="border-b border-border"><td className="p-2">{l.layer}</td><td className="num p-2">{l.rows}</td><td className="num p-2">{l.mappable}</td></tr>)}</tbody></table></div>
    </details>
  </div>;
}