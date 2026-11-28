import {spawnSync} from "node:child_process";
import {join} from "node:path";
import type {Plugin} from "vite";

/** Vite build hook covers direct builds and every mode, not only package scripts. */
export function agraPublicationGate():Plugin{
  let root=process.cwd();
  return {name:"mandatory-agra-publication-verification",apply:"build",enforce:"pre",
    configResolved(config){root=config.root;},
    buildStart(){
      const result=spawnSync("bun",[join(root,"scripts/verify-agra.ts")],{cwd:root,encoding:"utf8",env:process.env});
      if(result.stdout)console.log(result.stdout);
      if(result.stderr)console.error(result.stderr);
      if(result.error||result.status!==0)this.error("Agra publication verification failed. Correct source gaps before publishing; no bypass is available.");
    },
  };
}