(function(){
'use strict';
var App = window.App;
var U = App.util;
var V = App.views.help = {};

function sec(title,rows){
  return '<section class="hsec"><h3>'+title+'</h3>'+rows.join('')+'</section>';
}
function row(k,v,cls){
  return '<div class="hrow'+(cls?' '+cls:'')+'"><span class="hk">'+k+'</span><span class="hv">'+v+'</span></div>';
}
V.render = function(){
  var db=App.db;
  var h='<div class="pagehead"><h2>怎么用</h2>'
    +'<button class="ghost" data-act="help.export">导出这份说明</button>'
    +'<button class="ghost" data-act="help.print">打印</button>'
    +'</div>';

  h+=sec('一句话',[
    row('调度器','每个时刻只回答一件事：现在做哪一步、做完去哪、被打断怎么办。'),
    row('谁做决定','规则和数据由工具给，最后的判断由你做。'),
  ]);

  h+=sec('我在哪：五层阶梯',[
    row('项目','这件事本身，例如「接受采访」。'),
    row('阶段','这一场分几段，例如「开场 / 第 2 问 / 收尾」。'),
    row('段落','这一段讲什么，例如「我当时在干什么」。'),
    row('句子','这一句什么功能，例如「给状态」。'),
    row('槽','这一句里填什么，例如「在做什么 / 缺什么」。'),
    row('层数不限','每一支可以深可浅；叶子节点也能直接推进。'),
  ]);

  h+=sec('下一步怎么走（树自动）',[
    row('下一步','同层下一个槽 → 槽用完进下一个句子 → 句子用完进下一个段落 → 段落用完进下一个阶段。'),
    row('上一步','原路退回，随时可以反悔。'),
    row('做完之后','今日页同时显示：下一个槽 / 下一个句子 / 下一个段落，没有的写「无」。'),
  ]);

  h+=sec('调度规则（优先级）',[
    row('优先级','安全 > 身体 > 关系 > 项目。高优先级可以抢占低优先级。'),
    row('被打断','先保存现场，再决定；回来接着做，不补欠账。'),
    row('生活时间','合法状态，有软预算，不产生下一步、不欠账。'),
    row('2 分钟入口','任何项目都必须有一个 ≤2 分钟、零准备的动作。'),
  ],'');

  h+=sec('被更紧急的事打断：切还是留',[
    row('三问','① 不做会不可逆吗？② 有时间窗吗？③ 能 5 分钟处理完吗？'),
    row('切','三问有两个「是」→ 切，并且先保存现场。'),
    row('留','否则 → 记进收件箱，不切。'),
    row('在哪做','今日页 →「被更紧急的打断」；切走后顶部出现「暂停中」条，点它回来。'),
  ]);

  h+=sec('卡住了怎么办（四类）',[
    row('起不来','只做 2 分钟入口动作。'),
    row('怕做砸','允许垃圾初稿，完成标准降为「存在」。'),
    row('不想做','回项目的 why；改掉或归档。'),
    row('没电','切生活模式；恢复是正确动作，不是拖延。'),
    row('在哪做','今日页 →「卡住了？」：3 张固定应急卡 + 你的场景卡 + 2 个快捷动作。'),
  ]);

  h+=sec('库里有三样东西',[
    row('心态','一件事对我意味着什么、要不要做。'),
    row('思维','有哪些选项、怎么选。'),
    row('场景卡','触发 → 第一动作 → 不做什么 → 收尾；可绑定某个项目。'),
    row('原子动作','最小动作单位，按「说/做/想/发散/应变」分。'),
    row('规则','库只搜索和引用，不做每日浏览；新场景 = 加一张卡，不改架构。'),
  ]);

  h+=sec('项目特有 vs 全局',[
    row('系统应急卡','3 张，固定不可删：安全威胁 / 被冒犯 / 身体报警。'),
    row('全局卡','所有项目都能用；库 → 场景里「只对这个项目生效」留空。'),
    row('项目卡','只在某个项目里出现；库 → 场景 → 新增 → 选项目。'),
    row('查看','卡住了？里只显示：系统 3 张 + 全局 + 当前项目的卡。'),
  ]);

  h+=sec('一天怎么用',[
    row('早上 2 分钟','打开今日页，看阶梯和「这一段主意」，按「开始做 · 2 分钟」。'),
    row('白天','只做当前一步；卡住点「卡住了？」；想到别的点「记一件」。'),
    row('晚上 30 秒','勾完「今天 3 件」；想记就写一行日记。'),
    row('周日 30 分钟','复盘页：删一个、改一条、定一个。'),
  ]);

  h+=sec('脱离工具',[
    row('今日卡','今日页 →「导出今日卡」：路径 + 下一步 + 3 件 + 随身 5 条，可复制/打印。'),
    row('随身 5 条','① 我在哪、下一步、卡在哪 ② 只做 2 分钟入口 ③ 生活合法 ④ 卡住选一类 ⑤ 被打断就记。'),
  ]);

  h+=sec('数据',[
    row('存在哪','浏览器 localStorage，key = '+App.LS+'。'),
    row('备份','数据页 → 导出 JSON；换机器再导入。'),
    row('示例','数据页 →「导入示例：接受采访」可看完整 5 层结构。'),
    row('数据量','项目 '+db.projects.length+' · 心态 '+db.mindsets.length+' · 思维 '+db.models.length+' · 场景卡 '+db.methods.filter(function(x){return x.kind==='scene';}).length+' · 原子动作 '+db.methods.filter(function(x){return x.kind==='move';}).length),
  ]);

  return h;
};

App.action('help.print', function(){ try{ window.print(); }catch(e){} });
App.action('help.export', function(){
  var txt=U.$('view').innerText||'';
  try{ if(typeof navigator!=='undefined'&&navigator.clipboard) navigator.clipboard.writeText(txt); }catch(e){}
  U.toast('已复制说明');
});
})();
