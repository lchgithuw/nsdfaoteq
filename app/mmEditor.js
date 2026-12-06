(function(){
'use strict';
var App = window.App;
var U = App.util;

/* 导图就地编辑器：点节点→改文字/加子主题/删除/收起展开/撤销；每次改动立即写回 project.tree */
App.mmEditor = {
  openDraft: function(tree, onDone){
    var fake={uid:'draft',tree:tree||{uid:U.uid('n'),t:'流程',d:'',cur:0,items:[]},treeCur:null};
    App.mmEditor.open(fake, function(){ if(onDone) onDone(fake.tree); });
  },
  open: function(p, onChange){
    if(!p||!p.tree){ U.toast('还没有流程'); return; }
    var undo=[];
    var sel=null;
    var inst=null;
    // 浏览模式当前的分支展开/视野：编辑模式从这里接着看，不再重新自动收起一遍
    var browse=(App.mm&&App.mm.snapshot)?App.mm.snapshot():null;

    function snap(){ undo.push({tree:JSON.stringify(p.tree),view:inst?inst.snapshot():browse}); if(undo.length>20) undo.shift(); }
    function apply(){ snap(); App.saveNow(); inst.refresh(p.tree); renderSide(); }
    function redraw(){ inst.refresh(p.tree); }

    var body='<div class="mme">'
      +'<div class="mme-bar">'
      +'<button data-mme="add">+ 子主题</button>'
      +'<button data-mme="del">删除</button>'
      +'<button data-mme="undo">撤销</button>'
      +'<button data-mme="fit">适配画布</button>'
      +'<button data-mme="full" class="mm-fullbtn" id="mmeFullBtn">全屏</button>'
      +'</div>'
      +'<div class="mme-canvas" id="mmeHost"></div>'
      +'<div class="mme-side" id="mmeSide"></div>'
      +'</div>';

    App.modal.open({
      title:'编辑流程导图',
      saveText:'完成',
      body:body,
      wide:true,
      onSave:function(){ if(onChange) onChange(); App.render(); }
    });

    var host=U.$('mmeHost');
    var canvasOk=false;
    try{ var c0=document.createElement('canvas'); canvasOk=!!(c0&&c0.getContext&&c0.getContext('2d')); }catch(e){}
    if(!canvasOk){ host.innerHTML='<div class="muted" style="padding:20px">此环境不支持 canvas</div>'; return; }

    var dirty=false;
    inst=App.mindmap(host,{
      root:p.tree,
      currentId:p.treeCur||null,
      onSelect:function(n){ sel=n; var se=U.$('mmeSide'); if(se) se.classList.remove('hidden'); renderSide(); },
      // 长按上下拖动调整同级顺序：每换一位就存一次盘，松手时进撤销栈，视图不重置
      onReorder:function(){ App.saveNow(); },
      onChange:function(){ if(!dirty){ dirty=true; App.saveNow(); U.toast('已调整同级顺序'); } }
    });
    // 接着浏览模式的展开状态和视野继续看（大图也不会被自动收起成前两层）
    if(browse&&inst.restore){
      setTimeout(function(){ try{ inst.restore(browse); }catch(err){} },40);
    }

    /* 复制/粘贴：存在内存里的“节点副本”（不依赖系统剪贴板，几百个节点也不怕）；
       点“粘贴”之后才真正替换，被复制的源节点全程不动。 */
    var clip=null;
    function countNodes(n){ var c=0; (function w(x){ if(!x) return; c++; (x.items||[]).forEach(w); })(n); return c; }
    function cloneFresh(n){ return {uid:U.uid('n'),t:n.t||'',d:n.d||'',cur:n.cur||0,items:(n.items||[]).map(cloneFresh)}; }
    function inSubtree(root,uid){ var hit=false; (function w(x){ if(!x||hit) return; if(x.uid===uid){ hit=true; return; } (x.items||[]).forEach(w); })(root); return hit; }
    function copyPlainText(n){
      try{
        if(!(navigator.clipboard&&navigator.clipboard.writeText)) return;
        var s=(function w(x,dep){ return '  '.repeat(dep)+x.t+(x.d?'：'+x.d:'')+'\n'+((x.items||[]).map(function(k){ return w(k,dep+1); }).join('')); })(n,0);
        navigator.clipboard.writeText(s).catch(function(){});
      }catch(err){}
    }
    function showConfirm(html){
      var el=U.$('mmeConfirm');
      if(!el) return;
      el.innerHTML=html+'<div class="ms-row"><button data-mme="pasteYes">确认</button><button data-mme="pasteNo" class="ghostbtn">取消</button></div>';
      el.classList.remove('hidden');
    }
    function hideConfirm(){ var el=U.$('mmeConfirm'); if(el){ el.classList.add('hidden'); el.innerHTML=''; } }

    function find(uid){ var hit=null; (function w(n){ if(!n) return; if(n.uid===uid) hit=n; (n.items||[]).forEach(w); })(p.tree); return hit; }
    function findParent(uid){ var hit=null; (function w(n){ (n.items||[]).forEach(function(k){ if(k.uid===uid) hit={parent:n,node:k}; w(k); }); })(p.tree); return hit; }

    function clipInfo(){
      var c=clip; if(!c) return '';
      var t=String(c.t||'');
      if(t.length>14) t=t.slice(0,14)+'…';
      return '已复制「'+t+'」（'+c.count+' 个节点）→ 选中别的节点后点「粘贴」';
    }
    function renderSide(){
      var el=U.$('mmeSide');
      if(!el) return;
      if(!sel){ el.innerHTML='<div class="muted">点一个节点开始编辑</div>'; return; }
      var n=find(sel.uid)||sel;
      var c=clipInfo();
      el.innerHTML='<div class="ms-title">节点编辑</div>'
        +'<textarea id="mmeT" rows="2" placeholder="节点文字">'+U.esc(n.t||'')+'</textarea>'
        +'<textarea id="mmeD" rows="3" placeholder="补充说明（会显示在节点下方）">'+U.esc(n.d||'')+'</textarea>'
        +'<div class="ms-meta">子节点 '+(n.items||[]).length+' 个</div>'
        +'<button data-mme="save">保存修改</button>'
        +'<div class="ms-row">'
        +'<button data-mme="copy" class="ghostbtn">复制节点</button>'
        +'<button data-mme="paste" class="ghostbtn"'+(!clip?' disabled':'')+'>粘贴节点</button>'
        +'</div>'
        +'<div class="ms-clip'+(c?'':' muted')+'">'+(c?U.esc(c):'剪贴板为空：先选中一个节点点「复制节点」')+'</div>'
        +'<div id="mmeConfirm" class="ms-confirm hidden"></div>'
        +'<div class="ms-row">'
        +'<button data-mme="foldSel" class="ghostbtn">收起分支</button>'
        +'<button data-mme="unfoldSel" class="ghostbtn">展开分支</button>'
        +'</div>'
        +'<button data-mme="close" class="ghostbtn">关闭面板</button>';
    }

    document.querySelector('.mme').addEventListener('click',function(e){
      var b=e.target.closest('[data-mme]');
      if(!b) return;
      var act=b.getAttribute('data-mme');
      if(act==='save'){
        var n=sel?find(sel.uid):null;
        if(!n) return;
        var t=U.$('mmeT'), d=U.$('mmeD');
        // 文字没改就什么都不做，避免白白刷新一次画布
        var nt=t?t.value.trim():(n.t||''), nd=d?d.value.trim():(n.d||'');
        if(nt===(n.t||'')&&nd===(n.d||'')){ U.toast('内容没有变化'); return; }
        snap();
        n.t=nt; n.d=nd;
        App.saveNow(); redraw(); renderSide(); U.toast('已保存');
        return;
      }
      if(act==='add'){
        if(!sel){ U.toast('先选一个节点'); return; }
        var par=find(sel.uid);
        if(!par) return;
        snap();
        par.items=par.items||[];
        var kid={uid:U.uid('n'),t:'新节点',d:'',cur:0,items:[]};
        par.items.push(kid);
        App.saveNow(); redraw(); U.toast('已加子主题');
        return;
      }
      if(act==='del'){
        if(!sel){ U.toast('先选一个节点'); return; }
        if(sel.uid===p.tree.uid){ U.toast('根节点不能删'); return; }
        var f=findParent(sel.uid);
        if(!f) return;
        snap();
        f.parent.items=f.parent.items.filter(function(k){ return k.uid!==sel.uid; });
        sel=null; App.saveNow(); redraw(); renderSide(); U.toast('已删除');
        return;
      }
      if(act==='copy'){
        if(!sel){ U.toast('先选一个节点'); return; }
        var cn=find(sel.uid);
        if(!cn) return;
        clip={data:U.clone(cn),t:cn.t||'',d:cn.d||'',count:countNodes(cn),at:Date.now()};
        copyPlainText(cn);
        renderSide();
        U.toast('已复制该节点及全部子节点（'+clip.count+' 个）');
        return;
      }
      if(act==='paste'){
        if(!sel){ U.toast('先选一个要被替换的节点'); return; }
        if(!clip){ U.toast('剪贴板为空：先点「复制节点」'); return; }
        var target=find(sel.uid);
        if(!target) return;
        if(inSubtree(clip.data,target.uid)){ U.toast('不能粘贴到被复制的那个分支里面（会自己套自己）'); return; }
        var isRoot=(target.uid===p.tree.uid);
        showConfirm('<div class="ms-confirm-t">确认粘贴吗？</div>'
          +'<div class="ms-confirm-s">将用「'+U.esc(clip.t.length>18?clip.t.slice(0,18)+'…':clip.t)+'」（'+clip.count+' 个节点）替换'
          +'<br>当前节点「'+U.esc(isRoot?'根节点':((target.t||'').length>18?(target.t||'').slice(0,18)+'…':target.t||''))+'"'
          +(target.items&&target.items.length?'及其下 '+(countNodes(target)-1)+' 个节点':'')+'。</div>');
        return;
      }
      if(act==='pasteNo'){ hideConfirm(); return; }
      if(act==='pasteYes'){
        if(!clip||!sel) return;
        var dst=find(sel.uid);
        if(!dst) return;
        snap();
        var fresh=cloneFresh(clip.data);
        if(dst.uid===p.tree.uid){ fresh.uid=p.tree.uid; p.tree=fresh; }
        else{
          var fp=findParent(dst.uid);
          if(!fp) return;
          fp.parent.items=fp.parent.items.map(function(k){ return k.uid===dst.uid?fresh:k; });
        }
        sel={uid:fresh.uid,t:fresh.t,d:fresh.d};
        App.saveNow();
        redraw(); renderSide(); U.toast('已粘贴（'+clip.count+' 个节点）');
        return;
      }
      if(act==='undo'){
        if(!undo.length){ U.toast('没有可撤销的'); return; }
        var u=undo.pop();
        p.tree=JSON.parse(u.tree);
        App.saveNow(); inst.refresh(p.tree,undefined,{reset:true}); inst.restore(u.view); renderSide(); U.toast('已撤销');
        return;
      }
      if(act==='fit'){ inst.fit(); return; }
      if(act==='full'){
        var mo=U.$('modal');        if(mo){ var on=mo.classList.toggle('mme-full'); var fb=U.$('mmeFullBtn'); if(fb) fb.textContent=on?'退出全屏':'全屏'; if(on&&inst) inst.fit(); }
        return;
      }
      if(act==='foldSel'||act==='unfoldSel'){
        if(!sel){ U.toast('先选一个节点'); return; }
        if(act==='foldSel') inst.collapseBranch(sel.uid);
        else inst.expandBranch(sel.uid);
        U.toast(act==='foldSel'?'已收起该分支':'已展开该分支');
        return;
      }
      if(act==='close'){
        sel=null;
        var s2=U.$('mmeSide');
        if(s2) s2.classList.add('hidden');
        return;
      }
    });
  }
};
})();
