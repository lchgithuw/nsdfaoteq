(function(){
'use strict';
var App = window.App;
var U = App.util;
var V = App.views.review = {};

function weekRows(){
  var d=App.db.plans.week;
  return d.map(function(x,i){
    return '<div class="chk" data-act="rev.week-toggle" data-i="'+i+'">'
      +'<span class="box'+(x.done?' on':'')+'"></span>'
      +'<span class="txt'+(x.done?' done':'')+'">'+U.esc(x.t)+'</span>'
      +'<button data-act="rev.week-del" data-i="'+i+'">×</button></div>';
  }).join('')||'<div class="muted">还没写本周计划</div>';
}
V.render = function(){
  var wk=U.weekKey();
  var rv=App.db.review.weeks[wk]||{};
  var keys=Object.keys(App.db.review.weeks).sort().reverse().slice(0,4);
  return '<div class="pagehead"><h2>复盘</h2><span class="muted">每周只改一件事</span></div>'
    +'<section class="sect"><h3>项目目标</h3>'
    +'<textarea id="goalTheme" rows="2">'+U.esc(App.db.profile.theme||'')+'</textarea>'
    +'<div class="cap"><button data-act="rev.goal">保存目标</button><span class="muted">阶段：'+U.esc(App.db.profile.stage||'')+' · 第 '+U.dayNo()+' 天</span></div>'
    +'</section>'
    +'<section class="sect"><h3>本周 3 件</h3><div class="list">'+weekRows()+'</div>'
    +'<div class="cap"><input id="weekInput" placeholder="加一件本周要做的事"><button data-act="rev.week-add">加</button></div>'
    +'</section>'
    +'<section class="sect"><h3>本周复盘 · '+wk+'</h3>'
    +'<label class="field"><span>做成了什么</span><textarea id="rv_done" rows="2">'+U.esc(rv.done||'')+'</textarea></label>'
    +'<label class="field"><span>卡在哪</span><textarea id="rv_stuck" rows="2">'+U.esc(rv.stuck||'')+'</textarea></label>'
    +'<label class="field"><span>下周只改哪一件事</span><textarea id="rv_change" rows="2">'+U.esc(rv.change||'')+'</textarea></label>'
    +'<div class="cap"><button data-act="rev.save">保存复盘</button></div>'
    +'</section>'
    +'<section class="sect"><h3>最近复盘</h3>'
    +(keys.length?keys.map(function(k){
      var r=App.db.review.weeks[k]||{};
      return '<div class="muted">'+k+' · '+U.esc(r.change||'—')+'</div>';
    }).join(''):'<div class="muted">还没有记录</div>')
    +'</section>';
};
V.bind = function(){
  var w=U.$('weekInput');
  if(w) w.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['rev.week-add'](); } });
};

App.action('rev.goal', function(){
  App.db.profile.theme=U.$('goalTheme').value.trim();
  App.saveNow(); U.toast('目标已保存');
});
App.action('rev.week-add', function(){
  var el=U.$('weekInput'); if(!el) return;
  var t=el.value.trim(); if(!t) return;
  App.db.plans.week.push({uid:U.uid('pw'),t:t,done:false});
  App.saveNow(); App.render();
});
App.action('rev.week-toggle', function(d){
  var x=App.db.plans.week[+d.i]; if(!x) return;
  x.done=!x.done; App.saveNow(); App.render();
});
App.action('rev.week-del', function(d){
  App.db.plans.week.splice(+d.i,1);
  App.saveNow(); App.render();
});
App.action('rev.save', function(){
  var wk=U.weekKey();
  App.db.review.weeks[wk]={
    done:U.$('rv_done').value.trim(),
    stuck:U.$('rv_stuck').value.trim(),
    change:U.$('rv_change').value.trim(),
    at:Date.now()
  };
  App.saveNow(); U.toast('复盘已保存'); App.render();
});
})();
