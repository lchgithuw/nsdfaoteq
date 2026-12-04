/* 生成器：把一个槽位类型（超短线/短线/中线/长线）的项目明细组装成 Mermaid 文本。
   用法：node tools/tm_mm.js 超短线   → 写 tools/_mm_usd.txt 供检查
        node tools/tm_inject.js 超短线 → 解析后注入 Downloads 的 json 作为新的一张导图 */
var fs = require('fs');
var path = require('path');
var D = require('./tmdata.js');

function aiLine(k) {
  return k >= 4 ? 'AI 是放大器：生成/改写/客服成本被压到很低，你补人工判断和渠道就能接'
    : k >= 3 ? 'AI 只是工具：用得上，但替代不了交付里的线下或人际部分'
      : 'AI 直接冲击：这类内容/服务 AI 已能顶大半，必须靠线下渠道或人肉关系才站得住';
}
function riskLabel(r) {
  if (r >= 4.5) return '合规绿：正常经营，注意平台规则即可';
  if (r >= 3.5) return '黄区：擦边不违法，注意版权/资质/消费者权益';
  if (r >= 2.5) return '橙区：灰区操作，随时可能被平台处罚或同行举报';
  return '红区：明确违规或违法，只在排雷清单里看，不要做';
}

function itemNodes(it) {
  var sc = D.score(it.dim);
  var k = it.dim.a;
  return {
    name: it.name + '（' + D.fmt(sc) + '）',
    kids: (it.ch ? ['所属渠道：' + it.ch] : []).concat([
      '副业原理：' + it.why,
      '具体执行内容：' + it.how,
      '参考子方向：' + (it.sub || '本条目本身就是一个子方向，无更细的参考方向'),
      '获利方式：' + it.profit,
      '成本：' + it.cost,
      '上手需要时间：' + it.time,
      '收入量级：' + it.income,
      '收入增长曲线：' + it.curve,
      '风口机会评分：' + (it.k || (D.fmt(sc) + ' ｜ 需求' + it.dim.d + '/风口' + it.dim.w + '/上手' + it.dim.g + '/净利' + it.dim.n + '/供给' + it.dim.s + '/AI' + k + '/合规' + it.dim.r + ' ｜ ' + aiLine(k))),
      '风险隐患：' + it.risk + ' ｜ 风险评分 ' + (6 - it.dim.r).toFixed(1) + '（0 最安全，5 最危险）｜ ' + riskLabel(it.dim.r)
    ])
  };
}

function build(slotName, groups, intro) {
  var lines = ['* ' + slotName + '·副业项目详解'];
  intro.forEach(function (t) { lines.push('  * ' + t); });
  groups.forEach(function (g) {
    // 组内按评分从高到低排序（排雷组保持原顺序）
    var its = /排雷/.test(g.name) ? g.items.slice()
      : g.items.slice().sort(function (a, b) { return D.score(b.dim) - D.score(a.dim); });
    lines.push('  * ' + g.name);
    its.forEach(function (it) {
      var n = itemNodes(it);
      lines.push('    * ' + n.name);
      n.kids.forEach(function (t) { lines.push('      * ' + t); });
    });
  });
  return lines.join('\n');
}
module.exports = { build: build };

if (require.main === module) {
  var name = process.argv[2] || '超短线';
  var FILES = { '超短线': { mod: './tm_usd.js', out: '_mm_usd.txt' }, '短线': { mod: './tm_sd.js', out: '_mm_sd.txt' }, '中线': { mod: './tm_zx.js', out: '_mm_zx.txt' }, '长线': { mod: './tm_cx.js', out: '_mm_cx.txt' } };
  var cfg = FILES[name];
  if (!cfg) { console.log('未知类型', name, '可选：', Object.keys(FILES).join(' / ')); process.exit(1); }
  var src = require(cfg.mod);
  var g = src.groups(name);
  var txt = module.exports.build(name, g, src.intro(name));
  fs.writeFileSync(path.join(__dirname, cfg.out), txt, 'utf8');
  console.log(name, g.length, 'groups', txt.split('\n').length, 'lines');
}
