var fs=require('fs'),path=require('path');
global.window=global;
require(path.join(process.cwd(),'data','mermaid_mm.js'));
var MM=window.MERMAID_MM;
var SRC='C:/Users/龙猫/Downloads/brensheng-2026-12-02 (6).json';
if(!fs.existsSync(SRC)){console.log('NOFILE');process.exit(0);}
var db=JSON.parse(fs.readFileSync(SRC,'utf8'));
var p;(function w(x){if(!x||typeof x!=='object'||p)return;if(Array.isArray(x)){x.forEach(w);return}if(x.uid==='ppa1lvrs'){p=x;return}Object.keys(x).forEach(k=>w(x[k]))})(db);
console.log('maps',p.maps.map(m=>m.uid+':'+MM.count(m)).join(' | '),'mmId',p.mmId);
