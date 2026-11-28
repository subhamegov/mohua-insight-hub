import {readBeneficiaryDensity} from "./beneficiaryDensity";
// Exact optional file match: absence produces an empty map, not an unresolved import.
// No wildcard dataset discovery or alternative record families are permitted.
const supplied=import.meta.glob<unknown>("./raw/pmayu_aggregates.json",{eager:true,import:"default"});
export const AGRA_BENEFICIARY_DENSITY=readBeneficiaryDensity(supplied["./raw/pmayu_aggregates.json"]);