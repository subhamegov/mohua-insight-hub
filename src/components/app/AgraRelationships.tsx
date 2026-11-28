import { useState } from "react";
import { AGRA_RELATIONSHIPS, AGRA_RELATIONSHIP_RECORDS, AGRA_RELATIONSHIP_GAPS, type AgraRelationship } from "@/data/agra/relationships";
import { PageHeader, MetricCard, Field } from "./Primitives";
import { DataTable, type Column } from "./DataTable";
import { Button } from "@/components/ui/button";

export function AgraRelationships() {
  const [selected,setSelected]=useState<AgraRelationship|null>(null);
  const [status,setStatus]=useState("all");
  const rows=AGRA_RELATIONSHIPS.filter(r=>status==="all"||r.status===status);
  const columns:Column<AgraRelationship>[]=[
    {key:"relationship",header:"Relationship",value:r=>r.relationship_id,render:r=><Button variant="link" className="h-auto whitespace-normal p-0 text-left" onClick={()=>setSelected(r)}>{r.relationship_id}</Button>},
    {key:"from",header:"From",value:r=>r.from_label},
    {key:"to",header:"To",value:r=>r.to_label},
    {key:"confidence",header:"Confidence / status",value:r=>`${r.confidence} · ${r.status}`,render:r=><span className={r.status==="asserted"?"text-foreground":"text-warning"}>{r.status==="asserted"?"High · asserted":"Low · unverified candidate"}</span>},
    {key:"basis",header:"Basis",value:r=>r.basis,className:"min-w-64"},
  ];
  return <div className="min-w-0 space-y-5">
    <PageHeader title="Agra cross-mission relationships" subtitle="Same-local-body links are supported by LGD. Station-name candidates remain unverified." note="DERIVED · government records · source dates retained in evidence"/>
    <div className="grid gap-3 sm:grid-cols-3"><MetricCard label="Asserted local-body links" value={2} hint="LGD 249062 and 277255; not project–loan pairs"/><MetricCard label="Unverified station candidates" value={25} hint="14 exact names · 11 explicit spelling candidates"/><MetricCard label="Project–polygon links asserted" value={0} hint="Geometry unavailable; not evaluated"/></div>
    <section aria-labelledby="agra-lgd-link" className="border-y border-border py-4">
      <h2 id="agra-lgd-link" className="font-semibold">LGD 249062 · same local body · high confidence</h2>
      <p className="mt-2 text-sm">21 PMAY-U housing rows and three PM-SVANidhi loan-term rows explicitly identify the same local body. This does not connect individual households to vendors or imply a project funds a loan.</p>
      <p className="mt-2 text-sm text-muted-foreground">The Cantonment Board also has a supported shared-code link: LGD 277255, two housing rows and three loan-term rows. Delhi state-label conflicts for 249062 remain in source evidence.</p>
      <Button variant="link" className="mt-2 h-auto p-0" onClick={()=>setSelected(AGRA_RELATIONSHIPS.find(r=>r.relationship_id==="REL-AGRA-LGD-249062")??null)}>Inspect LGD 249062 evidence</Button>
    </section>
    <div className="flex flex-wrap items-center gap-2 text-sm"><label htmlFor="agra-relationship-status">Relationship status</label><select id="agra-relationship-status" className="max-w-full rounded-sm border border-input bg-background p-2" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All (27)</option><option value="asserted">Asserted (2)</option><option value="unverified_candidate">Unverified candidates (25)</option></select></div>
    <DataTable rows={rows} columns={columns} getRowKey={r=>r.relationship_id} searchPlaceholder="Search relationship, record ID or source name" searchValues={r=>[...r.from_record_ids,...r.to_record_ids,r.confirming_identifier]} pageSize={30}/>
    {selected?<section aria-label="Relationship evidence" className="min-w-0 border-y border-border py-4">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="break-all font-semibold">{selected.relationship_id}</h2><Button size="sm" variant="outline" onClick={()=>setSelected(null)}>Close relationship</Button></div>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Confidence" value={selected.confidence}/><Field label="Status" value={selected.status.replaceAll("_"," ")}/><Field label="From" value={selected.from_label}/><Field label="To" value={selected.to_label}/><Field label="Basis" value={selected.basis}/><Field label="Identifier that confirms it" value={selected.confirming_identifier}/></dl>
      <p className="mt-3 text-sm text-muted-foreground">{selected.limitations}</p>
      <p className="mt-3 break-words text-xs text-muted-foreground">Sources: {selected.source_ids.join(" · ")}<br/>Derived from: {selected.derived_from}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{[{label:"From source records",ids:selected.from_record_ids},{label:"To source records",ids:selected.to_record_ids}].map(group=><div key={group.label}><h3 className="text-sm font-semibold">{group.label} ({group.ids.length})</h3><div className="mt-2 max-h-80 overflow-y-auto">{group.ids.map(id=>{const evidence=AGRA_RELATIONSHIP_RECORDS.get(id);return <details key={id} className="border-b border-border py-2"><summary className="cursor-pointer break-words text-sm">{evidence?.label??id}<span className="block break-all text-xs text-muted-foreground">{id}</span></summary><pre className="mt-2 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(evidence?.record??null,null,2)}</pre></details>;})}</div></div>)}</div>
    </section>:null}
    <section className="space-y-4 border-t border-border pt-4"><h2 className="font-semibold">Relationships not established</h2>{AGRA_RELATIONSHIP_GAPS.map(gap=><div key={gap.title}><h3 className="text-sm font-semibold">{gap.title}</h3><p className="mt-1 text-sm text-warning">{gap.status}</p><p className="mt-1 text-sm text-muted-foreground">{gap.basis}</p><p className="mt-1 text-sm"><strong>Confirmation needed:</strong> {gap.required}</p></div>)}</section>
  </div>;
}