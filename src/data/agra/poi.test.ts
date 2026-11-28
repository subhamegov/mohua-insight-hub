/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AGRA_POI_ASSETS, AGRA_POI_LAYER_COUNTS, AGRA_SHARED_ASSETS } from "./poi";
import { datasetFor } from "../cities/datasets";
import raw from "./raw/poi.json";

test("all 417 source rows have distinct identities; 348 located, 69 unlocated", () => {
  expect(AGRA_POI_ASSETS).toHaveLength(417);
  expect(new Set(AGRA_POI_ASSETS.map((a) => a.asset_id)).size).toBe(417);
  expect(AGRA_POI_ASSETS.filter((a) => a.located)).toHaveLength(348);
  expect(AGRA_POI_ASSETS.filter((a) => !a.located)).toHaveLength(69);
  expect(datasetFor("CITY-AGRA").assets).toHaveLength(417);
});
test("each layer matches the supplied row and mappable totals", () => {
  const expected: [string, number, number][] = [
    ["All Monument List",68,0],["Parking",61,61],["ATM",56,56],["Private Hospital",35,34],
    ["Fast Food",31,31],["Filling Station",28,28],["Cafe",26,26],["Vegetarian Food",24,24],
    ["Currency Exchange",22,22],["Non Vegetarian Food",15,15],["5 Star Hotel",13,13],
    ["Government Hospital",9,9],["Park & Garden",7,7],["Railway Station",7,7],["Main Market",6,6],
    ["EV Charging Station",4,4],["UPSRTC Bus Stand",3,3],["Airport",1,1],["Stadium",1,1],
  ];
  expect(AGRA_POI_LAYER_COUNTS).toHaveLength(19);
  for (const [layer,rows,mappable] of expected) expect(AGRA_POI_LAYER_COUNTS.find((l) => l.layer===layer)).toEqual({layer,rows,mappable});
});
test("Hindi, English and source coordinates survive exactly, without rounding", () => {
  for (const [i,a] of AGRA_POI_ASSETS.entries()) {
    const source = raw[i];
    if (!source) throw new Error("Missing source row");
    expect(a.raw_attributes).toEqual(source);
    expect(a.name_hi).toBe(source.name_hi);
    expect(a.name_en).toBe(source.name_en);
    expect(a.asset_type).toBe(source.layer);
    if (a.located) {
      if (source.latitude === null || source.longitude === null) throw new Error("Missing located coordinates");
      expect(a.coordinate).toEqual({latitude:source.latitude,longitude:source.longitude});
    }
  }
  expect(AGRA_POI_ASSETS[0]?.coordinate).toEqual({latitude:"27.189473860858",longitude:"77.97221868494"});
  expect(AGRA_POI_ASSETS[0]?.name_hi).toBe("सरकारी अस्पताल");
});
test("all monuments and the mislocated hospital remain with null coordinates", () => {
  const monuments=AGRA_POI_ASSETS.filter((a)=>a.asset_type==="All Monument List");
  expect(monuments).toHaveLength(68);
  for (const a of monuments) { expect(a.located).toBe(false); expect(a.coordinate).toBeNull(); }
  const hospital=AGRA_POI_ASSETS.find((a)=>a.name_en==="Sapphire Hospital");
  expect(hospital?.located).toBe(false);
  expect(hospital?.coordinate).toBeNull();
  expect(hospital?.raw_attributes.latitude).toBe("27.703843583971");
  expect(hospital?.geo_status).toBe("out-of-bbox");
  for (const a of AGRA_SHARED_ASSETS.filter((a)=>a.latitude===null)) expect(a.longitude).toBeNull();
  expect(AGRA_SHARED_ASSETS.filter((a)=>a.latitude===null)).toHaveLength(69);
});
test("ownership, agency and observation date stay null with government source provenance", () => {
  for (const a of AGRA_POI_ASSETS) {
    expect(a.owner).toBeNull(); expect(a.operator_agency).toBeNull(); expect(a.observation_date).toBeNull();
    expect(a.source_id).toBe("SRC-AGRA-POI"); expect(a.accessed_date).toBe("2026-11-24");
    expect(a.provenance).toBe("government_records"); expect(a.record_type).toBe("VERIFIED");
  }
});