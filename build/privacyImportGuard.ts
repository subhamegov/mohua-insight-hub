import type { Plugin } from "vite";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import ts from "typescript";

export function assertNoPersonalImport(id: string): void {
  const filename = id.replaceAll("\\", "/").split("/").pop()?.split(/[?#]/)[0] ?? "";
  if (filename.toUpperCase().includes("PERSONAL")) {
    throw new Error("Privacy safeguard: importing a file whose name contains PERSONAL is forbidden.");
  }
}

export function assertNoPersonalSourceImports(source: string): void {
  const parsed = ts.createSourceFile("privacy-check.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node: ts.Node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      assertNoPersonalImport(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(parsed) === "require" || node.expression.getText(parsed).startsWith("import.meta.glob"))) {
      for (const argument of node.arguments) {
        if (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) assertNoPersonalImport(argument.text);
        if (ts.isArrayLiteralExpression(argument)) for (const item of argument.elements) if (ts.isStringLiteral(item)) assertNoPersonalImport(item.text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(parsed);
}

async function scanAuthoredSources(directory: string): Promise<void> {
  const excluded = new Set(["node_modules", ".git", ".jj", ".lovable", "dist", ".output", ".tanstack", ".vite", "coverage"]);
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (excluded.has(entry.name) || entry.isSymbolicLink()) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await scanAuthoredSources(path);
    else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name) && !entry.name.endsWith(".gen.ts")) assertNoPersonalSourceImports(await readFile(path, "utf8"));
  }
}

/** Runs in every Vite environment, including transitive client and server imports. */
export function personalImportGuard(): Plugin {
  return {
    name: "reject-personal-data-imports",
    enforce: "pre",
    async buildStart() {
      await scanAuthoredSources(process.cwd());
    },
    async resolveId(source, importer, options) {
      assertNoPersonalImport(source);
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (resolved) assertNoPersonalImport(resolved.id);
      return resolved;
    },
    load(id) {
      assertNoPersonalImport(id);
      return null;
    },
  };
}