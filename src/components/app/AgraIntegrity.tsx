import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { runAgraIntegrity, AGRA_INTEGRITY_BY_ID, type AgraIntegrityCheck } from "@/data/agra/integrity";
import { redactSensitive, sensitiveFields, type IntegrityStatus } from "@/data/agra/integrityRules";
import { PageHeader, Panel } from "./Primitives";
import { Breadcrumbs } from "./Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Unavailable } from "./Unavailable";
import { UlbIdentityPanel } from "./UlbIdentityPanel";

const STATUS_LABELS:Record<IntegrityStatus,string>={pass:"Pass",fail:"Fail",not_applicable:"Not applicable"};
function Status({status}:{status:IntegrityStatus}){
  return <span className={`shrink-0 rounded-sm px-2 py-0.5 text-xs font-semibold ${status==="fail"?"bg-destructive/10 text-destructive":status==="pass"?"bg-secondary text-secondary-foreground":"bg-muted text-muted-foreground"}`}>{STATUS_LABELS[status]}</span>;
}
export function AgraIntegrityIndex(){
  const checks=useMemo(()=>runAgraIntegrity(),[]);
  const [onlyFailed,setOnlyFailed]=useState(false);
  return <div className="space-y-4"><Breadcrumbs trail={[{label:"Data integrity"}]} />
    <PageHeader title="Agra data integrity" subtitle="Twelve checks against the loaded government records and preserved source attributes. Defects remain visible; unavailable originals are not treated as passing." />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Checks",12],["Pass",checks.filter(c=>c.status==="pass").length],["Fail",checks.filter(c=>c.status==="fail").length],["Not applicable",checks.filter(c=>c.status==="not_applicable").length]].map(([label,value])=><div key={label} className="rounded-sm border border-border bg-card p-3 shadow-sm"><p className="field-label">{label}</p><p className={`num mt-1 text-lg font-semibold ${label==="Fail"&&value?"text-destructive":"text-foreground"}`}>{value}</p></div>)}</div>
    <UlbIdentityPanel />
    <Panel title="Checks" description="Counts are complete, not a first-25 sample. Each link includes the checked records and any untestable source evidence.">
      <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyFailed} onChange={e=>setOnlyFailed(e.target.checked)}/>Failed checks only</label>
      <ul>{checks.filter(c=>!onlyFailed||c.status==="fail").map(c=><li key={c.id} className="border-b border-border py-3 last:border-0"><div className="flex items-start gap-3"><Status status={c.status}/><div className="min-w-0 flex-1"><p className="text-sm font-medium">{Number(c.id.slice(-2))}. {c.label}</p><p className="mt-1 text-xs text-muted-foreground">{c.method}</p><p className="mt-2 text-xs text-muted-foreground">{c.offending_count.toLocaleString("en-IN")} offending {c.unit} · {c.tested_count.toLocaleString("en-IN")} checked{c.unverified.length?` · ${c.unverified.length} untestable source references`:""}</p><Link to="/integrity-checks/$checkId" params={{checkId:c.id}} search={{city:"CITY-AGRA"}} className="mt-2 inline-block text-sm font-medium text-primary underline underline-offset-2">{c.status==="fail"?"View offending records":"View checked records and scope"}</Link></div></div></li>)}</ul>
    </Panel>
    <Panel title="Scope and evidence limits"><ul className="list-disc space-y-2 pl-5 text-sm"><li>These checks inspect Agra only, including preserved source strings and Delhi conflicts. They do not inspect all national payloads.</li><li>A reporting period is not inferred from an access date or a master-plan year.</li><li>A missing CRS or a missing stable source entity identifier is a failure, even where an application row address exists.</li><li>A fan-out signature fails the screen, but does not prove a faulty join; equal measures or width/half-width relationships may be legitimate.</li><li>No private beneficiary files are loaded or opened. Privacy results cover the loaded graph, not excluded originals.</li></ul></Panel>
  </div>;
}
export function AgraIntegrityDetail({checkId}:{checkId:string}){
  const checks=useMemo(()=>runAgraIntegrity(),[]);
  const check=checks.find(c=>c.id===checkId);
  if(!check)return <Unavailable title="This check is not in Agra’s records" detail="No checks are borrowed across cities." backTo="/data-integrity" backLabel="data integrity"/>;
  return <CheckEvidence key={checkId} check={check}/>;
}
function CheckEvidence({check}:{check:AgraIntegrityCheck}){
  const [mode,setMode]=useState<"affected"|"checked">(check.status==="fail"?"affected":"checked");
  const [query,setQuery]=useState("");
  const [page,setPage]=useState(0);
  const [related,setRelated]=useState<{label:string;ids:string[]}|null>(null);
  const ids=related?.ids??(mode==="affected"?check.findings.map(f=>f.record_id):check.checked_ids);
  const findings=new Map(check.findings.map(f=>[f.record_id,f.reasons]));
  const rows=ids.map(id=>AGRA_INTEGRITY_BY_ID.get(id)).filter(r=>r!==undefined).filter(r=>`${r.id} ${r.label}`.toLowerCase().includes(query.toLowerCase()));
  const lastPage=Math.max(0,Math.ceil(rows.length/25)-1),currentPage=Math.min(page,lastPage);
  return <div className="space-y-4"><Breadcrumbs trail={[{label:"Data integrity",to:"/data-integrity"},{label:check.id}]}/><PageHeader title={check.label} subtitle={`${check.id} · Agra government records · no source values corrected`}/>
    <Panel title="Result"><div className="flex flex-wrap items-center gap-3"><Status status={check.status}/><span className="text-sm">{check.offending_count.toLocaleString("en-IN")} offending {check.unit} / {check.tested_count.toLocaleString("en-IN")} checked</span></div><p className="mt-3 text-sm">{check.method}</p></Panel>
    {check.unverified.length?<Panel title="Not testable from the supplied extract" description="Unavailable evidence is not a pass; detected defects still make the check fail."><ul className="space-y-3">{check.unverified.map(f=>{const r=AGRA_INTEGRITY_BY_ID.get(f.record_id);return <li key={f.record_id}><details className="rounded-sm border border-border p-2"><summary className="cursor-pointer break-words text-sm font-medium">{f.record_id} · {r?.label??"Source evidence unavailable"}</summary><p className="mt-2 text-sm text-muted-foreground">{f.reasons.join("; ")}</p><pre className="mt-2 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(redactSensitive(r?.payload),null,2)}</pre></details></li>;})}</ul></Panel>:null}
    <Panel title={related?`Rows in ${related.label}`:"Record evidence"} description="Expand a record to inspect the retained evidence. Sensitive candidate values are never displayed.">
      <div className="mb-3 flex flex-wrap items-center gap-3">{related?<Button variant="outline" size="sm" onClick={()=>{setRelated(null);setQuery("");setPage(0);}}>Back to check records</Button>:<fieldset className="flex flex-wrap gap-3 text-sm"><legend className="sr-only">Evidence view</legend><label className="flex items-center gap-1.5"><input type="radio" name="evidence-mode" checked={mode==="affected"} onChange={()=>{setMode("affected");setPage(0);}}/>Offending ({check.offending_count.toLocaleString("en-IN")})</label><label className="flex items-center gap-1.5"><input type="radio" name="evidence-mode" checked={mode==="checked"} onChange={()=>{setMode("checked");setPage(0);}}/>All checked ({check.tested_count.toLocaleString("en-IN")})</label></fieldset>}
      <input aria-label="Search integrity evidence" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Search record ID or source label" className="w-full max-w-sm rounded-sm border border-border bg-background px-2 py-1.5 text-sm"/><span className="text-xs text-muted-foreground">{rows.length.toLocaleString("en-IN")} shown</span></div>
      <ul className="space-y-2">{rows.slice(currentPage*25,currentPage*25+25).map(r=>{
        const nested=r.payload["row_ids"]??r.payload["record_ids"];
        const childIds=Array.isArray(nested)?nested.filter((id):id is string=>typeof id==="string" && AGRA_INTEGRITY_BY_ID.has(id)):[];
        const sensitive=sensitiveFields(r.payload,"personal").length||sensitiveFields(r.payload,"aadhaar").length;
        return <li key={r.id} id={r.id} className="rounded-sm border border-border p-2"><details><summary className="cursor-pointer break-words text-sm"><span className="font-medium">{r.id}</span>{sensitive?" · sensitive evidence withheld":` · ${r.label}`}</summary>{findings.get(r.id)?.length?<ul className="mt-2 space-y-1 text-xs text-destructive">{findings.get(r.id)?.map(reason=><li key={reason}>{reason}</li>)}</ul>:null}{childIds.length?<Button className="mt-2" variant="outline" size="sm" onClick={()=>{setRelated({label:r.label,ids:childIds});setPage(0);setQuery("");}}>Inspect {childIds.length.toLocaleString("en-IN")} data rows</Button>:null}<pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs text-muted-foreground">{JSON.stringify(redactSensitive(r.payload),null,2)}</pre></details></li>;
      })}</ul>
      {rows.length===0?<p className="text-sm text-muted-foreground">No records in this view.</p>:null}
      <div className="mt-3 flex items-center gap-3"><Button variant="outline" size="sm" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</Button><span className="text-sm">Page {currentPage+1} of {lastPage+1}</span><Button variant="outline" size="sm" disabled={currentPage===lastPage} onClick={()=>setPage(currentPage+1)}>Next</Button></div>
    </Panel>
  </div>;
}