import { isIsoDate } from "../src/data/agra/integrityRules";

export interface AssertionResult {id:string;label:string;passed:boolean;detail:string}
export function assertion(id:string,label:string,failures:readonly string[]):AssertionResult {
  return {id,label,passed:failures.length===0,detail:failures.length?`${failures.length} issue(s): ${failures.slice(0,4).join("; ")}`:"All checked records satisfy this assertion."};
}
export function verificationExitCode(results:readonly AssertionResult[]):number{return results.length>0&&results.every(r=>r.passed)?0:1;}
export function exactCount(actual:number,expected:number,label:string):string[]{return actual===expected?[]:[`${label}: expected ${expected}, loaded ${actual}`];}
export function recordEvidenceFailures(records:readonly Readonly<Record<string,unknown>>[],registry:ReadonlySet<string>):{sources:string[];types:string[]}{
  const sources:string[]=[],types:string[]=[];
  records.forEach((r,i)=>{
    const ids=Array.isArray(r['source_ids'])?r['source_ids']:[r['source_id']];
    if(!ids.length||ids.some(id=>typeof id!=="string"||!registry.has(id)))sources.push(`Record ${i+1}: source id missing/unresolved.`);
    if(r['record_type']!=="VERIFIED"&&r['record_type']!=="DERIVED")types.push(`Record ${i+1}: record type must be VERIFIED or DERIVED.`);
  });
  return {sources,types};
}
export function jurisdictionLgdFailures(records:readonly {id:string;lgd_code:string|null|undefined}[],allowedLgds:ReadonlySet<string>):string[]{
  return records.flatMap(r=>typeof r.lgd_code==="string"&&allowedLgds.has(r.lgd_code)?[]:[`${r.id}: missing or unrecognised LGD code.`]);
}
export function isoDateFailures(records:readonly {id:string;dates:Readonly<Record<string,unknown>>}[]):string[]{
  const issues:string[]=[];
  for(const r of records){
    for(const [field,value] of Object.entries(r.dates)){
      if(value!==null&&value!==undefined&&!isIsoDate(value))issues.push(`${r.id}.${field}: non-ISO date.`);
    }
  }
  return issues;
}
export function typedNumericFailures(records:readonly {id:string;fields:Readonly<Record<string,unknown>>}[]):string[]{
  const issues:string[]=[];
  for(const r of records){
    for(const [field,value] of Object.entries(r.fields)){
      if(value!==null&&value!==undefined&&(typeof value!=="number"||!Number.isFinite(value)))issues.push(`${r.id}.${field}: expected number, got ${typeof value}.`);
    }
  }
  return issues;
}
export function mapLayerCrsFailures(layers:readonly {layer:string;crs:string|null|undefined}[]):string[]{
  return layers.flatMap(l=>typeof l.crs==="string"&&l.crs.trim().length>0?[]:[`${l.layer}: missing CRS declaration.`]);
}
export function aggregateFailures(
  meta:{source_population:number;source_geocoded:number;minimum_houses:number},
  tables:readonly {id:string;source_total:number;withheld_row_count:number;rows:readonly Readonly<Record<string,unknown>>[]}[]
):string[]{
  const issues:string[]=[];
  if(meta.source_population!==25596)issues.push("Source population must be 25,596.");
  if(meta.minimum_houses<10)issues.push("Disclosure threshold must be at least 10 houses.");
  if(meta.source_geocoded<0||meta.source_geocoded>meta.source_population)issues.push("Geocoded count cannot exceed source population.");
  if(!tables.length)issues.push("No aggregate tables supplied.");
  const ungeocoded=meta.source_population-meta.source_geocoded;
  let hasFullTable=false;
  for(const table of tables){
    const counts=table.rows.map(r=>Number(r['houses']));
    if(counts.some(n=>!Number.isSafeInteger(n)||n<10))issues.push(`${table.id}: invalid count or a cell below 10.`);
    const published=counts.reduce((sum,n)=>sum+n,0);
    const unpublished=table.source_total-published;
    const unaccountedLocated=meta.source_geocoded-table.source_total;
    if(unpublished<0||unaccountedLocated<0)issues.push(`${table.id}: published/source totals exceed geocoded population.`);
    if(table.withheld_row_count===0&&unpublished!==0)issues.push(`${table.id}: unpublished houses without withheld rows.`);
    if(table.withheld_row_count>0&&unpublished<=0)issues.push(`${table.id}: withheld rows declared with zero unpublished houses.`);
    const accounted=published+unpublished+unaccountedLocated+ungeocoded;
    if(accounted!==25596)issues.push(`${table.id}: accounted total ${accounted}, expected 25596.`);
    if(published+ungeocoded===25596&&table.withheld_row_count===0)hasFullTable=true;
  }
  if(tables.length&&!hasFullTable)issues.push("No aggregate table reconciles published rows plus ungeocoded records to 25,596 without withholding.");
  return issues;
}
export function forbiddenIdentityPaths(value:unknown,path=""):string[]{
  if(value===null||value===undefined||value==="")return [];
  if(Array.isArray(value))return value.flatMap((v,i)=>forbiddenIdentityPaths(v,`${path}[${i}]`));
  if(typeof value!=="object")return [];
  const forbidden=/(?:(?:beneficiary|applicant)[_\s-]*(?:name|code|id|address|latitude|longitude|lat|lon|coordinate)|(?:dwelling|household|person)[_\s-]*(?:name|address|latitude|longitude|lat|lon|coordinate))/i;
  return Object.entries(value).flatMap(([key,v])=>{
    const next=path?`${path}.${key}`:key;
    const individualContext=/(?:beneficiaries|beneficiary[_-]?records|dwelling[_-]?records|household[_-]?records)/i.test(path);
    const contextual=individualContext&&/^(?:name|code|id|address|lat|latitude|lon|lng|longitude|coordinates?)$/i.test(key);
    return [...((forbidden.test(key)||contextual)&&v!==null&&v!==""?[next]:[]),...forbiddenIdentityPaths(v,next)];
  });
}