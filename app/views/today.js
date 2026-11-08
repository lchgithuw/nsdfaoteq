(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj, R = App.runtime;
var V = App.views.today = {};

function top(){
  var mode=App.db.runtime.mode;
  return '<div class="topline">'
    +'<span class="day">今天 · '+U.todayKey()+' · 第 '+U.dayNo()+' 天</span>'
    +'<div class="modes">'
    +'<button class="'+(mode==='project'?'on':'')+'" data-act="rt.mode" data-v="project">项目</button>'
    +'<button class="'+(mode==='life'?'on':'')+'" data-act="rt.mode" data-v="life">生活</button>'
    +'</div></div>';
}
function step(no,label,value,extra){
  return '<div class="step"><div class="stepno">'+no+'</div><div class="stepbody">'
    +'<div class="steplabel">'+label+'</div>'
    +value
    +(extra||'')
    +'</div></div>';
}
function flow(p,no){
  var stages=p.stages||[];
  if(!stages.length) return '';
  var si=Math.max(0,Math.min(p.stage||0,stages.length-1)), st=stages[si];
  return step(no,'你在整个流程的哪一段？',
    '<div class="rail">'+stages.map(function(s,i){
      return '<button class="'+(i===si?'on':'')+(i<si?' done':'')+'" data-act="today.stage" data-i="'+i+'">'+(i+1)+'</button>';
    }).join('')+'</div>'
    +'<div class="flownote"><b>'+U.esc(st.t)+'</b>'+(st.d?'<span>'+U.esc(st.d)+'</span>':'')+'</div>',
    '<span class="dmeta">第 '+(si+1)+' / '+stages.length+' 段</span>');
}
function guide(){
  var db=App.db, p=P.current();
  if(!p){
    return '<section class="guide">'
      +'<p class="howto">先选一个项目，再回来从上往下做。</p>'
      +step('1','你在做哪个项目？','<div class="stepvalue">还没有当前项目</div>')
      +'<button class="primary" data-act="rt.pick">去项目页选一个</button>'
      +'</section>';
  }
  var acts=p.acts||[], idx=-1;
  for(var i=0;i<acts.length;i++){ if(!acts[i].done){ idx=i; break; } }
  var stepNo=idx>=0?idx+1:1, total=acts.length||1;
  var stages=p.stages||[];
  var curStage=stages.length?stages[Math.max(0,Math.min(p.stage||0,stages.length-1))]:null;
  var nxt=P.next(p)||(curStage?curStage.t:'');
  var n=1;
  var h='<section class="guide">';
  h+='<p class="howto">从上往下做，最后按橙色按钮。</p>';
  h+=step(n++,'你在做哪个项目？',
    '<div class="stepvalue">'+U.esc((p.cat||'项目')+' › '+p.name)+'</div>',
    '<button class="stepbtn" data-act="rt.pick">换一个</button>');
  if(stages.length){ h+=flow(p,n++); }
  var entry=p.entry
    ? '<div class="entryline"><b>入口</b>'+U.esc(p.entry)+'</div>'
    : '<div class="entryline mutedv">还没有入口动作 · <a data-act="proj.detail" data-id="'+p.uid+'">去补一个</a></div>';
  h+=step(n++,'接下来做什么？',
    '<div class="stepvalue big">'+U.esc(nxt||'还没写下一步')+'</div>'+entry,
    '<span class="dmeta">第 '+stepNo+' 步 / 共 '+total+' 步</span>');
  if(db.runtime.timer){
    h+='<div class="timerbox"><span class="dot"></span><b id="clock">'+U.fmt(db.runtime.timer.end-Date.now())+'</b>'
      +'<button class="primary" data-act="rt.complete">做完了</button>'
      +'<button class="outline" data-act="rt.timer-stop">结束</button></div>';
  }else{
    h+='<button class="primary" data-act="rt.start">开始做 · 2 分钟</button>';
    h+='<div class="actions2">'
      +'<button class="outline" data-act="rt.complete">做完了</button>'
      +'<button class="outline" data-act="rt.help">卡住了？</button>'
      +'</div>';
  }
  if(db.runtime.ended){
    h+='<div class="ended"><b>2 分钟到了</b><span>继续，还是收尾？</span>'
      +'<div class="endedacts"><button data-act="rt.more25">继续 25 分钟</button>'
      +'<button data-act="rt.complete">做完了</button>'
      +'<button data-act="rt.life" data-v="15">休息 15 分钟</button></div></div>';
  }
  h+='</section>';
  return h;
}
function life(){
  var db=App.db;
  var left=db.runtime.lifeEnd?U.fmt(db.runtime.lifeEnd-Date.now()):'';
  return '<section class="guide">'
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
function below(){
  var db=App.db;
  var plan=db.plans.day||[];
  var done=plan.filter(function(x){ return x.done; }).length;
  var inbox=db.inbox.filter(function(x){ return !x.done; });
  var h='<div class="below">';
  h+='<section class="panelbox"><div class="boxhead"><span>今天还要做</span><span>'+done+'/'+plan.length+'</span></div>'
    +'<div class="list">'+plan.map(function(x,i){
      return '<div class="chk" data-act="today.plan-toggle" data-i="'+i+'"><span class="boxmark'+(x.done?' on':'')+'"></span>'
        +'<span class="txt'+(x.done?' done':'')+'">'+U.esc(x.t)+'</span>'
        +'<button data-act="today.plan-del" data-i="'+i+'">×</button></div>';
    }).join('')+(plan.length?'':'<div class="muted">还没有</div>')+'</div>'
    +'<div class="cap"><input id="planInput" placeholder="加一件"><button data-act="today.plan-add">加</button></div></section>';
  h+='<section class="panelbox"><div class="boxhead"><span>想到什么先记</span><span>'+inbox.length+'</span></div>'
    +'<div class="cap"><input id="capInput" placeholder="一句话"><button data-act="today.cap-add">记</button></div>'
    +'<div class="list">'+inbox.slice(0,4).map(function(x){
      return '<div class="item"><span>'+U.esc(x.t)+'</span>'
        +'<button data-act="today.inbox-done" data-id="'+x.id+'">✓</button>'
        +'<button data-act="today.inbox-del" data-id="'+x.id+'">×</button></div>';
    }).join('')+(inbox.length?'':'<div class="muted">空</div>')+'</div></section>';
  h+='<section class="panelbox"><div class="boxhead"><span>今天记一行</span><span>可选</span></div>'
    +'<textarea id="diaryText" rows="2" placeholder="做了什么，结果是什么">'+U.esc(db.diary[U.todayKey()]||'')+'</textarea>'
    +'<div class="cap"><button data-act="today.diary-save">保存</button></div></section>';
  h+='</div>';
  return h;
}
V.render = function(){
  return top()+(App.db.runtime.mode==='life'?life():guide())+below();
};
V.bind = function(){
  var cap=U.$('capInput');
  if(cap) cap.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['today.cap-add'](); } });
  var plan=U.$('planInput');
  if(plan) plan.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['today.plan-add'](); } });
  var d=U.$('diaryText');
  if(d) d.addEventListener('keydown',function(e){ if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); App.actions['today.diary-save'](); } });
};

App.action('today.stage', function(d){
  var p=P.current(); if(!p) return;
  p.stage=+d.i||0; App.saveNow(); App.render();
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
