(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj;
var V = App.views.goals = {};

function ages(){ return App.db.ages||[]; }
function goalsOf(age){
  App.db.goalTree=App.db.goalTree||{};
  if(!App.db.goalTree[age]) App.db.goalTree[age]=[];
  return App.db.goalTree[age];
}
function curAge(){
  var a=App.state.curAge;
  if(!a || ages().indexOf(a)<0) a=ages()[0]||'';
  return a;
}
function projName(uid){ var p=P.byId(uid); return p?p.name:'（已删）'; }

function goalRow(g,i,age){
  var projs=(g.projs||[]).map(function(uid){ return '<span class="tag">'+U.esc(projName(uid))+'</span>'; }).join(' ')||'<span class="muted">未挂项目</span>';
  var st=g.status||'doing';
  var stLabel={doing:'进行中',done:'已达成',drop:'放弃',todo:'待定'}[st]||'进行中';
  return '<div class="goalrow st-'+st+'">'
    +'<div class="growtop">'
    +'<span class="gstatus" data-act="goals.status" data-age="'+age+'" data-i="'+i+'">'+stLabel+'</span>'
    +'<span class="gtext">'+U.esc(g.t||'（未命名目标）')+'</span>'
    +'<span class="gbtns"><button data-act="goals.edit" data-age="'+age+'" data-i="'+i+'">编辑</button>'
    +'<button data-act="goals.up" data-age="'+age+'" data-i="'+i+'">↑</button>'
    +'<button data-act="goals.down" data-age="'+age+'" data-i="'+i+'">↓</button>'
    +'<button data-act="goals.del" data-age="'+age+'" data-i="'+i+'">×</button></span></div>'
    +(g.done?'<div class="gmeta">验收：'+U.esc(g.done)+'</div>':'')
    +'<div class="gmeta">项目：'+projs+' <button class="glink" data-act="goals.pick" data-age="'+age+'" data-i="'+i+'">选项目</button></div>'
    +'</div>';
}
V.render = function(){
  var db=App.db, all=ages(), cur=curAge();
  var h='<div class="pagehead"><h2>目标</h2>'
    +'<button data-act="goals.age-add">＋ 加年龄段</button>'
    +'<button class="helpbtn2" data-act="help.page" data-v="goals" title="本页说明">?</button></div>';

  h+='<section class="sect"><h3>人生总目标</h3>'
    +'<textarea id="lifeGoal" rows="2" placeholder="一句话：我要过成什么样">'+U.esc(db.profile.lifeGoal||'')+'</textarea>'
    +'<div class="cap"><button data-act="goals.lifegoal">保存</button></div></section>';

  if(!all.length){
    h+='<section class="sect"><h3>年龄段</h3><div class="muted">还没有年龄段。点「＋ 加年龄段」加一个（如 28）。</div></section>';
    return h;
  }

  h+='<div class="agetabs">'+all.map(function(a){
    return '<button class="'+(a===cur?'on':'')+'" data-act="goals.age" data-v="'+U.esc(a)+'">'+U.esc(a)+' 岁</button>';
  }).join('')+'</div>';

  h+='<section class="sect"><h3>'+U.esc(cur)+' 岁的目标'+(cur===all[0]?' · 当前年龄段':'')+'</h3>';
  var gs=goalsOf(cur);
  h+=gs.length?gs.map(function(g,i){ return goalRow(g,i,cur); }).join(''):'<div class="muted">这个年龄段还没有目标</div>';
  h+='<div class="cap"><input id="goalInput" placeholder="加一个目标（可以模糊，先不挂项目）"><button data-act="goals.add">加目标</button></div>';
  h+='</section>';

  // 其他年龄段折叠
  var others=all.filter(function(a){ return a!==cur; });
  if(others.length){
    h+='<section class="sect"><h3>其他年龄段</h3>';
    h+=others.map(function(a){
      var list=goalsOf(a);
      return '<div class="otherage"><b>'+U.esc(a)+' 岁</b> '+(list.length?list.map(function(g){ return '<span class="tag">'+U.esc(g.t)+'</span>'; }).join(' '):'<span class="muted">无目标</span>')
        +' <button class="glink" data-act="goals.age" data-v="'+U.esc(a)+'">切到这个年龄</button></div>';
    }).join('');
    h+='</section>';
  }
  return h;
};
V.bind = function(){
  var g=U.$('goalInput');
  if(g) g.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['goals.add'](); } });
};

App.action('goals.lifegoal', function(){
  var el=U.$('lifeGoal'); if(!el) return;
  App.db.profile.lifeGoal=el.value.trim(); App.saveNow(); U.toast('已保存');
});
App.action('goals.age', function(d){ App.state.curAge=d.v; App.render(); });
App.action('goals.age-add', function(){
  App.form.open('加年龄段',[{k:'age',label:'年龄（如 28）'}],{age:''},function(o){
    var a=o.age.trim(); if(!a) return;
    if(ages().indexOf(a)<0){ ages().push(a); ages().sort(function(x,y){ return (+x)-(+y); }); }
    goalsOf(a);
    App.saveNow(); App.state.curAge=a; App.render();
  });
});
App.action('goals.add', function(){
  var el=U.$('goalInput'); if(!el) return;
  var t=el.value.trim(); if(!t) return;
  goalsOf(curAge()).push({uid:U.uid('g'),t:t,done:'',status:'todo',projs:[]});
  App.saveNow(); App.render();
});
App.action('goals.edit', function(d){
  var age=d.age||curAge();
  var g=goalsOf(age)[+d.i]; if(!g) return;
  d.age=age;
  App.form.open('编辑目标',[
    {k:'t',label:'目标（一句话）',type:'area',rows:2},
    {k:'done',label:'验收标准',type:'area',rows:2},
    {k:'status',label:'状态',type:'select',opts:[{v:'todo',label:'待定'},{v:'doing',label:'进行中'},{v:'done',label:'已达成'},{v:'drop',label:'放弃'}]}
  ],{t:g.t,done:g.done,status:g.status||'doing'},function(o){
    g.t=o.t.trim(); g.done=o.done.trim(); g.status=o.status; App.saveNow(); App.render();
  });
});
App.action('goals.status', function(d){
  var age=d.age||curAge();
  var g=goalsOf(age)[+d.i]; if(!g) return;
  d.age=age;
  var order=['todo','doing','done','drop'];
  g.status=order[(order.indexOf(g.status||'doing')+1)%order.length];
  App.saveNow(); App.render();
});
App.action('goals.del', function(d){
  var list=goalsOf(d.age||curAge());
  if(!confirm('删除这个目标？')) return;
  list.splice(+d.i,1); App.saveNow(); App.render();
});
App.action('goals.up', function(d){
  var l=goalsOf(d.age||curAge()), i=+d.i; if(i<=0) return;
  var t=l[i]; l[i]=l[i-1]; l[i-1]=t; App.saveNow(); App.render();
});
App.action('goals.down', function(d){
  var l=goalsOf(d.age||curAge()), i=+d.i; if(i>=l.length-1) return;
  var t=l[i]; l[i]=l[i+1]; l[i+1]=t; App.saveNow(); App.render();
});
App.action('goals.pick', function(d){
  var age=d.age||curAge();
  var g=goalsOf(age)[+d.i]; if(!g) return;
  d.age=age;
  g.projs=g.projs||[];
  var projs=App.db.projects.filter(function(x){ return !x.archived; });
  var body='<div class="jumpbox"><div class="jh">这个目标由哪些项目支撑</div>'
    +projs.slice(0,60).map(function(x){
      var on=g.projs.indexOf(x.uid)>=0;
      return '<button data-act="goals.toggle" data-age="'+d.age+'" data-i="'+d.i+'" data-uid="'+x.uid+'">'+(on?'✓ ':'')+U.esc(x.name)+'</button>';
    }).join('')+'</div>';
  App.modal.open({title:'选项目',body:body});
});
App.action('goals.toggle', function(d){
  var age=d.age||curAge();
  var g=goalsOf(age)[+d.i]; if(!g) return;
  d.age=age;
  g.projs=g.projs||[];
  var p=g.projs.indexOf(d.uid);
  if(p>=0) g.projs.splice(p,1); else g.projs.push(d.uid);
  var proj=P.byId(d.uid);
  if(proj){ proj.goals=proj.goals||[]; if(proj.goals.indexOf(g.uid)<0) proj.goals.push(g.uid); }
  App.saveNow(); App.actions['goals.pick']({age:d.age,i:+d.i}); App.render();
});
})();
