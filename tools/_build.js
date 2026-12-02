var fs = require('fs');
var path = require('path');
global.window = global;
require(path.join(__dirname, '..', 'data', 'mermaid_mm.js'));
var MM = window.MERMAID_MM;
var D = require('./_out.json');
var CATS = D.cats, items = D.items;
var CLS = ['超短线', '短线', '中线', '长线-被动收入型', '长线-追爆品型', '长线-成长型', '素材与工具型', '信息与流量型', '认知与资本型', '风险探索型(排雷)', '红线-禁止'];
var CLS_DEF = {
  '超短线': '当天/数小时内能收到钱、随时可做、风险最低（缺钱急救）',
  '短线': '1 周内能看到收益、成体系后能稳定跑（打工人时间最友好）',
  '中线': '12 月内能稳定产出的收入型项目（月内回本）',
  '长线-被动收入型': '建一次运转很久，维护极低；靠存量资产自动出单',
  '长线-追爆品型': '只在节点/活动期大赚，平时近 0；重在提前备好弹药',
  '长线-成长型': '现在收益小但每月递增，越做越值钱（复利资产）',
  '素材与工具型': '不直接收钱的底料：工具/模板/素材库，决定所有项目的上限',
  '信息与流量型': '掌握信息差或流量入口，本身不一定是项目，但能放大所有项目',
  '认知与资本型': '钱和认知的杠杆：资金本金、行业认知、人脉与信用',
  '风险探索型(排雷)': '灰色/违规/确定会亏的坑，只收进排雷清单，不做',
  '红线-禁止': '刑事或明确违法，一分不能碰'
};

function num(x, i) { var m = String(x).split('/'); var t = (m[i] || m[0] || '').match(/-?[\d.]+/); return t ? parseFloat(t[0]) : 0; }
function f1(x) { var t = String(x).match(/^-?[\d.]+/); return t ? parseFloat(t[0]) : 0; }
function hf(x) { var t = String(x).match(/(-?[\d.]+)\s*分/); return t ? parseFloat(t[1]) : 0; }
function txt(o) {
  return '获利方式：' + o.w + '\n收入区间：' + o.get + '\n收入曲线：' + (o.hi || o.lo) + '\n起步成本：' + o.cost +
    '\n上手速度：' + o.e + '\n需求验证：' + o.g + '\n机会窗口：' + o.v + '\n复利资产：' + o.f + '\n热度与隐患：' + o.deg +
    '\n合规风险：' + o.c + ' ｜ ' + o.sc;
}
function score(o) { return f1(o.get) * 0.25 + hf(o.e) * 0.2 + hf(o.g) * 0.15 + hf(o.v) * 0.15 + hf(o.f) * 0.15 + hf(o.c) * 0.1; }

var L = [];
function add(ind, t) { L.push(new Array(ind + 1).join('  ') + '* ' + String(t).replace(/\n/g, ' ')); }
add(0, '副业商机·渠道分类全景库（第三张：整合前两张全部商机）');
add(1, '使用说明');
add(2, '本图由「副业」与「野路子副业全景库」两张导图去重合并而成，共 ' + items.length + ' 条商机');
add(2, '分两层看：先看「按渠道」（36 条获客渠道），再看「按槽位类型」（11 类，决定每天投多少时间）');
add(2, '每条商机固定 9 个字段：获利方式 / 收入区间 / 收入曲线 / 起步成本 / 上手速度 / 需求验证 / 机会窗口 / 复利资产 / 合规风险');
add(2, '字段都是 1→5 分，5 分最好（合规风险列：正分=合规，负分=违规或违法惩罚）');
add(2, '降级方案：这条商机的平替做法（已被验证不可行时用）');
add(2, '评分规则：收入潜力×0.25 + 上手速度×0.2 + 需求验证×0.15 + 机会窗口×0.15 + 复利资产×0.15 + 合规风险×0.1');
add(2, '商机名后括号里的数字就是评分，负数档 -1/-2/-3/-4/-5 只用于排雷记录');
add(2, '灰度与违法项全部保留（不丢信息），但一律给负分，只当排雷清单看，不进执行池');
add(2, '原有分类之外只新增 5 类：素材与工具型 / 信息与流量型 / 认知与资本型 / 风险探索型(排雷) / 红线-禁止');
add(1, '槽位类型对照');
CLS.forEach(function (c) { var n = items.filter(function (o) { return o.cls === c; }).length; add(2, c + '：' + CLS_DEF[c] + '（' + n + ' 条）'); });
add(2, '一天怎么排：超短线填急救缺口，短线和中线跑现金流（合计约 50% 精力），长线每天 20%，节点期再临时加码');
add(1, '字段说明');
add(2, '获利方式：钱从谁兜里、因为什么理由掏出来');
add(2, '收入区间：单笔/单价/日收入的经验区间（原文口径，不是承诺）');
add(2, '收入曲线：预期上限与收入形状（日结/月结/一次性/长尾）');
add(2, '起步成本：启动要垫多少钱与物料');
add(2, '上手速度：今天能不能开工（5=当天可做，1=要学 1 个月以上）');
add(2, '需求验证：有没有现成的搜索量、评论区或平台活动证据');
add(2, '机会窗口：这条红利还能吃多久（极高=只在特定时段）');
add(2, '复利资产：做完之后能不能攒下能力、账号、流量或模板');
add(2, '合规风险：法律、平台和资质三条线的红黄绿灯');

CATS.forEach(function (c) {
  var list = items.filter(function (o) { return o.chan === c[0]; });
  add(1, c[1] + '（' + list.length + ' 条）');
  CLS.forEach(function (cl) {
    var sub = list.filter(function (o) { return o.cls === cl; }).sort(function (a, b) { return score(b) - score(a); });
    if (!sub.length) return;
    add(2, cl);
    sub.forEach(function (o) { add(3, o.name + '（' + score(o).toFixed(1) + '）'); add(4, txt(o)); });
  });
});

var raw = L.join('\n');
var tree = MM.parse(raw);
var n = MM.count(tree);
fs.writeFileSync(path.join(__dirname, '_mm.txt'), raw, 'utf8');
console.log('lines', L.length, 'nodes', n, 'roundtrip', MM.count(MM.parse(MM.toMermaid(tree))));
var zero = items.filter(function (o) { return score(o) === 0; }).length + ' 条零分';
console.log('items', items.length, zero);
