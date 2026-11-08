
(function(){
'use strict';
var SEED=window.LIFEOS_SEED, SRC=window.MMAP_SOURCES||[], ATOMS=window.MMAP_ATOMS||[], TAX=window.TAXONOMY||[];
var BASE='C:/Users/龙猫/Documents/Codex/2026-10-31/bv1te42157qz/outputs/';
var LS='lifeos.v2';

/* ---------- store ---------- */
function clone(o){return JSON.parse(JSON.stringify(o));}
var db=null;
try{db=JSON.parse(localStorage.getItem(LS)||'null');}catch(e){}
if(!db||!db.mindsets){
  db=clone(SEED);
  db.diary={}; db.checks={}; db.mastered={}; db.route='today';
}
db.diary=db.diary||{}; db.checks=db.checks||{}; db.mastered=db.mastered||{};
var saveT;
function save(){ clearTimeout(saveT); saveT=setTimeout(function(){ try{localStorage.setItem(LS,JSON.stringify(db));}catch(e){} },250); }
function todayKey(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function dayNo(){ var s=new Date(db.profile.start), n=Math.floor((new Date()-s)/86400000)+1; return n>0?n:1; }
function uid(){ return 'x'+Math.random().toString(36).slice(2,8); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
var view=document.getElementById('view');

/* ---------- modal ---------- */
var modal=document.getElementById('modal'), mtext=document.getElementById('mtext'), mtitle=document.getElementById('mtitle');
var cbSave=null;
function edit(title, value, cb){
  mtitle.textContent=title; mtext.value=value||''; cbSave=cb;
  modal.classList.add('on'); document.getElementById('mask').classList.add('on');
  setTimeout(function(){mtext.focus();},50);
}
function closeModal(){ modal.classList.remove('on'); document.getElementById('mask').classList.remove('on'); cbSave=null; }
document.getElementById('mcancel').onclick=closeModal;
document.getElementById('msave').onclick=function(){ var v=mtext.value.trim(); if(cbSave) cbSave(v); closeModal(); };
document.getElementById('mask').onclick=function(){ closeModal(); closeDrawer(); };

/* ---------- toast ---------- */
var tt;
function toast(m){ var e=document.createElement('div'); e.className='toast'; e.textContent=m; document.body.appendChild(e); clearTimeout(tt); tt=setTimeout(function(){e.remove();},1300); }

/* ---------- library outline ---------- */
var byM={}; SRC.forEach(function(s){byM[s.m]=s;});
var OUT={}, stacks={};
ATOMS.forEach(function(a){
  if(!stacks[a.m]){ var s=byM[a.m]; if(!s) return; stacks[a.m]=[{t:s.t,d:0,children:[]}]; }
  var st=stacks[a.m], p=st[a.d-1]; if(!p) return;
  var n={t:a.t,d:a.d,children:[]}; p.children.push(n); st[a.d]=n; st.length=a.d+1;
});
Object.keys(stacks).forEach(function(m){OUT[m]=stacks[m][0];});

var drawer=document.getElementById('drawer');
function openSource(m){
  var s=byM[m]; if(!s) return;
  document.getElementById('dm').textContent=s.m+(s.bv?' · '+s.bv:'');
  document.getElementById('dt').textContent=s.t;
  var html='<div>'+(s.bv?'<a class="dbtn" target="_blank" href="https://www.bilibili.com/video/'+s.bv+'">打开 B 站</a>':'')+
    '<a class="dbtn" target="_blank" href="file:///'+encodeURI(BASE+s.f)+'">本地导图</a>'+
    '<button class="dbtn" id="cp">复制路径</button></div><div class="ol">';
  (function walk(x,d){
    if(d>0) html+='<div class="o" data-t="'+esc(x.t)+'" style="padding-left:'+((d-1)*14)+'px">'+esc(x.t)+'</div>';
    x.children.forEach(function(c){walk(c,d+1);});
  })(OUT[m]||{children:[]},0);
  html+='</div>';
  var db2=document.getElementById('db'); db2.innerHTML=html; db2.scrollTop=0;
  db2.querySelectorAll('.o').forEach(function(e){ e.onclick=function(){ copy(e.dataset.t); }; });
  var cp=document.getElementById('cp'); if(cp) cp.onclick=function(){ copy(BASE+s.f); };
  drawer.classList.add('on');
}
function closeDrawer(){ drawer.classList.remove('on'); }
function copy(t){ try{navigator.clipboard.writeText(t);}catch(e){} toast('已复制'); }

/* ---------- nav ---------- */
function route(){ var h=(location.hash||'#today').slice(1); return h||'today'; }
document.getElementById('nav').addEventListener('click',function(e){
  var a=e.target.closest('a'); if(!a) return;
  // hashchange handles render
});
function setNav(r){
  document.querySelectorAll('.nav a').forEach(function(a){ a.classList.toggle('on',a.dataset.r===r); });
}

/* ================= TODAY ================= */
function renderToday(){
  var t=todayKey(), d=db.plans.day, done=d.filter(function(x){return x.done;}).length;
  var mi=(dayNo()-1)%db.mindsets.length, m=db.mindsets[mi];
  var checks=db.checks[t]=db.checks[t]||{};
  var h='<h1>今日</h1><div class="sub">'+t+' · 第 '+dayNo()+' 天 · 一切从这一页开始，不看别的页。</div>';
  h+='<div class="hero"><div class="s">当前阶段</div><div class="n">'+esc(db.profile.stage)+'</div>'+
     '<div class="th">'+esc(db.profile.theme)+'</div>'+
     '<div class="d">今日三件事完成 '+done+'/'+d.length+' · 心态练 #'+m.id+' · 准则打卡</div></div>';

  h+='<h2>今日三件事<small>'+done+'/'+d.length+'</small><span class="ln"></span></h2><div class="card">';
  d.forEach(function(it){
    h+='<div class="row" data-act="toggle-day" data-id="'+it.id+'"><div class="chk '+(it.done?'on':'')+'"></div>'+
       '<div class="t '+(it.done?'done':'')+'">'+esc(it.t)+'</div><button class="icon" data-act="del-day" data-id="'+it.id+'">✕</button></div>';
  });
  h+='<button class="addbtn" data-act="add-day">+ 加一件事（写具体动作，不写「努力」）</button></div>';

  h+='<div class="two">';
  h+='<div><h2>成功日记<small>今天哪三件小事做成了</small><span class="ln"></span></h2>'+
     '<div class="card"><textarea class="line big" id="diary" placeholder="1. 我开口问了…&#10;2. 我投了 3 家…&#10;3. 我按时睡了…">'+esc(db.diary[t]||'')+'</textarea></div></div>';

  h+='<div><h2>今日心态<small>按编号背</small><span class="ln"></span></h2><div class="card">'+
     '<div style="display:flex;gap:8px;align-items:baseline"><span style="color:var(--blue);font-weight:600">#'+m.id+'</span><span style="font-size:15px;font-weight:600">'+esc(m.name)+'</span></div>'+
     '<div style="font-size:13.5px;color:var(--tx2);margin-top:6px">'+esc(m.one)+'</div>'+
     '<div style="font-family:\'Songti SC\',Georgia,serif;font-size:13.5px;line-height:1.95;color:#f4f0e8;border-left:2px solid rgba(122,162,255,.4);padding-left:10px;margin-top:10px">「'+esc(m.raw)+'」</div>'+
     '<div style="font-size:12.5px;color:var(--tx3);margin-top:8px">'+esc(m.how)+'</div>'+
     '<div style="margin-top:12px"><button class="btn sm" data-act="master" data-id="'+m.id+'">'+(db.mastered[m.id]?'已掌握 ✓':'标记已掌握')+'</button> '+
     '<a class="btn sm" href="#minds">看全部 30 条</a></div></div></div>';
  h+='</div>';

  h+='<h2>今日准则<small>做到一条勾一条</small><span class="ln"></span></h2><div class="card">';
  db.rules.forEach(function(r){
    var on=checks[r.id];
    h+='<div class="row" data-act="check-rule" data-id="'+r.id+'"><div class="chk '+(on?'on':'')+'"></div>'+
       '<div class="t '+(on?'done':'')+'"><b style="color:var(--tx2)">'+esc(r.if)+'</b> → '+esc(r.then)+' <span class="meta">#'+r.ref+'</span></div></div>';
  });
  h+='</div>';
  view.innerHTML=h;

  var ta=document.getElementById('diary');
  if(ta) ta.addEventListener('input',function(){ db.diary[t]=ta.value; save(); });
}

/* ================= GOALS ================= */
function renderGoals(){
  var g=db.goals;
  var h='<h1>目标</h1><div class="sub">三层就够：人生（10 年）→ 本年 → 本月。每一层必须能回答「怎么知道做到了」。</div>';
  [['life','人生目标','10 年尺度，不超过 3 条'],['year','本年目标','今年结束时能验收的'],['month','本月目标','本月结束时能验收的']].forEach(function(x){
    h+='<h2>'+x[1]+'<small>'+x[2]+'</small><span class="ln"></span></h2><div class="card">';
    g[x[0]].forEach(function(it){
      h+='<div class="row"><div class="t">'+esc(it.t)+(it.why?' <span class="meta">'+esc(it.why)+'</span>':'')+'</div>'+
         '<button class="icon" data-act="edit-goal" data-g="'+x[0]+'" data-id="'+it.id+'">✎</button>'+
         '<button class="icon" data-act="del-goal" data-g="'+x[0]+'" data-id="'+it.id+'">✕</button></div>';
    });
    h+='<button class="addbtn" data-act="add-goal" data-g="'+x[0]+'">+ 添加</button></div>';
  });
  view.innerHTML=h;
}

/* ================= PLANS ================= */
var planTab='week';
function renderPlans(){
  var tabs=[['year','年'],['month','月'],['week','周'],['day','日']];
  var h='<h1>计划</h1><div class="sub">四层嵌套：年定方向、月定重点、周定取舍、日定动作。日计划就是「今日三件事」。</div>';
  h+='<div style="display:flex;gap:6px;margin-bottom:16px">'+tabs.map(function(t){
    return '<button class="btn '+(planTab===t[0]?'pri':'')+'" data-act="tab-plan" data-k="'+t[0]+'">'+t[1]+'</button>';
  }).join('')+'</div><div class="card">';
  var arr=db.plans[planTab]||[];
  arr.forEach(function(it){
    h+='<div class="row"><div class="t '+(it.done?'done':'')+'">'+esc(it.t)+'</div>'+
       '<button class="icon" data-act="edit-plan" data-k="'+planTab+'" data-id="'+it.id+'">✎</button>'+
       '<button class="icon" data-act="del-plan" data-k="'+planTab+'" data-id="'+it.id+'">✕</button></div>';
  });
  h+='<button class="addbtn" data-act="add-plan" data-k="'+planTab+'">+ 添加</button></div>';
  h+='<div class="sub" style="margin-top:16px">规则：年计划不超过 5 条；周计划不超过 5 条；日计划不超过 3 条。超了就是在骗自己。</div>';
  view.innerHTML=h;
}

/* ================= PROJECTS ================= */
var openProj=null;
function renderProjects(){
  var h='<h1>项目</h1><div class="sub">凡是需要持续执行、有验收标准的，都是项目。点开看阶段、动作与关联心态。</div>';
  h+='<div class="pgrid">';
  db.projects.forEach(function(p){
    var total=p.acts.length, done=p.acts.filter(function(a){return a.done;}).length;
    h+='<div class="pcard" data-act="open-proj" data-id="'+p.id+'">'+
      '<div class="nm">'+esc(p.name)+'</div>'+
      '<div class="m"><span class="tag b">'+esc(p.type)+'</span><span class="tag">'+esc(p.cycle)+'</span><span class="tag '+(p.status==='进行中'?'g':'')+'">'+esc(p.status)+'</span></div>'+
      '<div class="bar"><i style="width:'+(total?done/total*100:0)+'%"></i></div>'+
      '<div class="m" style="justify-content:space-between"><span>'+done+'/'+total+' 动作</span><span>'+p.stages.length+' 阶段</span></div></div>';
  });
  h+='</div>';
  if(openProj){
    var p=db.projects.filter(function(x){return x.id===openProj;})[0];
    if(p) h+=projDetail(p);
  }
  view.innerHTML=h;
}
function projDetail(p){
  var h='<h2>'+esc(p.name)+'<small>详情</small><span class="ln"></span></h2><div class="card">';
  h+='<div style="font-size:13px;color:var(--tx2)">'+esc(p.why)+'</div>';
  h+='<h2 style="margin-top:22px">阶段<span class="ln"></span></h2>';
  p.stages.forEach(function(s){ h+='<div class="row"><div class="t"><b style="color:var(--orange)">'+esc(s.t)+'</b> · '+esc(s.d)+'</div></div>'; });
  h+='<h2 style="margin-top:22px">动作<span class="ln"></span></h2>';
  p.acts.forEach(function(a,i){
    h+='<div class="row"><div class="chk '+(a.done?'on':'')+'" data-act="proj-act" data-id="'+p.id+'" data-i="'+i+'"></div><div class="t '+(a.done?'done':'')+'">'+esc(a.t)+'</div></div>';
  });
  h+='<h2 style="margin-top:22px">关联心态<span class="ln"></span></h2><div style="display:flex;gap:8px;flex-wrap:wrap">';
  p.minds.forEach(function(id){ var m=db.mindsets.filter(function(x){return x.id===id;})[0]; if(m) h+='<a class="btn sm" href="#minds">#'+m.id+' '+esc(m.name)+'</a>'; });
  h+='</div><h2 style="margin-top:22px">关联技能<span class="ln"></span></h2><div>'+p.skills.map(function(s){return '<span class="tag" style="margin-right:6px">'+esc(s)+'</span>';}).join('')+'</div>';
  h+='</div>';
  return h;
}

/* ================= MINDS ================= */
var openMind=null, recite=false;
function renderMinds(){
  var h='<h1>心态 · 30 条</h1><div class="sub">按地基性排序，编号即背诵顺序。<b>一句话</b>是你能背出来的，<b>原句</b>是它在你导图里的出处。点一行展开。</div>';
  h+='<div style="display:flex;gap:8px;margin-bottom:14px"><button class="btn '+(recite?'pri':'')+'" data-act="recite">'+(recite?'背诵模式：开（点行显示）':'背诵模式：关')+'</button>'+
     '<span class="sub" style="margin:8px 0 0">已掌握 '+Object.keys(db.mastered).length+'/30</span></div>';
  h+='<div class="mtable">';
  db.mindsets.forEach(function(m){
    var open=openMind===m.id, mas=db.mastered[m.id];
    h+='<div class="mrow '+(open?'on':'')+'" data-act="open-mind" data-id="'+m.id+'">'+
      '<span class="no">#'+m.id+'</span><span class="nm">'+esc(m.name)+'</span>'+
      '<span class="one '+(recite&&!open?'hide':'')+'">'+(recite&&!open?'· · · · · · 点开回忆':esc(m.one))+'</span>'+
      '<span class="mdot '+(mas?'on':'')+'">'+(mas?'● 已掌握':'○')+'</span></div>';
    if(open){
      h+='<div class="mdet open"><div class="q">「'+esc(m.raw)+'」</div><div>'+esc(m.how)+'</div>'+
         '<div style="margin-top:10px;font-size:11.5px;color:var(--tx4)">出处：'+m.refs.map(function(r){return '<a href="#" data-act="src" data-m="'+r+'" style="color:var(--blue)">'+r+'</a>';}).join(' · ')+'</div>'+
         '<div style="margin-top:12px"><button class="btn sm" data-act="master" data-id="'+m.id+'">'+(mas?'取消已掌握':'标记已掌握')+'</button></div></div>';
    }
  });
  h+='</div>';
  view.innerHTML=h;
}

/* ================= MODELS ================= */
function renderModels(){
  var h='<h1>思维方式 · 12 条</h1><div class="sub">心态回答「敢不敢」，思维回答「怎么想」。一条模型 = 一个提问方式。</div>';
  db.models.forEach(function(m){
    h+='<div class="card"><div style="font-size:14px;font-weight:600">'+esc(m.name)+'</div>'+
       '<div style="font-size:13px;color:var(--tx2);margin-top:4px">'+esc(m.one)+'</div>'+
       '<div style="font-size:12.5px;color:var(--tx3);margin-top:6px">用法：'+esc(m.use)+'</div>'+
       '<div style="font-size:11px;margin-top:8px"><a href="#" data-act="src" data-m="'+m.ref+'" style="color:var(--blue)">'+m.ref+'</a></div></div>';
  });
  view.innerHTML=h;
}

/* ================= RULES ================= */
function renderRules(){
  var t=todayKey(), c=db.checks[t]=db.checks[t]||{};
  var h='<h1>执行准则 · 15 条</h1><div class="sub">if → then。不要背，改成「遇到 X 就做 Y」，做到一条勾一条。今天勾了几条？</div>';
  db.rules.forEach(function(r){
    var on=c[r.id];
    h+='<div class="card" style="padding:14px 18px"><div class="row" style="padding:0;border:0">'+
       '<div class="chk '+(on?'on':'')+'" data-act="check-rule" data-id="'+r.id+'"></div>'+
       '<div class="t"><b style="color:var(--tx)">'+esc(r.if)+'</b> <span style="color:var(--tx4)">→</span> '+esc(r.then)+'</div>'+
       '<a class="tag b" href="#minds" style="text-decoration:none">#'+r.ref+'</a></div></div>';
  });
  view.innerHTML=h;
}

/* ================= LIBRARY ================= */
var libQ='';
function renderLibrary(){
  var h='<h1>资料库</h1><div class="sub">'+SRC.length+' 张导图 · '+ATOMS.length+' 条原句。这里是「查」，不是「读」；只在需要时搜一句。</div>';
  h+='<input class="line" id="libq" placeholder="搜任意一句：边界 / 面试 / 提肛 / 被攻击" value="'+esc(libQ)+'">';
  if(libQ.trim()){
    var res=[],q=libQ.trim();
    for(var i=0;i<ATOMS.length&&res.length<200;i++){ if(ATOMS[i].t.indexOf(q)>=0) res.push(ATOMS[i]); }
    h+='<div class="sub" style="margin:14px 0 6px">命中 '+res.length+(res.length>=200?'+':'')+' 条</div>';
    res.forEach(function(a){ h+='<div class="lrow" data-act="src" data-m="'+a.m+'"><div class="m">'+a.m+'</div><div>'+esc(a.t)+'</div></div>'; });
  } else {
    h+='<div class="sub" style="margin-top:24px">按分类浏览</div>';
    TAX.forEach(function(top){
      h+='<div style="margin-bottom:8px"><div style="font-size:13px;font-weight:600;padding:8px 0">'+esc(top.name)+' <span class="meta">'+top.n+'</span></div>';
      top.children.forEach(function(sub){
        h+='<div style="font-size:12px;color:var(--tx3);padding:3px 0">'+esc(sub.name)+
          '：'+sub.children.filter(function(l){return l.refs.length;}).map(function(l){return '<a href="#" data-act="list" data-id="'+esc(l.id)+'" style="color:var(--tx2);text-decoration:none;margin-right:8px">'+esc(l.name)+'</a>';}).join('')+'</div>';
      });
      h+='</div>';
    });
  }
  view.innerHTML=h;
  var q=document.getElementById('libq');
  if(q){ q.addEventListener('input',function(){ libQ=q.value; renderLibrary(); q.focus(); q.setSelectionRange(q.value.length,q.value.length); }); }
}

/* ================= DATA ================= */
function renderData(){
  var h='<h1>数据 / 说明</h1>';
  h+='<h2>怎么用<span class="ln"></span></h2><div class="card" style="line-height:2">'+
     '<div>1. 每天只打开「今日」这一页：三件事 → 成功日记 → 一条心态 → 准则打卡。</div>'+
     '<div>2. 每周日 20:30：把「计划 › 周」改成下周 3–5 件，再拆成「日」。</div>'+
     '<div>3. 心态按编号背：先背 #01–#10（行动 + 边界），够用 80% 场景。</div>'+
     '<div>4. 项目只允许 1 个「进行中」的主项目，其他标「未开始」。</div>'+
     '<div>5. 数据全部存在这台电脑的浏览器里（localStorage），换浏览器前先导出。</div></div>';
  h+='<h2>数据<span class="ln"></span></h2><div class="card">'+
     '<button class="btn pri" id="exp">导出 JSON 备份</button> '+
     '<label class="btn" style="display:inline-block">导入备份<input type="file" id="imp" accept=".json" style="display:none"></label> '+
     '<button class="btn" id="reset" style="color:var(--red)">恢复初始模板</button>'+
     '<div class="sub" style="margin-top:10px">当前：'+Object.keys(db.diary).length+' 天日记 · '+db.projects.length+' 个项目 · '+Object.keys(db.mastered).length+' 条心态已掌握</div></div>';
  view.innerHTML=h;
  document.getElementById('exp').onclick=function(){
    var blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});
    var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='lifeos-'+todayKey()+'.json'; a.click();
  };
  document.getElementById('imp').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var r=new FileReader(); r.onload=function(){ try{ db=JSON.parse(r.result); save(); render(); toast('已导入'); }catch(err){ toast('文件格式不对'); } }; r.readAsText(f);
  };
  document.getElementById('reset').onclick=function(){
    if(!confirm('恢复初始模板会覆盖当前所有编辑，确定？')) return;
    db=clone(SEED); db.diary={};db.checks={};db.mastered={}; save(); render(); toast('已恢复');
  };
}

/* ================= router ================= */
function render(){
  var r=route(); setNav(r);
  if(r==='today') renderToday();
  else if(r==='goals') renderGoals();
  else if(r==='plans') renderPlans();
  else if(r==='projects') renderProjects();
  else if(r==='minds') renderMinds();
  else if(r==='models') renderModels();
  else if(r==='rules') renderRules();
  else if(r==='library') renderLibrary();
  else if(r==='data') renderData();
  else renderToday();
  updateCounts();
  window.scrollTo({top:0});
}
function updateCounts(){
  var d=db.plans.day, n=d.filter(function(x){return x.done;}).length;
  var e=document.getElementById('n-today'); if(e) e.textContent=n+'/'+d.length;
  var p=document.getElementById('n-proj'); if(p) p.textContent=db.projects.length;
  var pl=document.getElementById('n-plans'); if(pl) pl.textContent=db.plans.week.length;
}

/* ================= actions ================= */
document.addEventListener('click',function(e){
  var el2=e.target.closest('[data-act]'); if(!el2) return;
  var act=el2.dataset.act;
  if(act==='src'){ e.preventDefault(); openSource(el2.dataset.m); return; }
  if(act==='list'){
    e.preventDefault();
    var lid=el2.dataset.id, refs=[];
    TAX.forEach(function(t){t.children.forEach(function(s){s.children.forEach(function(l){ if(l.id===lid) refs=l.refs; });});});
    var html=refs.map(function(m){return '<div class="lrow" data-act="src" data-m="'+m+'"><div class="m">'+m+'</div><div>'+esc(byM[m]?byM[m].t:'')+'</div></div>';}).join('');
    document.getElementById('dm').textContent='列表'; document.getElementById('dt').textContent=el2.textContent+' · '+refs.length+' 张';
    document.getElementById('db').innerHTML=html||'<div class="sub">空</div>'; drawer.classList.add('on'); return;
  }
  if(act==='toggle-day'){
    var it=db.plans.day.filter(function(x){return x.id===el2.dataset.id;})[0]; if(it){ it.done=!it.done; save(); render(); } return;
  }
  if(act==='add-day'){ edit('新增今日动作','',function(v){ if(v){ db.plans.day.push({id:uid(),t:v,done:false}); save(); render(); } }); return; }
  if(act==='del-day'){ db.plans.day=db.plans.day.filter(function(x){return x.id!==el2.dataset.id;}); save(); render(); return; }
  if(act==='add-goal'){ var g=el2.dataset.g; edit('新增目标','',function(v){ if(v){ db.goals[g].push({id:uid(),t:v,why:''}); save(); render(); } }); return; }
  if(act==='edit-goal'){ var g2=el2.dataset.g,it2=db.goals[g2].filter(function(x){return x.id===el2.dataset.id;})[0]; if(it2) edit('编辑目标',it2.t,function(v){ if(v){ it2.t=v; save(); render(); } }); return; }
  if(act==='del-goal'){ var g3=el2.dataset.g; db.goals[g3]=db.goals[g3].filter(function(x){return x.id!==el2.dataset.id;}); save(); render(); return; }
  if(act==='tab-plan'){ planTab=el2.dataset.k; renderPlans(); return; }
  if(act==='add-plan'){ var k=el2.dataset.k; edit('新增计划','',function(v){ if(v){ db.plans[k].push({id:uid(),t:v,done:false}); save(); render(); } }); return; }
  if(act==='edit-plan'){ var k2=el2.dataset.k,it3=db.plans[k2].filter(function(x){return x.id===el2.dataset.id;})[0]; if(it3) edit('编辑计划',it3.t,function(v){ if(v){ it3.t=v; save(); render(); } }); return; }
  if(act==='del-plan'){ var k3=el2.dataset.k; db.plans[k3]=db.plans[k3].filter(function(x){return x.id!==el2.dataset.id;}); save(); render(); return; }
  if(act==='open-proj'){ openProj=(openProj===el2.dataset.id)?null:el2.dataset.id; renderProjects(); window.scrollTo({top:document.body.scrollHeight}); return; }
  if(act==='proj-act'){ var p=db.projects.filter(function(x){return x.id===el2.dataset.id;})[0]; if(p){ var a=p.acts[+el2.dataset.i]; a.done=!a.done; save(); renderProjects(); } return; }
  if(act==='open-mind'){ openMind=(openMind===el2.dataset.id)?null:el2.dataset.id; renderMinds(); return; }
  if(act==='master'){ var id=el2.dataset.id; db.mastered[id]=!db.mastered[id]; save(); render(); return; }
  if(act==='recite'){ recite=!recite; renderMinds(); return; }
  if(act==='check-rule'){ var t=todayKey(); db.checks[t]=db.checks[t]||{}; var rid=el2.dataset.id; db.checks[t][rid]=!db.checks[t][rid]; save(); render(); return; }
});

window.addEventListener('hashchange',render);
window.__OS={render:render,db:db,setHash:function(h){location.hash=h;}};
render();
})();
