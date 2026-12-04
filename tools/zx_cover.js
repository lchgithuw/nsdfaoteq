var fs = require('fs');
var lines = fs.readFileSync('tools/zx_src.txt', 'utf8').split(/\r?\n/);
var src = [];
for (var li = 0; li < lines.length; li++) {
  var l = String(lines[li]).trim();
  if (l.slice(0, 3) !== '###') continue;
  var rest = l.slice(4);
  var p = rest.indexOf('||');
  src.push({ ch: rest.slice(0, p).trim(), name: rest.slice(p + 2).replace(/\s*（[0-9.]+）$/, '').trim() });
}
var m = require('./tm_zx.js');
var dst = [];
m.groups('中线').forEach(function (g) { g.items.forEach(function (it) { dst.push({ cat: g.name, name: it.name, sub: it.sub }); }); });
function norm(s) {
  return String(s).replace(/\s+/g, '').replace(/＋/g, '+')
    .replace(/（/g, '(').replace(/）/g, ')')
    .replace(/["“”'‘’]/g, '')
    .replace(/[:：]/g, '|');
}
var miss = [], multi = [], hit = 0;
var ALIAS = [
  ['网赚专项训练营', '网赚实操训练营'],
  ['各类租赁与使用权拆分售卖', '设备 / 使用权租赁'],
  ['网盘二房东', '网盘会员合规分租'],
  ['资料仓库/资源库', '垂直资料仓库'],
  ['海外众筹爆款平替', '海外众筹平替'],
  ['二奢出海', '二奢出海'],
  ['过气捏捏出海', '过气玩具'],
  ['义乌小商品组合溢价', '义乌小商品组合溢价'],
  ['美国烘干机管道套装出海', '海外刚需小众件出海'],
  ['同城超细分维修', '同城超细分维修撮合'],
  ['赛博包工头', '赛博包工头'],
  ['AI双男主剧/腐剧', 'AI 剧情短剧号'],
  ['生活替身/代分手/代开家长会', '生活代办'],
  ['保洁+OpenClaw代部署', '保洁引流'],
  ['本地B端代运营', '县城 B 端短视频代运营'],
  ['商用/店铺配套小众设备', '开店配套小众设备销售'],
  ['周末急标捡漏', '周末急标服务'],
  ['高资产相亲群', '高资产相亲社群'],
  ['海外信息本地化', '海外信息本地化'],
  ['高质量副业互助群', '高质量副业互助群'],
  ['大厂笔面试真题库', '大厂笔面试真题库'],
  ['免费资源聚合订阅', '免费资源订阅'],
  ['国家免费平台加注解', '公开课课件加注解'],
  ['临期食品盲盒', '临期食品盲盒'],
  ['早餐品类晚卖', '夜市卖早餐品类'],
  ['差异化气泡柠檬茶', '差异化现打气泡柠檬茶'],
  ['摆摊市集卖货', '市集摆摊卖货'],
  ['教培兼职', '学业辅导兼职'],
  ['Figma/插件中文拆解包', '英文 AI 工具中文包'],
  ['医学影像/专业图谱', '专业图谱'],
  ['宠物单点问题资料', '专业图谱'],
  ['教培朋友圈文案包', '教培朋友圈文案包'],
  ['Reddit写作提示词翻译包', 'Reddit 写作提示词翻译包'],
  ['社恐/沟通指南', '社恐 / 沟通指南'],
  ['装修文档包', '装修文档包'],
  ['反内耗文案合集', '反内耗 / 情绪文案合集'],
  ['旅行研学手册', '旅行 / 研学手册'],
  ['日报时评精选', '日报时评精选'],
  ['壁纸/朋友圈背景素材', '壁纸 / 朋友圈背景素材'],
  ['闲鱼卖 AI 服务', '闲鱼卖 AI 服务'],
  ['心理测试/人格报告', '心理测试 / 人格报告'],
  ['开一人公司/云服务器代运维', '一人公司代办'],
  ['AI信息差筛选流程', '信息筛选流程服务'],
  ['AI找爆款网站', '爆款站扫描服务'],
  ['桑坡鞋服档口拿货', '源头档口拿货转卖'],
  ['优质同行产品直接转卖', '同行产品转卖验证'],
  ['小红书评论区搭桥', '小红书评论区搭桥'],
  ['微信群"薅羊毛"福利群运维', '微信群福利'],
  ['成本转嫁型会员分租', '会员成本分摊型拼团'],
  ['B站充电计划', 'B 站充电计划'],
  ['公众号AI自养垂类号', '垂类公众号'],
  ['公众号老歌流量主', '中老年垂类号'],
  ['烂图二手倒卖', '海外倒卖翻新数码'],
  ['海鲜市场淘货', '线下淘货'],
  ['倒闭餐饮店设备回收/转售', '倒闭门店设备回收转售'],
  ['旧衣分拣出口', '旧衣分拣出口'],
  ['季节差虚拟卡券', '季节差卡券囤放'],
  ['批发与一件代发', '一件代发'],
  ['区域分销与B2B代理网络', '区域分销与 B 端代理网络'],
  ['品牌代理与授权拿货', '品牌授权拿货'],
  ['社区团长', '社区团长'],
  ['宠物轻服务', '宠物轻服务'],
  ['软萌玩偶陪伴/虚拟领养', '银发陪伴'],
  ['宠物殡葬内容对接', '宠物殡葬内容对接'],
  ['AI视频定制', 'AI 视频定制'],
  ['AI音乐/ai建模/AI绘画定制', 'AI 音乐'],
  ['AI摄影/二次元摄影', 'AI 摄影'],
  ['AI提示词产品化', '提示词产品化'],
  ['AI写作能力', 'AI 写作服务'],
  ['AI数字人直播', 'AI 数字人直播'],
  ['教人转行/教人AI', '转行 / AI 能力陪跑'],
  ['代填简历/代发邮件', '简历代填'],
  ['与主播连麦机会', '连麦 / 互动机会撮合'],
  ['流浪狗直播/求打赏', '治愈系直播'],
  ['展会/市集门票摊位费', '展会 / 市集摊位机会运营'],
  ['技术接单', '技术外包接单'],
  ['中文商务邮件与沟通服务', '中文商务沟通服务'],
  ['设计外包转差价', '设计外包转差价'],
  ['帮老外赚国内生意', '帮海外客户做本地化服务'],
  ['远程工作/海外兼职', '海外远程兼职'],
  ['义乌给国外代购', '义乌/产业带代购代办'],
  ['国内低成本服务卖国外', '国内低成本服务卖海外']
];
function aliasOf(n) {
  var a = ALIAS.filter(function (x) { return n.indexOf(norm(x[0])) === 0; })[0];
  return a ? norm(a[1]) : n;
}
// 先按项目名找，找不到再去「参考子方向」里找
function findOf(n) {
  var byName = dst.filter(function (d) { return norm(d.name).indexOf(n) === 0; });
  if (byName.length) return byName;
  return dst.filter(function (d) { return !!d.sub && norm(d.sub).indexOf(n) >= 0; });
}
src.forEach(function (s) {
  var sec = norm(aliasOf(norm(s.name)));
  var f = findOf(sec);
  if (f.length) { hit++; if (f.length > 1) multi.push(s.name + ' -> ' + f.map(function (x) { return x.name; }).join(' / ')); }
  else miss.push(s.ch + ' || ' + s.name);
});
console.log('源', src.length, '｜命中', hit, '｜缺', miss.length, '｜当前条目', dst.length);
if (miss.length) console.log('缺：\n  ' + miss.join('\n  '));
if (multi.length) console.log('一对多：\n  ' + multi.join('\n  '));
var bad = dst.filter(function (d) { return !src.some(function (s) { return s.ch === d.cat; }); });
console.log('渠道名对不上', bad.length);
bad.forEach(function (d) { console.log('  ?', d.cat, '->', d.name); });
var allPat = src.map(function (s) { return aliasOf(norm(s.name)); });
var extra = dst.filter(function (d) {
  var n = norm(d.name);
  return !allPat.some(function (p0) { return n.indexOf(p0) === 0; });
});
console.log('渠道图之外自行补充', extra.length);
extra.forEach(function (d) { console.log('  + [' + d.cat + '] ' + d.name); });
var badf = [];
m.groups('中线').forEach(function (g) { g.items.forEach(function (it) { if (!it.how || !it.risk) badf.push(it.name); }); });
console.log('缺字段的条目', badf.length, badf.join(' | '));
