import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AGRA_DECISION_SIGNALS, AGRA_SIGNAL_EVIDENCE } from "@/data/agra/signals";
import { agraSourceById } from "@/data/agra/sourceRegistry";
import { PageHeader, Panel, Field } from "./Primitives";
import { Breadcrumbs } from "./Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Unavailable } from "./Unavailable";

export function AgraSignalsIndex(){
  const [query,setQuery]=useState("");
  const rows=AGRA_DECISION_SIGNALS.filter(s=>`${s.signal_id} ${s.title} ${s.observed_condition} ${s.decision_bearing}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="space-y-5">
    <Breadcrumbs trail={[{label:"Decision signals"}]} />
    <PageHeader title="Agra: what requires attention, and why" subtitle="Six derived checks against loaded government records. Source figures remain unchanged; supplied claims not established by the extracts are identified." />
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{[["Signals",6],["Requiring validation",6],["Synthetic signals",0]].map(([label,value])=><div key={label} className="rounded-sm border border-border p-3"><p className="field-label">{label}</p><p className="num mt-1 text-lg font-semibold">{value}</p></div>)}</div>
    <Panel title="Signals"><div className="mb-3 flex flex-wrap items-center gap-3"><input aria-label="Search decision signals" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search signal, condition or decision" className="w-full max-w-sm rounded-sm border border-border bg-background px-2 py-1.5 text-sm"/><span className="text-sm text-muted-foreground">{rows.length} shown</span></div>
    <ul className="space-y-3">{rows.map(s=><li key={s.signal_id} className="rounded-sm border border-border p-3"><div className="flex flex-wrap items-baseline justify-between gap-2"><Link to="/signals/$signalId" params={{signalId:s.signal_id}} className="text-sm font-semibold underline underline-offset-2">{s.signal_id}: {String(s.title)}</Link><span className="text-sm text-muted-foreground">DERIVED · government records</span></div><p className="mt-2 text-sm font-medium">{s.observed_condition}</p><p className="mt-2 text-sm text-muted-foreground"><strong>Decision:</strong> {s.decision_bearing}</p><p className="mt-2 text-sm text-muted-foreground"><strong>Validation:</strong> {s.validation_needed}</p><p className="mt-2 text-xs text-muted-foreground">{s.supporting_records.length.toLocaleString("en-IN")} affected records · all named records resolve · population not estimated</p></li>)}</ul>
    {rows.length===0?<p className="text-sm text-muted-foreground">No signal matches this filter.</p>:null}</Panel>
  </div>;
}

export function AgraSignalDetail({signalId}:{signalId:string}){
  const [query,setQuery]=useState("");
  const [page,setPage]=useState(0);
  const s=AGRA_DECISION_SIGNALS.find(s=>s.signal_id===signalId);
  if(!s)return <Unavailable title="This signal is not in Agra’s records" detail="Signal identifiers are never matched across cities." backTo="/signals" backLabel="decision signals"/>;
  const rows=s.supporting_records.map(r=>AGRA_SIGNAL_EVIDENCE.get(r.id)).filter(r=>r!==undefined).filter(r=>`${r.id} ${r.label}`.toLowerCase().includes(query.toLowerCase()));
  const lastPage=Math.max(0,Math.ceil(rows.length/25)-1);
  const currentPage=Math.min(page,lastPage);
  return <div className="space-y-5"><Breadcrumbs trail={[{label:"Decision signals",to:"/signals"},{label:s.signal_id}]}/><PageHeader title={String(s.title)} subtitle={`${s.signal_id} · Agra · DERIVED from government records, not a synthetic signal or a live alert.`}/>
  <Panel title="Observed condition and what it may mean"><div className="space-y-3"><Field label="Observed" value={s.observed_condition}/><Field label="Decision it bears on" value={s.decision_bearing}/><Field label="Validation that would settle it" value={s.validation_needed}/><Field label="Potentially affected population" value="Not estimated"/></div></Panel>
  <Panel title="Missing information and evidence limits"><ul className="space-y-2 text-sm">{s.evidence_limits.map(l=><li key={l}>{l}</li>)}</ul></Panel>
  <Panel title="Supporting evidence" description="Application record IDs identify source rows, not new government identifiers. Expand a named record to inspect its unchanged attributes.">
    <div className="mb-3 flex flex-wrap items-center gap-3"><input aria-label="Search supporting records" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Search record ID or source name" className="w-full max-w-sm rounded-sm border border-border bg-background px-2 py-1.5 text-sm"/><span className="text-sm text-muted-foreground">{rows.length.toLocaleString("en-IN")} records</span></div>
    <ul className="space-y-2">{rows.slice(currentPage*25,currentPage*25+25).map(r=><li key={r.id} className="rounded-sm border border-border p-2"><details><summary className="cursor-pointer break-words text-sm"><span className="font-medium">{r.id}</span> · {r.label}</summary><pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs text-muted-foreground">{JSON.stringify(r.record,null,2)}</pre></details></li>)}</ul>
    {rows.length===0?<p className="text-sm text-muted-foreground">No supporting records match this filter.</p>:null}
    <div className="mt-3 flex items-center gap-3"><Button variant="outline" size="sm" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</Button><span className="text-sm">Page {currentPage+1} of {lastPage+1}</span><Button variant="outline" size="sm" disabled={currentPage===lastPage} onClick={()=>setPage(currentPage+1)}>Next</Button></div>
  </Panel>
  <Panel title="Provenance"><div className="space-y-3"><Field label="Record type" value={s.record_type}/><Field label="Classification" value="PUBLIC_GOVERNMENT"/><Field label="Verification" value={s.verification_status??"Not available"}/><Field label="Derived from" value={s.derived_from}/><Field label="Source observation date" value="Not available (dates are retained on each supporting record)"/><Field label="Source accessed date" value={s.accessed_date}/>{s.source_ids.map(id=><Field key={id} label={id} value={`${agraSourceById(id)?.title??id} · verified public URL: Not available`}/>)}</div></Panel>
  </div>;
}