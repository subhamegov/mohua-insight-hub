/// <reference types="bun" />
import { expect, test } from "bun:test";
import { assertNoPersonalImport, assertNoPersonalSourceImports, personalImportGuard } from "./privacyImportGuard";
import { rolldown } from "rolldown";

test("rejects PERSONAL in filenames, case-insensitively and with query suffixes", () => {
  for (const id of ["/data/PERSONAL.tsv", "./beneficiary_personal.json?raw", "C:\\data\\PERSONAL.csv"]) {
    expect(() => assertNoPersonalImport(id)).toThrow("Privacy safeguard");
  }
  expect(() => assertNoPersonalImport("/data/pmayu_aggregates.json")).not.toThrow();
});

test("build import graph rejects transitive PERSONAL files", async () => {
  await expect((async () => {
    const bundle = await rolldown({
    input: "entry",
    plugins: [personalImportGuard(), {
      name: "virtual-test-modules",
      resolveId: (id) => id,
      load: (id) => id === "entry" ? 'import "intermediate";' : id === "intermediate" ? 'import "PRIVATE_PERSONAL.json";' : "export default {};",
    }],
    });
    try { await bundle.generate({ format: "es" }); }
    finally { await bundle.close(); }
  })()).rejects.toThrow("Privacy safeguard");
});

test("authored-source scan catches static, dynamic, require, re-export and glob imports", () => {
  for (const source of [
    'import data from "./PERSONAL.json";',
    'const data = import("./PERSONAL.json");',
    'const data = require("./PERSONAL.json");',
    'export { data } from "./PERSONAL.ts";',
    'const data = import.meta.glob(["./PERSONAL*.json"]);',
  ]) expect(() => assertNoPersonalSourceImports(source)).toThrow("Privacy safeguard");
  expect(() => assertNoPersonalSourceImports('const warning = "Never import PERSONAL files";')).not.toThrow();
});