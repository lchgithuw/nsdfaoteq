/* 把生成好的 Mermaid 文本解析后注入用户数据文件，作为「整理-------副业项目」的一张新导图。
   用法：node tools/tm_inject.js 超短线
   uid 固定为 n_slot_<名称拼音简写>，重复运行会就地覆盖，不会产生重复导图。 */
var fs = require('fs');
var path = require('path');
global.window = global;
require(path.join(__dirname, '..', 'data', 'mermaid_mm.js'));
var MM = window.MERMAID_MM;

var UID = { '超短线': 'n_slot_usd', '短线': 'n_slot_sd', '中线': 'n_slot_zx', '长线': 'n_slot_cx' };
var MMFILE = { '超短线': '_mm_usd.txt', '短线': '_mm_sd.txt', '中线': '_mm_zx.txt', '长线': '_mm_cx.txt' };
var SRC = process.env.SRC || 'C:/Users/龙猫/Downloads/brensheng-2026-12-02 (6).json';
var OUT = process.env.OUT || 'C:/Users/龙猫/Downloads/brensheng-2026-12-02.updated.json';

var name = process.argv[2] || '超短线';
var mmfile = process.env.MMFILE || MMFILE[name];
if (!mmfile) { console.log('未知类型', name); process.exit(1); }
var raw = fs.readFileSync(path.join(__dirname, mmfile), 'utf8');
var tree = MM.parse(raw);
tree.uid = UID[name] || ('n_slot_' + Date.now());
tree.t = name + '·副业项目详解';
tree.d = '';
// 补齐 uid 并去重
var seen = {}, seq = 0;
(function fill(n, depth) {
  if (!n.uid || seen[n.uid]) { n.uid = 'u' + (++seq) + '_' + Math.abs(hash((n.t || '') + depth + seq)).toString(36); }
  seen[n.uid] = 1;
  (n.items || []).forEach(function (c) { fill(c, depth + 1); });
})(tree, 0);
function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

var db = JSON.parse(fs.readFileSync(SRC, 'utf8'));
var p = null;
(function w(x) {
  if (!x || typeof x !== 'object' || p) return;
  if (Array.isArray(x)) { x.forEach(w); return; }
  if (x.uid === 'ppa1lvrs') { p = x; return; }
  Object.keys(x).forEach(function (k) { w(x[k]); });
})(db);
if (!p) throw new Error('找不到项目 ppa1lvrs');
p.maps = p.maps || [];
var idx = -1;
p.maps.forEach(function (m, i) { if (m.uid === tree.uid) idx = i; });
if (idx >= 0) p.maps[idx] = tree; else p.maps.push(tree);
p.mmId = tree.uid;
p.tree = p.maps[0];
p.treeCur = p.treeCurName = '';
fs.writeFileSync(OUT, JSON.stringify(db), 'utf8');
console.log(name, 'nodes', MM.count(tree), 'maps', p.maps.map(function (m) { return m.uid + ':' + MM.count(m); }).join(' | '));
console.log('written', OUT, fs.statSync(OUT).size);
