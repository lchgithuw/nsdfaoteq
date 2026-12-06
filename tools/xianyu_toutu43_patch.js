// 把「🔴主图分析」节点的 🟡 交叉引用提示改为 🔴 已补全，并在其下挂上 MVP 4.3.3 头图设计的完整正文
// 树结构用 JSON 文本写，避免括号/参数错位；写入前逐层校验字段类型
const fs=require('fs');
const IN=process.argv[2];
const OUT=process.argv[3]||IN+'.tmp';
const J=JSON.stringify;

const SEC=JSON.parse(`
{"t":"📌 摘自「闲鱼7天班MVP2.0版」 · 4.3.3 闲鱼头图设计","d":"该交叉引用指向的 MVP 原文整理（含原文举例、设计软件过程与配图思路；🟡 为原文配图，需对照飞书原文）","items":[
 {"t":"4.3.3 闲鱼头图如何设计（4.3 图片怎么做 · 第三小节）","d":"原文另有飞书外链，本次打不开","items":[
  {"t":"要求：主体明确、实力现货、美感十足、创意不同","d":"示例图 4 张：吸尘器实拍 / 整箱现货 / 扫地机器人桌面实拍 / 破壁机海报","items":[
    {"t":"破壁机海报文案示例","d":"九阳Y1破壁机 · 已经帮你查过了 · 我家卖的最便宜 · 300单无一差评 · 不用手洗的破壁机","items":[]}]},
  {"t":"1. 举例","d":"","items":[
    {"t":"图一：加「碳炉+烤网+防烫架」「43.9」等字眼","d":"这些都是消费者所关注的点","items":[
      {"t":"🔴 在一群实物图中别人没写、你写了，自然得到的关注度就更多","d":"","items":[]}]},
    {"t":"图二：利用「秒杀」「316 不锈钢内胆」等字眼吸引点击","d":"示例：图上放大「29.9 秒杀！」","items":[]},
    {"t":"图三：社群同学做的优秀图","d":"主图信息明确，突出卖点：38叶精钢刀头 / 无线便携 / 39.9 五件套带走包邮喔~","items":[
      {"t":"美感十足、细节有动感","d":"都在榨汁，所有杯子里面都不空的；体现产品功能用途，能给人带来联想","items":[]},
      {"t":"顾客心里的评价","d":"果汁颜色食欲十足，榨汁效果很不错，还是无线便携的精钢刀片，39.9 就能买到五件套","items":[]}]}]},
  {"t":"2. 设计软件及过程","d":"","items":[
    {"t":"第一步：从 4.3.1 获取高质量图片，并去除水印","d":"","items":[]},
    {"t":"第二步：在美图秀秀里用「文字」等功能编辑","d":"底部功能：编辑 / 滤镜 / 调色 / 文字 / 贴纸 / 去美容","items":[
      {"t":"文字 → 素材里的贴纸花字","d":"如「全新正品 现货直发」「超值」等","items":[]},
      {"t":"成品示例：榨汁杯图上叠大字「米家榨汁杯2」+「全新正品 现货直发」","d":"","items":[]}]},
    {"t":"🟡 美图秀秀编辑界面截图 2 张 + 成品图 1 张","d":"原图在飞书原文里，本次没拿到，需要你打开原教材对照","items":[]}]},
  {"t":"3. 配图设计思路（2.0 新增）","d":"","items":[
    {"t":"① 展示图：多角度静态展示（左）+ 使用场景动态展示（右）","d":"示例：榨汁杯两个角度拼图","items":[]},
    {"t":"② 其他平台价格对比图","d":"示例：拼多多同款 168–268 的截图对比","items":[]},
    {"t":"③ 包装无损图","d":"示例：整箱带气泡膜/纸箱的实拍","items":[]},
    {"t":"④ 配件细节图","d":"示例：戴森吸尘器全部刷头配件平铺","items":[]},
    {"t":"⑤ 实力现货图","d":"示例：整仓货架、成箱现货的仓库实拍","items":[]}]},
  {"t":"🟡 4.3.3 原文配图（本次未拿到）","d":"需对照原教材：要求示例 4 张、举例 3 组、设计过程 3 张、配图思路 5 张","items":[]}]}]}
`);

function assign(x){
  x.t=String(x.t||''); x.d=String(x.d||''); x.cur=x.cur||0; x.items=x.items||[];
  x.uid='nw'+Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,6);
  x.items.forEach(assign);
  return x;
}
assign(SEC);
function check(x){
  if(typeof x.t!=='string'||typeof x.d!=='string'||!Array.isArray(x.items)) throw new Error('节点字段错误：'+J(x).slice(0,90));
  x.items.forEach(check);
}
check(SEC);

const db=JSON.parse(fs.readFileSync(IN,'utf8'));
const p=db.projects.find(x=>x.uid==='p_decplan_03');
function patch(root){
  let target=null;
  (function w(x){(x.items||[]).forEach(k=>{ if(k.t==='🔴主图分析') target=k; w(k); });})(root);
  if(!target) throw new Error('找不到「🔴主图分析」节点');
  if((target.items||[]).length) throw new Error('该节点下已有子节点，不重复补');
  var od=String(target.d||'');
  var m=od.match(/对应章节\s*(?:MVP\s*)?([\w.]+)/);
  var ch=m?m[1]:'4.3.3';
  target.d='🔴 交叉引用已补全：MVP '+ch+'（原文已挂在下方 📌 子节点）；原教材章节：'+od.replace(/^.*?；原文：/,'');
  target.items=[JSON.parse(J(SEC))];
}
patch(p.maps[0]);
patch(p.tree);
db.meta.updatedAt=Date.now();
fs.writeFileSync(OUT,JSON.stringify(db));
let cnt=0,leaves=0;(function w(x){x.items.forEach(k=>{cnt++; if(k.items.length) w(k); else leaves++;});})(SEC);
console.log(J({nodesUnderPin:cnt,leaves:leaves}));
