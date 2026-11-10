(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj, R = App.runtime;
var V = App.views.today = {};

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
function pausedBar(){
  var db=App.db;
  var list=(db.paused||[]).filter(function(id){ return P.byId(id); });
  if(!list.length) return '';
  return '<div class="pausedbar">暂停中：'+list.slice(0,3).map(function(id){
    var p=P.byId(id);
    return '<button data-act="today.resume" data-id="'+id+'">'+U.esc(p.name)+'</button>';
  }).join('')+'</div>';
}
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
  h+='<div class="after">'
    +'<button data-act="rt.pick">换项目</button>'
    +'<button data-act="today.jump">跳到…</button>'
    +'<button data-act="today.preempt">被更紧急的打断</button>'
    +'<button data-act="today.inbox">记一件（收件箱）</button>'
    +'<button data-act="today.export">导出今日卡</button>'
    +'<button data-act="proj.detail" data-id="'+p.uid+'">改这一层</button>'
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
function inboxPanel(){
  var items=App.db.inbox.filter(function(x){ return !x.done; });
  var cards=App.db.methods.filter(function(m){ return m.kind==='scene'; }).slice(0,6);
  var h='<section class="focus inbox">';
  h+='<div class="boxhead"><span>收件箱</span><span>'+items.length+'</span></div>';
  h+='<div class="cap"><input id="capInput" placeholder="一句话丢进来"><button data-act="today.cap-add">记</button></div>';
  h+='<div class="list">'+items.slice(0,10).map(function(x){
    return '<div class="item"><span>'+U.esc(x.t)+'</span>'
      +'<button data-act="today.inbox-to-plan" data-id="'+x.id+'">转今天</button>'
      +'<button data-act="today.inbox-to-next" data-id="'+x.id+'">设为下一步</button>'
      +'<button data-act="today.inbox-to-project" data-id="'+x.id+'">变项目</button>'
      +'<button data-act="today.inbox-done" data-id="'+x.id+'">✓</button>'
      +'<button data-act="today.inbox-del" data-id="'+x.id+'">×</button></div>';
  }).join('')+(items.length?'':'<div class="muted">空</div>')+'</div>';
  if(cards.length){
    h+='<div class="boxhead" style="margin-top:14px"><span>场景卡</span></div>';
    h+=cards.map(function(c){
      return '<div class="scene"><b>'+U.esc(c.if||'')+'</b><span>'+U.esc(c.then||'')+'</span></div>';
    }).join('');
  }
  h+='<div class="after"><button data-act="today.inbox">收起</button></div>';
  h+='</section>';
  return h;
}

/* ---------- 下方信息 ---------- */
function todaySide(){
  var db=App.db;
  var plan=db.plans.day||[];
  var done=plan.filter(function(x){ return x.done; }).length;
  var h='<section class="panelbox"><div class="boxhead"><span>今天 3 件</span><span>'+done+'/'+plan.length+'</span></div>'
    +'<div class="list">'+plan.map(function(x,i){
      return '<div class="chk" data-act="today.plan-toggle" data-i="'+i+'"><span class="boxmark'+(x.done?' on':'')+'"></span>'
        +'<span class="txt'+(x.done?' done':'')+'">'+U.esc(x.t)+'</span>'
        +'<button data-act="today.plan-del" data-i="'+i+'">×</button></div>';
    }).join('')+(plan.length?'':'<div class="muted">还没有</div>')+'</div>'
    +'<div class="cap"><input id="planInput" placeholder="加一件"><button data-act="today.plan-add">加</button></div></section>';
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
  var goals=(p.goals||[]).map(function(gid){
    var found=null;
    Object.keys(db.goalTree||{}).forEach(function(age){
      (db.goalTree[age]||[]).forEach(function(g){ if(g.uid===gid) found=g; });
    });
    return found?found.t:null;
  }).filter(Boolean);
  var h='<section class="projcard">';
  h+='<div class="pc-head"><b>'+U.esc(p.name)+'</b><span class="tag">'+U.esc(p.cat||'未分类')+'</span>'
    +'<span class="pc-edit" data-act="proj.detail" data-id="'+p.uid+'">编辑</span></div>';
  if(p.why) h+='<div class="pc-line"><i>为什么</i><span>'+U.esc(p.why)+'</span></div>';
  h+='<div class="pc-line"><i>年龄段</i><span>'+U.esc(tags)+'</span></div>';
  if(goals.length) h+='<div class="pc-line"><i>目标</i><span>'+goals.map(function(g){return '<span class="tag">'+U.esc(g)+'</span>';}).join(' ')+'</span></div>';
  h+='<div class="pc-line"><i>入口</i><span>'+(p.entry?U.esc(p.entry):'<em>未写</em>')+'</span></div>';
  h+='<div class="pc-line"><i>下一步</i><span>'+(P.next(p)?U.esc(P.next(p)):'<em>未写</em>')+'</span></div>';
  h+='<div class="pc-line"><i>进度</i><span>'+pr.done+'/'+pr.total+' 步 · 完成标准：'+(p.done?U.esc(p.done):'<em>未写</em>')+'</span></div>';
  if((p.assets||[]).length) h+='<div class="pc-line"><i>素材</i><span>'+p.assets.map(function(a){ return U.esc(a.t); }).join('、')+'</span></div>';
  if((p.outputs||[]).length) h+='<div class="pc-line"><i>产出</i><span>'+p.outputs.map(function(a){ return U.esc(a.t); }).join('、')+'</span></div>';
  h+='</section>';
  return h;
}

/* ---------- 中间区：详情 + 笔记 ---------- */
function detailView(p){
  var db=App.db;
  var key=U.todayKey()+':'+p.uid;
  var note=(db.notes&&db.notes[key])||'';
  var gs=(p.goals||[]).map(function(gid){
    var found=null;
    Object.keys(db.goalTree||{}).forEach(function(age){
      (db.goalTree[age]||[]).forEach(function(g){ if(g.uid===gid) found=g; });
    });
    return found?found.t:null;
  }).filter(Boolean);
  var h='<section class="detailview">';
  h+='<div class="dv-head"><b>'+U.esc(p.name)+'</b><span class="tag">'+U.esc(p.cat||'未分类')+'</span></div>';
  if(p.why) h+='<div class="dv-block"><i>为什么</i><p>'+U.esc(p.why)+'</p></div>';
  h+='<div class="dv-block"><i>完成标准</i><p>'+(p.done?U.esc(p.done):'<em>未写</em>')+'</p></div>';
  if(gs.length) h+='<div class="dv-block"><i>服务的目标</i><p>'+gs.map(function(g){ return '<span class="tag">'+U.esc(g)+'</span>'; }).join(' ')+'</p></div>';
  if((p.assets||[]).length){
    h+='<div class="dv-block"><i>素材</i><ul>'+p.assets.map(function(a){
      return '<li>'+U.esc(a.t)+(a.u?' <span class="muted">'+U.esc(a.u)+'</span>':'')+'</li>';
    }).join('')+'</ul></div>';
  }
  if((p.outputs||[]).length){
    h+='<div class="dv-block"><i>产出</i><ul>'+p.outputs.map(function(a){
      return '<li>'+U.esc(a.t)+(a.u?' <span class="muted">'+U.esc(a.u)+'</span>':'')+'</li>';
    }).join('')+'</ul></div>';
  }
  if((p.minds||[]).length||(p.models||[]).length){
    h+='<div class="dv-block"><i>关联</i><p>';
    (p.minds||[]).forEach(function(id){ var m=(db.mindsets||[]).filter(function(x){return x.uid===id;})[0]; if(m) h+='<span class="tag">'+U.esc(m.name)+'</span> '; });
    (p.models||[]).forEach(function(id){ var m=(db.models||[]).filter(function(x){return x.uid===id;})[0]; if(m) h+='<span class="tag">'+U.esc(m.name)+'</span> '; });
    h+='</p></div>';
  }
  h+='<div class="dv-block"><i>今天的笔记</i>'
    +'<textarea id="dvNote" rows="10" data-uid="'+p.uid+'" placeholder="随便写：想法、卡住的地方、要记的事……">'+U.esc(note)+'</textarea>'
    +'<div class="cap"><button data-act="today.note-save" data-id="'+p.uid+'">保存笔记</button><span class="muted">只存今天的</span></div></div>';
  h+='<div class="cap"><button data-act="proj.detail" data-id="'+p.uid+'">编辑项目</button></div>';
  h+='</section>';
  return h;
}
/* ---------- 今日槽 + 候选 ---------- */
function isInSlots(uid){ return (App.db.daySlots||[]).indexOf(uid)>=0; }
function slotRow(x,cur){
  var isCur=cur&&x.uid===cur.uid;
  return '<div class="candrow'+(isCur?' cur':'')+(x.paused?' paused':'')+'">'
    +'<span class="candname" data-act="today.switch" data-id="'+x.uid+'">'+U.esc(x.name)+'</span>'
    +'<span class="candnext">'+U.esc(P.next(x)||'未设置下一步')+'</span>'
    +(isCur?'<span class="tag">当前</span>':'')
    +'<span class="candops">'
    +(x.paused?'<button data-act="today.resume" data-id="'+x.uid+'">恢复</button>':'')
    +'<button data-act="today.slot-remove" data-id="'+x.uid+'">移出</button></span></div>';
}
function candList(cur){
  var db=App.db;
  var slots=(db.daySlots||[]).map(P.byId).filter(Boolean);
  var cands=(db.active||[]).map(P.byId).filter(function(x){ return x&&!x.archived&&db.daySlots.indexOf(x.uid)<0; });
  var others=db.projects.filter(function(x){
    return !x.archived&&db.active.indexOf(x.uid)<0;
  });
  var h='<aside class="cands">';
  h+='<div class="candhead">今天在跑<span class="muted">'+slots.length+'/'+App.LIMITS.day+'</span></div>';
  h+=slots.length?slots.map(function(x){ return slotRow(x,cur); }).join(''):'<div class="muted" style="padding:6px 8px">空。从下面加入。</div>';
  h+='<div class="candhead">候选<span class="muted">'+cands.length+'/'+App.LIMITS.cand+'</span></div>';
  h+=cands.length?cands.map(function(x){ return slotRow(x,cur); }).join(''):'<div class="muted" style="padding:6px 8px">空</div>';
  h+='<div class="candhead">全部项目<span class="muted">点击加入候选</span></div>';
  h+='<div class="candpick">'+others.slice(0,40).map(function(x){
    return '<button data-act="today.cand-add" data-id="'+x.uid+'">'+U.esc(x.name)+'</button>';
  }).join('')+'</div>';
  h+='<div class="cap"><button data-act="proj.new">+ 新项目</button></div>';
  h+='</aside>';
  return h;
}
function slotBar(){
  var db=App.db, cur=P.current();
  var slots=(db.daySlots||[]).map(P.byId).filter(Boolean);
  if(!slots.length) return '';
  return '<div class="slotbar"><span class="slabel">今天在跑</span>'
    +slots.map(function(x){
      return '<button class="'+(cur&&x.uid===cur.uid?'on':'')+'" data-act="today.switch" data-id="'+x.uid+'">'+U.esc(x.name.slice(0,12))+'</button>';
    }).join('')
    +'<span class="slabel dim">'+slots.length+'/'+App.LIMITS.day+'</span></div>';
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
    +pausedBar()
    +slotBar()
    +'<div class="todaygrid">'
    +'<aside class="tgl-left">'+candList(p)+'</aside>'
    +'<main class="tgl-mid">'
    +'<div class="midtabs"><button class="'+(App.state.midMode!=='detail'?'on':'')+'" data-act="today.mid" data-v="tree">树</button><button class="'+(App.state.midMode==='detail'?'on':'')+'" data-act="today.mid" data-v="detail">详情 / 笔记</button></div>'
    +(App.state.midMode==='detail'
        ? projCard(p)+detailView(p)
        : projCard(p)+ladder(p)+focus(p)+actions(p))
    +'</main>'
    +'<aside class="tgl-right">'
    +todaySide()
    +'</aside>'
    +'</div>'
    +(App.state.fold==='inbox'?inboxPanel():'');
};
V.bind = function(){
  var cap=U.$('capInput');
  if(cap) cap.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['today.cap-add'](); } });
  var plan=U.$('planInput');
  if(plan) plan.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['today.plan-add'](); } });
  var d=U.$('diaryText');
  if(d) d.addEventListener('keydown',function(e){ if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); App.actions['today.diary-save'](); } });
};

/* ---------- 推进 / 跳转 ---------- */
function advanceLeaf(p){
  var path=pathOf(p);
  var leaf=path[path.length-1];
  if((leaf.items||[]).length){ leaf.cur=0; return true; }
  var up=nextSiblingPath(path.slice(0,path.length-1));
  if(up){ up.node.cur=up.idx; return true; }
  return false;
}
App.action('today.mid', function(d){
  App.state.midMode=d.v; App.render();
});
App.action('today.note-save', function(d){
  var el=U.$('dvNote'); if(!el) return;
  App.db.notes=App.db.notes||{};
  App.db.notes[U.todayKey()+':'+(d.id||el.getAttribute('data-uid'))]=el.value;
  App.saveNow(); U.toast('笔记已保存');
});
App.action('today.cand-add', function(d){
  var db=App.db;
  if(!P.byId(d.id)) return;
  var h=(db.active||[]);
  if(h.indexOf(d.id)>=0){ U.toast('已经是候选'); return; }
  var cands=h.map(P.byId).filter(function(x){ return x&&!x.archived&&db.daySlots.indexOf(x.uid)<0; });
  if(cands.length>=App.LIMITS.cand){ U.toast('候选已满 '+App.LIMITS.cand+' 个，先移出一个'); return; }
  h.push(d.id); App.saveNow(); App.render(); U.toast('已加入候选');
});
App.action('today.slot-add', function(d){
  var db=App.db;
  if(!P.byId(d.id)) return;
  if(isInSlots(d.id)){ U.toast('已在今天'); return; }
  if(db.daySlots.length>=App.LIMITS.day){ U.toast('今天最多 '+App.LIMITS.day+' 个项目，先移出一个'); return; }
  db.daySlots.push(d.id);
  if(db.active.indexOf(d.id)<0) db.active.push(d.id);
  App.saveNow(); App.render(); U.toast('已加入今天');
});
App.action('today.slot-remove', function(d){
  var db=App.db;
  db.daySlots=db.daySlots.filter(function(x){ return x!==d.id; });
  if(db.current===d.id) db.current=null;
  App.saveNow(); App.render(); U.toast('已移出今天');
});
App.action('today.switch', function(d){
  if(!P.byId(d.id)) return;
  var cur=P.current();
  if(cur&&cur.uid!==d.id){ cur.paused=true; if(App.db.paused.indexOf(cur.uid)<0) App.db.paused.unshift(cur.uid); }
  App.db.current=d.id;
  var p=P.byId(d.id); if(p) p.paused=false;
  App.db.paused=App.db.paused.filter(function(x){ return x!==d.id; });
  if(App.db.active.indexOf(d.id)<0) App.db.active.push(d.id);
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
  if(p.tree&&p.tree.items){ p.tree.cur=+d.i||0; }
  p.stage=+d.i||0;
  App.saveNow(); App.render();
});

/* ---------- 收件箱 ---------- */
App.action('today.preempt', function(){
  var db=App.db, cur=P.current();
  var cand=db.projects.filter(function(x){ return !x.archived&&(!cur||x.uid!==cur.uid); }).slice(0,20);
  var h='<div class="jumpbox">';
  h+='<div class="jh">先保存现场</div>';
  h+='<div class="muted">当前项目「'+U.esc(cur?cur.name:'无')+'」会暂停，不会丢；回来接着做。</div>';
  h+='<div class="jh">切到哪个更紧急的？</div>';
  h+=cand.length?cand.map(function(x){ return '<button data-act="today.preempt-to" data-id="'+x.uid+'">'+U.esc(x.name)+'</button>'; }).join(''):'<span class="muted">没有别的项目</span>';
  h+='<div class="jh">或者</div>';
  h+='<button data-act="today.inbox">先记下来，不切</button>';
  h+='</div>';
  App.modal.open({title:'被更紧急的事打断',body:h});
});
App.action('today.preempt-to', function(d){
  var db=App.db, cur=P.current();
  if(cur){
    cur.paused=true;
    cur.pausedAt=Date.now();
    if(db.paused.indexOf(cur.uid)<0) db.paused.unshift(cur.uid);
  }
  var p=P.byId(d.id);
  if(!p) return;
  db.current=p.uid;
  p.paused=false;
  db.paused=db.paused.filter(function(x){ return x!==p.uid; });
  if(db.active.indexOf(p.uid)<0) db.active.push(p.uid);
  App.saveNow(); App.modal.close(); App.render(); U.toast('已切到「'+p.name+'」');
});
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
  if(db.active.indexOf(p.uid)<0) db.active.push(p.uid);
  App.saveNow(); App.modal.close(); App.render(); U.toast('回到「'+p.name+'」');
});
App.action('today.jump', function(){
  var db=App.db;
  var plan=(db.plans.day||[]).filter(function(x){ return !x.done; });
  var cand=db.projects.filter(function(p){ return !p.archived&&db.active.indexOf(p.uid)<0; }).slice(0,5);
  var inbox=db.inbox.filter(function(x){ return !x.done; }).slice(0,5);
  var h='<div class="jumpbox"><div class="jh">今天 3 件</div>';
  h+=plan.length?plan.map(function(x,i){ return '<button data-act="today.jump-plan" data-i="'+i+'">'+U.esc(x.t)+'</button>'; }).join(''):'<span class="muted">空</span>';
  h+='<div class="jh">候选项目</div>';
  h+=cand.length?cand.map(function(p){ return '<button data-act="proj.start" data-id="'+p.uid+'">'+U.esc(p.name)+'</button>'; }).join(''):'<span class="muted">空</span>';
  h+='<div class="jh">收件箱</div>';
  h+=inbox.length?inbox.map(function(x){ return '<button data-act="today.inbox-to-next" data-id="'+x.id+'">'+U.esc(x.t)+'</button>'; }).join(''):'<span class="muted">空</span>';
  h+='</div>';
  App.modal.open({title:'跳到',body:h});
});
App.action('today.jump-plan', function(d){
  var x=App.db.plans.day[+d.i];
  if(!x) return;
  var p=P.current();
  if(p){ p.next=x.t; if(p.tree) p.tree.d=x.t; App.saveNow(); }
  App.modal.close(); U.toast('已设为下一步'); App.render();
});
App.action('today.export', function(){
  var p=P.current();
  var plan=(App.db.plans.day||[]).slice(0,3);
  var path=[];
  if(p&&p.tree){ var n=p.tree; while(n){ path.push(n.t); n=(n.items&&n.items.length)?n.items[Math.min(n.cur||0,n.items.length-1)]:null; } }
  var lines=[];
  lines.push('编程我的人生 · 今日卡  '+U.todayKey());
  lines.push('');
  lines.push('现在：'+(path[path.length-1]||'无'));
  lines.push('路径：'+path.join(' > '));
  lines.push('下一步：'+((p&&P.next(p))||'无'));
  lines.push('入口：'+((p&&p.entry)||'无'));
  lines.push('');
  lines.push('今天 3 件：');
  plan.forEach(function(x,i){ lines.push((i+1)+'. ['+(x.done?'x':' ')+'] '+x.t); });
  lines.push('');
  lines.push('随身 5 条：');
  lines.push('1. 我在哪？下一步是什么？卡在哪？');
  lines.push('2. 只做当前下一步的 2 分钟入口');
  lines.push('3. 生活时间合法休息，不欠账');
  lines.push('4. 卡住：起不来/怕做砸/不想做/没电，选一个');
  lines.push('5. 被打断就记下来，回主线');
  var txt=lines.join('\n');
  try{ if(typeof navigator!=='undefined'&&navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt); }catch(e){}
  App.modal.open({title:'今日卡（已复制）',body:'<pre class="cardpre">'+U.esc(txt)+'</pre>'});
});
App.action('today.inbox', function(){
  App.state.fold=(App.state.fold==='inbox')?'':'inbox';
  App.render();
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
  App.db.active.push(p.uid);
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
  if(p.tree){ p.tree.d=it.t; }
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
