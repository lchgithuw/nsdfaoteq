var fs = require('fs');
var path = require('path');
function s(x) { return String(x === undefined || x === null ? '' : x).trim(); }
var files = ['tm_a.js', 'tm_b.js', 'tm_c.js', 'tm_d.js'];
var out = [], chan = '';
files.forEach(function (f) {
  var src = fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
  src.split('\n').forEach(function (line) {
    var c = line.match(/\/\/\s*=+\s*(C\d\d)/);
    if (c) { chan = c[1]; return; }
    if (!/^\s*(A|P)\(/.test(line)) return;
    var q = [];
    var re = /'((?:[^'\\]|\\.)*)'/g, x;
    while ((x = re.exec(line))) q.push(x[1].replace(/\\'/g, "'"));
    var o = /^\s*A\(/.test(line)
      ? { cls: q[0], name: q[1], w: q[2], get: q[3], cost: q[4], e: q[5], g: q[6], v: q[7], f: q[8], c: q[9], lo: q[10], hi: q[11], sc: q[12], deg: q[13] }
      : { chan: q[0], cls: q[1], name: q[2], w: q[3], get: q[4], cost: q[5], e: q[6], g: q[7], v: q[8], f: q[9], c: q[10], lo: q[11], hi: q[12], sc: q[13], deg: q[14] };
    o.chan = o.chan || chan;
    Object.keys(o).forEach(function (k) { o[k] = s(o[k]); });
    out.push(o);
  });
});
fs.writeFileSync(path.join(__dirname, '_out.json'), JSON.stringify({ items: out, cats: fs.readFileSync(path.join(__dirname, '_cats.txt'), 'utf8').split('\n').filter(Boolean).map(function (l) { var p = l.split('|'); return [p[0], p[1]]; }) }, null, 1), 'utf8');
var cnt = {};
out.forEach(function (o) { cnt[o.chan] = (cnt[o.chan] || 0) + 1; });
console.log('items', out.length, 'channels', Object.keys(cnt).length);
console.log(Object.keys(cnt).sort().map(function (k) { return k + ':' + cnt[k]; }).join(' '));
console.log('empty field', out.filter(function (o) { return !o.name || !o.cls || !o.get || !o.lo || !o.w; }).length);
