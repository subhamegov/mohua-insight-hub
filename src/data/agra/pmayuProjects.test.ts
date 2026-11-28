/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { AGRA_PMAYU_PROJECTS, AGRA_SHARED_PROJECTS, agraHousingIssues, parseAgraApprovalDate } from "./pmayuProjects";
import { agraSourceById } from "./sourceRegistry";
import raw from "./raw/pmayu_projects.json";

describe("Agra PMAY-U source contract", () => {
  test("loads exactly 27 distinct row IDs, preserving repeated AHP rows", () => {
    expect(AGRA_PMAYU_PROJECTS).toHaveLength(27);
    expect(new Set(AGRA_PMAYU_PROJECTS.map((p) => p.project_id)).size).toBe(27);
    expect(AGRA_PMAYU_PROJECTS.filter((p) => p.vertical === "AHP")).toHaveLength(7);
  });
  test.each([["249062", 21], ["770109", 4], ["277255", 2]] as const)("LGD %s retains %i records", (lgd, count) => {
    expect(AGRA_PMAYU_PROJECTS.filter((p) => p.lgd_code === lgd)).toHaveLength(count);
  });
  test("both day-first date formats become ISO dates without corrections", () => {
    expect(parseAgraApprovalDate("27/12/2017")).toBe("2017-12-27");
    expect(parseAgraApprovalDate("13-09-2024")).toBe("2024-09-13");
    expect(parseAgraApprovalDate("31-03-2014")).toBe("2014-03-31");
    expect(() => parseAgraApprovalDate("31/02/2024")).toThrow();
  });
  test("progress, service readiness and geometry remain null on every record", () => {
    for (const p of AGRA_PMAYU_PROJECTS) {
      expect(p.physical_progress_percentage).toBeNull();
      expect(p.financial_progress_percentage).toBeNull();
      expect(p.service_readiness).toBeNull();
      expect(p.geometry).toBeNull();
    }
  });
  test("raw values and decimal cost text are preserved row for row", () => {
    AGRA_PMAYU_PROJECTS.forEach((p, i) => {
      const row = raw[i];
      if (!row) throw new Error(`Missing raw row ${i}`);
      expect(p.raw_attributes).toEqual(row);
      expect(p.sanctioned).toBe(Number(row.sanctioned));
      expect(p.completed).toBe(Number(row.completed));
      expect(p.occupied).toBe(Number(row.occupied));
      expect(p.project_cost_text).toBe(row.project_cost);
      expect(p.project_cost_unit).toBe("Source units (unconfirmed)");
      expect(Object.keys(p.raw_attributes)).not.toContain("HousesYettoGrounded");
    });
  });
  test("zero AHP counts and the inconsistent JnNURM figures are retained", () => {
    expect(AGRA_PMAYU_PROJECTS.filter((p) => p.vertical === "AHP").every((p) => p.sanctioned === 0 && p.completed === 0)).toBe(true);
    const legacy = AGRA_PMAYU_PROJECTS.find((p) => p.mission === "JnNURM");
    if (!legacy) throw new Error("Missing JnNURM source record");
    expect([legacy.sanctioned, legacy.completed, legacy.occupied]).toEqual([0, 3135, 3719]);
    expect(legacy.data_issues).toHaveLength(2);
    expect(agraHousingIssues({ sanctioned: 1, completed: 1, occupied: 1 })).toEqual([]);
  });
  test("all records are public government extracts with the specified source and date", () => {
    for (const p of AGRA_PMAYU_PROJECTS) {
      expect(p.city_id).toBe("CITY-AGRA");
      expect(p.record_type).toBe("VERIFIED");
      expect(p.data_classification).toBe("PUBLIC_GOVERNMENT");
      expect(p.provenance).toBe("government_records");
      expect(p.observation_date).toBe("2026-11-24");
      expect(p.source_id).toBe("SRC-AGRA-PMAYU-PROJECTS");
      expect(agraSourceById(p.source_id)?.url).toBeNull();
    }
  });
  test("shared navigation cannot convert unknown costs or invent locations and progress", () => {
    expect(AGRA_SHARED_PROJECTS).toHaveLength(27);
    for (const p of AGRA_SHARED_PROJECTS) {
      expect(p.sanctioned_cost).toBeNull();
      expect(p.sanctioned_cost_cr).toBeNull();
      expect(p.latitude).toBeNull();
      expect(p.longitude).toBeNull();
      expect(p.physical_progress_percentage).toBeNull();
      expect(p.financial_progress_percentage).toBeNull();
    }
  });
});