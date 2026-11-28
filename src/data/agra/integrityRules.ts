export type IntegrityStatus = "pass" | "fail" | "not_applicable";
export type AttributeMap = Readonly<Record<string, unknown>>;

export function subtotalFields(row: AttributeMap): string[] {
  return Object.entries(row).filter(([,v])=>typeof v === "string" && /^(?:grand[\s_-]*)?(?:sub[\s_-]*)?total(?:\s+(?:row|all|houses|projects))?$/i.test(v.trim())).map(([k])=>k);
}
export function numericStringFields(row: AttributeMap, numericFields: readonly string[]): string[] {
  return numericFields.filter(k=>row[k]!==null && row[k]!==undefined && typeof row[k]!=="number");
}
export function isIsoDate(value: unknown): boolean {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value;
}
export function jurisdictionIssue(lgd:unknown,state:unknown,expected:Readonly<Record<string,string>>):string|null{
  if(typeof lgd!=="string"||!expected[lgd])return "LGD code missing or not in the loaded LGD reference";
  if(typeof state!=="string"||state.trim().toUpperCase()!==expected[lgd]?.toUpperCase())return "State label missing or inconsistent with LGD reference";
  return null;
}
/** Exact decimal conversion avoids rounding near-multiples into a fan-out signature. */
function decimal(value:unknown):{n:bigint;scale:number}|null{
  if(typeof value!=="string" && typeof value!=="number")return null;
  const match=/^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(String(value));
  if(!match?.[2])return null;
  const fraction=match[3]??"";
  const exponent=Number(match[4]??0);
  if(!Number.isSafeInteger(exponent)||Math.abs(exponent)>100)return null;
  return {n:BigInt(`${match[1]==="-"?"-":""}${match[2]}${fraction}`),scale:fraction.length-exponent};
}
export function integerMultiplePairs(row:AttributeMap,fields:readonly string[]):string[]{
  const result:string[]=[];
  for(let i=0;i<fields.length;i++)for(let j=i+1;j<fields.length;j++){
    const aKey=fields[i],bKey=fields[j];if(!aKey||!bKey)continue;
    const a=decimal(row[aKey]),b=decimal(row[bKey]);if(!a||!b||a.n<=0n||b.n<=0n)continue;
    const scale=Math.max(a.scale,b.scale);
    const an=a.n*10n**BigInt(scale-a.scale),bn=b.n*10n**BigInt(scale-b.scale);
    if(an>=bn && an%bn===0n)result.push(`${aKey} = ${an/bn} × ${bKey}`);
    else if(bn>an && bn%an===0n)result.push(`${bKey} = ${bn/an} × ${aKey}`);
  }
  return result;
}
export function sourceFormatIssue(content:string,extension:string):string|null{
  const text=content.replace(/^\uFEFF/,"").trimStart();
  if(/<(?:!doctype\s+html|html|head|body|table)\b/i.test(text))return "HTML content masquerading as a data file";
  if(extension==="tsv" && !text.split(/\r?\n/)[0]?.includes("\t"))return "TSV header has no tab delimiters";
  if(extension==="xls" && !content.startsWith("\u00d0\u00cf\u0011\u00e0\u00a1\u00b1\u001a\u00e1"))return "No genuine XLS compound-file signature";
  if(extension==="xlsx" && !content.startsWith("PK\u0003\u0004"))return "No XLSX ZIP signature";
  if(!["tsv","xls","xlsx"].includes(extension))return "Format cannot be verified by this signature check";
  return null;
}
export function coordinateIssues(source:AttributeMap,latKey:string,lonKey:string,retained?:{latitude:unknown;longitude:unknown}):string[]{
  const lat=source[latKey],lon=source[lonKey];
  if(lat===null||lon===null||lat===undefined||lon===undefined||lat===""||lon==="")return [];
  const issues:string[]=[];
  if(!Number.isFinite(Number(lat))||!Number.isFinite(Number(lon))||Math.abs(Number(lat))>90||Math.abs(Number(lon))>180)issues.push("Invalid coordinate range");
  if(Number(lat)===0 && Number(lon)===0)issues.push("Source coordinates are 0,0");
  if(retained && (lat!==retained.latitude||lon!==retained.longitude))issues.push("Coordinate source precision changed");
  return issues;
}
const aadhaarKey=/(?:aadha+a?r|aadhar|uidai|^uid$)/i;
const personalKey=/(?:beneficiary[_\s-]*name|applicant[_\s-]*name|person[_\s-]*name|date[_\s-]*of[_\s-]*birth|^dob$|personal[_\s-]*(?:phone|email|address)|household[_\s-]*(?:address|latitude|longitude)|dwelling[_\s-]*(?:address|latitude|longitude))/i;
export function sensitiveFields(value:unknown,kind:"aadhaar"|"personal",path=""):string[]{
  if(value===null||value===undefined)return [];
  if(Array.isArray(value))return value.flatMap((v,i)=>sensitiveFields(v,kind,`${path}[${i}]`));
  if(typeof value==="object")return Object.entries(value).flatMap(([k,v])=>{
    const child=path?`${path}.${k}`:k;
    const flagged=(kind==="aadhaar"?aadhaarKey:personalKey).test(k) && v!==null && v!=="";
    return [...(flagged?[child]:[]),...sensitiveFields(v,kind,child)];
  });
  // Twelve-digit candidates, including spaced forms, are flagged rather than printed.
  if(kind==="aadhaar" && /(?:^|[^\d.])\d{4}[ -]?\d{4}[ -]?\d{4}(?:$|[^\d.])/.test(String(value)))return [path];
  return [];
}
export function redactSensitive(value:unknown):unknown{
  if(sensitiveFields(value,"aadhaar").length||sensitiveFields(value,"personal").length)return "Sensitive payload withheld; record ID and offending field paths only.";
  return value;
}