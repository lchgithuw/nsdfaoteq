// 从导图原子中生成「能力工程」项目库
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.join(__dirname,'..','data')+path.sep;
const W={};const ctx=vm.createContext({window:W});
['atoms.js','taxonomy.js'].forEach(f=>vm.runInContext(fs.readFileSync(dir+f,'utf8'),ctx));
const SRC=W.MMAP_SOURCES, ATOMS=W.MMAP_ATOMS;
const byM={}; SRC.forEach(s=>byM[s.m]=s);

// 每张图建树
const trees={}, stacks={};
for(const a of ATOMS){
  if(!stacks[a.m]){ stacks[a.m]=[{t:byM[a.m].t,d:0,children:[]}]; }
  const st=stacks[a.m], p=st[a.d-1]; if(!p) continue;
  const n={t:a.t,d:a.d,children:[]}; p.children.push(n); st[a.d]=n; st.length=a.d+1;
}
Object.keys(stacks).forEach(m=>trees[m]=stacks[m][0]);

const SPEC=[
 // cat, name, map, branch
 ['身体','大水理论：用白水替换含糖饮料','M176','一、大水'],
 ['身体','大睡理论：先睡够再谈状态','M176','二、大睡'],
 ['身体','提肛：盆底肌日常训练','M176','三、提肛'],
 ['身体','薄肌：清爽线条而非大块头','M176','四、薄肌'],
 ['身体','8 周居家徒手薄肌项目','M053'],
 ['身体','非惯用手训练','M026'],
 ['身体','两秒收尾：小事不归位会累积成事故','M029'],
 ['身体','早餐结构化：用搭配换持久精力','M038'],
 ['身体','摆脱手机沉迷，夺回专注力','M178'],
 ['身体','尽早解决让你不舒服的小问题','M054'],

 ['心态','边界执行训练：不解释，直接兑现','M007'],
 ['心态','刺猬模式：不好惹但不给把柄','M166'],
 ['心态','停止自证：谁指控谁举证','M033'],
 ['心态','用一次真实胜利重建自信','M020'],
 ['心态','角色扮演：可随时切换的自我','M232'],
 ['心态','情绪侦探：接纳信号、看见需求','M130'],
 ['心态','社会勇气训练：从社恐到行动自由','M060'],
 ['心态','事前勇气：别在行动前先被吓退','M237'],
 ['心态','带着紧张上场','M028'],

 ['沟通','三招接话不冷场','M057'],
 ['沟通','表达力训练：从脑中空白到即兴清晰','M094'],
 ['沟通','吐字与气息：声音小怎么改','M085'],
 ['沟通','短期快速提高表达力','M220'],
 ['沟通','正确安慰人：先接住再解决','M115'],
 ['沟通','想要什么直接说：勇敢 30 秒','M226'],
 ['沟通','送礼技巧：降低对方压力','M032'],
 ['沟通','人情闭环与工作留痕','M124'],
 ['沟通','应对职场老油条','M235'],

 ['职业','求职：简历与面试','M072'],
 ['职业','正确跳槽顺序','M017'],
 ['职业','职场 12 条心法：别畏畏缩缩','M050'],
 ['职业','提高实习含金量','M206'],
 ['职业','训练大脑处理信息：输入→加工→输出','M211'],
 ['职业','销售冠军的两个技能','M121'],
 ['职业','拜访客户时克服紧张','M230'],
 ['职业','转行：用可迁移能力换赛道','M073'],

 ['商业','个人事业变现闭环','M027'],
 ['商业','低成本副业：选择与升级路线','M202'],
 ['商业','自媒体语言表达逻辑','M240'],
 ['商业','自媒体定位：高需求人群','M243'],
 ['商业','小资本创业：先找订单再搭组织','M022'],
 ['商业','一年 36 个十天：短周期推进','M030'],
 ['商业','从短剧项目到可规模化组织','M236'],
 ['商业','50 万存款：从生存压力到长期成长','M233'],
 ['商业','学会借力','M042'],

 ['学习','QBS 法：把书转成可调用的 AI 技能','M082'],
 ['学习','快速调研法 2.0','M127'],
 ['学习','导图使用法：从资料到下意识能力','M001'],
 ['学习','关键 20%：把注意力砸在真正让你会的部分','M010'],
 ['学习','救救脑子：专注力与记忆力训练','M014'],
 ['学习','AI 时代：什么不能当终身护城河','M219'],

 ['关系','潘驴邓小闲 · 邓：赚钱与经济能力','M052','优先级 1'],
 ['关系','潘驴邓小闲 · 潘：外貌、体态与呈现','M052','优先级 2'],
 ['关系','潘驴邓小闲 · 驴：性健康、体能与亲密沟通','M052','优先级 3'],
 ['关系','潘驴邓小闲 · 小：情绪价值与成熟沟通','M052','优先级 4'],
 ['关系','潘驴邓小闲 · 闲：可支配时间与陪伴','M052','优先级 5'],
 ['关系','11 个高杠杆生活动作','M215'],
 ['关系','人生三件事','M106'],
 ['关系','12 个长期动作：更稳的人生系统','M059'],
 ['关系','减少同时执行的项目','M061'],
 ['关系','小决定如何打开人生支线','M234'],
 ['关系','低成本爱好：夺回身体、空间与自我','M018'],

 /* ---- 第二批：补漏 ---- */
 ['身体','男性形象管理：必须长期规划的技能','M069'],
 ['身体','精力管理：不把身体、精力和时间当耗材','M129'],
 ['心态','先做再说：在小事里训练','M149'],
 ['心态','高阶 ADHD：主线不变，狂清支线','M099'],
 ['心态','反脆弱：不预测运气，配置运气','M222'],
 ['心态','崇拜自己：记录每一次成功','M191'],
 ['沟通','薪资回答：用事实撑住边界','M168'],
 ['沟通','初入社会：姿态、拒绝与边界训练','M091'],
 ['沟通','21 条社会避坑：识人、边界、克制表达','M162'],
 ['职业','招聘软件求职核心方法','M071'],
 ['职业','跳槽时机：成果闭环、能力升级、成长见顶','M203'],
 ['职业','与领导相处','M143'],
 ['职业','实习转正：放下讨好，把机会当训练场','M146'],
 ['职业','普通本科毕业生的工作开路','M228'],
 ['商业','电商起步：月入 2000 的视频方案','M126'],
 ['商业','内容—商业—资产系统（裸辞复盘）','M136'],
 ['商业','把能力变现：十天赚近 4 万','M040'],
 ['学习','元认知：思考自己的思考','M063'],
 ['学习','录像复盘闭环：把自己和项目录下来','M165'],
 ['学习','模仿强者、拆解决策、组合创新','M103']
];

function find(node, pred){ if(pred(node)) return node; for(const c of node.children){ const r=find(c,pred); if(r) return r; } return null; }
function clip(s,n){ s=String(s||'').replace(/\s+/g,' ').trim(); return s.length>n?s.slice(0,n)+'…':s; }

const out=[]; const miss=[];
SPEC.forEach((sp,i)=>{
  const [cat,name,map,branch]=sp;
  const root=trees[map]; const s=byM[map];
  if(!root){ miss.push(name+' ← '+map); return; }
  let node=root;
  if(branch){ node=find(root,n=>n.d===1&&n.t.startsWith(branch)); if(!node){ miss.push(name+' ← '+map+'/'+branch); return; } }
  const kids=node.children||[];
  if(!kids.length && !branch){ miss.push(name+' (空图)'); return; }
  const flat=[]; kids.forEach(k=>k.children.forEach(c=>flat.push(c)));
  const stages=kids.slice(0,7).map(k=>({t:clip(k.t,42), d:clip(k.children.length?k.children[0].t:'',88)}));
  const acts=(flat.length?flat:kids).slice(0,8).map(t=>({t:clip(t.t,90), done:false}));
  const core=(kids.find(k=>/核心|一句话|本质/.test(k.t))||kids[0]||{});
  const why=clip((core.children&&core.children[0]?core.children[0].t:core.t)||'',110);
  const cycle=(name.match(/(\d+)\s*周/)||['','长期'])[1];
  out.push({
    uid:'pa'+(i+1), cat, name,
    cycle:/\d+\s*周/.test(name)?cycle:'长期',
    status:'未开始', note:'', refs:[map], src:s?clip(s.t,60):'',
    why:why, stages, acts, minds:[]
  });
});

const js='window.AUTO_PROJECTS='+JSON.stringify(out,null,1)+';\n';
fs.writeFileSync(dir+'projects_auto.js',js);
console.log('生成项目',out.length,'个；跳过',miss.length);
miss.forEach(m=>console.log('  跳过:',m));
const cats={}; out.forEach(p=>cats[p.cat]=(cats[p.cat]||0)+1);
console.log(cats);
console.log('每项 stages/acts 中位数:', Math.round(out.map(p=>p.stages.length).sort((a,b)=>a-b)[out.length>>1]), Math.round(out.map(p=>p.acts.length).sort((a,b)=>a-b)[out.length>>1]));
console.log('大小(KB):',(js.length/1024).toFixed(1));
