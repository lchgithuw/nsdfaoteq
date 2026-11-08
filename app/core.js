(function(){
'use strict';
var App = window.App = window.App || {};
App.views = {};
App.actions = {};
App.LS = 'brensheng.v5';
App.OLD = 'lifeos.v3';
App.db = null;
App.state = { fold:'', triage:'', projTab:'current', projQ:'', libTab:'scene', libCat:'', moveMode:'说', libQ:'', libManage:false, libExpand:'' };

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

/* ---------- 项目查询 ---------- */
var P = App.proj = {};
P.byId = function(id){ return (App.db.projects||[]).filter(function(p){ return p.uid===id; })[0]||null; };
P.current = function(){
  if(!App.db||!App.db.current) return null;
  var p=P.byId(App.db.current);
  return p&&!p.archived?p:null;
};
P.next = function(p){
  if(!p) return '';
  if(p.next) return p.next;
  var a=(p.acts||[]).filter(function(x){ return !x.done; })[0];
  return a?a.t:'';
};
P.progress = function(p){
  var a=p.acts||[], done=a.filter(function(x){ return x.done; }).length;
  return {done:done,total:a.length,pct:a.length?Math.round(done/a.length*100):0};
};
P.mind = function(id){ return (App.db.mindsets||[]).filter(function(m){ return m.uid===id; })[0]||null; };

/* ---------- 存储 ---------- */
var saveT=null;
App.saveNow = function(){
  try{ localStorage.setItem(App.LS,JSON.stringify(App.db)); }catch(e){}
};
App.save = function(){
  clearTimeout(saveT);
  saveT=setTimeout(App.saveNow,200);
};
App.migrate = function(d){
  if(!d||typeof d!=='object') throw new Error('数据格式不对');
  d.v=5;
  d.profile=d.profile||{stage:'',theme:'',start:U.todayKey()};
  d.goals=d.goals||{life:[]};
  d.plans=d.plans||{week:[],day:[]};
  d.plans.week=d.plans.week||[]; d.plans.day=d.plans.day||[];
  d.projects=(d.projects||[]).map(function(p){
    p.entry=p.entry||''; p.next=p.next||''; p.done=p.done||''; p.archived=!!p.archived;
    p.acts=p.acts||[]; p.minds=p.minds||[]; p.models=p.models||[]; p.cards=Array.isArray(p.cards)?p.cards:[]; p.stages=p.stages||[]; p.stage=p.stage||0;
  if(!p.tree){
    p.tree={t:p.name||'项目',d:p.why||'',cur:0,items:(p.stages||[]).map(function(st){
      return {t:st.t||'',d:st.d||'',cur:0,items:[]};
    })};
  }
  (function fix(node){
    node.items=node.items||[];
    node.cur=Math.max(0,Math.min(node.cur||0,Math.max(0,node.items.length-1)));
    node.items.forEach(fix);
  })(p.tree);
    if(!p.next){ var a=p.acts.filter(function(x){ return !x.done; })[0]; p.next=a?a.t:''; }
    return p;
  });
  d.active=d.active||[];
  d.paused=d.paused||[];
  d.mindsets=d.mindsets||[]; d.models=d.models||[]; d.methods=d.methods||[];
  d.inbox=d.inbox||[]; d.diary=d.diary||{}; d.wins=d.wins||{};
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
App.load = function(){
  var db=null;
  try{ var raw=localStorage.getItem(App.LS); if(raw) db=App.migrate(JSON.parse(raw)); }catch(e){}
  if(!db){
    try{ var old=localStorage.getItem(App.OLD); if(old) db=App.migrate(JSON.parse(old)); }catch(e){}
  }
  if(!db) db=App.fresh();
  App.db=db;
  if(!App.db.current) App.db.current=(App.db.active&&App.db.active[0])||null;
};

/* ---------- 路由 / 渲染 ---------- */
App.route = function(){
  var r=(location.hash||'#today').slice(1);
  return ['today','projects','library','review','help','data'].indexOf(r)>=0?r:'today';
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
    h+='<div class="tnode d'+depth+(it.link?' has-link':'')+'"><div class="trow">'
      +'<span class="tlevel">'+(it.link?'链接':'')+depthLabel(depth)+'</span>'
      +'<span class="tidx">'+(i+1)+'</span>'
      +'<input class="tt" placeholder="'+depthHint(depth)+'" value="'+U.esc(it.t||'')+'">'
      +'<span class="tbtns"><button type="button" data-stage-act="tlink" title="链接到另一个项目">链</button>'
      +'<button type="button" data-stage-act="tup">↑</button>'
      +'<button type="button" data-stage-act="tdown">↓</button>'
      +'<button type="button" data-stage-act="tdel">×</button></span></div>'
      +'<textarea class="td" rows="2" placeholder="'+depthHint(depth)+'">'+U.esc(it.d||'')+'</textarea>'
      +(it.link?'<div class="tlinkinfo">→ 链接到项目：'+U.esc(it.linkName||it.link)+'</div>':'')
      +(it.link?'':'<div class="tlinkbox">这一层已链接到另一个项目，进度看那个项目。</div>')
      +treeKidsHTML(it.items||[],depth+1)
      +(it.link?'':'<button type="button" class="addchild" data-stage-act="addchild">+ 加一层（'+depthLabel(depth+1)+'）</button>')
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
    +'<span class="tbtns"><button type="button" data-stage-act="tlink" title="链接到另一个项目">链</button>'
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
    var item={t:t?t.value.trim():'',d:d?d.value.trim():'',cur:0,link:node.getAttribute('data-link')||'',linkName:node.getAttribute('data-linkname')||'',items:kids?readTree(kids):[]};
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

App.form = {
  open: function(title,fields,values,cb){
    var body=fields.map(function(f){
      var v=values[f.k]==null?'':values[f.k];
      if(f.type==='area') return '<label class="field"><span>'+U.esc(f.label)+'</span><textarea id="f_'+f.k+'" rows="'+(f.rows||3)+'">'+U.esc(v)+'</textarea></label>';
      if(f.type==='checks'){
        var arr=Array.isArray(v)?v:[];
        return '<div class="field"><span>'+U.esc(f.label)+'</span><div class="multi" id="f_'+f.k+'">'
          +f.opts.map(function(o){ return '<label><input type="checkbox" value="'+U.esc(o.v)+'"'+(arr.indexOf(o.v)>=0?' checked':'')+'> '+U.esc(o.label)+'</label>'; }).join('')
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
          if(f.type==='tree'){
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
    if(act==='tlink'&&tnode){
      var projs=(App.db.projects||[]).filter(function(x){ return !x.archived; });
      var body='<div class="jumpbox"><div class="jh">链接到哪个项目</div>'
        +projs.slice(0,30).map(function(x){ return '<button type="button" class="linkpick" data-uid="'+x.uid+'" data-name="'+U.esc(x.name)+'">'+U.esc(x.name)+'</button>'; }).join('')
        +'<div class="jh">取消链接</div><button type="button" class="linkpick" data-uid="" data-name="">无</button></div>';
      App.modal.open({title:'把这一层链接到另一个项目',body:body});
      setTimeout(function(){
        Array.prototype.forEach.call(document.querySelectorAll('.linkpick'),function(btn){
          btn.onclick=function(){
            var uid=btn.getAttribute('data-uid'), nm=btn.getAttribute('data-name')||'';
            tnode.setAttribute('data-link',uid);
            tnode.setAttribute('data-linkname',nm);
            var info=tnode.querySelector('.tlinkinfo');
            if(!info){ info=document.createElement('div'); info.className='tlinkinfo'; tnode.appendChild(info); }
            info.textContent=uid?('→ 链接到项目：'+nm):'';
            var lv=tnode.querySelector('.tlevel');
            if(lv) lv.textContent=(uid?'链接':'')+depthLabel(parseInt((tnode.className.match(/d(\d+)/)||[0,1])[1],10));
            App.modal.close();
          };
        });
      },0);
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

App.ready = true;
})();
