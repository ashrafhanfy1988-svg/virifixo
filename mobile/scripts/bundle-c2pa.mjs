import fs from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const root=process.cwd();
const packageRoot=path.join(root,"node_modules","@contentauth","c2pa-web");
const mainEntry=path.join(packageRoot,"dist","index.js");
const workerEntry=path.join(packageRoot,"dist","c2pa_worker.js");
const wasmSource=path.join(packageRoot,"dist","resources","c2pa_bg.wasm");
const output=path.join(root,"www","vendor","c2pa");
const required=[mainEntry,workerEntry,wasmSource];
for(const file of required){
  try{await fs.access(file);}catch{throw new Error("Required C2PA SDK asset is missing: "+path.relative(root,file));}
}
await fs.mkdir(output,{recursive:true});
const inlineWorkerStub={
  name:"virifixo-c2pa-external-worker-only",
  setup(builder){
    builder.onResolve({filter:/\\?worker&inline$/},args=>({path:args.path,namespace:"virifixo-inline-worker-stub"}));
    builder.onLoad({filter:/.*/,namespace:"virifixo-inline-worker-stub"},()=>({
      contents:'export default class DisabledInlineWorker { constructor(){ throw new Error("VIRIFIXO requires the packaged same-origin C2PA worker."); } }',
      loader:"js"
    }));
  }
};
await build({
  entryPoints:[mainEntry],bundle:true,format:"esm",platform:"browser",target:"es2022",
  minify:true,legalComments:"eof",outfile:path.join(output,"c2pa-web.js"),
  plugins:[inlineWorkerStub]
});
await build({
  entryPoints:[workerEntry],bundle:true,format:"esm",platform:"browser",target:"es2022",
  minify:true,legalComments:"eof",outfile:path.join(output,"c2pa_worker.js")
});
await fs.copyFile(wasmSource,path.join(output,"c2pa_bg.wasm"));
const licenseSource=path.join(packageRoot,"LICENSE");
try{await fs.copyFile(licenseSource,path.join(output,"C2PA-LICENSE.txt"));}catch{}
const names=["c2pa-web.js","c2pa_worker.js","c2pa_bg.wasm"];
const sizes={};
for(const name of names)sizes[name]=(await fs.stat(path.join(output,name))).size;
if(sizes["c2pa_bg.wasm"]>20*1024*1024)throw new Error("C2PA WASM exceeds the 20 MB safety budget.");
if(sizes["c2pa-web.js"]>2*1024*1024||sizes["c2pa_worker.js"]>2*1024*1024)throw new Error("C2PA JavaScript bundle exceeds the 2 MB safety budget.");
console.log("Bundled pinned C2PA SDK locally; no CDN dependency.");
console.log(JSON.stringify({sdk:"@contentauth/c2pa-web@0.17.5",sizes,totalBytes:Object.values(sizes).reduce((a,b)=>a+b,0)},null,2));
