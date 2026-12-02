global.window=global;
require("../data/mermaid_mm.js");
var MM=window.MERMAID_MM, fs=require("fs");
fs.readdirSync("C:/Users/龙猫/Downloads").filter(function(f){return /^brensheng-2026-12.*\.json$/.test(f);}).forEach(function(f){
  try{
    var db=JSON.parse(fs.readFileSync("C:/Users/龙猫/Downloads/"+f,"utf8"));
    var p; (function w(x){ if(!x||typeof x!=="object"||p) return; if(Array.isArray(x)){x.forEach(w);return;} if(x.uid==="ppa1lvrs"){p=x;return;} Object.keys(x).forEach(function(k){w(x[k]);}); })(db);
    if(!p){console.log(f,"-- 无该项目");return;}
    console.log(f, (p.maps||[]).map(function(m){return (m.t||"?").slice(0,14)+":"+MM.count(m);}).join(" | "), "mmId="+(p.mmId||""));
  }catch(e){console.log(f,"ERR",e.message);}
});
