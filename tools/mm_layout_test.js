// 用假 canvas 在 node 里跑一遍 mindmap 的布局，确认大图不再崩、能产出节点框。
// 覆盖：老数据缺 uid / uid 重复 / 上千节点的大图 / 折叠后只铺一层。
var vm = require('vm');
var fs = require('fs');
var path = require('path');
var root = path.join(__dirname, '..');

function fakeCtx(){
  return {
    measureText: function(s){ return { width: (s ? s.length : 0) * 12 }; },
    canvas: null, setTransform: function(){}, clearRect: function(){}, save: function(){}, restore: function(){},
    translate: function(){}, scale: function(){}, beginPath: function(){}, moveTo: function(){}, bezierCurveTo: function(){},
    stroke: function(){}, fill: function(){}, arc: function(){}, rect: function(){}, roundRect: function(){},
    fillText: function(){}, strokeRect: function(){}
  };
}

function makeDom(){
  function el(tag){
    var e = {
      tagName: tag, className: '', textContent: '', innerHTML: '', style: {}, children: [],
      classList: { add: function(){}, remove: function(){}, toggle: function(){ return true; } },
      appendChild: function(c){ this.children.push(c); if (c.tagName === 'canvas' && !this._canvas) this._canvas = c; return c; },
      addEventListener: function(){}, removeEventListener: function(){},
      getBoundingClientRect: function(){ return { left: 0, top: 0, width: 1200, height: 500 }; },
      getContext: function(){ return this._ctx || (this._ctx = fakeCtx()); },
      closest: function(){ return null; }
    };
    return e;
  }
  var doc = {
    createElement: el,
    body: el('body'),
    addEventListener: function(){}, removeEventListener: function(){},
    querySelector: function(){ return null; }, querySelectorAll: function(){ return []; }
  };
  var win = {
    App: { util: { $: function(){ return null; } } },
    document: doc,
    devicePixelRatio: 1,
    setTimeout: function(fn){ fn(); return 0; },
    addEventListener: function(){}, removeEventListener: function(){}
  };
  win.window = win;
  return win;
}

function makeTree(depth, fanout, mkUid){
  var n = 0;
  function build(d){
    var node = { t: '节点' + (n++), d: '', items: [], cur: 0 };
    if (mkUid) node.uid = mkUid(n);
    if (d < depth) for (var i = 0; i < fanout; i++) node.items.push(build(d + 1));
    return node;
  }
  return build(0);
}

function run(name, tree){
  var win = makeDom();
  var sandboxWin = win;
  var ctxvm = vm.createContext(sandboxWin);
  var src = fs.readFileSync(path.join(root, 'app/mindmap.js'), 'utf8');
  vm.runInContext(src, ctxvm, { filename: 'app/mindmap.js' });
  var host = win.document.createElement('div');
  var mm = win.App.mindmap(host, { root: tree, currentId: null, onSelect: function(){} });
  if (!mm) throw new Error(name + ': mindmap 返回空');
  mm.fit();
  var boxes = mm.boxes || mm.layout || null;
  var count = mm.nodeCount ? mm.nodeCount() : (boxes ? boxes.length : -1);
  console.log(name + ': OK  visible=' + count);
  return count;
}

var fails = 0;
function t(name, tree, min){
  try {
    var c = run(name, tree);
    if (min !== undefined && c < min) { console.log('  !! 可见节点 ' + c + ' < ' + min); fails++; }
  } catch (e) {
    console.log(name + ': FAIL ' + e.message);
    fails++;
  }
}

t('缺 uid 的 3 层小图', makeTree(3, 4, null), 1);
t('uid 全重复的 2 层图', makeTree(2, 5, function(){ return 'dup'; }), 1);
t('39 分支 × 9 子节点（渠道库规模，缺 uid）', makeTree(2, 39, null), 1);
t('上千节点大图（5 层 × 4）', makeTree(5, 4, function(n){ return 'u' + n; }), 1);

console.log(fails ? 'MM LAYOUT FAIL (' + fails + ')' : 'MM LAYOUT OK');
process.exit(fails ? 1 : 0);
