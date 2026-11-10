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
  return '<div class="prow'+(App.db.current===p.uid?' cur':'')+'">'
    +'<div class="pmain">'
    +'<div class="pname">'+U.esc(p.name)+' <span class="tag">'+U.esc(p.cat||'未分类')+'</span></div>'
    +'<div class="pnext">'+U.esc(P.next(p)||'未设置下一步')+'</div>'
    +'<div class="meta">'+pr.done+'/'+pr.total+' 步 · 心态 '+(p.minds||[]).length+' · 思维 '+(p.models||[]).length+(p.entry?' · 入口：'+U.esc(p.entry):'')+'</div>'
    +'</div>'
    +'<div class="pbtns">'
    +'<button data-act="proj.start" data-id="'+p.uid+'">开始</button>'
    +'<button data-act="proj.detail" data-id="'+p.uid+'">详情</button>'
    +(App.state.projTab==='all'&&!App.state.projQ?'<button data-act="proj.up" data-id="'+p.uid+'">↑</button><button data-act="proj.down" data-id="'+p.uid+'">↓</button>':'')
    +(App.state.projTab==='all'&&!App.state.projQ?'<button data-act="proj.del" data-id="'+p.uid+'">删</button>':'')
    +(App.db.current===p.uid?'<span class="tag">当前</span>':'<button data-act="proj.setcur" data-id="'+p.uid+'">设为当前</button>')
    +((App.db.daySlots||[]).indexOf(p.uid)>=0
        ? '<span class="tag">今日</span><button data-act="proj.slot-del" data-id="'+p.uid+'">移出</button>'
        : '<button data-act="proj.slot-add" data-id="'+p.uid+'">今日</button>')
    +((App.db.active||[]).indexOf(p.uid)>=0
        ? ((App.db.daySlots||[]).indexOf(p.uid)>=0?'':'<span class="tag">候选</span><button data-act="proj.cand-del" data-id="'+p.uid+'">移出候选</button>')
        : '<button data-act="proj.cand-add" data-id="'+p.uid+'">候选</button>')
    +(p.archived?'<button data-act="proj.unarchive" data-id="'+p.uid+'">恢复</button>':'<button data-act="proj.archive" data-id="'+p.uid+'">归档</button>')
    +'</div></div>';
}
function list(){
  var db=App.db, tab=App.state.projTab, arr;
  if(tab==='all'){
    var q=(App.state.projQ||'').toLowerCase();
    arr=db.projects.filter(function(p){
      if(!q) return true;
      return ((p.name||'')+' '+(p.cat||'')+' '+(p.next||'')+' '+(p.why||'')).toLowerCase().indexOf(q)>=0;
    }).slice(0,120);
  }else if(tab==='cand'){
    arr=db.projects.filter(function(p){ return !p.archived&&p.uid!==db.current; }).slice(0,6);
  }else{
    var cur=P.current();
    arr=cur?[cur]:[];
    if(!arr.length) arr=db.projects.filter(function(p){ return !p.archived; }).slice(0,4);
  }
  return arr.length?arr.map(row).join(''):'<div class="muted">这里还没有项目</div>';
}
V.render = function(){
  var tab=App.state.projTab;
  return '<div class="pagehead"><h2>项目</h2><button class="ghost" data-act="proj.methods">通用方法</button><button class="ghost" data-act="proj.skeleton">通用骨架</button><button class="ghost" data-act="proj.new">+ 新项目</button></div>'
    +'<div class="slotstat">今日 '+((App.db.daySlots||[]).length)+'/'+App.LIMITS.day+' · 候选 '+(((App.db.active||[]).length)-((App.db.daySlots||[]).filter(function(id){return App.db.active.indexOf(id)>=0;}).length))+'/'+App.LIMITS.cand+'</div>'
    +'<div class="tabs">'
    +'<button class="'+(tab==='current'?'on':'')+'" data-act="proj.tab" data-v="current">当前</button>'
    +'<button class="'+(tab==='cand'?'on':'')+'" data-act="proj.tab" data-v="cand">候选</button>'
    +'<button class="'+(tab==='all'?'on':'')+'" data-act="proj.tab" data-v="all">全部 '+App.db.projects.length+'</button>'
    +'</div>'
    +(tab==='all'?'<div class="search"><input id="projq" placeholder="搜项目名 / 分类 / 下一步" value="'+U.esc(App.state.projQ)+'"></div>':'')
    +'<div class="plist" id="plist">'+list()+'</div>';
};
V.bind = function(){
  var q=U.$('projq');
  if(q) q.addEventListener('input',function(){
    App.state.projQ=q.value;
    var el=U.$('plist'); if(el) el.innerHTML=list();
  });
};

function edit(id){
  var p=id?P.byId(id):null;
  var vals=p||{name:'',cat:'',why:'',entry:'',next:'',done:'',acts:[],minds:[]};
  App.form.open(id?'编辑项目':'新项目',[
    {k:'name',label:'名称'},
    {k:'cat',label:'分类'},
    {k:'why',label:'为什么做（一句话）',type:'area',rows:2},
    {k:'entry',label:'入口动作（≤2 分钟）'},
    {k:'next',label:'下一步（一句话）'},
    {k:'done',label:'完成标准'},
    {k:'acts',label:'步骤（一行一个）',type:'area',rows:4},
    {k:'tree',label:'层级（可嵌套：阶段 → 要点）',type:'tree'},
    {k:'assets',label:'素材（收集的输入，一行一个：标题 | 链接）',type:'area',rows:3},
    {k:'outputs',label:'产出（要交的东西，一行一个：名称 | 完成标准）',type:'area',rows:3},
    {k:'cards',label:'这个项目用哪几张场景卡（可多选）',type:'checks',opts:App.db.methods.filter(function(x){return x.kind==='scene';}).map(function(x){ return {v:x.uid,label:(x.if||'').slice(0,26)}; })},
    {k:'minds',label:'关联心态（可多选）',type:'checks',opts:App.db.mindsets.map(function(m){ return {v:m.uid,label:m.name}; })},
    {k:'models',label:'关联思维（可多选）',type:'checks',opts:App.db.models.map(function(m){ return {v:m.uid,label:m.name}; })}
  ],{
    name:vals.name,cat:vals.cat,why:vals.why,entry:vals.entry,next:vals.next,done:vals.done,
    acts:(vals.acts||[]).map(function(a){ return a.t; }).join('\n'),
    tree:vals.tree||(vals.tree0||{t:'',d:'',cur:0,items:[]}),
    minds:vals.minds||[], models:vals.models||[], cards:vals.cards||[],
    assets:(vals.assets||[]).map(function(a){ return a.t+(a.u?' | '+a.u:''); }).join('\n'),
    outputs:(vals.outputs||[]).map(function(a){ return a.t+(a.u?' | '+a.u:''); }).join('\n')
  },function(o){
    var p2=id?P.byId(id):null;
    if(!p2){
      p2={uid:U.uid('p'),name:'',cat:'',why:'',entry:'',next:'',done:'',acts:[],minds:[],archived:false,stages:[],tree:null,refs:[],src:'手动创建'};
      App.db.projects.push(p2);
    }
    p2.name=o.name.trim()||'未命名项目';
    p2.cat=o.cat.trim();
    p2.why=o.why.trim();
    p2.entry=o.entry.trim();
    p2.next=o.next.trim();
    p2.done=o.done.trim();
    var old={}; (p2.acts||[]).forEach(function(a){ old[a.t]=a.done; });
    p2.acts=o.acts.split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(t){ return {t:t,done:!!old[t]}; });
    var tree=o.tree||{t:'',d:'',cur:0,items:[]};
    tree.t=tree.t||p2.name;
    tree.items=(tree.items||[]).map(function(x){ return x; });
    tree.cur=Math.min(tree.cur||0,Math.max(0,tree.items.length-1));
    p2.tree=tree;
    p2.stages=tree.items.map(function(x){ return {t:x.t,d:x.d}; });
    p2.stage=tree.cur;
    p2.minds=o.minds||[];
    p2.cards=o.cards||[];
    p2.assets=(o.assets||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(line){ var at=line.indexOf('|'); return at<0?{t:line,u:''}:{t:line.slice(0,at).trim(),u:line.slice(at+1).trim()}; });
    p2.outputs=(o.outputs||'').split('\n').map(function(s){ return s.trim(); }).filter(Boolean).map(function(line){ var at=line.indexOf('|'); return at<0?{t:line,u:''}:{t:line.slice(0,at).trim(),u:line.slice(at+1).trim()}; });
    p2.models=o.models||[];
    if(!App.db.current) App.db.current=p2.uid;
    if(!p2.archived&&App.db.active.indexOf(p2.uid)<0) App.db.active.push(p2.uid);
    App.saveNow(); App.render(); U.toast('已保存');
  });
}

App.action('proj.slot-add', function(d){
  var db=App.db;
  if(!P.byId(d.id)) return;
  if(db.daySlots.indexOf(d.id)>=0){ U.toast('已在今天'); return; }
  if(db.daySlots.length>=App.LIMITS.day){ U.toast('今天最多 '+App.LIMITS.day+' 个项目，先移出一个'); return; }
  db.daySlots.push(d.id);
  if(db.active.indexOf(d.id)<0) db.active.push(d.id);
  App.saveNow(); App.render(); U.toast('已加入今天');
});
App.action('proj.slot-del', function(d){
  var db=App.db;
  db.daySlots=db.daySlots.filter(function(x){ return x!==d.id; });
  if(db.current===d.id) db.current=null;
  App.saveNow(); App.render(); U.toast('已移出今天');
});
App.action('proj.cand-add', function(d){
  var db=App.db;
  if(!P.byId(d.id)) return;
  if(db.active.indexOf(d.id)>=0){ U.toast('已是候选'); return; }
  var cands=db.active.filter(function(id){ return db.daySlots.indexOf(id)<0; });
  if(cands.length>=App.LIMITS.cand){ U.toast('候选已满 '+App.LIMITS.cand+' 个，先移出一个'); return; }
  db.active.push(d.id);
  App.saveNow(); App.render(); U.toast('已加入候选');
});
App.action('proj.cand-del', function(d){
  var db=App.db;
  db.active=db.active.filter(function(x){ return x!==d.id; });
  App.saveNow(); App.render(); U.toast('已移出候选');
});
App.action('proj.tab', function(d){ App.state.projTab=d.v; App.render(); });
App.action('proj.new', function(){ edit(); });
App.action('proj.detail', function(d){ edit(d.id); });
App.action('proj.setcur', function(d){
  if(!P.byId(d.id)) return;
  App.db.current=d.id;
  if(App.db.active.indexOf(d.id)<0) App.db.active.push(d.id);
  App.saveNow(); App.render(); U.toast('已设为当前');
});
App.action('proj.start', function(d){
  if(!P.byId(d.id)) return;
  App.db.current=d.id;
  if(App.db.active.indexOf(d.id)<0) App.db.active.push(d.id);
  App.saveNow(); App.go('today');
});
App.action('proj.archive', function(d){
  var p=P.byId(d.id); if(!p) return;
  p.archived=true;
  App.db.active=App.db.active.filter(function(x){ return x!==d.id; });
  if(App.db.current===d.id) App.db.current=null;
  App.saveNow(); App.render();
});
App.action('proj.unarchive', function(d){
  var p=P.byId(d.id); if(!p) return;
  p.archived=false;
  if(App.db.active.indexOf(d.id)<0) App.db.active.push(d.id);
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
function move(id,dir){
  var arr=App.db.projects, i=-1;
  arr.forEach(function(p,k){ if(p.uid===id) i=k; });
  if(i<0) return;
  var j=i+dir;
  if(j<0||j>=arr.length) return;
  var t=arr[i]; arr[i]=arr[j]; arr[j]=t;
  App.saveNow(); App.render();
}
App.action('proj.up', function(d){ move(d.id,-1); });
App.action('proj.down', function(d){ move(d.id,1); });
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
