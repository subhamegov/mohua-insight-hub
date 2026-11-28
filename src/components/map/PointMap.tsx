// Client-only Leaflet point map, used for the national city overview and for
// locality anchors. It shares the map framework, tile source and attribution
// used by the City Map: no second mapping library is introduced.
//
// Every point drawn here is a position anchor. Points marked verified=false are
// illustrative anchors from the synthetic dataset: they are not surveyed
// locations and never a boundary.

import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { ux4g } from "@/lib/ux4gPalette";
import "leaflet/dist/leaflet.css";
import { OSM_ATTRIBUTION } from "@/data/mapLayers";
import { prepareMapLayer, type SourceMapLayer } from "@/data/agra/reprojection";
import type { OsmFeature } from "@/lib/overpass";
import {LAND_USE_STYLES,type LandUseParent} from "@/data/agra/landUseChoropleth";
import {BENEFICIARY_DENSITY_LAYER,BENEFICIARY_DENSITY_SUPPRESSION,densityBand} from "@/data/agra/beneficiaryDensity";

const NO_SOURCE_LAYERS: readonly SourceMapLayer[] = [];
const NO_REFERENCE_FEATURES: readonly OsmFeature[] = [];

export interface MapPoint {
  id: string;
  name: string;
  sub?: string;
  lat: number;
  lon: number;
  /** False when the position is an illustrative anchor, not a verified location. */
  verified: boolean;
  /** More precise source-position wording when independent survey is not established. */
  positionLabel?: string;
}

export interface PointMapProps {
  points: MapPoint[];
  centre: [number, number];
  zoom: number;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  fitToPoints?: boolean;
  sourceLayers?: readonly SourceMapLayer[];
  referenceFeatures?: readonly OsmFeature[];
}

export default function PointMap({
  points,
  centre,
  zoom,
  selectedId = null,
  onSelect,
  fitToPoints = false,
  sourceLayers = NO_SOURCE_LAYERS,
  referenceFeatures = NO_REFERENCE_FEATURES,
}: PointMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const referenceRef = useRef<L.LayerGroup | null>(null);
  const prepared = useMemo(() => sourceLayers.map(prepareMapLayer), [sourceLayers]);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  const bounds = useMemo(() => {
    if (!fitToPoints || points.length === 0) return null;
    return L.latLngBounds(points.map((p) => [p.lat, p.lon] as [number, number]));
  }, [fitToPoints, points]);

  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;
    const map = L.map(containerRef.current, {
      center: centre,
      zoom,
      zoomControl: true,
      preferCanvas: true,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    overlayRef.current = L.layerGroup().addTo(map);
    map.createPane("referenceGeography");
    const referencePane = map.getPane("referenceGeography");
    if (referencePane) referencePane.style.zIndex = "350";
    referenceRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      mapRef.current = null;
      layerRef.current = null;
      overlayRef.current = null;
      referenceRef.current = null;
      try {
        map.remove();
      } catch {
        /* already detached */
      }
    };
  }, []);

  // Leaflet does not observe container changes itself. This keeps tiles and
  // controls aligned when the application shell or viewport changes size.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        const map = mapRef.current;
        if (!map) return;
        map.invalidateSize(false);
        if (bounds) map.fitBounds(bounds, { padding: [40, 40], animate: false });
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [bounds]);

  // Leaflet throws if the map is resized or moved before its panes are laid
  // out, so view changes run on the next frame and are guarded.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const map = mapRef.current;
      if (!map) return;
      try {
        map.invalidateSize(false);
        map.setView(centre, zoom, { animate: false });
      } catch {
        /* container not laid out yet */
      }
    });
    return () => cancelAnimationFrame(id);
  }, [centre, zoom]);

  useEffect(() => {
    if (!bounds) return;
    const id = requestAnimationFrame(() => {
      const map = mapRef.current;
      if (!map) return;
      try {
        map.invalidateSize(false);
        map.fitBounds(bounds, { padding: [40, 40] });
      } catch {
        /* container not laid out yet */
      }
    });
    return () => cancelAnimationFrame(id);
  }, [bounds]);

  useEffect(() => {
    const group = layerRef.current;
    if (!group) return;
    group.clearLayers();
    for (const p of points) {
      const active = p.id === selectedId;
      const marker = L.circleMarker([p.lat, p.lon], {
        radius: active ? 10 : 7,
        weight: active ? 3 : 2,
        color: p.verified ? ux4g.green900 : ux4g.orange900,
        fillColor: p.verified ? ux4g.green700 : ux4g.gold800,
        fillOpacity: p.verified ? 0.85 : 0.55,
        dashArray: p.verified ? undefined : "3 2",
      });
      marker.bindTooltip(
        `<strong>${p.name}</strong>${p.sub ? `<br/>${p.sub}` : ""}<br/>${
          p.positionLabel ?? (p.verified ? "Verified position" : "Illustrative anchor: not a boundary")
        }`,
        { direction: "top", className: "source-point-tooltip" },
      );
      marker.on("click", () => selectRef.current?.(p.id));
      marker.addTo(group);
    }
  }, [points, selectedId]);

  useEffect(() => {
    const group = overlayRef.current;
    if (!group) return;
    group.clearLayers();
    for (const result of prepared) {
      if (result.status !== "ready") continue;
      if(result.layer===BENEFICIARY_DENSITY_LAYER){
        const css=getComputedStyle(containerRef.current??document.documentElement);
        L.geoJSON(result.data,{
          style:feature=>({color:css.getPropertyValue("--foreground").trim(),weight:1,fillOpacity:0.8,fillColor:css.getPropertyValue(densityBand(Number(feature?.properties?.["beneficiary_count"]))?.token??"--ux4g-color-blue-200").trim()}),
          onEachFeature:(feature,shape)=>{const tooltip=document.createElement("div");tooltip.textContent=`${String(feature.properties?.["beneficiary_count"])} beneficiaries. ${BENEFICIARY_DENSITY_SUPPRESSION}`;shape.bindTooltip(tooltip,{sticky:true});},
        }).addTo(group);
        continue;
      }
      if(result.layer!=="Proposed_Land_Use_2031_V9"){
        L.geoJSON(result.data, { style: { color: ux4g.green900, weight: 2, fillOpacity: 0.15 } }).addTo(group);
        continue;
      }
      const css=getComputedStyle(containerRef.current??document.documentElement);
      L.geoJSON(result.data,{
        style:feature=>{
          const parent=String(feature?.properties?.["parent_class"]??"Undefined") as LandUseParent;
          const style=LAND_USE_STYLES[parent]??LAND_USE_STYLES.Undefined;
          return {color:css.getPropertyValue("--foreground").trim(),weight:1,fillColor:css.getPropertyValue(style.token).trim(),fillOpacity:0.8,dashArray:style.dash};
        },
        onEachFeature:(feature,shape)=>{
          const props=feature.properties;
          const tooltip=document.createElement("div");
          tooltip.textContent=`${String(props?.["source_class"]??"Not available")} · Parent: ${String(props?.["parent_class"]??"Undefined")} · ${String(props?.["area_ha"]??"Not available")} hectares`;
          shape.bindTooltip(tooltip,{sticky:true});
          shape.on("click",()=>{const id=props?.["record_id"];if(typeof id==="string")selectRef.current?.(id);});
        },
      }).addTo(group);
    }
  }, [prepared]);

  useEffect(() => {
    const group=referenceRef.current;
    if(!group)return;
    group.clearLayers();
    for(const feature of referenceFeatures){
      const options={pane:"referenceGeography",color:ux4g.neutral500,weight:2,fillOpacity:0.15};
      const shape=feature.path&&feature.path.length>1
        ? feature.isArea?L.polygon(feature.path,options):L.polyline(feature.path,options)
        : feature.center?L.circleMarker(feature.center,{...options,radius:4}):null;
      if(!shape)continue;
      const tooltip=document.createElement("span");
      tooltip.textContent=`${feature.name??feature.id} · OpenStreetMap reference geography`;
      shape.bindTooltip(tooltip).addTo(group);
    }
  },[referenceFeatures]);

  const blocked = prepared.filter(result => result.status === "blocked");
  return <div className="flex h-full w-full flex-col">
    {blocked.length > 0 ? <div role="status" aria-label="Layers not plotted" className="max-h-32 shrink-0 overflow-y-auto border-b border-border bg-background p-2 text-xs text-destructive">{blocked.map(result => <p key={result.layer} className="break-words">{result.notice}</p>)}</div> : null}
    <div ref={containerRef} className="min-h-0 w-full flex-1" role="application" aria-label="Map" />
  </div>;
}
