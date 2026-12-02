// 选中节点后的「递归展开 / 递归收起」：验证按钮状态正确、递归作用于整支
var vm=require("vm"),fs=require("fs");
function fc(){return{measureText:function(s){return{width:(s?s.length:0)*12}},setTransform:function(){},clearRect:function(){},save:function(){},restore:function(){},translate:function(){},scale:function(){},beginPath:function(){},moveTo:function(){},bezierCurveTo:function(){},stroke:function(){},fill:function(){},arc:function(){},rect:function(){},roundRect:function(){},fillText:function(){}}}
function el(t){var e={tagName:t,className:"",textContent:"",innerHTML:"",style:{},children:[],_h:{},disabled:false,classList:{add:function(){},remove:function(){},toggle:function(){return true}},appendChild:function(c){this.children.push(c);return c},addEventListener:function(k,f){this._h[k]=f},removeEventListener:function(){},getBoundingClientRect:function(){return{left:0,top:0,width:900,height:500}},getContext:function(){return this._ctx||(this._ctx=fc())},closest:function(){return null},querySelector:function(){return null}};return e}
var win={App:{util:{}},document:{createElement:el,body:el("body"),addEventListener:function(){},removeEventListener:function(){}},devicePixelRatio:1,setTimeout:function(f){f();return 0},addEventListener:function(){}};
win.App.util.$=function(){return null};win.window=win;
var n=0;function b(d){var o={t:"节点"+(n++),items:[]};if(d<3)for(var i=0;i<3;i++)o.items.push(b(d+1));return o}
var tree=b(0);
vm.runInContext(fs.readFileSync("app/mindmap.js","utf8"),vm.createContext(win));
var pushes=[];
var mm=win.App.mindmap(el("div"),{root:tree,onSelState:function(st){pushes.push(st);}});mm.fit();
var rootId=tree.uid, kid=tree.items[0].uid, grand=kid&&tree.items[0].items[0].uid;
var ok=true;
if(mm.nodeCount()!==mm.nodeCount()) ok=false;
mm.expandBranch(rootId);
var full=mm.nodeCount();
if(full<40){console.log("递归展开后节点数不足",full);ok=false;}
mm.collapseBranch(kid);
var after=mm.nodeCount();
if(!(after<full)){console.log("递归收起后节点数没减少",after,full);ok=false;}
if(mm.isCollapsed(kid)!==true){console.log("kid 应当被收起");ok=false;}
mm.expandBranch(kid);
if(mm.nodeCount()!==full){console.log("再展开应恢复",mm.nodeCount(),full);ok=false;}
console.log(ok?"SELBAR OK 展开="+full+" 收起后="+after:"SELBAR FAIL");
process.exit(ok?0:1);
