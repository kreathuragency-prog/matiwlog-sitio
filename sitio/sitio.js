// matiwlog.com: formulario de contacto, fotos de la ruta y aviso de idioma. Sin librerías.
(function(){
  var d=document,f=d.getElementById('contacto-form'),fotos=d.getElementById('fotos');
  function medir(n){if(window.umami)window.umami.track(n);}

  if(f){
    var estado=d.getElementById('f-estado');
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var x=f.dataset,n=f.elements.nombre.value.trim(),em=f.elements.empresa.value.trim(),m=f.elements.mensaje.value.trim();
      if(!n||!m){estado.textContent=x.falta;(n?f.elements.mensaje:f.elements.nombre).focus();return;}
      var t=x.hola.replace('{n}',function(){return n;})+(em?'\n'+x.emp.replace('{e}',function(){return em;}):'')+'\n\n'+m;
      var wa=!f.querySelector('[value=mail]')||(e.submitter&&e.submitter.value==='wa');
      medir(wa?'contacto-whatsapp':'contacto-correo');
      if(wa)window.open('https://wa.me/'+x.wa+'?text='+encodeURIComponent(t),'_blank','noopener');
      else location.href='mailto:'+x.correo+'?subject='+encodeURIComponent(x.asunto)+'&body='+encodeURIComponent(t);
      estado.textContent=x.listo+' '+x.correo;
    });
  }

  if(fotos&&fotos.children&&d.querySelector('[data-mover]'))d.querySelectorAll('[data-mover]').forEach(function(b){
    b.addEventListener('click',function(){
      var paso=fotos.children[0].getBoundingClientRect().width+22;
      fotos.scrollBy({left:paso*Number(b.dataset.mover),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
    });
  });

  var menu=d.querySelector('.menu');
  if(menu){
    menu.addEventListener('click',function(e){if(e.target.closest('div a'))menu.open=false;});
    d.addEventListener('keydown',function(e){if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});
  }

  var aviso=d.getElementById('aviso');
  if(aviso){
    var i=(navigator.language||'').slice(0,2);
    aviso.querySelectorAll('a').forEach(function(a){if(a.lang===i&&i!==d.documentElement.lang){a.hidden=false;aviso.hidden=false;}});
  }
})();
