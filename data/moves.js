window.UNIVERSAL_MOVES = [
  // 说
  {uid:'mv01',name:'复述',kind:'move',mode:'说',if:'没听清、要买时间、对方说完沉默',then:'复述对方最后一个关键词，或问“你刚才说的是 X？”',refs:['M001']},
  {uid:'mv02',name:'澄清',kind:'move',mode:'说',if:'问题模糊、怕理解错',then:'“你说的是 A，还是 B？”',refs:['M001']},
  {uid:'mv03',name:'具体化',kind:'move',mode:'说',if:'回答太空、需要可信',then:'给时间、地点、人、数字、例子',refs:[]},
  {uid:'mv04',name:'承认',kind:'move',mode:'说',if:'对方有情绪、事实明显',then:'承认感受或事实，不认指控',refs:[]},
  {uid:'mv05',name:'转折',kind:'move',mode:'说',if:'被带偏、要拉回主线',then:'“但真正重要的是……”',refs:[]},
  {uid:'mv06',name:'收束',kind:'move',mode:'说',if:'说多了、该结束',then:'一句话总结，给下一步',refs:[]},
  {uid:'mv07',name:'暂停',kind:'move',mode:'说',if:'词穷、需要想',then:'“我想一下 / 我举个例子 / 让我停两秒”',refs:['M001']},
  {uid:'mv08',name:'修复',kind:'move',mode:'说',if:'说错词、说重了',then:'“准确说，不是 X，是 Y”',refs:[]},
  // 做
  {uid:'do01',name:'启动',kind:'move',mode:'做',if:'还没开始',then:'打开文件/工具，写下第一行',refs:[]},
  {uid:'do02',name:'拆小',kind:'move',mode:'做',if:'任务太大',then:'拆成“一个 2 分钟能完成的动作”',refs:[]},
  {uid:'do03',name:'推进',kind:'move',mode:'做',if:'已在做',then:'只做当前一个动作，别的先不管',refs:[]},
  {uid:'do04',name:'检查',kind:'move',mode:'做',if:'快做完',then:'对照完成标准，看差什么',refs:[]},
  {uid:'do05',name:'收尾',kind:'move',mode:'做',if:'做完了',then:'记录/归档/交付，清空下一步',refs:[]},
  {uid:'do06',name:'恢复',kind:'move',mode:'做',if:'被打断',then:'记下一步，回来接着做',refs:[]},
  // 想
  {uid:'th01',name:'定义',kind:'move',mode:'想',if:'问题不清楚',then:'把问题写成一句话',refs:[]},
  {uid:'th02',name:'拆变量',kind:'move',mode:'想',if:'问题复杂',then:'列出关键因素',refs:[]},
  {uid:'th03',name:'列选项',kind:'move',mode:'想',if:'没得选',then:'写出至少 3 个选项',refs:[]},
  {uid:'th04',name:'找反例',kind:'move',mode:'想',if:'想法太顺',then:'问：什么情况下它不成立？',refs:[]},
  {uid:'th05',name:'设判据',kind:'move',mode:'想',if:'要比较',then:'定 2–3 个判断标准',refs:[]},
  {uid:'th06',name:'比较',kind:'move',mode:'想',if:'选项多',then:'按代价/收益/可逆性比',refs:[]},
  {uid:'th07',name:'选择',kind:'move',mode:'想',if:'分析够了',then:'选一个，设验证期限',refs:[]},
  {uid:'th08',name:'验证',kind:'move',mode:'想',if:'不确定',then:'做一个最小测试',refs:[]},
  // 发散
  {uid:'dv01',name:'换视角',kind:'move',mode:'发散',if:'思路卡住',then:'换成对方/外行/十年后的视角',refs:[]},
  {uid:'dv02',name:'类比',kind:'move',mode:'发散',if:'没有参照',then:'“这像什么？”找一个类比',refs:[]},
  {uid:'dv03',name:'组合',kind:'move',mode:'发散',if:'东西都旧',then:'把两个不相干的拼一起',refs:[]},
  {uid:'dv04',name:'反转',kind:'move',mode:'发散',if:'一直往一个方向想',then:'反过来：如果完全相反会怎样',refs:[]},
  {uid:'dv05',name:'极端化',kind:'move',mode:'发散',if:'要突破',then:'放大 10 倍，或缩到 0',refs:[]},
  {uid:'dv06',name:'随机输入',kind:'move',mode:'发散',if:'想不出',then:'随便拿一个词，硬连到问题上',refs:[]},
  // 应变
  {uid:'em01',name:'停',kind:'move',mode:'应变',if:'突发、情绪上头',then:'先停 10 秒，不立刻反应',refs:[]},
  {uid:'em02',name:'分级',kind:'move',mode:'应变',if:'事情来了',then:'安全 > 身体 > 关系 > 项目',refs:[]},
  {uid:'em03',name:'保安全',kind:'move',mode:'应变',if:'有危险',then:'离开/求助/报警，不争辩',refs:[]},
  {uid:'em04',name:'求助',kind:'move',mode:'应变',if:'判断不了',then:'问一个可靠的人',refs:[]},
  {uid:'em05',name:'记录',kind:'move',mode:'应变',if:'怕忘',then:'写一句事实，不写解释',refs:[]},
  {uid:'em06',name:'切换',kind:'move',mode:'应变',if:'场景变了',then:'保存现场，换到当前模式',refs:[]},
  {uid:'em07',name:'恢复',kind:'move',mode:'应变',if:'被打断后',then:'回到下一步，不补欠账',refs:[]}
];
