/// <reference types="bun" />
import {expect,test} from "bun:test";
import {housingFigure,loanFigure,landUseFigure,boundaryAreaFigure} from "./figureProvenance";
import {AGRA_PMAYU_PROJECTS} from "./pmayuProjects";
import {AGRA_SVANIDHI_RECORDS} from "./svanidhi";
test("housing sum cites the 21 LGD 249062 inputs and completed column, while a single row remains verified",()=>{
 const sum=housingFigure("completed");expect(sum.record_type).toBe("DERIVED");expect(sum.record_ids).toHaveLength(21);expect(sum.source_columns).toEqual(["completed"]);expect(sum.source_table).toBe("pmayu_projects.json");expect(sum.source_title).toBe("PMAY-U project extract");expect(sum.observation_date).toBe("2026-11-24");
 const p=AGRA_PMAYU_PROJECTS[0];if(!p)throw new Error("Missing project");expect(housingFigure("completed",p).record_type).toBe("VERIFIED");expect(housingFigure("completed",p).derivation).toBeNull();
});
test("loan funnel provenance retains unknown observation date and selected row; percentage cites both input columns",()=>{
 const r=AGRA_SVANIDHI_RECORDS.find(r=>r.lgd_code==="249062"&&r.term==="first");if(!r)throw new Error("Missing first-term row");
 expect(loanFigure(r,"eligible").source_columns).toEqual(["eligible"]);expect(loanFigure(r,"eligible").record_type).toBe("VERIFIED");expect(loanFigure(r,"eligible").observation_date).toBeNull();expect(loanFigure(r,"eligible").accessed_date).toBe("2026-11-24");
 expect(loanFigure(r,"disbursed_percent").source_columns).toEqual(["sanctioned","disbursed"]);expect(loanFigure(r,"disbursed_percent").record_type).toBe("DERIVED");
});
test("land-use total and classes resolve exact Area_Ha source inputs; boundary never inherits hectare units",()=>{
 const total=landUseFigure("area");expect(total.record_ids).toHaveLength(7437);expect(total.source_columns).toEqual(["Area_Ha"]);expect(total.source_table).toBe("masterplan-land-use-2031.tsv");expect(total.source_title).toBe("Agra Master Plan 2031 package");expect(total.observation_date).toBeNull();
 expect(landUseFigure("area","Agricultural Land").record_ids).toHaveLength(899);expect(landUseFigure("area","Agricultural Land").source_columns).toEqual(["Area_Ha","PLU_2031_9"]);expect(boundaryAreaFigure().source_columns).toEqual(["Area"]);expect(boundaryAreaFigure().record_type).toBe("VERIFIED");
});