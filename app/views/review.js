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

function ageRows(){
  var ages=App.db.profile.ages||[];
  if(!ages.length) return '<div class="muted">还没有阶段目标。点下面加一个年龄段。</div>';
  return ages.map(function(a,i){
    var projs=(a.projs||[]).map(function(uid){ return App.proj.byId(uid); }).filter(Boolean);
    return '<div class="agerow"><div class="agerowtop">'
      +'<b>'+U.esc(a.age||'—')+' 岁</b>'
      +'<input class="ag_goal" data-i="'+i+'" value="'+U.esc(a.goal||'')+'" placeholder="这一阶段要到什么状态">'
      +'<input class="ag_done" data-i="'+i+'" value="'+U.esc(a.done||'')+'" placeholder="验收标准">'
      +'<span class="agbtns"><button data-act="rev.age-up" data-i="'+i+'">↑</button>'
      +'<button data-act="rev.age-down" data-i="'+i+'">↓</button>'
      +'<button data-act="rev.age-del" data-i="'+i+'">×</button></span></div>'
      +'<div class="agproj">挂的项目：'+(projs.length?projs.map(function(p){ return '<span class="tag">'+U.esc(p.name)+'</span>'; }).join(' '):'<span class="muted">无</span>')
      +' <button class="aglink" data-act="rev.age-pick" data-i="'+i+'">选项目</button></div>'
      +'</div>';
  }).join('');
}
V.render = function(){
  var wk=U.weekKey();
  var rv=App.db.review.weeks[wk]||{};
  var keys=Object.keys(App.db.review.weeks).sort().reverse().slice(0,4);
  return '<div class="pagehead"><h2>复盘</h2><span class="muted">每周只改一件事</span></div>'
    +'<section class="sect"><h3>人生总目标</h3>'
    +'<textarea id="lifeGoal" rows="2" placeholder="一句话：我要过成什么样">'+U.esc(App.db.profile.lifeGoal||'')+'</textarea>'
    +'<div class="cap"><button data-act="rev.lifegoal">保存</button></div>'
    +'</section>'
    +'<section class="sect"><h3>年龄段目标</h3><div id="ages">'+ageRows()+'</div>'
    +'<div class="cap"><input id="ageInput" placeholder="年龄（如 28）"><button data-act="rev.age-add">加年龄段</button></div>'
    +'</section>'    +'<section class="sect"><h3>项目目标</h3>'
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

App.action('rev.lifegoal', function(){
  App.db.profile.lifeGoal=(U.$('lifeGoal')||{}).value.trim();
  App.saveNow(); U.toast('人生总目标已保存');
});
App.action('rev.age-add', function(){
  var el=U.$('ageInput'); if(!el) return;
  var a=el.value.trim(); if(!a) return;
  App.db.profile.ages.push({uid:U.uid('ag'),age:a,goal:'',done:'',projs:[]});
  App.saveNow(); App.render();
});
App.action('rev.age-save', function(){
  var gs=document.querySelectorAll('.ag_goal'), ds=document.querySelectorAll('.ag_done');
  Array.prototype.forEach.call(gs,function(el){ var i=+el.getAttribute('data-i'); if(App.db.profile.ages[i]) App.db.profile.ages[i].goal=el.value.trim(); });
  Array.prototype.forEach.call(ds,function(el){ var i=+el.getAttribute('data-i'); if(App.db.profile.ages[i]) App.db.profile.ages[i].done=el.value.trim(); });
  App.saveNow(); U.toast('已保存');
});
App.action('rev.age-del', function(d){
  App.db.profile.ages.splice(+d.i,1); App.saveNow(); App.render();
});
App.action('rev.age-up', function(d){
  var a=App.db.profile.ages, i=+d.i;
  if(i<=0) return; var t=a[i]; a[i]=a[i-1]; a[i-1]=t; App.saveNow(); App.render();
});
App.action('rev.age-down', function(d){
  var a=App.db.profile.ages, i=+d.i;
  if(i>=a.length-1) return; var t=a[i]; a[i]=a[i+1]; a[i+1]=t; App.saveNow(); App.render();
});
App.action('rev.age-pick', function(d){
  var i=+d.i, arr=App.db.profile.ages;
  var A2=arr[i]; if(!A2) return;
  var projs=App.db.projects.filter(function(x){ return !x.archived; });
  var body='<div class="jumpbox"><div class="jh">挂到这个年龄段</div>'
    +projs.slice(0,40).map(function(x){
      var on=(A2.projs||[]).indexOf(x.uid)>=0;
      return '<button data-act="rev.age-toggle" data-i="'+i+'" data-uid="'+x.uid+'">'+(on?'✓ ':'')+U.esc(x.name)+'</button>';
    }).join('')+'</div>';
  App.modal.open({title:'选项目 · '+(A2.age||'')+' 岁',body:body});
});
App.action('rev.age-toggle', function(d){
  var A2=App.db.profile.ages[+d.i]; if(!A2) return;
  A2.projs=A2.projs||[];
  var p=A2.projs.indexOf(d.uid);
  if(p>=0) A2.projs.splice(p,1); else A2.projs.push(d.uid);
  App.saveNow(); App.actions['rev.age-pick']({i:+d.i}); App.render();
});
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
