window.UNIVERSAL_MOVES = [
  {uid:'mv01',name:'复述',kind:'move',cat:'通用动作',if:'没听清、要买时间、对方说完沉默',then:'复述对方最后一个关键词，或问“你刚才说的是 X？”',refs:['M001']},
  {uid:'mv02',name:'澄清',kind:'move',cat:'通用动作',if:'问题模糊、怕理解错',then:'澄清：“你说的是 A，还是 B？”',refs:['M001']},
  {uid:'mv03',name:'具体化',kind:'move',cat:'通用动作',if:'回答太空、需要可信',then:'具体化：给时间、地点、人、数字、例子',refs:[]},
  {uid:'mv04',name:'承认',kind:'move',cat:'通用动作',if:'对方有情绪、事实明显',then:'承认感受或事实，不认指控',refs:[]},
  {uid:'mv05',name:'转折',kind:'move',cat:'通用动作',if:'被带偏、要拉回主线',then:'转折：“但真正重要的是……”',refs:[]},
  {uid:'mv06',name:'收束',kind:'move',cat:'通用动作',if:'说多了、该结束',then:'收束：一句话总结，给下一步',refs:[]},
  {uid:'mv07',name:'暂停',kind:'move',cat:'通用动作',if:'词穷、需要想',then:'暂停：“我想一下 / 我举个例子 / 让我停两秒”',refs:['M001']},
  {uid:'mv08',name:'修复',kind:'move',cat:'通用动作',if:'说错词、说重了',then:'修复：“准确说，不是 X，是 Y”',refs:[]}
];
