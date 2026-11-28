import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Field } from "./Primitives";
import { type FigureProvenance } from "@/data/agra/figureProvenance";
import { redactSensitive } from "@/data/agra/integrityRules";

/** The existing record-preview sheet and nested raw-field disclosure, not a new interaction pattern. */
export function AgraFigure({label,children,provenance,className=""}:{label:string;children:ReactNode;provenance:()=>FigureProvenance;className?:string}){
  const [evidence,setEvidence]=useState<FigureProvenance|null>(null);
  return <Sheet open={evidence!==null} onOpenChange={open=>{if(!open)setEvidence(null);}}><SheetTrigger asChild><Button variant="link" aria-label={`Provenance: ${label}`} className={`num h-auto max-w-full whitespace-normal p-0 text-left font-semibold ${className}`} onClick={()=>setEvidence(provenance())}>{children}</Button></SheetTrigger>
    <SheetContent className="agra-disclosure w-full max-w-md overflow-y-auto sm:max-w-md"><SheetHeader><SheetTitle className="pr-8">{label}: provenance</SheetTitle><SheetDescription>Agra government records · source and method</SheetDescription></SheetHeader>
      {evidence?<div className="mt-6 space-y-4"><dl className="grid gap-3 sm:grid-cols-2"><Field label="Source title" value={evidence.source_title}/><Field label="Accessed date" value={evidence.accessed_date}/><Field label="Record type" value={evidence.record_type}/><Field label="Data classification" value={evidence.data_classification}/><Field label="Observation date" value={evidence.observation_date}/><Field label="Source table" value={evidence.source_table}/><Field label="Source column(s)" value={evidence.source_columns.join(" · ")}/></dl>
        <div><p className="field-label">{evidence.derivation?"Derivation":"Direct source value"}</p><p className="mt-1 text-sm">{evidence.derivation??"Read directly from the stated source column in the selected record; no aggregation or correction."}</p></div>
        <p className="text-xs text-muted-foreground">{evidence.limitations}</p>
        <details className="rounded-sm border border-border"><summary className="cursor-pointer px-3 py-3 text-sm font-semibold">Full source fields, method and IDs</summary><div className="space-y-3 border-t border-border p-3"><Field label="Source ID" value={evidence.source_id}/><Field label="Method" value={evidence.derivation??"Direct source value"}/><p className="text-xs">{evidence.record_ids.length.toLocaleString("en-IN")} supporting records</p><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(redactSensitive({record_ids:evidence.record_ids,source_rows:evidence.source_rows}),null,2)}</pre></div></details>
      </div>:null}</SheetContent></Sheet>;
}