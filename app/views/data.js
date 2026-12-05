(function(){
'use strict';
var App = window.App;
var U = App.util;
var V = App.views.data = {};

function bytes(){
  try{ return new Blob([JSON.stringify(App.db)]).size; }catch(e){ return 0; }
}
function modeBanner(){
  if(App.MODE!=='export') return '<div class="modebar rw">✅ 正常读写模式 · 写入 <b>'+App.LS+'</b>（'+App.APP_VERSION+'）· 旧字段 <b>'+App.LEGACY_KEYS.join(' / ')+'</b> 只读不动'
    +'<br><span class="muted">新装/换机恢复数据：点下面「导入 JSON」选手机导出的文件。</span></div>';
  return '<div class="modebar ro">🔒 <b>只读导出模式</b> · 正在读取「'+U.esc(App._loadSource)+'」· <b>不会修改任何旧数据</b>'
    +'<br><span class="muted">先把当前数据导出成 JSON 备份，再点右边切换读写。</span>'
    +'<button data-act="data.set-rw">已导出，切换到读写</button></div>';
}
V.render = function(){
  var db=App.db;
  var inbox=db.inbox.filter(function(x){ return !x.done; }).length;
  // 入口小按钮：默认按设备能力选（电脑→下载，手机→分享，都不行→文本）
  var canShareFile=false;
  try{ canShareFile=!!(window.File&&navigator.share)&&(!navigator.canShare||navigator.canShare({files:[new File([new Blob(['{}'])],'x.json',{type:'application/json'})]})); }catch(e){}
  return '<div class="pagehead"><h2>数据</h2></div>'+modeBanner()
    +'<section class="sect"><h3>备份 / 迁移</h3>'
    +'<div class="cap"><button data-act="data.export" data-arg="'+(canShareFile?'share':'download')+'"><b>导出 JSON（'+(canShareFile?'分享':'下载')+'）</b></button></div>'
    +'<div class="cap"><button data-act="data.export" data-arg="download">导出下载</button>'
    +'<button data-act="data.export" data-arg="share">导出并分享（手机）</button>'
    +'<button data-act="data.export" data-arg="text">导出文本（万能兜底）</button></div>'
    +'<div class="cap"><button data-act="data.export-small" data-arg="download"><b>导出小型 JSON</b>（只含今天在跑前 3 个项目）</button>'
    +'<button data-act="data.export-small" data-arg="share">小型 JSON 分享（手机）</button>'
    +'<button data-act="data.export-small" data-arg="text">小型 JSON 文本（复制）</button></div>'
    +'<div class="muted">小型 JSON：只带<b>今天在跑的前 3 个项目</b>的完整数据（按「今天在跑」列表顺序取前 3），不含收件箱、日记、复盘、心态/思维/做法库等其他任何数据。 '
    +'当前约 <b>'+smallKB()+' KB</b>（全量约 '+Math.round(bytes()/1024)+' KB）</div>'
    +'<div class="cap"><button data-act="data.import"><b>导入 JSON（恢复数据）</b></button>'
    +'<button data-act="data.suggest">导入建议包</button>'
    +'<button data-act="dec.import"><b>导入示例：副业启动月度计划</b></button>'
    +'<button data-act="data.migrate">从旧版 lifeos.v3 迁移</button></div>'
    +'<div class="muted">导入会覆盖当前数据。localStorage：'+App.LS+'</div></section>'
    +'<section class="sect"><h3>当前数据</h3>'
    +'<div class="kv"><span>项目</span><b>'+db.projects.length+'</b></div>'
    +'<div class="kv"><span>当前项目</span><b>'+U.esc((App.proj.current()||{}).name||'无')+'</b></div>'
    +'<div class="kv"><span>心态 / 思维 / 做法</span><b>'+db.mindsets.length+' / '+db.models.length+' / '+db.methods.length+'</b></div>'
    +'<div class="kv"><span>收件箱未处理</span><b>'+inbox+'</b></div>'
    +'<div class="kv"><span>数据大小</span><b>'+Math.round(bytes()/1024)+' KB</b></div>'
    +'</section>'
    +'<section class="sect"><h3>其他</h3>'
    +'<div class="cap"><a class="link" href="legacy/index.html" target="_blank">旧版页面（对照）</a>'
    +'<button data-act="data.reset">清空重置</button></div>'
    +'<div class="muted">旧版只对照，不写新数据。</div></section>';
};

App.action('data.set-rw', function(){
  try{ localStorage.setItem('__brensheng_mode_v6','rw'); }catch(e){}
  App.MODE='rw';
  // 从只读数据初始化 v6 数据（不覆盖旧 key）
  App.db=App.migrate(U.clone(App.db));
  App.saveNow();
  U.toast('已切换到读写模式（新字段 '+App.LS+'）');
  App.render();
});
/* 导出：how = 'download' | 'share' | 'text'，显式传参绝不猜 */
function doDownload(txt,name){
  try{
    var blob=new Blob([txt],{type:'application/json'});
    var url=URL.createObjectURL(blob);
    var a=document.createElement('a');
    a.href=url; a.download=name; a.rel='noopener';
    a.style.display='none';
    document.body.appendChild(a);
    a.click();                      // 同步，必须在用户点击栈里
    setTimeout(function(){ try{ URL.revokeObjectURL(url); a.remove(); }catch(e){} },1500);
    setTimeout(function(){ try{ a.remove(); }catch(e){} },2000);
    return true;
  }catch(e){}
  // 兜底：data: URI 新窗口（file:// 下部分浏览器支持右键另存）
  try{
    var durl='data:application/json;charset=utf-8,'+encodeURIComponent(txt);
    var w=window.open(durl,'_blank');
    if(w){ U.toast('已在新窗口打开，右键另存为'); return true; }
  }catch(e){}
  return false;
}
function doShare(txt,name){
  try{
    var file=new File([new Blob([txt],{type:'application/json'})],name,{type:'application/json'});
    if(navigator.canShare&&!navigator.canShare({files:[file]})) return false;
    navigator.share({files:[file],title:name})
      .then(function(){ U.toast('已分享'); })
      .catch(function(err){ if(!err||err.name!=='AbortError') U.toast('分享未完成，可用「导出下载」或「导出文本」'); });
    return true;                    // 同步调用，保住用户手势
  }catch(e){ return false; }
}
/* ---------- 小型 JSON：只保留今天在跑的前 3 个项目 ---------- */
var SMALL_N = 3;
/* 今天在跑的前 N 个（按「今天在跑」列表顺序，与今日页一致），只算未归档的 */
function smallProjects(){
  var db=App.db;
  var out=[], seen={};
  (App.db.daySlots||[]).forEach(function(id){
    if(out.length>=SMALL_N||seen[id]) return;
    var p=db.projects.filter(function(x){ return x.uid===id&&!x.archived; })[0];
    if(!p) return;
    seen[id]=1; out.push(p);
  });
  return out;
}
function smallData(){
  var db=App.db;
  var list=smallProjects();
  var ids={};
  list.forEach(function(p){ ids[p.uid]=1; });
  var cur=(db.current&&ids[db.current])?db.current:(list[0]?list[0].uid:null);
  var out=U.clone(list);
  // 子项目只保留同样被选中的，避免指向文件里不存在的项目
  out.forEach(function(p){ var s=p.subs; if(Array.isArray(s)) p.subs=s.filter(function(x){ return ids[x]; }); });
  return {
    v:db.v,
    exportKind:'small',
    exportAt:new Date().toISOString(),
    exportDay:U.todayKey(),
    dayDate:db.dayDate,
    projects:out,
    daySlots:list.map(function(p){ return p.uid; }),
    current:cur
  };
}
function smallKB(){
  try{ return Math.round(new Blob([JSON.stringify(smallData())]).size/1024); }catch(e){ return '?'; }
}
App.action('data.export-small', function(d){
  if(!smallProjects().length){ U.toast('今天在跑的项目为空，先去「项目 → 今日在跑」放几个'); return; }
  var name='brensheng-small-'+U.todayKey()+'.json';
  var txt=JSON.stringify(smallData(),null,1);
  var how=(d&&d.arg)||'download';
  if(how==='share'){
    if(doShare(txt,name)) return;
    U.toast('本机不支持分享文件，改用下载');
  }
  if(doDownload(txt,name)){ U.toast('已开始下载 '+name); return; }
  App.modal.open({title:'小型 JSON 文本（长按全选复制）',body:
    '<textarea id="exportText" rows="16" readonly style="font-size:11px">'+U.esc(txt)+'</textarea>'});
});
App.action('data.export', function(d){
  var name='brensheng-'+U.todayKey()+'.json';
  var txt=JSON.stringify(App.db,null,1);
  var how=(d&&d.arg)||'download';
  if(how==='share'){
    if(doShare(txt,name)) return;
    U.toast('本机不支持分享文件，改用下载');
  }
  if(how!=='text'&&doDownload(txt,name)){ U.toast('已开始下载 '+name); return; }
  App.actions['data.export-text']();
});
App.action('data.export-text', function(){
  var txt=JSON.stringify(App.db,null,1);
  App.modal.open({title:'JSON 文本（长按全选复制）',body:
    '<div class="cap"><button data-act="data.copy-json">复制全部</button></div>'
    +'<textarea id="exportText" rows="16" readonly style="font-size:11px">'+U.esc(txt)+'</textarea>'});
});
App.action('data.copy-json', function(){
  var el=U.$('exportText'); if(!el) return;
  el.focus(); el.select();
  try{ document.execCommand('copy'); U.toast('已复制'); }
  catch(e){ U.toast('请长按文本框全选复制'); }
});
/* 导入：先解析并展示确认面板（不用 confirm，iOS 上更稳），确认后才写入 */
var pendingImport=null;
App.action('data.import', function(){
  var inp=document.createElement('input');
  inp.type='file'; inp.accept='.json,application/json';
  inp.style.position='fixed'; inp.style.left='-9999px';
  document.body.appendChild(inp);
  inp.onchange=function(){
    var f=inp.files&&inp.files[0];
    try{ document.body.removeChild(inp); }catch(e){}
    if(!f){ U.toast('没有选择文件'); return; }
    var r=new FileReader();
    r.onerror=function(){ alert('读取文件失败'); };
    r.onload=function(){
      var raw=null, errMsg='';
      try{ raw=JSON.parse(r.result); }
      catch(e){ errMsg=e.message; }
      if(!raw){
        App.modal.open({title:'导入失败',body:'<p>JSON 解析失败：'+U.esc(errMsg)+'</p><p class="muted">确认选择的是导出的 .json 文件。</p>'});
        return;
      }
      var cnt=(raw.projects||[]).length;
      pendingImport=raw;
      var h='<div class="importbox">'
        +'<p>文件：<b>'+U.esc(f.name)+'</b></p>'
        +'<p>包含 <b>'+cnt+'</b> 个项目</p>'
        +'<p>将写入新字段 <b>'+App.LS+'</b></p>'
        +'<p class="muted">旧字段 '+App.LEGACY_KEYS.join(' / ')+' 只读，不会被改动。</p>'
        +'</div>';
      App.modal.open({
        title:'确认导入',
        body:h,
        saveText:'确认导入',
        onSave:function(){
          try{
            App.db=App.migrate(pendingImport);
            if(!App.db.current) App.db.current=(App.db.daySlots&&App.db.daySlots[0])||null;
            App.MODE='rw';
            try{ localStorage.setItem('__brensheng_mode_v6','rw'); }catch(e){}
            var ok=App.saveNow();
            U.toast(ok?('导入成功：'+cnt+' 个项目'):'数据已载入，但浏览器拒绝保存（请改用 http 地址）');
            setTimeout(function(){ location.reload(); },ok?500:1200);
          }catch(err){ alert('导入失败：'+err.message); }
        }
      });
    };
    r.readAsText(f);
  };
  inp.click();
});
App.action('data.migrate', function(){
  var raw=localStorage.getItem(App.OLD);
  if(!raw){ alert('没有找到旧版数据（lifeos.v3）。可以改用「导入 JSON」。'); return; }
  if(!confirm('用旧版 lifeos.v3 覆盖当前数据？')) return;
  try{
    App.db=App.migrate(JSON.parse(raw));
    if(!App.db.current) App.db.current=(App.db.active&&App.db.active[0])||null;
    App.saveNow(); U.toast('迁移成功，刷新中…');
    setTimeout(function(){ location.reload(); },400);
  }catch(err){ alert('迁移失败：'+err.message); }
});
App.action('data.reset', function(){
  if(!confirm('确定清空当前数据？旧数据请先导出。')) return;
  if(!confirm('再确认一次：清空后无法恢复。')) return;
  localStorage.removeItem(App.LS); location.reload();
});

function applySuggest(text){
  var s=String(text||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
  var d=JSON.parse(s);
  var pr=d.project||d;
  if(!pr||!pr.name) throw new Error('缺 project.name');
  var db=App.db;
  var p=pr.uid?db.projects.filter(function(x){ return x.uid===pr.uid; })[0]:null;
  if(!p){
    p={uid:pr.uid||U.uid('p'),name:'',cat:'',why:'',entry:'',next:'',done:'',stages:[],acts:[],minds:[],models:[],archived:false,stage:0};
    db.projects.push(p);
  }
  p.name=pr.name;
  p.cat=pr.cat||'';
  p.why=pr.why||'';
  p.entry=pr.entry||'';
  p.next=pr.next||'';
  p.done=pr.done||'';
  p.stages=(d.stages||pr.stages||[]).map(function(x){
    return {t:String(x.t||x.title||'').trim(),d:String(x.d||x.note||'').trim()};
  }).filter(function(x){ return x.t; });
  p.stage=Math.max(0,Math.min(pr.stage||0,Math.max(0,p.stages.length-1)));
  if(pr.tree){
    p.tree=pr.tree;
    if(!p.stages.length) p.stages=(p.tree.items||[]).map(function(x){ return {t:x.t,d:x.d}; });
  }
  (d.cards||[]).forEach(function(c){
    if(!c.if||!c.then) return;
    var exists=db.methods.some(function(m){ return m.kind==='scene'&&m.if===c.if; });
    if(!exists) db.methods.push({uid:U.uid('m'),kind:'scene',cat:c.cat||'场景',if:c.if,then:c.then,dont:c.dont||'',close:c.close||'',refs:[]});
  });
  if(!db.current) db.current=p.uid;
  if(db.active.indexOf(p.uid)<0) db.active.push(p.uid);
  App.saveNow();
  U.toast('已导入建议：'+p.name);
}

App.action('data.suggest', function(){
  App.modal.open({
    title:'导入建议包',
    saveText:'应用',
    body:'<p class="muted">把外部生成的 JSON 贴进来。字段：project / stages / cards。</p>'
      +'<textarea id="suggestText" rows="12" placeholder=\'{"project":{"name":"..."},"stages":[{"t":"1. ...","d":"..."}],"cards":[{"if":"...","then":"...","dont":"...","close":"..."}]}\'></textarea>',
    onSave:function(){
      try{ applySuggest(U.$('suggestText').value); }
      catch(e){ alert('导入失败：'+e.message); return false; }
      App.go('today');
    }
  });
});

App.action('data.demo', function(){
  App.modal.open({
    title:'导入示例项目：接受采访',
    saveText:'导入',
    body:'<p class="muted">4 层结构：阶段 → 段落 → 句功能 → 槽，外加 4 张场景卡。</p>'
      +'<p class="muted">导入后会自动设为当前项目并跳到今日页。</p>',
    onSave:function(){
      var demo = {
        project:{uid:'p_interview_demo',name:'接受采访',cat:'沟通',
          why:'让人听完记住一件事：我在最低谷时是怎么活下来的',
          entry:'念出主线：我要让人记住我怎么活下来的',
          next:'讲第 2 问：最低谷那段',
          done:'讲完 3 段，每段有一个具体场景',
          stage:0,
          tree:{t:'接受采访',d:'主线：我要让人听完记住——我在最低谷时是怎么活下来的',cur:0,items:[
            {t:'开场：谢谢 + 一句自我介绍',d:'目的：暖场，给听众一个坐标，30 秒内结束',cur:0,items:[
              {t:'句 1 功能：谢 + 定位',d:'句功能：感谢 + 说明自己是谁',cur:0,items:[
                {t:'槽：谢',d:'词：谢谢 / 谢谢邀请'},
                {t:'槽：身份',d:'词：一个刚辞职、正在重启的人'}
              ]},
              {t:'句 2 功能：交代今天讲什么',d:'句功能：给主线；句式：今天我想讲的是 ___',cur:0,items:[
                {t:'槽：主线',d:'词：我怎么从最低谷活下来'}
              ]}
            ]},
            {t:'第 2 问：讲讲最低谷那段',d:'目的：要一个具体场景，不要结论；心里记三个要点：在干什么 / 什么时候 / 后来什么转机',cur:0,items:[
              {t:'段 1：我当时在干什么',d:'段大意：用画面说明当时有多难（不解释原因，不下结论）',cur:0,items:[
                {t:'句 1 功能：给状态',d:'句功能：给状态；句式：我那时在 __，当时根本没 __，__ 都是 __',cur:0,items:[
                  {t:'槽：在做什么',d:'词：写稿子 / 改简历'},
                  {t:'槽：缺什么',d:'词：思路 / 方向'},
                  {t:'槽：状态',d:'词：硬憋 / 瞎写 / 删了又写'},
                  {t:'槽：程度',d:'词：一天写不出一百字'}
                ]},
                {t:'句 2 功能：给感受',d:'句功能：给感受；句式：那阵子我特别怕 __，因为 __',cur:0,items:[
                  {t:'槽：怕什么',d:'词：别人问我在干嘛'},
                  {t:'槽：为什么',d:'词：我答不上来'}
                ]}
              ]},
              {t:'段 2：什么时候',d:'段大意：交代那段时间（时间 + 处境），越具体越好',cur:0,items:[
                {t:'句 1 功能：给时间',d:'句功能：给时间；句式：那段时间是 __ 年 __ 季',cur:0,items:[
                  {t:'槽：年份',d:'词：2023'},
                  {t:'槽：季节',d:'词：冬天'}
                ]},
                {t:'句 2 功能：给处境',d:'句功能：给处境；句式：那时候我刚 __，一个人住在 __',cur:0,items:[
                  {t:'槽：刚发生什么',d:'词：刚辞职'},
                  {t:'槽：住在哪',d:'词：一个转身都困难的小房子'}
                ]}
              ]},
              {t:'段 3：后来什么转机',d:'段大意：讲转折点（一个数字 + 一个动作 + 一个决定）',cur:0,items:[
                {t:'句 1 功能：给数字',d:'句功能：给数字；句式：我投了 __ 份，回了 __ 个',cur:0,items:[
                  {t:'槽：投了多少',d:'词：八十多'},
                  {t:'槽：回了几个',d:'词：两三个'}
                ]},
                {t:'句 2 功能：转折',d:'句功能：转折；句式：真正让我变的，不是 __，是 __',cur:0,items:[
                  {t:'槽：不是',d:'词：找到工作'},
                  {t:'槽：是',d:'词：我决定先活下来'}
                ]},
                {t:'句 3 功能：收束',d:'句功能：收束；句式：所以现在回头看，__',cur:0,items:[
                  {t:'槽：结论',d:'词：那段时间没白过'}
                ]}
              ]}
            ]},
            {t:'第 3 问：那你现在怎么看',d:'目的：把故事收到一个观点上，给听众一个可带走的东西',cur:0,items:[
              {t:'过去怎么看',d:'给对比的一半',cur:0,items:[]},
              {t:'现在怎么看',d:'给对比的另一半',cur:0,items:[]},
              {t:'一句能带走的话',d:'金句，提前写好，照说',cur:0,items:[]}
            ]},
            {t:'收尾：谢谢 + 一句留白',d:'目的：干净结束，不留尾巴；10 秒内结束',cur:0,items:[
              {t:'句 1 功能：谢',d:'谢对方',cur:0,items:[{t:'槽：谢',d:'词：谢谢'}]},
              {t:'句 2 功能：留白',d:'给结论但不展开',cur:0,items:[{t:'槽：结论',d:'词：就这样，谢谢你听我讲这些'}]}
            ]}
          ]}
        },
        stages:[
          {t:'开场：谢谢 + 一句自我介绍',d:'目的：暖场，给听众一个坐标，30 秒内结束'},
          {t:'第 2 问：讲讲最低谷那段',d:'目的：要一个具体场景，不要结论'},
          {t:'第 3 问：那你现在怎么看',d:'目的：把故事收到一个观点上'},
          {t:'收尾：谢谢 + 一句留白',d:'目的：干净结束，不留尾巴'}
        ],
        cards:[
          {if:'词穷、脑子空白',then:'先说“我举个例子”或“我停两秒”',dont:'沉默、硬想、道歉',close:'继续下一句'},
          {if:'说错词',then:'“准确说，不是 X，是 Y”',dont:'长篇道歉、重复错误词',close:'继续'},
          {if:'段说完了不知道接什么',then:'说“那段时间是这样的”或“真正让我变的是”',dont:'停住不说',close:'接下一段大意'},
          {if:'说得太概括',then:'补一个时间、地点或数字',dont:'继续讲结论',close:'回到画面'}
        ]
      };
      try{ applySuggest(JSON.stringify(demo)); }
      catch(e){ alert('导入失败：'+e.message); return false; }
      if(!App.db.current) App.db.current='p_interview_demo';
      App.saveNow();
      App.go('today');
    }
  });
});
})();
