import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const require=createRequire(import.meta.url);
const core=require("../www/detectra-image-core.js");
const mobileRuntime=readFileSync(new URL("../www/detectra-ai-image.js",import.meta.url),"utf8");
const websiteRuntime=readFileSync(new URL("../../public/detectra-ai-image.js",import.meta.url),"utf8");
const website=readFileSync(new URL("../../public/index.html",import.meta.url),"utf8");
const mobileApp=readFileSync(new URL("../www/app.js",import.meta.url),"utf8");
const mobileHtml=readFileSync(new URL("../www/index.html",import.meta.url),"utf8");

test("pins the Detectra model revision and verifies the published SHA-256",()=>{
 assert.match(core.MODEL_URL,/d8709d3c39aa69ab862748badce0d4a06e90bf4c/);
 assert.equal(core.MODEL_SHA256,"1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b");
 assert.equal(core.SIZE,384);
});

test("normalizes a 384x384 RGBA buffer into NCHW float32 ImageNet channels",()=>{
 const rgba=new Uint8ClampedArray(core.SIZE*core.SIZE*4);
 for(let i=0;i<rgba.length;i+=4){rgba[i]=255;rgba[i+1]=128;rgba[i+2]=0;rgba[i+3]=255;}
 const tensor=core.normalizeRgbData(rgba);
 assert.equal(tensor.length,3*core.SIZE*core.SIZE);
 assert.ok(Math.abs(tensor[0]-((1-0.485)/0.229))<1e-5);
 assert.ok(Math.abs(tensor[core.SIZE*core.SIZE]-((128/255-0.456)/0.224))<1e-5);
 assert.ok(Math.abs(tensor[2*core.SIZE*core.SIZE]-((0-0.406)/0.225))<1e-5);
});

test("maps model probabilities to cautious AI-screening verdicts",()=>{
 assert.equal(core.scoreToVerdict(0.65).status,"AI_LIKELY_MODEL_SIGNAL");
 assert.equal(core.scoreToVerdict(0.35).status,"NO_STRONG_AI_SIGNAL");
 assert.equal(core.scoreToVerdict(0.5).status,"INCONCLUSIVE");
 assert.equal(core.scoreToVerdict(0.5).lowSignalThreshold,0.35);
 assert.equal(core.scoreToVerdict(0.65).threshold,0.65);
 assert.equal(core.scoreToVerdict(Number.NaN).status,"INVALID_SCORE");
});

test("model runtime fetches only the pinned public model and never uploads the selected image",()=>{
 for(const runtime of [mobileRuntime,websiteRuntime]){
  assert.match(runtime,/fetch\(core\.MODEL_URL/);
  assert.match(runtime,/credentials:"omit"/);
  assert.match(runtime,/core\.sha256Hex\(bytes\)/);
  assert.match(runtime,/confirmDownload/);
  assert.match(runtime,/uploadPerformed:false/);
  assert.match(runtime,/async inspectVideo/);
  assert.match(runtime,/framesSampled/);
  assert.doesNotMatch(runtime,/FormData|XMLHttpRequest|navigator\.sendBeacon|fetch\(file/);
 }
});

test("Detectra is wired into both website and Android image reports",()=>{
 assert.match(website,/<script src="\/detectra-image-core\.js" defer><\/script>/);
 assert.match(website,/<script src="\/detectra-ai-image\.js" defer><\/script>/);
 assert.match(websiteRuntime,/window\.VIRIFIXODetectraReady/);
 assert.match(website,/AI Model Probability \| احتمال النموذج/);
 assert.match(website,/buildVideoVerificationReport\(file, aiVideo = null\)/);
 assert.match(website,/inspectVideo\(selectedVideoFile/);
 assert.match(website,/window\.VIRIFIXODetectraVideoResult/);
 assert.match(mobileHtml,/<script src="detectra-image-core\.js" defer><\/script>/);
 assert.match(mobileHtml,/<script src="detectra-ai-image\.js" defer><\/script>/);
 assert.match(mobileApp,/window\.VIRIFIXODetectraReady/);
 assert.match(mobileApp,/reportData\.aiImage/);
 assert.match(mobileApp,/inspectVideo\(file/);
 assert.match(mobileApp,/not a dedicated face-deepfake detector/);
});

test("samples eight local video frames, aggregates scores, and never uploads the video",async()=>{
 const previousWindow=globalThis.window,previousDocument=globalThis.document;
 globalThis.window=globalThis;
 globalThis.VIRIFIXODetectraCore=core;
 class FakeVideo{
  constructor(){this.listeners={};this.duration=12;this.videoWidth=1280;this.videoHeight=720;this.src="";this._currentTime=0;}
  addEventListener(name,callback,options={}){(this.listeners[name]??=[]).push({callback,once:!!options.once});}
  fire(name){const entries=this.listeners[name]||[];this.listeners[name]=entries.filter(x=>!x.once);for(const entry of entries)entry.callback();}
  load(){if(this.src)queueMicrotask(()=>this.fire("loadedmetadata"));}
  pause(){}
  removeAttribute(name){if(name==="src")this.src="";}
  set currentTime(value){this._currentTime=value;queueMicrotask(()=>this.fire("seeked"));}
  get currentTime(){return this._currentTime;}
 }
 let canvas;
 globalThis.document={createElement(name){
  if(name==="video")return new FakeVideo();
  canvas={width:0,height:0,getContext(){return {clearRect(){},drawImage(){}};},toBlob(callback,type){callback(new Blob(["frame"],{type}));}};
  return canvas;
 }};
 const runtimePath=new URL("../www/detectra-ai-image.js",import.meta.url);
 delete require.cache[require.resolve(runtimePath)];
 require(runtimePath);
 const runtime=await globalThis.VIRIFIXODetectraReady;
 const scores=[0.7,0.8,0.6,0.7,0.1,0.4,0.9,0.3];
 let index=0,progressCount=0;
 const videoFile=new Blob(["local-video"],{type:"video/mp4"});
 const result=await runtime.inspectVideo.call({inspect:async(blob,options)=>{
  assert.equal(blob.type,"image/jpeg");
  assert.equal(options.confirmDownload,undefined);
  return {performed:true,probability:scores[index++],modelSha256Verified:true};
 }},videoFile,{sampleCount:8,onProgress:event=>{if(event.phase==="video-frame")progressCount++;}});
 assert.equal(result.performed,true);
 assert.equal(result.framesSampled,8);
 assert.equal(result.framesFlagged,4);
 assert.equal(result.status,"VIDEO_FRAMES_INCONCLUSIVE");
 assert.equal(result.modelSha256Verified,true);
 assert.equal(result.uploadPerformed,false);
 assert.equal(progressCount,8);
 assert.equal(canvas.height,440);
 assert.equal(canvas.width,782);
 if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
 if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
});
