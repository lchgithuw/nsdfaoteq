/* ============================================================
   副业启动月度计划 · 网页项目（2026 年 12 月）
   - 数据在 data/dec_plan.js（window.DEC_PLAN），这里只负责「组装成项目」
   - 点「导入示例」→ 建 1 个主项目 + 6 个类型子项目 + 1 个明细子项目，
     每个子项目里挂一张表格（可直接改：改完自动保存）
   - 主项目里按月份建「每日看板」（日期 × 类型收入），
     今天页 & 项目详情页会多一块「按类型今日收入」，数字由看板自动汇总
   - 重复导入按 uid 就地更新（不会重复建项目）
   ============================================================ */
(function(){
'use strict';
if(!window.DEC_PLAN){ return; }
var D=window.DEC_PLAN;

var UID_PARENT='p_decplan';
var UID_PREFIX='p_decplan_';
var KIND='decplan';
var CAT='副业';
var TREE_UID='dec_';
var TYPES=['超短','短线','中线','爆长','爆物','被动'];
var TL={'超短':'超短线','短线':'短线','中线':'中线','爆长':'爆款·长线','爆物':'爆款·实物','被动':'被动收入'};
var TCOL=['日期'].concat(TYPES.map(function(k){ return TL[k]; })).concat(['合计']);

function U(){ return App.util; }
function byId(id){ return App.proj.byId(id); }
function pad(n){ return (n<10?'0':'')+n; }
function dstr(y,m,d){ return y+'-'+pad(m)+'-'+pad(d); }
function curDay(dt){
  dt=dt||new Date();
  return dstr(dt.getFullYear(),dt.getMonth()+1,dt.getDate());
}
function slotDay(dateStr){
  /* 计划里的 12/24 → slot 的 2026-12-24 */
  var mm=(dateStr||'').split('/'), y=+String(D.START).slice(0,4);
  return String(y)+'-'+pad(+(mm[0]||12))+'-'+pad(+(mm[1]||1));
}
function findSheet(pomen,uidv){
  var hit=null;
  ((pomen&&pomen.sheets)||[]).forEach(function(st){ if(!hit&&st.uid===uidv) hit=st; });
  return hit;
}

/* ---------- 表格构造 ---------- */
function mkSheet(title,head,rows,note){
  var cols=head.map(function(n){
    var w=110;
    if(/当天动作|结论|内容/.test(n)) w=260;
    if(n==='项目（渠道）') w=240;
    return {id:U().uid('col'),n:String(n),w:w,filter:{on:false,v:'',sel:[]}};
  });
  var body=rows.map(function(r){
    var row={uid:U().uid('r'),c:{}};
    cols.forEach(function(c,i){ row.c[c.id]=(r&&r[i]!=null)?String(r[i]):''; });
    return row;
  });
  if(note){ cols.splice(0,0,{id:U().uid('col'),n:'说明',w:300,filter:{on:false,v:'',sel:[]}}); body.forEach(function(r,bi){ r.c[cols[0].id]=note[bi]||''; }); }
  return {uid:U().uid('st'),t:title,cols:cols,rows:body,res:{},state:{}};
}

/* ---------- 项目构造 ---------- */
function ensureParent(){
  var db=App.db, p=byId(UID_PARENT);
  if(!p){
    p={uid:UID_PARENT};
    db.projects.push(p);
    db.active=db.active||[];
    if(db.active.indexOf(p.uid)<0) db.active.push(p.uid);
  }
  p.name=D.TITLE;
  p.cat=CAT;
  p.kind=KIND;
  p.dateStart=D.START;
  p.dateEnd=D.END;
  p.why='用「槽位」开工：六类副业各至少启动 1 个，12 月底非爆款日基本盘 ≥120 元/天';
  p.entry='2 分钟：打开「子项目」→ 今天那一类 → 看今天的动作';
  p.next='12/1 超短三槽各跑 1 个任务（当天见钱就是过门）';
  p.done='12 月 27—31 日非爆款日 ≥120 元/天；六类各至少 1 个过门槽位';
  p.subs=(p.subs||[]).slice();
  p.acts=(p.acts||[]);
  p.archived=false;
  p.tree=p.tree&&p.tree.items?p.tree:{uid:U().uid('tree'),t:D.TITLE,d:'12 月六类副业启动计划',cur:0,items:[]};
  p.sheets=p.sheets||[];
  return p;
}

function ensureChild(parent,key,def){
  var db=App.db, uid=UID_PREFIX+key, p=byId(uid);
  if(!p){
    p={uid:uid};
    db.projects.push(p);
    db.active=db.active||[];
    if(db.active.indexOf(uid)<0) db.active.push(uid);
  }
  p.name=def.name;
  p.cat=CAT;
  p.kind=KIND;
  p.kindKey=key;
  p.parent=parent.uid;
  p.dateStart=def.dateStart||D.START;
  p.dateEnd=def.dateEnd||D.END;
  p.why=def.why||'';
  p.entry=def.entry||'';
  p.next=def.next||'';
  p.done=def.done||'';
  p.archived=false;
  p.sheets=p.sheets||[];
  if(def.stages&&def.stages.length) p.stages=def.stages.concat([]);
  if(!p.tree){
    p.tree={uid:U().uid('tree'),t:p.name,d:'',cur:0,items:(def.stages||[]).map(function(s){ return {uid:U().uid('node'),t:s.t,d:s.d||'',cur:0,items:[]}; })};
  }
  if(parent.subs.indexOf(uid)<0) parent.subs.push(uid);
  return p;
}
function childOf(key){ return byId(UID_PREFIX+key); }

/* 给项目放一张表（同 uid 就地覆盖内容，保留列表里用户自己加的表） */
function setSheet(p,st){
  var old=findSheet(p,st.uid);
  if(!old){ p.sheets.unshift(st); return; }
  old.t=st.t; old.cols=st.cols; old.rows=st.rows;
}

/* ---------- 6 个子项目 + 明细 ---------- */
var DEFS=[
  {key:'01',name:'① 超短线：问卷 / 众包 / 众测（12/1 启动 · 当天见钱）',
   why:'单笔 0.1—1.5 元，分散零碎；价值是现金流缓冲和「我能马上拿到钱」的证据',
   entry:'打开今天那一个问卷平台，先做 1 个任务',
   next:'12/1：三平台各完成 1 个任务',
   done:'至少 1 槽确认到账（0.3 元也算过门）',
   stages:[{t:'12/1 三平台注册实名 + 各跑 1 个任务',d:'腾讯问卷·卷叔 / 阿里众包 / 百度众测或字节众包'},{t:'12/2—12/6 每天 30—60 分钟补差',d:'单日 10—30 元即可'},{t:'过门后降为每天 20 分钟',d:'时薪 <20 元的直接换'}],
   sheets:[['目标与过门',D.TARGET_HEAD,[D.TARGETS[0]]],
           ['渠道槽位（选 1—3 个）',D.SLOT_HEAD,[D.SLOTS[0],D.SLOTS[1],D.SLOTS[2]]],
           ['防坑要点',['要点','说明'],[
             ['只做官方托管','问卷/众包的钱通过平台结算，任何「先交会员费/押金才能做任务」的一律不进'],
             ['时薪阈值','折算 <20 元/小时的任务不做，直接换平台'],
             ['每天靠记录','看板里的「超短」数字是唯一口径，不凭感觉'],
             ['不做垫付','任何要你先买东西/充值再返还的任务都不做'],
             ['审核周期','问卷类审核 1—7 天，到账滞后属正常，别在当天反复刷'],
             ['精力上限','常态 5%（约 30 分钟）；验证第一天 20%（90 分钟）']]]]},
  {key:'02',name:'② 短线：日结工 / 兼职 / 跑腿（12/2 启动 · 7 天见钱）',
   why:'成型后每个槽每天 ≥10 元下限，是中线起量前的现金流',
   entry:'打开灵工打卡，筛「日结」岗位看 5 个',
   next:'12/2：注册灵工打卡 + 青团社，各报 1 个日结岗',
   done:'12/9 前每槽完成 1 次真实接单且到账（7 天验证）',
   stages:[{t:'12/2 注册 + 报名 + 开通跑腿',d:'只筛带「日结」标签的岗位'},{t:'12/3—12/12 每周上工 1—2 个半天',d:'4h 也能跑，不耽误别的类型'},{t:'12/9 验证：每槽 ≥10 元/天',d:'不达标的槽换 14 天一次'}],
   sheets:[['目标与过门',D.TARGET_HEAD,[D.TARGETS[1]]],
           ['渠道槽位（选 3 个）',D.SLOT_HEAD,[D.SLOTS[3],D.SLOTS[4],D.SLOTS[5]]],
           ['防坑要点',['要点','说明'],[
             ['不做先交费的岗位','培训费、押金、服装费都要先问清；不交'],
             ['结算 ≤24 小时优先','超过 24 小时结算的岗位只做周末'],
             ['记录工时','看板按「元/小时」记，用来判断下个月保留哪个槽'],
             ['只做住地 1 小时内','通勤吃掉收益的岗位不做'],
             ['不熬夜接单','凌晨岗位影响第二天所有类型']]]]},
  {key:'03',name:'③ 中线：小蜜蜂云工作 / AI 代做 / 猪八戒（12/7 启动 · 12/22 合计 ≥100 元/天）',
   why:'60% 的精力在这里：它是 120 元基本盘的主力（60 元/天）',
   entry:'选一个平台，先看 10 个正在招的需求',
   next:'12/7：⑦⑧⑨ 入驻，⑧ 建服务页草稿',
   done:'12/12 三槽可接单；12/18 各有首单；★ 12/22 三槽合计 ≥100 元/天',
   stages:[{t:'12/7—12/9 三槽入驻 + ⑧ 定价 + ⑨ 投标',d:'先接最小任务验证流程'},{t:'12/10—12/18 冲首单',d:'每槽至少 1 单，宁低不亏'},{t:'12/18—12/25 加码',d:'元/小时 ≥20 的动作加投入'},{t:'★ 12/22 结算 ≥100 元/天',d:'不足就砍最弱槽，用短线/超短补'}],
   sheets:[['目标与过门',D.TARGET_HEAD,[D.TARGETS[4]]],
           ['渠道槽位（选 3 个）',D.SLOT_HEAD,[D.SLOTS[6],D.SLOTS[7],D.SLOTS[8]]],
           ['防坑要点',['要点','说明'],[
             ['AI 代做先定价','基础/加急两档，改动次数写死；不接先做后付'],
             ['首单超低价要设下限','每单的定价不能低于时间成本（20 元/小时以上）'],
             ['投标控制条数','⑨ 每次投标 5—10 个，不刷单'],
             ['不接超出能力的大单','需要 1 天以上学习的直接拒，放 1 月'],
             ['到账再算收入','所有「待确认」的都不进看板']]]]},
  {key:'04',name:'④ 爆款·长线：圣诞 / 元旦 AI 定制礼物（12/6 启动 · 节前脉冲）',
   why:'高客单（99—300 元/单），验证成本低（AI 出效果图即可接单）',
   entry:'挑一个节日主题，量一个样品',
   next:'12/6：做 1 个样品（可交互圣诞树 / 定制丝巾 / 节日短视频）',
   done:'圣诞前 2—5 单，验证后扩展到元旦',
   stages:[{t:'12/6 样品',d:'1 小时做出能给人看的效果'},{t:'12/14 首单',d:'本地群/小红书接 1 单'},{t:'12/23 前交付',d:'打印/外包实物，留 3 天缓冲'}],
   sheets:[['目标与过门',D.TARGET_HEAD,[D.TARGETS[2]]],
           ['渠道槽位',D.SLOT_HEAD,[D.SLOTS[11]]],
           ['防坑要点',['要点','说明'],[
             ['定制先收款','做之前收全款或 50% 定金，改稿次数 ≤2'],
             ['实物找打印店','不要自己买设备；按单找外包，不压货'],
             ['交付截止提前 3 天','节假日快递停运前必须发完'],
             ['样品就是广告','把样品照片做成 3 张图 + 1 段文字，直接发群']]]]},
  {key:'05',name:'⑤ 爆款·实物：平安夜 / 跨年摆摊（12/5 圣诞试卖 · 12/27 元旦试卖）',
   why:'节日单价高（19—59 元/单），12/24、12/31 两晚决定爆款层是否成立',
   entry:'找出 1 个人流点，站 3 分钟看人流',
   next:'12/5：踩点 + 试卖第 1 晚',
   done:'圣诞 12/10 备货决策、12/20 冻结；元旦 12/27 试卖 ≥50 元/晚',
   stages:[{t:'12/5—12/6 两晚试卖',d:'真实付费 ≥50 元才继续'},{t:'12/10 备货 ≤300 元',d:'首单是验证单，不是囤货单'},{t:'★ 12/24 平安夜',d:'白天调研 17:30 出摊，22:30 收'},{t:'12/27—12/28 元旦验证',d:'试卖 ≥50 元/晚 → 备货 ≤200 元'},{t:'★ 12/31 跨年夜',d:'21:00—23:30 出摊，23:00 清仓'}],
   sheets:[['目标与过门',D.TARGET_HEAD,[D.TARGETS[2],D.TARGETS[3]]],
           ['渠道槽位',D.SLOT_HEAD,[D.SLOTS[9],D.SLOTS[10]]],
           ['防坑要点',['要点','说明'],[
             ['先试卖再加货','试卖 <50 元/晚，绝不追加进货'],
             ['单品成本 <50%','毛利 <50% 的单品不上'],
             ['价格顺人流方向','不进人少的地方；摊位费 < 预期净利 14%（≤30 元）'],
             ['了解规则','确认是否禁摆/需要报备；不与人争吵'],
             ['鲜货当天买','平安果当天/前一天进，别提前 3 天'],
             ['24 点收摊','不熬夜，第二天要维护中线'],
             ['当天立即核账','流水—成本—杂费，记进看板']]]]},
  {key:'06',name:'⑥ 被动收入：模板市场 / 窄场景产品 / 素材平台（12/8 启动 · 月底每日 ≥10 元）',
   why:'收入波次高但滞后 1—2 周，需先铺量；是 120 元里的「被动 20 元」',
   entry:'打开任一个模板站，看它的「热门排行榜」',
   next:'12/8：三槽各上首批 10—30 件',
   done:'12/12 前首批上架；12/25 看到自然访问；月底每日 ≥10 元',
   stages:[{t:'12/8 首批上架',d:'模板 / 场景页 / 素材各 10—30 件'},{t:'12/12—12/19 补货',d:'按下载数据调标题'},{t:'12/25 数据检查',d:'有访问就继续，没访问换品类'},{t:'12/31 结算',d:'≥10 元/天即过门'}],
   sheets:[['目标与过门',D.TARGET_HEAD,[D.TARGETS[5]]],
           ['渠道槽位（选 3 个）',D.SLOT_HEAD,[D.SLOTS[12],D.SLOTS[13],D.SLOTS[14]]],
           ['防坑要点',['要点','说明'],[
             ['首月几十—几百元正常','不要用别人月入过万校准首月'],
             ['先看榜单缺什么','选被搜索多、供给少的品类'],
             ['一稿多处复用','同一套模板投 2—3 个平台，不做新内容'],
             ['不押注单一平台','平台规则一变即亏；素材站降级为试验'],
             ['不做非法/侵权内容','logo、字体、图片版权先确认再上架']]]]}
];

/* 槽位类型标准作用表：只按类型（不按具体项目，项目可换）
   列：类型 / 对计划的作用（角色）/ 筛选标准（什么样的项目能占这个槽）/ 过门标准 / 精力预算 / 什么时候换项目 */
var S_ROLE=[
  ['超短线','备胎层：随时开工换钱，给六类目标托底；平时 5% 精力，缺钱时优先动用','①当天/1 次任务内能有结果；②零垫付、零押金、不用培训；③官方平台官方托管、任务公开可接；④单次 ≥5 元、30 分钟内做得完','真实到账（余额/红包到账，不是「提交成功」）；缺钱时 4 小时内 ≥20 元','平时 5%（约 30 分钟/天）；验证周 20%；缺钱时按需→最高 30%','连续 2 天 0 元，或审核不过率 >50% 即换平台（不换类型）'],
  ['短线','现金流层：保证每周有正现金流（40—90 元/天）','①招募页写明日结/周结且结算 ≤24 小时；②要求先交培训费/押金/买工装的一律 OUT；③通勤 ≤1 小时；④时薪 ≥20 元或单均 ≥40 元','实际拿到 1 次工资/单费（报名成功不算）；7 天内 ≥10 元/天','平时 20%；验证周 25%','连续 2 周排不上班，或被反复降单价即换岗位'],
  ['中线','基本盘：120 元里的主力（60—100 元/天），精力重心所在','①有明确接单/投标入口，能 3 天内出第一单；②无需囤货、无需资质/牌照；③单价 ≥30 元/单或时薪 ≥20 元；④可复用交付物（模板/服务页）','收到 1 单付款并到账；★12/22 三槽合计 ≥100 元/天','平时 45%；圣诞前加码到 50%','连续 3 天 0 单，或投 20 标 0 中标 → 换渠道/换品类（保留类型）'],
  ['爆款·节日','节日爆发槽：平时 5% 只做验证；节日窗口 50%—70%，一晚远超正常打工','①强节日属性（圣诞/跨年/返乡/开学/演唱会）；②能小成本试卖验证；③单件毛利 ≥50%；④单人可交付','试卖当天真实付费 ≥50 元；试卖毛利为正','平时 ≤5%；节日窗口 50%—70%','试卖 <50 元 → 只做小单不加货；连续 2 个节日验证失败 → 这个节日放弃'],
  ['长线','长线产出层：一次投入、多次售卖，月底 ≥10 元/天且有成长性','①一次制作可重复售卖（模板/素材/课程）；②不需要持续更新也能产生收益（低维护）；③平台规则稳定、有自然流量入口；④首月预期几十—几百元即可，别按月入过万校准','首批 ≥20 件上架 + 7 天内有自然下载/访问','平时 20% 上限（首月只在 12/8—12/13 集中投入）；验证期 ≤25%','30 天 0 下载/0 访问 → 换品类（不换平台）；90 天 0 收入 → 只保留不动'],
  ['机动·检索','检索层：防止「找不到项目」卡死；成本项，不赚直接钱','①每天能自动/半自动抓取（官网/公众号/招聘站/群）；②30 分钟能扫完并去重；③能直接对到上面 5 个类型之一','本周机会台账 ≥5 条 + 每周至少 1 个新项目进入验证','≤5%（每天 30 分钟）','连续 3 天 0 新线索 → 关闭随机检索，只留固定锚点']
];
function slotRoleSheet(){
  return mkSheet('槽位类型标准作用表',['类型','对计划的作用（角色）','筛选标准（什么样的项目能占这个槽）','「过门」标准','精力预算','什么时候换项目'],S_ROLE);
}

/* 明细子项目里的表（t 为表名，rows 为数据；槽位类型标准作用表排第一） */
function detailSheets(){
  var sheetDay=mkSheet('31 天逐日计划',D.DAY_HEAD,D.DAYS);

  return [
    {t:'槽位类型标准作用表',rows:S_ROLE},
    mkSheet('总览与目标',['条目','内容'],D.OVERVIEW),
    sheetDay,
    mkSheet('目标与最低达成配置',['类别','内容'],
      D.TARGET_HEAD.concat(D.TARGETS).concat([['— 最低达成配置 —','（预算/人手不够时按这张表保底）']]).concat(D.MINI)),
    mkSheet('槽位时间线',['类型','项目','起始日','结束日','交付','出结果日'],D.GANTT.map(function(r){
      return [r[0],r[1],('12/'+r[2]),('12/'+r[3]),r[4],r[5]];
    })),
    mkSheet('渠道槽位表（21 格总表）',D.SLOT_HEAD,D.SLOTS),
    mkSheet('导入明细（每一笔收入）',D.IMPORT_HEAD,D.IMPORT),
    mkSheet('每周周历与精力预算',D.WEEK_HEAD,D.WEEKS.concat(D.MODES.map(function(m){ return m.slice(0,11); }))),
    mkSheet('收入模型与缺口应对',D.MODEL_HEAD,D.MODEL.concat([['— 缺口应对 —','','','','','','']]).concat(D.GAPS.map(function(g){ return [g[0],'','','',g[1],'',g[2]]; }))),
    mkSheet('硬检查点（6 个）',['检查日','检查什么','没通过怎么办'],D.CHECKS),
    mkSheet('周复盘',D.REVIEW_HEAD,D.REVIEW),
    mkSheet('每周找项目：检索线',D.SRC_HEAD,D.SOURCES),
    mkSheet('机会台账（自己填）',D.LEDGER_HEAD,D.LEDGER.length?D.LEDGER:[['','','','','','','','','']]),
    mkSheet('候选准入 5 条',D.LINES_HEAD,D.LINES),
    mkSheet('检索排班与手动清单',['频率 / 来源','时间 / 怎么查','动作','边界'],D.SCHED.slice(1).map(function(r){ return [r[0],r[1],r[2],r[3]]; })),
    mkSheet('防卡死（12 个场景）',D.DEAD_HEAD,D.DEAD),
    mkSheet('执行规则（10 条）',D.RULE_HEAD,D.RULES),
    mkSheet('口径与说明',['说明'],D.NOTES.map(function(n){ return [n]; }))
  ];
}

/* ---------- 看板（主项目上的月表） ---------- */
function boardSheet(){
  var y=+String(D.START).slice(0,4), m=+String(D.START).split('-')[1];
  var rows=[];
  for(var d=1; d<=31; d++){ rows.push([dstr(y,m,d)].concat(TYPES.map(function(){ return ''; })).concat([''])); }
  var st=mkSheet('每日看板（日期 × 类型收入）',TCOL,rows);
  st.state={board:true};
  return st;
}
function sumCol(c){
  var s=0;
  c.rows.forEach(function(r){ var n=parseFloat(String(r.c[c.cols[0].id]||'').replace(/[^\d.\-]/g,'')); if(!isNaN(n)) s+=n; });
  return Math.round(s*100)/100;
}

/* ---------- 今日类型收入（读看板） ---------- */
App.decPlan=App.decPlan||{};
App.decPlan.monthly=function(ref){
  ref=ref||curDay();
  var p=byId(UID_PARENT); if(!p) return null;
  var t=p.tree; if(!t||!t.items||!t.items.length) return null;
  var node=null;
  (t.items||[]).forEach(function(x){ if(!node&&x.uid===TREE_UID) node=x; });
  if(!node) return null;
  var m=String(node.d||'').trim()||String(ref).slice(0,7);
  if(String(m).slice(0,7)!==String(ref).slice(0,7)&&ref.length>=10) return null;
  var hit=null;
  App.sheets.of(p).forEach(function(st){ if(!hit&&st.uid===node.st) hit=st; });
  if(!hit) return null;
  var target=String(ref).slice(0,10);
  var row=null;
  hit.rows.forEach(function(r){
    var v=String(r.c[hit.cols[0].id]||'').trim();
    if(!row&&(v===target||v.slice(5)===target.slice(5))) row=r;
  });
  if(!row) return null;
  var vals={};
  TYPES.forEach(function(k,i){ vals[k]=parseFloat(row.c[hit.cols[i+1].id]||'')||0; });
  var sum=0, parts=[];
  TYPES.forEach(function(k){
    if(vals[k]>0){ sum+=vals[k]; parts.push(TL[k]+' '+vals[k]); }
  });
  return {m:m,label:'按类型今日收入',date:target,sum:Math.round(sum*100)/100,parts:parts.join(' + ')||'还没有数字'};
};
App.decPlan.inject=function(h,p){
  if(!h||!p||p.kind!==KIND) return h;
  if(h.indexOf('data-dv="decincome"')>=0||h.indexOf('dv-dec')>=0) return h;
  var block='';
  if(p.uid===UID_PARENT){
    var info=App.decPlan.monthly(curDay());
    block='<div class="dv-block dv-dec"><h4>按类型今日收入</h4>'
      +(info
        ? '<div class="kv"><span>'+U().esc(info.date)+'</span><b>'+U().esc(info.sum+' 元')+'</b></div><div class="muted">'+U().esc(info.parts)+'</div>'
        : '<div class="muted">今天还没有数：在下方「每日看板」里填今天的收入（行=日期，列=类型）。</div>')
      +'<div class="muted" style="opacity:.7">口径来自下方「12 月每日看板」表格；改了表之后重新进入这一页会刷新。</div></div>';
  }else if(p.parent===UID_PARENT&&p.kindKey){
    var names=[];
    App.sheets.of(p).forEach(function(st){ names.push(st.t+'（'+st.rows.length+' 行）'); });
    block='<div class="dv-block dv-dec"><h4>本项目的表</h4><div class="muted">'+U().esc(names.join(' · '))+'</div>'
      +'<div class="muted" style="opacity:.7">表格在下方「表格」区直接改，改完自动保存。</div></div>';
  }else{
    return h;
  }
  var re=/(<div class="dv-block">\s*<h4>当前<\/h4>[\s\S]*?<\/div>)/;
  if(re.test(h)) return h.replace(re,'$1'+block);
  var i=h.indexOf('<h4>当前</h4>');
  if(i>=0){
    var j=h.indexOf('</div>',i);
    if(j>=0) return h.slice(0,j+6)+block+h.slice(j+6);
  }
  return h.replace('<section class="detailview">','<section class="detailview">'+block);
};

/* ---------- 导入入口 ---------- */
App.decPlan.import=function(){
  var db=App.db;
  var existed=!!byId(UID_PARENT);
  var parent=ensureParent();

  /* 6 个类型子项目 */
  DEFS.forEach(function(DEF){
    var p=ensureChild(parent,DEF.key,DEF);
    var stages=DEF.stages||[];
    p.acts=stages.map(function(s){ return {t:s.t,done:false}; });
    DEF.sheets.forEach(function(x){ setSheet(p,mkSheet(x[0],x[1],x[2])); });
  });

  /* 明细子项目 */
  var det=ensureChild(parent,'00',{
    name:'⑦ 明细：31 天计划 / 槽位 / 找项目 / 防卡死',
    why:'所有原始表都放这里：逐日计划、槽位、渠道、收入模型、找项目、防卡死',
    entry:'先看「31 天逐日计划」，找今天的行',
    next:'每天 1 次：看今天的行，做完勾「实际完成」',
    done:'12/31 时逐日表全部有实际完成记录',
    stages:[{t:'每天看逐日计划'},{t:'每周日周复盘'},{t:'12/31 月结'}]
  });
  detailsSheets().forEach(function(x){ setSheet(det, mkSheet(x.t,x.head||[],x.rows||[])); });

  /* 主项目：月看板挂到流程树 = 今天页详情直接显示；6 个子项目 + 明细挂成阶段 */
  var board=findSheet(parent,'st_dec_board');
  if(!board){ board=boardSheet(); setSheet(parent,board); }
  var node=null;
  (parent.tree.items||[]).forEach(function(x){ if(!node&&x.uid===TREE_UID) node=x; });
  var ym=String(D.START).slice(0,7);
  if(!node){ node={uid:TREE_UID,t:'12 月每日看板',d:ym,cur:0,items:[]}; parent.tree.items.unshift(node); }
  node.st=board.uid; node.t='12 月每日看板'; node.d=ym; node.items=[]; node.cur=0;

  [det].concat(DEFS.map(function(x){ return childOf(x.key); })).forEach(function(x){
    if(!x) return;
    var has=parent.tree.items.some(function(n){ return n.uid===x.uid; });
    if(!has) parent.tree.items.push({uid:x.uid,t:x.name,d:TL[x.kindKey]||'明细',cur:0,items:[]});
  });

  if(!db.current) db.current=parent.uid;
  App.saveNow();
  return {parent:parent,existed:existed,kids:DEFS.length+1};
};

/* ---------- 页面动作 ---------- */
App.action('dec.import', function(){
  App.modal.open({
    title:'导入示例：副业启动月度计划',
    saveText:'导入项目',
    body:'<p class="muted">导入 1 个主项目 ＋ 6 个类型子项目 ＋ 1 个明细项目，共 '+
      (1+DEFS.length+1)+' 个，全部挂在「'+U().esc(D.TITLE)+'」下。</p>'
      +'<p class="muted">· 主项目上有一张 <b>每日看板</b>（日期 × 类型收入），填数字自动汇总；</p>'
      +'<p class="muted">· 每个子项目里是 3 张表：目标与过门 / 渠道槽位 / 防坑要点；</p>'
      +'<p class="muted">· 明细项目里是 31 天逐日计划、21 格槽位总表、收入模型、找项目、防卡死。</p>'
      +'<p class="muted">数据来自 data/dec_plan.js；重复导入会按 uid 就地更新，不会重复建。</p>',
    onSave:function(){
      try{
        var r=App.decPlan.import();
        U().toast(r.existed?'已更新：'+D.TITLE:'已导入：'+D.TITLE);
        App.go('projects');
        setTimeout(function(){ App.render(); },30);
      }catch(e){
        alert('导入失败：'+(e&&e.message||e));
        return false;
      }
    }
  });
});

/* 一键上架：从明细/任何页直接到 31 天计划 */
App.action('dec.open-detail', function(){
  var p=childOf('00'); if(!p){ U().toast('先导入示例项目'); return; }
  App.action('proj.sheets')({id:p.uid});
});

})();
