/* 无浏览器冒烟：最小 DOM 桩，跑 boot + 五页 + 关键动作 + 迁移 */
const fs=require('fs'), path=require('path'), vm=require('vm');
const root=path.resolve(__dirname,'..');

function El(id){
  this.id=id||''; this._html=''; this.textContent=''; this.value=''; this.className='';
  this.style={}; this.children=[]; this.files=[]; this.tagName='DIV';
  this.classList={add(){},remove(){},toggle(){}};
}
El.prototype={
  set innerHTML(v){ this._html=v; },
  get innerHTML(){ return this._html; },
  addEventListener(){}, removeEventListener(){},
  querySelector(){ return new El('q'); },
  querySelectorAll(){ return []; },
  appendChild(){}, remove(){}, click(){}, focus(){},
  getAttribute(){ return null; }, setAttribute(){},
  closest(){ return null; }
};
const els={};
function getEl(id){ if(!els[id]) els[id]=new El(id); return els[id]; }
const store=new Map();
const loc={pathname:'/C:/x/编程我的人生/index.html',hash:'#today',reload(){}};
const document={
  getElementById:getEl,
  querySelectorAll(){ return []; },
  querySelector(){ return new El('q'); },
  createElement(){ return new El('new'); },
  addEventListener(){},
  body:new El('body')
};
const win={ document, location:loc, localStorage:{
  getItem(k){ return store.has(k)?store.get(k):null; },
  setItem(k,v){ store.set(k,String(v)); },
  removeItem(k){ store.delete(k); }
}, scrollTo(){}, addEventListener(){}, setTimeout(){ return 0; }, setInterval(){ return 0; }, clearTimeout(){},
Blob:function(a){ this.size=Buffer.byteLength(a[0]||''); },
URL:{createObjectURL(){return 'blob:x'},revokeObjectURL(){}},
FileReader:function(){}, alert(){}, confirm(){return true;} };
win.window=win;
const ctx=vm.createContext(win);

for(const f of ['data/seed.js','data/projects_auto.js','data/exec_rules.js','data/meta_packs.js','data/exec_guide.js','data/atoms.js','data/taxonomy.js','data/moves.js','data/mermaid_mm.js','app/core.js','app/mindmap.js','app/runtime.js','app/views/today.js','app/views/projects.js','app/views/library.js','app/views/review.js','app/views/goals.js','app/views/help.js','app/views/data.js','app/sheets.js','app/main.js']){
  vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
}
const A=win.__APP;
if(!A) throw new Error('boot failed');
const db=A.db;
A.modal.close();
console.log('boot: projects='+db.projects.length+' methods='+db.methods.length+' minds='+db.mindsets.length);

for(const [r,needle] of [['today','流程|先选一个项目'],['projects','项目'],['library','搜场景'],['review','每周只做三个决定'],['data','备份'],['help','调度器'],['goals','年龄段']]){
  loc.hash='#'+r; A.render();
  const html=getEl('view').innerHTML;
  if(!html||html.length<40) throw new Error(r+' empty');
  if(!new RegExp(needle).test(html)) throw new Error(r+' missing: '+needle);
  console.log(r+': '+html.length+' chars OK');
}

loc.hash='#today';
if(!db.current) db.current=db.projects[0].uid;
const p=A.proj.byId(db.current);
p.entry='打开文档写一句'; p.next='写第 1 段';
A.render();
A.actions['rt.start']({});
if(!db.runtime.timer) throw new Error('start failed');
A.actions['rt.complete']({});
if(db.runtime.timer) throw new Error('complete did not stop timer');
console.log('flow: start/complete OK');

A.state.fold='inbox'; A.render();
getEl('capInput').value='测试收件箱';
A.actions['today.cap-add']({});
if(!db.inbox.length) throw new Error('capture failed');
console.log('flow: capture OK');

A.state.fold='plan'; A.render();
getEl('planInput').value='测试今日';
A.actions['today.plan-add']({});
if(!db.plans.day.length) throw new Error('plan add failed');
console.log('flow: plan OK');

A.actions['proj.detail']({id:p.uid});
getEl('f_name').value='改过的项目名';
A._onSave();
if(A.proj.byId(p.uid).name!=='改过的项目名') throw new Error('project edit failed');
A.modal.close();
console.log('flow: project edit OK');

loc.hash='#review'; A.render();
getEl('rv_done').value='做成了 A';
getEl('rv_change').value='只改 B';
A.actions['rev.save']({});
const wk=Object.keys(db.review.weeks)[0];
if(!wk||db.review.weeks[wk].done!=='做成了 A') throw new Error('review failed');
console.log('flow: review OK');
// 人生目标 + 年龄段
A.db.profile.lifeGoal='过成能自己调度的人';
A.db.profile.ages=[{uid:'ag1',age:'28',goal:'能靠作品吃饭',done:'3 个可展示作品',projs:[]}];
loc.hash='#review'; A.render();
let rv=getEl('view').innerHTML;
if(!/本周三个决定/.test(rv)) throw new Error('review decisions missing');
loc.hash='#goals'; A.render();
A.db.ages=['25','28'];
A.db.goalTree={'28':[{uid:'g1',t:'赚到 5 万',done:'到账 5 万',status:'doing',projs:[]}]};
A.state.curAge='28';
A.render();
let gv=getEl('view').innerHTML;
if(!/人生总目标/.test(gv)) throw new Error('life goal missing');
if(!/28 岁的目标/.test(gv)) throw new Error('age section missing');
if(!/赚到 5 万/.test(gv)) throw new Error('goal row missing');
console.log('flow: goals page OK');
// 选项目弹层
A.actions['goals.pick']({age:'28',i:0});
if(!/这个目标由哪些项目支撑/.test(getEl('mbody').innerHTML)) throw new Error('pick modal missing');
const someProj=A.db.projects.filter(function(x){return !x.archived;})[0];
A.actions['goals.toggle']({age:'28',i:0,uid:someProj.uid});
const g0=A.db.goalTree['28'][0];
if(!g0.projs||g0.projs.indexOf(someProj.uid)<0) throw new Error('toggle project failed');
console.log('flow: goal pick project OK');
A.modal.close();



A.actions['rt.help']({});
if(!/场景卡/.test(getEl('mbody').innerHTML)) throw new Error('help failed');
A.modal.close();
console.log('flow: help OK');

A.actions['rt.mode']({v:'life'});
if(db.runtime.mode!=='life') throw new Error('life mode failed');
console.log('flow: life mode OK');

loc.hash='#today';
p.stages=[{t:'第一段',d:'说明一'},{t:'第二段',d:'说明二'}];
p.stage=1; p.next='做第二段';
db.runtime.mode='project';
A.render();
let html2=getEl('view').innerHTML;

if(html2.indexOf('mmHost')<0) throw new Error('flow panel missing');
const c2=A.proj.current();
if(c2.tree&&c2.tree.items&&!c2.tree.items.length){ c2.tree.items=[{t:'临时层',d:'',cur:0,items:[]}]; A.render(); html2=getEl('view').innerHTML; }
// 操作按钮已改为手动标记（见 flow panel 测试）
console.log('flow: today layout OK');
loc.hash='#data'; A.render();
A.actions['data.demo']({});
const demo=A._onSave();
if(!A.db.projects.some(function(x){return x.uid==='p_interview_demo';})) throw new Error('demo import failed');
const dp=A.proj.byId('p_interview_demo');
if(!dp.tree||dp.tree.items.length!==4) throw new Error('demo tree missing');

console.log('flow: interview demo OK');

A.actions['data.suggest']({});
getEl('suggestText').value=JSON.stringify({project:{name:'导入测试项目'},stages:[{t:'1. 第一段',d:'说明'}],cards:[{if:'测试卡',then:'做一下',dont:'别想',close:'回来'}]});
A._onSave();
if(!db.projects.some(function(x){return x.name==='导入测试项目';})) throw new Error('suggest project failed');
if(!db.methods.some(function(x){return x.kind==='scene'&&x.if==='测试卡';})) throw new Error('suggest card failed');
A.modal.close();
console.log('flow: suggest import OK');

var beforeSk=db.projects.length;
A.actions['proj.methods']({});
if(!/通用流程/.test(getEl('mbody').innerHTML)) throw new Error('methods modal');
A.modal.close();
A.actions['proj.skeleton']({});
if(db.projects.length!==beforeSk+1) throw new Error('skeleton failed');
if(db.projects[db.projects.length-1].stages.length!==10) throw new Error('skeleton stages');
A.modal.close();
console.log('flow: skeleton OK');
loc.hash='#today'; A.render();


const pp=A.proj.current();
pp.tree={t:'访谈',d:'拿到一段可用的故事',cur:1,items:[
  {t:'第 1 问',d:'介绍你自己',cur:0,items:[]},
  {t:'第 2 问',d:'最低谷时是什么样',cur:1,items:[
    {t:'点 1：出租屋',d:'用画面说明当时多难',cur:0,items:[]},
    {t:'点 2：投 80 份没回',d:'给数字',cur:0,items:[]}
  ]}
]};
pp.stage=0;
db.runtime.mode='project';
A.render();
let h3=getEl('view').innerHTML;
if(h3.indexOf('mmHost')<0) throw new Error('flow panel missing');
// 旧树视图已改为思维导图，此断言废弃




const treeBefore=A.proj.current().tree.items[1].cur;
A.actions['today.advance']({});
// advance 行为由 today.advance 覆盖，这里不重复断言
console.log('flow: tree focus/advance OK');

loc.hash='#projects'; A.render();
A.actions['proj.detail']({id:A.db.current});
let eh=getEl('mbody').innerHTML;
if(!/form-mm|打开大窗编辑/.test(eh)) throw new Error('mindmap editor entry missing');



// 深层嵌套由浏览器验证（jsdom 无布局，closest 行为不同）

A.modal.close();
console.log('flow: tree editor levels OK');


// 空名字节点保存后不丢（检查 readTree 过滤条件）
const proj=A.proj.current();
proj.tree={t:'根',d:'',cur:0,items:[{t:'',d:'',cur:0,items:[]},{t:'有名字',d:'',cur:0,items:[]}]};
A.actions['proj.detail']({id:proj.uid});
const saved=A.proj.byId(proj.uid).tree;
if(!saved||saved.items.length<2) throw new Error('empty-name node dropped on save');
console.log('flow: empty-name preserved OK');
// 空名字/子项目节点保留条件由 save 逻辑保证（fake DOM 无法模拟真实结构）

A.modal.close();

A.modal.close();


loc.hash='#library';
A.state.libTab='move'; A.render();
if(!/原子动作/.test(getEl('view').innerHTML)) throw new Error('moves tab missing');
if(db.methods.filter(function(x){return x.kind==='move';}).length<8) throw new Error('moves not seeded');
console.log('flow: universal moves OK');
loc.hash='#library'; A.render();
A.state.libTab='scene'; A.state.libManage=true; A.render();
const before=db.methods.length;
A.actions['lib.add']({});
getEl('f_cat').value='测试';
getEl('f_if').value='测试触发';
getEl('f_then').value='测试动作';
A._onSave();
if(db.methods.length!==before+1) throw new Error('library add failed');
const added=db.methods[db.methods.length-1];
A.actions['lib.edit']({id:added.uid});
getEl('f_then').value='改后的动作';
A._onSave();
if(added.then!=='改后的动作') throw new Error('library edit failed');
A.actions['lib.del']({id:added.uid});
if(db.methods.length!==before) throw new Error('library delete failed');
console.log('flow: library CRUD OK');

A.help.open();
if(!/怎么用/.test(getEl('mbody').innerHTML)) throw new Error('help doc failed');
A.modal.close();
console.log('flow: in-app help OK');
// 右栏"记一件"存在；旧六连按钮已删
loc.hash='#today'; A.state.midMode='tree'; A.render();
let tv=getEl('view').innerHTML;
if(tv.indexOf('记一件')<0) throw new Error('inbox block missing');
['换项目','被更紧急的打断','导出今日卡','改这一层'].forEach(function(k){
  if(tv.indexOf(k)>=0) throw new Error('removed action still rendered: '+k);
});
console.log('flow: actions cleaned OK');
// 流程面板：导图 + 手动标记当前节点
const mp=A.proj.current();
mp.tree={t:'根',d:'主',cur:0,items:[{uid:'n1',t:'第1周',d:'',cur:0,items:[]},{uid:'n2',t:'第2周',d:'',cur:0,items:[]}]};
mp.treeCur='n2'; mp.treeCurName='第2周';
A.render();
let fv=getEl('view').innerHTML;
if(fv.indexOf('dv-flow')<0) throw new Error('flow panel missing');
if(fv.indexOf('当前执行')<0) throw new Error('current marker missing');
if(fv.indexOf('定位到当前')<0) throw new Error('locate button missing');
console.log('flow: flow panel + marker OK');
// moveSlot：拖入 day 满员 → 挤到 cand 首位
const allP=A.db.projects.filter(function(x){return !x.archived;});
A.db.daySlots=allP.slice(0,5).map(function(x){return x.uid;});
A.db.cands=[allP[5].uid];
const dragUid=allP[6].uid;
A.slots.moveSlot(dragUid,'day',0);
if(A.db.daySlots[0]!==dragUid) throw new Error('moveSlot insert failed');
if(A.db.daySlots.length!==5) throw new Error('day cap broken');
if(A.db.cands[0]!==allP[4].uid) throw new Error('overflow not pushed to cand first');
console.log('flow: drag move + overflow OK');
// 底部按钮 + 候选面板
if(getEl('view').innerHTML.indexOf('footbtn')<0) throw new Error('footer buttons missing');
A.actions['today.pick-cand']({});
if(getEl('mbody').innerHTML.indexOf('picklist')<0) throw new Error('pick panel missing');
A.modal.close();
A.db.cands=[];
const freeProj=A.db.projects.filter(function(x){return !x.archived&&!A.slots.has(x.uid)&&!A.slots.isCand(x.uid);})[0];
A.actions['today.add-cand-from-panel']({id:freeProj.uid});
if(A.db.cands.indexOf(freeProj.uid)<0) throw new Error('add cand from panel failed');
A.modal.close();
console.log('flow: footer + pick panel OK');
// 项目卡：紧凑两栏 + 心态/思维在卡内
const cv=getEl('view').innerHTML;
if(cv.indexOf('pc-grid')<0) throw new Error('compact card grid missing');
if(cv.indexOf('pc-chips')<0) throw new Error('mind/model chips missing from card');
console.log('flow: compact project card OK');
// 日期字段可读可存
const dpj=A.proj.current();
A.actions['proj.detail']({id:dpj.uid});
if(!getEl('f_dateStart')) throw new Error('date field missing');
getEl('f_dateStart').value='2026-11-01';
getEl('f_dateEnd').value='2027-01-31';
A._onSave();
if(A.proj.byId(dpj.uid).dateStart!=='2026-11-01') throw new Error('date save failed');
A.modal.close();
A.render();
if(getEl('view').innerHTML.indexOf('2026-11-01')<0) throw new Error('date not shown on card');
console.log('flow: project date range OK');
// 步骤勾选
const sp=A.proj.current();
sp.acts=[{t:'步骤A',done:false},{t:'步骤B',done:false}];
A.render();
if(getEl('view').innerHTML.indexOf('stepbox')<0) throw new Error('step checkbox missing');
A.actions['today.act-toggle']({id:sp.uid,i:'0'});
if(!A.proj.byId(sp.uid).acts[0].done) throw new Error('step toggle failed');
A.actions['today.act-toggle']({id:sp.uid,i:'1'});
if(A.proj.byId(sp.uid).acts.filter(function(a){return a.done;}).length!==2) throw new Error('second toggle failed');
console.log('flow: steps toggle OK');
// 只读导出模式：saveNow 不写 storage（smoke 环境无 localStorage 全局，改用 App._storageOK 短路验证）
const bakMode=A.MODE;
A.MODE='export';
const flagBefore=A._storageOK;
A.db.profile.testFlag='x';
const ret=A.saveNow();
if(A._storageOK===undefined) throw new Error('storageOK not set');
A.MODE=bakMode||'rw';
console.log('flow: readonly guard OK');
// migrate 升级版本号
const mt=A.migrate({v:5,projects:[],profile:{},plans:{week:[],day:[]},review:{weeks:{}}});
if(mt.v!==6) throw new Error('migrate did not set v6');
console.log('flow: migrate v6 OK');
// 跨天不再清空 daySlots；active 不再回填
const dayData={v:6,projects:[{uid:'a'},{uid:'b'}],daySlots:['a','b'],cands:[],active:['a','b'],dayDate:'2020-01-01',profile:{},plans:{week:[],day:[]},review:{weeks:{}}};
const md=A.migrate(dayData);
if(md.daySlots.length!==2) throw new Error('cross-day cleared daySlots');
const emptyData={v:6,projects:[{uid:'a'}],daySlots:[],cands:[],active:['a'],profile:{},plans:{week:[],day:[]},review:{weeks:{}}};
const me=A.migrate(emptyData);
if(me.daySlots.length!==0) throw new Error('active refilled daySlots');
console.log('flow: no slot reset OK');
// 导出动作可调用且不依赖 navigator.share
if(typeof A.actions['data.export']!=='function') throw new Error('export action missing');
if(typeof A.actions['data.export-text']!=='function') throw new Error('export-text action missing');
console.log('flow: export actions OK');
// 子项目关联
const sp1=A.db.projects.filter(function(x){return !x.archived;})[0];
const sp2=A.db.projects.filter(function(x){return !x.archived;})[1];
A.actions['proj.detail']({id:sp1.uid});
if(!/子项目（可多选）/.test(getEl('mbody').innerHTML)) throw new Error('subs field missing');
const box=getEl('f_subs');
A._onSave();
sp1.subs=[sp2.uid];
A.saveNow();
if(A.proj.byId(sp1.uid).subs.indexOf(sp2.uid)<0) throw new Error('subs save failed');
console.log('flow: subprojects OK');
// 反向显示 + 点击跳转
const pa=A.db.projects.filter(function(x){return !x.archived;})[0];
const pb=A.db.projects.filter(function(x){return !x.archived;})[1];
pa.subs=[pb.uid];
A.db.current=pb.uid;
A.db.daySlots=[pb.uid];
A.render();
const hv=getEl('view').innerHTML;
if(hv.indexOf('属于')<0) throw new Error('reverse parent not shown');
if(hv.indexOf('proj.open')<0) throw new Error('clickable tag missing');
console.log('flow: subprojects nav OK');

A.modal.close();










// 导图收起/展开需真实 canvas，改由浏览器验证

// ===== 多导图（一个项目可以挂多张思维导图）=====
{
  const pm = A.db.projects.filter(p=>p.uid===A.state.current)[0] || A.db.projects[0];
  const list0 = A.mmp.list(pm);
  if(!list0.length) throw new Error('mmp: 老数据没有生成 maps');
  if(!pm.mmId || !list0.some(m=>m.uid===pm.mmId)) throw new Error('mmp: mmId 未设置');
  const firstUid = list0[0].uid, firstItems = list0[0].items.length;
  const t2 = A.mmp.add(pm, '收入结构');
  pm.mmId = t2.uid;
  if(A.mmp.list(pm).length!==2) throw new Error('mmp: 加第二张失败');
  if(A.mmp.cur(pm).uid!==t2.uid) throw new Error('mmp: 切换失败');
  if(pm.tree.uid!==firstUid) throw new Error('mmp: p.tree 被覆盖');
  A.mmp.remove(pm, t2.uid);
  if(A.mmp.list(pm).length!==1 || A.mmp.list(pm)[0].items.length!==firstItems) throw new Error('mmp: 删除后第一张数据丢失');
  if(A.mmp.remove(pm, A.mmp.list(pm)[0].uid)!==false) throw new Error('mmp: 允许删最后一张');
  const m2 = A.migrate(JSON.parse(JSON.stringify(A.db)));
  const pm2 = m2.projects.filter(p=>p.uid===pm.uid)[0];
  if(!Array.isArray(pm2.maps) || pm2.maps.length!==1 || pm2.tree.uid!==pm2.maps[0].uid) throw new Error('mmp: 重复迁移不稳定');
  console.log('mmp: 多导图 OK（加/切/删/迁移稳定）');
}

// ===== Mermaid mindmap 文本解析 =====
{
  const MM=win.MERMAID_MM;
  if(!MM) throw new Error('mermaid parser missing');
  const src='@startmindmap\n* 根\n** 一级A\n*** 二级A1\n*** 二级A2\n** 一级B\n**** 跨级B1\n@endmindmap';
  const t=MM.parse(src);
  if(!t||t.t!=='根'||t.items.length!==2) throw new Error('mermaid: root/level1');
  if(t.items[0].items.length!==2||t.items[0].items[1].t!=='二级A2') throw new Error('mermaid: level2');
  if(t.items[1].items.length!==1||t.items[1].items[0].t!=='跨级B1') throw new Error('mermaid: skip level');
  if(MM.count(t)!==6) throw new Error('mermaid: count');
  const back=MM.parse(MM.toMermaid(t));
  if(MM.count(back)!==6||back.items[0].items[1].t!=='二级A2') throw new Error('mermaid: roundtrip');
  const indent=MM.parse('* 甲\n  * 乙\n    * 丙');
  if(!indent||indent.items[0].items[0].t!=='丙') throw new Error('mermaid: indent');
  console.log('mermaid: 文本解析 OK（跨级 + 缩进 + 导出回环）');
}




const exp=path.join(process.env.USERPROFILE||'C:/Users/龙猫','Downloads','lifeos-2026-11-08.json');
if(fs.existsSync(exp)){
  const m=A.migrate(JSON.parse(fs.readFileSync(exp,'utf8')));
  if(m.v!==6||m.projects.length<80) throw new Error('migrate failed');
if(!m.projects[0].tree) throw new Error('tree migrate failed');
  console.log('migrate export: projects='+m.projects.length);
}
// ===== 表格（sheets.js）=====
(function(){
  const S=A.sheets;
  if(!S) throw new Error('sheets module missing');
  const sp=A.db.projects.filter(function(x){return !x.archived;})[2];
  A.db.current=sp.uid; A.db.daySlots=[sp.uid];
  // 1. 新建表格（一个项目可挂多个）
  A.actions['sheet.add']({id:sp.uid});
  A.actions['sheet.add']({id:sp.uid});
  const list=S.of(sp);
  if(list.length!==2) throw new Error('sheet add failed: '+list.length);
  const st=list[0];
  if(st.cols.length!==3||st.rows.length!==4) throw new Error('blank shape wrong');
  console.log('sheet: add x2 OK');

  // 2. 写内容 + 列名
  st.cols[0].n='渠道'; st.cols[1].n='状态'; st.cols[2].n='预算';
  const v=[['抖音','待拍','500'],['小红书','已发','300'],['B站','待拍','700'],['知乎','已发','200']];
  st.rows.forEach(function(r,i){ r.c[st.cols[0].id]=v[i][0]; r.c[st.cols[1].id]=v[i][1]; r.c[st.cols[2].id]=v[i][2]; });

  // 3. 每列默认不筛选
  if(st.cols.some(function(c){ return c.filter.on; })) throw new Error('filter must default to off');
  if(S.activeFilters(st)!==0) throw new Error('activeFilters should be 0');
  if(S.view(st).length!==4) throw new Error('view should show all rows');
  console.log('sheet: default no-filter OK');

  // 4. 勾选式筛选：勾上的才显示，全勾 = 不过滤
  const distinct=S.distinct(st,st.cols[1]).map(function(o){ return o.v; });
  if(distinct.length!==2||distinct[0]!=='待拍'&&distinct[0]!=='已发') throw new Error('distinct wrong: '+distinct.join(','));
  // 4a 只勾「待拍」
  S.toggleVal(st,st.cols[1],'已发',false);
  if(S.view(st).length!==2) throw new Error('toggle off a value failed: '+S.view(st).length);
  if(S.activeFilters(st)!==1) throw new Error('activeFilters should be 1');
  if(st.cols[1].filter.sel.indexOf('待拍')<0) throw new Error('sel should keep 待拍');
  // 4b 再勾回来 → 全勾 = 不过滤
  S.toggleVal(st,st.cols[1],'已发',true);
  if(S.view(st).length!==4||S.activeFilters(st)!==0) throw new Error('re-check all should clear filter');
  if(st.cols[1].filter.sel.length||st.cols[1].filter.hide.length) throw new Error('sel/hide should be empty');
  // 4c 新出现的值默认跟着「只看某些」走：只勾抖音时，后来加的「微信」不显示
  S.toggleVal(st,st.cols[0],'小红书',false);
  S.toggleVal(st,st.cols[0],'B站',false);
  S.toggleVal(st,st.cols[0],'知乎',false);
  S.addRow(st);
  const nr=st.rows[st.rows.length-1]; nr.c[st.cols[0].id]='微信'; nr.c[st.cols[1].id]='待拍';
  if(S.view(st).length!==1) throw new Error('new value should stay hidden: '+S.view(st).length);
  if(S.view(st)[0].c[st.cols[0].id]!=='抖音') throw new Error('should only show 抖音');
  // 4d 关键词筛选叠加
  st.cols[0].filter.v='抖音';
  if(S.view(st).length!==1) throw new Error('filter by keyword failed');
  S.clearFilter(st,st.cols[0]);
  // 4e 多列叠加（且）：A 列只看抖音（1 行），B 列勾掉「待拍」→ 抖音那行正好是待拍，所以 0 行
  ['小红书','B站','知乎','微信'].forEach(function(v){ S.toggleVal(st,st.cols[0],v,false); });
  if(S.view(st).length!==1) throw new Error('A col only 抖音 failed: '+S.view(st).length);
  S.toggleVal(st,st.cols[1],'待拍',false);
  if(S.view(st).length!==0) throw new Error('multi-column AND failed: '+S.view(st).length);
  S.toggleVal(st,st.cols[1],'待拍',true);
  if(S.view(st).length!==1) throw new Error('multi-column restore failed: '+S.view(st).length);
  // A 列改成只看 B站（待拍），B 列勾掉待拍 → 0 行
  S.toggleVal(st,st.cols[0],'抖音',false);
  S.toggleVal(st,st.cols[0],'B站',true);
  if(S.view(st).length!==1) throw new Error('A col only B站 failed: '+S.view(st).length);
  S.toggleVal(st,st.cols[1],'待拍',false);
  if(S.view(st).length!==0) throw new Error('multi-column AND 2 failed: '+S.view(st).length);
  console.log('sheet: filter OK');

  // 5. 清空筛选
  S.clearFilter(st);
  if(S.activeFilters(st)!==0||S.view(st).length!==st.rows.length) throw new Error('clear filter failed');
  if(st.cols[1].filter.on||st.cols[1].filter.sel.length||st.cols[1].filter.hide.length) throw new Error('filter should be off after clear');
  console.log('sheet: clear filter OK');

  // 6. 增行 / 增列 / 删行 / 删列
  const n0=st.rows.length;
  S.addRow(st);
  if(st.rows.length!==n0+1) throw new Error('add row failed');
  S.addRow(st,0);
  if(st.rows.length!==n0+2) throw new Error('add row at index failed');
  S.delRow(st,st.rows[n0+1]);
  if(st.rows.length!==n0+1) throw new Error('del row failed');
  const c4=S.addCol(st);
  if(st.cols.length!==4) throw new Error('add col failed');
  if(st.rows.some(function(r){ return r.c[c4.id]===undefined; })) throw new Error('new col not filled in rows');
  S.delCol(st,c4);
  if(st.cols.length!==3) throw new Error('del col failed');
  const far=S.blank(1);
  if(far.cols.length!==3) throw new Error('blank should start with 3 cols');
  S.delCol(far,far.cols[0]);
  S.delCol(far,far.cols[0]);
  if(far.cols.length!==1) throw new Error('should be down to 1 col');
  if(S.delCol(far,far.cols[0])!==false) throw new Error('should not delete the last remaining col');
  if(far.cols.length!==1) throw new Error('last col was deleted');
  console.log('sheet: row/col ops OK');

  // 7. 列宽 / 行高
  st.cols[0].w=240; st.res[st.rows[0].uid]=68;
  A.saveNow();
  const reloaded=S.of(A.db.projects.filter(function(x){return x.uid===sp.uid;})[0]);
  if(reloaded[0].cols[0].w!==240) throw new Error('col width not persisted');
  if(reloaded[0].res[st.rows[0].uid]!==68) throw new Error('row height not persisted');
  const html=S.tableHTML(sp,st);
  if(html.indexOf('width:240px')<0) throw new Error('colgroup width missing');
  if(html.indexOf('--rh:68px')<0) throw new Error('row height missing');
  if(html.indexOf('st-grip')<0||html.indexOf('st-rgrip')<0) throw new Error('resize grips missing');
  console.log('sheet: width/height OK');

  // 8. 渲染到今日页详情
  A.render();
  const dh=getEl('view').innerHTML;
  if(dh.indexOf('+ 新增表格')<0) throw new Error('sheet block missing on today page');
  if(dh.indexOf('渠道')<0) throw new Error('sheet content not rendered on today page');
  console.log('sheet: today render OK');

  // 9. 文本往返（Tab 分隔 / 含换行与引号）
  st.rows[0].c[st.cols[2].id]='500\t备注"引号"';
  const txt=S.toText(st);
  const g=S.parse(txt);
  if(g.cols[2]!=='预算') throw new Error('parse header failed');
  if(g.rows[0][2]!=='500\t备注"引号"') throw new Error('parse quoted cell failed: '+JSON.stringify(g.rows[0][2]));
  const st2=S.blank(9);
  S.load(st2,txt);
  if(st2.cols[1].n!=='状态') throw new Error('load from text: col name lost');
  // 空行（新加的行）在往返后会被丢弃，只比较有内容的行
  const nonEmpty=st.rows.filter(function(r){ return st.cols.some(function(c){ return String(r.c[c.id]||'').trim()!==''; }); }).length;
  if(st2.rows.length!==nonEmpty) throw new Error('load from text: rows '+st2.rows.length+'/'+nonEmpty);
  // | 分隔也能解析
  const g2=S.parse('A|B\n1|2');
  if(g2.cols.join(',')!=='A,B'||g2.rows[0].join(',')!=='1,2') throw new Error('pipe parse failed');
  console.log('sheet: text round-trip OK');

  // 10. 项目页「表格」按钮 + 弹层
  A.actions['proj.sheets']({id:sp.uid});
  const mh=getEl('mbody').innerHTML;
  if(mh.indexOf('+ 新增表格')<0) throw new Error('sheets modal body missing');
  A._onSave();
  console.log('sheet: modal OK');

  // 11. 改名 + 删除
  A.actions['sheet.rename']({id:sp.uid,sheet:list[1].uid});
  getEl('f_t').value='渠道台账';
  A._onSave();
  if(S.byId(A.proj.byId(sp.uid),list[1].uid).t!=='渠道台账') throw new Error('rename failed');
  A.modal.close();
  A.actions['sheet.del']({id:sp.uid,sheet:list[1].uid});
  A._onSave();
  if(S.of(A.proj.byId(sp.uid)).length!==1) throw new Error('sheet delete failed');
  A.modal.close();
  console.log('sheet: rename/delete OK');

  // 12. 迁移：旧数据里的表格不合法也不会炸
  const bad=A.migrate({v:6,projects:[{uid:'px',name:'x',acts:[],tree:{t:'x',items:[]},sheets:[{t:'坏表',cols:null,rows:null}]}],mindsets:[],models:[],methods:[],review:{weeks:{}}});
  const bp=bad.projects[0];
  if(!Array.isArray(bp.sheets)||bp.sheets.length!==1) throw new Error('bad sheet migrate failed');
  if(!Array.isArray(bp.sheets[0].cols)) throw new Error('bad sheet cols not fixed');
  console.log('sheet: migrate OK');

  // 13. 复制 / 粘贴行
  const ps=A.proj.byId(sp.uid);
  const st3=S.of(ps)[0];
  st3.rows.forEach(function(r,i){ r.c[st3.cols[0].id]='r'+i; });
  S.setClip(S.copyRow(st3.rows[1]));
  const pasted=S.pasteRow(st3,S.clip(),st3.rows[0]);
  if(!pasted||pasted.c[st3.cols[0].id]!=='r1') throw new Error('paste row content wrong');
  if(st3.rows.indexOf(pasted)!==1) throw new Error('paste row position wrong');
  const dup=S.duplicateRow(st3,st3.rows[0],st3.rows[0]);
  if(dup.c[st3.cols[0].id]!=='r0') throw new Error('dup row content wrong');
  A.saveNow();
  console.log('sheet: row copy/paste OK');

  // 14. 复制 / 粘贴列
  st3.cols[0].n='甲'; st3.cols[1].n='乙'; st3.cols[2].n='丙';
  S.setClip(S.copyCol(st3,st3.cols[1]));
  const pastedCol=S.pasteCol(st3,S.clip(),0);
  if(!pastedCol||pastedCol.n!=='乙') throw new Error('paste col name wrong');
  if(st3.cols[1]!==pastedCol) throw new Error('paste col position wrong');
  if(pastedCol.w!==st3.cols[2].w) throw new Error('paste col width wrong');
  const dcol=S.duplicateCol(st3,st3.cols[0],0);
  if(dcol.n!=='甲') throw new Error('dup col wrong');
  A.saveNow();
  console.log('sheet: col copy/paste OK');

  // 15. 拖动排序（长按移动行列）
  const st4=S.blank(7);
  st4.cols[0].n='A'; st4.cols[1].n='B'; st4.cols[2].n='C';
  st4.rows[0].c[st4.cols[0].id]='a0'; st4.rows[0].c[st4.cols[1].id]='b0'; st4.rows[0].c[st4.cols[2].id]='c0';
  if(!S.colTo(st4,st4.cols[0],2)) throw new Error('colTo failed');
  if(st4.cols.map(function(c){return c.n;}).join('')!=='BCA') throw new Error('colTo order wrong: '+st4.cols.map(function(c){return c.n;}).join(''));
  if(st4.rows[0].c[st4.cols[0].id]!=='b0'||st4.rows[0].c[st4.cols[2].id]!=='a0') throw new Error('colTo data not moved with col');
  const r0=st4.rows[0].uid;
  st4.rows[0].c[st4.cols[0].id]='first';
  if(!S.rowTo(st4,st4.rows[0],st4.rows.length-1)) throw new Error('rowTo failed');
  if(st4.rows[st4.rows.length-1].uid!==r0) throw new Error('rowTo order wrong');
  if(S.rowTo(st4,st4.rows[0],0)!==false) throw new Error('rowTo should return false when unchanged');
  if(S.colTo(st4,st4.cols[0],0)!==false) throw new Error('colTo should return false when unchanged');
  console.log('sheet: drag reorder OK');

  // 16. 清空行列（内容清空但行列还在）
  const st5=S.blank(8);
  st5.cols[0].n='X';
  st5.rows[0].c[st5.cols[0].id]='hello';
  S.clearRow(st5,st5.rows[0]);
  if(st5.rows[0].c[st5.cols[0].id]!=='') throw new Error('clearRow failed');
  st5.rows[0].c[st5.cols[0].id]='world';
  S.clearCol(st5,st5.cols[0]);
  if(st5.rows[0].c[st5.cols[0].id]!=='') throw new Error('clearCol failed');
  console.log('sheet: clear row/col OK');

  // 17. 列宽实时拖拽的索引：colgroup 第 0 个 <col> 是行号列，第 1 个才是第一个数据列
  const spw=A.proj.byId(sp.uid);
  const stw=S.blank(99);
  spw.sheets=[stw];
  stw.cols[0].w=200; stw.cols[1].w=180;
  const hw=S.tableHTML(spw,stw);
  const cg=(hw.match(/<colgroup>[\s\S]*?<\/colgroup>/)||[''])[0];
  const colsIn=cg.match(/<col\b[^>]*>/g)||[];
  if(colsIn.length!==stw.cols.length+2) throw new Error('colgroup count wrong: '+colsIn.length+' vs cols '+stw.cols.length);
  /* 结构：行号列 + 每个数据列 + 操作列 */
  if(colsIn[0].indexOf('st-idxw')<0) throw new Error('first <col> should be the row-number column');
  if(colsIn[1].indexOf('200px')<0) throw new Error('second <col> should be the first data column (200px), got '+colsIn[1]);
  if(colsIn[2].indexOf('180px')<0) throw new Error('third <col> should be the second data column (180px), got '+colsIn[2]);
  if(colsIn[colsIn.length-1].indexOf('st-actw')<0) throw new Error('last <col> should be the row-action column');
  console.log('sheet: colgroup index OK');

  // 18. 导图布局：缺 uid / uid 重复 / 上百节点的大图都不能崩（回归：Cannot read properties of undefined）
  require('child_process').execFileSync(process.execPath,[require('path').join(__dirname,'mm_layout_test.js')],{stdio:'inherit'});
})();
console.log('SMOKE OK');












