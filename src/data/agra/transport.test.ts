/// <reference types="bun" />
import { expect,test } from "bun:test";
import { AGRA_MRTS_STATIONS as mrts, AGRA_MASTERPLAN_STATIONS as plan, AGRA_STATION_MATCHES as links } from "./transport";

test("two separate sources retain all 28 and 30 records without merging",()=>{
  expect(mrts).toHaveLength(28); expect(plan).toHaveLength(30);
  expect(new Set([...mrts,...plan].map((s)=>s.id)).size).toBe(58);
  expect(mrts.filter((s)=>s.corridor==="Taj East Gate to Sikandara")).toHaveLength(14);
  expect(mrts.filter((s)=>s.corridor==="Agra Cantt to Kalindi Vihar")).toHaveLength(14);
});
test("typed decimal coordinates preserve source precision and do not fabricate DMS",()=>{
  for(const s of mrts){
    expect(s.latitude).toBe(Number(s.raw_attributes.lat)); expect(s.longitude).toBe(Number(s.raw_attributes.lon));
    expect(s.latitude_decimal_source).toBe(s.raw_attributes.lat); expect(s.longitude_decimal_source).toBe(s.raw_attributes.lon);
    expect(s.latitude_dms).toBeNull();expect(s.longitude_dms).toBeNull();
  }
  expect(mrts.find((s)=>s.name==="Taj Mahal")?.latitude_decimal_source).toBe("27.16810000");
});
test("name links resolve separately, exact text and probable text never prove identity",()=>{
  expect(links.filter((l)=>l.match_confidence==="exact")).toHaveLength(14);
  for(const l of links){
    const a=mrts.find((s)=>s.id===l.sourceEntityId);expect(a).toBeDefined();expect(l.identity_confirmed).toBe(false);
    if(l.targetEntityId){const b=plan.find((s)=>s.id===l.targetEntityId);expect(b).toBeDefined();if(l.match_confidence==="exact")expect(a?.name).toBe(b?.name);}
    else expect(l.match_confidence).toBe("unmatched");
  }
  const sikandara=mrts.find((s)=>s.name==="Sikandara");
  expect(links.find((l)=>l.sourceEntityId===sikandara?.id)?.match_confidence).toBe("probable");
});
test("master-plan station IDs are feature references, geometry is pending and never borrowed",()=>{
  for(const s of plan){expect(s.source_feature_id).toBe(s.raw_attributes.feature_id);expect(s.geometry).toBeNull();expect(s.government_station_id).toBeNull();expect(s.crs).toBe("WGS_1984_UTM_Zone_44N");}
  for(const s of [...mrts,...plan]){expect(s.city_id).toBe("CITY-AGRA");expect(s.provenance).toBe("government_records");expect(s.accessed_date).toBe("2026-11-24");expect(s.observation_date).toBeNull();}
});