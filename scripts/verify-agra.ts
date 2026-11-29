// Build-time only. Never imported into the application or Worker graph.
import {readdir,readFile} from "node:fs/promises";
import {join,relative} from "node:path";
import ts from "typescript";
import {assertNoPersonalImport,assertNoPersonalSourceImports} from "../build/privacyImportGuard";
import {assertion,exactCount,aggregateFailures,forbiddenIdentityPaths,isoDateFailures,jurisdictionLgdFailures,mapLayerCrsFailures,recordEvidenceFailures,typedNumericFailures,verificationExitCode,type AssertionResult} from "../build/agraVerificationRules";
import {AGRA_SOURCE_REGISTRY} from "../src/data/agra/sourceRegistry";
import {AGRA_PMAYU_PROJECTS,agraHousingIssues} from "../src/data/agra/pmayuProjects";
import {AGRA_POI_ASSETS,AGRA_SHARED_ASSETS} from "../src/data/agra/poi";
import {AGRA_MRTS_STATIONS,AGRA_MASTERPLAN_STATIONS} from "../src/data/agra/transport";
import {AGRA_LAND_USE} from "../src/data/agra/landUse";
import {AGRA_ROADS} from "../src/data/agra/roads";
import {AGRA_GEOGRAPHY_FEATURES} from "../src/data/agra/referenceGeography";
import {AGRA_SVANIDHI_RECORDS,AGRA_SVANIDHI_SOURCE_ROWS} from "../src/data/agra/svanidhi";
import {AGRA_AGGREGATES,AGRA_AGGREGATE_TABLES} from "../src/data/agra/pmayuAggregates";
import {AGRA_BUFFER_RECORDS,AGRA_DECISION_SIGNALS} from "../src/data/agra/signals";
import {AGRA_RELATIONSHIPS} from "../src/data/agra/relationships";
import {AGRA_WATER_BODIES} from "../src/data/agra/waterBodies";
import {AGRA_MASTERPLAN_LAYERS} from "../src/data/agra/masterPlanCrs";
import {AGRA_OFFICIAL_MAP_LAYERS} from "../src/data/agra/mapLayerControls";
import {cityProfile} from "../src/data/cities/registry";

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
const classifiedModules=new Set(["beneficiaryDensity.ts","beneficiaryDensitySource.ts","figureProvenance.ts","integrity.ts","integrityRules.ts","landUse.ts","landUseChoropleth.ts","mapLayerControls.ts","masterPlanCrs.ts","missionRegistry.ts","overview.ts","pmayuAggregates.ts","pmayuProjects.ts","poi.ts","poiMap.ts","qualityReport.ts","referenceGeography.ts","relationships.ts","reprojection.ts","roads.ts","signals.ts","sourceRegistry.ts","svanidhi.ts","transport.ts","ulbIdentity.ts","waterBodies.ts"]);
const newModules=(await readdir(join(root,"src/data/agra"))).filter(name=>name.endsWith(".ts")&&!name.endsWith(".test.ts")&&!classifiedModules.has(name));
if(newModules.length)privacy.push(...newModules.map(name=>`${name}: unclassified data module; register and verify its canonical records before publication.`));
results.push(assertion("privacy","No individual beneficiary fields or PERSONAL files/imports in authored project files",privacy));
const registry=new Set<string>(AGRA_SOURCE_REGISTRY.map(s=>s.source_id));
const records:Readonly<Record<string,unknown>>[]=[...AGRA_PMAYU_PROJECTS,...AGRA_POI_ASSETS,...AGRA_MRTS_STATIONS,...AGRA_MASTERPLAN_STATIONS,...AGRA_LAND_USE.records,...AGRA_ROADS,...AGRA_GEOGRAPHY_FEATURES.map(f=>f.properties),...AGRA_SVANIDHI_RECORDS,...AGRA_BUFFER_RECORDS,...AGRA_WATER_BODIES,...AGRA_DECISION_SIGNALS,...AGRA_RELATIONSHIPS,AGRA_AGGREGATES];
const evidence=recordEvidenceFailures(records,registry);
results.push(assertion("sources","Every canonical Agra record resolves its source registry",evidence.sources));
results.push(assertion("types","Every canonical Agra record is VERIFIED or DERIVED",evidence.types));
const profile=cityProfile("CITY-AGRA");
const agraLgds=new Set<string>([profile.lgd_code,...profile.additional_local_bodies.map(b=>b.lgd_code)].filter((v):v is string=>typeof v==="string"&&v.length>0));
const jurisdictionRecords=[
  {id:`LGD-AGRA-${profile.lgd_code??"missing"}`,lgd_code:profile.lgd_code},
  ...profile.additional_local_bodies.map(b=>({id:`LGD-AGRA-${b.lgd_code}`,lgd_code:b.lgd_code})),
  ...AGRA_PMAYU_PROJECTS.map(p=>({id:p.project_id,lgd_code:p.lgd_code})),
  ...AGRA_SVANIDHI_RECORDS.map(r=>({id:r.id,lgd_code:r.lgd_code})),
  ...AGRA_SVANIDHI_SOURCE_ROWS.map((r,i)=>({id:`LOAN-SOURCE-AGRA-${i+1}`,lgd_code:r.lgd})),
];
results.push(assertion("jurisdiction","Every Agra jurisdiction record carries an LGD code",jurisdictionLgdFailures(jurisdictionRecords,agraLgds)));
const datedRecords=[
  ...AGRA_PMAYU_PROJECTS.map(p=>({id:p.project_id,dates:{approved_date:p.approved_date,observation_date:p.observation_date}})),
  ...AGRA_POI_ASSETS.map(a=>({id:a.asset_id,dates:{accessed_date:a.accessed_date,observation_date:a.observation_date}})),
  ...AGRA_MRTS_STATIONS.map(s=>({id:s.id,dates:{accessed_date:s.accessed_date,observation_date:s.observation_date}})),
  ...AGRA_MASTERPLAN_STATIONS.map(s=>({id:s.id,dates:{accessed_date:s.accessed_date,observation_date:s.observation_date}})),
  ...AGRA_LAND_USE.records.map(r=>({id:r.id,dates:{accessed_date:r.accessed_date,observation_date:r.observation_date}})),
  ...AGRA_ROADS.map(r=>({id:r.id,dates:{accessed_date:r.accessed_date,observation_date:r.observation_date}})),
  ...AGRA_GEOGRAPHY_FEATURES.map(f=>({id:f.id,dates:{observation_date:f.properties.observation_date}})),
  ...AGRA_SVANIDHI_RECORDS.map(r=>({id:r.id,dates:{accessed_date:r.accessed_date,observation_date:r.observation_date}})),
  ...AGRA_BUFFER_RECORDS.map(r=>({id:r.id,dates:{accessed_date:r.accessed_date,observation_date:r.observation_date}})),
  ...AGRA_WATER_BODIES.map(r=>({id:r.id,dates:{accessed_date:r.accessed_date,observation_date:r.observation_date}})),
  ...AGRA_DECISION_SIGNALS.map(s=>({id:s.signal_id,dates:{accessed_date:s.accessed_date}})),
  ...AGRA_SOURCE_REGISTRY.map(s=>({id:s.source_id,dates:{accessed_date:s.accessed_date,publication_date:s.publication_date}})),
  {id:"AGG-AGRA",dates:{observation_date:AGRA_AGGREGATES.observation_date}},
];
results.push(assertion("dates","Every canonical Agra date is ISO-8601",isoDateFailures(datedRecords)));
const numericRecords=[
  ...AGRA_PMAYU_PROJECTS.map(p=>({id:p.project_id,fields:{sanctioned:p.sanctioned,completed:p.completed,occupied:p.occupied,project_cost:p.project_cost}})),
  ...AGRA_SVANIDHI_RECORDS.map(r=>({id:r.id,fields:{eligible:r.eligible,sanctioned:r.sanctioned,disbursed:r.disbursed,disbursed_amount:r.disbursed_amount}})),
  ...AGRA_SHARED_ASSETS.map(a=>({id:a.asset_id,fields:{latitude:a.latitude,longitude:a.longitude}})),
  ...AGRA_MRTS_STATIONS.map(s=>({id:s.id,fields:{latitude:s.latitude,longitude:s.longitude}})),
  ...AGRA_LAND_USE.records.map(r=>({id:r.id,fields:{area_ha:r.area_ha}})),
  ...AGRA_ROADS.map(r=>({id:r.id,fields:{width:r.width,length:r.length,right_of_way_width_m:r.right_of_way_width_m}})),
  ...AGRA_WATER_BODIES.map(r=>({id:r.id,fields:{shape_area:r.shape_area,shape_length:r.shape_length}})),
  {id:"AGG-AGRA",fields:{resolution_m:AGRA_AGGREGATES.resolution_m,minimum_houses:AGRA_AGGREGATES.minimum_houses,source_population:AGRA_AGGREGATES.source_population,source_geocoded:AGRA_AGGREGATES.source_geocoded}},
];
results.push(assertion("numeric","Every canonical Agra numeric field is a number, never a string",typedNumericFailures(numericRecords)));
const mapLayers=[
  ...AGRA_MASTERPLAN_LAYERS.map(l=>({layer:`catalogue:${l.layer}`,crs:l.crs})),
  ...AGRA_OFFICIAL_MAP_LAYERS.map(l=>({layer:`official:${l.layer}`,crs:l.crs})),
  ...AGRA_GEOGRAPHY_FEATURES.map(f=>({layer:`geography:${f.id}`,crs:f.properties.crs})),
  ...AGRA_LAND_USE.records.map(r=>({layer:`land-use:${r.id}`,crs:r.crs})),
  ...AGRA_ROADS.map(r=>({layer:`roads:${r.id}`,crs:r.crs})),
  ...AGRA_MASTERPLAN_STATIONS.map(s=>({layer:`plan-station:${s.id}`,crs:s.crs})),
  ...AGRA_BUFFER_RECORDS.map(b=>({layer:`buffer:${b.id}`,crs:b.crs})),
  ...AGRA_WATER_BODIES.map(w=>({layer:`water:${w.id}`,crs:w.crs})),
];
results.push(assertion("crs","Every Agra map layer and spatial feature declares a CRS",mapLayerCrsFailures(mapLayers)));
results.push(assertion("housing-flags","Housing inequalities have their exact consistency flags",AGRA_PMAYU_PROJECTS.filter(p=>JSON.stringify(p.data_issues)!==JSON.stringify(agraHousingIssues(p))).map(p=>`${p.project_id}: consistency flags missing or incorrect.`)));
results.push(assertion("counts","Exact requested Agra record counts and separate station lists",[
 ...exactCount(AGRA_PMAYU_PROJECTS.length,27,"projects"),...exactCount(AGRA_POI_ASSETS.length,417,"assets"),...exactCount(AGRA_POI_ASSETS.filter(a=>a.located).length,348,"located assets"),...exactCount(AGRA_MRTS_STATIONS.length,28,"MRTS"),...exactCount(AGRA_MASTERPLAN_STATIONS.length,30,"master-plan stations"),...exactCount(AGRA_LAND_USE.records.length,7437,"land-use attributes"),...exactCount(AGRA_ROADS.length,487,"roads"),...exactCount(AGRA_GEOGRAPHY_FEATURES.length,162,"geography"),...exactCount(AGRA_WATER_BODIES.length,229,"loaded water bodies"),
 ...(AGRA_MRTS_STATIONS.some(s=>AGRA_MASTERPLAN_STATIONS.some(p=>p.id===s.id))?["Station source sets share an application identifier."]:[])
]));
results.push(assertion("aggregate","Beneficiary aggregate reconciles to 25,596 with no cell below 10",aggregateFailures(AGRA_AGGREGATES,AGRA_AGGREGATE_TABLES)));
console.log("Agra mandatory publication verification — "+new Date().toISOString());
for(const result of results)console.log(`${result.passed?"PASS":"FAIL"} ${result.id}: ${result.label} — ${result.detail}`);
console.log(`${results.filter(r=>r.passed).length} pass / ${results.filter(r=>!r.passed).length} fail. No bypass flag is supported.`);
process.exitCode=verificationExitCode(results);