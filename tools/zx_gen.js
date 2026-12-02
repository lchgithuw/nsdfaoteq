var fs = require('fs');
var m = require('./tm_zx.js');
var MM = require('./tm_mm.js');
var txt = MM.build('中线', m.groups('中线'), m.intro('中线'));
fs.writeFileSync('tools/_mm_zx.txt', txt, 'utf8');
console.log(txt.split('\n').length);
