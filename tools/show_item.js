var m = require('./tm_zx.js');
var g = m.groups('中线');
var names = process.argv.slice(2);
var hits = [];
g.forEach(function (grp) {
  grp.items.forEach(function (it) {
    if (!names.length || names.some(function (n) { return it.name.indexOf(n) >= 0; })) hits.push({ g: grp.name, it: it });
  });
});
hits.forEach(function (h) {
  console.log('=== [' + h.g + '] ' + h.it.name + ' ' + JSON.stringify(h.it.dim));
  Object.keys(h.it).forEach(function (k) {
    if (k === 'dim' || k === 'cat' || k === 'name') return;
    console.log('  ' + k + ': ' + String(h.it[k]).replace(/\n/g, ' ⏎ ').slice(0, 300));
  });
});
