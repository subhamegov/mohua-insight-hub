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
export function aggregateFailures(population:number,tables:readonly {id:string;rows:readonly Readonly<Record<string,unknown>>[];withheld_row_count:number}[]):string[]{
  const issues:string[]=[];
  if(population!==25596)issues.push("Source population must be 25,596.");
  if(!tables.length)issues.push("No aggregate tables supplied.");
  for(const table of tables){
    const counts=table.rows.map(r=>Number(r['houses']));
    if(counts.some(n=>!Number.isSafeInteger(n)||n<10))issues.push(`${table.id}: invalid count or a cell below 10.`);
    const total=counts.reduce((sum,n)=>sum+n,0);
    if(total!==25596)issues.push(`${table.id}: published sum ${total}, expected 25596.`);
    if(table.withheld_row_count)issues.push(`${table.id}: withheld rows prevent complete published reconciliation.`);
  }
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