var fs = require('fs');
var db = JSON.parse(fs.readFileSync('C:/Users/龙猫/Downloads/brensheng-2026-12-02.updated.json', 'utf8'));
var p = null;
(function w(o) {
  if (!o || typeof o !== 'object' || p) return;
  if (Array.isArray(o)) { o.forEach(w); return; }
  if (o.uid === 'ppa1lvrs') { p = o; return; }
  Object.keys(o).forEach(function (k) { w(o[k]); });
})(db);
function map(id) { return p.maps.filter(function (m) { return m.uid === id; })[0]; }
var q = map('n_qudao'), sd = map('n_slot_sd');

var src = [];
q.items.forEach(function (ch) {
  (ch.items || []).forEach(function (sub) {
    var k = (sub.t || '').split('：')[0].trim();
    if (k !== '短线') return;
    (sub.items || []).forEach(function (it) { src.push({ ch: ch.t.replace(/（\d+ 条）/, '').replace(/\s+/g, ''), name: it.t.replace(/\s+/g, '') }); });
  });
});

var dst = [];
sd.items.forEach(function (g) {
  var its = g.items || [];
  if (!its.length) return;
  its.forEach(function (it) {
    var ch = g.t;
    (it.items || []).forEach(function (kid) { if ((kid.t || '').indexOf('所属渠道：') === 0) ch = kid.t.slice(5).trim(); });
    dst.push({ group: g.t, ch: ch.replace(/\s+/g, ''), name: (it.t || '').replace(/（[+-]?\d+\.\d+）$/, '').replace(/\s+/g, '') });
  });
});

var MAP = [
  ['游戏交易平台C2C（卖家接单）', '游戏交易平台C2C卖家'],
  ['项目评测站＋推广链接挖宝', '兼职/副业项目测评站'],
  ['本地工程人脉撮合（木工/钢筋工与活源）', '本地工程队人脉撮合'],
  ['旧家具信息撮合（本地信息池抽佣）', '旧家具信息撮合'],
  ['分类信息群传话（保姆/车位介绍费）', '分类信息群传话'],
  ['AI老照片修复（转做小商户口播）', 'AI老照片修复（转做小商户口播获客）'],
  ['AI小说推文（0粉可做，番茄授权）', 'AI小说推文'],
  ['抖音图文带货（3-9张图+故事文案）', '抖音图文带货'],
  ['抖音老剧切片（找下架未清退老剧）', '抖音老剧切片'],
  ['带人进校园/带人进电影院', '带人进校园'],
  ['火热餐厅代排队/代取号', '火热餐厅代排队'],
  ['秒回师/树洞倾听（10元/半小时）', '秒回师'],
  ['海外供应链导航（帮老外写义乌/1688拿货指南PDF）', '海外供应链导航'],
  ['抖音拍店POI补充（28元/单）', '抖音/高德拍店POI补充'],
  ['各地消费券/以旧换新补贴代领', '各地消费券'],
  ['卖伞/卖菜（拼多多拿货七天无理由兜底）', '卖伞/卖菜'],
  ['志愿填报咨询（靠信息差＋表格）', '志愿填报咨询'],
  ['微信红包封面分销（节日卖封面30%-50%佣金）', '微信红包封面分销'],
  ['卖大学生社会生存指南', '虚拟资料小铺'],
  ['卖宝妈9.9网红小吃配方/摆摊课程', '宝妈向9.9网红小吃配方'],
  ['母婴睡袋评论区截流套利（批发45卖88）', '母婴睡袋评论区截流套利'],
  ['1688精细化搬运（9.9收29.9卖）', '1688精细化搬运'],
  ['情感化包装倒卖（35元玩具＋分手故事卖168）', '情感化包装倒卖'],
  ['代工厂微瑕品倒卖（99元出）', '代工厂微瑕品倒卖'],
  ['小红书群截图收费（群名"店家交流群"按人头收费）', '微信群资源截图收费'],
  ['小红书瞬间留钩（资料命名联系客服.png）', '小红书「瞬间+图片」正规留钩'],
  ['网盘拉新评论区建群（群名"考研资料"截流）', '网盘拉新评论区建群'],
  ['贴吧老号发网盘（审核松，需老号防封）', '贴吧/知乎长文发网盘'],
  ['微信问一问（0粉可答，吃搜索流量）', '微信问一问'],
  ['拼多多多多种草（商品图二创）', '拼多多多多种草'],
  ['快手星火/磁力万合（0粉挂短剧/测评）', '快手星火/磁力万合'],
  ['微信小绿书/贴图号（100粉开流量主）', '微信小绿书/贴图号'],
  ['县城二道贩子（收电动车擦洗换座垫卖千元）', '县城电动车二道贩子'],
  ['二手书轻资产代卖（按吨收按本筛以销定收）', '二手书轻资产代卖'],
  ['国内游戏点卡/话费充值', '国内话费/会员/点卡代充'],
  ['海外卡券/Claude账号代充', '海外卡券/AI会员代充'],
  ['联盟营销爆款页（小红书/抖音挂链接）', '联盟营销爆款页'],
  ['二次元摄影/上门拍娃（接单）', '二次元摄影/上门拍娃接单'],
  ['海外AI训练小单（数据标注）', '海外AI训练小单'],
  ['Fiverr母语中文（中文客服/起名/配音）', 'Fiverr母语中文接单'],
  ['猎头/达人头子/副业代理（抽成）', '猎头/达人头子/副业代理（做撮合抽成）']
];
function norm(s) {
  return String(s).replace(/\s+/g, '')
    .replace(/＋/g, '+')
    .replace(/（/g, '(').replace(/）/g, ')')
    .replace(/["“”]/g, '')
    .replace(/['‘’]/g, '')
    .replace(/:/g, '/');
}
function has(prefix) {
  var np = norm(prefix), np2 = np.replace(/\.png/gi, '');
  return dst.filter(function (d) { var n = norm(d.name); return n.indexOf(np) === 0 || n.indexOf(np2) === 0; });
}
var missing = [], hit = 0, multi = [];
MAP.forEach(function (row) {
  var f = has(row[1]);
  if (!f.length) { missing.push(row[0] + ' -> ' + row[1]); return; }
  hit++;
  if (f.length > 1) multi.push(row[0] + ' -> ' + f.map(function (x) { return x.name; }).join(' / '));
});
console.log('渠道图短线商机', src.length, '｜映射行', MAP.length, '｜已找到', hit, '｜没找到', missing.length);
if (missing.length) console.log('没找到：\n  ' + missing.join('\n  '));
if (multi.length) console.log('一对多：\n  ' + multi.join('\n  '));
var allPref = MAP.map(function (r) { return norm(r[1]); });
var extra = dst.filter(function (d) {
  var n = norm(d.name);
  return !allPref.some(function (p0) { return n.indexOf(p0) === 0; });
});
console.log('短线图项目', dst.length, '｜渠道图之外新增', extra.length);
extra.forEach(function (d) { console.log('  + [' + d.group + '] ' + d.name); });
var bad = dst.filter(function (d) { return !src.some(function (s) { return s.ch === d.ch; }); });
console.log('渠道名对不上的项目', bad.length);
bad.forEach(function (d) { console.log('  ?', d.group, '->', d.ch); });
var badkids = [], total = 0;
sd.items.forEach(function (g) {
  (g.items || []).forEach(function (it) {
    if (!(it.items || []).length) return;
    total++;
    if ((it.items || []).length !== 10) badkids.push(it.t + ':' + (it.items || []).length);
  });
});
console.log('项目总数', total, '｜子节点不是 10 个的', badkids.length, badkids.join(' | '));
