/// <reference types="bun" />
import { expect, test } from "bun:test";
import { ULB_IDENTITY_REGIMES as regimes, ULB_IDENTITY_MEASUREMENTS as measurements, AGRA_ULB_IDENTITY_EXAMPLE as agra } from "./ulbIdentity";

test("each scheme preserves its exact identifier fields and numbering regime",()=>{
  expect(regimes).toHaveLength(5);
  expect(regimes.find(r=>r.scheme==="PMAY-U")?.fields).toEqual(["LGDCode","DistrictLGCode","CityCode"]);
  expect(regimes.find(r=>r.scheme==="PM-SVANidhi")?.fields).toEqual(["localbodyCode","stateCode"]);
  expect(regimes.find(r=>r.scheme==="AMRUT 2.0")?.fields).toEqual(["city_census","state_census"]);
  expect(regimes.filter(r=>r.regime==="No code").map(r=>r.scheme)).toEqual(["Agra POI","Agra MRTS"]);
});
test("AMRUT Census identifiers require a missing crosswalk and cannot be treated as LGD",()=>{
  expect(regimes.find(r=>r.scheme==="AMRUT 2.0")?.regime).toBe("Census");
  expect(regimes.find(r=>r.scheme==="AMRUT 2.0")?.crosswalk_required).toBe(true);
  expect(measurements.crosswalk_available).toBe(false);
});
test("supplied national comparison retains all populations separately and derives 98.25 percent",()=>{
  expect(measurements.shared_lgd_codes).toBe(3882);expect(measurements.state_agreement_codes).toBe(3814);
  expect(Number(measurements.state_agreement_percent.toFixed(2))).toBe(98.25);
  expect(measurements.name_matches).toBe(0);expect(measurements.name_comparison_rows).toBe(251);
  expect(measurements.svanidhi_cross_state_collisions).toBe(84);expect(measurements.affected_multistate_codes).toBe(64);
  expect(measurements.shared_lgd_codes-measurements.state_agreement_codes).toBe(68);
  expect(measurements.provenance).toBe("supplied_national_comparison");
});
test("Agra worked example selects LGD 249062 Uttar Pradesh and retains Delhi zero rows",()=>{
  expect(agra.lgd_code).toBe("249062");expect(agra.projects).toHaveLength(21);expect(agra.loans).toHaveLength(3);
  for(const l of agra.loans){expect(l.state).toBe("UTTAR PRADESH");expect(l.lgd_code).toBe("249062");expect(l.conflicts[0]?.source_row.state).toBe("DELHI");expect(l.conflicts[0]?.figures.disbursed).toBe(0);}
  const first=agra.loans.find(l=>l.term==="first");expect(first?.eligible).toBe(3162);expect(first?.sanctioned).toBe(1255);expect(first?.disbursed).toBe(26);
});