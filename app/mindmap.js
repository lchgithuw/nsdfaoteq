(function(){
'use strict';
var App = window.App;
var U = App.util;

/* 横向树状思维导图（canvas）：滚轮缩放、拖拽平移、单节点收起展开、点击选中 */
App.mindmap = function(host, opts){
  if(!host) return null;
  opts=opts||{};
  var stage=document.createElement('div');
  stage.className='mm-stage';
  var canvas=document.createElement('canvas');
  var hint=document.createElement('div');
  hint.className='mm-hint';
  hint.textContent='滚轮缩放 · 拖拽平移';
  stage.appendChild(canvas);
  stage.appendChild(hint);
  host.innerHTML='';
  host.appendChild(stage);

  var ctx=canvas.getContext('2d');
  var DPR=Math.min(window.devicePixelRatio||1,2);
  var W=0,H=0,camera={x:0,y:0,z:1};
  var layout=[],edges=[],bounds=null;
  var collapsed={};
  // 节点文字展开状态：长文本默认折行夹到 3 行，点一下展开/收起。
  // 必须在 build() 首次调用之前就存在——size() 会读 wrapped[uid]。
  // 以前这行声明写在文件末尾，且中途被一段「文字缓存」代码用同名变量覆盖，
  // 结果 build 拿到 undefined 直接抛错，整张图画不出来（见提交说明）。
  var wrapped={};
  // 浏览模式下点中节点后浮出的小操作条：递归展开 / 递归收起这一支
  var selBar=document.createElement('div');
  selBar.className='mm-selbar';
  selBar.style.display='none';
  selBar.innerHTML='<button type="button" class="mm-selbtn" data-mm-sel="expand">递归展开子节点</button>'
    +'<button type="button" class="mm-selbtn" data-mm-sel="collapse">递归收起子节点</button>'
    +'<button type="button" class="mm-selx" data-mm-sel="close" title="取消选中（Esc）">×</button>';
  stage.appendChild(selBar);
  var selectedId=null;
  var currentId=opts.currentId||null;
  var drag=null;
  var root=opts.root;

  function kids(n){ return (n&&n.items)||[]; }
  // 节点键：优先 uid。老数据或手工导入的节点可能没有 uid，
  // 第一版布局崩溃（Cannot read properties of undefined）就是这里没兜住。走键函数后不再依赖字段名。
  var seq=0;
  function uidOf(n){
    if(!n.uid||typeof n.uid!=='string'||!n.uid) n.uid='mn_a'+Date.now().toString(36)+(seq++).toString(36);
    return n.uid;
  }
  function ensureUids(){
    var seen={};
    (function w(n){
      if(!n||typeof n!=='object') return;
      if(!n.items||!Array.isArray(n.items)) n.items=[];
      var id=uidOf(n);
      if(seen[id]){ seq++; n.uid='mn_d'+Date.now().toString(36)+seq.toString(36); }  // 撞了就换一个
      seen[n.uid]=1;
      n.items.forEach(w);
    })(root);
  }
  function nodeText(n){ return n.t||'（空）'; }
  function nodeSub(n){ return n.d||''; }

  function size(n,depth){
    var title=nodeText(n);
    var sub=nodeSub(n);
    var fs=(depth===0?15:depth===1?13:12);
    var maxW=(depth===0?240:depth===1?280:300);
    // 长文本节点：给更宽的框，并按展开状态夹到 3 行
    var isLong=title.length>34;
    if(isLong&&depth>=2) maxW=520;
    ctx.font='600 '+fs+'px system-ui,"Microsoft YaHei",sans-serif';
    var lines=[], line='';
    for(var i=0;i<title.length;i++){
      var test=line+title[i];
      if(ctx.measureText(test).width>maxW-24){ lines.push(line); line=title[i]; }
      else line=test;
    }
    if(line) lines.push(line);
    var folded=false, totalLines=lines.length;
    if(isLong&&lines.length>3&&!wrapped[n.uid]){
      var rest=lines.slice(3).join('');
      lines=lines.slice(0,3); lines[2]=lines[2].slice(0,-1)+'…';
      folded=true;
    }
    var subLines=[];
    if(sub&&depth>=1){
      ctx.font='11px system-ui,"Microsoft YaHei",sans-serif';
      var sl='';
      for(var j=0;j<sub.length;j++){
        var t2=sl+sub[j];
        if(ctx.measureText(t2).width>maxW-24){ subLines.push(sl); sl=sub[j]; }
        else sl=t2;
      }
      if(sl) subLines.push(sl);
      if(subLines.length>2) subLines=subLines.slice(0,2);
    }
    var w=maxW;
    var titleH=lines.length*(fs+6);
    var subH=subLines.length? (subLines.length*15+4) : 0;
    var footH=folded?14:0;
    var h=subLines.length? (titleH+subH+16+footH) : Math.max(titleH+14+footH,34);
    return {w:w,h:h,fs:fs,lines:lines,sub:subLines,titleH:titleH,subH:subH,folded:folded,more:totalLines-3};
  }

  function build(){
    layout=[]; edges=[];
    if(!root) return;
    // 先补齐缺失的 uid：老数据/手工导入的节点可能没有 uid，
    // 而折叠状态是按 uid 存的，没有 uid 会让测量和布局对不上。
    ensureUids();
    var c={};
    function measure(n,d){
      var s=size(n,d);
      // 键统一走键函数，且用 c 而不是 cache（cache 是模块级画布量测缓存，不参与布局）
      var key=uidOf(n);
      if(collapsed[key]||!kids(n).length){ c[key]=Math.max(s.h,34); return c[key]; }
      var sum=0;
      kids(n).forEach(function(k,i){ sum+=measure(k,d+1)+(i?8:0); });
      c[key]=Math.max(s.h,sum);
      return c[key];
    }
    measure(root,0);
    var gap=8;
    function place(n,x,top,depth){
      var s=size(n,depth);
      var key=uidOf(n);
      var height=c[key];
      var y=top+height/2;
      var rec={n:n,x:x,y:y,w:s.w,h:s.h,fs:s.fs,lines:s.lines,sub:s.sub,depth:depth};
      layout.push(rec);
      if(collapsed[key]) return rec;
      var ks=kids(n);
      if(!ks.length) return rec;
      var total=0;
      ks.forEach(function(k,i){ total+=c[uidOf(k)]+(i?gap:0); });
      var cy=top+(height-total)/2;
      ks.forEach(function(k){
        var kw=size(k,depth+1).w;
        var cxx=x+(s.w+kw)/2+70;
        var cr=place(k,cxx,cy,depth+1);
        edges.push({a:rec,b:cr});
        cy+=c[uidOf(k)]+gap;
      });
      return rec;
    }
    place(root,0,0,0);
    bounds=layout.reduce(function(b,r){
      return {minX:Math.min(b.minX,r.x-r.w/2),maxX:Math.max(b.maxX,r.x+r.w/2),
              minY:Math.min(b.minY,r.y-r.h/2),maxY:Math.max(b.maxY,r.y+r.h/2)};
    },{minX:1e9,maxX:-1e9,minY:1e9,maxY:-1e9});
  }

  function resize(){
    var r=stage.getBoundingClientRect();
    W=r.width; H=r.height||420;
    canvas.width=Math.floor(W*DPR); canvas.height=Math.floor(H*DPR);
    canvas.style.width=W+'px'; canvas.style.height=H+'px';
    draw();
  }
  function w2s(x,y){ return {x:(x-camera.x)*camera.z+W/2, y:(y-camera.y)*camera.z+H/2}; }
  function s2w(x,y){ return {x:(x-W/2)/camera.z+camera.x, y:(y-H/2)/camera.z+camera.y}; }
  function roundRect(x,y,w,h,r){ ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h); }

  function draw(){
    if(!W||!H) return;
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.clearRect(0,0,W,H);
    ctx.save();
    ctx.translate(W/2,H/2);
    ctx.scale(camera.z,camera.z);
    ctx.translate(-camera.x,-camera.y);

    // edges
    ctx.lineWidth=1.4/camera.z;
    edges.forEach(function(e){
      var ax=e.a.x+e.a.w/2, ay=e.a.y;
      var bx=e.b.x-e.b.w/2, by=e.b.y;
      var mxc=(ax+bx)/2;
      ctx.strokeStyle='#2c3a4d';
      ctx.beginPath();
      ctx.moveTo(ax,ay);
      ctx.bezierCurveTo(mxc,ay,mxc,by,bx,by);
      ctx.stroke();
    });

    // nodes
    layout.forEach(function(r){
      var isSel=selectedId&&r.n.uid===selectedId;
      var isCur=currentId&&r.n.uid===currentId;
      var x=r.x-r.w/2, y=r.y-r.h/2;
      roundRect(x,y,r.w,r.h,7);
      if(r.depth===0){ ctx.fillStyle='#1b2431'; ctx.strokeStyle='#e9a23b'; }
      else if(isCur){ ctx.fillStyle='#12261a'; ctx.strokeStyle='#3ddc84'; }
      else { ctx.fillStyle='#141b24'; ctx.strokeStyle=isSel?'#7fb2ff':'#2a3542'; }
      ctx.lineWidth=(isCur||isSel?2:1.2)/camera.z;
      ctx.fill(); ctx.stroke();

      var padX=12;
      var titleBlockH=r.lines.length*(r.fs+6);
      var ty=(r.sub&&r.sub.length)
        ? y+8+r.fs
        : y+(r.h-titleBlockH)/2+r.fs;
      r.lines.forEach(function(line,i){
        ctx.font='600 '+r.fs+'px system-ui,"Microsoft YaHei",sans-serif';
        ctx.fillStyle=(r.depth===0||isCur)?'#ffffff':'#e6ebf2';
        ctx.fillText(line,x+padX,ty+i*(r.fs+6));
      });
      if(r.sub&&r.sub.length){
        // 副文本：字号更小、颜色更淡，不加分隔线
        var sy=ty+r.lines.length*(r.fs+6);
        r.sub.forEach(function(line,i){
          ctx.font='11px system-ui,"Microsoft YaHei",sans-serif';
          ctx.fillStyle='#5f6b7c';
          ctx.fillText(line,x+padX,sy+i*15);
        });
      }
      // 当前标记
      if(isCur){
        ctx.font='11px system-ui,sans-serif';
        ctx.fillStyle='#3ddc84';
        ctx.fillText('● 当前',x+padX,y+r.h-5);
      }
      // 长文字节点：夹到 3 行时提示还能展开
      if(r.folded){
        ctx.font='11px system-ui,sans-serif';
        ctx.fillStyle='#7fb2ff';
        ctx.fillText('▸ 点一下展开（还有 '+(r.more||0)+' 行）',x+padX,y+r.h-6);
      }
      // 收起指示
      if(kids(r.n).length&&r.depth>=0){
        var ex=x+r.w+6, ey=r.y;
        ctx.beginPath();
        // 半径用世界坐标（和节点框、连线一致），不再除以相机缩放，避免缩远后圆圈遮住文字
        ctx.arc(ex,ey,9,0,Math.PI*2);
        ctx.fillStyle=collapsed[r.n.uid]?'#37445a':'#233040';
        ctx.fill();
        ctx.strokeStyle='#4a5a70'; ctx.lineWidth=1/camera.z; ctx.stroke();
        ctx.font='11px sans-serif'; ctx.fillStyle='#c9d3e0'; ctx.textAlign='center';
        ctx.fillText(collapsed[r.n.uid]?'+':'−',ex,ey+3);
        ctx.textAlign='left';
      }
    });
    ctx.restore();
  }

  var AUTO_MAX_BOXES=160;  // 自动折叠阈值：再大的图默认只显示根下面一层
  var FIT_MIN_Z=0.4;       // 适应窗口时最小缩放：更小的字号在屏上已经看不清，改用滚动/逐层展开

  function autoFold(){
    // 节点很多的导图（几百上千节点的全景库）一上来把整棵树都「适应窗口」，
    // 会缩成一片看不清的字（看起来像空白）。这里默认只展开根下面一层，
    // 让用户点 + 逐层打开；每层几十个节点时一屏能看清。
    if(layout.length<=AUTO_MAX_BOXES) return false;
    if(opts.root) (function w(n,d){ if(!n) return; if(d>=1&&kids(n).length) collapsed[n.uid]=true; kids(n).forEach(function(k){ w(k,d+1); }); })(root,0);
    return true;
  }

  function fit(){
    if(!bounds) return;
    var bw=bounds.maxX-bounds.minX+120, bh=bounds.maxY-bounds.minY+120;
    var z=Math.min(W/bw,H/bh);
    camera.z=Math.max(FIT_MIN_Z,Math.min(1.4,z));
    camera.x=(bounds.minX+bounds.maxX)/2;
    camera.y=(bounds.minY+bounds.maxY)/2;
    draw();
  }

  function focusOn(uid){
    var r=layout.filter(function(x){ return x.n.uid===uid; })[0];
    if(!r) return false;
    // 先展开所有祖先
    (function reveal(n,path){
      if(!n) return false;
      if(n.uid===uid) return true;
      var ks=kids(n), found=false;
      for(var i=0;i<ks.length;i++){
        if(reveal(ks[i],path)){ found=true; break; }
      }
      if(found) delete collapsed[n.uid];
      return found;
    })(root);
    build();
    r=layout.filter(function(x){ return x.n.uid===uid; })[0];
    if(!r) return false;
    camera.x=r.x; camera.y=r.y; camera.z=Math.max(camera.z,0.8);
    draw();
    selectedId=uid;
    return true;
  }

  function hitTest(sx,sy){
    var p=s2w(sx,sy);
    for(var i=layout.length-1;i>=0;i--){
      var r=layout[i];
      if(p.x>=r.x-r.w/2&&p.x<=r.x+r.w/2&&p.y>=r.y-r.h/2&&p.y<=r.y+r.h/2) return {r:r,expander:false};
      var ex=r.x+r.w/2+8, ey=r.y;
      if(kids(r.n).length&&Math.hypot(p.x-ex,p.y-ey)<10/camera.z+4) return {r:r,expander:true};
    }
    return null;
  }

  canvas.addEventListener('wheel',function(e){
    e.preventDefault();
    var rect=canvas.getBoundingClientRect();
    var sx=e.clientX-rect.left, sy=e.clientY-rect.top;
    var before=s2w(sx,sy);
    var factor=Math.exp(-e.deltaY*0.0012);
    camera.z=Math.max(0.06,Math.min(4,camera.z*factor));
    var after=s2w(sx,sy);
    camera.x+=before.x-after.x;
    camera.y+=before.y-after.y;
    draw();
  },{passive:false});

  canvas.addEventListener('mousedown',function(e){
    drag={x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y,moved:false};
  });
  window.addEventListener('mousemove',function(e){
    if(!drag) return;
    var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>3) drag.moved=true;
    camera.x=drag.cx-dx/camera.z;
    camera.y=drag.cy-dy/camera.z;
    draw();
  });
  window.addEventListener('mouseup',function(e){
    if(!drag) return;
    var d=drag; drag=null;
    if(d.moved) return;
    var rect=canvas.getBoundingClientRect();
    var hit=hitTest(e.clientX-rect.left,e.clientY-rect.top);
    if(!hit) return;
    if(hit.expander){
      collapsed[hit.r.n.uid]=!collapsed[hit.r.n.uid];
      build(); draw();
      return;
    }
    // 长文字节点：第一下先展开/收起全文，再点才选中
    if(hit.r.folded){
      wrapped[hit.r.n.uid]=1;
      build(); draw();
      return;
    }
    if(wrapped[hit.r.n.uid]&&e.shiftKey){
      delete wrapped[hit.r.n.uid];
      build(); draw();
      return;
    }
    // 点已选中的节点 = 取消选中；点别的节点 = 选中并浮出「递归展开/递归收起」
    select(selectedId===hit.r.n.uid?null:hit.r.n.uid);
    if(selectedId&&opts.onSelect) opts.onSelect(hit.r.n);
  });

  build();
  var ro=null;
  if(window.ResizeObserver){ ro=new ResizeObserver(function(){ resize(); }); ro.observe(stage); }
  window.addEventListener('resize',resize);

  /* ---------- 触屏：单指拖拽 / 双指缩放 / 轻点选中 ---------- */
  canvas.style.touchAction='none';   // 阻止浏览器接管手势
  var touch={mode:null,dist:0,cz:1,cx:0,cy:0,last:null,mid:null,moved:false,startTime:0};

  function tdist(t){ var dx=t[0].clientX-t[1].clientX, dy=t[0].clientY-t[1].clientY; return Math.hypot(dx,dy); }
  function tmid(t){
    var r=canvas.getBoundingClientRect();
    return { x:(t[0].clientX+t[1].clientX)/2-r.left, y:(t[0].clientY+t[1].clientY)/2-r.top };
  }

  canvas.addEventListener('touchstart',function(e){
    if(e.touches.length===1){
      touch.mode='pan';
      touch.last={x:e.touches[0].clientX,y:e.touches[0].clientY};
      touch.moved=false;
      touch.startTime=Date.now();
    }else if(e.touches.length===2){
      touch.mode='pinch';
      touch.dist=tdist(e.touches);
      touch.cz=camera.z;
      touch.mid=tmid(e.touches);
      touch.before=s2w(touch.mid.x,touch.mid.y);
    }
    e.preventDefault();
  },{passive:false});

  canvas.addEventListener('touchmove',function(e){
    if(touch.mode==='pan'&&e.touches.length===1){
      var t=e.touches[0];
      var dx=t.clientX-touch.last.x, dy=t.clientY-touch.last.y;
      if(Math.abs(dx)+Math.abs(dy)>3) touch.moved=true;
      camera.x-=dx/camera.z;
      camera.y-=dy/camera.z;
      touch.last={x:t.clientX,y:t.clientY};
      draw();
    }else if(touch.mode==='pinch'&&e.touches.length===2){
      var d=tdist(e.touches);
      var k=d/(touch.dist||d);
      camera.z=Math.max(0.06,Math.min(4,touch.cz*k));
      var after=s2w(touch.mid.x,touch.mid.y);
      camera.x+=touch.before.x-after.x;
      camera.y+=touch.before.y-after.y;
      draw();
    }
    e.preventDefault();
  },{passive:false});

  canvas.addEventListener('touchend',function(e){
    if(touch.mode==='pan'&&!touch.moved&&Date.now()-touch.startTime<400){
      var t=e.changedTouches[0];
      if(t){
        var rect=canvas.getBoundingClientRect();
        var hit=hitTest(t.clientX-rect.left,t.clientY-rect.top);
        if(hit){
          if(hit.expander){
            collapsed[hit.r.n.uid]=!collapsed[hit.r.n.uid];
            build(); draw();
          }else{
            select(selectedId===hit.r.n.uid?null:hit.r.n.uid);
            if(selectedId&&opts.onSelect) opts.onSelect(hit.r.n);
          }
        }
      }
    }
    if(e.touches.length===0){ touch.mode=null; }
    e.preventDefault();
  },{passive:false});

  canvas.addEventListener('touchcancel',function(){ touch.mode=null; });

  setTimeout(function(){ if(autoFold()){ build(); } resize(); fit(); },30);

  function walkBranch(n,fn){ fn(n); kids(n).forEach(function(k){ walkBranch(k,fn); }); }
  function collapseBranch(uid){
    var target=uid?findNode(uid):null;
    if(!target) return false;
    var has=false;
    walkBranch(target,function(n){ if(kids(n).length){ collapsed[n.uid]=true; has=true; } });
    build(); draw(); syncSelBar();
    return has;
  }
  function expandBranch(uid){
    var target=uid?findNode(uid):null;
    if(!target) return false;
    walkBranch(target,function(n){ delete collapsed[n.uid]; });
    build(); draw(); syncSelBar();
    return true;
  }
  function findNode(uid){
    var hit=null;
    (function w(n){ if(!n) return; if(n.uid===uid) hit=n; kids(n).forEach(w); })(root);
    return hit;
  }

  /* ---------- 选中节点的小操作条 ---------- */
  function rectOf(uid){
    for(var i=0;i<layout.length;i++){ if(layout[i].n.uid===uid) return layout[i]; }
    return null;
  }
  function selectedNode(){ return selectedId?findNode(selectedId):null; }
  function select(uid){
    selectedId=uid||null;
    if(!selectedId){ selBar.style.display='none'; draw(); return; }
    // 选中的节点被收起时一起藏起来，避免按钮作用在一个看不见的节点上
    var sn=selectedNode();
    if(!sn){ selectedId=null; selBar.style.display='none'; draw(); return; }
    draw(); syncSelBar();
  }
  function syncSelBar(){
    if(!selectedId){ selBar.style.display='none'; return; }
    var r=rectOf(selectedId);
    var sn=selectedNode();
    if(!r||!sn){
      // 不在画面上（被上级收起了）：保持选中，但先藏起来
      selBar.style.display='none';
      return;
    }
    var s=w2s(r.x,r.y);
    if(s.x<-200||s.x>W+200||s.y<-80||s.y>H+80){ selBar.style.display='none'; return; }
    // 按钮文字带上节点名，点之前就知道作用在哪一支上
    var t=nodeText(sn), short=t.length>8?t.slice(0,8)+'…':t;
    var be=selBar.querySelector('[data-mm-sel=expand]'), bc=selBar.querySelector('[data-mm-sel=collapse]');
    if(be) be.textContent='递归展开「'+short+'」子节点';
    if(bc) bc.textContent='递归收起「'+short+'」子节点';
    selBar.title=t;
    var hasKids=kids(sn).length>0;
    // 这一支下面还有没有「没收起」的节点决定「递归收起」能不能点；
    // 还有「收起着」的节点决定「递归展开」能不能点
    var anyOpen=false, anyClosed=false;
    (function w(n,d){
      if(collapsed[n.uid]) anyClosed=true;
      kids(n).forEach(function(k){ if(!collapsed[k.uid]) anyOpen=true; w(k,d+1); });
    })(sn,0);
    if(be){ be.style.display=hasKids?'':'none'; be.disabled=!hasKids||!anyClosed; }
    if(bc){ bc.style.display=hasKids?'':'none'; bc.disabled=!hasKids||!anyOpen; }
    selBar.style.display='flex';
    // 节点在左、按钮在右，连线方向一致
    var leftPx=s.x+Math.max(0,(r.w*camera.z)/2+10);
    if(leftPx>W-300) leftPx=s.x-Math.min(W-40,300);   // 靠右边缘时翻到左边
    selBar.style.left=Math.max(6,leftPx)+'px';
    selBar.style.top=Math.max(4,Math.min(H-40,s.y-16))+'px';
  }
  selBar.addEventListener('mousedown',function(e){ e.stopPropagation(); });  // 别被画布的拖拽逻辑吃掉
  selBar.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('[data-mm-sel]'):null;
    if(!b) return;
    e.preventDefault(); e.stopPropagation();
    var act=b.getAttribute('data-mm-sel');
    if(act==='close'){ select(null); return; }
    if(!selectedId) return;
    if(act==='expand') expandBranch(selectedId);
    else if(act==='collapse') collapseBranch(selectedId);
  });
  window.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&selectedId&&selBar.style.display!=='none'){ select(null); }
  });
  // 缩放/平移、折叠、点选之后，操作条位置都要跟着走
  var drawRaw=draw;
  draw=function(){ drawRaw(); try{ syncSelBar(); }catch(err){} };

  return {
    collapseBranch:collapseBranch,
    expandBranch:expandBranch,
    isCollapsed:function(uid){ return !!collapsed[uid]; },
    refresh:function(newRoot,nowCurrent){ collapsed={}; wrapped={}; if(newRoot) root=newRoot; if(nowCurrent!==undefined) currentId=nowCurrent; if(autoFold()) build(); build(); draw(); },
    fit:fit,
    focusOn:focusOn,
    getSelected:function(){ return selectedId; },
    nodeCount:function(){ return layout.length; }
  };
};
})();
