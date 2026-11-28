/** Supplied package metadata; geometry and .prj files have not been supplied. */
export const AGRA_MASTERPLAN_LAYERS = [
  { layer: "Agra_Metro", geometry: "PolyLine", features: 2, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Buffer_Tajmahal", geometry: "PolyLine", features: 5, crs: "WGS_1984_UTM_Zone_43N" },
  { layer: "Buffer_Yamuna", geometry: "PolyLine", features: 3, crs: "WGS_1984_UTM_Zone_43N" },
  { layer: "Doob_Line", geometry: "PolyLine", features: 2, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Greeb_Belt_Lebel", geometry: "PolyLine", features: 38, crs: "WGS_1984_UTM_Zone_43N" },
  { layer: "Master_Plan_Boundary_Updated", geometry: "Polygon", features: 1, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Metro_Stations", geometry: "PointZ", features: 30, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Monuments_Building", geometry: "PolygonZ", features: 7, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Municipal_Boundary", geometry: "Polygon", features: 1, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Name_to_be_Mentioned", geometry: "Point", features: 1, crs: "WGS_1984_UTM_Zone_43N" },
  { layer: "Proposed_Land_Use_2031_V9", geometry: "PolygonZ", features: 7437, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Railway", geometry: "PolyLine", features: 135, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Ring_Road_East_Polygon", geometry: "Polygon", features: 5, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Road_4", geometry: "PolyLineZ", features: 487, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Soorsarovar_Buffer", geometry: "PolyLine", features: 2, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "TOD_Zone", geometry: "PolygonZ", features: 3, crs: "GCS_WGS_1984" },
  { layer: "Village_Boundary_Updated", geometry: "Polygon", features: 160, crs: "WGS_1984_UTM_Zone_44N" },
  { layer: "Water_Bodies", geometry: "Polygon", features: 229, crs: "WGS_1984_UTM_Zone_44N" },
] as const;

export function assertDeclaredCrs(layers: readonly { layer: string; crs?: string | null }[]) {
  for (const layer of layers) {
    if (!layer.crs?.trim()) throw new Error(`CRS declaration required for layer: ${layer.layer}`);
  }
}
// Fail at catalogue initialization as well as in the regression test.
assertDeclaredCrs(AGRA_MASTERPLAN_LAYERS);
export function masterPlanCrs(layer: string): string | null {
  return AGRA_MASTERPLAN_LAYERS.find(row => row.layer === layer)?.crs ?? null;
}
export function differsFromLandUseZone(crs: string): boolean {
  return crs === "WGS_1984_UTM_Zone_43N";
}
export const MASTERPLAN_CRS_BASIS = "User-supplied per-layer Master Plan package CRS table; source .prj files not yet independently checked";