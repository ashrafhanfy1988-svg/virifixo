"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const express=require("express");
const {createVerifyRateLimiter}=require("../lib/verify-rate-limit");

test("untrusted forwarding headers cannot bypass the socket-peer limiter",async t=>{
 const app=express();
 app.use(createVerifyRateLimiter({limit:1,windowMs:60000}));
 app.post("/api/verify",(_req,res)=>res.json({ok:true}));
 const server=app.listen(0,"127.0.0.1");
 await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url="http://127.0.0.1:"+server.address().port+"/api/verify";
 const request=(cfIp,forwardedIp)=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json","CF-Connecting-IP":cfIp,"X-Forwarded-For":forwardedIp},body:"{}"});
 assert.equal((await request("198.51.100.10","203.0.113.10")).status,200);
 assert.equal((await request("198.51.100.11","203.0.113.11")).status,429);
});
test("malformed JSON consumes the endpoint budget before parsing",async t=>{
 const app=express();
 app.use(createVerifyRateLimiter({limit:1,windowMs:60000}));
 app.use(express.json({limit:"10kb",strict:true}));
 app.post("/api/verify",(_req,res)=>res.json({ok:true}));
 app.use((err,_req,res,_next)=>res.status(err.status||500).json({ok:false}));
 const server=app.listen(0,"127.0.0.1");
 await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url="http://127.0.0.1:"+server.address().port+"/api/verify";
 const send=()=>fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:"{not-json"});
 assert.equal((await send()).status,400);
 const limited=await send();
 assert.equal(limited.status,429);
 assert.equal(limited.headers.get("retry-after"),"60");
});
