(function(){
'use strict';
var App = window.App;
var U = App.util, P = App.proj;
var V = App.views.review = {};

/* 最后活动时间：项目树节点数 + 完成记录里最近一条 */
function lastActivity(p){
  var t=0;
  (p.wins||[]).forEach(function(w){ if(w.at>t) t=w.at; });
  (App.db.wins||{});
  Object.keys(App.db.wins||{}).forEach(function(k){
    (App.db.wins[k]||[]).forEach(function(w){
      if(w.t&&w.t.indexOf(p.name)>=0&&w.at>t) t=w.at;
    });
  });
  if(p.pausedAt&&p.pausedAt>t) t=p.pausedAt;
  return t;
}
function daysAgo(ts){
  if(!ts) return '—';
  var d=Math.floor((Date.now()-ts)/86400000);
  return d<=0?'今天':(d+' 天前');
}
function actionCount(p){
  var n=0;
  Object.keys(App.db.wins||{}).forEach(function(k){
    (App.db.wins[k]||[]).forEach(function(w){ if(w.t&&w.t.indexOf(p.name)>=0) n++; });
  });
  return n;
}

function weekRows(){
  var d=App.db.plans.week;
  return d.map(function(x,i){
    return '<div class="chk" data-act="rev.week-toggle" data-i="'+i+'">'
      +'<span class="box'+(x.done?' on':'')+'"></span>'
      +'<span class="txt'+(x.done?' done':'')+'">'+U.esc(x.t)+'</span>'
      +'<button data-act="rev.week-del" data-i="'+i+'">×</button></div>';
  }).join('')||'<div class="muted">还没写本周计划</div>';
}

function projectTable(){
  var arr=App.db.projects.filter(function(p){ return !p.archived; });
  if(!arr.length) return '<div class="muted">还没有项目</div>';
  var rows=arr.slice(0,40).map(function(p){
    var last=lastActivity(p), d=last?Math.floor((Date.now()-last)/86400000):9999;
    var st=d>=14?'stalled':(d>=7?'slow':'running');
    var label={running:'在跑',slow:'慢',stalled:'停摆'}[st];
    return '<div class="rvrow '+st+'">'
      +'<span class="rvname">'+U.esc(p.name)+'</span>'
      +'<span class="rvtag">'+((p.tags||[]).join('/')||'—')+'</span>'
      +'<span class="rvact">'+actionCount(p)+'</span>'
      +'<span class="rvlast">'+daysAgo(last)+'</span>'
      +'<span class="rvst">'+label+'</span>'
      +'<span class="rvbtns">'
      +(st==='stalled'?'<button data-act="rev.archive" data-id="'+p.uid+'">归档</button>':'')
      +'<button data-act="rev.reset" data-id="'+p.uid+'">设当前</button>'
      +'</span></div>';
  }).join('');
  return '<div class="rvtable"><div class="rvhead"><span>项目</span><span>年龄</span><span>动作</span><span>最近</span><span>状态</span><span></span></div>'+rows+'</div>';
}

V.render = function(){
  var wk=U.weekKey();
  var rv=App.db.review.weeks[wk]||{};
  var log=(App.db.review.log||[]).slice().sort(function(a,b){ return (b.at||0)-(a.at||0); }).slice(0,8);
  var lastChange='';
  var keys=Object.keys(App.db.review.weeks).sort().reverse();
  for(var i=0;i<keys.length;i++){
    if(keys[i]!==wk&&App.db.review.weeks[keys[i]].change){ lastChange=App.db.review.weeks[keys[i]].change; break; }
  }

  return '<div class="pagehead"><h2>复盘</h2><span class="muted">每周只做三个决定</span>'
    +'<button class="helpbtn2" data-act="help.page" data-v="review" title="本页说明">?</button></div>'

    +'<section class="sect"><h3>本周 3 件</h3><div class="list">'+weekRows()+'</div>'
    +'<div class="cap"><input id="weekInput" placeholder="加一件本周要做的事"><button data-act="rev.week-add">加</button></div>'
    +'</section>'

    +'<section class="sect"><h3>本周三个决定</h3>'
    +'<label class="field"><span>① 删一个：这周哪个项目不做了（填项目名）</span><input id="rv_del" value="'+U.esc(rv.del||'')+'" placeholder="项目名，可空"></label>'
    +'<label class="field"><span>② 改一条：哪个动作不现实，改成什么</span><textarea id="rv_change" rows="2">'+U.esc(rv.change||'')+'</textarea></label>'
    +'<label class="field"><span>③ 定一个：下周唯一要推进的结果</span><input id="rv_one" value="'+U.esc(rv.one||'')+'" placeholder="一句话"></label>'
    +'<label class="field"><span>做成了什么</span><textarea id="rv_done" rows="2">'+U.esc(rv.done||'')+'</textarea></label>'
    +'<label class="field"><span>卡在哪</span><textarea id="rv_stuck" rows="2">'+U.esc(rv.stuck||'')+'</textarea></label>'
    +'<div class="cap"><button data-act="rev.save">保存本周复盘</button><span class="muted">'+wk+'</span></div>'
    +'</section>'

    +'<section class="sect"><h3>上周我改的那条，现在怎么样</h3>'
    +(lastChange?'<div class="muted">上周：'+U.esc(lastChange)+'</div>':'<div class="muted">还没有上周记录</div>')
    +'<label class="field"><span>结果</span><input id="rv_last" value="'+U.esc(rv.last||'')+'" placeholder="有效 / 无效 / 还没试"></label>'
    +'</section>'

    +'<section class="sect"><h3>在动 / 停摆</h3><div class="muted">停摆超过 14 天必须处理：归档或重新设当前</div>'
    +projectTable()+'</section>'

    +'<section class="sect"><h3>心得（一条一条，按时间倒序）</h3>'
    +'<input id="logInput" placeholder="一句心得，例如：把动作砍到 2 分钟之后，真的开始了">'
    +'<div class="cap"><button data-act="rev.log-add">记一条</button></div>'
    +'<div class="loglist">'+(log.length?log.map(function(x){
      return '<div class="logrow"><span class="logwk">'+U.esc(x.wk||'')+'</span><span class="logt">'+U.esc(x.t)+'</span>'
        +'<button data-act="rev.log-del" data-id="'+x.id+'">×</button></div>';
    }).join(''):'<div class="muted">还没有心得</div>')+'</div>'
    +'</section>';
};
V.bind = function(){
  ['weekInput'].forEach(function(id){
    var el=U.$(id);
    if(el) el.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['rev.week-add'](); } });
  });
  var lg=U.$('logInput');
  if(lg) lg.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); App.actions['rev.log-add'](); } });
};

App.action('rev.save', function(){
  var wk=U.weekKey();
  App.db.review.weeks[wk]={
    del:(U.$('rv_del')||{}).value||'',
    change:(U.$('rv_change')||{}).value||'',
    one:(U.$('rv_one')||{}).value||'',
    done:(U.$('rv_done')||{}).value||'',
    stuck:(U.$('rv_stuck')||{}).value||'',
    last:(U.$('rv_last')||{}).value||'',
    at:Date.now()
  };
  App.saveNow(); U.toast('复盘已保存'); App.render();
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
  App.db.plans.week.splice(+d.i,1); App.saveNow(); App.render();
});
App.action('rev.log-add', function(){
  var el=U.$('logInput'); if(!el) return;
  var t=el.value.trim(); if(!t) return;
  App.db.review.log=App.db.review.log||[];
  App.db.review.log.push({id:U.uid('lg'),t:t,wk:U.weekKey(),at:Date.now()});
  App.saveNow(); App.render();
});
App.action('rev.log-del', function(d){
  App.db.review.log=(App.db.review.log||[]).filter(function(x){ return x.id!==d.id; });
  App.saveNow(); App.render();
});
App.action('rev.archive', function(d){
  var p=P.byId(d.id); if(!p) return;
  p.archived=true;
  App.db.active=App.db.active.filter(function(x){ return x!==d.id; });
  if(App.db.current===d.id) App.db.current=null;
  App.saveNow(); App.render(); U.toast('已归档');
});
App.action('rev.reset', function(d){
  if(!P.byId(d.id)) return;
  App.db.current=d.id;
  if(App.db.active.indexOf(d.id)<0) App.db.active.push(d.id);
  App.saveNow(); App.render(); U.toast('已设为当前');
});
})();
