/* 旧版商机数据（第一版，227 条）的字段工具，保留给 tm_a~tm_d 使用。 */
var fs = require('fs');
var path = require('path');
global.window = global;
require(path.join(__dirname, '..', 'data', 'mermaid_mm.js'));
var MM = window.MERMAID_MM;
function s(x) { return String(x === undefined || x === null ? '' : x).trim(); }
function ex(x) { return s(x).replace(/\s*\n+\s*/g, ' '); }
module.exports = {
  MM: MM, s: s, ex: ex,
  r: function r(chan, cls, name, w, g, v, f, c, e, get, cost, lo, hi, sc, deg) {
    return module.exports.rule('', chan, cls, name, w, g, v, f, c, e, get, cost, lo, hi, sc, deg);
  },
  rule: function rule(id, chan, cls, name, w, g, v, f, c, e, get, cost, lo, hi, sc, deg) {
    return { id: id, chan: chan, cls: cls, name: ex(name), way: ex(w), get: ex(get), cost: ex(cost),
      lo: s(lo), hi: s(hi), sc: s(sc), e: s(e), g: s(g), v: s(v), f: s(f), c: s(c), deg: deg ? ex(deg) : '' };
  }
};
