var fs = require('fs');
var path = require('path');
var out = path.join(__dirname, '_dump.txt');
global.window = global;
require(path.join(__dirname, '..', 'data', 'mermaid_mm.js'));
var d = JSON.parse(fs.readFileSync('C:/Users/龙猫/Downloads/brensheng-2026-12-02 (4).json', 'utf8'));
var p = d.projects.filter(function (x) { return x.uid === 'ppa1lvrs'; })[0];
var lines = [];
function pr(n, dep) { lines.push(' '.repeat(dep * 2) + (n.cur ? '[' + n.cur + '] ' : '') + n.t); (n.items || []).forEach(function (x) { pr(x, dep + 1); }); }
lines.push('===== MAP1 ' + p.maps[0].t + ' dep=' + (p.maps[0].d || 2));
pr(p.maps[0], 0);
lines.push('===== MAP2 ' + p.maps[1].t);
pr(p.maps[1], 0);
fs.writeFileSync(out, lines.join('\n'), 'utf8');
console.log('lines', lines.length);
