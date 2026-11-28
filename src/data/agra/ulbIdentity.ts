import { AGRA_SVANIDHI_RECORDS } from "./svanidhi";
import { AGRA_PMAYU_PROJECTS } from "./pmayuProjects";

export const ULB_IDENTITY_REGIMES = [
  { scheme: "PMAY-U", fields: ["LGDCode", "DistrictLGCode", "CityCode"], regime: "LGD", note: "LGD, as prescribed", crosswalk_required: false },
  { scheme: "PM-SVANidhi", fields: ["localbodyCode", "stateCode"], regime: "LGD", note: "LGD, but 84 codes collide across states", crosswalk_required: false },
  { scheme: "AMRUT 2.0", fields: ["city_census", "state_census"], regime: "Census", note: "Census codes, NOT LGD", crosswalk_required: true },
  { scheme: "Agra POI", fields: ["names only"], regime: "No code", note: "No code at all", crosswalk_required: false },
  { scheme: "Agra MRTS", fields: ["names only"], regime: "No code", note: "No code at all", crosswalk_required: false },
] as const;

/** User-supplied national measurements, not recalculated from Agra-only source rows. */
export const ULB_IDENTITY_MEASUREMENTS = {
  provenance: "supplied_national_comparison",
  shared_lgd_codes: 3882,
  state_agreement_codes: 3814,
  state_agreement_percent: 3814 / 3882 * 100,
  name_matches: 0,
  name_comparison_rows: 251,
  name_comparison_state: null,
  svanidhi_cross_state_collisions: 84,
  affected_multistate_codes: 64,
  reporting_period: null,
  crosswalk_available: false,
} as const;

export const AGRA_ULB_IDENTITY_EXAMPLE = {
  lgd_code: "249062",
  name: "Agra Municipal Corporation",
  selected_state: "UTTAR PRADESH",
  projects: AGRA_PMAYU_PROJECTS.filter(r=>r.lgd_code==="249062"),
  loans: AGRA_SVANIDHI_RECORDS.filter(r=>r.lgd_code==="249062"),
};