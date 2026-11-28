import {lazy,useState} from "react";
import {ClientOnly} from "@/components/map/ClientOnly";
import {AGRA_MRTS_STATIONS,AGRA_MASTERPLAN_STATIONS,AGRA_STATION_MATCHES,AGRA_TRANSPORT_ISSUES} from "@/data/agra/transport";
import {Button} from "@/components/ui/button";
import {DataTable,type Column} from "./DataTable";
import {Panel} from "./Primitives";
const PointMap=lazy(()=>import("@/components/map/PointMap"));
const centre:[number,number]=[27.1767,78.0081];
type Station=typeof AGRA_MRTS_STATIONS[number];
const columns:Column<Station>[]=[
  {key:"name",header:"MRTS station",value:s=>s.name},
  {key:"corridor",header:"Corridor",value:s=>s.corridor},
  {key:"structure",header:"Structure",value:s=>s.structure},
  {key:"lat",header:"Decimal latitude",value:s=>s.latitude_decimal_source},
  {key:"lon",header:"Decimal longitude",value:s=>s.longitude_decimal_source},
  {key:"dms",header:"Original DMS",value:()=>null,render:()=>"Original DMS coordinates are not available."},
  {key:"match",header:"Name-link confidence",value:s=>AGRA_STATION_MATCHES.find(l=>l.sourceEntityId===s.id)?.match_confidence ?? null},
  {key:"candidate",header:"Master-plan candidate (not identity)",value:s=>{const link=AGRA_STATION_MATCHES.find(l=>l.sourceEntityId===s.id);return AGRA_MASTERPLAN_STATIONS.find(p=>p.id===link?.targetEntityId)?.name ?? null;}},
];

export function AgraTransport(){
  const [set,setSet]=useState<"mrts"|"plan">("mrts");
  const [selected,setSelected]=useState<string|null>(null);
  const active=[...AGRA_MRTS_STATIONS,...AGRA_MASTERPLAN_STATIONS].find(s=>s.id===selected);
  return <section id="agra-transport" className="min-w-0 space-y-4 scroll-mt-20" aria-labelledby="agra-transport-title">
    <h2 id="agra-transport-title" className="text-lg font-semibold">Agra: transport sources</h2>
    <p className="text-sm">28 MRTS records and 30 master-plan station features. These are separate source lists, not 58 distinct stations.</p>
    <Panel title="Reconciliation is not possible without a station identifier">
      <ul className="list-disc space-y-2 pl-4 text-sm">{AGRA_TRANSPORT_ISSUES.map(i=><li key={i}>{i}</li>)}</ul>
      <p className="mt-3 text-xs text-muted-foreground">Government records · MRTS: DERIVED from supplied decimal conversions · Master plan: VERIFIED source attributes · Sources: SRC-AGRA-MRTS-STATIONS and SRC-AGRA-MASTERPLAN-2031 · Accessed 2026-11-24. Publication and observation dates: Not available. No verified public URLs.</p>
    </Panel>
    <Panel title="MRTS source locations" description="28 supplied points. No route alignment, interchange, operating status or service frequency is inferred.">
      <div className="h-80"><ClientOnly><PointMap points={AGRA_MRTS_STATIONS.map(s=>({id:s.id,name:s.name,sub:s.corridor,lat:s.latitude,lon:s.longitude,verified:true,positionLabel:"Supplied decimal conversion: original DMS pending"}))} centre={centre} zoom={12} selectedId={selected} onSelect={setSelected}/></ClientOnly></div>
      <p className="mt-3 text-xs text-muted-foreground">Master-plan station geometry has not been converted. Those 30 records are not plotted or given MRTS coordinates.</p>
    </Panel>
    <div role="group" aria-label="Transport source" className="flex flex-wrap gap-2">
      <Button variant={set==="mrts"?"default":"outline"} aria-pressed={set==="mrts"} onClick={()=>setSet("mrts")}>MRTS stations (28)</Button>
      <Button variant={set==="plan"?"default":"outline"} aria-pressed={set==="plan"} onClick={()=>setSet("plan")}>Master-plan stations (30)</Button>
    </div>
    <Panel title={set==="mrts"?"MRTS station register":"Master-plan station register"}>
      {set==="mrts"?<DataTable rows={AGRA_MRTS_STATIONS} columns={[{key:"record",header:"Source record",value:s=>s.id,render:s=><Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={()=>setSelected(s.id)}>View source record</Button>},...columns]} getRowKey={s=>s.id} searchPlaceholder="Search station or corridor"/>:
      <DataTable rows={AGRA_MASTERPLAN_STATIONS} columns={[
        {key:"name",header:"Station name",value:s=>s.name,render:s=><Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={()=>setSelected(s.id)}>{s.name}</Button>},
        {key:"feature",header:"Source feature ID (not station ID)",value:s=>s.source_feature_id},
        {key:"geometry",header:"Geometry",value:()=>"Pending conversion"},
        {key:"links",header:"MRTS name candidates (not identities)",value:s=>AGRA_STATION_MATCHES.filter(l=>l.targetEntityId===s.id).map(l=>`${AGRA_MRTS_STATIONS.find(m=>m.id===l.sourceEntityId)?.name} (${l.match_confidence})`).join(" · ")||"unmatched"},
      ]} getRowKey={s=>s.id} searchPlaceholder="Search master-plan station"/>}
    </Panel>
    {active?<Panel title={active.name} right={<Button size="sm" variant="outline" onClick={()=>setSelected(null)}>Close record</Button>}><p className="text-xs">{active.source_id} · Accessed {active.accessed_date} · No government station identifier supplied</p><details className="mt-3"><summary className="cursor-pointer text-sm">Full source fields and name links</summary><pre className="mt-2 max-w-full overflow-x-auto bg-muted p-3 text-xs">{JSON.stringify({record:active,name_links:AGRA_STATION_MATCHES.filter(l=>l.sourceEntityId===active.id||l.targetEntityId===active.id)},null,2)}</pre></details></Panel>:null}
  </section>;
}