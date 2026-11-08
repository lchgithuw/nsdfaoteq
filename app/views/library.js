(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj;
var V = App.views.library = {};

function hit(s,q){ return String(s||'').toLowerCase().indexOf(q)>=0; }
function current(){ return P.current(); }

function listNow(){
  var db=App.db, tab=App.state.libTab;
  if(tab==='mind') return {arr:db.mindsets,kind:'mind'};
  if(tab==='model') return {arr:db.models,kind:'model'};
  if(tab==='move') return {arr:db.methods.filter(function(x){ return x.kind==='move'; }),kind:'move'};
  return {arr:db.methods.filter(function(x){ return x.kind==='scene'; }),kind:'scene'};
}
function typeName(kind){
  return kind==='scene'?'场景卡':kind==='move'?'原子动作':kind==='mind'?'心态':'思维';
}
function moveName(id){
  var m=App.db.methods.filter(function(x){ return x.uid===id&&x.kind==='move'; })[0];
  return m?m.name:'';
}
function moveOpts(){
  return App.db.methods.filter(function(x){ return x.kind==='move'; }).map(function(m){ return {v:m.uid,label:(m.mode||'')+'·'+m.name}; });
}
function modes(){ return ['说','做','想','发散','应变']; }

function rows(){
  var db=App.db, tab=App.state.libTab;
  var q=(App.state.libQ||'').toLowerCase();
  var manage=App.state.libManage;
  var L=listNow(), kind=L.kind, arr=L.arr;
  if(kind==='move'&&App.state.moveMode) arr=arr.filter(function(x){ return (x.mode||'说')===App.state.moveMode; });
  if(App.state.libCat) arr=arr.filter(function(x){ return (x.cat||'未分类')===App.state.libCat; });
  arr=arr.filter(function(x){
    if(!q) return true;
    if(kind==='scene'||kind==='move') return hit(x.if,q)||hit(x.then,q)||hit(x.cat,q)||hit(x.name,q);
    if(kind==='mind') return hit(x.name,q)||hit(x.one,q)||hit(x.how,q);
    return hit(x.name,q)||hit(x.one,q)||hit(x.use,q);
  });
  if(!manage) arr=arr.slice(0,8);

  return arr.map(function(x){
    var open=App.state.libExpand===x.uid;
    var title,sub,detail='';
    if(kind==='scene'){
      title='触发：'+U.esc(x.if);
      sub='→ '+U.esc(x.then);
      if(open){
        var names=(x.moves||[]).map(moveName).filter(Boolean);
        detail='<div class="ldetail">'
          +'<div class="muted">用到的原子动作：'+(names.length?U.esc(names.join(' + ')):'未关联')+'</div>'
          +(x.proj?'<div class="muted">只对项目：'+U.esc((App.proj.byId(x.proj)||{}).name||'?')+'</div>':'')
          +(x.dont?'<div class="muted">不做：'+U.esc(x.dont)+'</div>':'')
          +(x.close?'<div class="muted">收尾：'+U.esc(x.close)+'</div>':'')
          +'</div>';
      }
    }else if(kind==='move'){
      title=U.esc(x.name||'');
      sub='什么时候用：'+U.esc(x.if||'—');
      if(open) detail='<div class="ldetail"><div class="muted">'+U.esc(x.then||'')+'</div></div>';
    }else if(kind==='mind'){
      title=U.esc(x.name);
      sub=U.esc(x.one);
      if(open) detail='<div class="ldetail">'
        +(x.raw?'<div class="muted">原句：'+U.esc(x.raw)+'</div>':'')
        +(x.how?'<div class="muted">怎么用：'+U.esc(x.how)+'</div>':'')
        +'<div class="muted">分类：'+U.esc(x.cat||'—')+'</div>'
        +'</div>';
    }else{
      title=U.esc(x.name);
      sub=U.esc(x.one);
      if(open) detail='<div class="ldetail">'
        +(x.use?'<div class="muted">用法：'+U.esc(x.use)+'</div>':'')
        +'<div class="muted">分类：'+U.esc(x.cat||'—')+'</div>'
        +'</div>';
    }
    var acts='';
    if(open){
      acts='<div class="lactions">'
        +'<button data-act="lib.edit" data-id="'+x.uid+'">编辑</button>'
        +(manage&&!q?'<button data-act="lib.up" data-id="'+x.uid+'">上移</button><button data-act="lib.down" data-id="'+x.uid+'">下移</button>':'')
        +'<button data-act="lib.del" data-id="'+x.uid+'">删除</button>'
        +((kind==='mind'||kind==='model')&&current()?'<button data-act="lib.attach" data-id="'+x.uid+'" data-v="'+kind+'">关联当前项目</button>':'')
        +'</div>';
    }
    return '<div class="lrow"><div class="lmain">'
      +'<div class="lname" data-act="lib.expand" data-id="'+x.uid+'">'+title+' <span class="caret">'+(open?'▾':'▸')+'</span></div>'
      +'<div class="lsub">'+sub+'</div>'
      +detail+acts
      +'</div><div class="lbtns"><span class="tag">'+typeName(kind)+'</span></div></div>';
  }).join('')||'<div class="muted">没有匹配</div>';
}

function atomicSection(){
  var db=App.db, cur=App.state.moveMode||'说';
  var ms=db.methods.filter(function(x){ return x.kind==='move'&&(x.mode||'说')===cur; });
  return '<div class="atomic">'
    +'<div class="ahead"><span class="alabel">原子动作</span>'
    +'<div class="modeset">'+modes().map(function(x){
      return '<button class="'+(cur===x?'on':'')+'" data-act="lib.mode" data-v="'+x+'">'+x+'</button>';
    }).join('')+'</div>'
    +'<button class="medit" data-act="lib.tab" data-v="move">编辑</button></div>'
    +'<div class="astrip">'+ms.map(function(m){
      return '<button data-act="lib.moveinfo" data-id="'+m.uid+'">'+U.esc(m.name||'')+'</button>';
    }).join('')+'</div></div>';
}
function catBar(){
  var L=listNow(), cur=App.state.libCat;
  var cats=[], cnt={};
  L.arr.forEach(function(x){
    var c=x.cat||'未分类';
    if(cats.indexOf(c)<0) cats.push(c);
    cnt[c]=(cnt[c]||0)+1;
  });
  if(cats.length<2) return '';
  var h='<div class="cats"><button class="'+(cur?'':'on')+'" data-act="lib.cat" data-v="">全部</button>';
  h+=cats.map(function(c){
    return '<button class="'+(cur===c?'on':'')+'" data-act="lib.cat" data-v="'+U.esc(c)+'">'+U.esc(c)+' <i>'+cnt[c]+'</i></button>';
  }).join('');
  return h+'</div>';
}
function moveTabs(){
  var cur=App.state.moveMode||'说';
  return '<div class="modeset big">'+modes().map(function(x){
    return '<button class="'+(cur===x?'on':'')+'" data-act="lib.mode" data-v="'+x+'">'+x+'</button>';
  }).join('')+'</div>';
}
V.render = function(){
  var tab=App.state.libTab, db=App.db;
  if(tab==='move'){
    return '<div class="pagehead"><h2>原子动作</h2>'
      +'<button class="ghost" data-act="lib.tab" data-v="scene">← 返回</button>'
      +'<button data-act="lib.add">＋ 新增</button>'
      +'<button data-act="lib.manage">'+(App.state.libManage?'完成':'管理')+'</button></div>'
      +moveTabs()
      +'<div class="llist" id="llist">'+rows()+'</div>';
  }
  var ph={mind:'搜心态',model:'搜思维',scene:'搜场景'}[tab]||'搜';
  return '<div class="pagehead"><h2>库</h2>'
    +'<button data-act="lib.add">＋ 新增</button>'
    +'<button data-act="lib.manage">'+(App.state.libManage?'完成':'管理')+'</button></div>'
    +'<div class="tabs">'
    +'<button class="'+(tab==='mind'?'on':'')+'" data-act="lib.tab" data-v="mind">心态 '+db.mindsets.length+'</button>'
    +'<button class="'+(tab==='model'?'on':'')+'" data-act="lib.tab" data-v="model">思维 '+db.models.length+'</button>'
    +'<button class="'+(tab==='scene'?'on':'')+'" data-act="lib.tab" data-v="scene">场景卡 '+db.methods.filter(function(x){ return x.kind==='scene'; }).length+'</button>'
    +'</div>'
    +'<div class="search"><input id="libq" placeholder="'+ph+'…" value="'+U.esc(App.state.libQ)+'"></div>'
    +catBar()
    +'<div class="llist" id="llist">'+rows()+'</div>'
    +atomicSection();
};
V.bind = function(){
  var q=U.$('libq');
  if(q) q.addEventListener('input',function(){
    App.state.libQ=q.value;
    var el=U.$('llist'); if(el) el.innerHTML=rows();
  });
};

function formFor(kind,item){
  var t=item||{};
  if(kind==='mind'){
    return {title:item?'编辑心态':'新增心态',fields:[
      {k:'name',label:'名称'},{k:'cat',label:'分类'},
      {k:'one',label:'一句话',type:'area',rows:2},
      {k:'raw',label:'原句',type:'area',rows:2},
      {k:'how',label:'怎么用',type:'area',rows:2}
    ],vals:{name:t.name||'',cat:t.cat||'',one:t.one||'',raw:t.raw||'',how:t.how||''}};
  }
  if(kind==='model'){
    return {title:item?'编辑思维':'新增思维',fields:[
      {k:'name',label:'名称'},{k:'cat',label:'分类'},
      {k:'one',label:'一句话',type:'area',rows:2},
      {k:'use',label:'用法',type:'area',rows:2}
    ],vals:{name:t.name||'',cat:t.cat||'',one:t.one||'',use:t.use||''}};
  }
  if(kind==='move'){
    return {title:item?'编辑原子动作':'新增原子动作',fields:[
      {k:'mode',label:'模式',type:'select',opts:modes().map(function(m){ return {v:m,label:m}; })},
      {k:'name',label:'动作名'},
      {k:'if',label:'什么时候用',type:'area',rows:2},
      {k:'then',label:'做什么 / 说什么',type:'area',rows:2}
    ],vals:{mode:t.mode||'说',name:t.name||'',if:t.if||'',then:t.then||''}};
  }
  return {title:item?'编辑场景卡':'新增场景卡',fields:[
    {k:'if',label:'触发',type:'area',rows:2},
    {k:'then',label:'第一动作',type:'area',rows:2},
    {k:'dont',label:'不做什么',type:'area',rows:2},
    {k:'close',label:'收尾',type:'area',rows:2},
    {k:'cat',label:'分类（安全/社交/执行/项目内…）'},
    {k:'proj',label:'只对这个项目生效（留空=全局）',type:'select',opts:[{v:'',label:'全局'}].concat(App.db.projects.filter(function(x){return !x.archived;}).slice(0,80).map(function(x){return {v:x.uid,label:x.name};}))},
    {k:'moves',label:'用到的原子动作',type:'checks',opts:moveOpts()}
  ],vals:{if:t.if||'',then:t.then||'',dont:t.dont||'',close:t.close||'',cat:t.cat||'场景',proj:t.proj||'',moves:t.moves||[]}};
}
function typeNow(){ return App.state.libTab; }
function findAny(id){
  var db=App.db;
  return db.methods.filter(function(x){ return x.uid===id; })[0]
    ||db.mindsets.filter(function(x){ return x.uid===id; })[0]
    ||db.models.filter(function(x){ return x.uid===id; })[0]||null;
}
function add(){
  var kind=typeNow();
  var f=formFor(kind,null);
  if(App.state.libCat) f.vals.cat=App.state.libCat;
  App.form.open(f.title,f.fields,f.vals,function(o){
    var x={uid:U.uid('m'),refs:[]};
    if(kind==='scene'){ x.kind='scene'; x.cat=o.cat.trim()||'场景'; x.if=o.if.trim(); x.then=o.then.trim(); x.dont=o.dont.trim(); x.close=o.close.trim(); x.moves=o.moves||[]; x.proj=o.proj||''; App.db.methods.push(x); }
    if(kind==='move'){ x.kind='move'; x.mode=o.mode||'说'; x.name=o.name.trim()||'未命名'; x.if=o.if.trim(); x.then=o.then.trim(); App.db.methods.push(x); }
    if(kind==='mind'){ x.cat=o.cat.trim(); x.name=o.name.trim(); x.one=o.one.trim(); x.raw=o.raw.trim(); x.how=o.how.trim(); App.db.mindsets.push(x); }
    if(kind==='model'){ x.cat=o.cat.trim(); x.name=o.name.trim(); x.one=o.one.trim(); x.use=o.use.trim(); App.db.models.push(x); }
    App.saveNow(); App.render(); U.toast('已新增');
  });
}
function edit(id){
  var kind=typeNow(), item=findAny(id);
  if(!item) return;
  var f=formFor(kind,item);
  App.form.open(f.title,f.fields,f.vals,function(o){
    if(kind==='scene'){ item.cat=o.cat.trim()||'场景'; item.if=o.if.trim(); item.then=o.then.trim(); item.dont=o.dont.trim(); item.close=o.close.trim(); item.moves=o.moves||[]; item.proj=o.proj||''; }
    if(kind==='move'){ item.mode=o.mode||'说'; item.name=o.name.trim()||'未命名'; item.if=o.if.trim(); item.then=o.then.trim(); }
    if(kind==='mind'){ item.cat=o.cat.trim(); item.name=o.name.trim(); item.one=o.one.trim(); item.raw=o.raw.trim(); item.how=o.how.trim(); }
    if(kind==='model'){ item.cat=o.cat.trim(); item.name=o.name.trim(); item.one=o.one.trim(); item.use=o.use.trim(); }
    App.saveNow(); App.render(); U.toast('已保存');
  });
}
function swap(arr,i,j){ var t=arr[i]; arr[i]=arr[j]; arr[j]=t; }
function moveMethod(id,dir){
  var arr=App.db.methods, i=-1;
  arr.forEach(function(x,k){ if(x.uid===id) i=k; });
  if(i<0) return;
  var kind=arr[i].kind, j=i+dir;
  while(j>=0&&j<arr.length&&arr[j].kind!==kind) j+=dir;
  if(j<0||j>=arr.length) return;
  swap(arr,i,j);
}
function move(id,dir){
  var kind=typeNow();
  if(kind==='mind'||kind==='model'){
    var arr=kind==='mind'?App.db.mindsets:App.db.models, i=-1;
    arr.forEach(function(x,k){ if(x.uid===id) i=k; });
    if(i<0||i+dir<0||i+dir>=arr.length) return;
    swap(arr,i,i+dir);
  }else{
    moveMethod(id,dir);
  }
  App.saveNow(); App.render();
}

App.action('lib.tab', function(d){ App.state.libTab=d.v; App.state.libCat=''; App.state.libExpand=''; App.render(); });
App.action('lib.mode', function(d){ App.state.moveMode=d.v; App.state.libExpand=''; App.render(); });
App.action('lib.cat', function(d){ App.state.libCat=d.v; App.state.libExpand=''; App.render(); });
App.action('lib.manage', function(){ App.state.libManage=!App.state.libManage; App.render(); });
App.action('lib.expand', function(d){
  App.state.libExpand=(App.state.libExpand===d.id)?'':d.id;
  App.render();
});
App.action('lib.add', add);
App.action('lib.edit', function(d){ edit(d.id); });
App.action('lib.del', function(d){
  var item=findAny(d.id);
  if(!item) return;
  if(!confirm('删除「'+(item.name||item.if||'这条')+'」？')) return;
  App.db.methods=App.db.methods.filter(function(x){ return x.uid!==d.id; });
  App.db.mindsets=App.db.mindsets.filter(function(x){ return x.uid!==d.id; });
  App.db.models=App.db.models.filter(function(x){ return x.uid!==d.id; });
  App.saveNow(); App.render();
});
App.action('lib.up', function(d){ move(d.id,-1); });
App.action('lib.down', function(d){ move(d.id,1); });
App.action('lib.moveinfo', function(d){
  var m=App.db.methods.filter(function(x){ return x.uid===d.id&&x.kind==='move'; })[0];
  if(!m) return;
  App.modal.open({title:(m.mode||'')+' · '+m.name,body:'<div class="moveinfo"><p><b>什么时候用</b>'+U.esc(m.if||'')+'</p><p><b>动作</b>'+U.esc(m.then||'')+'</p></div>'});
});
App.action('lib.attach', function(d){
  var p=current(); if(!p) return;
  if(d.v==='mind'){
    p.minds=p.minds||[];
    if(p.minds.indexOf(d.id)<0) p.minds.push(d.id);
  }else{
    p.models=p.models||[];
    if(p.models.indexOf(d.id)<0) p.models.push(d.id);
  }
  App.saveNow(); U.toast('已关联'); App.render();
});
})();
