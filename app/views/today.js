App.action('today.switch', function(d){
  var r=App.slots.setCurrent(d.id);
  if(!r.ok){ U.toast(r.msg); return; }
  App.render();
});
(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj, R = App.runtime;
var V = App.views.today = {};

/* ---------- 导图全屏浏览 ----------
   不重画整个视图，只把 #mmHost 所在的区块挪到 body 下的浮层里，
   这样可以保留当前的缩放 / 平移状态，Esc 或「退出全屏」还原。 */
var MMF = { full:false, box:null, placeholder:null, keyFn:null };
function mmHostBox(){
  var host=U.$('mmHost'); if(!host) return null;
  var box=host.closest?host.closest('.dv-flow'):null;
  return box||host;
}
function mmFullOn(){
  if(MMF.full) return;
  var box=mmHostBox(); if(!box) return;
  var host=U.$('mmHost');
  var ph=document.createElement('div');
  ph.className='mm-fullph';
  ph.textContent='导图正在全屏浏览中……';
  box.parentNode.insertBefore(ph,box);
  var ov=document.createElement('div');
  ov.className='mm-full';
  ov.innerHTML='';
  var bar=document.createElement('div');
  bar.className='mm-fullbar';
  bar.innerHTML='<span class="mm-fulltitle">导图全屏</span>'
    +'<span class="muted">滚轮缩放 · 拖拽平移 · 点节点选中</span>'
    +'<span class="mm-fullacts">'
    +'<button data-act="today.mm-edit" data-id="'+U.esc((P.current()||{}).uid||'')+'">编辑导图</button>'
    +'<button data-act="today.mm-fit">适应窗口</button>'
    +'<button class="mm-fullbtn" data-act="today.mm-full">退出全屏（Esc）</button>'
    +'</span>';
  ov.appendChild(bar);
  ov.appendChild(box);
  document.body.appendChild(ov);
  document.body.classList.add('mm-full-open');
  MMF.full=true; MMF.box=box; MMF.placeholder=ph;
  MMF.keyFn=function(e){ if(e.key==='Escape'){ e.preventDefault(); mmFullOff(); } };
  document.addEventListener('keydown',MMF.keyFn);
  if(App.mm){ try{ App.mm.fit(); }catch(err){} }
}
function mmFullOff(){
  if(!MMF.full) return;
  var box=MMF.box, ph=MMF.placeholder, ov=box&&box.parentNode;
  if(box&&ph&&ph.parentNode){ ph.parentNode.insertBefore(box,ph); if(ph.parentNode) ph.parentNode.removeChild(ph); }
  if(ov&&ov.className==='mm-full'&&ov.parentNode) ov.parentNode.removeChild(ov);
  document.body.classList.remove('mm-full-open');
  if(MMF.keyFn) document.removeEventListener('keydown',MMF.keyFn);
  MMF.full=false; MMF.box=null; MMF.placeholder=null; MMF.keyFn=null;
  if(App.mm){ try{ App.mm.resize?App.mm.resize():App.mm.fit(); }catch(err){} }
  var fb=U.$('mmBrowseFull');
  if(fb) fb.textContent='全屏';
}

/* 面板上的固定按钮：根据当前点中的节点亮起/变灰（画布上不放任何浮动控件） */
function syncMmButtons(st){
  var eb=U.$('mmSelAll'), cb=U.$('mmSelNone');
  var info=st;
  if(!info&&App.mm&&App.mm.getSelInfo){ try{ info=App.mm.getSelInfo(); }catch(err){ info=null; } }
  var sel=!!(info&&info.sel);
  if(eb){
    eb.disabled=!(sel&&info.canExpand);
    eb.title=sel?(info.hasKids?'展开这一支的所有层级':'这个节点没有子节点'):'先点选一个节点';
  }
  if(cb){
    cb.disabled=!(sel&&info.canCollapse);
    cb.title=sel?(info.hasKids?(info.canCollapse?'收起这一支的所有层级（只留这一层）':'这一支已经全部收起了'):'这个节点没有子节点'):'先点选一个节点';
  }
}
/* ---------- 树工具 ---------- */
function nodeAt(node){ return node||{t:'',d:'',cur:0,items:[]}; }
function curChild(node){
  var n=nodeAt(node);
  if(!n.items||!n.items.length) return null;
  return n.items[Math.max(0,Math.min(n.cur||0,n.items.length-1))]||null;
}
function nextChild(node){
  var n=nodeAt(node);
  if(!n.items||!n.items.length) return null;
  var i=(n.cur||0)+1;
  return i<n.items.length?n.items[i]:null;
}
function nextSiblingPath(path){
  // 返回上一个还有下一项的祖先（含它的下一项）
  for(var i=path.length-1;i>=0;i--){
    var nx=nextChild(path[i]);
    if(nx) return {node:path[i],next:nx,idx:(path[i].cur||0)+1};
  }
  return null;
}
function pathOf(project){
  // 从根到当前叶子的节点链；遇到子项目节点就停在那里（子项目是独立单元）
  var out=[], node=project.tree;
  while(node){
    out.push(node);
    var child=curChild(node);
    if(!child) break;
    node=child;
  }
  return out;
}
function insidePath(project){
  return pathOf(project);
}
function leafOf(project){
  var path=pathOf(project);
  return path[path.length-1];
}
function depthName(i){ return ['项目','阶段','要点','句子','槽'][i]||('第'+(i+1)+'层'); }

/* ---------- 顶部 ---------- */
function top(){
  var mode=App.db.runtime.mode;
  return '<div class="topline">'
    +'<span class="day">今天 · '+U.todayKey()+' · 第 '+U.dayNo()+' 天</span>'
    +'<div class="modes">'
    +'<button class="'+(mode==='project'?'on':'')+'" data-act="rt.mode" data-v="project">项目</button>'
    +'<button class="'+(mode==='life'?'on':'')+'" data-act="rt.mode" data-v="life">生活</button>'
    +'</div></div>';
}

/* ---------- 层级定位（核心） ---------- */
function ladder(p){
  var path=insidePath(p);
  var rows=path.map(function(n,i){
    var idx=(n.cur||0)+1, total=(n.items||[]).length;
    var label=depthName(i);
    var title=n.t||'';
    var meta=(i===0)?('当前项目'):(total?(idx+' / '+total):'');
    return '<div class="lad d'+i+(i===path.length-1?' leaf':'')+'" style="padding-left:'+(i*20)+'px">'
      +'<span class="ladname">'+label+'</span>'
      +'<span class="ladtitle">'+U.esc(title||'（空）')+'</span>'
      +(meta?'<span class="ladmeta">'+U.esc(meta)+'</span>':'')
      +'</div>';
  });
  return '<div class="ladder">'+rows.join('<div class="ladline"></div>')+'</div>';
}

/* ---------- 当前这一层 ---------- */
function focus(p){
  var path=insidePath(p);
  var leaf=path[path.length-1];
  var parent=path.length>1?path[path.length-2]:null;
  var ni=parent?((parent.cur||0)):-1;
  var ntotal=parent?(parent.items||[]).length:0;

  // 当前层主意 = 叶子自己的 d；若叶子是容器，则看它的下一个子节点
  var kids=leaf.items||[];
  var kid=curChild(leaf);
  var main, mainD;
  if(kids.length){
    main=kid?kid.t:'还没有下一层';
    mainD=kid?kid.d:'';
  }else{
    main=leaf.t||'（空）';
    mainD=leaf.d||'';
  }

  // 当前这一步的「内部下一个」：容器 → 它的第一个子项；叶子 → 同层下一项
  var innerNext=null;
  if(kids.length){ innerNext=curChild(leaf); }
  else{ innerNext=nextChild(leaf); }

  // 当前这一步的「完成后下一个」：同层下一项 → 没有就往上找
  var nextLabel='';
  var nxt=nextChild(leaf);
  if(!nxt){
    var up=nextSiblingPath(path.slice(0,path.length-1));
    nxt=up?up.next:null;
  }
  nextLabel=nxt?(U.esc(nxt.t||'')+(nxt.d?' · '+U.esc(nxt.d):'')):'没有了，这是最后一层';

  var prevChild=null;
  if(leaf.items&&leaf.items.length&&(leaf.cur||0)>0) prevChild=leaf.items[leaf.cur-1];

  if(path.length===1){
    return '<section class="focus"><div class="fline"><span class="fk">提示</span><span class="fv">这个项目还没有任何层级。去项目详情加第一层。</span></div>'
      +'<div class="fline"><a data-act="proj.detail" data-id="'+p.uid+'">去项目详情加层级</a></div></section>';
  }
  var h='<section class="focus">';
  h+='<div class="fline"><span class="fk">这一段主意</span><span class="fv">'+U.esc(leaf.d||leaf.t||'（还没写）')+'</span></div>';
  if(parent&&parent.d){
    h+='<div class="fline dim"><span class="fk">上一层主意</span><span class="fv">'+U.esc(parent.d)+'</span></div>';
  }
  h+='<div class="fline big"><span class="fk">现在这一步</span><span class="fv">'+U.esc(main)+'</span></div>';
  if(mainD) h+='<div class="fline dim"><span class="fk">这一步要什么</span><span class="fv">'+U.esc(mainD)+'</span></div>';
  h+='<div class="fline dim"><span class="fk">属于</span><span class="fv">第 '+((parent&&parent.items)?((parent.cur||0)+1)+' / '+parent.items.length+' 段':'—')+'</span></div>';
  h+=nextBlock(path,leaf,parent);
  if(prevChild) h+='<div class="fline dim"><span class="fk">上一步</span><span class="fv">'+U.esc(prevChild.t||'')+'</span></div>';
  if(ntotal) h+='<div class="fline dim"><span class="fk">本层进度</span><span class="fv">'+(ni+1)+' / '+ntotal+'</span></div>';
  h+='</section>';
  return h;
}

/* 做完之后：同时给出 下一个槽 / 下一个句子 / 下一个段落 / 下一阶段，没有的写“无” */
function nextBlock(path,leaf,parent){
  var sibNext=nextChild(leaf);
  var upNext=nextSiblingPath(path.slice(0,path.length-1));
  var upNext2=parent?nextSiblingPath(path.slice(0,path.length-1)):null;

  function fmt(n){ return n?('「'+(n.t||'')+'」'+(n.d?' · '+n.d:'')):'无'; }

  // 同层下一个 = 下一个槽（若当前是槽）/ 下一个句子 / 下一个段落
  var same=fmt(sibNext);
  // 上一层下一个
  var up=upNext?fmt(upNext.next):'无';
  // 再上一层
  var up2='';
  if(path.length>2){
    var grand=nextSiblingPath(path.slice(0,path.length-2));
    up2=grand?fmt(grand.next):'无';
  }

  var sameLabel = leaf.items&&leaf.items.length ? '内部下一个' : '下一个（同层）';
  var upLabel = path.length>1 ? ('下一个「'+depthName(path.length-2)+'」') : '';
  var up2Label = path.length>2 ? ('下一个「'+depthName(path.length-3)+'」') : '';

  var h='<div class="nextgroup">';
  h+='<div class="ngtitle">做完之后</div>';
  h+='<div class="fline next"><span class="fk">'+sameLabel+'</span><span class="fv">'+U.esc(same)+'</span></div>';
  if(upLabel) h+='<div class="fline next"><span class="fk">'+upLabel+'</span><span class="fv">'+U.esc(up)+'</span></div>';
  if(up2Label) h+='<div class="fline next dim"><span class="fk">'+up2Label+'</span><span class="fv">'+U.esc(up2)+'</span></div>';
  h+='</div>';
  return h;
}

/* ---------- 操作 ---------- */
function actions(p){
  var path=insidePath(p);
  if(path.length===1){
    return '<div class="factions"><button class="primary" data-act="proj.detail" data-id="'+p.uid+'">去加第一层</button></div>';
  }
  var leaf=path[path.length-1];
  var parent=path.length>1?path[path.length-2]:null;
  var hasKids=(leaf.items||[]).length>0;
  var upNext=nextSiblingPath(path);
  var h='<div class="factions">';
  if(App.db.runtime.timer){
    h+='<div class="timerbox"><span class="dot"></span><b id="clock">'+U.fmt(App.db.runtime.timer.end-Date.now())+'</b>'
      +'<button class="primary" data-act="today.advance">完成，下一层</button>'
      +'<button class="outline" data-act="rt.timer-stop">结束</button></div>';
  }else{
    h+='<button class="primary" data-act="rt.start">开始做 · 2 分钟</button>';
    h+='<div class="actions2">'
      +'<button class="outline" data-act="today.advance">已完成，下一层</button>'
      +'<button class="outline" data-act="rt.help">卡住了？</button>'
      +'</div>';
  }
  if(upNext){
    h+='<div class="jump">上一层还有：<a data-act="today.advance-level" data-i="'+(path.indexOf(upNext.node))+'">跳到「'+U.esc(upNext.next.t||'')+'」</a></div>';
  }
  var canBack=(leaf.items&&leaf.items.length)?((leaf.cur||0)>0):((parent&&(parent.cur||0)>0));
  h+='<div class="actions2">'
    +'<button class="outline" data-act="today.back"'+(canBack?'':' disabled')+'>← 上一步</button>'
    +'<button class="outline" data-act="today.advance">下一步 →</button>'
    +'</div>';
  return h;
}

/* ---------- 生活模式 ---------- */
function life(){
  var db=App.db;
  var left=db.runtime.lifeEnd?U.fmt(db.runtime.lifeEnd-Date.now()):'';
  return '<section class="focus">'
    +'<p class="howto">生活时间 · 系统闭嘴</p>'
    +'<div class="stepvalue big">休息是合法状态</div>'
    +'<div class="stepnote">不产生下一步，不欠账。'+(left?'剩余 '+left:'')+'</div>'
    +'<button class="primary" data-act="rt.mode" data-v="project">回到项目</button>'
    +'<div class="actions2">'
    +'<button class="outline" data-act="rt.life" data-v="60">60 分钟</button>'
    +'<button class="outline" data-act="rt.life" data-v="90">90 分钟</button>'
    +'<button class="outline" data-act="rt.life" data-v="120">120 分钟</button>'
    +'</div>'
    +'<div class="after"><button data-act="rt.skipday">今天不执行</button></div>'
    +'</section>';
}

/* ---------- 收件箱面板 ---------- */
function todaySide(){
  var db=App.db;
  var plan=db.plans.day||[];
  var done=plan.filter(function(x){ return x.done; }).length;
  var inbox=(db.inbox||[]).filter(function(x){ return !x.done; });
  var h='<section class="panelbox"><div class="boxhead"><span>今天 3 件</span><span>'+done+'/'+plan.length+'</span></div>'
    +'<div class="list">'+plan.map(function(x,i){
      return '<div class="chk" data-act="today.plan-toggle" data-i="'+i+'"><span class="boxmark'+(x.done?' on':'')+'"></span>'
        +'<span class="txt'+(x.done?' done':'')+'">'+U.esc(x.t)+'</span>'
        +'<button data-act="today.plan-del" data-i="'+i+'">×</button></div>';
    }).join('')+(plan.length?'':'<div class="muted">还没有</div>')+'</div>'
    +'<div class="cap"><input id="planInput" placeholder="加一件"><button data-act="today.plan-add">加</button></div></section>';
  h+='<section class="panelbox"><div class="boxhead"><span>记一件</span><span>'+inbox.length+' 条待处理</span></div>'
    +'<div class="cap"><input id="capInput" placeholder="想到什么，先记下来"><button data-act="today.cap-add">记</button></div>'
    +'<div class="list">'+inbox.slice(0,6).map(function(x){
      return '<div class="item"><span>'+U.esc(x.t)+'</span>'
        +'<button data-act="today.inbox-done" data-id="'+x.id+'">✓</button>'
        +'<button data-act="today.inbox-del" data-id="'+x.id+'">×</button></div>';
    }).join('')+(inbox.length?'':'<div class="muted">空</div>')+'</div></section>';
  h+='<section class="panelbox"><div class="boxhead"><span>今天记一行</span><span>可选</span></div>'
    +'<textarea id="diaryText" rows="4" placeholder="做了什么，结果是什么">'+U.esc(db.diary[U.todayKey()]||'')+'</textarea>'
    +'<div class="cap"><button data-act="today.diary-save">保存</button></div></section>';
  return h;
}
/* ---------- 项目只读卡 ---------- */
function projCard(p){
  var db=App.db;
  var pr=P.progress(p);
  var tags=(p.tags||[]).length?p.tags.join(' / '):'—';
  var minds=(p.minds||[]).map(function(id){ return (db.mindsets||[]).filter(function(x){ return x.uid===id; })[0]; }).filter(Boolean);
  var models=(p.models||[]).map(function(id){ return (db.models||[]).filter(function(x){ return x.uid===id; })[0]; }).filter(Boolean);
  var h='<section class="projcard">';
  var dr=(p.dateStart||p.dateEnd)
    ? U.esc(p.dateStart||'—')+' 至 '+U.esc(p.dateEnd||'—')
    : '长期项目';
  h+='<div class="pc-head"><b>'+U.esc(p.name)+'</b><span class="tag">'+U.esc(p.cat||'未分类')+'</span>'
    +'<span class="pc-date">'+dr+'</span>'
    +'<span class="pc-edit" data-act="proj.detail" data-id="'+p.uid+'">编辑</span></div>';
  h+='<div class="pc-grid">';
  h+='<div class="pc-cell wide"><i>为什么</i><span>'+(p.why?U.esc(p.why):'<em>未写</em>')+'</span></div>';
  h+='<div class="pc-cell"><i>入口</i><span>'+(p.entry?U.esc(p.entry):'<em>未写</em>')+'</span></div>';
  h+='<div class="pc-cell wide"><i>进度</i><span>'+pr.done+'/'+pr.total+' 步 · 完成标准：'+(p.done?U.esc(p.done):'<em>未写</em>')+'</span></div>';
  h+='</div>';
  // 心态 / 思维 放在卡最下方
  if((p.subs||[]).length){
    h+='<div class="pc-subs"><i>子项目</i>'+p.subs.map(function(uid){
      var s=P.byId(uid);
      return s?'<span class="tag taglink" data-act="proj.open" data-id="'+s.uid+'">'+U.esc(s.name)+'</span>':'';
    }).join(' ')+'</div>';
  }
  var parents=(App.db.projects||[]).filter(function(x){ return !x.archived&&(x.subs||[]).indexOf(p.uid)>=0; });
  if(parents.length){
    h+='<div class="pc-subs"><i>属于</i>'+parents.map(function(x){
      return '<span class="tag taglink" data-act="proj.open" data-id="'+x.uid+'">'+U.esc(x.name)+'</span>';
    }).join(' ')+'</div>';
  }
  h+='<div class="pc-bottom">';
  h+='<div class="pc-chips"><i>心态</i>'+(minds.length?minds.map(function(m){ return '<span class="chip chip-mind" title="'+U.esc(m.one||'')+'">'+U.esc(m.name)+'</span>'; }).join(''):'<span class="muted">无</span>')+'</div>';
  h+='<div class="pc-chips"><i>思维</i>'+(models.length?models.map(function(m){ return '<span class="chip chip-model" title="'+U.esc(m.one||'')+'">'+U.esc(m.name)+'</span>'; }).join(''):'<span class="muted">无</span>')+'</div>';
  h+='</div>';
  h+='</section>';
  return h;
}
/* ---------- 中间区：详情 + 笔记 ---------- */
function detailView(p){
  var db=App.db;
  var curMap=(App.mmp&&App.mmp.cur)?App.mmp.cur(p):p.tree;
  var key=U.todayKey()+':'+p.uid;
  var note=(db.notes&&db.notes[key])||'';
  var ms=(db.methods||[]).filter(function(m){ return m.kind==='scene'; });
  var cardIds=p.cards||[];
  var cards=ms.filter(function(m){ return cardIds.indexOf(m.uid)>=0; });
  var minds=(p.minds||[]).map(function(id){ return (db.mindsets||[]).filter(function(x){ return x.uid===id; })[0]; }).filter(Boolean);
  var models=(p.models||[]).map(function(id){ return (db.models||[]).filter(function(x){ return x.uid===id; })[0]; }).filter(Boolean);
  var path=insidePath(p);
  var leaf=path[path.length-1];
  var stageTotal=(curMap&&curMap.items)?curMap.items.length:0;
  var stageIdx=(curMap&&curMap.items)?((curMap.cur||0)+1):0;
  var acts=p.acts||[], actsDone=acts.filter(function(x){ return x.done; }).length;

  var h='<section class="detailview">';
  // 3 当前
  h+='<div class="dv-block"><h4>当前</h4>';
  h+='<p class="muted">'+(curMap?U.esc(curMap.t||'导图'):'')+'</p>';
  h+='<p>'+(p.treeCurName?'<span class="curdot">●</span> <b>'+U.esc(p.treeCurName)+'</b>':'<em>未标记</em>')+'</p>';
  h+='</div>';

  // 4 步骤（可勾选）
  h+='<div class="dv-block"><h4>步骤</h4>';
  if(acts.length){
    h+='<p class="dv-progress">'+actsDone+' / '+acts.length+' 完成</p>';
    h+='<ul class="steplist">'+acts.map(function(x,i){
      return '<li class="stepli'+(x.done?' done':'')+'">'
        +'<span class="stepbox" data-act="today.act-toggle" data-id="'+p.uid+'" data-i="'+i+'">'+(x.done?'✓':'')+'</span>'
        +'<span class="steptext">'+U.esc(x.t)+'</span>'
        +'</li>';
    }).join('')+'</ul>';
    h+='<div class="cap"><button class="addstep" data-act="today.act-add" data-id="'+p.uid+'">+ 加一步</button></div>';
  }else h+='<p><em>无</em></p>';
  h+='</div>';

  // 5 流程（可编辑思维导图，一个项目可挂多张）
  h+='<div class="dv-block dv-flow"><h4>流程</h4>'
    +mapTabs(p)
    +'<div class="mm-tools">'
    +'<button class="markbtn" data-act="today.mm-mark" data-id="'+p.uid+'">标记当前</button>'
    +'<button data-act="today.mm-locate" data-id="'+p.uid+'">定位到当前</button>'
    +'<button data-act="today.mm-fit" data-id="'+p.uid+'">适应窗口</button>'
    +'<button data-act="today.mm-edit" data-id="'+p.uid+'">编辑导图</button>'
    +'<button class="mm-fullbtn" id="mmBrowseFull" data-act="today.mm-full" data-id="'+p.uid+'" title="全屏浏览（Esc 退出）">全屏</button>'
    +'<button id="mmSelAll" class="mm-selop" data-act="today.mm-sel-all" data-id="'+p.uid+'" disabled title="先点选一个节点">递归展开</button>'
    +'<button id="mmSelNone" class="mm-selop" data-act="today.mm-sel-none" data-id="'+p.uid+'" disabled title="先点选一个节点">递归收起</button>'
    +'</div>'
    +'<div id="mmHost" class="mm-host"></div>'
    +'<div class="fp-cur">'
    +(p.treeCurName
      ? '当前执行：<b class="curdot">●</b> <b>'+U.esc(p.treeCurName)+'</b>'
      : '当前执行：<span class="muted">未标记</span>')
    +'<span class="muted" style="margin-left:auto">先点选节点，再点「标记当前」</span>'
    +'</div>'
    +'</div>';

  // 6 场景卡
  h+='<div class="dv-block"><h4>场景卡</h4>';
  if(cards.length) h+='<div class="chiprow">'+cards.map(function(c){ return '<span class="chip chip-scene" title="'+U.esc(c.then||'')+'">'+U.esc((c.if||'').slice(0,14))+'</span>'; }).join('')+'</div>';
  else h+='<p><em>无</em></p>';
  h+='</div>';

  // 7 笔记
  h+='<div class="dv-block"><h4>笔记</h4>'
    +'<textarea id="dvNote" rows="8" data-uid="'+p.uid+'" placeholder="随便写：想法、卡住的地方、要记的事……">'+U.esc(note)+'</textarea>'
    +'<div class="cap"><button data-act="today.note-save" data-id="'+p.uid+'">保存笔记</button><span class="muted">只存今天的</span></div></div>';

  // 8 表格（一个项目可以挂多个表格）
  if(App.sheets){
    h+='<div class="dv-block dv-sheets">'+App.sheets.listHTML(p)+'</div>';
  }
  h+='</section>';
  return h;
}
/* ---------- 多张导图的切换条 ---------- */
function mapTabs(p){
  var arr=(App.mmp&&App.mmp.list)?App.mmp.list(p):(p.tree?[p.tree]:[]);
  var h='<div class="mmtabs">';
  if(arr.length){
    h+='<span class="mmtabs-label">导图 '+arr.length+' 张：</span>';
    arr.forEach(function(m){
      var on=m.uid===p.mmId;
      h+='<button class="mmtab'+(on?' on':'')+'" title="'+U.esc(m.t||'导图')+'" data-act="today.mm-switch" data-id="'+p.uid+'" data-m="'+m.uid+'">'+U.esc(m.t||'导图')+'</button>';
    });
  }
  h+='<button class="mmtab add" data-act="today.mm-add" data-id="'+p.uid+'">+ 新导图</button>'
    +'<button class="mmtab add" data-act="today.mm-import" data-id="'+p.uid+'">+ 从文本导入</button>'
    +'<button class="mmtab ghost" data-act="today.mm-rename" data-id="'+p.uid+'">改名</button>'
    +(arr.length>1?'<button class="mmtab ghost" data-act="today.mm-del" data-id="'+p.uid+'">删这张</button>':'')
    +'</div>';
  return h;
}
/* ---------- 流程（思维导图） ---------- */
function flowPanel(p){
  var cur=(p.treeCur)||'';
  var h='<section class="flowpanel">';
  h+='<div class="fp-head"><b>流程</b>'
    +'<span class="muted">'+(cur?'当前执行节点已标记':'还没标记当前节点')+'</span>'
    +'<div class="fp-acts">'
    +'<button data-act="today.mm-edit" data-id="'+p.uid+'">编辑</button>'
    +'<button data-act="today.mm-locate" data-id="'+p.uid+'">定位到当前</button>'
    +'<button data-act="today.mm-fit" data-id="'+p.uid+'">适应窗口</button>'
    +'</div></div>';
  h+=mapTabs(p);
  h+='<div id="mmHost" class="mm-host"></div>';
  h+='<div class="mm-tools"><button class="mm-fullbtn" id="mmBrowseFull" data-act="today.mm-full" data-id="'+p.uid+'" title="全屏浏览（Esc 退出）">全屏浏览</button></div>';
  if(p.treeCurName) h+='<div class="fp-cur">当前执行：<b>'+U.esc(p.treeCurName)+'</b> <button data-act="today.mm-mark" data-id="'+p.uid+'">重新标记</button></div>';
  h+='</section>';
  return h;
}
/* ---------- 今日槽 + 候选（可拖拽排序） ---------- */
function slotRow(x,cur){
  var isCur=cur&&x.uid===cur.uid;
  return '<div class="candrow'+(isCur?' cur':'')+(x.paused?' paused':'')+'" draggable="true" data-uid="'+x.uid+'">'
    +'<span class="drag">⠿</span>'
    +'<span class="candname" data-act="today.switch" data-id="'+x.uid+'">'+U.esc(x.name)+'</span>'
    +'<span class="candnext">'+U.esc(P.next(x)||'未设置下一步')+'</span>'
    +(isCur?'<span class="tag">当前</span>':'')+'</div>';
}
function candList(cur){
  var db=App.db;
  var slots=App.slots.day().map(P.byId).filter(Boolean);
  var cands=App.slots.cands().map(P.byId).filter(Boolean);
  var others=db.projects.filter(function(x){
    return !x.archived&&!App.slots.has(x.uid)&&!App.slots.isCand(x.uid);
  });
  var h='<aside class="cands" id="candList">';
  h+='<div class="candhead">今天在跑<span class="muted">'+slots.length+'/'+App.LIMITS.day+' 可拖</span></div>';
  h+='<div class="dropzone drop-day" data-zone="day">'
    +(slots.length?slots.map(function(x){ return slotRow(x,cur); }).join(''):'<div class="muted" style="padding:6px 8px">空。从下面拖上来。</div>')
    +'</div>';
  h+='<div class="candhead">候选<span class="muted">'+cands.length+'/'+App.LIMITS.cand+' 可拖</span></div>';
  h+='<div class="dropzone drop-cand" data-zone="cand">'
    +(cands.length?cands.map(function(x){ return slotRow(x,cur); }).join(''):'<div class="muted" style="padding:6px 8px">空</div>')
    +'</div>';
  h+='<div class="candfoot">';
  h+='<button type="button" class="footbtn" data-act="today.goto-all">全部项目</button>';
  h+='<button type="button" class="footbtn primary-foot" data-act="today.pick-cand">加入候选</button>';
  h+='<button type="button" class="footbtn" data-act="today.new-project">+ 新项目</button>';
  h+='</div>';
  h+='</aside>';
  return h;
}
V.render = function(){
  var db=App.db;
  if(db.runtime.mode==='life') return top()+'<div class="todaygrid"><aside class="tgl-left">'+candList(null)+'</aside><main class="tgl-mid">'+life()+'</main><aside class="tgl-right">'+todaySide()+'</aside></div>';
  var p=P.current();
  if(!p){
    return top()+'<div class="todaygrid">'
      +'<aside class="tgl-left">'+candList(null)+'</aside>'
      +'<main class="tgl-mid"><section class="focus">'
      +'<p class="howto">先选一个项目</p>'
      +'<button class="primary" data-act="rt.pick">去项目页选一个</button>'
      +'</section></main><aside class="tgl-right">'+todaySide()+'</aside></div>';
  }
  return top()
    +'<div class="todaygrid">'
    +'<aside class="tgl-left">'+candList(p)+'</aside>'
    +'<main class="tgl-mid">'
    +projCard(p)
    +((App.decPlan&&App.decPlan.inject)?App.decPlan.inject(detailView(p),p):detailView(p))
    +'</main>'
    +'<aside class="tgl-right">'+todaySide()+'</aside>'
    +'</div>';
};
V.bind = function(){
  var cap=U.$('capInput');
  if(cap) cap.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['today.cap-add'](); } });
  var plan=U.$('planInput');
  if(plan) plan.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['today.plan-add'](); } });
  var d=U.$('diaryText');
  if(d) d.addEventListener('keydown',function(e){ if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); App.actions['today.diary-save'](); } });
  var host=U.$('mmHost');
  var canvasOk=false;
  try{ var c0=document.createElement('canvas'); canvasOk=!!(c0&&c0.getContext&&c0.getContext('2d')); }catch(e){}
  if(MMF.full&&host){
    var fb=U.$('mmBrowseFull');
    if(fb) fb.textContent=MMF.full?'退出全屏':'全屏';
  }
  if(host&&App.mindmap&&canvasOk){
    var p=P.current();
    var curMap=(p&&App.mmp)?App.mmp.cur(p):(p?p.tree:null);
    if(p&&curMap){
      try{
        App.mm=App.mindmap(host,{ root:curMap, currentId:p.treeCur||null,
          onSelect:function(n){ App.state.mmSel=n.uid; syncMmButtons(); },
          onSelState:function(st){ syncMmButtons(st); },
          // 长按上下拖动调整同级顺序后，直接存进当前项目（不切视图，保存后视图保持不动）
          onChange:function(){
            App.saveNow();
            var st=App.mm?App.mm.getSelInfo():null;
            U.toast('已调整同级顺序'+(st&&st.sel?'：'+st.name:''));
          } });
        if(p.treeCur) setTimeout(function(){ if(App.mm) App.mm.focusOn(p.treeCur); },120);
      }catch(err){
        // 导图渲染出错时别给一块空白，把原因露出来，方便判断是数据问题还是代码问题
        host.innerHTML='<div class="mm-err">导图渲染出错了：'+U.esc(String(err&&err.message||err))
          +'<br><span class="muted">导图「'+U.esc(curMap.t||'')+'」，节点数 '
          +((curMap.items||[]).length)+'。可以先「编辑导图」检查这张图，其余功能不受影响。</span></div>';
      }
    }else if(host){
      host.innerHTML='<div class="muted" style="padding:20px">'+(p?'还没有流程。点「编辑导图」加第一层。':'')+'</div>';
    }
  }
  bindLeftPanel();
  syncMmButtons();
};

/* 左栏：拖拽排序 + 底部按钮 */
function bindLeftPanel(){
  var list=U.$('candList');
  if(!list) return;
  var dragUid=null;
  list.querySelectorAll('.candrow').forEach(function(row){
    row.addEventListener('dragstart',function(e){
      dragUid=row.getAttribute('data-uid');
      e.dataTransfer.effectAllowed='move';
      try{ e.dataTransfer.setData('text/plain',dragUid); }catch(err){}
      row.classList.add('dragging');
    });
    row.addEventListener('dragend',function(){ row.classList.remove('dragging'); dragUid=null; });
  });
  list.querySelectorAll('.dropzone').forEach(function(zone){
    zone.addEventListener('dragover',function(e){
      e.preventDefault();
      e.dataTransfer.dropEffect='move';
      zone.classList.add('over');
      // 计算插入位置
      var rows=Array.prototype.slice.call(zone.querySelectorAll('.candrow:not(.dragging)'));
      var after=null;
      for(var i=0;i<rows.length;i++){
        var r=rows[i].getBoundingClientRect();
        if(e.clientY<r.top+r.height/2){ after=rows[i]; break; }
      }
      var ghost=U.$('dropGhost');
      if(!ghost){ ghost=document.createElement('div'); ghost.id='dropGhost'; ghost.className='dropghost'; }
      if(after) zone.insertBefore(ghost,after); else zone.appendChild(ghost);
    });
    zone.addEventListener('dragleave',function(e){
      if(e.target===zone) zone.classList.remove('over');
    });
    zone.addEventListener('drop',function(e){
      e.preventDefault();
      zone.classList.remove('over');
      var uid=dragUid||(e.dataTransfer&&e.dataTransfer.getData('text/plain'));
      var ghost=U.$('dropGhost');
      var rows=Array.prototype.slice.call(zone.querySelectorAll('.candrow'));
      var idx=rows.length;
      if(ghost&&ghost.parentNode){
        var all=Array.prototype.slice.call(ghost.parentNode.querySelectorAll('.candrow, .dropghost'));
        idx=all.indexOf(ghost);
      }
      if(ghost&&ghost.parentNode) ghost.parentNode.removeChild(ghost);
      if(!uid) return;
      App.actions['today.move-slot']({uid:uid, zone:zone.getAttribute('data-zone'), index:idx});
    });
  });
  list.addEventListener('dragend',function(){
    var g=U.$('dropGhost'); if(g&&g.parentNode) g.parentNode.removeChild(g);
    list.querySelectorAll('.dropzone').forEach(function(z){ z.classList.remove('over'); });
  });
}


/* ---------- 推进 / 跳转 ---------- */
function advanceLeaf(p){
  var path=pathOf(p);
  var leaf=path[path.length-1];
  if((leaf.items||[]).length){ leaf.cur=0; return true; }
  var up=nextSiblingPath(path.slice(0,path.length-1));
  if(up){ up.node.cur=up.idx; return true; }
  return false;
}
App.action('today.slot-add', function(d){
  var r=App.slots.addDay(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('today.pick-cand', function(){
  var db=App.db;
  var all=db.projects.filter(function(x){ return !x.archived; });
  var rows=all.map(function(x){
    var st='none', label='全部';
    if(App.db.current===x.uid&&App.slots.has(x.uid)){ st='current'; label='当前'; }
    else if(App.slots.has(x.uid)){ st='day'; label='今天在跑'; }
    else if(App.slots.isCand(x.uid)){ st='cand'; label='候选'; }
    var btn=(st==='none')?'<button data-act="today.add-cand-from-panel" data-id="'+x.uid+'">加入候选</button>':'';
    return '<div class="pickrow"><span class="pickname">'+U.esc(x.name)+'</span>'
      +'<span class="tag">'+label+'</span>'+btn+'</div>';
  }).join('');
  var h='<div class="picklist">'
    +'<div class="muted" style="margin-bottom:8px">候选 '+App.slots.cands().length+'/'+App.LIMITS.cand+' · 今天在跑 '+App.slots.day().length+'/'+App.LIMITS.day+'</div>'
    +rows+'</div>';
  App.modal.open({title:'加入候选（全部项目）',body:h});
});
App.action('today.goto-all', function(){
  App.state.projTab='all';
  App.go('projects');
  setTimeout(function(){ App.render(); },30);
});
App.action('today.new-project', function(){
  App.actions['proj.new']();
});
App.action('today.add-cand-from-panel', function(d){
  var r=App.slots.addCand(d.id);
  if(!r.ok){ U.toast('候选项目已满，请先剔除一个候选项目'); return; }
  U.toast('已加入候选');
  App.actions['today.pick-cand']();
  App.render();
});
App.action('today.move-slot', function(d){
  var r=App.slots.moveSlot(d.uid,d.zone,parseInt(d.index,10)||0);
  if(!r.ok) U.toast(r.msg);
  App.render();
});
App.action('today.cand-add', function(d){
  var r=App.slots.addCand(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('today.slot-remove', function(d){
  var r=App.slots.removeDay(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('today.mm-edit', function(d){
  var p=P.byId(d.id); if(!p) return;
  if(App.mmp&&App.mmp.cur) p.tree=App.mmp.cur(p)||p.tree;
  App.mmEditor.open(p, function(){ if(App.mmp&&App.mmp.cur) p.tree=App.mmp.cur(p)||p.tree; App.render(); });
});
App.action('today.mm-switch', function(d){
  var p=P.byId(d.id); if(!p) return;
  App.mmp.list(p);
  if(!App.mmp.get(p,d.m)) return;
  p.mmId=d.m;
  App.mmp.set(p,App.mmp.cur(p));
  App.saveNow(); App.render();
});
App.action('today.mm-add', function(d){
  var p=P.byId(d.id); if(!p) return;
  App.form.open('新建导图',[{k:'t',label:'导图名称（如：流程 / 收入结构 / 项目地图）'}],{t:'导图 '+((App.mmp.list(p).length)+1)},function(o){
    var name=(o.t||'').trim()||('导图 '+(App.mmp.list(p).length+1));
    var tree=App.mmp.add(p,name);
    p.mmId=tree.uid;
    App.saveNow(); App.render(); U.toast('已新建导图：'+name);
  });
});
App.action('today.mm-rename', function(d){
  var p=P.byId(d.id); if(!p) return;
  var m=App.mmp.cur(p); if(!m) return;
  App.form.open('导图改名',[{k:'t',label:'导图名称'}],{t:m.t||''},function(o){
    var v=(o.t||'').trim(); if(!v) return;
    App.mmp.rename(p,m.uid,v); App.saveNow(); App.render();
  });
});
App.action('today.mm-del', function(d){
  var p=P.byId(d.id); if(!p) return;
  var arr=App.mmp.list(p); if(arr.length<=1){ U.toast('至少保留一张导图'); return; }
  var m=App.mmp.cur(p); if(!m) return;
  App.modal.open({title:'删除导图',body:'<p>确定删除导图「'+U.esc(m.t||'')+'」？里面的节点会一起删除。</p>',
    saveText:'删除',
    onSave:function(){ App.mmp.remove(p,m.uid); App.saveNow(); App.render(); U.toast('已删除'); }
  });
});
App.action('today.mm-import', function(d){
  var p=P.byId(d.id); if(!p) return;
  if(!window.MERMAID_MM){ U.toast('解析器没加载（data/mermaid_mm.js）'); return; }
  App.modal.open({
    title:'从文本导入导图',
    saveText:'导入',
    body:'<div class="field"><span>导图名称（可空，默认取根节点标题）</span>'
      +'<input id="mmInName" placeholder="例：野路子副业全景库"></div>'
      +'<div class="field"><span>粘贴内容：Mermaid mindmap（* 标题 / ** 一级 / *** 二级 …）</span>'
      +'<textarea id="mmInText" rows="12" placeholder="&#64;startmindmap&#10;* 根主题&#10;** 一级&#10;*** 二级&#10;&#64;endmindmap"></textarea></div>'
      +'<div class="muted" style="font-size:12px">没有 &#64;startmindmap / &#64;endmindmap 也能识别；也支持每行用缩进表示层级。</div>',
    onSave:function(){
      var box=U.$('mmInText');
      var raw=box?box.value:'';
      if(!raw||!/\S/.test(raw)) return;
      var tree=window.MERMAID_MM.parse(raw);
      if(!tree||!tree.items.length){ U.toast('没解析出节点，检查内容'); return; }
      var nameEl=U.$('mmInName');
      var name=(nameEl&&nameEl.value||'').trim()||(tree.t||'').slice(0,24)||('导入 '+Date.now()%1000);
      (function ensure(node){ if(!node.uid) node.uid=U.uid('n'); (node.items||[]).forEach(ensure); })(tree);
      tree.uid=U.uid('n');
      tree.t=name;
      App.mmp.list(p);
      p.maps.push(tree);
      p.mmId=tree.uid;
      App.mmp.set(p,tree);
      App.saveNow(); App.render();
      U.toast('已导入导图「'+name+'」'+window.MERMAID_MM.count(tree)+' 个节点');
    }
  });
});
App.action('today.mm-export', function(d){
  var p=P.byId(d.id); if(!p) return;
  var m=App.mmp.cur(p); if(!m) return;
  var mm=(window.MERMAID_MM&&window.MERMAID_MM.toMermaid)?window.MERMAID_MM.toMermaid(m):'';
  var txt=mm||JSON.stringify(m,null,2);
  var done=false;
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt); done=true; } }catch(e){}
  App.modal.open({title:(mm?'Mermaid 文本':'导图 JSON')+(done?'（已复制）':''),
    body:'<pre class="cardpre">'+U.esc(txt)+'</pre>'});
});
App.action('today.mm-locate', function(d){
  var p=P.byId(d.id); if(!p) return;
  if(!p.treeCur){ U.toast('还没标记当前节点'); return; }
  if(App.mm) App.mm.focusOn(p.treeCur);
});
App.action('today.mm-sel-all', function(){
  if(!App.mm||!App.mm.expandSelected) return;
  var ok=App.mm.expandSelected();
  if(!ok) U.toast('先点选一个有子节点的节点');
  syncMmButtons();
});
App.action('today.mm-sel-none', function(){
  if(!App.mm||!App.mm.collapseSelected) return;
  var ok=App.mm.collapseSelected();
  if(!ok) U.toast('先点选一个有子节点的节点');
  syncMmButtons();
});
App.action('today.mm-fit', function(){ if(App.mm) App.mm.fit(); });
App.action('today.mm-full', function(){ if(MMF.full) mmFullOff(); else mmFullOn(); });
App.action('today.act-toggle', function(d){
  var p=P.byId(d.id); if(!p) return;
  var a=(p.acts||[])[+d.i]; if(!a) return;
  a.done=!a.done;
  if(a.done){ var k=U.todayKey(); App.db.wins[k]=App.db.wins[k]||[]; App.db.wins[k].push({t:'完成：'+a.t,at:Date.now()}); }
  App.saveNow(); App.render();
});
App.action('today.act-add', function(d){
  var p=P.byId(d.id); if(!p) return;
  App.form.open('加一步',[{k:'t',label:'步骤内容'}],{t:''},function(o){
    var v=(o.t||'').trim(); if(!v) return;
    p.acts=p.acts||[]; p.acts.push({t:v,done:false});
    App.saveNow(); App.render(); U.toast('已添加');
  });
});
App.action('today.mm-mark', function(d){
  var p=P.byId(d.id); if(!p) return;
  var uid=App.state.mmSel;
  if(!uid){ U.toast('先在流程里点选一个节点'); return; }
  var map=App.mmp.cur(p)||p.tree;
  var hit=null;
  (function walk(n){ if(!n) return; if(n.uid===uid) hit=n; (n.items||[]).forEach(walk); })(map);
  if(!hit){ U.toast('节点没找到'); return; }
  p.treeCur=uid; p.treeCurName=hit.t||'';
  App.state.mmSel=null;
  App.saveNow();
  if(App.mm){ App.mm.refresh(map,uid); App.mm.focusOn(uid); }
  App.render();
  U.toast('已标记当前：'+(hit.t||''));
});
App.action('today.mid', function(d){
  App.state.midMode=d.v; App.render();
});
App.action('today.note-save', function(d){
  var el=U.$('dvNote'); if(!el) return;
  App.db.notes=App.db.notes||{};
  App.db.notes[U.todayKey()+':'+(d.id||el.getAttribute('data-uid'))]=el.value;
  App.saveNow(); U.toast('笔记已保存');
});
App.action('today.switch', function(d){
  if(!P.byId(d.id)) return;
  var cur=P.current();
  if(cur&&cur.uid!==d.id){ cur.paused=true; if(App.db.paused.indexOf(cur.uid)<0) App.db.paused.unshift(cur.uid); }
  App.db.current=d.id;
  var p=P.byId(d.id); if(p) p.paused=false;
  App.db.paused=App.db.paused.filter(function(x){ return x!==d.id; });
    if(App.db.daySlots.indexOf(d.id)<0){
    if(App.db.daySlots.length>=App.LIMITS.day){ U.toast('今天最多 '+App.LIMITS.day+' 个项目'); }
    else App.db.daySlots.push(d.id);
  }
  App.saveNow(); App.render();
});
App.action('today.advance', function(){
  var p=P.current(); if(!p) return;
  if(!advanceLeaf(p)){ U.toast('这一支到底了'); return; }
  R.complete(); App.saveNow(); App.render();
});
App.action('today.back', function(){
  var p=P.current(); if(!p) return;
  if(!backLeaf(p)){ U.toast('已经是第一个'); return; }
  App.saveNow(); App.render();
});
App.action('today.advance-level', function(d){
  var p=P.current(); if(!p) return;
  var path=insidePath(p);
  var node=path[+d.i];
  if(node){ node.cur=(node.cur||0)+1; App.saveNow(); App.render(); }
});
App.action('today.stage', function(d){
  var p=P.current(); if(!p) return;
  if(p.tree&&p.tree.items){ (App.mmp?App.mmp.set(p,p.tree):0); p.tree.cur=+d.i||0; }
  p.stage=+d.i||0;
  App.saveNow(); App.render();
});

/* ---------- 收件箱 ---------- */
App.action('today.resume', function(d){
  var db=App.db, cur=P.current();
  var id=d.id||db.paused[0];
  if(!id) return;
  if(cur){ cur.paused=true; if(db.paused.indexOf(cur.uid)<0) db.paused.unshift(cur.uid); }
  var p=P.byId(id);
  if(!p) return;
  db.current=p.uid;
  p.paused=false;
  db.paused=db.paused.filter(function(x){ return x!==p.uid; });
    App.saveNow(); App.modal.close(); App.render(); U.toast('回到「'+p.name+'」');
});
App.action('today.cap-add', function(){
  var el=U.$('capInput'); if(!el) return;
  var t=el.value.trim(); if(!t) return;
  R.addInbox(t);
  var n=U.$('capInput'); if(n) n.focus();
});
App.action('today.inbox-done', function(d){
  App.db.inbox.forEach(function(x){ if(x.id===d.id) x.done=true; });
  App.saveNow(); App.render();
});
App.action('today.inbox-del', function(d){
  App.db.inbox=App.db.inbox.filter(function(x){ return x.id!==d.id; });
  App.saveNow(); App.render();
});
App.action('today.inbox-to-project', function(d){
  var it=App.db.inbox.filter(function(x){ return x.id===d.id; })[0];
  if(!it) return;
  var p={uid:U.uid('p'),name:it.t.slice(0,20),cat:'收件箱',why:it.t,entry:'',next:it.t,done:'',acts:[],minds:[],models:[],archived:false,stages:[],tree:null,stage:0};
  App.db.projects.push(p);
    App.db.current=p.uid;
  it.done=true;
  App.saveNow(); App.render(); U.toast('已转成项目');
});
App.action('today.inbox-to-next', function(d){
  var it=App.db.inbox.filter(function(x){ return x.id===d.id; })[0];
  var p=P.current();
  if(!it) return;
  if(!p){ U.toast('没有当前项目'); return; }
  p.next=it.t;
  if(p.tree){ (App.mmp?App.mmp.set(p,p.tree):0); p.tree.d=it.t; }
  it.done=true;
  App.saveNow(); App.render(); U.toast('已设为当前项目下一步');
});
App.action('today.inbox-to-plan', function(d){
  var it=App.db.inbox.filter(function(x){ return x.id===d.id; })[0];
  if(!it) return;
  App.db.plans.day.push({uid:U.uid('pd'),t:it.t,done:false});
  it.done=true;
  App.saveNow(); App.render(); U.toast('已转今天');
});

/* ---------- 今天 3 件 / 日记 ---------- */
App.action('today.plan-add', function(){
  var el=U.$('planInput'); if(!el) return;
  var t=el.value.trim(); if(!t) return;
  App.db.plans.day.push({uid:U.uid('pd'),t:t,done:false});
  App.saveNow(); App.render();
});
App.action('today.plan-toggle', function(d){
  var x=App.db.plans.day[+d.i]; if(!x) return;
  x.done=!x.done; App.saveNow(); App.render();
});
App.action('today.plan-del', function(d){
  App.db.plans.day.splice(+d.i,1);
  App.saveNow(); App.render();
});
App.action('today.diary-save', function(){
  var el=U.$('diaryText'); if(!el) return;
  App.db.diary[U.todayKey()]=el.value.trim();
  App.saveNow(); U.toast('已保存');
});
})();
