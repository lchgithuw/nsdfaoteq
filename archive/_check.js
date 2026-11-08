
(function(){
'use strict';
var SRC=window.MMAP_SOURCES||[], ATOMS=window.MMAP_ATOMS||[], TAX=window.TAXONOMY||[];
var BASE='C:/Users/龙猫/Documents/Codex/2026-10-31/bv1te42157qz/outputs/';

/* ================= index & outline ================= */
var byM={}; SRC.forEach(function(s){ byM[s.m]=s; });
function clean(t){ return String(t||'').replace(/^BV[0-9A-Za-z]{6,}\s*[｜|]\s*/,'').replace(/\s+/g,' ').trim(); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

var OUT={}, stacks={};
ATOMS.forEach(function(a){
  if(!stacks[a.m]){
    var s=byM[a.m]; if(!s) return;
    stacks[a.m]=[{t:clean(s.t),d:0,children:[]}];
  }
  var st=stacks[a.m], parent=st[a.d-1];
  if(!parent) return;
  var node={t:a.t,d:a.d,children:[]};
  parent.children.push(node);
  st[a.d]=node; st.length=a.d+1;
});
Object.keys(stacks).forEach(function(m){ OUT[m]=stacks[m][0]; });

/* ================= taxonomy helpers ================= */
var SUBS={}; // "C1" -> {node, leaves:[{name,refs}]}
TAX.forEach(function(top){
  top.children.forEach(function(sub){
    var code=sub.name.split(' ')[0];
    SUBS[code]={node:sub, top:top, leaves:sub.children};
  });
});
function mapsOfCodes(codes){
  var out=[], seen={};
  (codes||[]).forEach(function(code){
    var parts=code.split(':'), sub=SUBS[parts[0]]; if(!sub) return;
    var leaves = parts[1] ? sub.leaves.filter(function(l){return l.name===parts[1];}) : sub.leaves;
    leaves.forEach(function(l){ l.refs.forEach(function(m){ if(!seen[m]){seen[m]=1;out.push(m);} }); });
  });
  return out;
}

/* ================= groups ================= */
var MIND_GROUPS=[
  {id:'life', name:'人生心态', color:'#ffb86b', desc:'方向、阶段、命运、这一生怎么过。多数人卡住不是能力问题，是根本没承认自己站在哪一段。', codes:['B1','B2']},
  {id:'act',  name:'行动心态', color:'#74d99f', desc:'从「想」到「做」的闸门：勇气、先做再说、主动争取、硬着头皮上。', codes:['C1']},
  {id:'self', name:'自我心态', color:'#c39bff', desc:'你与自己的关系：自信、身份、和解、羞耻、接受平凡。别人怎么对你，先由你怎么对自己决定。', codes:['C3']},
  {id:'think',name:'思维认知', color:'#7aa2ff', desc:'判断力：第一性、逻辑、社会规则、避坑。同样的信息，认知不同得出相反结论。', codes:['C5']},
  {id:'emo',  name:'情绪与内耗', color:'#ff8fb1', desc:'焦虑、烦躁、注意力被劫持。情绪不是消灭，是安置。', codes:['C4']},
  {id:'world',name:'处世与边界', color:'#5fd3c8', desc:'边界、拒绝、开口要、人情与体面。不惹事，也绝不吃亏。', codes:['C2:设边界','D2','D5']},
  {id:'evil', name:'面对恶意', color:'#ff7b7b', desc:'攻击、甩锅、欺负、自证陷阱。应对是标准化动作，不靠临场反应。', codes:['C2:反制与强硬','C2:证据与留痕','D3']}
];

var PROJ_GROUPS=[
  {id:'career', name:'事业项目', color:'#7aa2ff', desc:'能带来现金流或明确成长的事。失业期的主线在这里。', codes:['E1','E2','E3','E4','F1','F2','F3','F4','F5','F6'], type:'事业'},
  {id:'life',   name:'生活项目', color:'#74d99f', desc:'内化能力型：身体、精力、形象、作息。不产出钱，但决定你能跑多久。', codes:['G1','G2','G3','G4','G5'], type:'生活'},
  {id:'hope',   name:'希望项目', color:'#ff8fb1', desc:'让生活值得过的部分：认识人、亲密关系、家庭、爱好。不要等「有空再说」。', codes:['H1','H2','H3'], type:'希望'},
  {id:'exec',   name:'执行方法', color:'#c39bff', desc:'项目怎么拆、怎么并行、怎么不瞎忙。属于元方法，不是项目本身。', codes:['B4'], type:'方法'}
];

/* ================= state ================= */
var state={tab:'overview', g:null, leaf:null, q:'', open:{}};
var view=document.getElementById('view'), side=document.getElementById('side');

/* ================= counts ================= */
var mindMaps={}, projMaps={};
MIND_GROUPS.forEach(function(g){ mindMaps[g.id]=mapsOfCodes(g.codes); });
PROJ_GROUPS.forEach(function(g){ projMaps[g.id]=mapsOfCodes(g.codes); });
var mindTotal=0, projTotal=0;
Object.keys(mindMaps).forEach(function(k){ mindTotal+=mindMaps[k].length; });
Object.keys(projMaps).forEach(function(k){ projTotal+=projMaps[k].length; });
var allLeaves=[]; TAX.forEach(function(t){ t.children.forEach(function(s){ s.children.forEach(function(l){ allLeaves.push({leaf:l, sub:s, top:t}); }); }); });
document.getElementById('n-tree').textContent=SRC.length;
document.getElementById('n-mind').textContent=mindTotal;
document.getElementById('n-proj').textContent=projTotal;
document.getElementById('n-skill').textContent=allLeaves.length;
document.getElementById('n-atom').textContent=ATOMS.length;
document.getElementById('hdsub').textContent=SRC.length+' 张导图 · '+ATOMS.length+' 条原句';

/* ================= drawer ================= */
var drawer=document.getElementById('drawer'), mask=document.getElementById('mask');
function openSource(m){
  var s=byM[m]; if(!s) return;
  document.getElementById('dm').textContent=s.m+(s.bv?' · '+s.bv:'');
  document.getElementById('dt').textContent=clean(s.t);
  var root=OUT[m]||{t:clean(s.t),d:0,children:[]}, n=0;
  (function walk(x){ n++; x.children.forEach(walk); })(root);
  var html='<div>'+
    (s.bv?'<a class="dbtn pri" target="_blank" href="https://www.bilibili.com/video/'+s.bv+'">打开 B 站视频</a>':'')+
    '<a class="dbtn" target="_blank" href="file:///'+encodeURI(BASE+s.f)+'">本地打开导图</a>'+
    '<button class="dbtn" id="cp">复制路径</button></div>'+
    '<div class="dnote">共 '+n+' 个节点。点击句子即复制。</div><div class="outline">';
  (function walk(x, depth){
    if(depth>0) html+='<div class="o" data-t="'+esc(x.t)+'" style="padding-left:'+((depth-1)*14)+'px">'+(depth===1?'':'<span class="pp">↳ </span>')+esc(x.t)+'</div>';
    x.children.forEach(function(c){ walk(c, depth+1); });
  })(root,0);
  html+='</div>';
  var db=document.getElementById('db'); db.innerHTML=html; db.scrollTop=0;
  db.querySelectorAll('.o').forEach(function(el){ el.onclick=function(){ copy(el.dataset.t); }; });
  var cp=document.getElementById('cp'); if(cp) cp.onclick=function(){ copy(BASE+s.f); };
  showDrawer();
}
function openList(title, refs){
  document.getElementById('dm').textContent='列表';
  document.getElementById('dt').textContent=title;
  var db=document.getElementById('db');
  db.innerHTML='<div class="dnote">共 '+refs.length+' 张图，点击查看原文。</div><div class="dlist">'+refs.map(function(m){
    var s=byM[m]||{};
    return '<button class="it" data-m="'+m+'"><b>'+m+'</b>'+esc(clean(s.t))+'</button>';
  }).join('')+'</div>';
  db.querySelectorAll('.it').forEach(function(b){ b.onclick=function(){ openSource(b.dataset.m); }; });
  showDrawer();
}
function showDrawer(){ drawer.classList.add('on'); mask.classList.add('on'); }
function closeDrawer(){ drawer.classList.remove('on'); mask.classList.remove('on'); }
document.getElementById('dx').onclick=closeDrawer; mask.onclick=closeDrawer;
document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeDrawer(); });

var tmr;
function copy(t){ try{navigator.clipboard.writeText(t);}catch(e){} var el=document.createElement('div'); el.className='toast'; el.textContent='已复制'; document.body.appendChild(el); clearTimeout(tmr); tmr=setTimeout(function(){el.remove();},1200); }

/* ================= layout ================= */
function pane(on, sideHTML){
  side.classList.toggle('hide', !on);
  if(on) side.innerHTML=sideHTML;
}

/* ================= cards ================= */
function cardHTML(m, color, badge){
  var s=byM[m]||{}, root=OUT[m];
  var kids=root?root.children:[];
  var lead=kids.length?kids[0].t:'';
  var isOpen=!!state.open[m];
  var h='<article class="card '+(isOpen?'open':'')+'" data-m="'+m+'">'+
    '<div class="top"><div class="idx" style="color:'+color+'">●</div><div class="ttl">'+esc(clean(s.t))+'</div></div>'+
    '<div class="meta"><b>'+m+'</b>'+(s.bv?'<span>'+s.bv+'</span>':'')+(badge?'<span class="tag">'+esc(badge)+'</span>':'')+'<span>'+kids.length+' 组子观点</span></div>'+
    (lead?'<p class="lead">'+esc(lead)+'</p>':'')+
    '<button class="more" data-toggle="'+m+'">'+(isOpen?'收起':'展开全部子观点')+'</button>'+
    '<div class="body">';
  if(!kids.length) h+='<div class="empty">这张图只有标题，没有下级节点。</div>';
  kids.forEach(function(pt){
    h+='<div class="pt"><div class="pt-h"><span class="d"></span><span class="tx quote">'+esc(pt.t)+'</span></div>';
    if(pt.children.length){
      h+='<ul>';
      pt.children.slice(0,10).forEach(function(c){ h+='<li>'+esc(c.t)+'</li>'; });
      if(pt.children.length>10) h+='<li class="moreli">…还有 '+(pt.children.length-10)+' 条</li>';
      h+='</ul>';
    }
    h+='</div>';
  });
  h+='</div></article>';
  return h;
}

/* ================= overview ================= */
function renderOverview(){
  pane(false);
  var S=[
    {k:'S1',now:true,name:'失业重启',sub:'现在处在这一段',theme:'90 天内：拿到一份能覆盖生活成本的工作，或让副业产生第一笔收入。二选一，不要并进。',
     week:['写一页事实底稿：存款、每月最低开销、可迁移技能、能借力的人，各 3 行','定唯一主题：写下「90 天后我要拿到 ___」，一个数字 + 一个日期','简历改到能投：1 份主简历 + 1 份定向版，本周投满 10 家','每天 60 分钟硬技能（从「技能」里只挑一项）','每天 15 分钟心态训练：做一件当天会有点丢脸的小事'],
     avoid:['同时开 5 个项目','用「重新规划人生」代替投简历','继续囤课、囤导图']},
    {k:'S2',name:'在职稳住',sub:'入职后的前 90 天',theme:'只做一件事：让直属领导觉得你「省心、可交付、不惹事」。',
     week:['每周一次 5 行汇报：做了什么 / 卡在哪 / 下周做什么','所有口头承诺补一条文字留痕','每周 30 分钟学岗位立刻能用的技能','每周 1 次低压力社交，认识 1 个外部门的人'],
     avoid:['一上来就提改革','跟同事吐槽领导','越级表现']},
    {k:'S3',name:'副业 / 转型起步',sub:'并行，但每周不超过 10 小时',theme:'8 周验证一个能收钱的假设，而不是「先学半年再说」。',
     week:['从已有技能里选一个，写下「谁、什么痛点、付多少钱」','找 10 个真实的人聊，不做问卷','做一次最小交付，哪怕手工','开口收第一笔钱（哪怕 9.9）'],
     avoid:['先做 logo / 网站 / 品牌','无限期准备','只学不变现']}
  ];
  var html='<div class="flow"><b>1 定阶段</b> → <b>2 唯一主题</b> → <b>3 项目组合</b> → <b>4 周计划</b> → <b>5 日动作</b></div>';
  html+='<p class="lede">分类树是<b>静态地图</b>（你会什么、缺什么）；这一页是<b>动态调度</b>（这个季度只走哪条路）。地图再全，也不能替你决定先走哪条。<b>同一时间只允许一个主阶段</b>，其余降为每周固定 2 小时。</p>';
  S.forEach(function(s){
    html+='<div class="stage '+(s.now?'now':'')+'"><div class="sh">'+s.k+' · '+s.sub+'</div><div class="nm">'+s.name+'</div>'+
      '<div class="theme">'+esc(s.theme)+'</div>'+
      '<h5>这周就做的 4–5 件事</h5><ul>'+s.week.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>'+
      '<h5>这段时间不要做</h5><ul class="avoid">'+s.avoid.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  });
  html+='<p class="lede">每周日 30 分钟：打开「分类」→ 只挑 <b>3 个子子类</b> → 每个抄 2 条动作 → 写进下周日历。别的全不看。<b>刷完 '+SRC.length+' 张图不叫学习，做完 3 个动作才叫。</b></p>';
  view.innerHTML=html;
}

/* ================= tree ================= */
function renderTree(){
  if(!state.g) state.g=TAX[0].id;
  var html='';
  TAX.forEach(function(top){
    // find by id
  });
  var top=TAX.filter(function(t){return t.id===state.g;})[0]||TAX[0];
  pane(true, '<div class="side-h">分类 · 8 大类</div>'+TAX.map(function(t){
    return '<div class="navgrp '+(t.id===top.id?'on':'')+'" data-top="'+t.id+'">'+esc(t.name)+'<span class="c">'+t.n+'</span></div>';
  }).join(''));
  html+='<h2 class="gh">'+esc(top.name)+'</h2><p class="gdesc">'+esc(top.desc)+'</p>';
  top.children.forEach(function(sub, i){
    var open=state.open['t'+sub.id];
    html+='<div class="tsec '+(open?'open':'')+'"><div class="tsh" data-sec="'+sub.id+'"><span class="caret">▶</span><span class="nm">'+esc(sub.name)+'</span><span class="c">'+sub.n+' 张</span></div>'+
      '<div class="tsb"><p class="tsdesc">'+esc(sub.desc||'')+'</p><div class="leafwrap">'+
      sub.children.map(function(lf){
        return '<button class="leaf" data-leaf="'+esc(lf.id)+'">'+esc(lf.name)+'<i>'+lf.refs.length+'</i></button>';
      }).join('')+'</div></div></div>';
  });
  view.innerHTML=html;
  side.querySelectorAll('[data-top]').forEach(function(el){ el.onclick=function(){ state.g=el.dataset.top; state.open={}; renderTree(); }; });
  view.querySelectorAll('[data-sec]').forEach(function(el){ el.onclick=function(){ var k='t'+el.dataset.sec; state.open[k]=!state.open[k]; el.parentElement.classList.toggle('open',state.open[k]); }; });
  view.querySelectorAll('[data-leaf]').forEach(function(el){
    el.onclick=function(){
      var id=el.dataset.leaf, sub=null, lf=null;
      top.children.forEach(function(s){ s.children.forEach(function(l){ if(l.id===id){sub=s;lf=l;} }); });
      if(lf) openList(sub.name+' · '+lf.name+'（'+lf.refs.length+' 张）', lf.refs);
    };
  });
}

/* ================= mindset ================= */
function renderMind(){
  if(!state.g) state.g=MIND_GROUPS[0].id;
  var g=MIND_GROUPS.filter(function(x){return x.id===state.g;})[0];
  pane(true, '<div class="side-h">心态 · '+mindTotal+' 张</div>'+MIND_GROUPS.map(function(x){
    var on=x.id===g.id;
    var h='<div class="navgrp '+(on?'on':'')+'" data-g="'+x.id+'">'+esc(x.name)+'<span class="c">'+mindMaps[x.id].length+'</span></div>';
    if(on){
      x.codes.forEach(function(code){
        var sub=SUBS[code.split(':')[0]]; if(!sub) return;
        var leaves=code.indexOf(':')>=0?sub.leaves.filter(function(l){return l.name===code.split(':')[1];}):sub.leaves;
        leaves.forEach(function(l){
          h+='<div class="navleaf '+(state.leaf===l.id?'on':'')+'" data-lf="'+esc(l.id)+'">'+esc(l.name)+'<span class="c">'+l.refs.length+'</span></div>';
        });
      });
    }
    return h;
  }).join(''));

  var maps=mindMaps[g.id];
  var sections=[];
  if(state.leaf){
    var found=null;
    TAX.forEach(function(t){ t.children.forEach(function(s){ s.children.forEach(function(l){ if(l.id===state.leaf) found=l; }); }); });
    if(found){ maps=found.refs; sections=[{name:found.name,refs:found.refs}]; }
  } else {
    g.codes.forEach(function(code){
      var parts=code.split(':'), sub=SUBS[parts[0]]; if(!sub) return;
      var leaves=parts[1]?sub.leaves.filter(function(l){return l.name===parts[1];}):sub.leaves;
      leaves.forEach(function(l){ if(l.refs.length) sections.push({name:l.name,refs:l.refs}); });
    });
  }
  var html='<h2 class="gh">'+esc(g.name)+'</h2><p class="gdesc">'+esc(g.desc)+'</p>';
  if(!sections.length) html+='<div class="empty">这一类暂时没有收集到导图。</div>';
  sections.forEach(function(sec){
    html+='<div class="secttl">'+esc(sec.name)+'<i>'+sec.refs.length+' 张</i></div>';
    sec.refs.forEach(function(m){ html+=cardHTML(m, g.color, g.name); });
  });
  view.innerHTML=html;
  bindCards();
  side.querySelectorAll('[data-g]').forEach(function(el){ el.onclick=function(){ state.g=el.dataset.g; state.leaf=null; renderMind(); }; });
  side.querySelectorAll('[data-lf]').forEach(function(el){ el.onclick=function(){ state.leaf=el.dataset.lf; renderMind(); }; });
}

/* ================= projects ================= */
function renderProj(){
  if(!state.g) state.g=PROJ_GROUPS[0].id;
  var g=PROJ_GROUPS.filter(function(x){return x.id===state.g;})[0];
  pane(true, '<div class="side-h">项目 · '+projTotal+' 张</div>'+PROJ_GROUPS.map(function(x){
    var on=x.id===g.id;
    var h='<div class="navgrp '+(on?'on':'')+'" data-g="'+x.id+'">'+esc(x.name)+'<span class="c">'+projMaps[x.id].length+'</span></div>';
    if(on){
      x.codes.forEach(function(code){
        var sub=SUBS[code]; if(!sub) return;
        h+='<div class="navleaf '+(state.leaf===sub.node.id?'on':'')+'" data-sub="'+code+'">'+esc(sub.node.name)+'<span class="c">'+sub.node.n+'</span></div>';
      });
    }
    return h;
  }).join(''));

  var sections=[];
  if(state.leaf){
    var sub=SUBS[state.leaf];
    if(sub) sections=[{name:sub.node.name, refs:sub.leaves.reduce(function(a,l){return a.concat(l.refs);},[])}];
  } else {
    g.codes.forEach(function(code){
      var sub=SUBS[code]; if(!sub) return;
      var refs=sub.leaves.reduce(function(a,l){return a.concat(l.refs);},[]);
      if(refs.length) sections.push({name:sub.node.name, refs:refs});
    });
  }
  var html='<h2 class="gh">'+esc(g.name)+'</h2><p class="gdesc">'+esc(g.desc)+'</p>';
  if(!sections.length) html+='<div class="empty">这一类暂时没有收集到导图。</div>';
  sections.forEach(function(sec){
    html+='<div class="secttl">'+esc(sec.name)+'<i>'+sec.refs.length+' 张</i></div>';
    sec.refs.forEach(function(m){ html+=cardHTML(m, g.color, g.type); });
  });
  view.innerHTML=html;
  bindCards();
  side.querySelectorAll('[data-g]').forEach(function(el){ el.onclick=function(){ state.g=el.dataset.g; state.leaf=null; renderProj(); }; });
  side.querySelectorAll('[data-sub]').forEach(function(el){ el.onclick=function(){ state.leaf=el.dataset.sub; renderProj(); }; });
}

/* ================= skills ================= */
var LV=['L0','L1','L2','L3','L4','L5'];
function lvGet(name){ try{return JSON.parse(localStorage.getItem('lv:'+name)||'{}');}catch(e){return {};} }
function renderSkill(){
  if(!state.g) state.g=TAX[0].id;
  var top=TAX.filter(function(t){return t.id===state.g;})[0]||TAX[0];
  pane(true,'<div class="side-h">技能 · '+allLeaves.length+' 项</div>'+TAX.map(function(t){
    return '<div class="navgrp '+(t.id===state.g?'on':'')+'" data-top="'+t.id+'">'+esc(t.name)+'<span class="c">'+t.children.reduce(function(a,s){return a+s.children.length;},0)+'</span></div>';
  }).join(''));
  var html='<h2 class="gh">'+esc(top.name)+'</h2><p class="gdesc">每项等级只认证据：L1 看得懂 · L2 能复述 · L3 能模拟 · L4 真实用过 · L5 自动迁移。</p>';
  top.children.forEach(function(sub){
    html+='<div class="tsec open"><div class="tsh"><span class="nm">'+esc(sub.name)+'</span><span class="c">'+sub.n+' 张</span></div><div class="tsb"><p class="tsdesc">'+esc(sub.desc||'')+'</p>';
    sub.children.forEach(function(l){
      var o=lvGet(l.name), cur=o.v||0;
      html+='<div class="skillrow"><div><div class="nm">'+esc(l.name)+'</div><div class="c">'+l.refs.length+' 张来源</div></div>'+
        '<div class="lv" data-lv="'+esc(l.name)+'">'+LV.map(function(x,i){return '<button class="'+(cur===i?'on':'')+'" data-k="'+i+'">'+x+'</button>';}).join('')+'</div></div>';
    });
    html+='</div></div>';
  });
  view.innerHTML=html;
  side.querySelectorAll('[data-top]').forEach(function(el){ el.onclick=function(){ state.g=el.dataset.top; renderSkill(); }; });
  view.querySelectorAll('.lv').forEach(function(el){
    el.onclick=function(e){
      var b=e.target.closest('button'); if(!b) return;
      var o=lvGet(el.dataset.lv); o.v=+b.dataset.k; localStorage.setItem('lv:'+el.dataset.lv, JSON.stringify(o));
      el.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on',x===b); });
    };
  });
}

/* ================= atoms ================= */
function renderAtom(){
  pane(false);
  var q=state.q.trim();
  var html='<h2 class="gh">全部原子</h2><p class="gdesc">'+ATOMS.length+' 条未经删减的原句，每条带出处编号。它是底稿，不是结论。</p>';
  if(!q){ html+='<div class="empty">在上方搜索框输入任意关键词开始。</div>'; view.innerHTML=html; return; }
  var res=[], cap=300;
  for(var i=0;i<ATOMS.length&&res.length<cap;i++){
    if(ATOMS[i].t.indexOf(q)>=0) res.push(ATOMS[i]);
  }
  html+='<div class="dnote">命中 '+res.length+(res.length>=cap?'+':'')+' 条</div>';
  res.forEach(function(a){
    var s=byM[a.m]||{};
    html+='<div class="skillrow" style="align-items:flex-start"><div style="flex:0 0 52px;font-size:11px;color:var(--tx4);padding-top:3px">'+s.m+'</div><div style="flex:1;font-size:13px;color:var(--tx2);line-height:1.8">'+esc(a.t)+'</div></div>';
  });
  view.innerHTML=html;
}

/* ================= bind cards ================= */
function bindCards(){
  view.querySelectorAll('[data-toggle]').forEach(function(b){
    b.onclick=function(){
      var m=b.dataset.toggle, card=b.closest('.card');
      state.open[m]=!state.open[m];
      card.classList.toggle('open',state.open[m]);
      b.textContent=state.open[m]?'收起':'展开全部子观点';
    };
  });
}

/* ================= tabs ================= */
document.getElementById('tabs').addEventListener('click',function(e){
  var b=e.target.closest('.tab'); if(!b) return;
  state.tab=b.dataset.tab; state.leaf=null;
  document.querySelectorAll('.tab').forEach(function(x){ x.classList.toggle('on',x===b); });
  render();
});
function render(){
  if(state.tab==='overview') renderOverview();
  else if(state.tab==='tree') renderTree();
  else if(state.tab==='mind') renderMind();
  else if(state.tab==='proj') renderProj();
  else if(state.tab==='skill') renderSkill();
  else renderAtom();
  window.scrollTo({top:0});
}

var qt;
document.getElementById('q').addEventListener('input',function(e){
  clearTimeout(qt);
  var v=e.target.value;
  qt=setTimeout(function(){
    state.q=v;
    if(state.tab!=='atom'){
      state.tab='atom';
      document.querySelectorAll('.tab').forEach(function(x){ x.classList.toggle('on',x.dataset.tab==='atom'); });
    }
    renderAtom();
  },160);
});

render();
})();
