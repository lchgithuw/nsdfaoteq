(function(){
'use strict';
var App = window.App;
var U = App.util;

App.MODE = (localStorage.getItem('__brensheng_mode_v6')==='rw') ? 'rw' : 'export';
App.load(function(){
  if(!location.hash) location.hash='#today';
  App.render();
});

document.addEventListener('click', function(e){
  var st=e.target.closest('[data-stage-act]');
  if(st){ e.preventDefault(); App.form.stageAction(st); return; }
  var el=e.target.closest('[data-act]');
  if(!el) return;
  var name=el.getAttribute('data-act');
  if(App.guardReadonly&&App.guardReadonly(name)){ e.preventDefault(); return; }
  var fn=App.actions[name];
  if(!fn) return;
  e.preventDefault();
  var payload={id:'',v:'',i:'',k:''};
  if(el.attributes){
    for(var ai=0;ai<el.attributes.length;ai++){
      var at=el.attributes[ai];
      if(at.name.indexOf('data-')===0){
        var key=at.name.slice(5).replace(/-([a-z])/g,function(m,c){ return c.toUpperCase(); });
        payload[key]=at.value;
      }
    }
  }
  fn(payload);
});

window.addEventListener('hashchange', function(){ App.render(); });

U.$('msave').addEventListener('click', function(){
  if(!App._onSave) return;
  var r=App._onSave();
  if(r===false) return;
  App.modal.close();
});
U.$('mcancel').addEventListener('click', App.modal.close);
U.$('mclose').addEventListener('click', App.modal.close);
U.$('mask').addEventListener('click', App.modal.close);
var helpBtn=U.$('helpBtn');
if(helpBtn) helpBtn.addEventListener('click', function(){ App.help.open(); });

document.addEventListener('keydown', function(e){
  if(e.key==='Escape'){ App.modal.close(); return; }
  if(App.modal.isOpen) return;
  var t=e.target;
  if(t&&/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName)) return;
  if(e.code==='Space'&&App.route()==='today'){
    e.preventDefault(); App.actions['rt.start']();
  }
  if(e.key==='Enter'&&App.route()==='today'){
    e.preventDefault(); App.actions['rt.complete']();
  }
});

setInterval(function(){ App.runtime.tick(); },1000);

window.__APP=App;
})();
