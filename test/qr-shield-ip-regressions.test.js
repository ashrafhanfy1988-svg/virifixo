"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {analyzePayload}=require("../public/qr-shield.js");

test("QR Shield blocks IPv4 special-use, documentation, benchmarking and multicast ranges",()=>{
  const addresses=[
    "0.0.0.1","10.0.0.1","100.64.0.1","100.127.255.254",
    "127.0.0.1","169.254.169.254","172.16.0.1","172.31.255.254",
    "192.0.0.8","192.0.2.10","192.88.99.1","192.168.1.1",
    "198.18.0.1","198.19.255.254","198.51.100.7","203.0.113.9",
    "224.0.0.1","240.0.0.1"
  ];
  for(const address of addresses) {
    const result=analyzePayload("https://"+address+"/");
    assert.equal(result.verdict,"BLOCK",address);
  }
});

test("QR Shield blocks IPv6 special-use and IPv4-mapped private destinations",()=>{
  const addresses=[
    "[::]","[::1]","[fc00::1]","[fd12:3456::1]","[fe80::1]",
    "[fe90::1]","[febf::1]","[2001:db8::1]","[2001:2::1]",
    "[::ffff:192.168.1.1]","[::ffff:7f00:1]","[::ffff:a00:1]"
  ];
  for(const address of addresses) {
    const result=analyzePayload("https://"+address+"/");
    assert.equal(result.verdict,"BLOCK",address);
  }
});

test("QR Shield does not block public IPv4-mapped IPv6 destinations",()=>{
  for(const address of ["[::ffff:8.8.8.8]","[::ffff:0808:0808]"]) {
    const result=analyzePayload("https://"+address+"/");
    assert.notEqual(result.verdict,"BLOCK",address);
  }
});

test("QR Shield relies on URL canonicalization for shorthand IPv4 literals",()=>{
  for(const address of ["127.1","0x7f000001","0177.0.0.1"]) {
    const result=analyzePayload("http://"+address+"/");
    assert.equal(result.verdict,"BLOCK",address);
  }
});
