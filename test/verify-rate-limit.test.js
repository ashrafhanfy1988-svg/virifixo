"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createVerifyRateLimiter}=require("../lib/verify-rate-limit");

function response(){
 return {headers:{},statusCode:200,body:null,
  setHeader(name,value){this.headers[name]=value;},
  status(code){this.statusCode=code;return this;},
  json(value){this.body=value;return this;}};
}
test("allows exactly the configured number of requests per socket peer",()=>{
 const limiter=createVerifyRateLimiter({limit:2,windowMs:60000,now:()=>1000});
 let passed=0;
 for(let i=0;i<2;i++){
  const res=response();
  limiter({socket:{remoteAddress:"192.0.2.1"}},res,()=>passed++);
  assert.equal(res.headers["RateLimit-Remaining"],String(1-i));
 }
 const blocked=response();
 limiter({socket:{remoteAddress:"192.0.2.1"}},blocked,()=>passed++);
 assert.equal(passed,2);
 assert.equal(blocked.statusCode,429);
 assert.equal(blocked.headers["Retry-After"],"60");
});
test("resets the counter when the fixed window expires",()=>{
 let clock=10000;
 const limiter=createVerifyRateLimiter({limit:1,windowMs:1000,now:()=>clock});
 limiter({socket:{remoteAddress:"192.0.2.2"}},response(),()=>{});
 const blocked=response();
 limiter({socket:{remoteAddress:"192.0.2.2"}},blocked,()=>{});
 assert.equal(blocked.statusCode,429);
 clock+=1000;
 let passed=false;const next=response();
 limiter({socket:{remoteAddress:"192.0.2.2"}},next,()=>{passed=true;});
 assert.equal(passed,true);
 assert.equal(next.headers["RateLimit-Remaining"],"0");
});
test("does not evict active buckets when capacity is exhausted",()=>{
 const buckets=new Map();
 const limiter=createVerifyRateLimiter({limit:5,windowMs:60000,maxBuckets:2,now:()=>1000,buckets});
 for(const ip of ["192.0.2.10","192.0.2.11"])limiter({socket:{remoteAddress:ip}},response(),()=>{});
 const refused=response();
 limiter({socket:{remoteAddress:"192.0.2.12"}},refused,()=>{});
 assert.equal(refused.statusCode,503);
 assert.equal(buckets.has("192.0.2.10"),true);
 assert.equal(buckets.has("192.0.2.11"),true);
});
test("ignores untrusted forwarding headers and uses the socket peer",()=>{
 const buckets=new Map();
 const limiter=createVerifyRateLimiter({limit:2,now:()=>1000,buckets});
 limiter({headers:{"cf-connecting-ip":"198.51.100.10","x-forwarded-for":"203.0.113.10"},socket:{remoteAddress:"192.0.2.30"}},response(),()=>{});
 assert.equal(buckets.has("192.0.2.30"),true);
 assert.equal(buckets.has("198.51.100.10"),false);
 assert.equal(buckets.has("203.0.113.10"),false);
});
