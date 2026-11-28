import proj4 from "proj4";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import { assertDeclaredCrs } from "./masterPlanCrs";

const definitions: Readonly<Record<string, string>> = {
  WGS_1984_UTM_Zone_43N: "+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs",
  WGS_1984_UTM_Zone_44N: "+proj=utm +zone=44 +datum=WGS84 +units=m +no_defs",
  GCS_WGS_1984: "EPSG:4326",
  "EPSG:32643": "+proj=utm +zone=43 +datum=WGS84 +units=m +no_defs",
  "EPSG:32644": "+proj=utm +zone=44 +datum=WGS84 +units=m +no_defs",
  "EPSG:4326": "EPSG:4326",
};
export interface SourceMapLayer {
  layer: string;
  crs: string | null;
  features: readonly Feature<Geometry | null>[];
  geometry_pending?: boolean;
}
export type PreparedMapLayer =
  | { status: "ready"; layer: string; data: FeatureCollection }
  | { status: "blocked"; layer: string; notice: string };

/** GeoJSON uses [longitude, latitude]; Leaflet's GeoJSON adapter handles axis order. */
export function reprojectGeometry(geometry: Geometry, crs: string): Geometry {
  const definition = definitions[crs];
  if (!definition) throw new Error(`Unhandled CRS: ${crs}`);
  const converter = proj4(definition, "EPSG:4326");
  function position(p: Position): Position {
    const [x, y] = p;
    if (x === undefined || y === undefined || !p.every(Number.isFinite)) throw new Error("Invalid source coordinate");
    if (x === 0 && y === 0) throw new Error("Source coordinate is 0,0");
    const [lon, lat] = converter.forward([x, y]);
    if (lon === undefined || lat === undefined || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90 || (lon === 0 && lat === 0)) throw new Error("Invalid WGS84 coordinate");
    return [lon, lat, ...p.slice(2)];
  }
  switch (geometry.type) {
    case "Point": return { type: geometry.type, coordinates: position(geometry.coordinates) };
    case "MultiPoint": case "LineString": return { type: geometry.type, coordinates: geometry.coordinates.map(position) };
    case "MultiLineString": case "Polygon": return { type: geometry.type, coordinates: geometry.coordinates.map(line => line.map(position)) };
    case "MultiPolygon": return { type: geometry.type, coordinates: geometry.coordinates.map(polygon => polygon.map(line => line.map(position))) };
    case "GeometryCollection": return { type: geometry.type, geometries: geometry.geometries.map(g => reprojectGeometry(g, crs)) };
    default: throw new Error("Unhandled geometry type");
  }
}

/** All-or-nothing: no raw UTM or partially converted layer reaches Leaflet. */
export function prepareMapLayer(source: SourceMapLayer): PreparedMapLayer {
  try {
    assertDeclaredCrs([source]);
    if (!source.crs || !definitions[source.crs]) throw new Error(`Unknown or unhandled CRS: ${source.crs ?? "undeclared"}`);
    if (source.geometry_pending || source.features.length === 0) throw new Error("Source geometry not available; alignment not verified");
    const features = source.features.map(feature => {
      if (!feature.geometry) throw new Error(`Geometry not available for record ${String(feature.id ?? "unnamed")}`);
      // Do not retain source bbox values in transformed output.
      return { type: "Feature" as const, ...(feature.id === undefined ? {} : { id: feature.id }), properties: feature.properties, geometry: reprojectGeometry(feature.geometry, source.crs ?? "") };
    });
    return { status: "ready", layer: source.layer, data: { type: "FeatureCollection", features } };
  } catch (error) {
    return { status: "blocked", layer: source.layer, notice: `${source.layer} — not plotted: ${error instanceof Error ? error.message : "Reprojection failed"}` };
  }
}