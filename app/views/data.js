(function(){
'use strict';
var App = window.App;
var U = App.util;
var V = App.views.data = {};

function bytes(){
  try{ return new Blob([JSON.stringify(App.db)]).size; }catch(e){ return 0; }
}
V.render = function(){
  var db=App.db;
  var inbox=db.inbox.filter(function(x){ return !x.done; }).length;
  return '<div class="pagehead"><h2>数据</h2></div>'
    +'<section class="sect"><h3>备份 / 迁移</h3>'
    +'<div class="cap"><button data-act="data.export">导出 JSON</button>'
    +'<button data-act="data.import">导入 JSON</button>'
    +'<button data-act="data.suggest">导入建议包</button>'
    +'<button data-act="data.migrate">从旧版 lifeos.v3 迁移</button></div>'
    +'<div class="muted">导入会覆盖当前数据。localStorage：'+App.LS+'</div></section>'
    +'<section class="sect"><h3>当前数据</h3>'
    +'<div class="kv"><span>项目</span><b>'+db.projects.length+'</b></div>'
    +'<div class="kv"><span>当前项目</span><b>'+U.esc((App.proj.current()||{}).name||'无')+'</b></div>'
    +'<div class="kv"><span>心态 / 思维 / 做法</span><b>'+db.mindsets.length+' / '+db.models.length+' / '+db.methods.length+'</b></div>'
    +'<div class="kv"><span>收件箱未处理</span><b>'+inbox+'</b></div>'
    +'<div class="kv"><span>数据大小</span><b>'+Math.round(bytes()/1024)+' KB</b></div>'
    +'</section>'
    +'<section class="sect"><h3>其他</h3>'
    +'<div class="cap"><a class="link" href="legacy/index.html" target="_blank">旧版页面（对照）</a>'
    +'<button data-act="data.reset">清空重置</button></div>'
    +'<div class="muted">旧版只对照，不写新数据。</div></section>';
};

App.action('data.export', function(){
  var blob=new Blob([JSON.stringify(App.db,null,1)],{type:'application/json'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='brensheng-'+U.todayKey()+'.json';
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1000);
});
App.action('data.import', function(){
  var inp=document.createElement('input');
  inp.type='file'; inp.accept='.json,application/json';
  inp.onchange=function(){
    var f=inp.files[0]; if(!f) return;
    var r=new FileReader();
    r.onload=function(){
      try{
        App.db=App.migrate(JSON.parse(r.result));
        if(!App.db.current) App.db.current=(App.db.active&&App.db.active[0])||null;
        App.saveNow(); U.toast('导入成功，刷新中…');
        setTimeout(function(){ location.reload(); },400);
      }catch(err){ alert('导入失败：'+err.message); }
    };
    r.readAsText(f);
  };
  inp.click();
});
App.action('data.migrate', function(){
  var raw=localStorage.getItem(App.OLD);
  if(!raw){ alert('没有找到旧版数据（lifeos.v3）。可以改用「导入 JSON」。'); return; }
  if(!confirm('用旧版 lifeos.v3 覆盖当前数据？')) return;
  try{
    App.db=App.migrate(JSON.parse(raw));
    if(!App.db.current) App.db.current=(App.db.active&&App.db.active[0])||null;
    App.saveNow(); U.toast('迁移成功，刷新中…');
    setTimeout(function(){ location.reload(); },400);
  }catch(err){ alert('迁移失败：'+err.message); }
});
App.action('data.reset', function(){
  if(!confirm('确定清空当前数据？旧数据请先导出。')) return;
  if(!confirm('再确认一次：清空后无法恢复。')) return;
  localStorage.removeItem(App.LS); location.reload();
});

function applySuggest(text){
  var s=String(text||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
  var d=JSON.parse(s);
  var pr=d.project||d;
  if(!pr||!pr.name) throw new Error('缺 project.name');
  var db=App.db;
  var p=pr.uid?db.projects.filter(function(x){ return x.uid===pr.uid; })[0]:null;
  if(!p){
    p={uid:pr.uid||U.uid('p'),name:'',cat:'',why:'',entry:'',next:'',done:'',stages:[],acts:[],minds:[],models:[],archived:false,stage:0};
    db.projects.push(p);
  }
  p.name=pr.name;
  p.cat=pr.cat||'';
  p.why=pr.why||'';
  p.entry=pr.entry||'';
  p.next=pr.next||'';
  p.done=pr.done||'';
  p.stages=(d.stages||pr.stages||[]).map(function(x){
    return {t:String(x.t||x.title||'').trim(),d:String(x.d||x.note||'').trim()};
  }).filter(function(x){ return x.t; });
  p.stage=Math.max(0,Math.min(pr.stage||0,Math.max(0,p.stages.length-1)));
  (d.cards||[]).forEach(function(c){
    if(!c.if||!c.then) return;
    var exists=db.methods.some(function(m){ return m.kind==='scene'&&m.if===c.if; });
    if(!exists) db.methods.push({uid:U.uid('m'),kind:'scene',cat:c.cat||'场景',if:c.if,then:c.then,dont:c.dont||'',close:c.close||'',refs:[]});
  });
  if(!db.current) db.current=p.uid;
  if(db.active.indexOf(p.uid)<0) db.active.push(p.uid);
  App.saveNow();
  U.toast('已导入建议：'+p.name);
}

App.action('data.suggest', function(){
  App.modal.open({
    title:'导入建议包',
    saveText:'应用',
    body:'<p class="muted">把外部生成的 JSON 贴进来。字段：project / stages / cards。</p>'
      +'<textarea id="suggestText" rows="12" placeholder=\'{"project":{"name":"..."},"stages":[{"t":"1. ...","d":"..."}],"cards":[{"if":"...","then":"...","dont":"...","close":"..."}]}\'></textarea>',
    onSave:function(){
      try{ applySuggest(U.$('suggestText').value); }
      catch(e){ alert('导入失败：'+e.message); return false; }
      App.go('today');
    }
  });
});
})();
