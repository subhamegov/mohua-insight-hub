import { differsFromLandUseZone } from "@/data/agra/masterPlanCrs";
import { AGRA_OFFICIAL_MAP_LAYERS, AGRA_ROAD_BAND_COUNTS, isolateMapLayer, toggleMapLayer } from "@/data/agra/mapLayerControls";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export function AgraMasterPlanLayers({ selected, onChange, onIsolate, roadBand, onRoadBand }: { selected: readonly string[]; onChange: (layers: string[]) => void; onIsolate:(layers:string[])=>void;roadBand:string;onRoadBand:(band:string)=>void }) {
  return <details open className="min-w-0 border-y border-border py-3">
    <summary className="cursor-pointer font-semibold">Master Plan layers · 18 declared layers · 3 coordinate systems</summary>
    <p className="my-2 text-sm text-muted-foreground">CRS declarations supplied for this package. Source geometry is not available; no Master Plan overlays are plotted and alignment is not yet verified.</p>
    <div aria-label="Master Plan layer control" className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
      {AGRA_OFFICIAL_MAP_LAYERS.map(row => <div key={row.layer} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 border-b border-border px-1 py-2 text-sm">
        <Checkbox aria-label={row.label} checked={selected.includes(row.layer)} onCheckedChange={() => onChange(toggleMapLayer(selected,row.layer))} />
        <span className="min-w-0 flex-1 break-words"><strong className="block">{row.label}</strong><span className="block text-xs text-muted-foreground">Government source: {row.source_title}</span><span className="block text-xs text-muted-foreground">{row.features.toLocaleString("en-IN")} features · {row.geometry} · {row.crs === "GCS_WGS_1984" ? "WGS84 geographic" : row.crs === "WGS_1984_UTM_Zone_43N" ? "UTM 43N → WGS84" : "UTM 44N → WGS84"}</span>
        {differsFromLandUseZone(row.crs) ? <span className="block text-xs font-semibold text-destructive">Different zone from land use (44N): reprojection required</span> : null}</span>
        <Button variant="ghost" size="sm" aria-label={`Show only ${row.label}`} onClick={()=>onIsolate(isolateMapLayer(row.layer))}>Only</Button>
      </div>)}
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><label htmlFor="agra-road-band">Road right-of-way band</label><select id="agra-road-band" value={roadBand} onChange={e=>onRoadBand(e.target.value)} className="max-w-full rounded-sm border border-input bg-background p-2"><option value="all">All bands (487)</option>{AGRA_ROAD_BAND_COUNTS.map(r=><option key={r.band} value={r.band}>{r.band} ({r.count})</option>)}</select></div>
  </details>;
}