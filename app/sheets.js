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
/* 筛选后的行（不改数据）
   规则：某列勾掉了至少一个值（sel 非空）→ 只显示勾选的那些值；
        某列有「隐藏值」（hide，用于新出现值的默认勾选）→ 不带这些值；
        关键词 → 包含即命中。
   多列之间是「并且」。没有筛选的列不参与。 */
function selActive(f){ return !!(f.sel&&f.sel.length)||!!(f.hide&&f.hide.length); }
SHEETS.view = function(st){
  var on=st.cols.filter(function(c){ return c.filter&&(selActive(c.filter)||(c.filter.v||'').trim()); });
  if(!on.length) return st.rows.slice();
  return st.rows.filter(function(r){
    return on.every(function(c){
      var v=nn(r.c[c.id]);
      if(c.filter.hide&&c.filter.hide.length){
        if(c.filter.hide.indexOf(v)>=0) return false;
      }else if(c.filter.sel&&c.filter.sel.length){
        if(c.filter.sel.indexOf(v)<0) return false;
      }
      var kw=(c.filter.v||'').trim().toLowerCase();
      if(kw&&v.toLowerCase().indexOf(kw)<0) return false;
      return true;
    });
  });
};
SHEETS.activeFilters = function(st){
  return st.cols.filter(function(c){ return c.filter&&(selActive(c.filter)||(c.filter.v||'').trim()); }).length;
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
/* 把一列/一行移动到指定下标（长按拖动排序用；to 是移动前坐标系里的位置） */
SHEETS.colTo = function(st,col,to){
  var from=st.cols.indexOf(col);
  if(from<0) return false;
  to=Math.max(0,Math.min(to,st.cols.length-1));
  if(to===from) return false;
  st.cols.splice(to,0,st.cols.splice(from,1)[0]);
  return true;
};
SHEETS.rowTo = function(st,row,to){
  var from=st.rows.indexOf(row);
  if(from<0) return false;
  to=Math.max(0,Math.min(to,st.rows.length-1));
  if(to===from) return false;
  st.rows.splice(to,0,st.rows.splice(from,1)[0]);
  return true;
};
/* ---------- 复制 / 粘贴（行、列） ---------- */
function newRow(st){ var r={uid:uid('r'),c:{}}; st.cols.forEach(function(c){ r.c[c.id]=''; }); return r; }
function cloneRow(st,src){
  var r={uid:uid('r'),c:{}};
  st.cols.forEach(function(c){ r.c[c.id]=nn(src.c?src.c[c.id]:''); });
  return r;
}
SHEETS.copyRow = function(row){
  var cells=[], c=row.c||{};
  Object.keys(c).forEach(function(k){ cells.push(nn(c[k])); });
  return {kind:'row',c:JSON.parse(JSON.stringify(c)),cells:cells};
};
SHEETS.copyCol = function(st,col){
  return {kind:'col',n:col.n||'',w:col.w||DEF_W,vals:st.rows.map(function(r){ return nn(r.c[col.id]); })};
};
/* 粘贴行：插到 target 行之后（没有 target 就追加），返回新行 */
SHEETS.pasteRow = function(st,clip,afterRow){
  if(!clip||clip.kind!=='row') return null;
  var idx=afterRow?st.rows.indexOf(afterRow)+1:st.rows.length;
  if(idx<=0) idx=st.rows.length;
  var r={uid:uid('r'),c:{}};
  st.cols.forEach(function(c){ r.c[c.id]=nn(clip.c[c.id]); });
  st.rows.splice(idx,0,r);
  return r;
};
/* 复制行：插到目标行之后（不传就追加），内容照抄 */
SHEETS.duplicateRow = function(st,src,afterRow){
  var idx=(afterRow?st.rows.indexOf(afterRow)+1:st.rows.indexOf(src)+1);
  if(idx<=0) idx=st.rows.length;
  var r=cloneRow(st,src);
  st.rows.splice(idx,0,r);
  return r;
};
/* 粘贴列：插到 target 列之后（没有 target 就追加） */
SHEETS.pasteCol = function(st,clip,afterCol){
  if(!clip||clip.kind!=='col') return null;
  var at=(typeof afterCol==='number'&&afterCol>=0)?afterCol+1:st.cols.length;
  var c={id:uid('col'),n:clip.n||'',w:clip.w||DEF_W,filter:{on:false,v:'',sel:[]}};
  st.cols.splice(at,0,c);
  st.rows.forEach(function(r,i){ r.c[c.id]=nn(clip.vals[i]); });
  return c;
};
/* 复制列：整列照抄，插到目标列之后 */
SHEETS.duplicateCol = function(st,src,afterCol){
  var vals=st.rows.map(function(r){ return nn(r.c[src.id]); });
  var at=(typeof afterCol==='number')?afterCol+1:st.cols.indexOf(src)+1;
  var c={id:uid('col'),n:src.n||'',w:src.w||DEF_W,filter:{on:false,v:'',sel:[]}};
  st.cols.splice(at,0,c);
  st.rows.forEach(function(r,i){ r.c[c.id]=vals[i]; });
  return c;
};
/* 清掉某一行 / 某一列的内容（保留行列） */
SHEETS.clearRow = function(st,row){ st.cols.forEach(function(c){ row.c[c.id]=''; }); };
SHEETS.clearCol = function(st,col){ st.rows.forEach(function(r){ r.c[col.id]=''; }); };
/* 清空筛选（某列 / 全部） */
SHEETS.clearFilter = function(st,col){
  var cs=col?[col]:st.cols;
  cs.forEach(function(c){ if(c.filter){ c.filter.on=false; c.filter.v=''; c.filter.sel=[]; c.filter.hide=[]; } });
};
/* 勾/取消某列的一个值。勾上的值存在 sel 里（= 白名单）；全部勾上时清空 sel 表示「不过滤」 */
SHEETS.toggleVal = function(st,col,v,checked){
  var all=SHEETS.distinct(st,col).map(function(o){ return o.v; });
  var cur=checkedSet(st,col);
  var i=cur.indexOf(v);
  if(checked&&i<0) cur.push(v);
  if(!checked&&i>=0) cur.splice(i,1);
  if(cur.length===all.length){ col.filter.sel=[]; col.filter.hide=[]; }
  else if(cur.length===0){ col.filter.sel=[]; col.filter.hide=all.slice(); }
  else {
    /* 用 hide 表达「少数不勾」，这样以后新出现的值默认不显示；
       勾掉的是多数时用 sel 白名单更省 */
    if(cur.length<=all.length/2){ col.filter.sel=cur.slice(); col.filter.hide=[]; }
    else { col.filter.sel=[]; col.filter.hide=all.filter(function(x){ return cur.indexOf(x)<0; }); }
  }
  col.filter.on=selActive(col.filter);
  if(!col.filter.on) col.filter.v='';
  return col.filter;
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
  var f=col.filter, act=selActive(f)||!!(f.v||'').trim();
  var h='<button type="button" class="st-fbtn'+(act?' on':'')+'" data-act="sheet.fpop" data-id="'+st.uid+'" data-col="'+col.id+'" title="筛选这一列（'+(act?'已筛选':'全部显示')+'）">▾</button>';
  return h;
}
/* 某列当前「勾选了」哪些值：没有筛选时 = 全部值；有筛选时按 sel/hide 算出来 */
function checkedSet(st,col){
  var all=SHEETS.distinct(st,col).map(function(o){ return o.v; });
  var f=col.filter;
  if(f.hide&&f.hide.length){
    return all.filter(function(v){ return f.hide.indexOf(v)<0; });
  }
  if(f.sel&&f.sel.length) return f.sel.slice();
  return all;
}
function filterPanel(st,col){
  /* 面板按「列 id」定位，重绘后靠 openAgain 自动重新打开 */
  var f=col.filter;
  var vals=SHEETS.distinct(st,col);
  var picked=checkedSet(st,col);
  var total=vals.length, got=vals.filter(function(o){ return picked.indexOf(o.v)>=0; }).length;
  var h='<div class="st-fpanel" data-fpanel="'+col.id+'">';
  h+='<div class="st-fp-h"><b>只看哪些「'+U.esc(SHEETS.colName(col,st.cols.indexOf(col)))+'」</b>'
     +'<button type="button" class="st-x" data-act="sheet.fclose" data-id="'+st.uid+'" data-col="'+col.id+'" title="收起（筛选会保留）">×</button></div>';
  h+='<p class="st-fp-tip">勾上的才显示，默认全部勾上。</p>';
  h+='<div class="st-fp-list" id="stFList">';
  if(!vals.length) h+='<p class="muted" style="padding:10px">这一列还没有内容</p>';
  vals.forEach(function(o,i){
    var ck=picked.indexOf(o.v)>=0;
    h+='<label class="st-fp-row'+(ck?'':' off')+'">'
      +'<input type="checkbox" id="stFV'+i+'" data-act="sheet.ftoggle" data-id="'+st.uid+'" data-sheet="'+st.uid+'" data-col="'+col.id+'" data-colid="'+col.id+'" data-v="'+i+'"'+(ck?' checked':'')+'>'
      +'<span>'+U.esc(o.v===''?'（空白）':o.v)+'</span><i>'+o.n+'</i></label>';
  });
  h+='</div>';
  h+='<div class="st-fp-sep">或按关键词只看包含…的行</div>';
  h+='<input class="st-fp-q" id="stFQ" placeholder="输入关键词，例如：副业" value="'+U.esc(f.v||'')+'" data-act="sheet.fq" data-id="'+st.uid+'" data-col="'+col.id+'">';
  h+='<div class="st-fp-f"><button type="button" data-act="sheet.fall" data-id="'+st.uid+'" data-col="'+col.id+'">全选</button>'
    +'<button type="button" data-act="sheet.fnone" data-id="'+st.uid+'" data-col="'+col.id+'">全不选</button>'
    +'<button type="button" class="primary" data-act="sheet.fclear" data-id="'+st.uid+'" data-col="'+col.id+'">全部显示</button></div>';
  h+='<p class="st-fp-cnt">勾选 <b>'+got+'</b> / '+total+' 个选项</p>';
  h+='</div>';
  return h;
}

SHEETS.tableHTML = function(p,st){
  var vo=SHEETS.view(st), onN=SHEETS.activeFilters(st), clip=SHEETS.clip();
  var h='<div class="st-wrap" data-id="'+p.uid+'" data-sheet="'+st.uid+'">';
  h+='<div class="st-tools">';
  h+='<button type="button" data-act="sheet.add-row" data-id="'+p.uid+'" data-sheet="'+st.uid+'">+ 行</button>';
  h+='<button type="button" data-act="sheet.add-col" data-id="'+p.uid+'" data-sheet="'+st.uid+'">+ 列</button>';
  h+='<button type="button" data-act="sheet.text" data-id="'+p.uid+'" data-sheet="'+st.uid+'">文本编辑</button>';
  h+='<button type="button" data-act="sheet.copy" data-id="'+p.uid+'" data-sheet="'+st.uid+'">复制</button>';
  h+='<button type="button" data-act="sheet.add" data-id="'+p.uid+'">+ 表格</button>';
  h+='<button type="button" data-act="sheet.clear-filters" data-id="'+p.uid+'" data-sheet="'+st.uid+'"'+(onN?'':' disabled')+'>清空筛选'+(onN?'（'+onN+'）':'')+'</button>';
  h+='<span class="st-count">'+vo.length+' / '+st.rows.length+' 行 · '+st.cols.length+' 列</span>';
  h+='</div>';
  /* 剪贴板提示条 */
  h+='<div class="st-clip'+(clip?' on':'')+'">'
    +(clip?'剪贴板：'+(clip.kind==='row'
        ? '一行（'+clip.cells.length+' 格）'
        : '一列「'+U.esc(clip.n||'未命名')+'」（'+clip.vals.length+' 格）')
      +'<span class="st-clip-x" data-act="sheet.clip-clear" title="清掉剪贴板">×</span>'
      :'提示：长按列名 / 行号可以拖动排序；每列列名旁「⋯」、每行行号旁「⋯」有复制、粘贴、清空')
    +'</div>';
  if(!vo.length&&st.rows.length){
    h+='<p class="st-empty">当前筛选下没有行。<button type="button" class="lnk" data-act="sheet.clear-filters" data-id="'+p.uid+'" data-sheet="'+st.uid+'">清空筛选</button></p>';
  }
  /* 筛选面板贴在这个框内的表格上方，避免被表格滚动区裁掉 */
  h+='<div class="st-main"><div id="stFHost" class="st-fhost"></div>';
  h+='<div class="st-scroll"><table class="st" data-sheet="'+st.uid+'">';
  /* 列宽（colgroup，拖拽时只改 style，不改 DOM 结构） */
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
      +'<button type="button" class="st-ibtn" data-act="sheet.col-menu" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-col="'+c.id+'" title="这一列的更多操作">⋯</button>'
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
    h+='<tr class="st-r" style="--rh:'+(st.res[r.uid]||DEF_H)+'px" data-row="'+r.uid+'">';
    h+='<td class="st-idx"><span class="st-idxn">'+(ri+1)+'</span>'
      +'<button type="button" class="st-ibtn st-rbtn" data-act="sheet.row-menu" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-row="'+r.uid+'" title="这一行的更多操作">⋯</button>'
      +'<span class="st-rgrip" data-act="sheet.grip-row" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-row="'+r.uid+'" title="拖动调整行高"></span></td>';
    st.cols.forEach(function(c){
      h+='<td class="st-td"><textarea class="st-cell" rows="1" data-act="sheet.cell" data-id="'+p.uid+'" data-sheet="'+st.uid+'" data-row="'+r.uid+'" data-col="'+c.id+'">'+U.esc(cellVal(st,c,r))+'</textarea></td>';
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
/* ---------- 表格内的剪贴板（复制行 / 复制列） ---------- */
var CLIP=null;
SHEETS.clip=function(){ return CLIP; };
SHEETS.setClip=function(c){ CLIP=c; };
SHEETS.clipClear=function(){ CLIP=null; };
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
  /* 行/列菜单是通过 App.modal 叠在表格弹层上的，这里要保证还在同一次编辑里 */
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  var name=SHEETS.colName(col,c.st.cols.indexOf(col));
  var n=c.st.rows.filter(function(r){ return nn(r.c[col.id]).trim()!==''; }).length;
  if(n && !window.confirm('删除列「'+name+'」？这一列有 '+n+' 格内容，会一起删掉。')) return;
  SHEETS.delCol(c.st,col);
  App.saveNow();
  rerender(c.p,c.st);
  var host=document.querySelector('#stFHost');
  if(host){ host.innerHTML=''; host.removeAttribute('data-col'); host.setAttribute('data-keep','0'); }
});
App.action('sheet.col-name', function(d){ /* 输入时已在 input 事件里保存，这里只做兜底 */ });
App.action('sheet.cell', function(d){ /* 同上，input 事件里保存 */ });

/* ---------- 复制 / 粘贴 / 清空 / 排序（行、列） ---------- */
function findRow(st,uidv){ return st.rows.filter(function(x){ return x.uid===uidv; })[0]||null; }
function findCol(st,cid){ return st.cols.filter(function(x){ return x.id===cid; })[0]||null; }

App.action('sheet.copy-row', function(d){
  var c=ctx(d); if(!c) return;
  var r=findRow(c.st,d.row); if(!r) return;
  CLIP=SHEETS.copyRow(r);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('已复制这一行，到任意行点「粘贴」');
});
App.action('sheet.copy-col', function(d){
  var c=ctx(d); if(!c) return;
  var col=findCol(c.st,d.col); if(!col) return;
  CLIP=SHEETS.copyCol(c.st,col);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('已复制这一列，到任意列点「粘贴」');
});
/* 粘贴到「这一行之后」；不传 row 就追加到末尾 */
App.action('sheet.paste-row', function(d){
  var c=ctx(d); if(!c) return;
  if(!CLIP||CLIP.kind!=='row'){ U.toast('剪贴板里没有「一行」'); return; }
  var after=d&&d.row?findRow(c.st,d.row):null;
  var nr=SHEETS.pasteRow(c.st,CLIP,after);
  if(!nr){ U.toast('粘贴失败'); return; }
  App.saveNow(); rerender(c.p,c.st);
  U.toast('已在下一行粘贴（'+(after?c.st.rows.indexOf(nr):c.st.rows.length)+'）');
});
App.action('sheet.paste-col', function(d){
  var c=ctx(d); if(!c) return;
  if(!CLIP||CLIP.kind!=='col'){ U.toast('剪贴板里没有「一列」'); return; }
  var afterIdx=-1;
  if(d&&d.col){ var col=findCol(c.st,d.col); if(col) afterIdx=c.st.cols.indexOf(col); }
  var nc=SHEETS.pasteCol(c.st,CLIP,afterIdx<0?null:afterIdx);
  if(!nc){ U.toast('粘贴失败'); return; }
  App.saveNow(); rerender(c.p,c.st);
  U.toast('已粘贴一列「'+(nc.n||'未命名')+'」');
});
App.action('sheet.clear-row', function(d){
  var c=ctx(d); if(!c) return;
  var r=findRow(c.st,d.row); if(!r) return;
  SHEETS.clearRow(c.st,r);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('这一行的内容已清空（行列还在）');
});
App.action('sheet.clear-col', function(d){
  var c=ctx(d); if(!c) return;
  var col=findCol(c.st,d.col); if(!col) return;
  SHEETS.clearCol(c.st,col);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('这一列的内容已清空（行列还在）');
});
App.action('sheet.dup-row', function(d){
  var c=ctx(d); if(!c) return;
  var r=findRow(c.st,d.row); if(!r) return;
  SHEETS.duplicateRow(c.st,r,r);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('已复制一行');
});
App.action('sheet.dup-col', function(d){
  var c=ctx(d); if(!c) return;
  var col=findCol(c.st,d.col); if(!col) return;
  SHEETS.duplicateCol(c.st,col,c.st.cols.indexOf(col));
  App.saveNow(); rerender(c.p,c.st);
  U.toast('已复制一列');
});
App.action('sheet.move-row', function(d){
  var c=ctx(d); if(!c) return;
  var r=findRow(c.st,d.row); if(!r) return;
  if(!SHEETS.rowTo(c.st,r,parseInt(d.i,10)||0)) return;
  App.saveNow(); rerender(c.p,c.st);
});
App.action('sheet.move-col', function(d){
  var c=ctx(d); if(!c) return;
  var col=findCol(c.st,d.col); if(!col) return;
  if(!SHEETS.colTo(c.st,col,parseInt(d.i,10)||0)) return;
  App.saveNow(); rerender(c.p,c.st);
});
App.action('sheet.clip-clear', function(){
  CLIP=null;
  /* 只重绘表格区域，避免整个页面闪一下 */
  Array.prototype.forEach.call(document.querySelectorAll('.st-body[data-sheet]'),function(host){
    var uid=host.getAttribute('data-sheet');
    var wrap=host.closest?host.closest('.st-wrap'):null;
    var pid=wrap?wrap.getAttribute('data-id'):null;
    var p=pid?App.proj.byId(pid):null;
    var st=p?SHEETS.byId(p,uid):null;
    if(st&&host.querySelector('table.st')) host.innerHTML=SHEETS.tableHTML(p,st);
  });
  U.toast('剪贴板已清空');
});
/* 行 / 列的「⋯」菜单 */
App.action('sheet.row-menu', function(d){
  var c=ctx(d); if(!c) return;
  var r=findRow(c.st,d.row); if(!r) return;
  var idx=c.st.rows.indexOf(r)+1;
  App.modal.open({
    title:'第 '+idx+' 行',
    body:'<div class="st-menu">'
      +'<button type="button" data-act="sheet.copy-row" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-row="'+r.uid+'">复制这一行</button>'
      +'<button type="button" data-act="sheet.dup-row" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-row="'+r.uid+'">在下面插入副本</button>'
      +'<button type="button" data-act="sheet.paste-row" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-row="'+r.uid+'">粘贴到这一行下面</button>'
      +'<button type="button" data-act="sheet.clear-row" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-row="'+r.uid+'">清空这一行</button>'
      +'<button type="button" class="danger" data-act="sheet.del-row" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-row="'+r.uid+'">删除这一行</button>'
      +'</div>'
  });
});
App.action('sheet.col-menu', function(d){
  var c=ctx(d); if(!c) return;
  var col=findCol(c.st,d.col); if(!col) return;
  var idx=c.st.cols.indexOf(col);
  App.modal.open({
    title:'列「'+U.esc(col.n||SHEETS.colName(col,idx))+'」',
    body:'<div class="st-menu">'
      +'<button type="button" data-act="sheet.copy-col" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-col="'+col.id+'">复制这一列</button>'
      +'<button type="button" data-act="sheet.dup-col" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-col="'+col.id+'">在右边插入副本</button>'
      +'<button type="button" data-act="sheet.paste-col" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-col="'+col.id+'">粘贴到这一列右边</button>'
      +'<button type="button" data-act="sheet.clear-col" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-col="'+col.id+'">清空这一列</button>'
      +'<button type="button" data-act="sheet.del-col" data-id="'+c.p.uid+'" data-sheet="'+c.st.uid+'" data-col="'+col.id+'">删除这一列</button>'
      +'</div>'
  });
});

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
    host.innerHTML=''; host.removeAttribute('data-col'); host.setAttribute('data-keep','0'); return;
  }
  host.setAttribute('data-keep','1');
  openPanel(d);
});
App.action('sheet.fclose', function(){
  var hosts=document.querySelectorAll('#stFHost');
  Array.prototype.forEach.call(hosts,function(h){ h.innerHTML=''; h.removeAttribute('data-col'); });
});
App.action('sheet.fon', function(d){ /* 已废弃：勾选即生效，不再需要「启用筛选」开关 */ });
App.action('sheet.fq', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  var el=document.getElementById('stFQ');
  if(!col||!el) return;
  col.filter.v=el.value;
  App.saveNow(); rerender(c.p,c.st);
  var q=document.getElementById('stFQ'); if(q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); }
  openAgain(d);
});
App.action('sheet.ftoggle', function(d){ /* 实际由 change 事件处理 */ });
App.action('sheet.fall', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  col.filter.sel=[]; col.filter.hide=[]; col.filter.v=''; col.filter.on=false;
  App.saveNow(); rerender(c.p,c.st); openAgain(d);
});
App.action('sheet.fnone', function(d){
  var c=ctx(d); if(!c) return;
  var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
  if(!col) return;
  var all=SHEETS.distinct(c.st,col).map(function(o){ return o.v; });
  if(!all.length){ U.toast('这一列没有可选内容'); return; }
  /* 用 hide（全是隐藏值）表达「都不勾」，这样以后新出现的值仍然默认不显示 */
  col.filter.v=''; col.filter.sel=[]; col.filter.hide=all; col.filter.on=true;
  App.saveNow(); rerender(c.p,c.st); openAgain(d);
});
App.action('sheet.fclear', function(d){
  var c=ctx(d); if(!c) return;
  var col=d.col?c.st.cols.filter(function(x){ return x.id===d.col; })[0]:null;
  SHEETS.clearFilter(c.st,col);
  App.saveNow(); rerender(c.p,c.st);
  var host=document.querySelector('#stFHost');
  if(host){ host.innerHTML=''; host.removeAttribute('data-col'); host.setAttribute('data-keep','0'); }
  if(col) U.toast('「'+SHEETS.colName(col,c.st.cols.indexOf(col))+'」已全部显示');
});
App.action('sheet.clear-filters', function(d){
  var c=ctx(d); if(!c) return;
  SHEETS.clearFilter(c.st);
  App.saveNow(); rerender(c.p,c.st);
  U.toast('筛选已清空，全部行显示');
});
/* 面板内的「在选项里查找」：只是把列表里不匹配的行藏起来，不影响表格筛选 */
document.addEventListener('input', function(e){
  var t=e.target;
  if(!t||t.id!=='stFS') return;
  var kw=t.value.trim().toLowerCase();
  var list=document.getElementById('stFList');
  if(!list) return;
  Array.prototype.forEach.call(list.querySelectorAll('.st-fp-row'),function(row){
    var v=(row.getAttribute('data-v')||'').toLowerCase();
    row.style.display=(!kw||v.indexOf(kw)>=0)?'':'none';
  });
}, true);
function openAgain(d){
  /* 局部重绘会把 #stFHost 一起冲掉，所以「面板本来是开着的」就按 d.col 重新打开 */
  var open=document.querySelector('.st-body[data-sheet="'+d.sheet+'"] #stFHost');
  if(!open) open=document.getElementById('stFHost');
  if(!open) return;
  if(open.getAttribute('data-keep')==='0') return;
  open.setAttribute('data-col',d.col);
  openPanel(d);
}
/* 收起面板时打标记，避免重绘后又被 openAgain 打开 */
App.action('sheet.fclose', function(){
  var hosts=document.querySelectorAll('#stFHost');
  Array.prototype.forEach.call(hosts,function(h){ h.innerHTML=''; h.removeAttribute('data-col'); h.setAttribute('data-keep','0'); });
});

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
    /* 注意：main.js 会把 data-col 映射成 payload.col，所以 actions 层不能叫 col，这里用原始属性读 */
    var d={id:t.getAttribute('data-id'),sheet:t.getAttribute('data-sheet'),col:t.getAttribute('data-col')};
    var c=ctx(d); if(!c) return;
    var col=c.st.cols.filter(function(x){ return x.id===d.col; })[0];
    /* 值本身不放进 DOM（避免引号/换行出错），只放序号，回查 distinct */
    var vi=parseInt(t.getAttribute('data-v'),10);
    if(!col){
      /* 列已被删/换表：退回按序号取任意列，避免点了没反应 */
      U.toast('这一列已经不在了');
      rerender(c.p,c.st);
      return;
    }
    var opts=SHEETS.distinct(c.st,col);
    var rec=opts[vi]; if(!rec) return;
    var list0=document.getElementById('stFList');
    var scroll0=list0?list0.scrollTop:0;
    SHEETS.toggleVal(c.st,col,rec.v,t.checked);
    App.saveNow(); rerender(c.p,c.st); openAgain(d);
    var list1=document.getElementById('stFList');
    if(list1) list1.scrollTop=scroll0;
    var nv=document.getElementById('stFV'+vi);
    if(nv) try{ nv.focus({preventScroll:true}); }catch(_){ nv.focus(); }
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
/* ============================================================
   手势：1) 拖列边/行边实时改宽高  2) 长按列名/行号拖动排序
   一次性绑在 document 上，不依赖事件委托的 data-act
   ============================================================ */
var GRIP_SEL='[data-act="sheet.grip-col"],[data-act="sheet.grip-row"]';
var HOLD_MS=220;          /* 长按多久算「按住拖动」 */
var HOLD_MOVE=8;          /* 长按前允许的手指抖动 */

function payloadOf(el){
  var o={};
  for(var i=0;i<el.attributes.length;i++){
    var at=el.attributes[i];
    if(at.name.indexOf('data-')===0) o[at.name.slice(5).replace(/-([a-z])/g,function(m,c){ return c.toUpperCase(); })]=at.value;
  }
  return o;
}
function pointerOf(e){
  if(e.touches&&e.touches.length) return e.touches[0];
  return e;
}
function ownerOf(el){
  if(!el||!el.closest) return null;
  return el.closest('.st-wrap');
}
/* 找到这块表格归属的项目和表格数据 */
function ownerCtx(wrap){
  if(!wrap||!wrap.getAttribute) return null;
  var d={id:wrap.getAttribute('data-id'),sheet:wrap.getAttribute('data-sheet')};
  return ctx(d);
}

/* 实时改列宽：直接改 colgroup 里那一个 <col> 的 style.width（table-layout:fixed 下立即生效）
   注意 colgroup 的第 0 个 <col> 是行号列（.st-idxw），第 1 个才是第一个数据列，所以 +1 */
function setColWidth(tbl,st,col,w){
  if(!tbl) return;
  var idx=st.cols.indexOf(col);
  var cols=tbl.querySelectorAll('colgroup col');
  if(idx>=0&&cols[idx+1]) cols[idx+1].style.width=w+'px';
}
/* 从 table → 表格数据：给 table 上挂过的 data-own */

(function(){
  var G=null;   /* 当前拖拽 */
  var H=null;   /* 长按计时 */

  function clearHold(){
    if(!H) return;
    clearTimeout(H.timer);
    document.removeEventListener('mousemove',H.move,true);
    document.removeEventListener('touchmove',H.move,true);
    document.removeEventListener('mouseup',H.up,true);
    document.removeEventListener('touchend',H.up,true);
    document.removeEventListener('touchcancel',H.up,true);
    H=null;
  }

  /* ---- 1. 拖宽高 ---- */
  function startResize(grip,x,y,pt){
    var d=payloadOf(grip);
    var c=ctx(d);
    if(!c) return false;
    var act=d.act;
    var col=act==='sheet.grip-col'?c.st.cols.filter(function(k){ return k.id===d.col; })[0]:null;
    var tbl=grip.closest?grip.closest('table'):null;
    G={kind:'size',act:act,st:c.st,p:c.p,col:col,row:d.row,tbl:tbl,
       th:grip.closest?grip.closest('th'):null,
       tr:d.row&&grip.closest?grip.closest('tr'):null,
       x0:x,y0:y,w0:col?col.w:DEF_W,h0:d.row?(c.st.res[d.row]||DEF_H):DEF_H,
       moved:false};
    document.body.classList.add(act==='sheet.grip-col'?'st-col-resize':'st-row-resize');
    return true;
  }
  function moveResize(x,y,e){
    if(!G) return;
    var dx=x-G.x0, dy=y-G.y0;
    if(Math.abs(dx)>1||Math.abs(dy)>1) G.moved=true;
    if(G.act==='sheet.grip-col'){
      var w=Math.max(MIN_W,Math.min(MAX_W,Math.round(G.w0+dx)));
      if(G.col){
        G.col.w=w;
        setColWidth(G.tbl,G.st,G.col,w);
        if(G.th) G.th.style.maxWidth=w+'px';
      }
      if(e&&e.preventDefault) e.preventDefault();
    }else{
      var h=Math.max(MIN_H,Math.min(MAX_H,Math.round(G.h0+dy)));
      if(G.row) G.st.res[G.row]=h;
      if(G.tr) G.tr.style.height=h+'px';
      if(e&&e.preventDefault) e.preventDefault();
    }
  }
  function endResize(){
    if(!G||G.kind!=='size') return;   /* 排序拖动不走这里 */
    var moved=G.moved;
    G=null;
    document.body.classList.remove('st-col-resize','st-row-resize');
    if(moved&&App.saveNow) App.saveNow();   /* 只落盘，不重渲染，避免光标/滚动位置丢失 */
  }

  /* ---- 2. 长按拖动排序 ---- */
  function startSort(handle,x,y){
    var wrap=ownerOf(handle);
    var c=ownerCtx(wrap);
    if(!c) return false;
    var isCol=handle.getAttribute('data-col')!==null&&!handle.closest('tbody');
    var idx,handleEl=null,obj=null;
    if(isCol){
      var col=c.st.cols.filter(function(k){ return k.id===handle.getAttribute('data-col'); })[0];
      if(!col) return false;
      idx=c.st.cols.indexOf(col);
      handleEl=wrap.querySelector('th[data-col="'+col.id+'"]');
      obj=col;
    }else{
      /* 行号格本身没有 data-row，往上找它所在的 tr */
      var tr=handle.closest?handle.closest('tr[data-row]'):null;
      var rid=tr?tr.getAttribute('data-row'):handle.getAttribute('data-row');
      var row=c.st.rows.filter(function(k){ return k.uid===rid; })[0];
      if(!row) return false;
      idx=c.st.rows.indexOf(row);
      handleEl=wrap.querySelector('tr[data-row="'+row.uid+'"]');
      obj=row;
    }
    var rects=[];
    if(isCol){
      Array.prototype.forEach.call(wrap.querySelectorAll('thead th.st-th'),function(th){
        var r=th.getBoundingClientRect();
        if(r.width>0) rects.push({i:th.getAttribute('data-col'),a:r.left,b:r.right});
      });
    }else{
      Array.prototype.forEach.call(wrap.querySelectorAll('tbody tr.st-r'),function(tr){
        var r=tr.getBoundingClientRect();
        if(r.height>0) rects.push({i:tr.getAttribute('data-row'),a:r.top,b:r.bottom});
      });
    }
    if(!rects.length) return false;
    G={kind:'sort',st:c.st,p:c.p,isCol:isCol,idx:idx,obj:obj,x0:x,y0:y,moved:false,rects:rects,wrap:wrap};
    if(handleEl&&handleEl.classList) handleEl.classList.add('st-dragging');
    document.body.classList.add('st-sorting');
    return true;
  }
  function moveSort(x,y){
    if(!G||G.kind!=='sort'||!G.rects) return;
    if(Math.abs(x-G.x0)>3||Math.abs(y-G.y0)>3) G.moved=true;
    var pos=G.isCol?x:y, hoverId=null;
    G.rects.forEach(function(rc){
      if(pos>=rc.a&&pos<=rc.b) hoverId=rc.i;
    });
    if(G.hoverId===hoverId) return;
    G.hoverId=hoverId;
    var sel=G.isCol?'thead th.st-th':'tbody tr.st-r';
    Array.prototype.forEach.call(G.wrap.querySelectorAll(sel),function(e){ e.classList.remove('st-hover'); });
    if(hoverId){
      var t=G.isCol?G.wrap.querySelector('th[data-col="'+hoverId+'"]'):G.wrap.querySelector('tr[data-row="'+hoverId+'"]');
      if(t) t.classList.add('st-hover');
    }
  }
  function endSort(){
    if(!G||G.kind!=='sort') return;
    var s=G; G=null;
    document.body.classList.remove('st-sorting');
    Array.prototype.forEach.call(s.wrap.querySelectorAll('.st-hover,.st-dragging'),function(e){ e.classList.remove('st-hover','st-dragging'); });
    if(!s.moved||!s.hoverId||!s.obj) return;
    /* hoverId 是「拖到的那个位置上的元素」，把它当前位置作为目标索引，移动的是被拖的元素 */
    var to=-1;
    if(s.isCol){
      var hoverCol=s.st.cols.filter(function(k){ return k.id===s.hoverId; })[0];
      to=hoverCol?s.st.cols.indexOf(hoverCol):-1;
      if(to<0||!SHEETS.colTo(s.st,s.obj,to)) return;
    }else{
      var hoverRow=s.st.rows.filter(function(k){ return k.uid===s.hoverId; })[0];
      to=hoverRow?s.st.rows.indexOf(hoverRow):-1;
      if(to<0||!SHEETS.rowTo(s.st,s.obj,to)) return;
    }
    if(App.saveNow) App.saveNow();
    rerender(s.p,s.st);
  }

  document.addEventListener('mousedown', function(e){
    if(e.button!==0) return;
    var grip=e.target.closest?e.target.closest(GRIP_SEL):null;
    if(grip){ if(startResize(grip,e.clientX,e.clientY)) e.preventDefault(); return; }
    if(e.target.closest&&e.target.closest('.st-cell,input,textarea,button,a')) return;
    var handle=e.target.closest?e.target.closest('.st-idx,.st-th'):null;
    if(!handle) return;
    if(!ownerOf(handle)) return;
    var x=e.clientX,y=e.clientY;
    clearHold();
    H={x0:x,y0:y};
    H.move=function(ev){ if(Math.abs(ev.clientX-H.x0)>HOLD_MOVE||Math.abs(ev.clientY-H.y0)>HOLD_MOVE){ clearHold(); } };
    H.up=function(){ clearHold(); };
    document.addEventListener('mousemove',H.move,true);
    document.addEventListener('mouseup',H.up,true);
    H.timer=setTimeout(function(){
      var h=H; clearHold();
      if(!h) return;
      if(document.activeElement&&document.activeElement.blur) document.activeElement.blur();
      startSort(handle,h.x0,h.y0);
    },HOLD_MS);
  });
  document.addEventListener('mousemove', function(e){
    if(G&&G.kind==='size') moveResize(e.clientX,e.clientY,e);
    else if(G&&G.kind==='sort') moveSort(e.clientX,e.clientY);
  });
  document.addEventListener('mouseup', function(){ endResize(); endSort(); });

  /* 触屏 */
  document.addEventListener('touchstart', function(e){
    var p=pointerOf(e);
    var grip=e.target.closest?e.target.closest(GRIP_SEL):null;
    if(grip){
      if(startResize(grip,p.clientX,p.clientY)){ if(e.cancelable) e.preventDefault(); }
      return;
    }
    if(!e.touches||e.touches.length!==1) return;
    if(e.target.closest&&e.target.closest('.st-cell,input,textarea,button,a')) return;
    var handle=e.target.closest?e.target.closest('.st-idx,.st-th'):null;
    if(!handle||!ownerOf(handle)) return;
    var x=p.clientX,y=p.clientY;
    clearHold();
    H={x0:x,y0:y};
    H.move=function(ev){ var q=pointerOf(ev); if(Math.abs(q.clientX-H.x0)>HOLD_MOVE||Math.abs(q.clientY-H.y0)>HOLD_MOVE){ clearHold(); } };
    H.up=function(){ clearHold(); };
    document.addEventListener('touchmove',H.move,true);
    document.addEventListener('touchend',H.up,true);
    document.addEventListener('touchcancel',H.up,true);
    H.timer=setTimeout(function(){ var h=H; clearHold(); if(h) startSort(handle,h.x0,h.y0); },HOLD_MS);
  }, {passive:true});
  document.addEventListener('touchmove', function(e){
    if(!G) return;
    var p=pointerOf(e);
    if(G.kind==='size'){ moveResize(p.clientX,p.clientY,e); }
    else if(G.kind==='sort'){ moveSort(p.clientX,p.clientY); if(e.cancelable) e.preventDefault(); }
  }, {passive:false});
  document.addEventListener('touchend', function(){ endResize(); endSort(); });
  document.addEventListener('touchcancel', function(){ endResize(); endSort(); });
})();
/* 单元格内容变化（含删除键清空） */
SHEETS.cellInput = function(st,rowId,colId,v){
  var r=st.rows.filter(function(x){ return x.uid===rowId; })[0];
  if(!r) return;
  r.c[colId]=v;
};

window.__SHEETS=SHEETS;
})();
