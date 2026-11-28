import {Link} from "@tanstack/react-router";
import {useCity} from "@/lib/cityContext";
import {geographyLabel,geographyRecords,geographyRecord,AGRA_VILLAGE_NOTICE} from "@/data/cities/geography";
import {PageHeader,MetricCard,Field} from "./Primitives";
import {DataTable} from "./DataTable";
import {Unavailable} from "./Unavailable";

export function CityGeographyIndex(){
 const {city}=useCity();const label=geographyLabel(city);const records=geographyRecords(city.city_id);
 return <div className="min-w-0 space-y-4"><PageHeader title={label.view} subtitle={`${city.name} · ${label.plural.toLowerCase()} from the loaded city geography.`}/>
 {city.city_id==="CITY-AGRA"?<><p className="border-l-2 border-warning pl-3 text-sm">{AGRA_VILLAGE_NOTICE}</p><p className="text-xs text-muted-foreground">Source polygon geometry has not been converted. This is the boundary attribute register, not a rendered boundary map. No project or beneficiary is assigned to a village by name.</p></>:null}
 <div className="grid gap-3 sm:grid-cols-3"><MetricCard label={`${label.plural} loaded`} value={records.length}/><MetricCard label={`Unnamed ${label.plural.toLowerCase()}`} value={records.filter(r=>r.name===null).length}/><MetricCard label="Population data" value={null} hint="Not available"/></div>
 <h2 className="text-base font-semibold">{label.plural}</h2><DataTable rows={records} getRowKey={r=>r.id} searchPlaceholder={`Search ${label.plural.toLowerCase()}`} columns={[{key:"name",header:label.singular,value:r=>r.label,render:r=><Link to="/wards/$wardId" params={{wardId:r.id}} search={{city:city.city_id}} className="text-primary hover:underline">{r.label}</Link>},{key:"basis",header:"Record basis",value:r=>r.basis},{key:"id",header:"Source identifier",value:r=>r.id}]} defaultSort={{key:"name",dir:"asc"}}/>
 </div>;
}

export function CityGeographyDetail({id}:{id:string}){
 const {city}=useCity();const label=geographyLabel(city);const row=geographyRecord(city.city_id,id);
 if(!row)return <Unavailable title={`${label.singular} not found`} detail={`This identifier does not belong to the loaded ${city.name} ${label.plural.toLowerCase()}. No other city's record is shown.`} backTo="/wards" backLabel={label.view.toLowerCase()}/>;
 return <div className="min-w-0 space-y-4"><PageHeader title={row.label} subtitle={`${city.name} · ${label.singular.toLowerCase()} · ${row.basis}`} actions={<Link to="/wards" search={{city:city.city_id}} className="text-sm text-primary underline">All {label.plural.toLowerCase()}</Link>}/>
 {city.city_id==="CITY-AGRA"?<p className="text-sm">{AGRA_VILLAGE_NOTICE}</p>:null}
 <dl className="grid gap-3 sm:grid-cols-2"><Field label={`${label.singular} name`} value={row.label}/><Field label="Source" value={row.source}/><Field label="Boundary geometry" value={row.geometry_pending?"Not available — conversion pending":"Locality anchor, not a surveyed boundary"}/><Field label="Population" value={null}/></dl>
 <details className="border-y border-border py-3"><summary className="cursor-pointer text-sm font-semibold">Full source fields and provenance</summary><pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(row.record,null,2)}</pre></details>
 </div>;
}