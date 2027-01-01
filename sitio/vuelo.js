// matiwlog.com, el vuelo: una escena fija que avanza al bajar. Sin librerías.
(function(){
  var d=document,raiz=d.documentElement,pista=d.getElementById('pista');
  if(!pista)return;
  function $(s,c){return (c||pista).querySelector(s);}
  function $$(s,c){return [].slice.call((c||pista).querySelectorAll(s));}
  function lim(x){return x<0?0:x>1?1:x;}
  function tramo(x,a,b){return lim((x-a)/(b-a));}
  function suave(x){return x*x*(3-2*x);}
  function pone(el,o,tr){el.style.opacity=o.toFixed(3);el.style.visibility=o<.012?'hidden':'inherit';el.style.pointerEvents=o<.5?'none':'';if(tr!==undefined)el.style.transform=tr;}
  function toca(v,si){
    if(!v)return;
    if(si){if(v.paused){var p=v.play();if(p&&p.catch)p.catch(function(){});}}
    else if(!v.paused)v.pause();
  }
  var volando=raiz.classList.contains('vuelo'),quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Leer sin vuelo / volver al vuelo
  $$('[data-modo]').forEach(function(b){
    b.hidden=false;
    b.addEventListener('click',function(){
      try{sessionStorage.setItem('vuelo',b.dataset.modo);}catch(e){}
      if(history.replaceState)history.replaceState(null,'',location.pathname+location.search);
      window.scrollTo(0,0);location.reload();
    });
  });

  // El mar del contacto se mueve solo cuando se ve
  var lobos=d.querySelector('.f-lobos'),vis=[lobos];
  if(!volando)vis=vis.concat([$('.f-pichi'),$('.f-verso')],$$('.foto video'));
  if('IntersectionObserver' in window&&!quieto){
    var io=new IntersectionObserver(function(l){l.forEach(function(x){toca(x.target,x.isIntersecting);});},{rootMargin:'120px'});
    vis.forEach(function(v){if(v)io.observe(v);});
  }
  if(!volando){
    if(quieto)toca($('.f-hero'),false);
    d.getElementById('despegar').addEventListener('click',function(){d.querySelector('.capa.ruta').scrollIntoView({behavior:quieto?'auto':'smooth'});});
    return;
  }

  /* ---- medidas ---- */
  var escena=$('.escena'),barra=d.querySelector('.barra'),lienzo=d.getElementById('lienzo'),cx=lienzo.getContext('2d');
  var W=1,H=1,movil=false,N=+pista.dataset.n,base=pista.dataset.base;
  var playa=$('.playa'),hero=$('.f-hero'),marcoHero=$('.playa .marco-video'),titular=$('.titular'),sombra=$('.playa .sombra'),caps=$$('.cap');
  var ruta=$('.capa.ruta'),cielo=$('.cielo'),nubes=$$('.cielo i'),paradas=$$('.parada').map(function(p){
    return {el:p,txt:$('.txt',p),fotos:$$('.foto',p).map(function(f){return {el:f,k:f.className.split(' ')[1],v:$('video',f)};})};
  });
  var pichi=$('.capa.pichi'),marcoP=$('.pichi .marco-video'),sombraP=$('.pichi .sombra'),txtP=$('.pichi .txt'),vP=$('.f-pichi');
  var verso=$('.verso'),marcoV=$('.verso .marco-video'),ventana=$('.ventana'),sombraV=$('.verso .sombra'),vV=$('.f-verso'),corte=$('.corte'),uno=$('.verso .paso1'),dos=$('.verso .paso2'),locales=$$('.local'),juego=$('.dos-fotos img:last-child'),entro=false;
  var dentro=$('.dentro'),S={};
  ['lemu','lila','plani'].forEach(function(n){var s=$('.s-'+n);S[n]={el:s,txt:$('.txt',s),ui:$('.ui',s)};});
  var barras=$$('.barras i'),nueva=$('.barras .nueva'),toast=$('.toast'),oks=$$('.oks span'),msj=$$('.chat p'),piezas=$$('.mes i'),aprobar=$('.plani-ui em');
  var estados=$$('.estados span').map(function(x){return x.textContent;}),hud=$('.hud'),marca=$('.hud b'),hl=$$('.hud a');
  var HP=[0,7.1,18.1,20.9,25.95,29.15,32.55],FIN=34.75;
  hl.forEach(function(a,i){a.style.top=(HP[i]/FIN*100).toFixed(1)+'%';});

  // Lugar de cada foto dentro del túnel: corrimiento horizontal, vertical y profundidad
  var SITIO={
    ancho:{a:[.17,-.01,0],b:[.64,-.5,.42],c:[.07,0,0],d:[.27,.17,-.04],e:[.2,0,0],g:[.33,.13,-.05],
      m1:[.05,-.19,0],m2:[.235,-.3,.05],m3:[.215,-.055,-.02],m4:[.4,-.22,.03],m5:[.41,.03,.06],m6:[.05,.2,.03],m7:[.235,.21,0],m8:[.375,.25,-.02]},
    alto:{a:[0,-.13,0],b:[.5,-.6,.36],c:[-.2,-.12,0],d:[.13,.01,-.04],e:[0,-.11,0],g:[.24,.02,-.05],
      m1:[-.3,-.24,0],m2:[.02,-.29,.03],m3:[.02,-.175,-.02],m4:[.32,-.26,.02],m5:[.33,-.14,.04],m6:[-.31,-.075,.02],m7:[.01,-.045,0],m8:[.32,-.015,-.02]}
  };
  // Colores del cielo en cada parada
  var CIELO=[[27,61,85],[38,84,72],[22,88,70],[34,82,120],[122,70,44],[20,84,110],[116,82,42],[52,74,112],[8,96,100],[92,68,48],[48,84,104],[24,92,142]];

  /* ---- despegue: cuadros del dron ---- */
  var img=[],lista=false,ultimo=-1;
  function cargar(){
    if(lista)return;lista=true;
    var dir=base+(movil?'m/':'d/'),orden=[],ya={},p;
    [16,8,4,2,1].forEach(function(s){for(p=0;p<N;p+=s)if(!ya[p]){ya[p]=1;orden.push(p);}});
    var i=0;
    function otra(){
      if(i>=orden.length)return;
      var n=orden[i++],m=new Image();
      m.decoding='async';
      m.onload=function(){img[n]=m;ultimo=-1;pedir();otra();};
      m.onerror=otra;
      m.src=dir+('00'+n).slice(-3)+'.webp';
    }
    // La vista previa trae los cuadros en paquetes; la web, uno por uno
    var paq=+pista.dataset.paquetes||0;
    if(paq){
      var mio=img,j=0;
      window.__cuadros=function(o){Object.keys(o).forEach(function(n){var m=new Image();m.onload=function(){mio[n]=m;ultimo=-1;pedir();};m.src=o[n];});if(j<paq)trae();};
      var trae=function(){var e=d.createElement('script');e.src=base+(movil?'m':'d')+(j++)+'.js';d.body.appendChild(e);};
      trae();return;
    }
    for(var k=0;k<6;k++)otra();
  }
  function cerca(n){for(var k=0;k<N;k++){if(img[n-k])return n-k;if(img[n+k])return n+k;}return -1;}
  function tapa(m,z){
    var e=Math.max(lienzo.width/m.width,lienzo.height/m.height)*z,w=m.width*e,h=m.height*e;
    cx.drawImage(m,(lienzo.width-w)/2,(lienzo.height-h)/2,w,h);
  }
  function dibujar(f,z){
    f=Math.round(f);var c=f+z*1000;
    if(c===ultimo)return true;
    var n=cerca(f);
    if(n<0)return false;
    ultimo=c;tapa(img[n],z);return true;
  }

  function medir(){
    W=escena.clientWidth;H=escena.clientHeight;
    var m=W/H<.85;
    if(m!==movil&&lista){lista=false;img=[];}
    movil=m;N=+(m?pista.dataset.nm:pista.dataset.n);
    var q=Math.min(window.devicePixelRatio||1,movil?1.6:1.25);
    lienzo.width=Math.round(W*q);lienzo.height=Math.round(H*q);ultimo=-1;
    if(window.requestIdleCallback)requestIdleCallback(cargar,{timeout:1200});else setTimeout(cargar,500);
    pedir();
  }

  /* ---- una vuelta de la escena ---- */
  function cuadro(y){
    var i,o,a,b,s;
    // 1. La playa y el despegue
    var enPlaya=y<6.8;
    playa.style.visibility=enPlaya?'visible':'hidden';
    if(enPlaya){
      var hay=dibujar(tramo(y,.12,6.1)*(N-1),1+suave(tramo(y,5.7,6.8))*.7);
      o=hay?1-tramo(y,.1,.24):1;
      pone(marcoHero,o);toca(hero,o>.02);
      a=1-suave(tramo(y,.06,.46));
      pone(titular,a,'translate3d(0,'+(-y*26).toFixed(1)+'vh,0)');
      sombra.style.opacity=a.toFixed(3);
      caps.forEach(function(c,k){
        var ini=.75+k*1.38;
        pone(c,Math.min(suave(tramo(y,ini,ini+.28)),1-suave(tramo(y,ini+.92,ini+1.2))),'translate3d(0,'+((ini+.6-y)*7).toFixed(2)+'vh,0)');
      });
      playa.style.opacity=(1-suave(tramo(y,6.05,6.7))).toFixed(3);
    }else toca(hero,false);

    // 2. La ruta: las fotos vienen hacia la cámara
    var R0=6.4,LP=1,n=paradas.length,enRuta=y>5.6&&y<18;
    ruta.style.visibility=enRuta?'visible':'hidden';
    var t=(y-R0)/LP,ip=Math.floor(t),u=t-ip-.5,cam=ip+(u<0?-1:1)*.5*Math.pow(Math.abs(2*u),2.3);
    if(enRuta){
      ruta.style.opacity=suave(tramo(y,5.6,6.3)).toFixed(3);
      var ct=lim((t+.6)/(n+.6))*(CIELO.length-1),ci=Math.min(CIELO.length-2,Math.floor(ct)),cr=ct-ci,A=CIELO[ci],B=CIELO[ci+1];
      var m=A.map(function(v,k){return Math.round(v+(B[k]-v)*cr);}),cl=m.map(function(v){return Math.round(v+(255-v)*.3);});
      cielo.style.background='linear-gradient(rgb('+m+'),rgb('+cl+') 50%,rgb('+m+'))';
      nubes.forEach(function(c,k){
        var paso=1.1,z=((k*paso*.74-cam*1.25)%(paso*6)+paso*6)%(paso*6),e=.5/(z+.16);
        var x=((k*37)%100/100-.5)*1.5,v=((k*61)%100/100-.5)*.9;
        c.style.opacity=(tramo(z,6,4)*tramo(z,0,.5)*.62).toFixed(3);
        c.style.transform='translate3d('+(x*W*e).toFixed(1)+'px,'+(v*H*e).toFixed(1)+'px,0) scale('+e.toFixed(3)+')';
      });
    }
    paradas.forEach(function(p,k){
      var dist=k-cam,ver=enRuta&&dist<1.75&&dist>-1;
      p.el.style.visibility=ver?'inherit':'hidden';
      if(!ver){p.fotos.forEach(function(f){pone(f.el,0);toca(f.v,false);});pone(p.txt,0);return;}
      var w=t-k-.5;
      a=1-suave(tramo(Math.abs(w),.3,.47));
      pone(p.txt,a);p.el.style.setProperty('--v',a.toFixed(3));
      p.el.style.zIndex=20-k;
      p.fotos.forEach(function(f){
        var L=SITIO[movil?'alto':'ancho'][f.k],z=dist+L[2];
        s=.42/Math.max(.05,z+.42);
        o=Math.min(1-tramo(z,.95,1.7),tramo(z,-.24,-.1));
        // Las fotos salen del punto de fuga y se abren hacia su lugar
        pone(f.el,o,'translate3d(calc(-50% + '+(L[0]*W*s).toFixed(1)+'px),calc(-50% + '+(L[1]*H*s).toFixed(1)+'px),0) scale('+Math.min(s,2.6).toFixed(3)+')');
        toca(f.v,o>.3&&z<.8);
      });
    });

    // 3. Pichilemu: una ventana que crece hasta que estás adentro
    var enP=y>16.6&&y<21;
    pichi.style.visibility=enP?'visible':'hidden';
    toca(vP,enP);
    if(enP){
      a=tramo(y,16.7,17.9);b=suave(a);s=.06+Math.pow(b,1.6)*.94;
      marcoP.style.transform='translate3d(0,'+((1-b)*-4).toFixed(2)+'vh,0) scale('+s.toFixed(4)+')';
      marcoP.style.borderRadius=((1-b)*26).toFixed(1)+'px';
      pichi.style.opacity=tramo(y,16.65,16.9).toFixed(3);
      sombraP.style.opacity=(b<.98?0:Math.min(tramo(y,17.85,18.1),1-tramo(y,19.2,19.5))).toFixed(3);
      pone(txtP,Math.min(suave(tramo(y,17.9,18.2)),1-suave(tramo(y,19.05,19.35))));
    }

    // 3b. Pichiverso: una línea barre el pueblo real y lo deja convertido en videojuego
    var enV=y>19.4&&y<25.95;
    verso.style.visibility=enV?'visible':'hidden';
    if(enV&&!entro)try{vV.currentTime=0;}catch(x){}
    entro=enV;toca(vV,enV);
    if(enV){
      var ba=suave(tramo(y,19.55,20.85)),hu=suave(tramo(y,24.9,25.9)),be=suave(tramo(y,22.4,22.9));
      marcoV.style.clipPath=ba>=1?'none':'inset(0 0 0 '+((1-ba)*100).toFixed(2)+'%)';
      marcoV.style.transform='scale('+(1+be*.06+hu*.8).toFixed(4)+')';
      verso.style.opacity=(1-hu).toFixed(3);
      ventana.style.pointerEvents=ba>.98&&hu<.3?'auto':'none';
      corte.style.visibility=ba>0&&ba<1?'inherit':'hidden';
      corte.style.transform='translate3d('+((1-ba)*W).toFixed(1)+'px,0,0)';
      sombraV.style.opacity=(suave(tramo(y,20.7,21))*(1+be)*.5).toFixed(3);
      pone(uno,Math.min(suave(tramo(y,20.75,21.1)),1-suave(tramo(y,22.2,22.5))),'translate3d(0,'+((1-suave(tramo(y,20.75,21.1)))*28).toFixed(1)+'px,0)');
      pone(dos,Math.min(suave(tramo(y,22.6,22.95)),1-suave(tramo(y,24.85,25.15))));
      locales.forEach(function(x,k){
        a=suave(tramo(y,22.65+k*.22,23.25+k*.22));
        pone(x,Math.min(a,1-suave(tramo(y,24.85,25.2))),'translate3d(0,'+((1-a)*H*(movil?-.2:.5)).toFixed(1)+'px,0) rotate('+((1-a)*(k-1)*8).toFixed(2)+'deg)');
      });
      juego.style.clipPath='inset(0 0 0 '+((1-suave(tramo(y,23.6,24.5)))*88+6).toFixed(1)+'%)';
    }

    // 4. Dentro de los sistemas (sus tiempos parten de cero en y0)
    var y0=y;y-=8.55;
    var enD=y>16.4;
    dentro.style.visibility=enD?'visible':'hidden';
    if(enD)dentro.style.opacity=suave(tramo(y,16.4,17)).toFixed(3);
    sistema(S.lemu,y,16.5,20.1,enD);sistema(S.lila,y,19.9,23.3,enD);sistema(S.plani,y,23.1,99,enD);
    // LEMU: se llena el calendario, entra una reserva y los otros canales se cierran
    var q=tramo(y,17.1,18.1)*(barras.length-1);
    barras.forEach(function(x,k){
      if(x===nueva)return;
      a=suave(lim(q-k*.86));x.style.opacity=a.toFixed(3);x.style.transform='translate3d('+((1-a)*60).toFixed(1)+'px,0,0)';
    });
    a=suave(tramo(y,18.15,18.5))*(movil?1-tramo(y,18.65,18.85):1);toast.style.opacity=a.toFixed(3);toast.style.transform='translate3d(0,'+((1-a)*40).toFixed(1)+'px,0)';
    a=suave(tramo(y,18.45,18.8));nueva.style.opacity=a.toFixed(3);nueva.style.transform='scale('+(1.9-.9*a).toFixed(3)+')';
    oks.forEach(function(x,k){a=suave(tramo(y,18.85+k*.2,19.1+k*.2));x.style.opacity=a.toFixed(3);x.style.transform='translate3d('+((1-a)*30).toFixed(1)+'px,0,0)';});
    // LILA: la conversación
    var cu=Math.floor(tramo(y,20.35,22.55)*msj.length+.001);
    msj.forEach(function(x,k){x.style.display=k<Math.max(1,cu)?'':'none';});
    // PLANI: en revisión, aprobado, programado
    piezas.forEach(function(x,k){
      var c=y-23.8-k*.055,e=c<0?0:c<.55?1:2;
      if(x.dataset.e!=e){x.dataset.e=e;x.className=e===0?'r':e===1?'a':'';}
    });
    aprobar.style.transform='scale('+(1-.1*Math.sin(tramo(y,23.8,25.3)*Math.PI*6)*(y>23.8&&y<25.3?1:0)).toFixed(3)+')';

    // Marca de avance
    y=y0;
    var av=lim(y/FIN);
    marca.style.transform=movil?'translate3d('+(av*W).toFixed(1)+'px,0,0)':'translate3d(0,'+(av*hud.clientHeight).toFixed(1)+'px,0)';
    var act=0;HP.forEach(function(h,k){if(y>=h-.7)act=k;});
    hl.forEach(function(x,k){x.classList.toggle('on',k===act);});
  }
  function sistema(o,y,a,b,si){
    var ver=si&&y>a&&y<b;
    o.el.style.visibility=ver?'inherit':'hidden';
    if(!ver){o.txt.style.visibility='hidden';o.ui.style.visibility='hidden';return;}
    var en=suave(tramo(y,a,a+.75)),sa=suave(tramo(y,b-.65,b));
    pone(o.ui,Math.min(tramo(y,a,a+.3),1-sa),'perspective(1400px) rotateX('+((1-en)*46).toFixed(2)+'deg) scale('+(.35+.65*en+sa*1.1).toFixed(3)+')');
    pone(o.txt,Math.min(suave(tramo(y,a+.4,a+.75)),1-suave(tramo(y,b-.8,b-.5))),'translate3d(0,'+((1-en)*30).toFixed(1)+'px,0)');
  }

  /* ---- movimiento ---- */
  var meta=0,ahora=-1,rueda=0,solo=false,antes=0;
  function lee(){var r=pista.getBoundingClientRect();meta=Math.max(0,-r.top/H);barra.classList.toggle('firme',r.bottom<90);return r.bottom>-H*.5;}
  function pedir(){if(!rueda)rueda=requestAnimationFrame(tic);}
  function tic(t){
    rueda=0;
    if(solo){
      var dt=Math.min(60,t-antes||16);antes=t;
      acum+=dt/1000*.36*H;var px=Math.floor(acum);acum-=px;
      if(px)window.scrollBy(0,px);
      if(meta>=FIN-.05)parar();
    }
    var ve=lee();
    if(!ve&&ahora>=0){ahora=meta;return;}
    if(ahora<0||Math.abs(meta-ahora)>3)ahora=meta;
    ahora+=(meta-ahora)*.16;
    if(Math.abs(meta-ahora)<.0015)ahora=meta;
    cuadro(Math.min(ahora,FIN+.4));
    if(solo||ahora!==meta)pedir();
  }
  window.addEventListener('scroll',pedir,{passive:true});
  window.addEventListener('resize',medir);

  /* ---- vuelo automático ---- */
  var acum=0,aviso=d.getElementById('piloto');
  var freno=0;
  function parar(){solo=false;aviso.hidden=true;}
  // El toque que toma el control no abre además el enlace que esté debajo
  escena.addEventListener('click',function(e){if(Date.now()-freno<700)e.preventDefault();},true);
  d.getElementById('despegar').addEventListener('click',function(e){
    e.stopPropagation();solo=true;antes=0;aviso.hidden=false;
    setTimeout(function(){aviso.hidden=true;},6000);
    if(window.umami)window.umami.track('despegar');
    pedir();
  });
  ['wheel','touchstart','pointerdown','keydown'].forEach(function(n){window.addEventListener(n,function(e){if(solo&&!(e.target.closest&&e.target.closest('#despegar'))){if(n==='pointerdown'||n==='touchstart')freno=Date.now();parar();}},{passive:true});});
  d.addEventListener('visibilitychange',function(){if(d.hidden)parar();});

  // Si se cambia de foco con el teclado a algo escondido por la escena, se muestra su parte
  escena.addEventListener('focusin',function(){escena.scrollTop=0;escena.scrollLeft=0;});
  medir();
  if(window.__vuelo)window.__vuelo.cuadro=cuadro;
})();
