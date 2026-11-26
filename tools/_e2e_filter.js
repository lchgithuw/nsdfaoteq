/* 临时 E2E：验证筛选面板（勾选式）。跑完即删。 */
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 9341;
const FILE = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      let b = ''; r.on('data', d => b += d); r.on('end', () => res(JSON.parse(b)));
    }).on('error', rej);
  });
}
let WS, ID = 0, WAIT = new Map();
function send(method, params) {
  return new Promise((res, rej) => {
    const id = ++ID;
    WAIT.set(id, { res, rej });
    WS.send(JSON.stringify({ id, method, params: params || {} }));
    setTimeout(() => { if (WAIT.has(id)) { WAIT.delete(id); rej(new Error('timeout ' + method)); } }, 20000);
  });
}
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('JS: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || JSON.stringify(r.exceptionDetails)));
  return r.result.value;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const WebSocket = require('ws');
  const list = await get('/json/list');
  const page = list.find(t => t.type === 'page');
  WS = new WebSocket(page.webSocketDebuggerUrl);
  WS.on('message', m => {
    const d = JSON.parse(m);
    if (d.id && WAIT.has(d.id)) { const w = WAIT.get(d.id); WAIT.delete(d.id); d.error ? w.rej(new Error(JSON.stringify(d.error))) : w.res(d.result); }
  });
  await new Promise(r => WS.on('open', r));
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: FILE });
  await sleep(1500);

  const ok = [];
  const bad = [];
  const t = (name, cond, extra) => (cond ? ok : bad).push(name + (extra ? ' :: ' + extra : ''));

  // 造一个带表格的项目并打开表格弹层
  const setup = await ev(`(function(){
    var A=window.App;
    var p=A.db.projects.filter(function(x){return !x.archived;})[0];
    p.sheets=[];
    var st=A.sheets.blank(1);
    st.t='渠道表';
    st.cols[0].n='渠道'; st.cols[1].n='状态'; st.cols[2].n='预算';
    var v=[['抖音','待拍','500'],['小红书','已发','300'],['B站','待拍','700'],['知乎','已发','200']];
    st.rows.forEach(function(r,i){ r.c[st.cols[0].id]=v[i][0]; r.c[st.cols[1].id]=v[i][1]; r.c[st.cols[2].id]=v[i][2]; });
    A.sheets.of(p);
    A.saveNow();
    location.hash='#projects';
    A.state.projTab='all';
    A.render();
    return p.uid+'|'+st.uid+'|'+st.cols[0].id+'|'+st.cols[1].id;
  })()`);
  const [PID, SID, C0, C1] = setup.split('|');
  console.log('IDs', PID, SID, C0, C1);
  await sleep(500);
  let modal = 'no target';
  for (let k = 0; k < 6; k++) {
    modal = await ev(`(function(){
      location.hash='#projects'; App.state.projTab='all'; App.render();
      if(document.querySelector('#mtitle')) document.getElementById('mclose').click();
      var b=document.querySelector('[data-act="proj.sheets"][data-id="${PID}"]');
      if(!b) return 'no sheets button';
      b.click();
      return 'clicked';
    })()`);
    await sleep(400);
    const has = await ev(`!!document.querySelector('.st-body[data-sheet="${SID}"]')`);
    if (has) break;
    modal = 'body not found';
  }
  t('表格弹层打开', modal === 'clicked' && await ev(`!!document.querySelector('.st-body[data-sheet="${SID}"]')`) === true, modal);

  const open = await ev(`(function(){
    var b=document.querySelector('.st-body[data-sheet="${SID}"] [data-act="sheet.fpop"]');
    if(!b) return 'no ▾ button';
    b.click();
    var host=document.querySelector('.st-body[data-sheet="${SID}"] #stFHost');
    return host? (host.innerHTML?'open':'empty') : 'no host';
  })()`);
  await sleep(300);
  t('面板能打开', open === 'open', open);
  if (open !== 'open') {
    console.log('DEBUG', JSON.stringify(await ev(`(function(){
      var m=document.querySelector('#mtitle');
      var bodies=[].slice.call(document.querySelectorAll('[data-sheet]')).map(function(b){return b.getAttribute('data-sheet');});
      var btn=document.querySelector('[data-act="proj.sheets"]');
      return {modal:m?m.textContent:'NO MODAL', bodies:bodies, btnId:btn?btn.getAttribute('data-id'):'none'};
    })()`)));
    WS.close(); process.exit(3);
  }

  const info = await ev(`(function(){
    var p=document.querySelector('.st-fpanel'); if(!p) return null;
    var rows=[].map.call(p.querySelectorAll('.st-fp-row'),function(r){return r.querySelector('span').textContent+(r.querySelector('input').checked?'✔':'');});
    return {title:p.querySelector('.st-fp-h b').textContent, tip:p.querySelector('.st-fp-tip').textContent,
      cnt:p.querySelector('.st-fp-cnt').textContent.trim(), rows:rows,
      hasOn:!!document.getElementById('stFOn'),
      btns:[].map.call(p.querySelectorAll('.st-fp-f button'),function(b){return b.textContent.trim();}),
      box:(function(){var r=p.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top),left:Math.round(r.left)};})()};
  })()`);
  t('标题写清列名', /副业名/.test(info.title), info.title);
  t('默认全部勾上', info.rows.every(r => /✔$/.test(r)), info.rows.join(','));
  t('已删除「启用筛选」开关', info.hasOn === false);
  t('按钮为 全选/全不选/全部显示', info.btns.join('/') === '全选/全不选/全部显示', info.btns.join('/'));
  t('计数 4/4', /4\s*\/\s*4/.test(info.cnt), info.cnt);
  t('面板高度足够(>240)', info.box.h > 240, JSON.stringify(info.box));

  // 取消勾选「待拍」→ 表格只剩 2 行（已发）
  const after = await ev(`(function(){
    var p=document.querySelector('.st-fpanel');
    var rows=[].slice.call(p.querySelectorAll('.st-fp-row'));
    var target=rows.filter(function(r){return r.querySelector('span').textContent==='待拍';})[0];
    target.querySelector('input').click();
    return null;
  })()`);
  await sleep(400);
  const r2 = await ev(`(function(){
    var body=document.querySelector('.st-body[data-sheet]');
    var tr=[].slice.call(body.querySelectorAll('tbody tr'));
    var cnt=body.querySelector('.st-count')?body.querySelector('.st-count').textContent.trim():'';
    var panel=document.querySelector('.st-fpanel');
    var first=panel?[].slice.call(panel.querySelectorAll('.st-fp-row')).map(function(r){return r.querySelector('span').textContent+(r.querySelector('input').checked?'✔':'');}):null;
    var badge=document.querySelector('.st-fbtn.on')?true:false;
    return {rows:tr.length, cnt:cnt, panelStillOpen:!!panel, checked:first, badge:badge};
  })()`);
  t('取消勾选后只剩 2 行', r2.rows === 2, 'rows=' + r2.rows + ' cnt=' + r2.cnt);
  t('计数显示 2 / 4', /2\s*\/\s*4/.test(r2.cnt), r2.cnt);
  t('重绘后面板仍开着', r2.panelStillOpen === true);
  t('勾选状态已更新', r2.checked && r2.checked.indexOf('待拍') < 0 && r2.checked.filter(x => /✔$/.test(x)).length === 1, (r2.checked || []).join(','));
  t('列头 ▾ 高亮', r2.badge === true);

  // 再勾回来 → 全部显示
  await ev(`(function(){
    var rows=[].slice.call(document.querySelectorAll('.st-fpanel .st-fp-row'));
    var tt=rows.filter(function(r){return r.querySelector('span').textContent==='待拍';})[0];
    tt.querySelector('input').click();
  })()`);
  await sleep(400);
  const r3 = await ev(`(function(){
    var body=document.querySelector('.st-body[data-sheet]');
    return {rows:body.querySelectorAll('tbody tr').length,
      badge:!!document.querySelector('.st-fbtn.on'),
      cnt:body.querySelector('.st-count')?body.querySelector('.st-count').textContent.trim():''};
  })()`);
  t('全部勾回 = 4 行', r3.rows === 4, 'rows=' + r3.rows + ' cnt=' + r3.cnt);
  t('▾ 不再高亮', r3.badge === false);

  // 关键词筛选
  await ev(`(function(){
    var q=document.getElementById('stFQ'); q.value='B站';
    q.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  await sleep(400);
  const r4 = await ev(`(function(){
    var body=document.querySelector('.st-body[data-sheet]');
    return {rows:body.querySelectorAll('tbody tr').length, cnt:body.querySelector('.st-count')?body.querySelector('.st-count').textContent.trim():''};
  })()`);
  t('关键词只剩 1 行', r4.rows === 1, 'rows=' + r4.rows + ' cnt=' + r4.cnt);

  // 全部显示按钮
  await ev(`(function(){ document.querySelector('.st-fp-f button.primary').click(); })()`);
  await sleep(400);
  const r5 = await ev(`(function(){
    var body=document.querySelector('.st-body[data-sheet]');
    return {rows:body.querySelectorAll('tbody tr').length, panel:!!document.querySelector('.st-fpanel')};
  })()`);
  t('「全部显示」恢复 4 行且关闭面板', r5.rows === 4 && !r5.panel, 'rows=' + r5.rows + ' panel=' + r5.panel);

  // 截图
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync(path.join(__dirname, '_e2e_filter.png'), Buffer.from(shot.data, 'base64'));

  console.log('OK   : ' + ok.length);
  ok.forEach(x => console.log('  ✓ ' + x));
  if (bad.length) { console.log('FAIL : ' + bad.length); bad.forEach(x => console.log('  ✗ ' + x)); }
  WS.close();
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('E2E ERROR: ' + e.message); process.exit(2); });
