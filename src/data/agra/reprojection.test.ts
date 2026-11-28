/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AGRA_MASTERPLAN_LAYERS, assertDeclaredCrs, differsFromLandUseZone } from "./masterPlanCrs";
import { prepareMapLayer, reprojectGeometry } from "./reprojection";

test("all eighteen supplied layers declare exact CRS, geometry type and count", () => {
  expect(AGRA_MASTERPLAN_LAYERS.map(r => [r.layer, r.geometry, r.features, r.crs])).toEqual([
    ["Agra_Metro","PolyLine",2,"WGS_1984_UTM_Zone_44N"],
    ["Buffer_Tajmahal","PolyLine",5,"WGS_1984_UTM_Zone_43N"],
    ["Buffer_Yamuna","PolyLine",3,"WGS_1984_UTM_Zone_43N"],
    ["Doob_Line","PolyLine",2,"WGS_1984_UTM_Zone_44N"],
    ["Greeb_Belt_Lebel","PolyLine",38,"WGS_1984_UTM_Zone_43N"],
    ["Master_Plan_Boundary_Updated","Polygon",1,"WGS_1984_UTM_Zone_44N"],
    ["Metro_Stations","PointZ",30,"WGS_1984_UTM_Zone_44N"],
    ["Monuments_Building","PolygonZ",7,"WGS_1984_UTM_Zone_44N"],
    ["Municipal_Boundary","Polygon",1,"WGS_1984_UTM_Zone_44N"],
    ["Name_to_be_Mentioned","Point",1,"WGS_1984_UTM_Zone_43N"],
    ["Proposed_Land_Use_2031_V9","PolygonZ",7437,"WGS_1984_UTM_Zone_44N"],
    ["Railway","PolyLine",135,"WGS_1984_UTM_Zone_44N"],
    ["Ring_Road_East_Polygon","Polygon",5,"WGS_1984_UTM_Zone_44N"],
    ["Road_4","PolyLineZ",487,"WGS_1984_UTM_Zone_44N"],
    ["Soorsarovar_Buffer","PolyLine",2,"WGS_1984_UTM_Zone_44N"],
    ["TOD_Zone","PolygonZ",3,"GCS_WGS_1984"],
    ["Village_Boundary_Updated","Polygon",160,"WGS_1984_UTM_Zone_44N"],
    ["Water_Bodies","Polygon",229,"WGS_1984_UTM_Zone_44N"],
  ]);
});
test("a catalogue layer added without CRS fails loudly with its name", () => {
  expect(() => assertDeclaredCrs([...AGRA_MASTERPLAN_LAYERS, { layer: "Undeclared_test_layer" }])).toThrow("CRS declaration required for layer: Undeclared_test_layer");
});
test("exactly four supplied 43N layers differ from the 44N land-use zone", () => {
  expect(AGRA_MASTERPLAN_LAYERS.filter(r => differsFromLandUseZone(r.crs)).map(r => r.layer)).toEqual(["Buffer_Tajmahal", "Buffer_Yamuna", "Greeb_Belt_Lebel", "Name_to_be_Mentioned"]);
});
test("independent UTM control coordinates from zones 43N and 44N align at WGS84 78,27", () => {
  // Test-only control coordinates computed with PROJ, not Agra source geometry.
  const a = reprojectGeometry({ type: "Point", coordinates: [797726.0870049426,2989975.966886321,12] }, "WGS_1984_UTM_Zone_43N");
  const b = reprojectGeometry({ type: "Point", coordinates: [202273.91299505485,2989975.9668863215,12] }, "WGS_1984_UTM_Zone_44N");
  if (a.type !== "Point" || b.type !== "Point") throw new Error("Expected control points");
  expect(a.coordinates[0]).toBeCloseTo(78,8); expect(a.coordinates[1]).toBeCloseTo(27,8);
  expect(b.coordinates[0]).toBeCloseTo(78,8); expect(b.coordinates[1]).toBeCloseTo(27,8);
  expect(a.coordinates[2]).toBe(12); expect(b.coordinates[2]).toBe(12);
});
test("unknown, unsupported and undeclared CRS all block plotting with named notices", () => {
  for (const crs of [null, "", "EPSG:999999", "WGS_1984_UTM_Zone_42N"]) {
    const result = prepareMapLayer({layer:"Unsafe_layer",crs,features:[{type:"Feature",properties:null,geometry:{type:"Point",coordinates:[500000,3000000]}}]});
    expect(result.status).toBe("blocked");
    if(result.status !== "blocked") throw new Error("Unsafe layer rendered");
    expect(result.notice).toContain("Unsafe_layer"); expect(result.notice).toContain("CRS"); expect("data" in result).toBe(false);
  }
});
test("nested polygons, lines and collections transform without mutating source precision or Z", () => {
  const source = {type:"GeometryCollection" as const,geometries:[{type:"MultiPolygon" as const,coordinates:[[[[202273.91299505485,2989975.9668863215,7]]]]},{type:"MultiLineString" as const,coordinates:[[[202273.91299505485,2989975.9668863215]]]}]};
  const snapshot=JSON.stringify(source);
  const output=reprojectGeometry(source,"EPSG:32644");
  expect(JSON.stringify(source)).toBe(snapshot);
  if(output.type !== "GeometryCollection") throw new Error("Expected collection");
  const polygon=output.geometries[0];
  if(polygon?.type !== "MultiPolygon") throw new Error("Expected polygon");
  expect(polygon.coordinates[0]?.[0]?.[0]?.[0]).toBeCloseTo(78,8);
  expect(polygon.coordinates[0]?.[0]?.[0]?.[2]).toBe(7);
});
test("geographic WGS84 stays in longitude-latitude order; invalid and 0,0 coordinates block entire layer", () => {
  expect(reprojectGeometry({type:"Point",coordinates:[78,27]},"GCS_WGS_1984")).toEqual({type:"Point",coordinates:[78,27]});
  for(const coordinates of [[0,0],[78,NaN],[78,100]]) {
    const result=prepareMapLayer({layer:"Invalid_points",crs:"EPSG:4326",features:[{type:"Feature",properties:null,geometry:{type:"Point",coordinates:[78,27]}},{type:"Feature",properties:null,geometry:{type:"Point",coordinates}}]});
    expect(result.status).toBe("blocked"); expect("data" in result).toBe(false);
  }
});
test("missing actual source geometry is blocked rather than fabricated", () => {
  expect(prepareMapLayer({layer:"Buffer_Tajmahal",crs:"WGS_1984_UTM_Zone_43N",geometry_pending:true,features:[]}).status).toBe("blocked");
});