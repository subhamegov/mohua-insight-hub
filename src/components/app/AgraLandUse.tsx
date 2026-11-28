import { AgraFigure } from "./AgraFigure";
import { landUseFigure, boundaryAreaFigure } from "@/data/agra/figureProvenance";
import {useState} from "react";
import {AGRA_LAND_USE,AGRA_LAND_USE_SUMMARY,AGRA_PLAN_BOUNDARY_AREA,agraLandUseColumnCoverage,type AgraLandUseRecord} from "@/data/agra/landUse";
import {Button} from "@/components/ui/button";
import {text} from "@/lib/format";
import {DataTable,type Column} from "./DataTable";
import {Panel} from "./Primitives";

export function AgraLandUse(){
  const [active,setActive]=useState<AgraLandUseRecord|null>(null);
  const columns:Column<AgraLandUseRecord>[]=[
    {key:"id",header:"Source feature",value:r=>r.source_feature_id,render:r=><Button variant="link" className="h-auto p-0" onClick={()=>setActive(r)}>Feature {r.source_feature_id}</Button>},
    {key:"class9",header:"Operative: PLU_2031_9 (unconfirmed)",value:r=>r.operative_class},
    {key:"class2",header:"Comparison: PLU_2031_2",value:r=>r.comparison_class_2},
    {key:"class1",header:"Comparison: PLU_2031_1",value:r=>r.comparison_class_1,render:r=>text(r.comparison_class_1)},
    {key:"area",header:"Area_Ha (source string)",value:r=>r.area_ha_source},
    {key:"village",header:"Village (source label)",value:r=>r.village,render:r=>text(r.village)},
    {key:"sajra",header:"Sajra number",value:r=>r.sajra_number,render:r=>text(r.sajra_number)},
    {key:"authority1",header:"Authority1",value:r=>r.authority_1,render:r=>text(r.authority_1)},
    {key:"authority2",header:"Authority2",value:r=>r.authority_2,render:r=>text(r.authority_2)},
    {key:"authority3",header:"Authority3",value:r=>r.authority_3,render:r=>text(r.authority_3)},
  ];
  return <section id="agra-land-use" className="min-w-0 space-y-4 scroll-mt-20" aria-labelledby="agra-land-use-title">
    <h2 id="agra-land-use-title" className="text-lg font-semibold">Agra Master Plan 2031: land use</h2>
    <p className="text-sm">7,437 polygon attribute records across 41 operative classes. Geometry pending, no polygons plotted.</p>
    <Panel title="Authoritative class column is not confirmed">
      <p className="text-sm">{AGRA_LAND_USE.column_note}</p>
      <ul className="mt-3 space-y-1 text-xs text-muted-foreground">{agraLandUseColumnCoverage().map(c=><li key={c.column}>{c.column}: {c.populated.toLocaleString("en-IN")} populated rows, {c.classes} classes</li>)}</ul>
      <p className="mt-3 text-xs text-muted-foreground">Only columns _1, _2 and _9 are present in this extract. The reported 41 classes in _3 through _8 cannot be checked here.</p>
    </Panel>
    <Panel title="Area figures: different units, no reconciliation">
      <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div><dt className="field-label">Sum of land-use Area_Ha</dt><dd className="num mt-1 break-words text-base font-semibold"><AgraFigure label="Sum of land-use Area_Ha" provenance={()=>landUseFigure("area")}>{AGRA_LAND_USE_SUMMARY.total_area_ha} hectares</AgraFigure></dd><dd className="mt-1 text-xs text-muted-foreground">Derived by exact decimal summation of source rows. Supplied summary describes this as 59,291.5 hectares.</dd></div>
        <div><dt className="field-label">Master plan boundary Area</dt><dd className="num mt-1 break-words text-base font-semibold"><AgraFigure label="Master plan boundary Area" provenance={boundaryAreaFigure}>{text(AGRA_PLAN_BOUNDARY_AREA)} source units</AgraFigure></dd><dd className="mt-1 text-xs text-muted-foreground">Source units unconfirmed. The prompt describes this as 675.67. No conversion, correction or reconciliation is applied.</dd></div>
      </dl>
    </Panel>
    <Panel title="Land-use classes" description="Exact sums from operative column PLU_2031_9, pending authority confirmation.">
      <DataTable rows={AGRA_LAND_USE_SUMMARY.classes} columns={[{key:"class",header:"Class",value:c=>c.class},{key:"count",header:"Polygons",value:c=>c.polygons,render:c=><AgraFigure label={`${c.class} polygons`} provenance={()=>landUseFigure("count",c.class)}>{c.polygons}</AgraFigure>},{key:"area",header:"Area in hectares (exact sum)",value:c=>c.area_ha,render:c=><AgraFigure label={`${c.class} area`} provenance={()=>landUseFigure("area",c.class)}>{c.area_ha}</AgraFigure>}]} getRowKey={c=>c.class} searchPlaceholder="Search land-use class"/>
    </Panel>
    <Panel title="Land-use feature register" description="Village and authority labels are source attributes, not identity joins or inferred ownership.">
      <DataTable rows={AGRA_LAND_USE.records} columns={columns} getRowKey={r=>r.id} searchPlaceholder="Search feature, class, village, sajra or authority" filters={[{key:"class",label:"Operative class",options:AGRA_LAND_USE_SUMMARY.classes.map(c=>c.class),match:(r,s)=>r.operative_class===s}]}/>
    </Panel>
    {active?<Panel title={`Land-use feature ${active.source_feature_id}`} right={<Button variant="outline" size="sm" onClick={()=>setActive(null)}>Close record</Button>}>
      <p className="text-xs">VERIFIED · Government records · {active.source_id} · Accessed {active.accessed_date} · Authoritative column unconfirmed</p>
      <details className="mt-3"><summary className="cursor-pointer text-sm">Full source attributes and provenance</summary><pre className="mt-2 max-w-full overflow-x-auto bg-muted p-3 text-xs">{JSON.stringify(active,null,2)}</pre></details>
    </Panel>:null}
    <p className="break-words text-xs text-muted-foreground">Source: Agra Master Plan 2031 package · SRC-AGRA-MASTERPLAN-2031 · File: masterplan-land-use-2031.tsv · Accessed 2026-11-24 · Record type: VERIFIED · Government records. Publication date, observation date, per-feature CRS and public URL: Not available. {AGRA_LAND_USE.geometry_note}</p>
  </section>;
}