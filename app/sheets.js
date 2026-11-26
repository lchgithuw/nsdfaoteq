/* ============================================================
   项目表格（表格式数据表）
   - 一个项目可以挂多个表格：p.sheets = [ {uid,t,cols,rows,res,state} ]
   - cols: [{id,n,w,filter:{on,v,sel:[]}}]   rows: [{uid,c:{colId:val}}]
   - 增删行/列、拖拽调列宽、拖拽调行高、按列筛选（该列出现过的值自动成为选项）
   - 每列默认不筛选（filter.on === false）
   ============================================================ */
(function(){
'use strict';
var App = window.App;
var U = App.util;

var SHEETS = App.sheets = {};
var KEY = 'sheets';             /* 项目上挂表格的字段名 */
if(!U){ throw new Error('sheets.js 必须在 core.js 之后加载'); }

var DEF_W = 150, DEF_H = 34, MIN_W = 56, MAX_W = 900, MIN_H = 24, MAX_H = 400;

function uid(p){ return U.uid(p||'c'); }
function nn(v){ return v==null?'':String(v); }

/* ---------- 结构 ---------- */
SHEETS.blank = function(i){
  var cols=[1,2,3].map(function(){ return {id:uid('col'),n:'',w:DEF_W,filter:{on:false,v:'',sel:[]}}; });
  var rows=[0,1,2,3].map(function(){ var r={uid:uid('r'),c:{}}; cols.forEach(function(c){ r.c[c.id]=''; }); return r; });
  return {uid:uid('st'),t:'表格 '+(i||1),cols:cols,rows:rows,res:{},state:{}};
};
/* 读取项目上的表格并把旧数据补齐（导出/导入后也能用） */
SHEETS.of = function(p){
  if(!p) return [];
  if(!Array.isArray(p[KEY])) p[KEY]=[];
  p[KEY].forEach(function(st){
    if(!st.uid) st.uid=uid('st');
    if(!Array.isArray(st.cols)) st.cols=[];
    if(!Array.isArray(st.rows)) st.rows=[];
    st.cols.forEach(function(c,ci){
      c.id=c.id||uid('col');
      if(c.n==null) c.n='';
      c.w=Math.max(MIN_W,Math.min(MAX_W,parseInt(c.w,10)||DEF_W));
      if(!c.filter||typeof c.filter!=='object') c.filter={on:false,v:'',sel:[]};
      if(!Array.isArray(c.filter.sel)) c.filter.sel=[];
      if(c.filter.v==null) c.filter.v='';
      c.filter.on=!!c.filter.on;
      st.rows.forEach(function(r){ if(r.c[c.id]==null) r.c[c.id]=''; });
    });
    st.rows.forEach(function(r){
      if(!r.uid) r.uid=uid('r');
      if(!r.c||typeof r.c!=='object') r.c={};
      st.cols.forEach(function(c){ if(r.c[c.id]==null) r.c[c.id]=''; });
    });
    if(typeof st.t!=='string') st.t='表格';
    if(!st.res||typeof st.res!=='object') st.res={};
    if(!st.state||typeof st.state!=='object') st.state={};  });
  return p[KEY];
};
SHEETS.byId = function(p,suid){
  if(!p) return null;
  return SHEETS.of(p).filter(function(s){ return s.uid===suid; })[0]||null;
};
SHEETS.colName = function(c,i){
  if(c&&c.n) return c.n;
  var n=i+1, s='';
  while(n>0){ var m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=Math.floor((n-1)/26); }
  return s;
};
SHEETS.state = function(st){
  st.state=st.state||{};
  return st.state;
};
/* 筛选后的行（不改数据） */
SHEETS.view = function(st){
  var on=st.cols.filter(function(c){ return c.filter&&c.filter.on; });
  if(!on.length) return st.rows.slice();
  return st.rows.filter(function(r){
    return on.every(function(c){
      if(c.filter.sel.length) return c.filter.sel.indexOf(nn(r.c[c.id]))>=0;
      var kw=c.filter.v.trim().toLowerCase();
      if(!kw) return true;
      return nn(r.c[c.id]).toLowerCase().indexOf(kw)>=0;
    });
  });
};
SHEETS.activeFilters = function(st){
  return st.cols.filter(function(c){ return c.filter&&c.filter.on&&(c.filter.sel.length||c.filter.v.trim()); }).length;
};
/* 某列出现过的值（按出现次数排序，供筛选面板用） */
SHEETS.distinct = function(st,col){
  var seen={}, out=[];
  st.rows.forEach(function(r){
    var v=nn(r.c[col.id]);
    if(seen[v]){ seen[v].n++; return; }
    seen[v]={v:v,n:1}; out.push(seen[v]);
  });
  out.sort(function(a,b){ return b.n-a.n; });
  return out;
};

/* ---------- 列操作 ---------- */
SHEETS.addCol = function(st,after){
  st.cols=st.cols||[];
  var c={id:uid('col'),n:'',w:DEF_W,filter:{on:false,v:'',sel:[]}};
  var at=typeof after==='number'?after+1:st.cols.length;
  st.cols.splice(at,0,c);
  st.rows.forEach(function(r){ r.c[c.id]=''; });
  return c;
};
SHEETS.delCol = function(st,col){
  st.cols=st.cols||[];
  var i=st.cols.indexOf(col);
  if(i<0) return false;
  if(st.cols.length<=1){ return false; }
  st.cols.splice(i,1);
  st.rows.forEach(function(r){ delete r.c[col.id]; });
  return true;
};
/* ---------- 行操作 ---------- */
SHEETS.addRow = function(st,after){
  st.rows=st.rows||[];
  var r={uid:uid('r'),c:{}};
  st.cols.forEach(function(c){ r.c[c.id]=''; });
  var at=typeof after==='number'?after+1:st.rows.length;
  st.rows.splice(at,0,r);
  return r;
};
SHEETS.delRow = function(st,row){
  var i=st.rows.indexOf(row);
  if(i<0) return false;
  st.rows.splice(i,1);
  if(st.res) delete st.res[row.uid];
  return true;
};
SHEETS.moveRow = function(st,row,dir){
  var i=st.rows.indexOf(row), j=i+dir;
  if(i<0||j<0||j>=st.rows.length) return false;
  st.rows.splice(j,0,st.rows.splice(i,1)[0]);
  return true;
};
SHEETS.moveCol = function(st,col,dir){
  var i=st.cols.indexOf(col), j=i+dir;
  if(i<0||j<0||j>=st.cols.length) return false;
  st.cols.splice(j,0,st.cols.splice(i,1)[0]);
  return true;
};
/* 清空筛选（某列 / 全部） */
SHEETS.clearFilter = function(st,col){
  var cs=col?[col]:st.cols;
  cs.forEach(function(c){ if(c.filter){ c.filter.on=false; c.filter.v=''; c.filter.sel=[]; } });
};

/* ---------- 数据：用表格批量导入/导出「几行文字」 ---------- */
SHEETS.toText = function(st, rows){
  var cols=st.cols, rs=rows||st.rows;
  function cell(v){ v=nn(v); return /[\t\n"]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
  var out=[cols.map(function(c){ return cell(c.n); }).join('\t')];
  rs.forEach(function(r){ out.push(cols.map(function(c){ return cell(r.c[c.id]); }).join('\t')); });
  return out.join('\n');
};
/* 写进系统剪贴板；不支持时退回 prompt 让用户手动复制 */
SHEETS.copy = function(text){
  function fallback(){ try{ window.prompt('复制下面的内容（Ctrl+C）：',text); }catch(e){} }
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){ U.toast('已复制到剪贴板'); }, fallback);
      return;
    }
  }catch(e){}
  fallback();
};
/* 返回 {cols:[名称],rows:[[值...]]}；解析不了返回 null */
SHEETS.parse = function(text){
  if(!text||!text.trim()) return null;
  var src=text.replace(/\r\n?/g,'\n');
  var grid=[], row=[], cell='', q=false, i=0;
  while(i<src.length){
    var ch=src[i];
    if(q){
      if(ch==='"'){ if(src[i+1]==='"'){ cell+='"'; i+=2; continue; } q=false; i++; continue; }
      cell+=ch; i++; continue;
    }
    if(ch==='"'){ q=true; i++; continue; }
    if(ch==='\t'||ch==='|'){ row.push(cell); cell=''; i++; continue; }
    if(ch==='\n'){ row.push(cell); grid.push(row); row=[]; cell=''; i++; continue; }
    cell+=ch; i++;
  }
  row.push(cell); grid.push(row);
  grid=grid.filter(function(r){ return r.some(function(x){ return String(x).trim()!==''; }); });
  if(!grid.length) return null;
  return {cols:grid[0],rows:grid.slice(1)};
};
/* 用文本覆盖一个表格：列名/宽度保留，按列序匹配 */
SHEETS.load = function(st,text){
  var g=SHEETS.parse(text);
  if(!g) return false;
  while(st.cols.length<g.cols.length) SHEETS.addCol(st);
  g.cols.forEach(function(n,i){ var c=st.cols[i]; if(c&&String(n).trim()) c.n=String(n).trim(); });
  st.rows=[];
  g.rows.forEach(function(r){
    var row=SHEETS.addRow(st);
    st.cols.forEach(function(c,i){ row.c[c.id]=r[i]==null?'':String(r[i]); });
  });
  SHEETS.clearFilter(st);
  st.res={};
  return true;
};

/* ============================================================
   渲染
   ============================================================ */
function cellVal(st,col,row){ return nn(row.c[col.id]); }
function qFilter(st,col,i){
  var f=col.filter, act=!!(f.on&&(f.sel.length||f.v.trim()));
  var h='<button type="button" class="st-fbtn'+(act?' on':'')+(f.on?' live':'')+'" data-act="sheet.fpop" data-id="'+st.uid+'" data-col="'+col.id+'" title="筛选这一列（'+(act?'已筛选':'不筛选')+'）">▾</button>';
  return h;
}
function filterPanel(st,col){
  var f=col.filter;
  var vals=SHEETS.distinct(st,col);
  var h='<div class="st-fpanel" data-fpanel="'+col.id+'">';
  h+='<div class="st-fp-h"><b>筛选：'+U.esc(SHEETS.colName(col,st.cols.indexOf(col)))+'</b><button type="button" class="st-x" data-act="sheet.fclose">×</button></div>';
  h+='<label class="st-fp-sw"><input type="checkbox" id="stFOn" data-act="sheet.fon" data-id="'+st.uid+'" data-col="'+col.id+'"'+(f.on?' checked':'')+'> 启用筛选（默认不筛选）</label>';
  h+='<input class="st-fp-q" id="stFQ" placeholder="关键词包含…" value="'+U.esc(f.v)+'" data-act="sheet.fq" data-id="'+st.uid+'" data-col="'+col.id+'">';
  h+='<div class="st-fp-list" id="stFList">';
  if(!vals.length) h+='<p class="muted">这一列还没有内容</p>';
  vals.forEach(function(o){
    var checked=!f.sel.length||f.sel.indexOf(o.v)>=0;
    h+='<label class="st-fp-row'+(checked?'':' off')+'"><input type="checkbox" value="'+U.esc(o.v)+'" data-act="sheet.ftoggle" data-id="'+st.uid+'" data-col="'+col.id+'"'+(checked?' checked':'')+'> <span>'+U.esc(o.v===''?'（空白）':o.v)+'</span><i>'+o.n+'</i></label>';
  });
  h+='</div>';
  h+='<div class="st-fp-f"><button type="button" data-act="sheet.fall" data-id="'+st.uid+'" data-col="'+col.id+'">全选</button>'
    +'<button type="button" data-act="sheet.fnone" data-id="'+st.uid+'" data-col="'+col.id+'">全不选</button>'
    +'<button type="button" class="primary" data-act="sheet.fclear" data-id="'+st.uid+'" data-col="'+col.id+'">关闭筛选</button></div>';
  h+='</div>';
  return h;
}

SHEETS.tableHTML = function(p,st){
  var vo=SHEETS.view(st), onN=SHEETS.activeFilters(st);
  var h='<div class="st-wrap">';
  h+='<div class="st-tools">';
  h+='<button type="button" data-act="sheet.add-row" data-id="'+p.uid+'" data-sheet="'+st.uid+'">+ 行</button>';
  h+='<button type="button" data-act="sheet.add-col" data-id="'+p.uid+'" data-sheet="'+st.uid+'">+ 列</button>';
  h+='<button type="button" data-act="sheet.text" data-id="'+p.uid+'" data-sheet="'+st.uid+'">文本编辑</button>';
  h+='<button type="button" data-act="sheet.copy" data-id="'+p.uid+'" data-sheet="'+st.uid+'">复制</button>';
  h+='<button type="button" data-act="sheet.add" data-id="'+p.uid+'">+ 表格</button>';
  h+='<button type="button" data-act="sheet.clear-filters" data-id="'+p.uid+'" data-sheet="'+st.uid+'"'+(onN?'':' disabled')+'>清空筛选'+(onN?'（'+onN+'）':'')+'</button>';
  h+='<span class="st-count">'+vo.length+' / '+st.rows.length+' 行 · '+st.cols.length+' 列</span>';
  h+='</div>';
  if(!vo.length&&st.rows.length){
    h+='<p class="st-empty">当前筛选下没有行。<button type="button" class="lnk" data-act="sheet.clear-filters" data-id="'+p.uid+'" data-sheet="'+st.uid+'">清空筛选</button></p>';
  }
  /* 筛选面板贴在这个滚动框上沿，避免被表格滚动区裁掉 */
  h+='<div class="st-main"><div id="stFHost" class="st-fhost"></div>';
  h+='<div class="st-scroll"><table class="st" data-sheet="'+st.uid+'">';
  /* 列宽（colgroup，拖拽时改这里） */
  h+='<colgroup><col class="st-idxw">'
    +st.cols.map(function(c){ return '<col style="width:'+c.w+'px">'; }).join('')
    +'<col class="st-actw"></colgroup>';
  /* 表头 */
  h+='<thead><tr class="st-hr">';
  h+='<th class="st-idx">#</th>';
  st.cols.forEach(function(c,i){
    var act=!!(c.filter&&c.filter.on&&(c.filter.sel.length||c.filter.v.trim()));
    h+='<th class="st-th'+(act?' filtered':'')+'" data-col="'+c.id+'">'
      +'<div class="st-thin"><input class="st-hname" value="'+U.esc(c.n)+'" placeholder="'+SHEETS.colName(c,i)+'" data-act="sheet.col-name" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-col="'+c.id+'">'
      +'<button type="button" class="st-fbtn'+(act?' on':'')+(c.filter.on?' live':'')+'" data-act="sheet.fpop" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-col="'+c.id+'" title="筛选这一列">▾</button>'
      +'<button type="button" class="st-x" data-act="sheet.del-col" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-col="'+c.id+'" title="删除这一列">×</button></div>'
      +'<span class="st-grip" data-act="sheet.grip-col" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-col="'+c.id+'" title="拖动调整列宽"></span>'
      +(c.filter&&c.filter.on?'<span class="st-fbadge" title="这一列已开启筛选">筛</span>':'')
      +'</th>';
  });
  h+='<th class="st-actcol"></th></tr></thead>';
  /* 表体 */
  h+='<tbody>';
  vo.forEach(function(r){
    var ri=st.rows.indexOf(r);
    h+='<tr class="st-r" style="height:'+(st.res[r.uid]||DEF_H)+'px" data-row="'+r.uid+'">';
    h+='<td class="st-idx">'+(ri+1)+'</td>';
    st.cols.forEach(function(c){
      h+='<td class="st-td"><textarea class="st-cell" rows="1" data-act="sheet.cell" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-row="'+r.uid+'" data-col="'+c.id+'">'+U.esc(cellVal(st,c,r))+'</textarea>'
        +'<span class="st-rgrip" data-act="sheet.grip-row" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-row="'+r.uid+'" title="拖动调整行高"></span></td>';
    });
    h+='<td class="st-actcol"><button type="button" class="st-x" data-act="sheet.del-row" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-row="'+r.uid+'" title="删除这一行">×</button></td>';
    h+='</tr>';
  });
  if(!st.rows.length) h+='<tr><td class="st-emptycell" colspan="'+(st.cols.length+2)+'">空表格：点「+ 行」开始填</td></tr>';
  h+='</tbody></table></div>';
  /* 底部操作 */
  h+='<div class="st-foot">'
    +'<button type="button" data-act="sheet.add-row" data-id="'+p.uid+'" data-sheet="'+st.uid+'">+ 添加行</button>'
    +'<button type="button" data-act="sheet.add-col" data-id="'+p.uid+'" data-sheet="'+st.uid+'">+ 添加列</button>'
    +'<button type="button" data-act="sheet.text" data-id="'+p.uid+'" data-sheet="'+st.uid+'">文本编辑（批量）</button>'
    +'<button type="button" data-act="sheet.del" data-id="'+p.uid+'" data-sheet="'+st.uid+'" class="danger">删除这个表格</button>'
    +'</div>';
  h+='</div>';
  h+='</div>';
  return h;
};

/* 表格列表（详情里）：折叠显示，默认展开第一个 */
SHEETS.listHTML = function(p){
  var list=SHEETS.of(p);
  var h='<div class="st-block"><div class="st-block-h"><h4>表格</h4>'
    +'<button type="button" class="st-addbtn" data-act="sheet.add" data-id="'+p.uid+'">+ 新增表格</button></div>';
  if(!list.length){
    h+='<p class="muted st-none">这个项目还没有表格。点「+ 新增表格」建一个（可以给一个项目建多个表格，比如「素材清单」「渠道台账」）。</p>';
  }
  list.forEach(function(st,i){
    var extra=st.rows.length+' 行 · '+st.cols.length+' 列';
    h+='<details class="st-item" data-sheet="'+st.uid+'"'+(i===0?' open':'')+'>'
      +'<summary><b>'+U.esc(st.t||('表格 '+(i+1)))+'</b><span class="muted">'+extra+'</span>'
      +'<span class="st-sum-acts"><span class="lnk" data-act="sheet.rename" data-id="'+p.uid+'" data-sheet="'+st.uid+'">改名</span></span></summary>'
      +'<div class="st-body" data-sheet="'+st.uid+'">'+SHEETS.tableHTML(p,st)+'</div>'
      +'</details>';
  });
  h+='</div>';
  return h;
};

/* ---------- 读取 DOM 中的表格到数据（保存前调用） ---------- */
SHEETS.pull = function(p){
  var list=SHEETS.of(p);
  list.forEach(function(st){
    var wrap=document.querySelector('[data-sheet="'+st.uid+'"][data-st-wrap]');
    if(!wrap){
      /* 兜底：从详情里的表格（如果有）读 */
      var tb=document.querySelector('table.st[data-sheet="'+st.uid+'"]');
      if(!tb) return;
      wrap=tb;
    }
    var ths=wrap.querySelectorAll('thead th.st-th');
    ths.forEach(function(th){
      var c=st.cols.filter(function(x){ return x.id===th.getAttribute('data-col'); })[0];
      if(!c) return;
      var inp=th.querySelector('.st-hname');
      if(inp&&inp.value!==c.n) c.n=inp.value;
    });
    wrap.querySelectorAll('textarea.st-cell').forEach(function(ta){
      var rid=ta.getAttribute('data-row'), cid=ta.getAttribute('data-col');
      var r=st.rows.filter(function(x){ return x.uid===rid; })[0];
      if(!r) return;
      var v=ta.value;
      if(v.charAt(v.length-1)==='\n') v=v.slice(0,-1);
      if(r.c[cid]!==v) r.c[cid]=v;
    });
  });
};

/* ============================================================
   动作
   ============================================================ */
function ctx(d){
  var p=App.proj.byId(d.id);
  if(!p){ U.toast('项目不存在'); return null; }
  var st=SHEETS.byId(p,d.sheet);
  if(!st){ U.toast('表格不存在'); return null; }
  return {p:p,st:st};
}
function touch(p){ App.saveNow(); }
function rerender(p,st){
  var host=document.querySelector('.st-body[data-sheet="'+st.uid+'"]');
  if(host&&host.querySelector('table.st')){ host.innerHTML=SHEETS.tableHTML(p,st); return; }
  if(App.modal&&App.modal.isOpen&&App._refreshSheetHost&&App._refreshSheetHost()) return;
  App.render();
}
/* 展开时懒渲染 */
App.action('sheet.toggle', function(d){
  var c=ctx(d); if(!c) return;
  var host=document.querySelector('.st-body[data-sheet="'+c.st.uid+'"]');
  if(!host) return;
  if(!c.st.state.rendered){ c.st.state.rendered=true; host.innerHTML=SHEETS.tableHTML(c.p,c.st); }
});
App.action('sheet.add', function(d){
  var p=App.proj.byId(d.id); if(!p){ U.toast('项目不存在'); return; }
  var list=SHEETS.of(p);
  list.push(SHEETS.blank(list.length+1));
  list[list.length-1].state.rendered=true;
  App.saveNow();
  U.toast('已新增表格');
  App.render();
  var det=document.querySelector('.st-item:last-child');
  if(det&&det.scrollIntoView) det.scrollIntoView({block:'nearest'});
});
App.action('sheet.rename', function(d){
  var c=ctx(d); if(!c) return;
  App.form.open('表格名称',[{k:'t',label:'名称'}],{t:c.st.t},function(o){
    c.st.t=o.t.trim()||'表格';
    App.saveNow(); U.toast('已改名'); App.render();
  });
});
App.action('sheet.del', function(d){
  var c=ctx(d); if(!c) return;
  App.modal.open({
    title:'删除表格',
    body:'<p class="importbox">删除「'+U.esc(c.st.t)+'」（'+c.st.rows.length+' 行）？<br>这个操作不能撤销。</p>',
    saveText:'删除',
    onSave:function(){
      c.p[KEY]=SHEETS.of(c.p).filter(function(x){ return x.uid!==c.st.uid; });
      App.saveNow(); U.toast('已删除表格'); App.render();
    }
  });
});
App.action('sheet.add-row', function(d){
  var c=ctx(d); if(!c) return;
  SHEETS.addRow(c.st);
  c.st.state.rendered=true;
  App.saveNow(); rerender(c.p,c.st);
});
App.action('sheet.del-row', function(d){
  var c=ctx(d); if(!c) return;
  var r=c.st.rows.filter(function(x){ return x.uid===d.row; })[0];
  if(!r) return;
  SHEETS.delRow(c.st,r);
  App.saveNow(); rerender(c.p,c.st);
});
App.action('sheet.add-col', function(d){
  var c=ctx(d); if(!c) return;
  SHEETS.addCol(c.st);
  c.st.state.rendered=true;
  App.saveNow(); rerender(c.p,c.st);
});
App.action('sheet.del-col', function(d){
  var c=ctx(d); if(!c) return;
  if(c.st.cols.length<=1){ U.toast('至少要保留一列'); return; }
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  var name=SHEETS.colName(col,c.st.cols.indexOf(col));
  var n=c.st.rows.filter(function(r){ return nn(r.c[col.id]).trim()!==''; }).length;
  if(n && !window.confirm('删除列「'+name+'」？这一列有 '+n+' 格内容，会一起删掉。')) return;
  SHEETS.delCol(c.st,col);
  App.saveNow(); rerender(c.p,c.st);
});
App.action('sheet.col-name', function(d){ /* 输入时已在 input 事件里保存，这里只做兜底 */ });
App.action('sheet.cell', function(d){ /* 同上，input 事件里保存 */ });

/* 筛选面板 */
function openPanel(d){
  var host=document.querySelector('.st-body[data-sheet="'+d.sheet+'"] #stFHost');
  if(!host) host=document.getElementById('stFHost');
  if(!host) return;
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  host.setAttribute('data-col',col.id);
  host.innerHTML=filterPanel(c.st,col);
}
App.action('sheet.fpop', function(d){
  var host=document.querySelector('.st-body[data-sheet="'+d.sheet+'"] #stFHost');
  if(!host) host=document.getElementById('stFHost');
  if(!host) return;
  if(host.getAttribute('data-col')===d.col&&host.innerHTML){
    host.innerHTML=''; host.removeAttribute('data-col'); return;
  }
  openPanel(d);
});
App.action('sheet.fclose', function(){
  var hosts=document.querySelectorAll('#stFHost');
  Array.prototype.forEach.call(hosts,function(h){ h.innerHTML=''; h.removeAttribute('data-col'); });
});
App.action('sheet.fon', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  var el=document.getElementById('stFOn');
  col.filter.on=el?el.checked:!col.filter.on;
  if(!col.filter.on){ col.filter.v=''; col.filter.sel=[]; }
  App.saveNow(); rerender(c.p,c.st); openAgain(d);
});
App.action('sheet.fq', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  var el=document.getElementById('stFQ');
  if(!col||!el) return;
  col.filter.on=true; col.filter.v=el.value; col.filter.sel=[];
  App.saveNow(); rerender(c.p,c.st);
  var q=document.getElementById('stFQ'); if(q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); }
  openAgain(d);
});
App.action('sheet.ftoggle', function(d){ /* 实际由 change 事件处理 */ });
App.action('sheet.fall', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  col.filter.on=true; col.filter.sel=[]; col.filter.v='';
  App.saveNow(); rerender(c.p,c.st); openAgain(d);
});
App.action('sheet.fnone', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  var all=SHEETS.distinct(c.st,col).map(function(o){ return o.v; });
  if(!all.length){ U.toast('这一列没有可选内容'); return; }
  col.filter.on=true; col.filter.v=''; col.filter.sel=all;
  App.saveNow(); rerender(c.p,c.st); openAgain(d);
  U.toast('已全不选（表格将为空行），改选后立即生效');
});
App.action('sheet.fclear', function(d){
  var c=ctx(d); if(!c) return;
  var col=d.col?c.st.cols.filter(function(x){ return x.id===d.col; })[0]:null;
  SHEETS.clearFilter(c.st,col);
  App.saveNow(); rerender(c.p,c.st);
  var host=document.querySelector('#stFHost'); if(host){ host.innerHTML=''; host.removeAttribute('data-col'); }
});
App.action('sheet.clear-filters', function(d){
  var c=ctx(d); if(!c) return;
  SHEETS.clearFilter(c.st);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('筛选已清空');
});
function openAgain(d){
  var host=document.querySelector('.st-body[data-sheet="'+d.sheet+'"] #stFHost');
  if(!host){
    var h2=document.getElementById('stFHost');
    if(h2&&h2.getAttribute('data-col')===d.col) host=h2;
  }
  if(host&&host.getAttribute('data-col')===d.col&&!host.innerHTML) openPanel(d);
}

/* 复制当前（筛选后的）表格为 Tab 分隔文本，可直接粘进 Excel/表格软件 */
App.action('sheet.copy', function(d){
  var c=ctx(d); if(!c) return;
  var rows=SHEETS.view(c.st);
  if(!rows.length){ U.toast('当前没有可复制的行'); return; }
  SHEETS.copy(SHEETS.toText(c.st,rows));
});

App.action('sheet.copy-text', function(){
  var el=document.getElementById('stText');
  if(el) SHEETS.copy(el.value);
});
App.action('sheet.paste-parse', function(){
  var el=document.getElementById('stText');
  var info=document.getElementById('stParseInfo');
  if(!el||!info) return;
  var g=SHEETS.parse(el.value);
  if(!g){ info.textContent='解析不出内容'; return; }
  info.textContent='识别到 '+g.cols.length+' 列 / '+g.rows.length+' 行：'+g.cols.join(' | ');
});
/* 文本编辑（批量粘贴 / 导出） */
App.action('sheet.text', function(d){
  var c=ctx(d); if(!c) return;
  var txt=SHEETS.toText(c.st);
  App.modal.open({
    title:'文本编辑：'+c.st.t,
    saveText:'按文本重建表格',
    body:'<div class="importbox">'
      +'<p>第一行是列名，之后每行一条记录。用 <b>Tab</b>（从 Excel/表格复制时自动就是 Tab）或 <b>|</b> 分隔；含 Tab/引号的格子会自动加引号。</p>'
      +'<textarea id="stText" rows="14" style="width:100%;box-sizing:border-box;font-family:var(--mono);font-size:12px;background:#0a0e13;color:var(--text);border:1px solid var(--line);border-radius:6px;padding:8px">'+U.esc(txt)+'</textarea>'
      +'<div class="cap" style="display:flex;gap:8px;margin:8px 0">'
      +'<button type="button" data-act="sheet.copy-text">复制全部</button>'
      +'<button type="button" data-act="sheet.paste-parse">解析并预览</button>'
      +'<span class="muted" id="stParseInfo"></span></div>'
      +'<p class="muted">保存后会清空这个表格现有的行（列名按顺序保留）。</p>'
      +'</div>',
    onSave:function(){
      var el=document.getElementById('stText');
      if(!el) return false;
      if(!SHEETS.load(c.st,el.value)){ U.toast('没有可解析的内容'); return false; }
      c.st.state.rendered=true;
      App.saveNow(); rerender(c.p,c.st);
      U.toast('已按文本重建（'+c.st.rows.length+' 行）');
    }
  });
});

/* ---------- 事件绑定：输入 / 勾选 / 拖拽调宽高 ---------- */
document.addEventListener('input', function(e){
  var t=e.target;
  if(!t||!t.getAttribute) return;
  var act=t.getAttribute('data-act');
  if(act==='sheet.cell'){
    var d={id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),row:t.getAttribute('data-row'),col:t.getAttribute('data-col')};
    var c=ctx(d); if(!c) return;
    SHEETS.cellInput(c.st,d.row,d.col,t.value);
    App.saveNow();
    return;
  }
  if(act==='sheet.col-name'){
    var d2={id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),col:t.getAttribute('data-col')};
    var c2=ctx(d2); if(!c2) return;
    var col=c2.st.cols.filter(function(x){ return x.id===d2.col; })[0];
    if(col) col.n=t.value;
    App.saveNow();
    return;
  }
  if(act==='sheet.fq'){
    App.actions['sheet.fq']({id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),col:t.getAttribute('data-col')});
  }
}, true);
document.addEventListener('change', function(e){
  var t=e.target;
  if(!t||!t.getAttribute) return;
  var act=t.getAttribute('data-act');
  if(act==='sheet.ftoggle'){
    var d={id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),col:t.getAttribute('data-col')};
    var c=ctx(d); if(!c) return;
    var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
    if(!col) return;
    var v=t.value;
    var all=SHEETS.distinct(c.st,col).map(function(o){ return o.v; });
    var sel=col.filter.sel.length?col.filter.sel.slice():all.slice();
    var i=sel.indexOf(v);
    if(t.checked&&i<0) sel.push(v);
    if(!t.checked&&i>=0) sel.splice(i,1);
    if(!sel.length){ U.toast('至少要留一个值；想全部显示请点「关闭筛选」'); t.checked=true; return; }
    col.filter.on=true; col.filter.sel=sel;
    App.saveNow(); rerender(c.p,c.st); openAgain(d);
    return;
  }
  if(act==='sheet.fon'){ App.actions['sheet.fon']({id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),col:t.getAttribute('data-col')}); }
}, true);
/* 双击展开时懒渲染 */
document.addEventListener('toggle', function(e){
  var det=e.target;
  if(!det||!det.classList||!det.classList.contains('st-item')) return;
  if(!det.open) return;
  var uidv=det.getAttribute('data-sheet');
  var body=det.querySelector('.st-body');
  if(!body||body.querySelector('table.st')) return;
  var p=App.proj.current()||null;
  var owner=null;
  (App.db.projects||[]).forEach(function(x){
    if(!owner&&SHEETS.of(x).some(function(s){ return s.uid===uidv; })) owner=x;
  });
  var st=owner?SHEETS.byId(owner,uidv):null;
  if(!st) return;
  st.state.rendered=true;
  body.innerHTML=SHEETS.tableHTML(owner,st);
}, true);
/* 拖拽调整列宽 / 行高（鼠标 + 触屏） */
(function(){
  var st=null;
  function startDrag(x,y,t){
    var act=t.getAttribute('data-act');
    var d={id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),row:t.getAttribute('data-row'),col:t.getAttribute('data-col')};
    var c=ctx(d);
    if(!c) return false;
    var col=c.st.cols.filter(function(x2){ return x2.id===d.col; })[0];
    var tbl=t.closest?t.closest('table'):null;
    var th=t.closest?t.closest('th'):null;
    var tr=d.row&&t.closest?t.closest('tr'):null;
    st={act:act,db:c.st,col:col,row:d.row,tbl:tbl,th:th,tr:tr,
        x:x,y:y,
        w0:col?col.w:DEF_W,
        h0:d.row?(c.st.res[d.row]||DEF_H):0};
    document.body.classList.add(act==='sheet.grip-col'?'st-col-resize':'st-row-resize');
    return true;
  }
  function moveDrag(x,y){
    if(!st) return;
    if(st.act==='sheet.grip-col'){
      var w=Math.max(MIN_W,Math.min(MAX_W,st.w0+(x-st.x)));
      if(st.col) st.col.w=w;
      var cols=st.tbl?st.tbl.querySelectorAll('colgroup col'):[];
      if(st.col&&cols.length){
        var idx=st.st.cols.indexOf(st.col);
        var el=cols[idx];
        if(el) el.style.width=w+'px';
      }
      if(st.th) st.th.style.minWidth=w+'px';
    }else{
      var h=Math.max(MIN_H,Math.min(MAX_H,st.h0+(y-st.y)));
      if(st.row) st.db.res[st.row]=h;
      if(st.tr) st.tr.style.height=h+'px';
    }
  }
  function endDrag(){
    if(!st) return;
    st=null;
    document.body.classList.remove('st-col-resize','st-row-resize');
    App.saveNow();
  }
  function gripOf(t){
    if(!t) return null;
    if(t.closest) return t.closest('[data-act="sheet.grip-col"],[data-act="sheet.grip-row"]');
    return null;
  }
  document.addEventListener('mousedown', function(e){
    var g=gripOf(e.target);
    if(!g) return;
    if(startDrag(e.clientX,e.clientY,g)){ e.preventDefault(); }
  });
  document.addEventListener('mousemove', function(e){
    if(!st) return;
    e.preventDefault();
    moveDrag(e.clientX,e.clientY);
  });
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchstart', function(e){
    var g=gripOf(e.target);
    if(!g||!e.touches||!e.touches.length) return;
    if(startDrag(e.touches[0].clientX,e.touches[0].clientY,g)){ /* 不 preventDefault，保留滚动 */ }
  }, {passive:true});
  document.addEventListener('touchmove', function(e){
    if(!st||!e.touches||!e.touches.length) return;
    e.preventDefault();
    moveDrag(e.touches[0].clientX,e.touches[0].clientY);
  }, {passive:false});
  document.addEventListener('touchend', endDrag);
})();
/* 单元格内容变化（含删除键清空） */
SHEETS.cellInput = function(st,rowId,colId,v){
  var r=st.rows.filter(function(x){ return x.uid===rowId; })[0];
  if(!r) return;
  r.c[colId]=v;
};

window.__SHEETS=SHEETS;
})();
