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
  const novo=!db.inicio||(new Date(hojeKey)-new Date(db.inicio))/864e5<14;
  $('#aviso').textContent=!podeSalvar?'Este navegador não está deixando salvar. Saia do modo anônimo e abra de novo.':novo?'Nas primeiras 2 semanas, faça 2 séries por exercício, mesmo onde indica 3.':'';
  $('#aviso').hidden=!$('#aviso').textContent;
}
const meta=x=>[x.series==='—'?'':/^\d+$/.test(x.series)?x.series+' séries':x.series,x.meta,x.desc==='—'?'':x.desc==='Sem descanso'?'sem descanso':'descanso '+x.desc].filter(Boolean).join(', ');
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
    const h=x.bloco!==bloco?`<h2 class="${bloco=x.bloco}"><i></i>${bloco}</h2>`:'';
    return h+`<article class="it ${x.bloco}" data-i="${i}"><div class="row"><button class="chk" aria-label="Marcar ${esc(x.nome)} como feito">✓</button><button class="open" aria-expanded="false"><span><b>${esc(x.nome)}</b><small></small></span><em aria-hidden="true">${x.url?'▶':'▾'}</em></button></div><div class="panel" hidden></div></article>`;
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
    el.querySelector('small').textContent=(m?(m==='a'?'Adaptado. ':'Feito. '):'')+meta(x);
    el.querySelector('.chk').setAttribute('aria-pressed',!!m);
    el.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('sel',b.dataset.m===m));
  });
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
  else if(b.classList.contains('chk'))mudar(r=>r.s[x.nome]?delete r.s[x.nome]:r.s[x.nome]='f');
  else if(b.dataset.m){const m=b.dataset.m,tira=reg().s[x.nome]===m;mudar(r=>tira?delete r.s[x.nome]:r.s[x.nome]=m);if(!tira)fechar()}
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
function iniciar(){hojeKey=iso(new Date());sel=wd();montar()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&iso(new Date())!==hojeKey)iniciar()});
iniciar();
