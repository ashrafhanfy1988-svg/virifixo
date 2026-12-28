import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here=path.dirname(fileURLToPath(import.meta.url));
const www=path.resolve(here,"../www");
const fixtures=process.env.C2PA_FIXTURES_DIR;
if(!fixtures)throw new Error("C2PA_FIXTURES_DIR is required.");
const samples=[
  {name:"adobe-20220124-A.jpg",expected:"NO_MANIFEST_FOUND",description:"JPEG without Content Credentials"},
  {name:"adobe-20220124-C.jpg",expected:"MANIFEST_VALID_TRUST_UNCHECKED",description:"JPEG with valid Content Credentials"},
  {name:"adobe-20220124-E-sig-CA.jpg",expected:"MANIFEST_INVALID",description:"JPEG with invalid signature"}
];
for(const sample of samples){
  const file=path.join(fixtures,sample.name);
  if(!fs.existsSync(file))throw new Error("Missing official C2PA test sample: "+sample.name);
}
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".wasm":"application/wasm",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  const target=path.resolve(www,"."+pathname);
  if(!target.startsWith(www+path.sep)&&target!==www){res.writeHead(403).end();return;}
  fs.readFile(target,(error,data)=>{
    if(error){res.writeHead(404).end("Not found");return;}
    res.writeHead(200,{"Content-Type":mime[path.extname(target)]||"application/octet-stream","Cache-Control":"no-store"});
    res.end(data);
  });
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const address=server.address();
let browser;
try{
  browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  const page=await browser.newPage();
  page.on("console",msg=>{if(msg.type()==="error")console.error("Browser console:",msg.text());});
  page.on("pageerror",error=>console.error("Browser page error:",error.message));
  await page.goto(`http://127.0.0.1:${address.port}/index.html`,{waitUntil:"networkidle"});
  await page.waitForFunction(()=>Boolean(window.VIRIFIXOC2PA),{timeout:15000});
  let failed=false;
  for(const sample of samples){
    const bytes=fs.readFileSync(path.join(fixtures,sample.name));
    const base64=bytes.toString("base64");
    const result=await page.evaluate(async({name,base64})=>{
      const binary=atob(base64);
      const data=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
      const file=new File([data],name,{type:"image/jpeg"});
      return await window.VIRIFIXOC2PA.analyze(file);
    },{name:sample.name,base64});
    console.log(JSON.stringify({sample:sample.description,file:sample.name,expected:sample.expected,actual:result.status,summary:result.summary,evidence:result.evidence,limitations:result.limitations}));
    if(result.status!==sample.expected)failed=true;
  }
  if(failed)throw new Error("One or more real C2PA sample results did not match the expected outcome.");
  console.log("PASS: all three official C2PA samples were analyzed by the bundled browser SDK and returned their expected outcomes.");
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
