"use strict";
window.VIRIFIXODetectraReady=(async()=>{
 const core=window.VIRIFIXODetectraCore;
 if(!core)throw new Error("Detectra preprocessing module is unavailable.");
 let ortPromise,sessionPromise,modelBytesPromise;
 const MODEL_BYTES=43.7*1024*1024;
 const RUNTIME_URL="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/ort.min.mjs";
 const WASM_PATH="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/";
 async function loadOrt(){
  if(!ortPromise)ortPromise=import(RUNTIME_URL).then(ort=>{
   ort.env.wasm.wasmPaths=WASM_PATH;
   ort.env.wasm.numThreads=1;
   ort.env.wasm.proxy=false;
   return ort;
  }).catch(error=>{ortPromise=null;throw error;});
  return ortPromise;
 }
 async function readResponse(response,onProgress){
  const total=Number(response.headers.get("content-length"))||MODEL_BYTES;
  if(!response.body?.getReader){
   const bytes=await response.arrayBuffer();
   onProgress?.({phase:"download",loaded:bytes.byteLength,total});
   return bytes;
  }
  const reader=response.body.getReader(),chunks=[];
  let loaded=0;
  while(true){
   const part=await reader.read();
   if(part.done)break;
   chunks.push(part.value);loaded+=part.value.byteLength;
   onProgress?.({phase:"download",loaded,total});
  }
  const result=new Uint8Array(loaded);let offset=0;
  for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength;}
  return result.buffer;
 }
 async function getModelBytes(onProgress,confirmDownload){
  if(!modelBytesPromise){
   modelBytesPromise=(async()=>{
    let cache=null,cached=null;
    try{if("caches" in window){cache=await caches.open("virifixo-ai-models-v1");cached=await cache.match(core.MODEL_URL);}}catch{}
    let bytes;
    if(cached){
     onProgress?.({phase:"cache",loaded:MODEL_BYTES,total:MODEL_BYTES});
     bytes=await cached.arrayBuffer();
    }else{
     if(typeof confirmDownload==="function"&&!confirmDownload())return null;
     onProgress?.({phase:"download",loaded:0,total:MODEL_BYTES});
     const response=await fetch(core.MODEL_URL,{mode:"cors",credentials:"omit",cache:"force-cache"});
     if(!response.ok)throw new Error("AI model download failed: HTTP "+response.status);
     bytes=await readResponse(response,onProgress);
    }
    onProgress?.({phase:"verify",loaded:bytes.byteLength,total:bytes.byteLength});
    const digest=await core.sha256Hex(bytes);
    if(digest!==core.MODEL_SHA256){
     try{if(cache)await cache.delete(core.MODEL_URL);}catch{}
     throw new Error("AI model SHA-256 verification failed. The model was not executed.");
    }
    if(cache&&!cached){try{await cache.put(core.MODEL_URL,new Response(bytes.slice(0),{headers:{"Content-Type":"application/octet-stream","Cache-Control":"public, max-age=31536000"}}));}catch{}}
    return bytes;
   })().catch(error=>{modelBytesPromise=null;throw error;});
  }
  return modelBytesPromise;
 }
 async function getSession(onProgress,confirmDownload){
  if(!sessionPromise){
   sessionPromise=(async()=>{
    const [ort,bytes]=await Promise.all([loadOrt(),getModelBytes(onProgress,confirmDownload)]);
    if(!bytes)return null;
    onProgress?.({phase:"initialize",loaded:0,total:1});
    const session=await ort.InferenceSession.create(bytes,{executionProviders:["wasm"],graphOptimizationLevel:"all"});
    if(session.inputNames.length!==1||session.outputNames.length<1)throw new Error("Unexpected Detectra model input/output signature.");
    return {ort,session};
   })().catch(error=>{sessionPromise=null;throw error;});
  }
  return sessionPromise;
 }
 function waitForVideoEvent(video,eventName,errorMessage,timeoutMs=15000,trigger=()=>{}){
  return new Promise((resolve,reject)=>{
   let settled=false,timer=null;
   const cleanup=()=>{
    if(timer!==null)clearTimeout(timer);
    video.removeEventListener?.(eventName,onSuccess);
    video.removeEventListener?.("error",onError);
   };
   const finish=error=>{
    if(settled)return;
    settled=true;cleanup();
    if(error)reject(error);else resolve();
   };
   const onSuccess=()=>finish();
   const onError=()=>finish(new Error(errorMessage));
   video.addEventListener(eventName,onSuccess,{once:true});
   video.addEventListener("error",onError,{once:true});
   timer=setTimeout(()=>finish(new Error(errorMessage+" (timed out waiting for media decoder)")),timeoutMs);
   try{trigger();}catch(error){finish(error);}
  });
 }
 async function imageTensor(file){
  if(typeof createImageBitmap!=="function")throw new Error("This browser does not support local image decoding for AI screening.");
  const bitmap=await createImageBitmap(file);
  try{
   const scale=440/Math.min(bitmap.width,bitmap.height);
   const cropWidth=core.SIZE/scale,cropHeight=core.SIZE/scale;
   const sx=(bitmap.width-cropWidth)/2,sy=(bitmap.height-cropHeight)/2;
   const canvas=document.createElement("canvas");canvas.width=core.SIZE;canvas.height=core.SIZE;
   const context=canvas.getContext("2d",{willReadFrequently:true});
   if(!context)throw new Error("Canvas processing is unavailable.");
   context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";
   context.drawImage(bitmap,sx,sy,cropWidth,cropHeight,0,0,core.SIZE,core.SIZE);
   return core.normalizeRgbData(context.getImageData(0,0,core.SIZE,core.SIZE).data);
  }finally{bitmap.close?.();}
 }
 return {
  model:{name:"Detectra v3",repository:"TensorFold/detectra-v1",commit:"d8709d3c39aa69ab862748badce0d4a06e90bf4c",sha256:core.MODEL_SHA256,bytes:MODEL_BYTES},
  async inspect(file,{onProgress,confirmDownload}={}){
   if(!file||typeof file.arrayBuffer!=="function")return {status:"INVALID_INPUT",performed:false};
   if(!["image/jpeg","image/png"].includes(String(file.type||"").toLowerCase()))return {status:"UNSUPPORTED_FORMAT",performed:false};
   if(!Number.isFinite(file.size)||file.size>50*1024*1024)return {status:"FILE_TOO_LARGE",performed:false};
   try{
    const loaded=await getSession(onProgress,confirmDownload);
    if(!loaded){sessionPromise=null;modelBytesPromise=null;return {status:"USER_DECLINED_MODEL_DOWNLOAD",performed:false,modelDownloadBytes:MODEL_BYTES};}
    onProgress?.({phase:"preprocess",loaded:1,total:1});
    const data=await imageTensor(file);
    const input=new loaded.ort.Tensor("float32",data,[1,3,core.SIZE,core.SIZE]);
    const output=await loaded.session.run({[loaded.session.inputNames[0]]:input});
    const logit=Number(output[loaded.session.outputNames[0]]?.data?.[0]);
    const probability=1/(1+Math.exp(-logit));
    const verdict=core.scoreToVerdict(probability);
    return {...verdict,performed:true,engine:"Detectra v3",modelRepository:"TensorFold/detectra-v1",modelCommit:"d8709d3c39aa69ab862748badce0d4a06e90bf4c",modelSha256:core.MODEL_SHA256,modelSha256Verified:true,processing:"ON_DEVICE_WASM",uploadPerformed:false,limitations:"Single-frame image classifier; not proof of authenticity, not a video/audio detector, and may be wrong on unfamiliar edits or domains."};
   }catch(error){return {status:"ANALYSIS_ERROR",performed:false,error:String(error?.message||"AI image screening failed").slice(0,300),engine:"Detectra v3"};}
  },
  async inspectVideo(file,{onProgress,confirmDownload,sampleCount=8}={}){
   if(!file||!String(file.type||"").startsWith("video/"))return {status:"INVALID_VIDEO_INPUT",performed:false};
   if(!Number.isFinite(file.size)||file.size>500*1024*1024)return {status:"VIDEO_TOO_LARGE",performed:false};
   const url=URL.createObjectURL(file),video=document.createElement("video"),scores=[];
   try{
    video.preload="auto";video.muted=true;video.playsInline=true;video.src=url;
    await waitForVideoEvent(video,"loadedmetadata","The browser could not decode this video file.",15000,()=>video.load());
    if(!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth||!video.videoHeight)throw new Error("Video duration or dimensions are unavailable.");
    const count=Math.max(3,Math.min(8,Math.floor(sampleCount)||8));
    const scale=440/Math.min(video.videoWidth,video.videoHeight);
    const frameWidth=Math.max(1,Math.round(video.videoWidth*scale));
    const frameHeight=Math.max(1,Math.round(video.videoHeight*scale));
    const canvas=document.createElement("canvas");canvas.width=frameWidth;canvas.height=frameHeight;
    const context=canvas.getContext("2d",{willReadFrequently:true});
    if(!context)throw new Error("Canvas processing is unavailable.");
    context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";
    for(let i=0;i<count;i++){
     const target=video.duration*(i+1)/(count+1);
     await waitForVideoEvent(video,"seeked","A sampled video frame could not be decoded.",15000,()=>{video.currentTime=target;});
     context.clearRect(0,0,core.SIZE,core.SIZE);
     context.drawImage(video,0,0,frameWidth,frameHeight);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.92));
     if(!blob)throw new Error("A local video frame could not be prepared for screening.");
     const inspectImage=this.inspect;
     if(typeof inspectImage!=="function")throw new Error("Detectra image inspection method is unavailable.");
     const result=await inspectImage.call(this,blob,{onProgress,confirmDownload});
     if(result.status==="USER_DECLINED_MODEL_DOWNLOAD")return {...result,framesSampled:i,processing:"ON_DEVICE_WASM",uploadPerformed:false};
     if(!result.performed||!Number.isFinite(result.probability))throw new Error(result.error||"Detectra could not screen a sampled video frame.");
     scores.push(result.probability);
     onProgress?.({phase:"video-frame",index:i+1,total:count});
    }
    if(!scores.length)return {status:"NO_FRAMES_ANALYZED",performed:false};
    const meanProbability=scores.reduce((sum,value)=>sum+value,0)/scores.length;
    const verdict=core.scoreToVerdict(meanProbability);
    const status=verdict.status==="AI_LIKELY_MODEL_SIGNAL"?"VIDEO_FRAMES_AI_SIGNAL":verdict.status==="NO_STRONG_AI_SIGNAL"?"VIDEO_FRAMES_NO_STRONG_SIGNAL":"VIDEO_FRAMES_INCONCLUSIVE";
    return {...verdict,status,performed:true,engine:"Detectra v3 — sampled video-frame screening",modelRepository:"TensorFold/detectra-v1",modelCommit:"d8709d3c39aa69ab862748badce0d4a06e90bf4c",modelSha256:core.MODEL_SHA256,modelSha256Verified:true,framesSampled:scores.length,framesFlagged:scores.filter(value=>value>=core.THRESHOLD).length,meanProbability,maxProbability:Math.max(...scores),frameScores:scores,processing:"ON_DEVICE_WASM",uploadPerformed:false,limitations:"An image classifier was applied to 8 evenly sampled video frames. Its image thresholds are not validated for video; this is not a dedicated face-swap/deepfake detector, does not analyze audio, and does not establish full video authenticity."};
   }catch(error){return {status:"ANALYSIS_ERROR",performed:false,error:String(error?.message||"Video frame AI screening failed").slice(0,300),engine:"Detectra v3"};}
   finally{try{video.pause();video.removeAttribute("src");video.load();}catch{}URL.revokeObjectURL(url);}
  }
 };
})();
