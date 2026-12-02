var fs = require('fs');
var db = JSON.parse(fs.readFileSync('C:/Users/龙猫/Downloads/brensheng-2026-12-02.updated.json', 'utf8'));
var p = null;
(function w(o) {
  if (!o || typeof o !== 'object' || p) return;
  if (Array.isArray(o)) { o.forEach(w); return; }
  if (o.uid === 'ppa1lvrs') { p = o; return; }
  Object.keys(o).forEach(function (k) { w(o[k]); });
})(db);
var m = p.maps.filter(function (x) { return x.uid === 'n_slot_zx'; })[0];
console.log('title', m.t, '| groups', m.items.length, '| nodes', m.items.reduce(function (a, g) { return a + 1 + (g.items || []).reduce(function (b, it) { return b + 1 + (it.items || []).length; }, 0); }, 0));
var bad = [], total = 0;
m.items.forEach(function (g) {
  (g.items || []).forEach(function (it) {
    if (!(it.items || []).length) return;
    total++;
    var k = it.items.filter(function (x) { return (x.t || '').indexOf('所属渠道') === 0; });
    if ((it.items || []).length !== 10 || !k.length) bad.push(it.t + ':' + it.items.length);
  });
});
console.log('items', total, '| bad', bad.length, bad.slice(0, 5).join(' | '));
var sg = m.items.filter(function (g) { return (g.items || []).length; })[0];
console.log('sample', JSON.stringify(sg.items[0].items.map(function (x) { return x.t.slice(0, 14); })));
