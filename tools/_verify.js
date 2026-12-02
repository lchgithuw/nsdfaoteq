global.window=global;
require("../data/mermaid_mm.js");
var fs=require("fs");
var db=JSON.parse(fs.readFileSync("C:/Users/龙猫/Downloads/brensheng-2026-12-02.updated.json","utf8"));
var p; (function w(x){ if(!x||typeof x!=="object"||p) return; if(Array.isArray(x)){x.forEach(w);return;} if(x.uid==="ppa1lvrs"){p=x;return;} Object.keys(x).forEach(function(k){w(x[k]);}); })(db);
var m=p.maps[3];
var long=[];
(function walk(n){ if((n.t||"").length>34) long.push(n.t.length); (n.items||[]).forEach(walk); })(m);
console.log("long nodes",long.length,"max",Math.max.apply(null,long),"avg",Math.round(long.reduce(function(a,b){return a+b;},0)/long.length));
