/// <reference types="bun" />
import {test,expect} from "bun:test";
import {spawnSync} from "node:child_process";
import {agraPublicationGate} from "./agraPublicationGate";
test("the real Agra routine passes all ten canonical publication assertions with exact counts",()=>{
  const run=spawnSync("bun",["scripts/verify-agra.ts"],{encoding:"utf8"});
  expect(run.status).toBe(0);
  for(const id of ["privacy","sources","types","jurisdiction","dates","numeric","crs","housing-flags","counts","aggregate"]){
    expect(run.stdout).toMatch(new RegExp(`PASS ${id}:`));
  }
  expect(run.stdout).toContain("10 pass / 0 fail");
});
test("the Vite build hook executes verification and runs without any bypass",()=>{
  const hook=agraPublicationGate().buildStart;
  if(typeof hook!=="function")throw new Error("Mandatory build hook missing.");
  const errors:string[]=[];
  const context={error(message:string){errors.push(message);throw new Error(message);}};
  expect(()=>hook.call(context as Parameters<typeof hook.call>[0],{} as Parameters<typeof hook>[0])).not.toThrow();
  expect(errors).toEqual([]);
});