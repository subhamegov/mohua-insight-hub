/// <reference types="bun" />
import {test,expect} from "bun:test";
import {spawnSync} from "node:child_process";
import {agraPublicationGate} from "./agraPublicationGate";
test("the real Agra routine reports every assertion and exits nonzero on actual source gaps",()=>{
  const run=spawnSync("bun",["scripts/verify-agra.ts"],{encoding:"utf8"});
  expect(run.status).toBe(1);
  for(const id of ["privacy","sources","types","jurisdiction","dates","numeric","crs","housing-flags","counts","aggregate"]){
    expect(run.stdout).toMatch(new RegExp(`(?:PASS|FAIL) ${id}:`));
  }
  expect(run.stdout).toContain("161 issue(s)");
  expect(run.stdout).toContain("9067 issue(s)");
  expect(run.stdout).toContain("27 issue(s)");
  expect(run.stdout).toContain("21 issue(s)");
  expect(run.stdout).toContain("expected 229, loaded 0");
  expect(run.stdout).toContain("published sum 25462, expected 25596");
});
test("a direct Vite build hook throws on current failures, even with a fake bypass environment variable",()=>{
  const previous=process.env['SKIP_AGRA_VERIFICATION'];
  process.env['SKIP_AGRA_VERIFICATION']="true";
  try{
    const hook=agraPublicationGate().buildStart;
    if(typeof hook!=="function")throw new Error("Mandatory build hook missing.");
    const context={error(message:string){throw new Error(message);}};
    expect(()=>hook.call(context as Parameters<typeof hook.call>[0],{} as Parameters<typeof hook>[0])).toThrow("Agra publication verification failed");
  }finally{
    if(previous===undefined)delete process.env['SKIP_AGRA_VERIFICATION'];else process.env['SKIP_AGRA_VERIFICATION']=previous;
  }
});