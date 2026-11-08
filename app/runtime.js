(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj;
var R = App.runtime = {};

R.start = function(min,label,kind){
  var db=App.db;
  db.runtime.timer={end:Date.now()+min*60000,label:label||'计时中',kind:kind||'work',min:min};
  db.runtime.ended=null; db.runtime.mode='project';
  App.saveNow(); App.render();
  U.toast('开始：'+(label||'计时'));
};
R.stop = function(){
  App.db.runtime.timer=null;
  App.saveNow(); App.render();
};
R.tick = function(){
  var db=App.db; if(!db) return;
  if(db.runtime.timer){
    var left=db.runtime.timer.end-Date.now();
    if(left<=0){
      db.runtime.ended={label:db.runtime.timer.label,kind:db.runtime.timer.kind};
      db.runtime.timer=null;
      App.saveNow(); App.render(); U.toast('时间到');
    }else{
      var el=U.$('clock'); if(el) el.textContent=U.fmt(left);
    }
  }
  if(db.runtime.mode==='life'&&db.runtime.lifeEnd){
    var l=db.runtime.lifeEnd-Date.now();
    if(l<=0){
      db.runtime.lifeEnd=0;
      App.saveNow(); App.render(); U.toast('生活时间到');
    }else{
      var e=U.$('clock'); if(e) e.textContent=U.fmt(l);
    }
  }
};
R.complete = function(){
  var db=App.db, p=P.current(); if(!p) return;
  var nxt=P.next(p);
  var a=(p.acts||[]).filter(function(x){ return !x.done&&(x.t===nxt||!nxt); })[0];
  if(!a) a=(p.acts||[]).filter(function(x){ return !x.done; })[0];
  if(a) a.done=true;
  var nx=(p.acts||[]).filter(function(x){ return !x.done; })[0];
  p.next=nx?nx.t:'';
  var k=U.todayKey();
  db.wins[k]=db.wins[k]||[];
  db.wins[k].push({t:'完成：'+(nxt||p.name),at:Date.now()});
  db.runtime.timer=null; db.runtime.ended=null;
  App.saveNow(); App.render(); U.toast('完成一步');
};
R.enterLife = function(min){
  var db=App.db;
  db.runtime.mode='life';
  db.runtime.lifeEnd=Date.now()+min*60000;
  db.runtime.timer=null; db.runtime.ended=null;
  App.saveNow(); App.render(); U.toast('生活时间 '+min+' 分钟');
};
R.setMode = function(m){
  var db=App.db;
  db.runtime.mode=m;
  if(m==='life'&&!db.runtime.lifeEnd) db.runtime.lifeEnd=Date.now()+90*60000;
  if(m==='project') db.runtime.lifeEnd=0;
  App.saveNow(); App.render();
};
R.addInbox = function(text){
  var t=(text||'').trim(); if(!t) return;
  App.db.inbox.unshift({id:U.uid('in'),t:t,at:Date.now(),done:false});
  App.saveNow(); App.render();
};

R.helpHTML = function(){
  var cards=(App.db.methods||[]).filter(function(m){ return m.kind==='scene'; });
  var moves=(App.db.methods||[]).filter(function(m){ return m.kind==='move'; });
  var h='<div class="help">';
  h+='<h4>先判断状态</h4>';
  h+='<p class="muted">执行 / 生活 / 过渡 / 应急 / 未知。先判断现在属于哪一种，再选动作。</p>';
  h+='<h4>场景卡</h4>';
  if(!cards.length){
    h+='<p class="muted">还没有场景卡。去「库 → 卡住了 → 新增」，写清：触发 / 第一动作 / 不做什么 / 收尾。</p>';
  }else{
    h+=cards.map(function(m){
      return '<div class="pcard"><b>'+U.esc(m.if||'')+'</b>'
        +'<div class="muted">先做：'+U.esc(m.then||'')+'</div>'
        +(m.dont?'<div class="muted">不做：'+U.esc(m.dont)+'</div>':'')
        +(m.close?'<div class="muted">收尾：'+U.esc(m.close)+'</div>':'')
        +'</div>';
    }).join('');
  }
  h+='<h4>通用动作</h4>';
  if(!moves.length){
    h+='<p class="muted">还没有通用动作。去「库 → 做什么」页面底部的「通用动作 → 编辑」补。</p>';
  }else{
    h+=moves.map(function(m){
      return '<div class="pcard"><b>'+U.esc(m.name||'')+'</b>'
        +'<div class="muted">什么时候用：'+U.esc(m.if||'')+'</div>'
        +'<div class="muted">动作：'+U.esc(m.then||'')+'</div>'
        +'</div>';
    }).join('');
  }
  h+='</div>';
  return h;
};

App.action('rt.mode', function(d){ R.setMode(d.v); });
App.action('rt.start', function(){
  var p=P.current();
  if(!p){ App.go('projects'); return; }
  var n=P.next(p);
  if(!p.entry&&!n){ App.go('projects'); U.toast('先给项目写一个入口动作'); return; }
  R.start(2, p.entry?('入口：'+p.entry):n, 'entry');
});
App.action('rt.complete', R.complete);
App.action('rt.pick', function(){ App.go('projects'); });
App.action('rt.life', function(d){ R.enterLife(parseInt(d.v,10)||90); });
App.action('rt.help', function(){
  App.modal.open({title:'现在怎么办',body:R.helpHTML()});
});
App.action('rt.timer-stop', function(){ R.stop(); });
App.action('rt.more25', function(){
  var p=P.current();
  R.start(25, p?P.next(p):'继续', 'work');
});
App.action('rt.triage', function(d){
  App.state.triage=d.v; App.render();
});
App.action('rt.triage-close', function(){
  App.state.triage=''; App.render();
});
App.action('rt.triage-do', function(d){
  var v=d.v, p=P.current();
  App.state.triage='';
  if(v==='tired'){ R.enterLife(90); return; }
  if(v==='no'){ App.go('projects'); U.toast('改掉它，或归档它'); return; }
  R.start(2, p&&p.entry?('入口：'+p.entry):(p?P.next(p):'先做 2 分钟'), 'entry');
});
App.action('rt.skipday', function(){
  App.db.profile.skipDate=U.todayKey();
  App.db.runtime.mode='life';
  App.db.runtime.lifeEnd=0;
  App.saveNow(); App.render(); U.toast('今天不执行，已记下');
});
})();
