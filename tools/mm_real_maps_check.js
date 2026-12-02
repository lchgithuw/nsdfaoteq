var vm=require("vm"),fs=require("fs"),path=require("path");
function fc(){return{measureText:function(s){return{width:(s?s.length:0)*12}},setTransform:function(){},clearRect:function(){},save:function(){},restore:function(){},translate:function(){},scale:function(){},beginPath:function(){},moveTo:function(){},bezierCurveTo:function(){},stroke:function(){},fill:function(){},arc:function(){},rect:function(){},roundRect:function(){},fillText:function(){}}}
function el(t){var e={tagName:t,className:"",textContent:"",innerHTML:"",style:{},children:[],classList:{add:function(){},remove:function(){},toggle:function(){return true}},appendChild:function(c){this.children.push(c);if(c.tagName==="canvas")this._c=c;return c},addEventListener:function(){},removeEventListener:function(){},getBoundingClientRect:function(){return{left:0,top:0,width:1200,height:500}},getContext:function(){return this._ctx||(this._ctx=fc())},closest:function(){return null}};return e}
var win={App:{util:{}},document:{createElement:el,body:el("body"),addEventListener:function(){},removeEventListener:function(){}},devicePixelRatio:1,setTimeout:function(f){f();return 0},addEventListener:function(){}};
win.App.util.$=function(){return null};
win.window=win;
vm.runInContext(fs.readFileSync("app/mindmap.js","utf8"),vm.createContext(win));
// 从真实导出文件里取三张图，按缺省 uid 的情况跑布局
var db=JSON.parse(fs.readFileSync(process.env.F||"C:/Users/龙猫/Downloads/brensheng-2026-12-02.updated.json","utf8"));
var p;(function w(o){if(!o||typeof o!=="object"||p)return;if(Array.isArray(o)){o.forEach(w);return;}if(o.uid==="ppa1lvrs"){p=o;return;}Object.keys(o).forEach(function(k){w(o[k]);});})(db);
p.maps.forEach(function(m){
  var mm=win.App.mindmap(el("div"),{root:m});
  if(!mm){console.log(m.t,"返回空");return;}
  mm.fit();
  console.log(m.t.slice(0,12),"首屏可见",mm.nodeCount());
});
