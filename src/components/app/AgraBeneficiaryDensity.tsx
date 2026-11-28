import {BENEFICIARY_DENSITY_CAPTION,BENEFICIARY_DENSITY_SUPPRESSION,BENEFICIARY_DENSITY_BANDS} from "@/data/agra/beneficiaryDensity";
import {AGRA_BENEFICIARY_DENSITY} from "@/data/agra/beneficiaryDensitySource";
import {Checkbox} from "@/components/ui/checkbox";
import {Button} from "@/components/ui/button";
export function AgraBeneficiaryDensity({active,onChange,onIsolate}:{active:boolean;onChange:(value:boolean)=>void;onIsolate:()=>void}){
 const available=AGRA_BENEFICIARY_DENSITY.status==="ready";
 return <section aria-label="Beneficiary density layer" className="space-y-2 border-y border-border py-3">
  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2"><Checkbox aria-label="Beneficiary density · 500-metre cells" checked={available&&active} disabled={!available} onCheckedChange={value=>onChange(value===true)}/><h2 className="min-w-0 text-sm font-semibold">Beneficiary density · 500-metre cells</h2><Button variant="ghost" size="sm" disabled={!available} aria-label="Show only beneficiary density" onClick={onIsolate}>Only</Button></div>
  <p className="text-xs text-muted-foreground">{BENEFICIARY_DENSITY_CAPTION}</p>
  <p className="text-xs text-muted-foreground">{BENEFICIARY_DENSITY_SUPPRESSION} Only the supplied suppressed aggregate is permitted.</p>
  {AGRA_BENEFICIARY_DENSITY.status==="unavailable"?<p role="status" className="text-sm text-destructive">Unavailable: {AGRA_BENEFICIARY_DENSITY.note}</p>:active?<><p className="text-xs text-muted-foreground">{AGRA_BENEFICIARY_DENSITY.cells.length} publishable cells · 500-metre square symbols centred on supplied cell centroids; not surveyed boundaries.</p><ul aria-label="Beneficiary count legend" className="flex flex-wrap gap-4 text-xs">{BENEFICIARY_DENSITY_BANDS.map(b=><li key={b.label} className="flex items-center gap-2"><span aria-hidden="true" className={`h-3 w-3 border border-border ${b.swatch}`}/>{b.label} beneficiaries</li>)}</ul></>:null}
 </section>;
}