// Build-time only. Never imported into the application or Worker graph.
import {readdir,readFile} from "node:fs/promises";
import {join,relative} from "node:path";
import ts from "typescript";
import {assertNoPersonalImport,assertNoPersonalSourceImports} from "../build/privacyImportGuard";
import {assertion,exactCount,aggregateFailures,forbiddenIdentityPaths,recordEvidenceFailures,verificationExitCode,type AssertionResult} from "../build/agraVerificationRules";
import {AGRA_SOURCE_REGISTRY} from "../src/data/agra/sourceRegistry";
import {AGRA_PMAYU_PROJECTS,agraHousingIssues} from "../src/data/agra/pmayuProjects";
import {AGRA_POI_ASSETS} from "../src/data/agra/poi";
import {AGRA_MRTS_STATIONS,AGRA_MASTERPLAN_STATIONS} from "../src/data/agra/transport";
import {AGRA_LAND_USE} from "../src/data/agra/landUse";
import {AGRA_ROADS} from "../src/data/agra/roads";
import {AGRA_GEOGRAPHY_FEATURES} from "../src/data/agra/referenceGeography";
import {AGRA_SVANIDHI_RECORDS} from "../src/data/agra/svanidhi";
import {AGRA_AGGREGATES,AGRA_AGGREGATE_TABLES} from "../src/data/agra/pmayuAggregates";
import {AGRA_BUFFER_RECORDS,AGRA_DECISION_SIGNALS} from "../src/data/agra/signals";
import {AGRA_RELATIONSHIPS} from "../src/data/agra/relationships";
import {AGRA_INTEGRITY_RECORDS,runAgraIntegrity} from "../src/data/agra/integrity";
import {AGRA_MASTERPLAN_LAYERS} from "../src/data/agra/masterPlanCrs";

const results:AssertionResult[]=[];
const root=process.cwd();
const privacy:string[]=[];
// Dependencies, repository internals and generated output are not authored project files.
const excluded=new Set(["node_modules",".git",".jj",".lovable",".oj-cache","dist","dist-ssr",".output",".tanstack",".vite","coverage",".nitro",".wrangler"]);
async function scan(directory:string):Promise<void>{
  for(const entry of await readdir(directory,{withFileTypes:true})){
    if(excluded.has(entry.name))continue;
    const path=join(directory,entry.name),name=relative(root,path);
    if(entry.isSymbolicLink()){privacy.push(`${name}: symlink cannot establish source privacy.`);continue;}
    if(entry.isDirectory()){await scan(path);continue;}
    try{assertNoPersonalImport(name);}catch{privacy.push(`${name}: forbidden filename.`);}
    const bytes=await readFile(path);
    const text=bytes.toString("utf8");
    if(entry.name.endsWith(".json")){
      try{for(const field of forbiddenIdentityPaths(JSON.parse(text)))privacy.push(`${name}: forbidden identity field ${field} (value withheld).`);}catch{privacy.push(`${name}: JSON could not be inspected.`);}
    }else if(/\.(?:csv|tsv)$/.test(entry.name)){
      const header=text.split(/\r?\n/)[0]??"";
      if(/(?:beneficiary|dwelling|household)[_\s-]*(?:name|code|id|latitude|longitude|coordinate)/i.test(header))privacy.push(`${name}: forbidden identity column (values withheld).`);
    }else if(/\.[cm]?[jt]sx?$/.test(entry.name)){
      try{assertNoPersonalSourceImports(text);}catch{privacy.push(`${name}: forbidden source import.`);}
      if(entry.name.endsWith(".test.ts"))continue; // Fixture literals are not held beneficiary records; actual imports were checked above.
      const source=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
      function visit(node:ts.Node):void{
        if(ts.isPropertyAssignment(node)){
          const key=ts.isIdentifier(node.name)||ts.isStringLiteral(node.name)?node.name.text:"";
          if(forbiddenIdentityPaths({[key]:node.initializer.kind===ts.SyntaxKind.NullKeyword?null:"present"}).length)privacy.push(`${name}: forbidden authored identity field (value withheld).`);
        }
        ts.forEachChild(node,visit);
      }
      visit(source);
    }
    // Identity-bearing data in opaque files cannot be proven absent; fail closed.
    if(/\.(?:xlsx?|zip|parquet|shp|dbf|pdf)$/i.test(entry.name))privacy.push(`${name}: opaque document/archive requires an approved privacy-safe extraction; absence of individual records is unverified.`);
  }
}
await scan(root);
// Prevent new data modules from escaping the canonical-record catalogue below.
const classifiedModules=new Set(["beneficiaryDensity.ts","beneficiaryDensitySource.ts","figureProvenance.ts","integrity.ts","integrityRules.ts","landUse.ts","landUseChoropleth.ts","mapLayerControls.ts","masterPlanCrs.ts","missionRegistry.ts","overview.ts","pmayuAggregates.ts","pmayuProjects.ts","poi.ts","poiMap.ts","qualityReport.ts","referenceGeography.ts","relationships.ts","reprojection.ts","roads.ts","signals.ts","sourceRegistry.ts","svanidhi.ts","transport.ts","ulbIdentity.ts"]);
const newModules=(await readdir(join(root,"src/data/agra"))).filter(name=>name.endsWith(".ts")&&!name.endsWith(".test.ts")&&!classifiedModules.has(name));
if(newModules.length)privacy.push(...newModules.map(name=>`${name}: unclassified data module; register and verify its canonical records before publication.`));
results.push(assertion("privacy","No individual beneficiary fields or PERSONAL files/imports in authored project files",privacy));
const registry=new Set<string>(AGRA_SOURCE_REGISTRY.map(s=>s.source_id));
const records:Readonly<Record<string,unknown>>[]=[...AGRA_PMAYU_PROJECTS,...AGRA_POI_ASSETS,...AGRA_MRTS_STATIONS,...AGRA_MASTERPLAN_STATIONS,...AGRA_LAND_USE.records,...AGRA_ROADS,...AGRA_GEOGRAPHY_FEATURES.map(f=>f.properties),...AGRA_SVANIDHI_RECORDS,...AGRA_BUFFER_RECORDS,...AGRA_DECISION_SIGNALS,...AGRA_RELATIONSHIPS,AGRA_AGGREGATES];
const evidence=recordEvidenceFailures(records,registry);
results.push(assertion("sources","Every canonical Agra record resolves its source registry",evidence.sources));
results.push(assertion("types","Every canonical Agra record is VERIFIED or DERIVED",evidence.types));
results.push(assertion("jurisdiction","Every jurisdiction record carries an LGD code",AGRA_INTEGRITY_RECORDS.filter(r=>r.jurisdiction&&!r.jurisdiction.lgd).map(r=>`${r.id}: LGD not supplied.`)));
const integrity=runAgraIntegrity();
for(const [id,label,checkId] of [["dates","Every date, including preserved source dates, is ISO-8601","AGRA-CHECK-03"],["numeric","Every numeric field, including preserved source attributes, is numeric","AGRA-CHECK-02"],["crs","Every loaded map layer declares a CRS","AGRA-CHECK-08"]]){
  const check=integrity.find(c=>c.id===checkId);
  results.push(assertion(id??"unknown",label??"Unknown check",check?check.findings.map(f=>`${f.record_id}: ${f.reasons.join(" ")}`):["Required integrity check missing."]));
}
const missingCatalogue=AGRA_MASTERPLAN_LAYERS.filter(l=>!l.crs).map(l=>l.layer);
if(missingCatalogue.length)results.push(assertion("catalogue-crs","Master Plan CRS catalogue is complete",missingCatalogue));
results.push(assertion("housing-flags","Housing inequalities have their exact consistency flags",AGRA_PMAYU_PROJECTS.filter(p=>JSON.stringify(p.data_issues)!==JSON.stringify(agraHousingIssues(p))).map(p=>`${p.project_id}: consistency flags missing or incorrect.`)));
const rawWater=join(root,"src/data/agra/raw/water_bodies.json");
let waterCount=0;
try{const water=JSON.parse(await readFile(rawWater,"utf8"));waterCount=Array.isArray(water)?water.length:0;}catch{/* Absence is a failure, never a catalogue count substituted for records. */}
results.push(assertion("counts","Exact requested Agra record counts and separate station lists",[
 ...exactCount(AGRA_PMAYU_PROJECTS.length,27,"projects"),...exactCount(AGRA_POI_ASSETS.length,417,"assets"),...exactCount(AGRA_POI_ASSETS.filter(a=>a.located).length,348,"located assets"),...exactCount(AGRA_MRTS_STATIONS.length,28,"MRTS"),...exactCount(AGRA_MASTERPLAN_STATIONS.length,30,"master-plan stations"),...exactCount(AGRA_LAND_USE.records.length,7437,"land-use attributes"),...exactCount(AGRA_ROADS.length,487,"roads"),...exactCount(AGRA_GEOGRAPHY_FEATURES.length,162,"geography"),...exactCount(waterCount,229,"loaded water bodies"),
 ...(AGRA_MRTS_STATIONS.some(s=>AGRA_MASTERPLAN_STATIONS.some(p=>p.id===s.id))?["Station source sets share an application identifier."]:[])
]));
results.push(assertion("aggregate","Published aggregate reconciles to 25,596 and every cell has at least 10",aggregateFailures(AGRA_AGGREGATES.source_population,AGRA_AGGREGATE_TABLES)));
console.log("Agra mandatory publication verification — "+new Date().toISOString());
for(const result of results)console.log(`${result.passed?"PASS":"FAIL"} ${result.id}: ${result.label} — ${result.detail}`);
console.log(`${results.filter(r=>r.passed).length} pass / ${results.filter(r=>!r.passed).length} fail. No bypass flag is supported.`);
process.exitCode=verificationExitCode(results);