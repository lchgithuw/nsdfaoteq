(function(){
'use strict';
var SEED=window.LIFEOS_SEED, SRC=window.MMAP_SOURCES||[], ATOMS=window.MMAP_ATOMS||[], TAX=window.TAXONOMY||[];
var BASE=(function(){ var p=decodeURI(location.pathname||''); p=p.replace(/\/[^\/]*$/,'').replace(/^\//,'').replace(/\/legacy$/,''); return p+'/mindmaps/'; })();
var LS='lifeos.v3';

/* ---------------- store ---------------- */
function clone(o){return JSON.parse(JSON.stringify(o));}
var db=null, FRESH=false;
try{ db=JSON.parse(localStorage.getItem(LS)||'null'); }catch(e){}
if(!db||db.v!==3){
  FRESH=true;
  var old=null; try{ old=JSON.parse(localStorage.getItem('lifeos.v2')||'null'); }catch(e){}
  db=clone(SEED);
  db.diary=(old&&old.diary)||{}; db.checks=(old&&old.checks)||{}; db.mastered=(old&&old.mastered)||{};
}
db.diary=db.diary||{}; db.checks=db.checks||{}; db.mastered=db.mastered||{}; db.hidden=db.hidden||[];
db.feats=db.feats||[]; db.achieve=db.achieve||[]; db.wins=db.wins||{}; db.execRules=db.execRules||[];
if(!db.execGuide && window.EXEC_GUIDE) db.execGuide=clone(window.EXEC_GUIDE);
if(db.execGuide) db.execGuide.stages=db.execGuide.stages||[];
// 旧数据分类迁移
var FIX={p1:'职业',p2:'商业',p3:'沟通',p4:'身体',p5:'关系',p6:'商业',p7:'学习',p8:'学习'};
db.goals=db.goals||{};
['life','age25','age28','age30','age35','year','month'].forEach(function(k){ db.goals[k]=db.goals[k]||[]; });
db.plans=db.plans||{};
db.plans.y2026=db.plans.y2026||[]; db.plans.y2027=db.plans.y2027||[];
db.projects.forEach(function(p){ if(FIX[p.uid]&&p.cat!==FIX[p.uid]) p.cat=FIX[p.uid]; p.content=p.content||[]; });
var BUNDLE_VER=(SEED.bundle||'1');
/* 合并规则：只追加「本地没有的 uid」，绝不覆盖本地已有条目和相关用户字段 */
function mergeNew(){
  var added=[];
  ['mindsets','models','methods'].forEach(function(k){
    var arr=db[k]||[]; db[k]=arr;
    (SEED[k]||[]).forEach(function(it){
      if(!arr.some(function(x){return x.uid===it.uid;})){ arr.push(clone(it)); added.push(k+'/'+it.uid); }
    });
  });
  (SEED.projects||[]).forEach(function(p){
    var exists=db.projects.some(function(x){return x.uid===p.uid;});
    if(!exists && db.hidden.indexOf(p.uid)<0){ db.projects.push(clone(p)); added.push('projects/'+p.uid); }
  });
  (window.AUTO_PROJECTS||[]).forEach(function(p){
    var exists=db.projects.some(function(x){return x.uid===p.uid;});
    if(!exists && db.hidden.indexOf(p.uid)<0){ db.projects.push(clone(p)); added.push('projects/'+p.uid); }
  });
  (window.EXEC_RULES||[]).forEach(function(r){
    if(!db.execRules.some(function(x){return x.uid===r.uid;})){ db.execRules.push(clone(r)); added.push('execRules/'+r.uid); }
  });
  db.meta={ver:BUNDLE_VER,added:added.length,newIds:added,at:new Date().toISOString().slice(0,10)};
  return added;
}
mergeNew();
if(FRESH){ db.meta.added=0; db.meta.newIds=[]; }
db.projects.forEach(function(p){ p.content=p.content||[]; });
function isNew(kind,uid){ var ids=(db.meta&&db.meta.newIds)||[]; return ids.indexOf(kind+'/'+uid)>=0; }
function newTag(kind,uid){ return isNew(kind,uid)?'<span class="tag n">新</span>':''; }
var saveT;
function save(){ clearTimeout(saveT); saveT=setTimeout(function(){ try{localStorage.setItem(LS,JSON.stringify(db));}catch(e){} },250); }
function todayKey(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function dayNo(){ var s=new Date(db.profile.start), n=Math.floor((new Date()-s)/86400000)+1; return n>0?n:1; }
function genId(p){ return (p||'x')+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,5); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function pad(n){ return String(n).padStart(2,'0'); }
function mindNo(m){ return pad(db.mindsets.indexOf(m)+1); }
function modelNo(m){ return 'T'+pad(db.models.indexOf(m)+1); }
function methodNo(m){ var a=db.methods.filter(function(x){return x.kind===m.kind;}); return (m.kind==='trigger'?'R':'S')+pad(a.indexOf(m)+1); }

var view=document.getElementById('view');
var state={ planTab:'week', projTab:'active', openPid:null, openMind:null, recite:false,
            edit:{}, cat:{minds:'',models:'',methods:''}, libQ:'', projCat:'', detTab:'content', ageTab:'life', goalOpen:{}, projSort:false, ex:{tab:'guide',edit:false,open:{},gopen:{}}, pk:{tab:'guide',edit:false,open:{},gopen:{}} };

/* ---------------- modal ---------------- */
var modal=document.getElementById('modal'), mfields=document.getElementById('mfields'), mtitle=document.getElementById('mtitle');
var mcb=null;
function openEdit(title, fields, values, cb){
  mtitle.textContent=title; mcb=cb;
  mfields.innerHTML=fields.map(function(f){
    var v=esc(values&&values[f.k]!=null?values[f.k]:'');
    if(f.type==='textarea') return '<label class="fl">'+f.label+'</label><textarea data-k="'+f.k+'">'+v+'</textarea>';
    if(f.type==='select') return '<label class="fl">'+f.label+'</label><select data-k="'+f.k+'">'+f.options.map(function(o){return '<option '+(o===v?'selected':'')+'>'+esc(o)+'</option>';}).join('')+'</select>';
    return '<label class="fl">'+f.label+'</label><input data-k="'+f.k+'" value="'+v+'">';
  }).join('');
  modal.classList.add('on'); document.getElementById('mask').classList.add('on');
  setTimeout(function(){ var i=mfields.querySelector('input,textarea'); if(i) i.focus(); },40);
}
function closeModal(){ modal.classList.remove('on'); document.getElementById('mask').classList.remove('on'); mcb=null; }
document.getElementById('mcancel').onclick=closeModal;
document.getElementById('msave').onclick=function(){
  var out={};
  mfields.querySelectorAll('[data-k]').forEach(function(el){ out[el.dataset.k]=el.value.trim(); });
  if(mcb) mcb(out);
  closeModal();
};
document.getElementById('mask').onclick=function(){ closeModal(); closeDrawer(); };
document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ closeModal(); closeDrawer(); } });

var tt;
function toast(m){ var e=document.createElement('div'); e.className='toast'; e.textContent=m; document.body.appendChild(e); clearTimeout(tt); tt=setTimeout(function(){e.remove();},1300); }

/* ---------------- catalog ---------------- */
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
  document.getElementById('db').innerHTML=html+'</div>';
  var db2=document.getElementById('db');
  db2.querySelectorAll('.o').forEach(function(e){ e.onclick=function(){ try{navigator.clipboard.writeText(e.dataset.t);}catch(err){} toast('已复制'); }; });
  var cp=document.getElementById('cp'); if(cp) cp.onclick=function(){ try{navigator.clipboard.writeText(BASE+s.f);}catch(err){} toast('已复制'); };
  drawer.classList.add('on');
}
function closeDrawer(){ drawer.classList.remove('on'); }
document.getElementById('dx').onclick=closeDrawer;

/* ---------------- chips ---------------- */
function catsOf(arr){ var out=[]; arr.forEach(function(x){ if(out.indexOf(x.cat)<0) out.push(x.cat); }); return out; }
function chipBar(cats, cur, lib){
  return '<div class="chips"><button class="chip '+(cur===''?'on':'')+'" data-act="cat" data-lib="'+lib+'" data-cat="">全部</button>'+
    cats.map(function(c){ return '<button class="chip '+(cur===c?'on':'')+'" data-act="cat" data-lib="'+lib+'" data-cat="'+esc(c)+'">'+esc(c)+'</button>'; }).join('')+'</div>';
}
function editBar(on, lib, addLabel){
  return '<div class="editbar"><button class="btn '+(on?'pri':'')+'" data-act="edit-mode" data-lib="'+lib+'">'+(on?'完成编辑':'编辑')+'</button>'+
    (on?'<button class="btn" data-act="kb-add" data-lib="'+lib+'">+ '+addLabel+'</button>':'')+
    (on?'<span class="hint">拖动 ⋮⋮ 排序，✎ 改字，✕ 删除</span>':'')+'</div>';
}

/* ---------------- sortable ---------------- */
function bindSort(container, lib, sel){
  var rows=[].slice.call(container.querySelectorAll(sel||'[data-uid]'));
  var dragUid=null;
  rows.forEach(function(row){
    row.draggable=true;
    row.addEventListener('dragstart',function(e){ dragUid=row.dataset.uid; row.classList.add('dragging'); e.dataTransfer.effectAllowed='move'; });
    row.addEventListener('dragend',function(){ row.classList.remove('dragging'); });
    row.addEventListener('dragover',function(e){ e.preventDefault(); row.classList.add('over'); });
    row.addEventListener('dragleave',function(){ row.classList.remove('over'); });
    row.addEventListener('drop',function(e){
      e.preventDefault(); row.classList.remove('over');
      if(!dragUid||dragUid===row.dataset.uid) return;
      var target=row.dataset.uid;
      var lib2=db[lib]; if(!lib2) return;
      var from=lib2.findIndex(function(x){return x.uid===dragUid;});
      var to=lib2.findIndex(function(x){return x.uid===target;});
      if(from<0||to<0) return;
      var item=lib2.splice(from,1)[0]; lib2.splice(to,0,item);
      save(); render();
    });
  });
}

/* ================= TODAY ================= */
function renderToday(){
  var t=todayKey(), d=db.plans.day, done=d.filter(function(x){return x.done;}).length;
  var mi=((dayNo()-1)%db.mindsets.length+db.mindsets.length)%db.mindsets.length, m=db.mindsets[mi];
  var c=db.checks[t]=db.checks[t]||{};
  var triggers=db.methods.filter(function(x){return x.kind==='trigger';});
  var h='<h1>今日</h1><div class="sub">'+t+' · 第 '+dayNo()+' 天 · 每天只打开这一页。</div>';
  h+='<div class="hero"><div class="s">当前阶段</div><div class="n">'+esc(db.profile.stage)+'</div>'+
     '<div class="th">'+esc(db.profile.theme)+'</div>'+
     '<div class="d">三件事 '+done+'/'+d.length+' · 今日心态 #'+mindNo(m)+' · 做法打卡</div></div>';

  h+='<h2>今日三件事<small>'+done+'/'+d.length+'</small><span class="ln"></span></h2><div class="card">';
  d.forEach(function(it){
    h+='<div class="row" data-act="toggle-day" data-uid="'+it.uid+'"><div class="chk '+(it.done?'on':'')+'"></div>'+
       '<div class="t '+(it.done?'done':'')+'">'+esc(it.t)+'</div><button class="icon" data-act="del-day" data-uid="'+it.uid+'">✕</button></div>';
  });
  h+='<button class="addbtn" data-act="add-day">+ 加一件事（写具体动作）</button></div>';

  h+='<div class="two"><div><h2>今日成功<span class="ln"></span></h2><div class="card">'+
     winsList(t,true)+
     '<input class="line" id="winq" placeholder="今天做成的一件小事…" style="margin-top:10px">'+
     '<div style="margin-top:8px;display:flex;gap:8px;align-items:center"><button class="btn sm" data-act="win-add">+ 记一笔</button><a class="btn sm" href="#wins">全部成功日记</a></div>'+
     '<textarea class="line" id="diary" style="margin-top:12px;min-height:70px" placeholder="随笔：今天什么感觉…（可空）">'+esc(db.diary[t]||'')+'</textarea>'+
     '</div></div>';
  h+='<div><h2>今日心态<span class="ln"></span></h2><div class="card">'+
     '<div class="mh"><span class="no">#'+mindNo(m)+'</span><span class="nm">'+esc(m.name)+'</span></div>'+
     '<div class="one">'+esc(m.one)+'</div>'+
     '<div class="q">「'+esc(m.raw)+'」</div>'+
     '<div class="hint">'+esc(m.how)+'</div>'+
     '<div style="margin-top:12px"><button class="btn sm" data-act="master" data-uid="'+m.uid+'">'+(db.mastered[m.uid]?'已掌握 ✓':'标记已掌握')+'</button></div></div></div></div>';

  h+='<h2>做法 · 今日打卡<small>做到一条勾一条</small><span class="ln"></span></h2><div class="card">';
  triggers.forEach(function(r){
    var on=c[r.uid];
    h+='<div class="row" data-act="check" data-uid="'+r.uid+'"><div class="chk '+(on?'on':'')+'"></div>'+
       '<div class="t '+(on?'done':'')+'"><span class="no" style="color:var(--blue)">'+methodNo(r)+'</span> '+esc(r.if)+' → '+esc(r.then)+'</div></div>';
  });
  h+='</div>';
  view.innerHTML=h;
  var ta=document.getElementById('diary');
  if(ta) ta.addEventListener('input',function(){ db.diary[t]=ta.value; save(); });
}

function winsList(t, withDel){
  var arr=db.wins[t]||[];
  if(!arr.length) return '<div class="hint">还没记。写第一条，具体到「做了什么、结果是什么」。</div>';
  return arr.map(function(w){
    return '<div class="row"><div class="t">'+esc(w.t)+'</div>'+(withDel?'<button class="icon" data-act="win-del" data-d="'+t+'" data-uid="'+w.uid+'">✕</button>':'')+'</div>';
  }).join('');
}

/* ================= WINS ================= */
function renderWins(){
  var t=todayKey();
  var h='<h1>成功日记</h1><div class="sub">记下来不是自恋，是给大脑证据：这些是我做成的。写具体动作和结果，不写评价。</div>';

  h+='<h2>壮举<small>'+db.feats.length+' 件</small><span class="ln"></span></h2>';
  if(!db.feats.length) h+='<div class="empty">还没有。写一件「当时觉得很难、但我做成了」的事。</div>';
  else h+='<div class="featgrid">'+db.feats.map(function(f){
    return '<div class="feat"><div class="ft">'+esc(f.t)+'</div><div class="fm"><span>'+esc(f.d||'')+'</span><button class="icon" data-act="feat-del" data-uid="'+f.uid+'">✕</button></div></div>';
  }).join('')+'</div>';
  h+='<button class="addbtn" data-act="feat-add">+ 添加一件壮举</button>';

  h+='<h2>历史高成就<small>'+db.achieve.length+' 条</small><span class="ln"></span></h2>';
  h+='<div class="timeline">';
  if(!db.achieve.length) h+='<div class="empty">还没有。可以写工作、学业、身体、关系里「最硬的一次」。</div>';
  db.achieve.forEach(function(a){
    h+='<div class="tlitem"><div class="dot"></div><div class="tlbody"><div class="tltext">'+esc(a.t)+'</div><div class="tlmeta">'+esc(a.d||'')+
       ' <button class="icon" data-act="ach-del" data-uid="'+a.uid+'">✕</button></div></div></div>';
  });
  h+='</div><button class="addbtn" data-act="ach-add">+ 添加一条历史高成就</button>';

  h+='<h2>每日成功<small>'+Object.keys(db.wins).filter(function(k){return db.wins[k].length;}).length+' 天</small><span class="ln"></span></h2>';
  h+='<div class="wincard"><div class="wdate">今天 · '+t+'</div>'+winsList(t,true)+
     '<input class="line" id="winq" placeholder="今天做成的一件小事…" style="margin-top:10px">'+
     '<button class="btn sm" data-act="win-add" style="margin-top:8px">+ 记一笔</button></div>';

  var dates=Object.keys(db.wins).filter(function(k){return k!==t && db.wins[k].length;}).sort().reverse();
  dates.forEach(function(d){
    h+='<div class="wincard"><div class="wdate">'+d+'<span>'+db.wins[d].length+' 条</span></div>'+winsList(d,true)+'</div>';
  });
  view.innerHTML=h;
}


var goalTabs=[['life','人生'],['year','本年'],['month','本月'],['week','本周'],['day','本日']];
var AGE_TABS=[['life','总目标'],['age25','25 岁 · 2027 底'],['age28','28 岁 · 2030 底'],['age30','30 岁 · 2032 底'],['age35','35 岁 · 2037 底'],['year','今年 · 2026 底']];
function goalRow(it,k){
  var open=!!state.goalOpen[it.uid];
  return '<div class="grow'+(open?' open':'')+'">'+
    '<button class="gcaret" data-act="goal-open" data-uid="'+it.uid+'">'+(open?'▾':'▸')+'</button>'+
    '<div class="gt"><div class="gname">'+esc(it.t)+(it.why?' <span class="meta">'+esc(it.why)+'</span>':'')+'</div>'+
      (open?'<textarea class="gdetail" data-uid="'+it.uid+'" placeholder="验收标准 / 为什么 / 第一步…">'+esc(it.detail||'')+'</textarea>':'')+
    '</div>'+
    '<button class="icon" data-act="goal-edit" data-k="'+k+'" data-uid="'+it.uid+'">✎</button>'+
    '<button class="icon" data-act="goal-del" data-k="'+k+'" data-uid="'+it.uid+'">✕</button>'+
  '</div>';
}
function goalList(k,label){
  var arr=arrOf(k)||[];
  var h='<h2>'+label+'<small>'+arr.length+' 条</small><span class="ln"></span></h2><div class="card">';
  if(!arr.length) h+='<div class="hint">还没有，点下面添加。写不出就先写「待定 + 什么时候定」。</div>';
  arr.forEach(function(it){ h+=goalRow(it,k); });
  h+='<button class="addbtn" data-act="goal-add" data-k="'+k+'">+ 添加</button></div>';
  return h;
}
function renderGoals(){
  var tab=state.planTab;
  var h='<h1>目标与计划</h1><div class="sub">人生（分年龄档）→ 年 → 月 → 周 → 日。目标前的 ▸ 可展开写细节。</div>';
  h+='<div class="chips">'+goalTabs.map(function(t){return '<button class="chip '+(tab===t[0]?'on':'')+'" data-act="tab-plan" data-k="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';

  if(tab==='life'){
    if(!state.ageTab) state.ageTab='life';
    h+='<div class="extabs">'+AGE_TABS.map(function(t){
      var n=(db.goals[t[0]]||[]).length;
      return '<button class="extab '+(state.ageTab===t[0]?'on':'')+'" data-act="age-tab" data-k="'+t[0]+'">'+t[1]+'<i>'+n+'</i></button>';
    }).join('')+'</div>';
    var cur=AGE_TABS.filter(function(t){return t[0]===state.ageTab;})[0]||AGE_TABS[0];
    h+=goalList(cur[0],cur[1]);
  } else if(tab==='year'){
    h+=goalList('y2026','2026 年 · 现在 → 12 月底');
    h+=goalList('y2027','2027 年 · 25 岁目标年');
  } else {
    var k=tab, arr=arrOf(k)||[];
    h+='<div class="card">';
    if(!arr.length) h+='<div class="hint">还没有。</div>';
    arr.forEach(function(it){
      h+='<div class="row">'+(tab==='day'?'<div class="chk '+(it.done?'on':'')+'" data-act="toggle-day" data-uid="'+it.uid+'"></div>':'')+
         '<div class="t '+(it.done?'done':'')+'">'+esc(it.t)+'</div>'+
         '<button class="icon" data-act="goal-edit" data-k="'+k+'" data-uid="'+it.uid+'">✎</button>'+
         '<button class="icon" data-act="goal-del" data-k="'+k+'" data-uid="'+it.uid+'">✕</button></div>';
    });
    h+='<button class="addbtn" data-act="goal-add" data-k="'+k+'">+ 添加</button></div>';
    if(tab==='day') h+='<div class="sub">日计划不要超过 3 条。</div>';
  }
  view.innerHTML=h;
  view.querySelectorAll('.gdetail').forEach(function(el){
    el.addEventListener('input',function(){
      var it=null;
      ['life','age25','age28','age30','age35','year','month','y2026','y2027','week','day'].forEach(function(k){
        (arrOf(k)||[]).forEach(function(x){ if(x.uid===el.dataset.uid) it=x; });
      });
      if(it){ it.detail=el.value; save(); }
    });
  });
}

/* ================= EXEC PACKS ================= */
var projCats=['职业','商业','学习','身体','心态','沟通','关系','生活'];
var EXK={'原则':'p','心态':'m','思维':'t','做法':'d'};
var EXORD=['原则','心态','思维','做法'];
function packOf(ctxName){
  if(ctxName==='p'){
    var p=db.projects.filter(function(x){return x.uid===state.openPid;})[0];
    if(!p) return null;
    if(!p.pack) p.pack={};
    if(!p.pack.guide) p.pack.guide={uid:'pg_'+p.uid,title:'执行流程',d:'',stages:[]};
    if(!p.pack.rules) p.pack.rules=[];
    return {pack:p.pack, st:state.pk, proj:p};
  }
  return {pack:{guide:db.execGuide,rules:db.execRules}, st:state.ex, proj:null};
}
function exRow(pack,r,i,st,ctx){
  var cls=EXK[r.kind]||'d', open=!!st.open[r.uid];
  var h='<div class="exrow'+(st.edit?' editing':'')+'" data-uid="'+r.uid+'">'+
    '<span class="exrank">'+pad(i+1)+'</span>'+
    '<div class="exb">'+
      '<div class="exline" data-act="ex-toggle" data-ctx="'+ctx+'" data-uid="'+r.uid+'"><span class="tag k'+cls+'">'+esc(r.kind)+'</span>'+
        '<span class="ext">'+esc(r.t)+'</span>'+(r.steps&&r.steps.length?'<span class="exarrow">'+(open?'▾':'▸')+'</span>':'')+'</div>'+
      (open?'<div class="exd">'+esc(r.d)+'</div>':'')+
      (open&&r.steps&&r.steps.length?'<ol class="exsteps">'+r.steps.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ol>':'')+
      '<div class="exsrc">'+(r.refs||[]).map(function(m){return '<a href="#" data-act="src" data-m="'+m+'">'+m+'</a>';}).join(' ')+'</div>'+
    '</div>'+
    (st.edit?'<div class="exbtns"><button class="icon" data-act="ex-up" data-ctx="'+ctx+'" data-uid="'+r.uid+'">↑</button><button class="icon" data-act="ex-down" data-ctx="'+ctx+'" data-uid="'+r.uid+'">↓</button><button class="icon" data-act="ex-item-edit" data-ctx="'+ctx+'" data-uid="'+r.uid+'">✎</button><button class="icon" data-act="ex-del" data-ctx="'+ctx+'" data-uid="'+r.uid+'">✕</button></div>':'')+
  '</div>';
  return h;
}
function guideCard(pack,st,ctx){
  var g=pack.guide;
  var h='<div class="guidecard"><div class="ghead2">'+esc(g.title||'执行流程')+'<i>'+g.stages.length+' 步</i></div>'+
        (g.d?'<div class="gd">'+esc(g.d)+'</div>':'');
  g.stages.forEach(function(s,i){
    var open=!!st.gopen[s.uid];
    h+='<div class="gstep" data-uid="'+s.uid+'">'+
      '<div class="gs-top" data-act="g-toggle" data-ctx="'+ctx+'" data-uid="'+s.uid+'">'+
        '<span class="gs-no">'+pad(i+1)+'</span><span class="gs-t">'+esc(s.t)+'</span><span class="gs-when">'+esc(s.when||'')+'</span>'+
      '</div>'+
      '<div class="gs-body"'+(open?'':' style="display:none"')+'>'+
        '<ul class="gs-do">'+(s.do||[]).map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'+
        (s.out?'<div class="gs-meta"><b>产出</b> '+esc(s.out)+'</div>':'')+
        (s.broken?'<div class="gs-meta"><b>被打断</b> '+esc(s.broken)+'</div>':'')+
        '<div class="exsrc">'+(s.refs||[]).map(function(m){return '<a href="#" data-act="src" data-m="'+m+'">'+m+'</a>';}).join(' ')+'</div>'+
        (st.edit?'<div class="exbtns"><button class="icon" data-act="g-up" data-ctx="'+ctx+'" data-uid="'+s.uid+'">↑</button><button class="icon" data-act="g-down" data-ctx="'+ctx+'" data-uid="'+s.uid+'">↓</button><button class="icon" data-act="g-edit" data-ctx="'+ctx+'" data-uid="'+s.uid+'">✎</button><button class="icon" data-act="g-del" data-ctx="'+ctx+'" data-uid="'+s.uid+'">✕</button></div>':'')+
      '</div>'+
    '</div>';
  });
  if(st.edit) h+='<button class="addbtn" data-act="g-add" data-ctx="'+ctx+'">+ 新增步骤</button>';
  h+='</div>';
  return h;
}
function packBody(pack,st,ctx){
  var tabs=[{k:'guide',n:'通用流程',c:pack.guide.stages.length}]
    .concat(EXORD.map(function(k){ return {k:k,n:k,c:pack.rules.filter(function(r){return r.kind===k;}).length}; }));
  var h='<div class="extabs">'+tabs.map(function(t){
    return '<button class="extab '+(st.tab===t.k?'on':'')+'" data-act="ex-tab" data-ctx="'+ctx+'" data-k="'+t.k+'">'+t.n+'<i>'+t.c+'</i></button>';
  }).join('')+'</div>';
  if(st.edit) h+='<div class="exhint">↑↓ 在本分类内调序，✎ 改，✕ 删。</div>';
  if(st.tab==='guide'){
    h+=guideCard(pack,st,ctx);
  } else {
    var items=pack.rules.filter(function(r){return r.kind===st.tab;});
    h+='<div class="exgroup">';
    if(!items.length) h+='<div class="exempty">还没有条目。</div>';
    items.forEach(function(r,i){ h+=exRow(pack,r,i,st,ctx); });
    h+='</div>';
  }
  if(st.edit && st.tab!=='guide') h+='<button class="addbtn" data-act="ex-add" data-ctx="'+ctx+'">+ 新增一条</button>';
  return h;
}
function execPanel(){
  var c=packOf('g'), edit=c.st.edit;
  var h='<div class="exhead"><div class="extitle">项目执行要点<span>'+c.pack.guide.stages.length+' 步 + '+c.pack.rules.length+' 条</span></div>'+
    '<button class="btn xs '+(edit?'pri':'')+'" data-act="ex-edit" data-ctx="g">'+(edit?'完成':'编辑')+'</button></div>';
  h+=packBody(c.pack,c.st,'g');
  return h;
}
function projectPackHTML(p){
  var c=packOf('p');
  if(!c) return '';
  var empty=!c.pack.rules.length && !c.pack.guide.stages.length;
  var h='<div class="pkhead"><button class="btn xs" data-act="pk-copy" data-ctx="p">从全局复制一份</button>'+
    '<button class="btn xs '+(c.st.edit?'pri':'')+'" data-act="ex-edit" data-ctx="p">'+(c.st.edit?'完成':'编辑')+'</button></div>';
  if(empty) h+='<div class="hint" style="margin:6px 0">还没有执行包。复制全局那套再改，或直接新增。</div>';
  h+=packBody(c.pack,c.st,'p');
  return h;
}
function pcard2(p){
  var on=db.active.indexOf(p.uid)>=0;
  var total=p.acts.length, done=p.acts.filter(function(a){return a.done;}).length;
  var pct=total?Math.round(done/total*100):0;
  return '<article class="pcard2" data-act="open-proj" data-uid="'+p.uid+'">'+
    '<div class="pc-top"><span class="pc-cat">'+esc(p.cat)+'</span>'+(on?'<span class="pc-on">当前</span>':'')+
      (state.projSort?'<span class="pc-sort"><button data-act="proj-up" data-uid="'+p.uid+'">↑</button><button data-act="proj-down" data-uid="'+p.uid+'">↓</button></span>':'')+
    '</div>'+
    '<h3>'+esc(p.name)+newTag('projects',p.uid)+'</h3>'+
    '<div class="pc-meta">'+esc(p.cycle||'长期')+' · 截止 '+esc(p.deadline||'未设')+'</div>'+
    '<div class="pc-bar"><i style="width:'+pct+'%"></i></div>'+
    '<div class="pc-foot"><span>'+(total?done+'/'+total+' 动作':'未拆动作')+'</span><span>'+pct+'%</span></div>'+
    (state.projSort?'':'<div class="pc-acts"><button class="pc-btn" data-act="active-toggle" data-uid="'+p.uid+'">'+(on?'移除':'加入当前')+'</button></div>')+
  '</article>';
}
function bindDetail(){
  var nt=document.getElementById('note-'+state.openPid);
  if(nt) nt.addEventListener('input',function(){ var p2=db.projects.filter(function(x){return x.uid===state.openPid;})[0]; if(p2){p2.note=nt.value; save();} });
  attachMM();
  if(state.pendingFocus) setTimeout(function(){ mmFocus(state.pendingFocus); },0);
}
function renderProjects(){
  var open=state.openPid?db.projects.filter(function(x){return x.uid===state.openPid;})[0]:null;
  if(open){
    var tot=open.acts.length, dn=open.acts.filter(function(a){return a.done;}).length;
    view.innerHTML='<div class="pdpane">'+
      '<div class="backbar"><button class="btn sm" data-act="close-proj">← 返回项目列表</button></div>'+
      '<h1>'+esc(open.name)+'</h1>'+
      '<div class="sub">'+esc(open.cat)+' · '+esc(open.cycle||'长期')+(open.deadline?' · 截止 '+esc(open.deadline):'')+' · '+esc(open.status||'')+' · 动作 '+dn+'/'+tot+'</div>'+
      projDetail(open)+'</div>';
    bindDetail();
    return;
  }
  var h='<h1>项目</h1><div class="sub">点卡片看详情；勾选后进入当前项目，取消即移出，两边同步。</div>';
  h+='<div class="chips">'+
     '<button class="chip '+(state.projTab==='active'?'on':'')+'" data-act="proj-tab" data-k="active">当前项目 '+db.active.length+'</button>'+
     '<button class="chip '+(state.projTab==='all'?'on':'')+'" data-act="proj-tab" data-k="all">所有项目 '+db.projects.length+'</button>'+
     '<button class="chip" data-act="tpl-add" style="margin-left:auto">＋ 从模板新建</button>'+
     '<button class="chip '+(state.projSort?'on':'')+'" data-act="proj-sort">'+(state.projSort?'完成排序':'调整顺序')+'</button></div>';
  if(state.projTab==='all'){
    h+='<div class="chips">'+[''].concat(projCats).map(function(c){
      return '<button class="chip '+(state.projCat===c?'on':'')+'" data-act="proj-cat" data-cat="'+c+'">'+(c||'全部')+'</button>';
    }).join('')+'</div>';
  }

  if(state.projTab==='active'){
    var act=db.active.map(function(id){return db.projects.filter(function(p){return p.uid===id;})[0];}).filter(Boolean);
    if(!act.length) h+='<div class="empty">当前项目是空的。去「所有项目」勾选要做的。</div>';
    else h+='<div class="pgrid2">'+act.map(pcard2).join('')+'</div>';
  } else {
    projCats.forEach(function(cat){
      if(state.projCat && state.projCat!==cat) return;
      var list=db.projects.filter(function(p){return p.cat===cat;});
      if(!list.length) return;
      h+='<h2>'+cat+'<small>'+list.length+' 个</small><span class="ln"></span></h2><div class="pgrid2">'+list.map(pcard2).join('')+'</div>';
    });
    h+='<button class="addbtn" data-act="tpl-add">+ 从模板新建（编写项目卡 / 选当前项目 / 卡住时 / 提需求…）</button>';
    h+='<button class="addbtn" data-act="proj-add" data-cat="'+projCats[0]+'">+ 空白项目</button>';
  }
  view.innerHTML='<div class="projwrap"><div class="projmain">'+h+'</div><aside class="expanel">'+execPanel()+'</aside></div>';
  bindDetail();
}
function mmRender(list){
  return list.map(function(n){
    var has=n.children&&n.children.length;
    return '<div class="mnode">'+
      '<span class="mcaret '+(has?'':'leaf')+'" data-act="mm-toggle" data-id="'+n.id+'">'+(n.collapsed?'▸':'▾')+'</span>'+
      '<span class="mtext" contenteditable="true" spellcheck="false" data-id="'+n.id+'">'+esc(n.t)+'</span>'+
      '<span class="macts"><button data-act="mm-child" data-id="'+n.id+'" title="加子节点（Tab）">＋</button><button data-act="mm-del" data-id="'+n.id+'" title="删除">✕</button></span>'+
    '</div>'+(has?'<div class="mchildren"'+(n.collapsed?' style="display:none"':'')+'>'+mmRender(n.children)+'</div>':'');
  }).join('');
}
function mmFind(list,id){
  for(var i=0;i<list.length;i++){
    if(list[i].id===id) return {arr:list,i:i,node:list[i]};
    var r=mmFind(list[i].children||[],id); if(r) return r;
  }
  return null;
}
function mmProj(el){
  var mm=el.closest('.mm'); if(!mm) return null;
  return db.projects.filter(function(x){return x.uid===mm.dataset.pid;})[0];
}
function mmFocus(id){
  var el=view.querySelector('.mtext[data-id="'+id+'"]'); if(!el) return;
  el.focus();
  try{ var r=document.createRange(); r.selectNodeContents(el); var s=getSelection(); s.removeAllRanges(); s.addRange(r); }catch(e){}
  state.pendingFocus=null;
}
function mmSetAll(list,v){ list.forEach(function(n){ n.collapsed=v; if(n.children) mmSetAll(n.children,v); }); }
function attachMM(){
  view.querySelectorAll('.mtext').forEach(function(el){
    var sync=function(){
      var p=mmProj(el); if(!p) return;
      var loc=mmFind(p.content,el.dataset.id); if(loc) loc.node.t=el.textContent.replace(/\s+/g,' ').trim();
      save();
    };
    el.addEventListener('input',sync);
    el.addEventListener('blur',sync);
    el.addEventListener('keydown',function(e){
      var id=el.dataset.id;
      if(e.key==='Enter'){ e.preventDefault(); el.blur(); mmAddSibling(id); }
      else if(e.key==='Tab'){ e.preventDefault(); el.blur(); mmAddChild(id); }
      else if(e.key==='Backspace'&&!el.textContent.trim()){ e.preventDefault(); el.blur(); mmDel(id); }
    });
  });
}
function mmAddSibling(id){
  var p=db.projects.filter(function(x){return x.uid===state.openPid;})[0]; if(!p) return;
  var loc=mmFind(p.content,id); if(!loc) return;
  var nn={id:genId('n'),t:'新节点',children:[],collapsed:false};
  loc.arr.splice(loc.i+1,0,nn);
  state.pendingFocus=nn.id; save(); renderProjects();
}
function mmAddChild(id){
  var p=db.projects.filter(function(x){return x.uid===state.openPid;})[0]; if(!p) return;
  var loc=id?mmFind(p.content,id):null;
  var nn={id:genId('n'),t:'新节点',children:[],collapsed:false};
  if(loc){ loc.node.children=loc.node.children||[]; loc.node.children.push(nn); loc.node.collapsed=false; }
  else p.content.push(nn);
  state.pendingFocus=nn.id; save(); renderProjects();
}
function mmDel(id){
  var p=db.projects.filter(function(x){return x.uid===state.openPid;})[0]; if(!p) return;
  var loc=mmFind(p.content,id); if(!loc) return;
  loc.arr.splice(loc.i,1); save(); renderProjects();
}

function projMove(uid,dir){
  if(state.projTab==='active'){
    var i=db.active.indexOf(uid); if(i<0) return;
    var j=i+dir; if(j<0||j>=db.active.length) return;
    var t=db.active[i]; db.active[i]=db.active[j]; db.active[j]=t;
  } else {
    var p=db.projects.filter(function(x){return x.uid===uid;})[0]; if(!p) return;
    var sib=db.projects.filter(function(x){return x.cat===p.cat;});
    var k=sib.indexOf(p)+dir; if(k<0||k>=sib.length) return;
    var other=sib[k], a=db.projects.indexOf(p), b=db.projects.indexOf(other);
    db.projects[a]=other; db.projects[b]=p;
  }
  save(); renderProjects();
}

function countNodes(list){ var n=0; (list||[]).forEach(function(x){ n+=1+countNodes(x.children); }); return n; }
function projDetail(p){
  var tab=state.detTab||'content';
  var done=p.acts.filter(function(a){return a.done;}).length;
  var pk=(p.pack&&p.pack.rules)?p.pack.rules.length:0;
  var tabs=[
    {k:'content',n:'内容',c:countNodes(p.content)},
    {k:'stages',n:'阶段',c:p.stages.length},
    {k:'acts',n:'动作',c:done+'/'+p.acts.length},
    {k:'note',n:'执行笔记',c:p.note?'●':''},
    {k:'minds',n:'关联心态',c:p.minds.length},
    {k:'pack',n:'执行包',c:pk}
  ];
  var h='<div class="detail"><div class="card">';
  h+='<div class="hint" style="font-size:13px">'+esc(p.why)+'</div>';
  if(p.refs&&p.refs[0]) h+='<div class="hint" style="margin-top:6px">来源：<a href="#" data-act="src" data-m="'+p.refs[0]+'">'+p.refs[0]+'</a>'+(p.src?' · '+esc(p.src):'')+'</div>';
  h+='<div class="extabs detabs">'+tabs.map(function(t){
    return '<button class="extab '+(tab===t.k?'on':'')+'" data-act="det-tab" data-k="'+t.k+'">'+t.n+'<i>'+t.c+'</i></button>';
  }).join('')+'</div>';

  if(tab==='content'){
    h+='<div class="mmtools">'+
       '<button class="btn xs" data-act="mm-expand">展开全部</button>'+
       '<button class="btn xs" data-act="mm-collapse">收起全部</button>'+
       '<button class="btn xs" data-act="mm-root">＋ 一级节点</button>'+
       (p.content.length?'<button class="btn xs" data-act="mm-template">套用模板</button>':'')+
       '</div><div class="mm" data-pid="'+p.uid+'">'+
       (p.content.length?mmRender(p.content):'<div class="hint">还没有内容。点「＋ 一级节点」开始写，可无限嵌套；Enter 加同级、Tab 加子级、✕ 删除。</div>')+
       '</div>';
  } else if(tab==='stages'){
    if(!p.stages.length) h+='<div class="hint">还没有阶段。点「编辑字段」可补充。</div>';
    p.stages.forEach(function(s){ h+='<div class="line2"><span class="tag o">'+esc(s.t)+'</span> '+esc(s.d)+'</div>'; });
  } else if(tab==='acts'){
    if(!p.acts.length) h+='<div class="hint">还没有动作。</div>';
    p.acts.forEach(function(a,i){
      h+='<div class="row" style="padding:6px 0"><div class="chk '+(a.done?'on':'')+'" data-act="act-toggle" data-uid="'+p.uid+'" data-i="'+i+'"></div><div class="t '+(a.done?'done':'')+'">'+esc(a.t)+'</div></div>';
    });
  } else if(tab==='note'){
    h+='<div class="hint">记录过程、卡点、下次怎么改。自动保存。</div>'+
       '<textarea class="note" id="note-'+p.uid+'" placeholder="今天做到哪一步…&#10;卡在哪…&#10;下次怎么改…">'+esc(p.note||'')+'</textarea>';
  } else if(tab==='minds'){
    if(!p.minds.length) h+='<div class="hint">还没有关联心态。</div>';
    h+='<div>'+p.minds.map(function(id){ var m=db.mindsets.filter(function(x){return x.uid===id;})[0]; return m?'<span class="tag b" style="margin-right:6px;margin-bottom:6px;display:inline-block">#'+mindNo(m)+' '+esc(m.name)+'</span>':''; }).join('')+'</div>';
  } else {
    h+=projectPackHTML(p);
  }

  h+='<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line)"><button class="btn sm" data-act="active-toggle" data-uid="'+p.uid+'">'+(db.active.indexOf(p.uid)>=0?'从当前项目移除':'加入当前项目')+'</button> '+
     '<button class="btn sm" data-act="proj-edit" data-uid="'+p.uid+'">编辑字段</button>'+
     '<button class="btn sm" data-act="proj-del" data-uid="'+p.uid+'" style="color:var(--red);border-color:rgba(255,123,123,.3)">删除这个项目</button></div>';
  h+='</div></div>';
  return h;
}

/* ================= MINDS ================= */
function renderMinds(){
  var cats=catsOf(db.mindsets), cur=state.cat.minds, edit=state.edit.mindsets;
  var h='<h1>心态 <small style="font-size:12px;color:var(--tx4)">#01–#'+pad(db.mindsets.length)+'</small></h1>'+
        '<div class="sub">遇到事时对自己说的一句话。编号＝背诵顺序＝重要度。</div>';
  h+=editBar(edit,'mindsets','心态');
  if(!edit) h+=chipBar(cats,cur,'minds');

  if(edit){
    h+='<div class="klist">'+db.mindsets.map(function(m,i){
      return '<div class="krow" data-uid="'+m.uid+'"><span class="drag">⋮⋮</span><span class="kno">#'+pad(i+1)+'</span>'+
        '<span class="kt">'+esc(m.name)+' <span class="kone">'+esc(m.one)+'</span></span>'+
        '<button class="icon" data-act="kb-edit" data-lib="mindsets" data-uid="'+m.uid+'">✎</button>'+
        '<button class="icon" data-act="kb-del" data-lib="mindsets" data-uid="'+m.uid+'">✕</button></div>';
    }).join('')+'</div>';
    view.innerHTML=h; bindSort(view, 'mindsets'); return;
  }

  var list=db.mindsets.filter(function(m){return !cur||m.cat===cur;});
  if(!cur){
    var groups=[]; list.forEach(function(m){ if(groups.indexOf(m.cat)<0) groups.push(m.cat); });
    h+=groups.map(function(g){
      return '<h2>'+esc(g)+'<small>'+db.mindsets.filter(function(m){return m.cat===g;}).length+' 条</small><span class="ln"></span></h2>'+
        '<div class="mtable">'+db.mindsets.filter(function(m){return m.cat===g;}).map(mrow).join('')+'</div>';
    }).join('');
  } else {
    h+='<div class="mtable">'+list.map(mrow).join('')+'</div>';
  }
  view.innerHTML=h;
}
function mrow(m){
  var open=state.openMind===m.uid, mas=db.mastered[m.uid], hide=state.recite&&!open;
  var h='<div class="mrow '+(open?'on':'')+'" data-act="open-mind" data-uid="'+m.uid+'">'+
    '<span class="no">#'+mindNo(m)+'</span><span class="nm">'+esc(m.name)+'</span>'+newTag('mindsets',m.uid)+
    '<span class="one '+(hide?'hide':'')+'">'+(hide?'· · · · · · 点开回忆':esc(m.one))+'</span>'+
    '<span class="mdot '+(mas?'on':'')+'">'+(mas?'●':'○')+'</span></div>';
  if(open){
    h+='<div class="mdet open"><div class="q">「'+esc(m.raw)+'」</div><div>'+esc(m.how)+'</div>'+
       '<div class="hint" style="margin-top:8px">出处：'+m.refs.map(function(r){return '<a href="#" data-act="src" data-m="'+r+'">'+r+'</a>';}).join(' · ')+'</div>'+
       '<div style="margin-top:10px"><button class="btn sm" data-act="master" data-uid="'+m.uid+'">'+(mas?'取消已掌握':'标记已掌握')+'</button></div></div>';
  }
  return h;
}

/* ================= MODELS ================= */
function renderModels(){
  var cats=catsOf(db.models), cur=state.cat.models, edit=state.edit.models;
  var h='<h1>思维 <small style="font-size:12px;color:var(--tx4)">T01–T'+pad(db.models.length)+'</small></h1>'+
        '<div class="sub">分析问题时用的模型。心态管敢不敢，思维管怎么想。</div>';
  h+=editBar(edit,'models','思维');
  if(!edit) h+=chipBar(cats,cur,'models');
  if(edit){
    h+='<div class="klist">'+db.models.map(function(m,i){
      return '<div class="krow" data-uid="'+m.uid+'"><span class="drag">⋮⋮</span><span class="kno">T'+pad(i+1)+'</span>'+
        '<span class="kt">'+esc(m.name)+' <span class="kone">'+esc(m.one)+'</span></span>'+
        '<button class="icon" data-act="kb-edit" data-lib="models" data-uid="'+m.uid+'">✎</button>'+
        '<button class="icon" data-act="kb-del" data-lib="models" data-uid="'+m.uid+'">✕</button></div>';
    }).join('')+'</div>';
    view.innerHTML=h; bindSort(view,'models'); return;
  }
  var list=db.models.filter(function(m){return !cur||m.cat===cur;});
  h+=list.map(function(m){
    return '<div class="card"><div class="mh"><span class="no">'+modelNo(m)+'</span><span class="nm">'+esc(m.name)+'</span>'+newTag('models',m.uid)+'<span class="tag" style="margin-left:auto">'+esc(m.cat)+'</span></div>'+
      '<div class="one">'+esc(m.one)+'</div><div class="hint">用法：'+esc(m.use)+'</div>'+
      '<div class="hint" style="margin-top:6px"><a href="#" data-act="src" data-m="'+m.ref+'">'+m.ref+'</a></div></div>';
  }).join('');
  view.innerHTML=h;
}

/* ================= METHODS ================= */
function renderMethods(){
  var cats=catsOf(db.methods), cur=state.cat.methods, edit=state.edit.methods;
  var h='<h1>做法 <small style="font-size:12px;color:var(--tx4)">R 触发 · S 步骤</small></h1>'+
        '<div class="sub">R＝如果 X 就做 Y（条件反射）；S＝具体怎么做（步骤）。共 '+db.methods.length+' 条。</div>';
  h+=editBar(edit,'methods','做法');
  if(!edit) h+=chipBar(cats,cur,'methods');
  if(edit){
    h+='<div class="klist">'+db.methods.map(function(m){
      var title=m.kind==='trigger'?(m.if+' → '+m.then):(m.name+'：'+m.body);
      return '<div class="krow" data-uid="'+m.uid+'"><span class="drag">⋮⋮</span><span class="kno">'+methodNo(m)+'</span>'+
        '<span class="kt">'+esc(title)+'</span>'+
        '<button class="icon" data-act="kb-edit" data-lib="methods" data-uid="'+m.uid+'">✎</button>'+
        '<button class="icon" data-act="kb-del" data-lib="methods" data-uid="'+m.uid+'">✕</button></div>';
    }).join('')+'</div>';
    view.innerHTML=h; bindSort(view,'methods'); return;
  }
  var list=db.methods.filter(function(m){return !cur||m.cat===cur;});
  var groups=[]; list.forEach(function(m){ if(groups.indexOf(m.cat)<0) groups.push(m.cat); });
  h+=groups.map(function(g){
    return '<h2>'+esc(g)+'<small>'+list.filter(function(m){return m.cat===g;}).length+' 条</small><span class="ln"></span></h2><div class="card">'+
      list.filter(function(m){return m.cat===g;}).map(function(m){
        return '<div class="row"><span class="kno" style="color:var(--blue);flex:0 0 34px">'+methodNo(m)+'</span>'+
          '<div class="t">'+(m.kind==='trigger'?'<b>'+esc(m.if)+'</b> <span style="color:var(--tx4)">→</span> '+esc(m.then):'<b>'+esc(m.name)+'</b> · '+esc(m.body))+'</div>'+newTag('methods',m.uid)+'</div>';
      }).join('')+'</div>';
  }).join('');
  view.innerHTML=h;
}

/* ================= LIBRARY ================= */
var DOMAINS=[
 {n:'心态与自我', c:['C1','C3','C4'], d:'行动勇气、自信、和解、情绪'},
 {n:'人生方向与阶段', c:['B1','B2'], d:'方向、阶层、年龄、失业低谷'},
 {n:'目标·计划·执行', c:['B3','B4'], d:'目标、复盘、项目执行'},
 {n:'思维与判断', c:['C5'], d:'思维模型、观念、避坑'},
 {n:'边界与冲突', c:['C2','D3'], d:'设边界、反制、证据、冲突'},
 {n:'职业与求职', c:['E1','E2','E3','E4'], d:'简历面试、职场生存、转行'},
 {n:'商业与变现', c:['F1','F2','F3','F4','F5','F6'], d:'副业、销售、自媒体、财富'},
 {n:'沟通与人情', c:['D1','D2','D4','D5','H1'], d:'接话、开口、安慰、送礼'},
 {n:'身体与生活', c:['G1','G2','G3','G4','G5'], d:'训练、饮食、作息、形象'},
 {n:'元系统', c:['A1','A2'], d:'怎么学、知识管理、AI'},
 {n:'关系与家庭', c:['H2','H3'], d:'择偶、家庭'}
];
var SUBS={};
TAX.forEach(function(t){ t.children.forEach(function(s){ SUBS[s.name.split(' ')[0]]=s; }); });
function domMaps(d){
  var seen={}, out=[];
  d.c.forEach(function(code){
    var s=SUBS[code]; if(!s) return;
    s.children.forEach(function(l){ l.refs.forEach(function(m){ if(!seen[m]){seen[m]=1;out.push(m);} }); });
  });
  return out;
}
function openList(title, refs){
  document.getElementById('dm').textContent='列表';
  document.getElementById('dt').textContent=title+' · '+refs.length+' 张';
  document.getElementById('db').innerHTML=refs.map(function(m){
    var s=byM[m]||{};
    return '<div class="lrow" data-act="src" data-m="'+m+'"><div class="m">'+m+'</div><div>'+esc(s.t||'')+'</div></div>';
  }).join('')||'<div class="sub">空</div>';
  drawer.classList.add('on');
}
function renderLibrary(){
  var h='<h1>资料库</h1><div class="sub">'+SRC.length+' 张导图 · '+ATOMS.length+' 条原句 · 11 个内容域。只查不读。</div>';
  h+='<input class="line search" id="libq" placeholder="搜任意一句：边界 / 面试 / 提肛 / 被攻击" value="'+esc(state.libQ)+'">';
  var q=state.libQ.trim();
  if(q){
    var res=[];
    for(var i=0;i<ATOMS.length&&res.length<200;i++){ if(ATOMS[i].t.indexOf(q)>=0) res.push(ATOMS[i]); }
    h+='<div class="sub" style="margin:18px 0 4px">命中 '+res.length+(res.length>=200?'+':'')+' 条 · 点击看原图</div>';
    res.forEach(function(a){
      h+='<div class="lrow" data-act="src" data-m="'+a.m+'"><div class="m">'+a.m+'</div><div>'+esc(a.t)+'</div></div>';
    });
    view.innerHTML=h;
    var q2=document.getElementById('libq');
    q2.addEventListener('input',function(){ state.libQ=q2.value; renderLibrary(); var e=document.getElementById('libq'); e.focus(); e.setSelectionRange(e.value.length,e.value.length); });
    return;
  }
  var max=51;
  h+='<div class="domgrid">';
  DOMAINS.forEach(function(d,i){
    var refs=domMaps(d), leaves=[];
    d.c.forEach(function(code){ var s=SUBS[code]; if(!s) return; s.children.forEach(function(l){ if(l.refs.length) leaves.push(l); }); });
    h+='<div class="domcard" data-act="dom" data-i="'+i+'">'+
      '<div class="dc">'+refs.length+'<span>张</span></div>'+
      '<div class="dt">'+esc(d.n)+'</div>'+
      '<div class="dd">'+esc(d.d)+'</div>'+
      '<div class="dbar"><i style="width:'+Math.round(refs.length/max*100)+'%"></i></div>'+
      '<div class="dch">'+leaves.slice(0,4).map(function(l){
        return '<span class="dchip" data-act="list" data-id="'+esc(l.id)+'" data-name="'+esc(l.name)+'">'+esc(l.name)+' <i>'+l.refs.length+'</i></span>';
      }).join('')+(leaves.length>4?'<span class="dmore">+'+(leaves.length-4)+'</span>':'')+'</div>'+
    '</div>';
  });
  h+='</div>';
  h+='<div class="hint" style="margin-top:18px">缺料（≤4 张）：关系与家庭 2。这些方向靠现有导图补不回来，要单独找资料。</div>';
  view.innerHTML=h;
  var q3=document.getElementById('libq');
  q3.addEventListener('input',function(){ state.libQ=q3.value; renderLibrary(); var e=document.getElementById('libq'); e.focus(); e.setSelectionRange(e.value.length,e.value.length); });
}

/* ================= SYSTEM ================= */
function renderSystem(){
  var h='<h1>体系</h1><div class="sub">分类原则：按「我现在要干什么」分，不按内容主题分。</div>';
  h+='<h2>五个库的边界<span class="ln"></span></h2><div class="card"><table class="tbl">'+
     '<tr><th>库</th><th>回答什么</th><th>数量</th></tr>'+
     '<tr><td>项目</td><td>需要持续多天、有验收标准的事</td><td>'+db.projects.length+'</td></tr>'+
     '<tr><td>做法</td><td>如果 X 就做 Y（R），或具体步骤（S）</td><td>'+db.methods.length+'</td></tr>'+
     '<tr><td>思维</td><td>解释世界怎么运转的模型</td><td>'+db.models.length+'</td></tr>'+
     '<tr><td>心态</td><td>遇到事时对自己说的一句话</td><td>'+db.mindsets.length+'</td></tr>'+
     '<tr><td>资料库</td><td>原始出处，只查不用</td><td>'+SRC.length+' 图</td></tr></table></div>';

  h+='<h2>判定顺序<span class="ln"></span></h2><div class="card"><ol class="ord">'+
     '<li>能持续多天 + 有验收 → <b>项目</b></li><li>是「如果 X → 做 Y」→ <b>做法 R</b></li>'+
     '<li>有具体步骤、能教人 → <b>做法 S</b></li><li>用来解释世界怎么运转 → <b>思维</b></li>'+
     '<li>一句顶住的话、遇事默念 → <b>心态</b></li><li>只是原始出处 → <b>资料库</b></li></ol>'+
     '<div class="hint">同一个主题会拆到不同库：例如「谁指控谁举证」是心态（#10），「被指责 → 只问依据」是做法（R03）。</div></div>';

  h+='<h2>万物皆项目<span class="ln"></span></h2><div class="card">'+
     '<div class="ord">规则：<b>任何行为都能建一张卡</b>。规划人生、写项目卡、选当前项目、今天推进一步、卡住了、让我改页面 —— 都可以是一个项目，挂上自己的执行包。</div>'+
     '<div class="hint" style="margin-top:8px">模板（'+((window.META_TEMPLATES||[]).length)+' 个）：'+((window.META_TEMPLATES||[]).map(function(x){return x.name;}).join(' · '))+'</div>'+
     '<div style="margin-top:10px"><button class="btn sm pri" data-act="tpl-add">从模板新建</button></div></div>';  h+='<h2>小类<span class="ln"></span></h2>';
  h+='<div class="card"><b>心态</b><div class="hint">'+catsOf(db.mindsets).map(function(c){return c+' '+db.mindsets.filter(function(m){return m.cat===c;}).length;}).join(' · ')+'</div>'+
     '<b style="display:block;margin-top:12px">思维</b><div class="hint">'+catsOf(db.models).map(function(c){return c+' '+db.models.filter(function(m){return m.cat===c;}).length;}).join(' · ')+'</div>'+
     '<b style="display:block;margin-top:12px">做法</b><div class="hint">'+catsOf(db.methods).map(function(c){return c+' '+db.methods.filter(function(m){return m.cat===c;}).length;}).join(' · ')+'</div>'+
     '<b style="display:block;margin-top:12px">项目</b><div class="hint">'+projCats.map(function(c){return c+' '+db.projects.filter(function(p){return p.cat===c;}).length;}).join(' · ')+'</div></div>';

  h+='<h2>每天怎么用<span class="ln"></span></h2><div class="card">'+
     '<div class="ord">1. 早上只看「今日」：三件事、今日心态一条。</div>'+
     '<div class="ord">2. 做完点勾；3 件完就停。</div>'+
     '<div class="ord">3. 睡前写成功日记 3 行。</div>'+
     '<div class="ord">4. 周日 20:30：「目标与计划 › 本周」只留 3–5 件，再拆「本日」。</div>'+
     '<div class="ord">5. 心态按编号背，先背 #01–#10。</div></div>';

  h+='<h2>内容包<span class="ln"></span></h2><div class="card">'+
     '<div class="ord">当前内容包：<b>'+esc(BUNDLE_VER)+'</b>　上次合并：新增 '+db.meta.added+' 条（'+esc(db.meta.at)+'）</div>'+
     '<div class="hint" style="margin-top:8px">合并只做一件事：<b>本地没有的 uid 才追加</b>。已有条目一个字段都不动，所以你改过的文字、写的笔记、勾选的动作、删掉的项目都不会被覆盖。</div>'+
     '<div class="hint">我以后加新导图时只新增 uid；不改旧 uid 的含义。删掉的项目记入 hidden，内容包更新也不会让它复活。</div>'+
     '<div class="hint">同一主题如果重写，会作为新 uid 追加，旧条目保留 —— 你自己决定删不删。</div>';
  var nl=((db.meta&&db.meta.newIds)||[]).map(function(id){
    var p=id.split('/'), kind=p[0], u=p[1];
    var arr=kind==='projects'?db.projects:db[kind];
    var it=(arr||[]).filter(function(x){return x.uid===u;})[0];
    if(!it) return null;
    return '<span class="dchip">'+({mindsets:'心态',models:'思维',methods:'做法',projects:'项目'}[kind]||kind)+' · '+esc(it.name||it.t||it.if||'')+'</span>';
  }).filter(Boolean);
  if(nl.length){
    h+='<div class="hint" style="margin-top:10px">本次新增 '+nl.length+' 条：</div><div class="dch" style="margin-top:6px">'+nl.slice(0,40).join('')+'</div>';
    h+='<div style="margin-top:10px"><button class="btn sm" data-act="clear-new">标记为已读</button></div>';
  }
  h+='</div>';
  h+='<h2>数据<span class="ln"></span></h2><div class="card">'+
     '<button class="btn pri" id="exp">导出 JSON 备份</button> '+
     '<label class="btn" style="display:inline-block">导入<input type="file" id="imp" accept=".json" style="display:none"></label> '+
     '<button class="btn" id="reset" style="color:var(--red)">恢复初始模板</button>'+
     '<div class="hint" style="margin-top:10px">已记录 '+Object.keys(db.diary).length+' 天日记 · '+Object.keys(db.mastered).length+' 条心态已掌握 · 存本机浏览器</div></div>';
  view.innerHTML=h;
  document.getElementById('exp').onclick=function(){
    var blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});
    var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='lifeos-'+todayKey()+'.json'; a.click();
  };
  document.getElementById('imp').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var r=new FileReader(); r.onload=function(){
      try{
        db=JSON.parse(r.result); db.v=3; db.hidden=db.hidden||[]; db.wins=db.wins||{}; db.feats=db.feats||[]; db.achieve=db.achieve||[];
        mergeNew(); db.projects.forEach(function(p){ p.content=p.content||[]; });
        save(); render(); toast('已导入，并合并了 '+db.meta.added+' 条新内容');
      }catch(err){ toast('格式不对'); }
    }; r.readAsText(f);
  };
  document.getElementById('reset').onclick=function(){
    if(!confirm('恢复初始模板会覆盖当前编辑，确定？')) return;
    db=clone(SEED); db.diary={}; db.checks={}; db.mastered={}; save(); render(); toast('已恢复');
  };
}

/* ================= router ================= */
function render(){
  var r=(location.hash||'#today').slice(1)||'today';
  document.body.classList.toggle('wide', r==='projects');
  document.querySelectorAll('.nav a').forEach(function(a){ a.classList.toggle('on',a.dataset.r===r); });
  if(r==='today') renderToday();
  else if(r==='wins') renderWins();
  else if(r==='goals') renderGoals();
  else if(r==='projects') renderProjects();
  else if(r==='minds') renderMinds();
  else if(r==='models') renderModels();
  else if(r==='methods') renderMethods();
  else if(r==='library') renderLibrary();
  else if(r==='system') renderSystem();
  else renderToday();
  var d=db.plans.day;
  var e1=document.getElementById('n-today'); if(e1) e1.textContent=d.filter(function(x){return x.done;}).length+'/'+d.length;
  window.scrollTo({top:0});
}

/* ================= actions ================= */
document.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]'); if(!el) return;
  var act=el.dataset.act, uid=el.dataset.uid;
  if(act==='src'){ e.preventDefault(); openSource(el.dataset.m); return; }
  if(act==='list'){
    e.preventDefault();
    var refs=[];
    TAX.forEach(function(t){t.children.forEach(function(s){s.children.forEach(function(l){ if(l.id===el.dataset.id) refs=l.refs; });});});
    var html=refs.map(function(m){return '<div class="lrow" data-act="src" data-m="'+m+'"><div class="m">'+m+'</div><div>'+esc(byM[m]?byM[m].t:'')+'</div></div>';}).join('');
    document.getElementById('dm').textContent='列表'; document.getElementById('dt').textContent=(el.dataset.name||'')+' · '+refs.length+' 张';
    document.getElementById('db').innerHTML=html||'<div class="sub">空</div>'; drawer.classList.add('on'); return;
  }
  if(act==='cat'){ state.cat[el.dataset.lib]=el.dataset.cat; render(); return; }
  var ctxk=el.dataset.ctx||'g', pc=packOf(ctxk);
  if(act==='ex-edit'){ if(!pc) return; pc.st.edit=!pc.st.edit; renderProjects(); return; }
  if(act==='ex-tab'){ if(!pc) return; pc.st.tab=el.dataset.k; renderProjects(); return; }
  if(act==='det-tab'){ state.detTab=el.dataset.k; renderProjects(); return; }
  if(act==='ex-toggle'){ if(!pc) return; pc.st.open[uid]=!pc.st.open[uid]; renderProjects(); return; }
  if(act==='g-toggle'){ if(!pc) return; pc.st.gopen[uid]=!pc.st.gopen[uid]; renderProjects(); return; }
  if(act==='proj-sort'){ state.projSort=!state.projSort; renderProjects(); return; }
  if(act==='proj-up'){ projMove(uid,-1); return; }
  if(act==='proj-down'){ projMove(uid,1); return; }
  if(act==='ex-up'||act==='ex-down'){
    if(!pc) return;
    var er0=pc.pack.rules.filter(function(x){return x.uid===uid;})[0]; if(!er0) return;
    var sib=pc.pack.rules.filter(function(x){return x.kind===er0.kind;});
    var j=sib.indexOf(er0)+(act==='ex-up'?-1:1);
    if(j<0||j>=sib.length) return;
    var other2=sib[j], a=pc.pack.rules.indexOf(er0), b=pc.pack.rules.indexOf(other2);
    pc.pack.rules[a]=other2; pc.pack.rules[b]=er0; save(); renderProjects(); return;
  }
  if(act==='g-up'||act==='g-down'){
    if(!pc) return;
    var gst=pc.pack.guide.stages, k=gst.map(function(x){return x.uid;}).indexOf(uid);
    var k2=k+(act==='g-up'?-1:1);
    if(k<0||k2<0||k2>=gst.length) return;
    var tmp=gst[k]; gst[k]=gst[k2]; gst[k2]=tmp; save(); renderProjects(); return;
  }
  if(act==='g-add'){
    if(!pc) return;
    openEdit('新增执行步骤',[{k:'t',label:'标题'},{k:'when',label:'什么时候做'},{k:'do',label:'具体做法（一行一条）',type:'textarea'},{k:'out',label:'产出'},{k:'broken',label:'被打断怎么办'}],{},function(v){
      if(!v.t) return;
      pc.pack.guide.stages.push({uid:genId('g'),t:v.t,when:v.when,do:(v.do||'').split('\n').filter(Boolean),out:v.out,broken:v.broken,refs:[]});
      save(); renderProjects();
    }); return;
  }
  if(act==='g-edit'){
    if(!pc) return;
    var sg=pc.pack.guide.stages.filter(function(x){return x.uid===uid;})[0]; if(!sg) return;
    openEdit('编辑执行步骤',[{k:'t',label:'标题'},{k:'when',label:'什么时候做'},{k:'do',label:'具体做法（一行一条）',type:'textarea'},{k:'out',label:'产出'},{k:'broken',label:'被打断怎么办'}],
      {t:sg.t,when:sg.when,do:(sg.do||[]).join('\n'),out:sg.out,broken:sg.broken},
      function(v){ sg.t=v.t; sg.when=v.when; sg.do=(v.do||'').split('\n').filter(Boolean); sg.out=v.out; sg.broken=v.broken; save(); renderProjects(); }); return;
  }
  if(act==='g-del'){ if(!pc) return; pc.pack.guide.stages=pc.pack.guide.stages.filter(function(x){return x.uid!==uid;}); save(); renderProjects(); return; }
  if(act==='ex-add'){
    if(!pc) return;
    openEdit('新增执行要点',[{k:'kind',label:'类型',type:'select',options:EXORD},{k:'t',label:'一句话'},{k:'d',label:'说明',type:'textarea'},{k:'steps',label:'执行步骤（一行一条，可空）',type:'textarea'}],{kind:'做法'},function(v){
      if(!v.t) return;
      pc.pack.rules.push({uid:genId('ex'),kind:v.kind,t:v.t,d:v.d,refs:[],steps:(v.steps||'').split('\n').filter(Boolean)}); save(); renderProjects();
    }); return;
  }
  if(act==='ex-item-edit'){
    if(!pc) return;
    var er=pc.pack.rules.filter(function(x){return x.uid===uid;})[0]; if(!er) return;
    openEdit('编辑执行要点',[{k:'kind',label:'类型',type:'select',options:EXORD},{k:'t',label:'一句话'},{k:'d',label:'说明',type:'textarea'},{k:'steps',label:'执行步骤（一行一条，可空）',type:'textarea'}],
      {kind:er.kind,t:er.t,d:er.d,steps:(er.steps||[]).join('\n')},
      function(v){ er.kind=v.kind; er.t=v.t; er.d=v.d; er.steps=(v.steps||'').split('\n').filter(Boolean); save(); renderProjects(); }); return;
  }
  if(act==='ex-del'){ if(!pc) return; pc.pack.rules=pc.pack.rules.filter(function(x){return x.uid!==uid;}); save(); renderProjects(); return; }
  if(act==='pk-copy'){
    var pp=db.projects.filter(function(x){return x.uid===state.openPid;})[0]; if(!pp) return;
    if(pp.pack && (pp.pack.rules.length||pp.pack.guide.stages.length) && !confirm('会覆盖本项目现有执行包，继续？')) return;
    pp.pack=clone({guide:db.execGuide, rules:db.execRules}) || {};
    pp.pack.guide=clone(db.execGuide); pp.pack.guide.uid='pg_'+pp.uid;
    pp.pack.guide.stages.forEach(function(s){ s.uid=genId('pg'); });
    pp.pack.rules=clone(db.execRules);
    pp.pack.rules.forEach(function(r){ r.uid=genId('pr'); });
    state.pk={tab:'guide',edit:false,open:{},gopen:{}};
    save(); renderProjects(); toast('已复制全局执行要点'); return;
  }
  if(act==='dom'){ var dm=DOMAINS[+el.dataset.i]; openList(dm.n, domMaps(dm)); return; }
  if(act==='edit-mode'){ var L=el.dataset.lib; state.edit[L]=!state.edit[L]; render(); return; }
  if(act==='tab-plan'){ state.planTab=el.dataset.k; renderGoals(); return; }
  if(act==='age-tab'){ state.ageTab=el.dataset.k; renderGoals(); return; }
  if(act==='goal-open'){ state.goalOpen[uid]=!state.goalOpen[uid]; renderGoals(); return; }
  if(act==='proj-tab'){ state.projTab=el.dataset.k; state.openPid=null; renderProjects(); return; }
  if(act==='open-proj'){ if(state.projSort) return; state.openPid=uid; state.detTab=state.detTab||'content'; renderProjects(); return; }
  if(act==='close-proj'){ state.openPid=null; renderProjects(); return; }
  if(act==='active-toggle'){ var i=db.active.indexOf(uid); if(i>=0) db.active.splice(i,1); else db.active.push(uid); save(); renderProjects(); return; }
  if(act==='act-toggle'){ var p=db.projects.filter(function(x){return x.uid===uid;})[0]; if(p){ p.acts[+el.dataset.i].done=!p.acts[+el.dataset.i].done; save(); renderProjects(); } return; }
  if(act==='toggle-day'){ var it=db.plans.day.filter(function(x){return x.uid===uid;})[0]; if(it){ it.done=!it.done; save(); render(); } return; }
  if(act==='add-day'){ openEdit('新增今日动作',[{k:'t',label:'动作'}],{},function(v){ if(v.t){ db.plans.day.push({uid:genId('d'),t:v.t,done:false}); save(); render(); } }); return; }
  if(act==='del-day'){ db.plans.day=db.plans.day.filter(function(x){return x.uid!==uid;}); save(); render(); return; }
  if(act==='goal-add'){ var k=el.dataset.k;
    openEdit('新增',[{k:'t',label:'内容'},{k:'why',label:'备注（可空）'}],{},function(v){ if(v.t){ var arr=arrOf(k); arr.push({uid:genId('g'),t:v.t,why:v.why||'',detail:'',done:false}); save(); render(); } }); return; }
  if(act==='goal-edit'){ var k2=el.dataset.k, arr2=arrOf(k2), it2=arr2.filter(function(x){return x.uid===uid;})[0]; if(!it2) return;
    openEdit('编辑',[{k:'t',label:'内容',type:'textarea'},{k:'why',label:'备注'}],it2,function(v){ it2.t=v.t; it2.why=v.why; save(); render(); }); return; }
  if(act==='goal-del'){ var k3=el.dataset.k; var a3=arrOf(k3); var idx=a3.findIndex(function(x){return x.uid===uid;}); if(idx>=0) a3.splice(idx,1); save(); render(); return; }
  if(act==='master'){ db.mastered[uid]=!db.mastered[uid]; save(); render(); return; }
  if(act==='open-mind'){ state.openMind=state.openMind===uid?null:uid; renderMinds(); return; }
  if(act==='check'){ var t=todayKey(); db.checks[t]=db.checks[t]||{}; db.checks[t][uid]=!db.checks[t][uid]; save(); render(); return; }
  if(act==='proj-cat'){ state.projCat=el.dataset.cat; renderProjects(); return; }
  if(act==='clear-new'){ db.meta.newIds=[]; save(); render(); return; }
  if(act==='mm-root'){ mmAddChild(null); return; }
  if(act==='mm-child'){ mmAddChild(el.dataset.id); return; }
  if(act==='mm-del'){ mmDel(el.dataset.id); return; }
  if(act==='mm-toggle'){
    var mp=db.projects.filter(function(x){return x.uid===state.openPid;})[0];
    var mloc=mp?mmFind(mp.content,el.dataset.id):null;
    if(mloc){ mloc.node.collapsed=!mloc.node.collapsed; save(); renderProjects(); }
    return;
  }
  if(act==='mm-expand'||act==='mm-collapse'){
    var mp2=db.projects.filter(function(x){return x.uid===state.openPid;})[0];
    if(mp2){ mmSetAll(mp2.content, act==='mm-collapse'); save(); renderProjects(); }
    return;
  }
  if(act==='mm-template'){
    var mp3=db.projects.filter(function(x){return x.uid===state.openPid;})[0];
    if(mp3 && !mp3.content.length){
      mp3.content=[
        {id:genId('n'),t:'目标：做成什么样算完成',children:[{id:genId('n'),t:'可验收的结果',children:[],collapsed:false}],collapsed:false},
        {id:genId('n'),t:'关键动作',children:[{id:genId('n'),t:'第一步',children:[],collapsed:false},{id:genId('n'),t:'第二步',children:[],collapsed:false}],collapsed:false},
        {id:genId('n'),t:'卡点与对策',children:[],collapsed:false}
      ];
      save(); renderProjects();
    }
    return;
  }
  if(act==='win-add'){
    var inp=document.getElementById('winq'), val=inp?inp.value.trim():'';
    if(!val){ toast('先写一件做成的事'); return; }
    var tk=todayKey(); db.wins[tk]=db.wins[tk]||[]; db.wins[tk].push({uid:genId('w'),t:val,ts:Date.now()});
    save(); render(); toast('已记下'); return;
  }
  if(act==='win-del'){ var dk=el.dataset.d; db.wins[dk]=(db.wins[dk]||[]).filter(function(x){return x.uid!==uid;}); save(); render(); return; }
  if(act==='feat-add'){ openEdit('新增壮举',[{k:'t',label:'做到了什么',type:'textarea'},{k:'d',label:'时间（如 2024 年 / 3 月）'}],{},function(v){ if(v.t){ db.feats.unshift({uid:genId('f'),t:v.t,d:v.d||''}); save(); render(); } }); return; }
  if(act==='feat-del'){ db.feats=db.feats.filter(function(x){return x.uid!==uid;}); save(); render(); return; }
  if(act==='ach-add'){ openEdit('新增历史高成就',[{k:'t',label:'成就',type:'textarea'},{k:'d',label:'时间'}],{},function(v){ if(v.t){ db.achieve.push({uid:genId('a'),t:v.t,d:v.d||''}); save(); render(); } }); return; }
  if(act==='ach-del'){ db.achieve=db.achieve.filter(function(x){return x.uid!==uid;}); save(); render(); return; }
  if(act==='tpl-add'){
    var tpls=window.META_TEMPLATES||[];
    if(!tpls.length){ toast('没有模板'); return; }
    openEdit('从模板新建项目',[
      {k:'tpl',label:'模板',type:'select',options:tpls.map(function(x){return x.name;})},
      {k:'name',label:'项目名（可改，留空用模板名）'}
    ],{},function(v){
      var t=tpls.filter(function(x){return x.name===v.tpl;})[0]; if(!t) return;
      var np={uid:genId('mt'),cat:t.cat,name:v.name||t.name,cycle:t.cycle,deadline:'',status:'未开始',
        why:t.why,note:'',stages:clone(t.stages||[]),
        acts:(t.acts||[]).map(function(a){return {t:a.t,done:false};}),
        minds:(t.minds||[]).slice(),content:[],pack:clone(t.pack||{guide:{title:'执行流程',d:'',stages:[]},rules:[]})};
      np.pack.guide.uid=genId('pg');
      (np.pack.guide.stages||[]).forEach(function(s){ s.uid=genId('pg'); });
      (np.pack.rules||[]).forEach(function(r){ r.uid=genId('pr'); });
      db.projects.push(np); db.active.push(np.uid);
      state.openPid=np.uid; state.detTab='pack'; state.pk={tab:'guide',edit:false,open:{},gopen:{}};
      save(); renderProjects(); toast('已从模板创建');
    });
    return;
  }  if(act==='proj-add'){ var cat=el.dataset.cat||projCats[0];
    openEdit('新增项目',[{k:'name',label:'名称'},{k:'cat',label:'分类',type:'select',options:projCats},{k:'why',label:'为什么做',type:'textarea'},{k:'cycle',label:'周期'},{k:'deadline',label:'截止时间（如 2026-12-31，可空）'}],{cat:cat,cycle:'90 天'},function(v){
      if(!v.name) return;
      db.projects.push({uid:genId('p'),cat:v.cat||cat,name:v.name,cycle:v.cycle||'',deadline:v.deadline||'',status:'未开始',why:v.why||'',note:'',stages:[],acts:[],minds:[]});
      save(); render(); toast('已新增');
    }); return; }
  if(act==='proj-del'){ if(!confirm('删除这个项目？')) return; if(db.hidden.indexOf(uid)<0) db.hidden.push(uid); db.projects=db.projects.filter(function(x){return x.uid!==uid;}); db.active=db.active.filter(function(x){return x!==uid;}); if(state.openPid===uid) state.openPid=null; save(); render(); return; }
  if(act==='proj-edit'){ var p2=db.projects.filter(function(x){return x.uid===uid;})[0]; if(!p2) return;
    openEdit('编辑项目',[{k:'name',label:'名称'},{k:'cat',label:'分类',type:'select',options:projCats},{k:'why',label:'为什么做',type:'textarea'},{k:'cycle',label:'周期'},{k:'deadline',label:'截止时间'},{k:'status',label:'状态',type:'select',options:['未开始','进行中','暂停','完成']}],p2,function(v){ p2.name=v.name; p2.cat=v.cat; p2.why=v.why; p2.cycle=v.cycle; p2.deadline=v.deadline; p2.status=v.status; save(); render(); }); return; }
  if(act==='kb-add'){
    var lib=el.dataset.lib;
    if(lib==='mindsets') openEdit('新增心态',[{k:'cat',label:'小类',type:'select',options:catsOf(db.mindsets)},{k:'name',label:'名称'},{k:'one',label:'一句话'},{k:'raw',label:'原句',type:'textarea'},{k:'how',label:'怎么做',type:'textarea'}],{cat:catsOf(db.mindsets)[0]},function(v){ if(v.name){ db.mindsets.push({uid:genId('m'),cat:v.cat,name:v.name,one:v.one,raw:v.raw,how:v.how,refs:[]}); save(); render(); } });
    if(lib==='models') openEdit('新增思维',[{k:'cat',label:'小类',type:'select',options:catsOf(db.models)},{k:'name',label:'名称'},{k:'one',label:'一句话'},{k:'use',label:'怎么用',type:'textarea'}],{cat:catsOf(db.models)[0]},function(v){ if(v.name){ db.models.push({uid:genId('t'),cat:v.cat,name:v.name,one:v.one,use:v.use,ref:''}); save(); render(); } });
    if(lib==='methods') openEdit('新增做法',[{k:'kind',label:'类型',type:'select',options:['trigger','step']},{k:'cat',label:'小类',type:'select',options:catsOf(db.methods)}],{},function(v){ if(v.kind==='trigger'){ db.methods.push({uid:genId('r'),kind:'trigger',cat:v.cat,if:'如果…',then:'就…',mind:''}); } else { db.methods.push({uid:genId('s'),kind:'step',cat:v.cat,name:'新步骤',body:''}); } save(); render(); });
    return;
  }
  if(act==='kb-edit'){
    var lib2=el.dataset.lib;
    var arr=db[lib2], item=arr.filter(function(x){return x.uid===uid;})[0]; if(!item) return;
    if(lib2==='mindsets') openEdit('编辑心态',[{k:'cat',label:'小类',type:'select',options:catsOf(db.mindsets)},{k:'name',label:'名称'},{k:'one',label:'一句话'},{k:'raw',label:'原句',type:'textarea'},{k:'how',label:'怎么做',type:'textarea'}],item,function(v){ item.cat=v.cat;item.name=v.name;item.one=v.one;item.raw=v.raw;item.how=v.how; save(); render(); });
    if(lib2==='models') openEdit('编辑思维',[{k:'cat',label:'小类',type:'select',options:catsOf(db.models)},{k:'name',label:'名称'},{k:'one',label:'一句话'},{k:'use',label:'怎么用',type:'textarea'}],item,function(v){ item.cat=v.cat;item.name=v.name;item.one=v.one;item.use=v.use; save(); render(); });
    if(lib2==='methods'){
      if(item.kind==='trigger') openEdit('编辑做法（触发）',[{k:'cat',label:'小类',type:'select',options:catsOf(db.methods)},{k:'if',label:'如果'},{k:'then',label:'就',type:'textarea'}],item,function(v){ item.cat=v.cat;item.if=v.if;item.then=v.then; save(); render(); });
      else openEdit('编辑做法（步骤）',[{k:'cat',label:'小类',type:'select',options:catsOf(db.methods)},{k:'name',label:'名称'},{k:'body',label:'做法',type:'textarea'}],item,function(v){ item.cat=v.cat;item.name=v.name;item.body=v.body; save(); render(); });
    }
    return;
  }
  if(act==='kb-del'){ var lib3=el.dataset.lib; if(!confirm('删除这一条？')) return; db[lib3]=db[lib3].filter(function(x){return x.uid!==uid;}); save(); render(); return; }
});

function arrOf(k){
  if(k==='life'||k==='age25'||k==='age28'||k==='age30'||k==='age35'||k==='year'||k==='month') return db.goals[k]||[];
  if(k==='y2026') return db.plans.y2026||[];
  if(k==='y2027') return db.plans.y2027||[];
  if(k==='week') return db.plans.week;
  return db.plans.day;
}

/* ================= boot ================= */
window.__OS={db:db,state:state,render:render,renderProjects:renderProjects};
window.addEventListener('hashchange',render);
render();
})();













