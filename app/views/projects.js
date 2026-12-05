(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj;
var V = App.views.projects = {};

function methodsHTML(){
  var g=window.EXEC_GUIDE, rs=window.EXEC_RULES||[], src=(window.MMAP_SOURCES||[]).length;
  var h='<div class="methods"><p class="muted">来源：'+src+' 张导图 · 通用流程 '+(g?g.stages.length:0)+' 步 · 执行要点 '+rs.length+' 条</p>';
  if(g){
    h+='<h4>通用流程</h4>';
    h+=g.stages.map(function(s,i){
      return '<details class="mstep"><summary>'+(i+1)+'. '+U.esc(s.t)+' <span>'+U.esc(s.when||'')+'</span></summary><div class="mbody">'
        +(s.d?'<p>'+U.esc(s.d)+'</p>':'')
        +'<ul>'+(s.do||[]).map(function(x){return '<li>'+U.esc(x)+'</li>';}).join('')+'</ul>'
        +(s.out?'<p class="muted">产出：'+U.esc(s.out)+'</p>':'')
        +(s.broken?'<p class="muted">被打断：'+U.esc(s.broken)+'</p>':'')
        +(s.refs&&s.refs.length?'<p class="muted">来源：'+U.esc(s.refs.join(' '))+'</p>':'')
        +'</div></details>';
    }).join('');
  }
  if(rs.length){
    h+='<h4>执行要点</h4>';
    var groups={};
    rs.forEach(function(r){ (groups[r.kind]=groups[r.kind]||[]).push(r); });
    Object.keys(groups).forEach(function(k){
      h+='<div class="mkind">'+U.esc(k)+'</div>';
      h+=groups[k].map(function(r){
        return '<details class="mstep"><summary>'+U.esc(r.t)+'</summary><div class="mbody">'
          +(r.d?'<p>'+U.esc(r.d)+'</p>':'')
          +(Array.isArray(r.steps)&&r.steps.length?'<ol>'+r.steps.map(function(x){return '<li>'+U.esc(x)+'</li>';}).join('')+'</ol>':'')
          +(r.refs&&r.refs.length?'<p class="muted">来源：'+U.esc(r.refs.join(' '))+'</p>':'')
          +'</div></details>';
      }).join('');
    });
  }
  h+='</div>';
  return h;
}
function row(p){
  var pr=P.progress(p);
  var st=App.slots.stateOf(p);
  var btns='<button data-act="proj.start" data-id="'+p.uid+'">开始</button>'
    +'<button data-act="proj.detail" data-id="'+p.uid+'">详情</button>'
    +'<button data-act="proj.sheets" data-id="'+p.uid+'">表格'+((p.sheets&&p.sheets.length)?' '+p.sheets.length:'')+'</button>';
  if(App.state.projTab==='all'&&!App.state.projQ){
    btns+='<button data-act="proj.del" data-id="'+p.uid+'">删</button>';
  }
  if(st!=='current') btns+='<button data-act="proj.setcur" data-id="'+p.uid+'">设为当前</button>';
  if(st==='current') btns+='<span class="tag">当前</span>';
  if(st==='day') btns+='<span class="tag">今日</span><button data-act="proj.slot-del" data-id="'+p.uid+'">移出</button>';
  if(st==='cand') btns+='<span class="tag">候选</span><button data-act="proj.slot-add" data-id="'+p.uid+'">加入今日</button>';
  if(st==='none') btns+='<button data-act="proj.slot-add" data-id="'+p.uid+'">加入今日</button><button data-act="proj.cand-add" data-id="'+p.uid+'">加入候选</button>';
  if(st==='cand') btns+='<button data-act="proj.cand-del" data-id="'+p.uid+'">移出候选</button>';
  if(st==='day') btns+='';
  if(p.archived) btns+='<button data-act="proj.unarchive" data-id="'+p.uid+'">恢复</button>';
  else btns+='<button data-act="proj.archive" data-id="'+p.uid+'">归档</button>';
  return '<div class="prow'+(st==='current'?' cur':'')+'" data-uid="'+p.uid+'">'
    +'<div class="pmain">'
    +'<div class="pname">'+U.esc(p.name)+' <span class="tag">'+U.esc(p.cat||'未分类')+'</span></div>'
    +'<div class="pnext">'+U.esc(P.next(p)||'未设置下一步')+'</div>'
    +((p.subs||[]).length?'<div class="psubs">子项目：'+p.subs.map(function(uid){ var s=P.byId(uid); return s?'<span class="tag taglink" data-act="proj.open" data-id="'+s.uid+'">'+U.esc(s.name)+'</span>':''; }).join(' ')+'</div>':'')
    +((function(){ var ps=(App.db.projects||[]).filter(function(x){ return !x.archived&&x.uid!==p.uid&&(x.subs||[]).indexOf(p.uid)>=0; }); return ps.length?'<div class="psubs">属于：'+ps.map(function(x){ return '<span class="tag taglink" data-act="proj.open" data-id="'+x.uid+'">'+U.esc(x.name)+'</span>'; }).join(' ')+'</div>':''; })())
    +'<div class="pdate">'+((p.dateStart||p.dateEnd)?U.esc(p.dateStart||'—')+' 至 '+U.esc(p.dateEnd||'—'):'长期项目')+'</div>'
    +'<div class="meta">'+pr.done+'/'+pr.total+' 步 · 心态 '+(p.minds||[]).length+' · 思维 '+(p.models||[]).length+(p.entry?' · 入口：'+U.esc(p.entry):'')+'</div>'
    +'</div>'
    +'<div class="pbtns">'+btns+'</div></div>';
}
/* 各页签里的项目：全部(未搜索) / 搜索命中 / 今日在跑 / 候选 / 当前 */
function itemsIn(tab, q){
  var db=App.db;
  if(tab==='all'){
    if(q) return db.projects.filter(function(p){
      return ((p.name||'')+' '+(p.cat||'')+' '+(p.next||'')+' '+(p.why||'')).toLowerCase().indexOf(q)>=0;
    }).slice(0,120);
    return db.projects.slice(0,120);
  }
  if(tab==='day') return App.slots.day().map(P.byId).filter(Boolean);
  if(tab==='cand') return App.slots.cands().map(P.byId).filter(Boolean);
  var cur=P.current();
  return cur?[cur]:[];
}
/* 显式的 sort 数组：拖动后按它排列（新项目、其它改动都不会让顺序跑掉） */
function sortedByOrder(arr, order){
  if(!order||!order.length) return arr;
  var pos={}; order.forEach(function(id,i){ pos[id]=i; });
  var has=arr.filter(function(x){ return pos[x.uid]!==undefined; });
  var rest=arr.filter(function(x){ return pos[x.uid]===undefined; });
  has.sort(function(a,b){ return pos[a.uid]-pos[b.uid]; });
  return has.concat(rest);
}
function zoneHTML(arr, zone, order){
  return '<div class="plist-zone" data-zone="'+zone+'">'+sortedByOrder(arr,order).map(row).join('')+'</div>';
}
function list(){
  var tab=App.state.projTab, q=(App.state.projQ||'').toLowerCase();
  var arr=itemsIn(tab,q);
  // 「全部」且没搜索：分「项目」与「已归档」两段，各自可拖动
  if(tab==='all'&&!q){
    var act=arr.filter(function(p){ return !p.archived; }), arc=arr.filter(function(p){ return p.archived; });
    var h='<p class="muted prow-hint">按住项目不放，再拖动即可调整顺序</p>';
    h+=act.length?zoneHTML(act,'all',App.db.projOrder):'<div class="muted">这里还没有项目</div>';
    if(arc.length) h+='<div class="pzonehead">已归档 <span class="muted">'+arc.length+' 个 · 也能按住拖动</span></div>'+zoneHTML(arc,'arch',App.db.archOrder);
    return h;
  }
  if(!arr.length) return '<div class="muted">这个页签是空的</div>';
  if(tab==='day'&&!q) return zoneHTML(arr,'day',App.db.daySlots);
  if(tab==='cand'&&!q) return zoneHTML(arr,'cand',App.db.cands);
  return arr.map(row).join('');
}
V.render = function(){
  var tab=App.state.projTab;
  var st=App.slots;
  var nCur=P.current()?1:0;
  var cur=(tab==='current'||tab==='day'||tab==='cand'||tab==='all')?tab:'current';
  return '<div class="pagehead"><h2>项目</h2><button class="ghost" data-act="proj.methods">通用方法</button><button class="ghost" data-act="proj.skeleton">通用骨架</button><button class="ghost" data-act="proj.new">+ 新项目</button></div>'
    +'<div class="slotstat">今天在跑 '+st.day().length+'/'+App.LIMITS.day+' · 候选 '+st.cands().length+'/'+App.LIMITS.cand+'</div>'
    +'<div class="tabs">'
    +'<button class="'+(cur==='current'?'on':'')+'" data-act="proj.tab" data-v="current">当前 '+nCur+'</button>'
    +'<button class="'+(cur==='day'?'on':'')+'" data-act="proj.tab" data-v="day">今日在跑 '+st.day().length+'/'+App.LIMITS.day+'</button>'
    +'<button class="'+(cur==='cand'?'on':'')+'" data-act="proj.tab" data-v="cand">候选 '+st.cands().length+'/'+App.LIMITS.cand+'</button>'
    +'<button class="'+(cur==='all'?'on':'')+'" data-act="proj.tab" data-v="all">全部 '+App.db.projects.length+'</button>'
    +'</div>'
    +(cur==='all'?'<div class="search"><input id="projq" placeholder="搜项目名 / 分类 / 下一步" value="'+U.esc(App.state.projQ)+'"></div>':'')
    +'<div class="plist" id="plist">'+list()+'</div>';
};
V.bind = function(){
  var q=U.$('projq');
  if(q) q.addEventListener('input',function(){
    App.state.projQ=q.value;
    var el=U.$('plist'); if(el) el.innerHTML=list();
    bindDrag(el);   // 搜索框内容一变，列表会整块重建，拖动必须重新绑定
  });
  bindDrag(U.$('plist'));
};

/* 长按拖动排序：当前 / 今日在跑 / 候选 / 全部 / 已归档 都支持
   落点是项目行时插到它前面，落点是空白处时追加到末尾 */
function moveIn(arr, uid, afterUid){
  var a=(arr||[]).slice();
  var i=a.indexOf(uid); if(i>=0) a.splice(i,1);
  var z=a.indexOf(afterUid);
  a.splice(z<0?a.length:z,0,uid);
  return a;
}
function dropHandler(row, zone, after){
  var uid=row.getAttribute('data-uid');
  var afterUid=after?after.getAttribute('data-uid'):null;
  var db=App.db, tab=App.state.projTab, p=P.byId(uid);
  if(!p) return;
  if(zone==='day'){
    // 在「今日在跑」里拖动 = 调整今日槽顺序
    var day=(App.db.daySlots||[]).filter(function(x){ return x!==uid; });
    var z=day.indexOf(afterUid);
    day.splice(z<0?day.length:z,0,uid);
    if(day.length>App.LIMITS.day) day=day.slice(0,App.LIMITS.day);
    App.db.daySlots=day;
  }else if(zone==='cand'){
    var cand=(App.db.cands||[]).filter(function(x){ return x!==uid; });
    var z2=cand.indexOf(afterUid);
    cand.splice(z2<0?cand.length:z2,0,uid);
    if(cand.length>App.LIMITS.cand) cand=cand.slice(0,App.LIMITS.cand);
    App.db.cands=cand;
  }else if(zone==='arch'){
    if(!p.archived) return;
    db.archOrder=moveIn(db.archOrder||[], uid, afterUid);
    if(tab==='all'){ App.saveNow(); App.render(); }
    return;
  }else if(zone==='all'||tab==='all'){
    if(p.archived) return;
    db.projOrder=moveIn(db.projOrder||[], uid, afterUid);
  }else return;
  App.saveNow();
  renderPlist();   // 只重画列表，整页重画会把拖动绑定也冲掉
}
/* 只重画项目列表区（页签、搜索框保持不动，拖动绑定不丢） */
function renderPlist(){
  var el=U.$('plist');
  if(!el){ App.render(); return; }
  el.innerHTML=list();
  bindDrag(el);
}
function bindDrag(host){
  if(!host) return;
  U.longDrag(host,{
    rowSel:'.prow',
    zoneSel:'.plist-zone',
    zoneAttr:'data-zone',
    onDrop:dropHandler
  });
}

function edit(id){
  var p=id?P.byId(id):null;
  var vals=p||{name:'',cat:'',why:'',entry:'',next:'',done:'',acts:[],minds:[]};
  App.form.open(id?'编辑项目':'新项目',[
    {k:'name',label:'名称'},
    {k:'cat',label:'分类'},
    {k:'dateStart',label:'开始日期',type:'date'},
    {k:'dateEnd',label:'结束日期',type:'date'},
    {k:'why',label:'为什么做（一句话）',type:'area',rows:2},
    {k:'entry',label:'入口动作（≤2 分钟）'},
    {k:'done',label:'完成标准'},
    {k:'acts',label:'步骤（一行一个）',type:'area',rows:4},
    {k:'tree',label:'流程（思维导图）',type:'mmtree'},
    {k:'assets',label:'素材（收集的输入，一行一个：标题 | 链接）',type:'area',rows:3},
    {k:'outputs',label:'产出（要交的东西，一行一个：名称 | 完成标准）',type:'area',rows:3},
    {k:'cards',label:'这个项目用哪几张场景卡（可多选）',type:'checks',opts:App.db.methods.filter(function(x){return x.kind==='scene';}).map(function(x){ return {v:x.uid,label:(x.if||'').slice(0,26)}; })},
    {k:'minds',label:'关联心态（可多选）',type:'checks',opts:App.db.mindsets.map(function(m){ return {v:m.uid,label:m.name}; })},
    {k:'models',label:'关联思维（可多选）',type:'checks',opts:App.db.models.map(function(m){ return {v:m.uid,label:m.name}; })},
    {k:'subs',label:'子项目（可多选）',type:'checks',opts:App.db.projects.filter(function(x){ return !x.archived&&x.uid!==id; }).map(function(x){ return {v:x.uid,label:x.name}; })}
  ],{
    name:vals.name,cat:vals.cat,dateStart:vals.dateStart||'',dateEnd:vals.dateEnd||'',why:vals.why,entry:vals.entry,done:vals.done,
    acts:(vals.acts||[]).map(function(a){ return a.t; }).join('\n'),
    tree:App.mmp?App.mmp.cur(vals):(vals.tree||(vals.tree0||{t:'',d:'',cur:0,items:[]})),
    minds:vals.minds||[], models:vals.models||[], cards:vals.cards||[], subs:vals.subs||[],
    assets:(vals.assets||[]).map(function(a){ return a.t+(a.u?' | '+a.u:''); }).join('\n'),
    outputs:(vals.outputs||[]).map(function(a){ return a.t+(a.u?' | '+a.u:''); }).join('\n')
  },function(o){
    var p2=id?P.byId(id):null;
    if(!p2){
      p2={uid:U.uid('p'),name:'',cat:'',why:'',entry:'',next:'',done:'',acts:[],minds:[],archived:false,stages:[],tree:null,maps:[],mmId:'',refs:[],src:'手动创建'};
      App.db.projects.push(p2);
    }
    p2.name=o.name.trim()||'未命名项目';
    p2.dateStart=(o.dateStart||'').trim();
    p2.dateEnd=(o.dateEnd||'').trim();
    p2.cat=o.cat.trim();
    p2.why=o.why.trim();
    p2.entry=o.entry.trim();
    p2.done=o.done.trim();
    var old={}; (p2.acts||[]).forEach(function(a){ old[a.t]=a.done; });
    p2.acts=o.acts.split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(t){ return {t:t,done:!!old[t]}; });
    var tree=o.tree||{t:'',d:'',cur:0,items:[]};
    tree.t=tree.t||p2.name;
    tree.items=(tree.items||[]).map(function(x){ return x; });
    tree.cur=Math.min(tree.cur||0,Math.max(0,tree.items.length-1));
    /* 多导图：只更新「当前那张」，其余导图原样保留（老数据通过 App.mmp.list 自动补齐） */
    var maps=App.mmp?App.mmp.list(p2):[];
    var curMap=maps.filter(function(m){ return m.uid===p2.mmId; })[0]||maps[0];
    if(curMap){
      if(!tree.uid) tree.uid=curMap.uid;
      App.mmp.set(p2,tree);
    }else{ p2.tree=tree; }
    p2.tree=App.mmp?App.mmp.cur(p2):p2.tree;
    p2.stages=(p2.tree.items||[]).map(function(x){ return {t:x.t,d:x.d}; });
    p2.stage=p2.tree.cur;
    p2.minds=o.minds||[];
    p2.cards=o.cards||[];
    p2.assets=(o.assets||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(line){ var at=line.indexOf('|'); return at<0?{t:line,u:''}:{t:line.slice(0,at).trim(),u:line.slice(at+1).trim()}; });
    p2.outputs=(o.outputs||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(line){ var at=line.indexOf('|'); return at<0?{t:line,u:''}:{t:line.slice(0,at).trim(),u:line.slice(at+1).trim()}; });
    p2.models=o.models||[];
    p2.subs=(o.subs||[]).filter(function(id2){ return id2!==p2.uid; });
    // 新项目自动进候选；满了只提示，仍留在全部项目
    if(!id){
      var cr=App.slots.addCand(p2.uid);
      if(!cr.ok){ U.toast('候选项目已满，请先剔除一个候选项目，本项目已放入全部项目列表'); }
      else U.toast('已创建并加入候选');
    }
    if(!App.db.current) App.db.current=p2.uid;
    if(!p2.archived&&App.db.active.indexOf(p2.uid)<0) App.db.active.push(p2.uid);
    if(App.sheets){ App.sheets.pull(p2); App.sheets.of(p2); }
    App.saveNow(); App.render(); U.toast('已保存');
  });
}

App.action('proj.slot-add', function(d){
  var r=App.slots.addDay(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('proj.slot-del', function(d){
  var r=App.slots.removeDay(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('proj.cand-add', function(d){
  var r=App.slots.addCand(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('proj.cand-del', function(d){
  var r=App.slots.removeCand(d.id);
  U.toast(r.msg);
  App.render();
});
App.action('proj.open', function(d){
  var p=P.byId(d.id);
  if(!p){ U.toast('项目不存在'); return; }
  var db=App.db;
  // 尝试进今日槽，满了不强求；无论如何都切到该项目
  if(db.daySlots.indexOf(d.id)<0 && db.daySlots.length<App.LIMITS.day){ db.daySlots.push(d.id); }
  db.cands=(db.cands||[]).filter(function(x){ return x!==d.id; });
  db.current=d.id;
  App.saveNow();
  U.toast('已切到：'+(p.name||'项目'));
  App.go('today');
  setTimeout(function(){ App.render(); },30);
});
App.action('proj.tab', function(d){ App.state.projTab=d.v; App.render(); });
App.action('proj.new', function(){ edit(); });
App.action('proj.detail', function(d){ edit(d.id); });
/* 表格弹层：弹层里点了增删行/列、筛选之后，弹层内容会自己刷新 */
function refreshSheetHost(){
  var host=document.querySelector('.sheets-modal[id="stModalHost"], .sheets-modal');
  if(!host||!App.modal.isOpen) return false;
  var mbody=document.getElementById('mbody');
  if(!mbody||!mbody.contains(host)) return false;
  var p=App.proj.current&&App.proj.current();
  var pid=(App.state&&App.state.sheetPid)||(p&&p.uid);
  var proj=null;
  (App.db.projects||[]).forEach(function(x){ if(!proj&&x.uid===pid) proj=x; });
  if(!proj) return false;
  App.sheets.pull(proj);
  App.saveNow();
  host.innerHTML=App.sheets.listHTML(proj);
  return true;
}
App._refreshSheetHost=refreshSheetHost;
/* 表格编辑弹层：大屏用，今日页详情里也能直接改 */
App.action('proj.sheets', function(d){
  var p=P.byId(d.id);
  if(!p){ U.toast('项目不存在'); return; }
  App.sheets.of(p);
  App.state=App.state||{}; App.state.sheetPid=p.uid;
  App.modal.open({
    title:'表格 · '+p.name,
    saveText:'完成',
    body:'<div class="sheets-modal" id="stModalHost">'+App.sheets.listHTML(p)+'</div>',
    onSave:function(){ App.sheets.pull(p); App.saveNow(); App.state.sheetPid=null; App.render(); }
  });
});
App.action('proj.setcur', function(d){
  var r=App.slots.setCurrent(d.id);
  U.toast(r.msg||(r.ok?'ok':'失败'));
  App.render();
});
App.action('proj.start', function(d){
  if(!P.byId(d.id)) return;
  App.slots.setCurrent(d.id);
  App.go('today');
});
App.action('proj.archive', function(d){
  var p=P.byId(d.id); if(!p) return;
  p.archived=true;
  App.slots.removeDay(d.id); App.slots.removeCand(d.id);
  if(App.db.current===d.id) App.db.current=null;
  App.saveNow(); App.render();
});
App.action('proj.unarchive', function(d){
  var p=P.byId(d.id); if(!p) return;
  p.archived=false;
  if(App.db.active.indexOf(d.id)<0) App.db.active.push(d.id);
  // 恢复到「全部」列表末尾，别插到归档区前面
  App.db.projOrder=(App.db.projOrder||[]).filter(function(x){ return x!==d.id; }).concat(d.id);
  App.db.archOrder=(App.db.archOrder||[]).filter(function(x){ return x!==d.id; });
  App.saveNow(); App.render();
});
App.action('proj.del', function(d){
  var p=P.byId(d.id); if(!p) return;
  if(!confirm('删除「'+p.name+'」？无法恢复。')) return;
  App.db.projects=App.db.projects.filter(function(x){ return x.uid!==d.id; });
  App.db.active=App.db.active.filter(function(x){ return x!==d.id; });
  if(App.db.current===d.id) App.db.current=null;
  App.saveNow(); App.render();
});
App.action('proj.methods', function(){
  App.modal.open({title:'通用执行方法',body:methodsHTML()});
});
App.action('proj.skeleton', function(){
  var G=window.EXEC_GUIDE;
  var stages=(G?G.stages:[]).map(function(st){
    var d=[];
    if(st.when) d.push('时间：'+st.when);
    if(st.do&&st.do.length) d.push(st.do.join('；'));
    if(st.out) d.push('产出：'+st.out);
    if(st.broken) d.push('被打断：'+st.broken);
    return {t:st.t,d:d.join(' / ')};
  });
  var p={
    uid:U.uid('p'), name:'新项目（通用流程）', cat:'', why:'按通用流程走；先填目标与约束。',
    entry:'', next:'', done:'',
    stages:stages, acts:[], minds:[], models:[], archived:false, stage:0
  };
  App.db.projects.push(p);
  if(!App.db.current) App.db.current=p.uid;
  if(App.db.active.indexOf(p.uid)<0) App.db.active.push(p.uid);
  App.saveNow(); App.render();
  edit(p.uid);
});
})();
