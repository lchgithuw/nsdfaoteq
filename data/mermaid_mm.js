/* 把 Mermaid mindmap 文本解析成 App 导图节点树（uid/t/d/cur/items） */
(function(root){
  'use strict';
  function T(s){ return String(s || '').trim(); }

  function toNode(label){
    return { uid: '', t: label || '（空）', d: '', cur: 0, items: [] };
  }

  /* 解析 @startmindmap … @endmindmap；返回根节点或 null */
  function parse(raw){
    if(!raw) return null;
    var text = String(raw).replace(/\r\n?/g, '\n');
    var s = text.indexOf('@startmindmap');
    var e = text.lastIndexOf('@endmindmap');
    if(s >= 0 && e > s) text = text.slice(s + '@startmindmap'.length, e);
    else if(e > s && s >= 0) text = text.slice(s + '@startmindmap'.length);

    var lines = text.split('\n');
    var tokens = [];   /* {label, depth} */
    var inNote = false, noteDepth = 0;

    function labelOf(tok){
      var m, l = tok;
      if((m = l.match(/^\[(.+)\]$/))) return T(m[1]);
      if((m = l.match(/^\(\((.+)\)\)$/))) return T(m[1]);
      if((m = l.match(/^\)\)(.+)\(\($/))) return T(m[1]);
      if((m = l.match(/^\((.+)\)$/))) return T(m[1]);
      if((m = l.match(/^\{\{(.+)\}\}$/))) return T(m[1]);
      if((m = l.match(/^\{(.+)\}$/))) return T(m[1]);
      if((m = l.match(/^\[(.+)\]\s*$/))) return T(m[1]);
      return T(l);
    }

    for(var i = 0; i < lines.length; i++){
      var line = lines[i];
      if(/^\s*%%/.test(line)) continue;              /* 注释 */
      if(!/\S/.test(line)) continue;
      var star = line.match(/^(\s*)(\*+)(.*)$/);
      if(!star){
        if(inNote){                                  /* 说明块内部，忽略 */
          continue;
        }
        continue;                                    /* title/其他指令行跳过 */
      }
      var lead = star[1].replace(/\t/g, '  ');
      var depthLevel = lead.length / 2;              /* 以每级 2 个空格计 */
      var depth = star[2].length - 1;
      if(depthLevel >= 1 && Math.floor(depthLevel) > depth) depth = Math.floor(depthLevel);
      var rest = star[3];
      var noteTo = rest.match(/^:::?([\w-]+)/);
      if(noteTo){
        if(inNote && depth > noteDepth){ continue; } /* note 块内部的 * 行属于注释 */
        if(/^:::icon/.test(rest)){ inNote = false; continue; }
        inNote = true; noteDepth = depth;            /* ::: 样式标签本身不建节点 */
        continue;
      }
      if(inNote && depth > noteDepth){ continue; }
      inNote = false;
      tokens.push({ label: labelOf(rest), depth: depth });
    }

    if(!tokens.length) return null;
    /* 归一化：第一行当根，后面的按深度挂到最近的更浅节点 */
    var rootNode = toNode(tokens[0].label);
    rootNode.items = [];
    var stack = [rootNode];
    var lastDepth = 0;
    for(var k = 1; k < tokens.length; k++){
      var tk = tokens[k];
      var d = tk.depth;
      if(d < 1) d = 1;
      if(d > stack.length) d = stack.length;         /* 跨级时挂到最深的可用父节点 */
      stack.length = d;                              /* 父节点在 stack[d-1] */
      var node = toNode(tk.label);
      var parent = stack[d - 1] || rootNode;
      parent.items.push(node);
      stack.push(node);
      lastDepth = d;
    }
    return rootNode;
  }

  function count(n){
    var c = 1;
    (n.items || []).forEach(function(x){ c += count(x); });
    return c;
  }

  /* 节点树 → Mermaid mindmap 文本（可再贴回来） */
  function toMermaid(n){
    var out = ['@startmindmap'];
    (function walk(node, depth){
      var t = String(node.t || '');
      t = t.replace(/[\r\n]+/g, ' ');
      out.push(new Array(depth + 1).join('*') + ' ' + t);
      (node.items || []).forEach(function(x){ walk(x, depth + 1); });
    })(n, 1);
    out.push('@endmindmap');
    return out.join('\n');
  }

  var api = { parse: parse, count: count, toMermaid: toMermaid };
  if(root) root.MERMAID_MM = api;
  if(typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
