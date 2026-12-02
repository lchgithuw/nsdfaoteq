var fs = require('fs');
var db = JSON.parse(fs.readFileSync('C:/Users/龙猫/Downloads/brensheng-2026-12-02.updated.json', 'utf8'));
var p = null;
(function w(o) {
  if (!o || typeof o !== 'object' || p) return;
  if (Array.isArray(o)) { o.forEach(w); return; }
  if (o.uid === 'ppa1lvrs') { p = o; return; }
  Object.keys(o).forEach(function (k) { w(o[k]); });
})(db);
p.maps.forEach(function (m) {
  var n = 1 + (m.items || []).reduce(function (a, g) { return a + (g.items || []).length; }, 0);
  console.log(m.uid + ' | ' + m.t + ' | 一级 ' + (m.items || []).length + ' | 二级 ' + Math.max(0, n - 1));
});
