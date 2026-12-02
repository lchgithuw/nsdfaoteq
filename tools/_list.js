var fs=require('fs'),path=require('path');
function load(n){var m={exports:{}};var code=fs.readFileSync(path.join('tools',n),'utf8');var f=new Function('module','exports','require',code);f(m,m.exports,p=>require(path.resolve('tools',p)));return m.exports}
var all=[];['tm_a.js','tm_b.js','tm_c.js','tm_d.js'].forEach(n=>{var x=load(n);all=all.concat(x.CH_REQUEST||[],x.REQ||[])});
var us=all.filter(i=>i.cls==='超短线');
console.log('total',all.length,'us',us.length);
us.forEach(i=>console.log(i.chan,'|',i.name,'|',i.way,'|',i.get,'|',i.cost,'|',i.lo+'~'+i.hi));
