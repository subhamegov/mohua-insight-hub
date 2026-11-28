import {useState} from "react";
import {AGRA_ROADS,AGRA_ROAD_SUMMARY,AGRA_ROAD_NOTES,ROAD_WIDTH_BANDS,type AgraRoad} from "@/data/agra/roads";
import {Button} from "@/components/ui/button";
import {DataTable,type Column} from "./DataTable";
import {Panel} from "./Primitives";
import {text} from "@/lib/format";

export function AgraRoads(){
  const [active,setActive]=useState<AgraRoad|null>(null);
  const columns:Column<AgraRoad>[]=[
    {key:"id",header:"Segment",value:r=>r.source_feature_id,render:r=><Button variant="link" className="h-auto p-0" onClick={()=>setActive(r)}>Segment {r.source_feature_id}</Button>},
    {key:"type",header:"Type",value:r=>r.type},
    {key:"row",header:"Right-of-way (raw)",value:r=>r.right_of_way},
    {key:"band",header:"ROW band (derived)",value:r=>r.width_band},
    {key:"width",header:"Width (source field)",value:r=>r.width_source},
    {key:"length",header:"Length (unit not stated)",value:r=>r.length_source},
    {key:"label",header:"Label",value:r=>r.label,render:r=>text(r.label)},
    {key:"vintage",header:"Plan vintage (derived)",value:r=>r.plan_vintage,render:r=>text(r.plan_vintage)},
    {key:"remarks",header:"Remarks (raw)",value:r=>r.remarks},
  ];
  return <section id="agra-roads" className="min-w-0 space-y-4 scroll-mt-20" aria-labelledby="agra-roads-title">
    <h2 id="agra-roads-title" className="text-lg font-semibold">Agra: master-plan roads</h2>
    <p className="text-sm">487 road segments. Planning attributes only, geometry pending. A proposed road is not evidence of a built or operational road.</p>
    <Panel title="Recorded length: unit not stated">
      <p className="num break-words text-lg font-semibold">{AGRA_ROAD_SUMMARY.total_length_source_sum} (unit not stated)</p>
      <p className="mt-2 text-xs text-muted-foreground">Exact sum of supplied Length strings. The prompt describes the sum as 524,935. No metres, kilometres or other unit is assigned.</p>
    </Panel>
    <Panel title="Source checks and interpretation">
      <ul className="list-disc space-y-2 pl-4 text-sm">{AGRA_ROAD_NOTES.map(note=><li key={note}>{note}</li>)}</ul>
    </Panel>
    <Panel title="Road segment register" description="Filter by derived ROW band and plan vintage. Original ROW and Remarks remain visible.">
      <DataTable rows={AGRA_ROADS} columns={columns} getRowKey={r=>r.id} searchPlaceholder="Search segment, ROW, label or remarks" filters={[
        {key:"band",label:"Right-of-way band",options:ROAD_WIDTH_BANDS,match:(r,s)=>r.width_band===s},
        {key:"vintage",label:"Plan vintage",options:["2021 existing","2021 proposed carry-over","2031 proposed"],match:(r,s)=>r.plan_vintage===s},
      ]}/>
    </Panel>
    {active?<Panel title={`Road segment ${active.source_feature_id}`} right={<Button size="sm" variant="outline" onClick={()=>setActive(null)}>Close record</Button>}>
      <p className="text-sm">{active.vintage_basis}</p>
      <p className="mt-2 text-xs">Source: {active.source_id} · Accessed {active.accessed_date} · Length unit: unit not stated</p>
      <details className="mt-3"><summary className="cursor-pointer text-sm">Full source attributes and provenance</summary><pre className="mt-2 max-w-full overflow-x-auto bg-muted p-3 text-xs">{JSON.stringify(active,null,2)}</pre></details>
    </Panel>:null}
    <p className="break-words text-xs text-muted-foreground">Government records · VERIFIED · Public government data · Source: Agra Master Plan 2031 package (SRC-AGRA-MASTERPLAN-2031) · masterplan-roads.tsv · Accessed 2026-11-24. Publication date, observation date, public URL and per-record CRS: Not available. Source polyline geometry has not been converted. No coordinates are invented.</p>
  </section>;
}