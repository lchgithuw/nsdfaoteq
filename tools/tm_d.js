var T = require('./tmdata_legacy.js');
var r = T.r;
var CH_REQUEST = [];
var REQ = [];
function A() { CH_REQUEST.push(r.apply(null, Array.prototype.slice.call(arguments))); }
function P(chan) { var a = Array.prototype.slice.call(arguments, 1); a.push(chan); REQ.push(r.apply(null, a)); }

// A 形式：渠道请求型机会
A('C01', '超短线', '壁纸/表情包/头像小制作', '做壁纸表情包卖图', '单张 1-10 元，量起来日 20-100 元', '0 元', '5 分', '5 分', '3.5 分', '1 分', '1 分', '0-50 元/日', '100 元/日', '合规（素材版权）', '中：平台流行期', '当天做 20 张挂闲鱼');
// 按渠道新建的「超短线」明细条目（v2 明细版，tm_usd.js）
module.exports = { CH_REQUEST: CH_REQUEST, REQ: REQ };
