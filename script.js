const KEY='meu-treino-v1',$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db={dias:{},videos:{},inicio:null},podeSalvar=true,hojeKey,sel;
try{db=Object.assign(db,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){podeSalvar=false}
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
const wd=()=>(new Date().getDay()+6)%7;
const dataDe=i=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-wd()+i);return d};
const reg=(i=sel)=>db.dias[iso(dataDe(i))]||{s:{}};
function salvar(){
  if(!podeSalvar)return;
  try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){podeSalvar=false;aviso()}
}
function mudar(fn){
  const k=iso(dataDe(sel));db.dias[k]=db.dias[k]||{s:{}};fn(db.dias[k]);
  db.inicio=db.inicio||hojeKey;salvar();pintar();
}
function aviso(){
  
  $('#aviso').textContent=!podeSalvar?'Este navegador não está deixando salvar. Saia do modo anônimo e abra de novo.':novo()?'Nas primeiras 2 semanas, faça 2 séries por exercício, mesmo onde indica 3.':'';
  $('#aviso').hidden=!$('#aviso').textContent;
}
const meta=x=>[x.series==='—'?'':/^\d+$/.test(x.series)?efetivas(x)+' séries':x.series,x.meta,x.desc==='—'?'':x.desc==='Sem descanso'?'sem descanso':'descanso '+x.desc].filter(Boolean).join(', ');
const ytId=u=>(String(u).match(/(?:[?&]v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)||[])[1];
function painel(x){
  const meu=db.videos[x.nome],url=meu||x.url,id=ytId(url);
  let v='';
  if(id){
    const t=(url.match(/[?&]t=(\d+)/)||[])[1];
    v=location.protocol.startsWith('http')
      ?`<iframe src="https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0${t?'&start='+t:''}" title="${esc(x.nome)}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
      :`<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${id}${t?'&t='+t:''}">Abrir no YouTube</a><small>Para o vídeo tocar aqui dentro, o app precisa estar publicado num endereço https.</small>`;
  }else if(x.url){
    v=`<a class="btn" target="_blank" rel="noopener" href="${esc(x.url)}">Procurar vídeo no YouTube</a>`;
  }
  const troca=x.url?`<details${id?'':' open'}><summary>${id?'Usar outro vídeo':'Fixar um vídeo para tocar aqui'}</summary><input type="url" placeholder="Cole o link do YouTube" aria-label="Link do vídeo" value="${esc(meu||'')}"><button class="fixar" style="width:100%;margin-top:6px">Salvar vídeo</button></details>`:'';
  return `<p>${esc(x.tip)}</p>${v}<div class="acts"><button data-m="f">Feito</button><button data-m="a">Adaptado</button></div>${troca}`;
}
function montar(){
  const dia=DATA[sel],d=dataDe(sel);
  $('#data').textContent=d.toLocaleDateString('pt-BR',{day:'numeric',month:'long'})+(sel===wd()?', hoje':'');
  $('#h').textContent=dia.dia;$('#foco').textContent=dia.foco;
  let bloco='';
  $('#list').innerHTML=dia.itens.map((x,i)=>{
    const h=x.bloco!==bloco?`<h2 class="${bloco=x.bloco}"><button class="sec" data-s="${bloco}"><i></i><span>${bloco}</span><small></small><em></em></button></h2>`:'';
    return h+`<article class="it ${x.bloco}" data-i="${i}"><div class="row"><button class="chk" aria-label="Marcar ${esc(x.nome)} como feito">✓</button><button class="open" aria-expanded="false"><span><b>${esc(x.nome)}</b><small></small></span><em aria-hidden="true">▾</em></button><button class="play" aria-label="Iniciar ${esc(x.nome)}">▶</button></div><div class="panel" hidden></div></article>`;
  }).join('');
  const r=reg();
  $('#tempo').value=r.tempo||'';$('#obs').value=r.obs||'';
  pintar();
}
function pintar(){
  const dia=DATA[sel],r=reg();
  let n=0;
  document.querySelectorAll('.it').forEach(el=>{
    const x=dia.itens[el.dataset.i],m=r.s[x.nome];
    el.classList.toggle('ok',!!m);if(m)n++;
    el.querySelector('small').textContent=(m?(m==='a'?'Adaptado. ':'Feito. '):'')+meta(x)+(!m&&r.p&&r.p[x.nome]?`. Feitas: ${r.p[x.nome]} de ${efetivas(x)}`:'');
    el.querySelector('.chk').setAttribute('aria-pressed',!!m);
    el.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('sel',b.dataset.m===m));
  });
  document.querySelectorAll('.sec').forEach(b=>{
    const L=dia.itens.filter(x=>x.bloco===b.dataset.s),min=!!(r.min||{})[b.dataset.s];
    b.setAttribute('aria-expanded',!min);
    b.querySelector('small').textContent=L.filter(x=>r.s[x.nome]).length+' de '+L.length;
    b.querySelector('em').textContent=min?'Mostrar ▸':'Recolher ▾';
  });
  document.querySelectorAll('.it').forEach(el=>el.hidden=!!(r.min||{})[dia.itens[el.dataset.i].bloco]);
  $('#track').innerHTML=dia.itens.map(x=>`<span class="${x.bloco}${r.s[x.nome]?' ok':''}"></span>`).join('');
  $('#cont').textContent=n===dia.itens.length?'Dia completo. Todas as atividades feitas.':`${n} de ${dia.itens.length} atividades concluídas`;
  $('#week').innerHTML=DATA.map((d,i)=>{
    const s=reg(i).s,p=Math.round(100*d.itens.filter(x=>s[x.nome]).length/d.itens.length);
    return `<button data-d="${i}" class="${i===sel?'sel ':''}${i===wd()?'hoje':''}" aria-label="${d.dia}, ${p}% concluído">${d.dia.slice(0,3)}<b>${dataDe(i).getDate()}</b>${p}%</button>`;
  }).join('');
  document.querySelectorAll('.scale').forEach(c=>c.innerHTML=[1,2,3,4,5].map(v=>`<button data-v="${v}" class="${r[c.dataset.k]===v?'sel':''}" aria-pressed="${r[c.dataset.k]===v}">${v}</button>`).join(''));
  aviso();
}
function fechar(){document.querySelectorAll('.it').forEach(el=>{const p=el.querySelector('.panel');p.hidden=true;p.innerHTML='';el.querySelector('.open').setAttribute('aria-expanded','false')})}
function abrir(el){
  fechar();const p=el.querySelector('.panel');
  p.innerHTML=painel(DATA[sel].itens[el.dataset.i]);p.hidden=false;
  el.querySelector('.open').setAttribute('aria-expanded','true');pintar();
  el.scrollIntoView({block:'nearest'});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const el=b.closest('.it'),x=el&&DATA[sel].itens[el.dataset.i];
  if(b.dataset.d){sel=+b.dataset.d;montar()}
  else if(b.dataset.v){const k=b.parentNode.dataset.k;mudar(r=>r[k]=+b.dataset.v)}
  else if(b.classList.contains('open')){el.querySelector('.panel').hidden?abrir(el):fechar()}
  else if(b.classList.contains('chk'))mudar(r=>{if(r.s[x.nome]){delete r.s[x.nome];delete (r.p||{})[x.nome]}else r.s[x.nome]='f'});
  else if(b.dataset.m){const m=b.dataset.m,tira=reg().s[x.nome]===m;mudar(r=>{if(tira){delete r.s[x.nome];delete (r.p||{})[x.nome]}else r.s[x.nome]=m});if(!tira)fechar()}
  else if(b.classList.contains('fixar')){
    const inp=el.querySelector('input'),u=inp.value.trim();
    if(u&&!ytId(u)){inp.setCustomValidity('Cole o link de um vídeo do YouTube, não de uma busca.');inp.reportValidity();return}
    u?db.videos[x.nome]=u:delete db.videos[x.nome];salvar();abrir(el);
  }
});
document.addEventListener('input',e=>{
  if(e.target.type==='url')e.target.setCustomValidity('');
  const k=e.target.id;if(k==='tempo'||k==='obs')mudar(r=>r[k]=e.target.value);
});
const novo=()=>!db.inicio||(new Date(hojeKey)-new Date(db.inicio))/864e5<14;
const efetivas=x=>{const n=parseInt(x.series)||1;return /volta/.test(x.series)||!novo()?n:Math.min(n,2)};
let T=null,relogio,toque,ac,trava;
function plano(x,feitas){
  const n=(x.meta.match(/\d+/g)||[1]).map(Number),porTempo=/\d\s*(min|s)\b/.test(x.meta),
    parte=(x.meta.match(/por (\S+)/)||[])[1],alt=!porTempo&&parte&&(/Dead bug|Bird dog/.test(x.nome)||/alterne os/i.test(x.tip)),
    volta=/volta/.test(x.series),total=efetivas(x),d=parseInt(x.desc)||0,fim=volta?feitas+1:total;
  const P=[{seg:5,txt:'Prepare-se',prep:1}];
  for(let s=feitas;s<fim;s++){
    const cab=total>1?`${volta?'Volta':'Série'} ${s+1} de ${total}. `:'';
    (parte&&!alt?[1,2]:[0]).forEach(l=>{
      if(l===2)P.push({seg:7,txt:'Troque de '+parte});
      const onde=l?`${parte} ${l}. `:'';
      P.push(porTempo?{seg:n[0]*(/min/.test(x.meta)?60:1),txt:cab+onde+x.meta,obra:1}
        :{reps:n[n.length-1]*(alt?2:1),cad:/lenta/.test(x.nome)?5:4,alt,txt:cab+onde+(alt?'Alterne os lados, ':'')+x.meta});
    });
    P[P.length-1].fecha=1;
    if(d&&(volta||s+1<fim))P.push({seg:d,txt:'Descanso',desc:1});
  }
  return P;
}
function bip(f=880,dur=.15,quando=0){
  if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+quando;
  o.type='square';o.frequency.value=f;g.gain.value=.3;o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur);
}
function alarme(){[0,.25,.5].forEach(q=>bip(1046,.18,q));if(navigator.vibrate)navigator.vibrate([300,100,300])}
function falar(t){
  if(db.mudo||!window.speechSynthesis)return false;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';speechSynthesis.speak(u);return true;
}
async function acordar(){try{trava=await navigator.wakeLock.request('screen')}catch(e){}}
const passou=()=>(T.acc+(T.on?Date.now()-T.t0:0))/1000;
function numero(){
  const p=T.passos[T.n];
  if(p.reps){const v=Math.min(p.reps,Math.floor(passou()/p.cad));return p.alt?Math.ceil(v/2):v}
  const s=Math.max(0,Math.ceil(p.seg-passou()));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
const botao=(a,t)=>`<button data-t="${a}">${t}</button>`;
function desenhar(){
  const p=T.passos[T.n],dock=$('#dock');let b;
  if(T.fim)b=botao('x','Parar e fechar')+(proximo()>=0?botao('prox','Próximo exercício'):'');
  else{
    b=botao('pausa',T.on?'Pausar':'Continuar')+(p.desc?botao('mais15','+15 s'):p.seg>=600?botao('mais5','+5 min'):'')
      +botao('pula',p.reps?'Terminei a série':p.obra?'Concluir':'Pular')+botao('voz',db.mudo?'Voz desligada':'Voz ligada');
  }
  dock.className=T.x.bloco;dock.hidden=false;
  dock.innerHTML=`<div class="top"><b>${esc(T.x.nome)}</b><button data-t="x" aria-label="Fechar cronômetro">✕</button></div><p>${T.fim?'Tempo encerrado, exercício registrado':esc(p.txt)}</p><div class="num">${T.fim?'✓':numero()}</div><div class="bts">${b}</div>`;
}
function entrar(){T.acc=0;T.t0=Date.now();T.ult=null;const p=T.passos[T.n];falar(p.txt.replace(/–/g,' a ').replace(/ s\b/g,' segundos'));desenhar()}
function tic(){
  const p=T.passos[T.n],e=passou(),v=p.reps?Math.floor(e/p.cad):Math.ceil(p.seg-e);
  if(v!==T.ult){
    if(T.ult!==null&&v>0){
      if(p.reps){falar(String(p.alt?Math.ceil(v/2):v))||bip(660,.08)}
      else if(v<=3)bip();
      else if(p.seg>=600&&v===Math.floor(p.seg/2))falar('Metade do tempo');
    }
    T.ult=v;$('#dock .num').textContent=numero();
  }
  if(p.reps?v>=p.reps:e>=p.seg)avancar();
}
function avancar(){
  const p=T.passos[T.n],nome=T.x.nome;
  if(p.fecha){
    const r=db.dias[T.k];r.p[nome]=(r.p[nome]||0)+1;
    if(r.p[nome]>=efetivas(T.x))r.s[nome]=r.s[nome]||'f';
    db.inicio=db.inicio||hojeKey;salvar();pintar();
  }
  if(T.n+1<T.passos.length){if(!p.prep)alarme();T.n++;return entrar()}
  clearInterval(relogio);T.fim=true;alarme();falar('Concluído');
  if(!p.reps){let c=0;toque=setInterval(()=>{alarme();if(++c>=10)clearInterval(toque)},2000)}
  desenhar();
}
function proximo(){
  const L=DATA[T.sel].itens,r=db.dias[T.k];
  for(let o=1;o<=L.length;o++){const j=(T.i+o)%L.length;
    if(!r.s[L[j].nome]&&!(r.min||{})[L[j].bloco]&&(!/volta/.test(T.x.series)||/volta/.test(L[j].series)))return j}
  return -1;
}
function parar(){
  clearInterval(relogio);clearInterval(toque);T=null;$('#dock').hidden=true;document.body.classList.remove('tocando');
  if(window.speechSynthesis)speechSynthesis.cancel();if(trava)trava.release().catch(()=>{});
}
function tocar(i){
  parar();
  const x=DATA[sel].itens[i],k=iso(dataDe(sel)),r=db.dias[k]=db.dias[k]||{s:{}};
  r.p=r.p||{};if((r.p[x.nome]||0)>=efetivas(x))r.p[x.nome]=0;
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
  T={x,i,k,sel,n:0,on:true,passos:plano(x,r.p[x.nome]||0)};
  document.body.classList.add('tocando');acordar();
  const el=$(`.it[data-i="${i}"]`);abrir(el);el.scrollIntoView({block:'start'});
  entrar();relogio=setInterval(tic,200);
}
function pausar(){if(T.on){T.acc+=Date.now()-T.t0;T.on=false}else{T.t0=Date.now();T.on=true}desenhar()}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('play'))return tocar(+b.closest('.it').dataset.i);
  const a=b.dataset.t;if(!a||!T)return;
  if(a==='x')parar();
  else if(a==='pausa')pausar();
  else if(a==='pula'){if(!T.on)pausar();avancar()}
  else if(a==='mais15'||a==='mais5'){T.passos[T.n].seg+=a==='mais5'?300:15;$('#dock .num').textContent=numero()}
  else if(a==='voz'){db.mudo=!db.mudo;salvar();if(db.mudo&&window.speechSynthesis)speechSynthesis.cancel();desenhar()}
  else if(a==='prox'){const j=proximo();sel=T.sel;montar();tocar(j)}
});
document.addEventListener('visibilitychange',()=>{
  if(!T||T.fim)return;
  if(!document.hidden)acordar();else if(T.on&&T.passos[T.n].reps)pausar();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('.sec');if(!b)return;
  const k=iso(dataDe(sel)),r=db.dias[k]=db.dias[k]||{s:{}},s=b.dataset.s;
  r.min=r.min||{};r.min[s]=!r.min[s];salvar();
  if(r.min[s]&&$('.it.'+s+' .panel:not([hidden])'))fechar();
  pintar();
});
function iniciar(){hojeKey=iso(new Date());sel=wd();montar()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&iso(new Date())!==hojeKey)iniciar()});
iniciar();
