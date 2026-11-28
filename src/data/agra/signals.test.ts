/// <reference types="bun" />
import { expect, test } from "bun:test";
import { AGRA_DECISION_SIGNALS, AGRA_SIGNAL_EVIDENCE, AGRA_BUFFER_RECORDS } from "./signals";
import { AGRA_STATION_MATCHES } from "./transport";
const signal=(id:string)=>{
  const s=AGRA_DECISION_SIGNALS.find(s=>s.signal_id===id);
  if(!s)throw new Error(`Missing signal ${id}`);
  return s;
};
function records(id:string){return signal(id).supporting_records.map(r=>{const e=AGRA_SIGNAL_EVIDENCE.get(r.id);if(!e)throw new Error(`Missing record ${r.id}`);return e.record;});}
test("exactly six Agra signals are derived, each attached to resolving named government records",()=>{
  expect(AGRA_DECISION_SIGNALS).toHaveLength(6);
  expect(new Set(AGRA_DECISION_SIGNALS.map(s=>s.signal_id)).size).toBe(6);
  for(const s of AGRA_DECISION_SIGNALS){
    expect(s.record_type).toBe("DERIVED");expect(s.city_id).toBe("CITY-AGRA");expect(s.provenance).toBe("government_records");
    expect(s.derived_from.length).toBeGreaterThan(0);expect(s.decision_bearing.length).toBeGreaterThan(0);expect(s.validation_needed.length).toBeGreaterThan(0);expect(s.supporting_records.length).toBeGreaterThan(0);
    for(const r of records(s.signal_id)){expect(r.city_id).toBe("CITY-AGRA");expect(r.provenance).toBe("government_records");expect(r.record_type).not.toBe("SYNTHETIC");}
  }
});
test("housing signal uses LGD 249062 source rows and retains JnNURM contradictions",()=>{
  const rs=records("SIG-AGRA-001").filter(r=>"sanctioned" in r && "completed" in r && "occupied" in r);
  expect(rs.every(r=>"lgd_code" in r&&r.lgd_code==="249062")).toBe(true);
  expect(rs.reduce((a,r)=>a+r.sanctioned,0)).toBe(38279);expect(rs.reduce((a,r)=>a+r.completed,0)).toBe(38471);expect(rs.reduce((a,r)=>a+r.occupied,0)).toBe(39055);
  const j=rs.find(r=>"vertical" in r&&r.vertical==="JnNURM");expect(j).toBeDefined();expect(j?.sanctioned).toBe(0);expect(j?.completed).toBe(3135);expect(j?.occupied).toBe(3719);
});
test("LGD state signal attaches selected Uttar Pradesh records with all three Delhi conflicts",()=>{
  const rs=records("SIG-AGRA-002").filter(r=>"conflicts" in r);expect(rs).toHaveLength(3);
  for(const r of rs){expect(r.state).toBe("UTTAR PRADESH");expect(r.lgd_code).toBe("249062");expect(r.conflicts).toHaveLength(1);expect(r.conflicts[0]?.source_row.state).toBe("DELHI");}
});
test("monument signal attaches 68 unlocated rows: 60 missing and 8 null island",()=>{
  const rs=records("SIG-AGRA-003").filter(r=>"geo_status" in r);expect(rs).toHaveLength(68);expect(rs.filter(r=>r.geo_status==="missing")).toHaveLength(60);expect(rs.filter(r=>r.geo_status==="null-island")).toHaveLength(8);expect(rs.every(r=>!r.located&&r.coordinate===null)).toBe(true);
  for(const name of ["taj", "agra fort", "fatehpur", "akbar", "itimad"]){expect(rs.some(r=>`${r.name_en}`.toLowerCase().includes(name))).toBe(true);}
});
test("ATM signal attaches exactly 18 records at two unchanged coordinate pairs",()=>{
  const rs=records("SIG-AGRA-004").filter(r=>"coordinate" in r);expect(rs).toHaveLength(18);const groups=new Map<string,number>();for(const r of rs){const key=JSON.stringify(r.coordinate);groups.set(key,(groups.get(key)??0)+1);}expect([...groups.values()].sort((a,b)=>a-b)).toEqual([7,11]);
});
test("overlay signal attaches both buffers and all 7437 land use records with supplied per-layer CRS and no invented geometry",()=>{
  const rs=records("SIG-AGRA-005");expect(rs).toHaveLength(7445);expect(AGRA_BUFFER_RECORDS).toHaveLength(8);expect(rs.every(r=>"crs" in r&&(r.crs==="WGS_1984_UTM_Zone_43N"||r.crs==="WGS_1984_UTM_Zone_44N")&&"geometry" in r&&r.geometry===null)).toBe(true);expect(AGRA_BUFFER_RECORDS.filter(r=>r.source_layer==="Buffer_Tajmahal")).toHaveLength(5);expect(AGRA_BUFFER_RECORDS.filter(r=>r.source_layer==="Buffer_Yamuna")).toHaveLength(3);
});
test("transport signal attaches both source sets and refuses unsupported name identity joins",()=>{
  const rs=records("SIG-AGRA-006");expect(rs).toHaveLength(58);expect(rs.filter(r=>r.source_id==="SRC-AGRA-MRTS-STATIONS")).toHaveLength(28);expect(rs.every(r=>"government_station_id" in r&&r.government_station_id===null)).toBe(true);expect(AGRA_STATION_MATCHES.filter(m=>m.match_confidence==="exact")).toHaveLength(14);expect(AGRA_STATION_MATCHES.every(m=>!m.identity_confirmed)).toBe(true);
});