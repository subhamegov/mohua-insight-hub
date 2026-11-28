import { AGRA_MASTERPLAN_LAYERS, differsFromLandUseZone } from "@/data/agra/masterPlanCrs";
import { Checkbox } from "@/components/ui/checkbox";

export function AgraMasterPlanLayers({ selected, onChange }: { selected: readonly string[]; onChange: (layers: string[]) => void }) {
  return <details open className="min-w-0 border-y border-border py-3">
    <summary className="cursor-pointer font-semibold">Master Plan layers · 18 declared layers · 3 coordinate systems</summary>
    <p className="my-2 text-sm text-muted-foreground">CRS declarations supplied for this package. Source geometry is not available; no Master Plan overlays are plotted and alignment is not yet verified.</p>
    <div aria-label="Master Plan layer control" className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
      {AGRA_MASTERPLAN_LAYERS.map(row => <label key={row.layer} className="flex min-w-0 items-start gap-2 border-b border-border py-2 text-sm">
        <Checkbox aria-label={row.layer} checked={selected.includes(row.layer)} onCheckedChange={checked => onChange(checked === true ? [...selected, row.layer] : selected.filter(layer => layer !== row.layer))} />
        <span className="min-w-0 break-words"><strong className="block break-all">{row.layer}</strong><span className="block text-xs text-muted-foreground">{row.features.toLocaleString("en-IN")} features · {row.geometry} · {row.crs === "GCS_WGS_1984" ? "WGS84 geographic" : row.crs === "WGS_1984_UTM_Zone_43N" ? "UTM 43N → WGS84" : "UTM 44N → WGS84"}</span>
        {differsFromLandUseZone(row.crs) ? <span className="block text-xs font-semibold text-destructive">Different zone from land use (44N): reprojection required</span> : null}</span>
      </label>)}
    </div>
  </details>;
}