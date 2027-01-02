import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import * as ort from "onnxruntime-web";

const MODEL_SHA256="1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b";
const modelPath=process.argv[2];
if(!modelPath)throw new Error("Usage: node scripts/detectra-model-smoke.mjs <model.onnx>");
const model=await readFile(modelPath);
const actual=createHash("sha256").update(model).digest("hex");
if(actual!==MODEL_SHA256)throw new Error("Detectra model SHA-256 mismatch; refusing inference.");
ort.env.wasm.numThreads=1;
ort.env.wasm.proxy=false;
const session=await ort.InferenceSession.create(model,{executionProviders:["wasm"],graphOptimizationLevel:"all"});
try{
 if(session.inputNames.length!==1||session.inputNames[0]!=="pixel_values")throw new Error("Unexpected Detectra input signature: "+session.inputNames.join(","));
 if(session.outputNames.length<1)throw new Error("Detectra model exposes no output.");
 const input=new ort.Tensor("float32",new Float32Array(3*384*384),[1,3,384,384]);
 const result=await session.run({pixel_values:input});
 const output=result[session.outputNames[0]];
 const logit=Number(output?.data?.[0]);
 if(!Number.isFinite(logit))throw new Error("Detectra smoke inference returned a non-finite logit.");
 const probability=1/(1+Math.exp(-logit));
 process.stdout.write(JSON.stringify({status:"PASS",modelSha256:actual,input:session.inputNames[0],output:session.outputNames[0],logit,probability})+"\n");
}finally{
 if(typeof session.release==="function")await session.release();
}
