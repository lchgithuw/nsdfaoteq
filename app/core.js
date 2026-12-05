(function(){
'use strict';
var App = window.App = window.App || {};
App.views = {};
App.actions = {};
/* ================= 版本控制 ================= */
App.APP_VERSION = '6.1.0-rw';
/* 存储 key 设计（新旧隔离，互不覆盖）：
   - LEGACY_KEYS: 旧版数据，只读，绝不写入
   - LS_NEW:      新版数据（v6），读写用这个
   - MODE:        'export' = 只读导出模式；'rw' = 正常运行
*/
App.LEGACY_KEYS = ['brensheng.v5','lifeos.v3'];
App.LS = 'brensheng.v6';          // 新字段：v6
App.MODE_KEY = '__brensheng_mode_v6';
App.MODE = 'rw';                  // 默认正常读写（新字段 v6）；旧字段只读
App._loadSource = '新数据';
App.LIMITS = { day:5, cand:10 };
App.OLD = 'lifeos.v3';
App.db = null;
App.state = { fold:'', triage:'', projTab:'current', projQ:'', libTab:'scene', libCat:'', moveMode:'说', libQ:'', libManage:false, libExpand:'', midMode:'tree', curAge:'' };

/* ---------- 工具 ---------- */
var U = App.util = {};
U.$ = function(id){ return document.getElementById(id); };
U.esc = function(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
U.pad = function(n){ return String(n).padStart(2,'0'); };
U.uid = function(p){ return (p||'x')+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,5); };
U.clone = function(o){ return JSON.parse(JSON.stringify(o)); };
U.todayKey = function(d){ d=d||new Date(); return d.getFullYear()+'-'+U.pad(d.getMonth()+1)+'-'+U.pad(d.getDate()); };
U.weekKey = function(d){
  d=d||new Date();
  var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  var day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day);
  var y=new Date(Date.UTC(t.getUTCFullYear(),0,1));
  var w=Math.ceil(((t-y)/86400000+1)/7);
  return t.getUTCFullYear()+'-W'+U.pad(w);
};
U.dayNo = function(){
  var s=new Date((App.db&&App.db.profile.start)||U.todayKey());
  var n=Math.floor((new Date()-s)/86400000)+1;
  return n>0?n:1;
};
U.fmt = function(ms){
  ms=Math.max(0,ms); var s=Math.floor(ms/1000);
  var h=Math.floor(s/3600), m=Math.floor((s%3600)/60), ss=s%60;
  return (h?h+':':'')+U.pad(m)+':'+U.pad(ss);
};
var toastT=null;
U.toast = function(msg){
  var el=U.$('toast'); if(!el) return;
  el.textContent=msg; el.classList.add('on');
  clearTimeout(toastT); toastT=setTimeout(function(){ el.classList.remove('on'); },1600);
};

/* ---------- 列表长按拖动排序（鼠标按住 / 手指按住 400ms 后进入拖动） ---------- */
U.longDrag = function(host, opts){
  if(!host) return;
  opts=opts||{};
  var rowSel=opts.rowSel||'[data-uid]', zoneSel=opts.zoneSel, delay=opts.delay||400;
  var press=null, st=null;
  function rowOf(el){ while(el&&el!==host){ if(el.nodeType===1&&el.matches(rowSel)) return el; el=el.parentNode; } return null; }
  function zoneOf(el){ if(!zoneSel) return host; while(el&&el!==host){ if(el.nodeType===1&&el.matches(zoneSel)) return el; el=el.parentNode; } return null; }
  function rowsIn(z){ return Array.prototype.slice.call(z.querySelectorAll(rowSel)).filter(function(x){ return x!==st.row; }); }
  function clearPress(){ if(press){ clearTimeout(press.t); press=null; } }
  function end(){
    if(!st) return;
    var s=st; st=null;
    s.row.classList.remove('pdrag-on'); s.row.style.transform='';
    host.classList.remove('pdrag-host');
    var g=U.$('dropGhost'); if(g&&g.parentNode) g.parentNode.removeChild(g);
    Array.prototype.forEach.call(host.querySelectorAll('.pdrag-zone'),function(z){ z.classList.remove('pdrag-zone'); });
  }
  function start(x,y){
    if(!press) return;
    st={row:press.row, x:x, y:y, moved:false};
    clearPress();
    st.row.classList.add('pdrag-on');
    host.classList.add('pdrag-host');
    if(zoneSel) Array.prototype.forEach.call(host.querySelectorAll(zoneSel),function(z){ z.classList.add('pdrag-zone'); });
  }
  function move(e){
    var touch=(e.touches&&e.touches[0])||null;
    var x=touch?touch.clientX:e.clientX, y=touch?touch.clientY:e.clientY;
    if(st&&st.swallowClick) return;
    if(!st){
      if(!press) return;
      if(Math.abs(x-press.x)+Math.abs(y-press.y)>8) clearPress(); // 长按前就滑开 = 当滚动/点击，不拖
      return;
    }
    e.preventDefault();
    if(!st.moved){
      if(Math.abs(y-st.y)<=3) return;   // 挪了一两像素不算拖动
      st.moved=true;
    }
    st.row.style.transform='translateY('+(y-st.y)+'px)';
    st.target=computeTarget(x,y);
  }
  /* 当前指针落在哪个区、插到哪一行前面（null = 插到末尾） */
  function computeTarget(x,y){
    if(!st) return null;
    var z=zoneOf(document.elementFromPoint(x,y))||zoneOf(st.row);
    if(!z) return null;
    var rows=rowsIn(z), after=null;
    for(var i=0;i<rows.length;i++){
      var r=rows[i].getBoundingClientRect();
      if(y<r.top+r.height/2){ after=rows[i]; break; }
    }
    var ghost=U.$('dropGhost');
    if(!ghost){ ghost=document.createElement('div'); ghost.id='dropGhost'; ghost.className='dropghost'; }
    if(after) z.insertBefore(ghost,after); else z.appendChild(ghost);
    return {z:z, after:after};
  }
  function up(e){
    var s=st;
    clearPress();
    if(!s) return;
    var touch=(e.changedTouches&&e.changedTouches[0])||null;
    var x=touch?touch.clientX:e.clientX, y=touch?touch.clientY:e.clientY;
    if(s.moved&&typeof x==='number'&&typeof y==='number') s.target=computeTarget(x,y);
    var moved=s.moved, tgt=s.target;
    end();
    if(!moved) return; // 没动 = 普通点击，交给 click 处理
    // 拖动结束时浏览器还会补一个 click，必须先吞掉，否则会误触「开项目」等操作
    st={swallowClick:true};
    setTimeout(function(){ if(st&&st.swallowClick) st=null; },250);
    var tz=tgt?tgt.z:null;
    if(opts.onDrop){ opts.onDrop(s.row, tz?tz.getAttribute(opts.zoneAttr||'data-zone'):null, tgt?tgt.after:null); }
  }
  function onDown(e){
    if(st&&st.swallowClick) return;
    if(e.button!==undefined&&e.button!==0) return;
    if(e.touches&&e.touches.length>1) return;
    var row=rowOf(e.target);
    if(!row) return;
    if(e.target.closest&&e.target.closest('button,button *,a,a *,input,select,textarea')) return;
    clearPress();
    var touch=(e.touches&&e.touches[0])||null;
    press={row:row, t:setTimeout(function(){ var p=press; if(p) start(p.x,p.y); }, delay), x:touch?touch.clientX:e.clientX, y:touch?touch.clientY:e.clientY};
  }
  host.addEventListener('mousedown',onDown);
  host.addEventListener('touchstart',onDown,{passive:true});
  document.addEventListener('mousemove',move);
  document.addEventListener('touchmove',move,{passive:false});
  host.addEventListener('mouseup',up);
  host.addEventListener('touchend',up);
  host.addEventListener('touchcancel',function(){ clearPress(); end(); });
  host.addEventListener('mouseleave',function(){ if(st) end(); });
  // 拖动结束后浏览器还会补一个 click，先吞掉；新的一次点击（mousedown）会清掉这个标记
  host.addEventListener('click',function(e){
    if(st&&st.swallowClick){ st=null; e.preventDefault(); e.stopPropagation(); }
  },true);
};

/* ---------- 今日槽 / 候选 / 当前：唯一入口 ---------- */
App.slots = {
  day: function(){ return App.db.daySlots||[]; },
  cands: function(){ return App.db.cands||[]; },
  has: function(id){ return App.slots.day().indexOf(id)>=0; },
  isCand: function(id){ return App.slots.cands().indexOf(id)>=0; },
  stateOf: function(p){
    if(!p) return 'none';
    if(App.db.current===p.uid&&App.slots.has(p.uid)) return 'current';
    if(App.slots.has(p.uid)) return 'day';
    if(App.slots.isCand(p.uid)) return 'cand';
    return 'none';
  },
  addDay: function(id){
    var db=App.db;
    if(!P.byId(id)) return {ok:false,msg:'项目不存在'};
    if(App.slots.has(id)) return {ok:true,msg:'已在今天'};
    if(db.daySlots.length>=App.LIMITS.day) return {ok:false,msg:'今天最多 '+App.LIMITS.day+' 个项目，先移出一个'};
    db.daySlots.push(id);
    db.cands=db.cands.filter(function(x){ return x!==id; });
    App.saveNow(); return {ok:true,msg:'已加入今天'};
  },
  removeDay: function(id){
    var db=App.db;
    db.daySlots=db.daySlots.filter(function(x){ return x!==id; });
    if(db.current===id) db.current=null;
    App.saveNow(); return {ok:true,msg:'已移出今天'};
  },
  addCand: function(id){
    var db=App.db;
    if(!P.byId(id)) return {ok:false,msg:'项目不存在'};
    if(App.slots.isCand(id)) return {ok:true,msg:'已是候选'};
    if(App.slots.has(id)) return {ok:false,msg:'已在今天，不需要加候选'};
    if(db.cands.length>=App.LIMITS.cand) return {ok:false,msg:'候选已满 '+App.LIMITS.cand+' 个，先移出一个'};
    db.cands.push(id);
    App.saveNow(); return {ok:true,msg:'已加入候选'};
  },
  removeCand: function(id){
    App.db.cands=(App.db.cands||[]).filter(function(x){ return x!==id; });
    App.saveNow(); return {ok:true,msg:'已移出候选'};
  },
  /* 拖拽移动：zone = 'day' | 'cand'，index = 插入位置
     规则：
     - 拖入 day 且已满 → day 最后一个被挤到 cand 第一位（若 cand 满，则 cand 最后一个掉出）
     - 拖入 cand 且已满 → 拒绝（toast）
  */
  moveSlot: function(uid, zone, index){
    var db=App.db;
    if(!P.byId(uid)) return {ok:false,msg:'项目不存在'};
    var day=db.daySlots.slice();
    var cand=db.cands.slice();
    var fromDay=day.indexOf(uid)>=0, fromCand=cand.indexOf(uid)>=0;
    if(fromDay) day.splice(day.indexOf(uid),1);
    if(fromCand) cand.splice(cand.indexOf(uid),1);
    index=Math.max(0,index|0);
    if(zone==='day'){
      if(index>day.length) index=day.length;
      day.splice(index,0,uid);
      while(day.length>App.LIMITS.day){
        var overflow=day.pop();
        if(overflow===uid){ day.unshift(uid); break; }
        cand.unshift(overflow);   // 溢出的推到候选第一位
      }
      while(cand.length>App.LIMITS.cand) cand.pop();
    }else{
      if(fromDay&&cand.length>=App.LIMITS.cand) return {ok:false,msg:'候选已满 ' + App.LIMITS.cand + ' 个'};
      if(index>cand.length) index=cand.length;
      cand.splice(index,0,uid);
      while(cand.length>App.LIMITS.cand) cand.pop();
    }
    db.daySlots=day; db.cands=cand;
    if(db.current&&day.indexOf(db.current)<0) db.current=null;
    App.saveNow();
    return {ok:true,msg:'已移动'};
  },
  setCurrent: function(id){
    var db=App.db;
    if(!P.byId(id)) return {ok:false,msg:'项目不存在'};
    var r=App.slots.addDay(id);
    if(!r.ok) return r;
    if(db.current&&db.current!==id&&db.daySlots.indexOf(db.current)>=0){
      var cur=P.byId(db.current);
      if(cur){ cur.paused=true; cur.pausedAt=Date.now(); }
    }
    db.current=id;
    var p=P.byId(id); if(p){ p.paused=false; }
    App.saveNow(); return {ok:true,msg:'已设为当前'};
  }
};

/* ---------- 项目查询 ---------- */
var P = App.proj = {};
P.byId = function(id){ return (App.db.projects||[]).filter(function(p){ return p.uid===id; })[0]||null; };
P.current = function(){
  if(!App.db||!App.db.current) return null;
  var p=P.byId(App.db.current);
  return p&&!p.archived?p:null;
};
P.next = function(p){
  if(!p||!p.tree) return '';
  var node=p.tree;
  while(node){
    if(node.__stop) break;
    if(!node.items||!node.items.length) return node.t||'';
    var i=Math.max(0,Math.min(node.cur||0,node.items.length-1));
    node=node.items[i];
  }
  return (p.tree&&p.tree.t)||'';
};
P.progress = function(p){
  var a=p.acts||[], done=a.filter(function(x){ return x.done; }).length;
  return {done:done,total:a.length,pct:a.length?Math.round(done/a.length*100):0};
};
P.mind = function(id){ return (App.db.mindsets||[]).filter(function(m){ return m.uid===id; })[0]||null; };

/* ---------- 存储 ---------- */
var saveT=null;
App._lastSerialized=null;
App._storageOK=true;
App.saveNow = function(){
  if(App.MODE==='export'){
    // 只读导出模式：完全不动 localStorage / IndexedDB
    App._storageOK=true;
    return true;
  }
  var txt;
  try{ txt=JSON.stringify(App.db); }catch(e){ return false; }
  App._lastSerialized=txt;
  var ok=false;
  try{
    localStorage.setItem(App.LS,txt);
    // 回读校验：某些 iOS file:// 会“成功”但实际没写进去
    var back=localStorage.getItem(App.LS);
    ok=(back===txt);
  }catch(e){ ok=false; }
  // 镜像到 IndexedDB（file:// 下 localStorage 不可靠时的兜底）
  try{
    if(window.indexedDB){
      var rq=indexedDB.open('brensheng',1);
      rq.onupgradeneeded=function(e){ try{ e.target.result.createObjectStore('kv'); }catch(x){} };
      rq.onsuccess=function(e){
        try{
          var db=e.target.result;
          var tx=db.transaction('kv','readwrite');
          tx.objectStore('kv').put(txt,App.LS);
          tx.oncomplete=function(){ try{ db.close(); }catch(x){} };
        }catch(x){}
      };
    }
  }catch(e){}
  App._storageOK=ok;
  App._dirty=!ok;
  if(!ok) App._warnStorage(true);
  return ok;
};
App._warnStorage=function(force){
  var now=Date.now();
  if(!force&&App._storageWarned) return;
  if(App._lastWarnAt&&now-App._lastWarnAt<8000) return;
  App._lastWarnAt=now; App._storageWarned=true;
  setTimeout(function(){
    U.toast('⚠ 浏览器未能保存数据（手机 file:// 常见）。请改用本地服务器或托管地址，否则刷新会丢。');
  },600);
};
App.storageProbe=function(){
  var k='__probe_'+Date.now();
  try{ localStorage.setItem(k,'1'); var v=localStorage.getItem(k); localStorage.removeItem(k); return v==='1'; }
  catch(e){ return false; }
};
App.save = function(){
  clearTimeout(saveT);
  saveT=setTimeout(App.saveNow,200);
};
App.migrate = function(d){
  if(d.v==null) d.v=5;   // 记录来源版本号
  var _fromVersion=d.v; d.v=6;   // 统一升级到 v6 结构
  d._fromVersion=_fromVersion;
  if(!d||typeof d!=='object') throw new Error('数据格式不对');
  d.profile=d.profile||{stage:'',theme:'',start:U.todayKey()};
  d.profile.lifeGoal=d.profile.lifeGoal||'';
  d.goalTree=d.goalTree||{};
  d.ages=Array.isArray(d.ages)?d.ages:[];
  d.profile.ages=Array.isArray(d.profile.ages)?d.profile.ages:[];
  d.goals=d.goals||{life:[]};
  d.plans=d.plans||{week:[],day:[]};
  d.plans.week=d.plans.week||[]; d.plans.day=d.plans.day||[];
  d.projects=(d.projects||[]).map(function(p){
    p.entry=p.entry||''; p.next=p.next||''; p.done=p.done||''; p.archived=!!p.archived;
    p.acts=p.acts||[]; p.minds=p.minds||[]; p.models=p.models||[]; p.cards=Array.isArray(p.cards)?p.cards:[];
    p.assets=Array.isArray(p.assets)?p.assets:[];
    p.outputs=Array.isArray(p.outputs)?p.outputs:[];
    p.tags=Array.isArray(p.tags)?p.tags:[];
    p.goals=Array.isArray(p.goals)?p.goals:[];
    p.learned=p.learned||'';
    p.dateStart=p.dateStart||'';
    p.dateEnd=p.dateEnd||'';
    p.subs=Array.isArray(p.subs)?p.subs:[]; p.stages=p.stages||[]; p.stage=p.stage||0;
  if(!p.tree){
    p.tree={t:p.name||'项目',d:p.why||'',cur:0,items:(p.stages||[]).map(function(st){
      return {t:st.t||'',d:st.d||'',cur:0,items:[]};
    })};
  }
  /* 多导图：老数据只有 p.tree，统一整理成 p.maps，p.mmId 指向当前那张 */
  (function(){
    if(!Array.isArray(p.maps)) p.maps=(p.tree&&typeof p.tree==='object')?[p.tree]:[];
    p.maps=p.maps.filter(function(x){ return x&&typeof x==='object'; });
    if(!p.maps.length) p.maps.push(p.tree&&typeof p.tree==='object'?p.tree:{t:p.name||'项目',d:p.why||'',cur:0,items:[]});
    p.maps.forEach(function(m){ if(!m.uid) m.uid=U.uid('n'); });
    if(!p.mmId||!p.maps.some(function(x){ return x.uid===p.mmId; })) p.mmId=p.maps[0].uid;
    p.tree=p.maps[0];
    if(!(p.treeCur&&typeof p.treeCur==='string')) p.treeCur='';
  })();
  (function ensureUid(node){
    if(!node.uid) node.uid=U.uid('n');
    (node.items||[]).forEach(ensureUid);
  })(p.tree);
  (function fix(node){
    node.items=node.items||[];
    node.cur=Math.max(0,Math.min(node.cur||0,Math.max(0,node.items.length-1)));
    node.items.forEach(fix);
  })(p.tree);
  p.maps.forEach(function(m){
    (function ensureUid(node){
      if(!node.uid) node.uid=U.uid('n');
      (node.items||[]).forEach(ensureUid);
    })(m);
    (function fix2(node){
      node.items=node.items||[];
      node.cur=Math.max(0,Math.min(node.cur||0,Math.max(0,node.items.length-1)));
      node.items.forEach(fix2);
    })(m);
  });
    if(!p.next){ var a=p.acts.filter(function(x){ return !x.done; })[0]; p.next=a?a.t:''; }
    if(p.sheets==null) p.sheets=[];
    if(!Array.isArray(p.sheets)) p.sheets=[];
    if(p.sheets.length&&App.sheets&&App.sheets.of){
      p.sheets=p.sheets.filter(function(s){ return s&&typeof s==='object'; });
      p.sheets.forEach(function(s){
        if(!s.uid) s.uid=U.uid('st');
        if(!s.t) s.t='表格';
        s.cols=(Array.isArray(s.cols)?s.cols:[]).filter(function(c){ return c&&typeof c==='object'; });
        var seen={};
        s.cols.forEach(function(c){
          if(!c.id||seen[c.id]) c.id=U.uid('col');
          seen[c.id]=1;
          if(c.n==null) c.n='';
          if(!c.w||c.w<40||c.w>2000) c.w=150;
          if(!c.filter||typeof c.filter!=='object') c.filter={on:false,v:'',sel:[]};
          if(!Array.isArray(c.filter.sel)) c.filter.sel=[];
          c.filter.on=!!c.filter.on;
          c.filter.v=c.filter.v==null?'':String(c.filter.v);
        });
        s.rows=(Array.isArray(s.rows)?s.rows:[]).filter(function(r){ return r&&typeof r==='object'; });
        s.rows.forEach(function(r){
          if(!r.uid) r.uid=U.uid('r');
          if(!r.c||typeof r.c!=='object') r.c={};
        });
        if(!s.res||typeof s.res!=='object') s.res={};
        if(!s.state||typeof s.state!=='object') s.state={};
      });
    }
    return p;
  });
  d.active=d.active||[];
  d.daySlots=Array.isArray(d.daySlots)?d.daySlots:[];
  d.cands=Array.isArray(d.cands)?d.cands:[];
  // 旧 active 字段保留但不参与逻辑（今日/候选分别用 daySlots / cands）
  d.active=d.active||[];
  d.dayDate=d.dayDate||U.todayKey();
  // 跨天：清空今日槽（项目本身不变）
  // 跨天不再清空：今日在跑由用户手动维护（旧逻辑会每天午夜清空导致“重置”）
  if(d.dayDate!==U.todayKey()){ d.dayDate=U.todayKey(); }
  // 旧 active 字段不再参与今日槽/候选的恢复（会导致被移除的项目“复活”）
  d.daySlots=d.daySlots.filter(function(id){ return d.projects.some(function(p){ return p.uid===id&&!p.archived; }); }).slice(0,App.LIMITS.day);
  d.cands=d.cands.filter(function(id){ return d.projects.some(function(p){ return p.uid===id&&!p.archived; })&&d.daySlots.indexOf(id)<0; }).slice(0,App.LIMITS.cand);
  // 项目面板拖动排序留下的显式顺序：去掉已不存在的项目，没排过的排在后面
  d.projOrder=Array.isArray(d.projOrder)?d.projOrder.filter(function(id){ return d.projects.some(function(p){ return p.uid===id; }); }):[];
  d.archOrder=Array.isArray(d.archOrder)?d.archOrder.filter(function(id){ return d.projects.some(function(p){ return p.uid===id; }); }):[];
  if(d.current&&d.projects.some(function(p){ return p.uid===d.current&&!p.archived; })){
    if(d.daySlots.indexOf(d.current)<0){
      if(d.daySlots.length<App.LIMITS.day) d.daySlots.push(d.current);
      else d.current=null;
    }
  }else if(d.current){ d.current=null; }
  d.paused=d.paused||[];
  d.mindsets=d.mindsets||[]; d.models=d.models||[]; d.methods=d.methods||[];
  d.inbox=d.inbox||[];
  d.notes=d.notes||{}; d.diary=d.diary||{}; d.wins=d.wins||{};
  d.meta=d.meta||{};
  if(d.meta.onboarded==null) d.meta.onboarded=false;
  if(!d.meta.movesSeeded){
    (window.UNIVERSAL_MOVES||[]).forEach(function(m){
      if(!d.methods.some(function(x){ return x.uid===m.uid; })) d.methods.push(U.clone(m));
    });
    d.meta.movesSeeded=true;
  }
  d.review=d.review||{weeks:{}};
  if(Array.isArray(d.review.weeks)) d.review.weeks={};
  d.review.log=Array.isArray(d.review.log)?d.review.log:[];
  d.runtime=Object.assign({mode:'project',timer:null,lifeEnd:0,lifeBudget:90,ended:null},d.runtime||{});
  if(d.runtime.timer&&d.runtime.timer.end<Date.now()) d.runtime.timer=null;
  (window.UNIVERSAL_MOVES||[]).forEach(function(m){
    var ex=d.methods.filter(function(x){ return x.uid===m.uid; })[0];
    if(ex){ if(!ex.name) ex.name=m.name; if(!ex.mode) ex.mode=m.mode; }
  });
  d.current=d.current||null;
  if(d.current&&!d.projects.some(function(p){ return p.uid===d.current; })) d.current=null;
  return d;
};
App.fresh = function(){
  var d=U.clone(window.LIFEOS_SEED||{});
  d.projects=(d.projects||[]).slice();
  (window.AUTO_PROJECTS||[]).forEach(function(p){
    if(!d.projects.some(function(x){ return x.uid===p.uid; })) d.projects.push(U.clone(p));
  });
  return App.migrate(d);
};
/* 读取：localStorage → IndexedDB 镜像 → 旧版 → 全新；异步回调 cb(db) */
App._legacyHintShown=false;
App.load = function(cb){
  function tryKey(k){
    try{
      var raw=localStorage.getItem(k);
      if(raw){ var o=JSON.parse(raw); if(o&&typeof o==='object'){ App._loadSource=k; return App.migrate(o); } }
    }catch(e){}
    return null;
  }
  function fromLS(){
    // 正常读写模式：只读新 key（v6），绝不读旧 key 写回
    var d=tryKey(App.LS);
    if(d) return d;
    if(App.MODE==='export'){
      for(var j=0;j<App.LEGACY_KEYS.length;j++){
        var d2=tryKey(App.LEGACY_KEYS[j]);
        if(d2) return d2;
      }
    }
    return null;
  }
  function fromIDB(done){
    if(!window.indexedDB) return done(null);
    try{
      var rq=indexedDB.open('brensheng',1);
      rq.onupgradeneeded=function(e){ try{ e.target.result.createObjectStore('kv'); }catch(x){} };
      rq.onerror=function(){ done(null); };
      rq.onsuccess=function(e){
        try{
          var db=e.target.result;
          if(!db.objectStoreNames.contains('kv')){ db.close(); return done(null); }
          var tx=db.transaction('kv','readonly');
          var g=tx.objectStore('kv').get(App.LS);
          g.onsuccess=function(){ try{ db.close(); }catch(x){} done(g.result?App.migrate(JSON.parse(g.result)):null); };
          g.onerror=function(){ done(null); };
        }catch(x){ done(null); }
      };
    }catch(e){ done(null); }
  }
  var db=fromLS();
  /* 若 IndexedDB 镜像存在且比 localStorage 更新，优先用镜像（防止写失败导致回退到旧快照） */
  if(db&&window.indexedDB){
    try{
      var rq0=indexedDB.open('brensheng',1);
      rq0.onsuccess=function(e){
        try{
          var d0=e.target.result;
          if(!d0.objectStoreNames.contains('kv')){ d0.close(); return; }
          var tx0=d0.transaction('kv','readonly');
          var g0=tx0.objectStore('kv').get(App.LS);
          g0.onsuccess=function(){
            try{ d0.close(); }catch(x){}
            if(!g0.result) return;
            var m=App.migrate(JSON.parse(g0.result));
            var lsCount=(db.projects||[]).length, idbCount=(m.projects||[]).length;
            if(idbCount>lsCount || ((m.meta&&m.meta.updatedAt)||0) > ((db.meta&&db.meta.updatedAt)||0)){
              App.db=m; App._restoredFromMirror=true;
              U.toast('已从 IndexedDB 镜像恢复（比本地存储更新）');
              App.render&&App.render();
            }
          };
        }catch(x){}
      };
    }catch(e){}
  }
  if(db){ App.db=db; if(!App.db.current) App.db.current=(App.db.current||null); if(cb) cb(db); return; }
  fromIDB(function(idb){
    if(idb){ App.db=idb; U.toast('已从本机缓存恢复数据'); if(cb) cb(idb); return; }
    App.db=App.fresh();
    App._loadSource='空数据（未找到 v6 数据）';
    // 有旧 key 时提示可导入，但不自动读取/写入
    var hasLegacy=false;
    try{ hasLegacy=App.LEGACY_KEYS.some(function(k){ return !!localStorage.getItem(k); }); }catch(e){}
    App._legacyAvailable=hasLegacy;
    if(cb) cb(App.db);
  });
};

/* ---------- 路由 / 渲染 ---------- */
App.route = function(){
  var r=(location.hash||'#today').slice(1);
  return ['today','projects','library','goals','review','help','data'].indexOf(r)>=0?r:'today';
};
App.go = function(r){ location.hash='#'+r; };
App.render = function(){
  var r=App.route();
  var links=document.querySelectorAll('.nav nav a');
  for(var i=0;i<links.length;i++) links[i].className=links[i].getAttribute('data-r')===r?'on':'';
  var v=U.$('view'); if(!v) return;
  var view=App.views[r]||App.views.today;
  v.innerHTML=view.render();
  if(view.bind) view.bind();
};
App.action = function(name,fn){ App.actions[name]=fn; };
/* 只读模式白名单：这些动作不改数据，放行 */
App.READONLY_ALLOW = ['data.export','data.export-small','data.copy-json','data.import','today.fold','proj.tab','lib.tab','lib.mode','lib.cat','lib.expand','lib.moveinfo','today.mid','rt.mode','goals.age','help.page','mm-open','mm-fit-form','rt.push-life'];
App.guardReadonly = function(name){
  if(App.MODE!=='export') return false;
  if(App.READONLY_ALLOW.indexOf(name)>=0) return false;
  U.toast('只读导出模式：不在旧数据上做任何修改。先导出 JSON，再切换到读写模式。');
  return true;
};

/* ---------- 弹层 ---------- */
App._onSave=null;
App.modal = {
  isOpen:false,
  open: function(o){
    var m=U.$('modal'), mask=U.$('mask');
    U.$('mtitle').textContent=o.title||'';
    U.$('mbody').innerHTML=o.body||'';
    U.$('mfoot').style.display=o.onSave?'flex':'none';
    U.$('msave').textContent=o.saveText||'保存';
    App._onSave=o.onSave||null;
    App.modal.isOpen=true;
    m.classList.add('on'); mask.classList.add('on');
  },
  close: function(){
    U.$('modal').classList.remove('on');
    U.$('mask').classList.remove('on');
    App._onSave=null;
    App.modal.isOpen=false;
  }
};
function depthLabel(d){ return ['项目','阶段','段落','句子','槽'][d]||('第'+(d+1)+'层'); }
function depthHint(d){
  return ['这一件事的名字','这一段干什么','这一段讲什么','这一句什么功能','这一句里填什么'][d]||'再往下写一层';
}
function canGoDeeper(depth){ return true; }
function treeKidsHTML(items,depth){
  var h='<div class="tkids tk'+depth+'">';
  items.forEach(function(it,i){
    h+='<div class="tnode d'+depth+'"><div class="trow">'
      +'<span class="tlevel">'+depthLabel(depth)+'</span>'
      +'<span class="tidx">'+(i+1)+'</span>'
      +'<input class="tt" placeholder="'+depthHint(depth)+'" value="'+U.esc(it.t||'')+'">'
      +'<span class="tbtns">'
      +'<button type="button" data-stage-act="tup">↑</button>'
      +'<button type="button" data-stage-act="tdown">↓</button>'
      +'<button type="button" data-stage-act="tdel">×</button></span></div>'
      +'<textarea class="td" rows="2" placeholder="'+depthHint(depth)+'">'+U.esc(it.d||'')+'</textarea>'
      +treeKidsHTML(it.items||[],depth+1)
      +'<button type="button" class="addchild" data-stage-act="addchild">+ 加一层（'+depthLabel(depth+1)+'）</button>'
      +'</div>';
  });
  return h+'</div>';
}
function makeNode(depth){
  var t=document.createElement('div');
  t.className='tnode d'+depth;
  t.innerHTML='<div class="trow"><span class="tlevel">'+depthLabel(depth)+'</span>'
    +'<span class="tidx">·</span>'
    +'<input class="tt" placeholder="'+depthHint(depth)+'">'
    +'<span class="tbtns">'
    +'<button type="button" data-stage-act="tup">↑</button>'
    +'<button type="button" data-stage-act="tdown">↓</button>'
    +'<button type="button" data-stage-act="tdel">×</button></span></div>'
    +'<textarea class="td" rows="2" placeholder="'+depthHint(depth)+'"></textarea>'
    +'<div class="tkids tk'+depth+'"></div>'
    +'<button type="button" class="addchild" data-stage-act="addchild">+ 加一层（'+depthLabel(depth+1)+'）</button>';
  return t;
}
function readTree(box){
  var out=[];
  Array.prototype.forEach.call(box.children,function(node){
    if(!node.classList||!node.classList.contains('tnode')) return;
    var t=node.querySelector('.tt'), d=node.querySelector('.td');
    var kids=node.querySelector('.tkids');
    var item={t:t?t.value.trim():'',d:d?d.value.trim():'',cur:0,items:kids?readTree(kids):[]};
    if(item.t||(item.items&&item.items.length)) out.push(item);
  });
  return out;
}
function stageRowHTML(st,i){
  return '<div class="stageRow"><span class="sidx">'+(i+1)+'</span><div class="sfields">'
    +'<input class="s_t" placeholder="这一段做什么" value="'+U.esc(st.t||'')+'">'
    +'<textarea class="s_d" rows="2" placeholder="这一段要什么 / 产出 / 提示">'+U.esc(st.d||'')+'</textarea>'
    +'</div><div class="sbtns">'
    +'<button type="button" data-stage-act="up">↑</button>'
    +'<button type="button" data-stage-act="down">↓</button>'
    +'<button type="button" data-stage-act="del">×</button>'
    +'</div></div>';
}

document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.cleardate');
  if(b){ e.preventDefault(); var el=U.$(b.getAttribute('data-clear')); if(el) el.value=''; }
});
App.form = {
  open: function(title,fields,values,cb){
    App.form._values=values||{};
    App.form._fields=fields;
    App.form._cb=cb;
    App.form._title=title;
    App.form._render(title,fields,values,cb);
  },
  refresh: function(){ App.form._render(App.form._title,App.form._fields,App.form._values,App.form._cb); },
  _render: function(title,fields,values,cb){
    var body=fields.map(function(f){
      var v=values[f.k]==null?'':values[f.k];
      if(f.type==='area') return '<label class="field"><span>'+U.esc(f.label)+'</span><textarea id="f_'+f.k+'" rows="'+(f.rows||3)+'">'+U.esc(v)+'</textarea></label>';
      if(f.type==='checks'){
        var arr=Array.isArray(v)?v:[];
        return '<div class="field"><span>'+U.esc(f.label)+'</span><div class="multi" id="f_'+f.k+'">'
          +f.opts.map(function(o){ return '<label><input type="checkbox" value="'+U.esc(o.v)+'"'+(arr.indexOf(o.v)>=0?' checked':'')+'> '+U.esc(o.label)+'</label>'; }).join('')
          +'</div></div>';
      }
      if(f.type==='mmtree'){
        var cur=v||{t:'',d:'',cur:0,items:[]};
        var cnt=0; (function w(n){ cnt++; (n.items||[]).forEach(w); })(cur);
        return '<div class="field"><span>'+U.esc(f.label)+'</span>'
          +'<div class="mmtree-box">'
          +'<div class="mm-tools">'
          +'<button type="button" data-act="mm-open" data-k="'+f.k+'">打开大窗编辑</button>'
          +'<button type="button" data-act="mm-fit-form" data-k="'+f.k+'">适应窗口</button>'
          +'<span class="muted" style="font-size:12px">'+cnt+' 个节点</span>'
          +'</div>'
          +'<div class="mm-host form-mm" id="formmm_'+f.k+'" data-k="'+f.k+'"></div>'
          +'</div></div>';
      }
      if(f.type==='tree'){
        var t=v||{t:'',d:'',cur:0,items:[]};
        return '<div class="field"><span>'+U.esc(f.label)+'</span>'
          +'<div class="tnode d0 troot"><div class="trow">'
          +'<span class="tlevel">项目</span>'
          +'<input class="tr_t" id="tr_t_'+f.k+'" placeholder="项目名字" value="'+U.esc(t.t||'')+'"></div>'
          +'<textarea class="tr_d" id="tr_d_'+f.k+'" rows="2" placeholder="主线：这件事要拿到什么（一句话）">'+U.esc(t.d||'')+'</textarea>'
          +'<div class="treekids tkroot" id="f_'+f.k+'">'+treeKidsHTML(t.items||[],1)+'</div>'
          +'<button type="button" class="addstage" data-stage-act="addtree" data-k="'+f.k+'" data-d="1">+ 加一层（阶段）</button>'
          +'</div></div>';
      }
      if(f.type==='stages'){
        var arr=Array.isArray(v)?v:[];
        return '<div class="field"><span>'+U.esc(f.label)+'</span><div class="stageedit" id="f_'+f.k+'">'
          +arr.map(function(st,i){ return stageRowHTML(st,i); }).join('')
          +'</div><button type="button" class="addstage" data-stage-act="add" data-k="'+f.k+'">+ 加一段</button></div>';
      }
      if(f.type==='date') return '<label class="field"><span>'+U.esc(f.label)+'</span><div class="datefield"><input type="date" id="f_'+f.k+'" value="'+U.esc(v)+'"><button type="button" class="cleardate" data-clear="f_'+f.k+'">清空</button></div></label>';
      if(f.type==='select') return '<label class="field"><span>'+U.esc(f.label)+'</span><select id="f_'+f.k+'">'+f.opts.map(function(o){
        return '<option value="'+U.esc(o.v)+'"'+(o.v===v?' selected':'')+'>'+U.esc(o.label)+'</option>';
      }).join('')+'</select></label>';
      return '<label class="field"><span>'+U.esc(f.label)+'</span><input id="f_'+f.k+'" value="'+U.esc(v)+'"></label>';
    }).join('');
    App.modal.open({
      title:title, body:body,
      onSave:function(){
        var o={};
        fields.forEach(function(f){
          if(f.type==='mmtree'){
            o[f.k]=App._mmDraft||App.form._values[f.k]||{t:'',d:'',cur:0,items:[]};
          }else           if(f.type==='tree'){
            var tbox=U.$('f_'+f.k);
            var tT=U.$('tr_t_'+f.k), tD=U.$('tr_d_'+f.k);
            o[f.k]={
              t:tT?tT.value.trim():'',
              d:tD?tD.value.trim():'',
              cur:0,
              items:tbox?readTree(tbox):[]
            };
          }else if(f.type==='stages'){
            var box=U.$('f_'+f.k);
            o[f.k]=box?Array.prototype.map.call(box.querySelectorAll('.stageRow'),function(row){
              var tt=row.querySelector('.s_t'), dd=row.querySelector('.s_d');
              return {t:tt?tt.value.trim():'', d:dd?dd.value.trim():''};
            }).filter(function(x){ return x.t; }):[];
          }else if(f.type==='checks'){

            var box=U.$('f_'+f.k);
            o[f.k]=box?Array.prototype.map.call(box.querySelectorAll('input:checked'),function(x){ return x.value; }):[];
          }else{
            var el=U.$('f_'+f.k); o[f.k]=el?el.value:'';
          }
        });
        cb(o);
      }
    });
    setTimeout(function(){ if(App.form.mountMM) App.form.mountMM(); },40);
  },
  stageAction: function(btn){
    var act=btn.getAttribute('data-stage-act');
    var k=btn.getAttribute('data-k');
    var tbtn=btn.closest ? btn.closest('.trow') : null;
    var tnode=btn.closest ? btn.closest('.tnode') : null;
    if(act==='addtree'){
      var rootKids=U.$('f_'+k);
      if(rootKids) rootKids.appendChild(makeNode(1));
      return;
    }
    if(act==='addchild'){
      if(!tnode) return;
      var depth=parseInt((tnode.className.match(/d(\d+)/)||[0,1])[1],10)||1;
      var kids=tnode.querySelector('.tkids');
      if(!kids){
        kids=document.createElement('div');
        kids.className='tkids tk'+depth;
        var td=tnode.querySelector('.td');
        if(td && td.nextSibling) tnode.insertBefore(kids,td.nextSibling);
        else tnode.appendChild(kids);
      }
      kids.appendChild(makeNode(depth+1));
      var ac=tnode.querySelector('.addchild');
      if(ac) ac.textContent='+ 加一层（'+depthLabel(depth+1)+'）';
      return;
    }
    if(act==='tdel'&&tnode){ tnode.remove(); return; }
    if(act==='tup'&&tnode&&tnode.previousElementSibling){ tnode.parentNode.insertBefore(tnode,tnode.previousElementSibling); return; }
    if(act==='tdown'&&tnode&&tnode.nextElementSibling){ tnode.parentNode.insertBefore(tnode.nextElementSibling,tnode); return; }

    var box=k?U.$('f_'+k):btn.closest('.stageedit');
    if(!box) return;
    var row=btn.closest('.stageRow');
    if(act==='add'){
      var tmp=document.createElement('div');
      tmp.innerHTML=stageRowHTML({t:'',d:''},box.querySelectorAll('.stageRow').length);
      box.appendChild(tmp.firstElementChild);
    }else if(act==='del'&&row){
      row.remove();
    }else if(act==='up'&&row&&row.previousElementSibling){
      box.insertBefore(row,row.previousElementSibling);
    }else if(act==='down'&&row&&row.nextElementSibling){
      box.insertBefore(row.nextElementSibling,row);
    }
    Array.prototype.forEach.call(box.querySelectorAll('.stageRow'),function(r,i){
      var n=r.querySelector('.sidx'); if(n) n.textContent=String(i+1);
    });
  }
};

App.pageHelp = {
  today:['今日页','只看三件事：① 我在哪个项目 ② 这一步要什么 ③ 下一步。按钮：开始 2 分钟 / 已完成下一层 / 卡住了 / 上一步下一步。卡住用「卡住了」；想到别的用「记一件」；被打断用「被更紧急的打断」。'],
  projects:['项目页','一个时刻只有一个当前项目。候选只留几个，其余归档。详情里写：入口动作、下一步、层级、素材、产出。'],
  library:['库','心态：这件事对我意味着什么；思维：怎么选；场景卡：触发→第一动作→不做→收尾；原子动作：说/做/想/发散/应变。只搜索和引用，不做每日浏览。'],
  goals:['目标页','三层：年龄段 → 目标 → 项目。目标可以模糊、可以不挂项目（状态=待定）。一个目标可以挂多个项目；一个项目也可以服务多个目标。每月看一次，改一次。'],
  review:['复盘页','每周只做三个决定：删一个 / 改一条 / 定一个。看「在动/停摆」：停摆 14 天以上必须处理。心得放一条时间线。30 分钟内写完；允许跳过一次，不许连跳两周。'],
  data:['数据页','导出 JSON 备份；换机器再导入。导入示例可以看完整的树结构。'],
  help:['怎么用','这是全站说明：调度规则、五层阶梯、卡住的四类、一天怎么用。']
};
App.action('help.page', function(d){
  var v=App.state.route||App.route();
  var info=App.pageHelp[v]||['说明','本页暂无说明'];
  App.modal.open({title:info[0],body:'<div class="helpbody"><p>'+info[1].replace(/\n/g,'<br>')+'</p></div>'});
});
App.help = {
  open: function(){
    App.modal.open({
      title:'怎么用',
      saveText:'知道了',
      body:'<div class="helpbody">'
        +'<p><b>怎么用</b></p>'
        +'<ol>'
        +'<li>今日：按 1 → 2 → 3 做，最后按橙色按钮。</li>'
        +'<li>项目：新建 / 详情，写入口动作和下一步。</li>'
        +'<li>库：心态 / 思维 / 场景卡三个页签；原子动作按模式（说/做/想/发散/应变）。</li>'
        +'<li>复盘：每周改一件事。</li>'
        +'</ol>'
        +'<p><b>要改东西去哪</b></p>'
        +'<ul>'
        +'<li>项目：项目页 → 详情 / ＋新项目。</li>'
        +'<li>库：库页 → 管理 → 编辑 / 上移下移 / 删除 / 新增。</li>'
        +'<li>目标、周复盘：复盘页。</li>'
        +'</ul>'
        +'<p class="muted">忘了就点右上角 ?。场景卡是内容，不是核心教程。</p>'
        +'</div>',
      onSave:function(){ App.db.meta.onboarded=true; App.saveNow(); }
    });
  }
};

App.mmp = App.mmp || {};   /* 多导图：一个项目可以挂多张思维导图 */
App.mmp.list = function(p){
  if(!p) return [];
  if(!Array.isArray(p.maps)){   /* 兼容：老数据的单张 p.tree 自动转成第一张 */
    p.maps=[];
    if(p.tree&&typeof p.tree==='object'){ p.tree.uid=p.tree.uid||U.uid('n'); p.maps.push(p.tree); }
    if(!p.mmId&&p.maps.length) p.mmId=p.maps[0].uid;
  }
  return p.maps;
};
App.mmp.get = function(p,uid){
  var arr=App.mmp.list(p);
  for(var i=0;i<arr.length;i++){ if(arr[i].uid===uid) return arr[i]; }
  for(var j=0;j<arr.length;j++){ if(arr[j].__id===uid) return arr[j]; }
  return arr[0]||null;
};
App.mmp.cur = function(p){ return p?App.mmp.get(p,p.mmId):null; };
App.mmp.set = function(p,tree){   /* 把编辑后的树写回对应位置（不会被旧 p.tree 覆盖） */
  App.mmp.list(p);
  var arr=p.maps;
  if(!tree) return;
  for(var i=0;i<arr.length;i++){ if(arr[i].uid===tree.uid){ arr[i]=tree; break; } }
  if(arr.indexOf(tree)<0 && tree.__id){
    for(var j=0;j<arr.length;j++){ if(arr[j].uid===tree.__id){ tree.uid=tree.__id; delete tree.__id; arr[j]=tree; break; } }
  }
  p.tree=p.maps[0]||null;
  p.treeCur=(p.tree&&p.tree.cur&&p.tree.items&&p.tree.items[p.tree.cur])?p.tree.items[p.tree.cur].uid:'';
  p.treeCurName=(p.tree&&p.tree.cur&&p.tree.items&&p.tree.items[p.tree.cur])?p.tree.items[p.tree.cur].t:'';
};
App.mmp.add = function(p,name){
  var arr=App.mmp.list(p);
  var tree={uid:U.uid('n'),t:(name||('导图 '+(arr.length+1))),d:'',cur:0,items:[]};
  arr.push(tree);
  if(!p.mmId) p.mmId=tree.uid;
  return tree;
};
App.mmp.remove = function(p,uid){
  var arr=App.mmp.list(p);
  if(arr.length<=1) return false;
  p.maps=arr.filter(function(x){ return x.uid!==uid; });
  if(p.mmId===uid) p.mmId=p.maps[0].uid;
  App.mmp.set(p,p.maps[0]);
  return true;
};
App.mmp.rename = function(p,uid,name){
  var t=App.mmp.get(p,uid); if(t) t.t=name;
};

App.action('mm-fit-form', function(d){
  var k=d.k||'tree';
  if(App.formMM&&App.formMM[k]) App.formMM[k].fit();
});
App.action('mm-open', function(d){
  var v=App.form._values&&App.form._values[d.k];
  App.mmEditor.openDraft(v||{uid:U.uid('n'),t:'流程',d:'',cur:0,items:[]}, function(newTree){
    App._mmDraft=newTree;
    App.form.refresh&&App.form.refresh();
  });
});

App.form.mountMM=function(){
  var box=document.querySelector('.form-mm');
  if(!box||!App.mindmap) return;
  var k=box.getAttribute('data-k')||'tree';
  var tree=(App._mmDraft||App.form._values[k]||{uid:U.uid('n'),t:'流程',d:'',cur:0,items:[]});
  App.formMM=App.formMM||{};
  App.formMM[k]=App.mindmap(box,{
    root:tree,
    currentId:null,
    onSelect:function(n){ /* 选中即可用 mm-edit-node 编辑 */ }
  });
};

App.ready = true;
})();
