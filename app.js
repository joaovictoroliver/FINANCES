
const TYPES={R:{n:'Receita',c:'var(--R)',p:'Receitas'},F:{n:'Gasto fixo',c:'var(--F)',p:'Gastos fixos'},V:{n:'Gasto variável',c:'var(--V)',p:'Gastos variáveis'},I:{n:'Investimento',c:'var(--I)',p:'Investimentos'}};
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DEFCATS={R:['Salário','Freelance','Aluguel recebido','13º / Bônus','Outras receitas'],F:['Aluguel / Financiamento','Condomínio','Energia','Água','Internet/Telefone','Plano de saúde','Educação','Seguros','Transporte fixo','Assinaturas'],V:['Alimentação','Mercado','Transporte','Lazer','Saúde','Vestuário','Compras','Viagens','Presentes','Outros gastos'],I:['Renda fixa','Tesouro Direto','Ações','FIIs','Fundos','Cripto','Previdência','Reserva de emergência']};
const PAL=['#b23a48','#8a5a00','#0f6e8c','#14795c','#8e6bbf','#d4577b','#6c8e3e','#c58940','#3f8fb0','#b5651d','#5c7a99','#999999'];
const KEY='cf_v2';
const clone=o=>JSON.parse(JSON.stringify(o));
let _u=0;const uid=()=>Date.now()*1000+(_u++%1000);
function fromV1(o){return{items:o.tx.map(t=>({id:t.id,type:t.type,date:t.date,name:t.desc||t.cat,cat:t.cat,amount:t.amount,paid:false,tpl:null})),tpls:[],cats:o.cats||clone(DEFCATS)}}
function clean(d){const num=v=>v!==null&&v!==''&&Number.isFinite(Number(v)),ok=x=>x&&num(x.id)&&['R','F','V','I'].includes(x.type)&&num(x.amount),txt=x=>{x.id=Number(x.id);x.amount=Number(x.amount);x.name=String(x.name??'');x.cat=String(x.cat??x.name);return x},M=/^\d{4}-\d\d$/;
  const n=d.items.length+(d.tpls||[]).length;
  d.items=d.items.filter(x=>ok(x)&&/^\d{4}-\d\d-\d\d$/.test(x.date)).map(x=>{x.tpl=num(x.tpl)?Number(x.tpl):null;x.par=Array.isArray(x.par)&&x.par.every(num)?x.par.map(Number):null;return txt(x)});
  d.tpls=(d.tpls||[]).filter(t=>ok(t)&&M.test(t.from)).map(t=>{t.day=Number(t.day)||1;t.to=M.test(t.to)?t.to:null;t.skip=Array.isArray(t.skip)?t.skip.filter(s=>M.test(s)):[];t.n0=num(t.n0)?Number(t.n0):null;t.total=num(t.total)?Number(t.total):null;return txt(t)});
  if(d.items.length+d.tpls.length<n)try{localStorage.setItem(KEY+'_bak',JSON.stringify(localStorage.getItem(KEY)))}catch(_){}
  return d}
function load(){let d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){try{localStorage.setItem(KEY+'_bak',localStorage.getItem(KEY))}catch(_){}}
  if(!(d&&d.items)){try{const o=JSON.parse(localStorage.getItem('cf_v1'));d=o&&o.tx?fromV1(o):null}catch(e){}}
  if(!d)d={items:[],tpls:[],cats:clone(DEFCATS)};
  clean(d);d.cats=d.cats||clone(DEFCATS);Object.keys(DEFCATS).forEach(k=>{if(!d.cats[k])d.cats[k]=clone(DEFCATS[k])});return d}
let S=load();
if(!S.v3){if(!S.cats.R.includes('Presentes'))S.cats.R.push('Presentes');S.v3=1}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Erro ao salvar: armazenamento cheio')}};
const $=s=>document.querySelector(s);
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dbr=iso=>{const [y,m,d]=iso.split('-');return `${d}/${m}/${y}`};
const ymNow=()=>today().slice(0,7);
const addM=(ym,n)=>{let [y,m]=ym.split('-').map(Number);m+=n-1;y+=Math.floor(m/12);m=((m%12)+12)%12;return `${y}-${pad(m+1)}`};
const mdiff=(a,b)=>{const[ay,am]=a.split('-').map(Number),[by,bm]=b.split('-').map(Number);return (by-ay)*12+(bm-am)};
const dateFor=(ym,day)=>{const [y,m]=ym.split('-').map(Number);return `${ym}-${pad(Math.min(day,new Date(y,m,0).getDate()))}`};
let tab='D',prevTab='D',dm='m',cur={y:new Date().getFullYear(),m:new Date().getMonth()};
const ymOf=()=>`${cur.y}-${pad(cur.m+1)}`;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}
const itemsIn=(ym,type)=>S.items.filter(i=>i.date.startsWith(ym)&&(!type||i.type===type));
const sum=a=>a.reduce((s,t)=>s+t.amount,0);
const totals=a=>{const g=k=>sum(a.filter(t=>t.type===k));const r=g('R'),f=g('F'),v=g('V'),i=g('I');return{r,f,v,i,saldo:r-f-v-i}};
const inMonth=(y,m)=>itemsIn(`${y}-${pad(m+1)}`);
function ensure(ym){if(ym>addM(ymNow(),24))return;let ch=false;
  S.tpls.forEach(t=>{if(ym<t.from||(t.to&&ym>t.to)||t.skip.includes(ym))return;
    if(S.items.some(i=>i.tpl===t.id&&i.date.startsWith(ym)))return;
    S.items.push({id:uid(),type:t.type,date:dateFor(ym,t.day),name:t.name,cat:t.cat,amount:t.amount,paid:false,tpl:t.id,par:t.total?[t.n0+mdiff(t.from,ym),t.total]:null});ch=true});
  if(ch)save()}
function setTitle(t){$('#ht').textContent=t;$('#gear').textContent=tab==='cfg'?'✕':'⚙︎'}
function gear(){if(tab==='cfg'){tab=prevTab}else{prevTab=tab;tab='cfg'}render();window.scrollTo(0,0)}
function go(t){tab=t;render();window.scrollTo(0,0)}
function nav(){const it=[['D','Início','<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'],['R','Receitas','<path d="M12 4v16M6 14l6 6 6-6"/>'],['F','Fixos','<path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4"/>'],['V','Variáveis','<path d="M5 8h14l-1 12H6zM9 8a3 3 0 016 0"/>'],['I','Investir','<path d="M4 17l6-6 4 4 6-8M15 7h5v5"/>']];
  $('#nav').innerHTML=it.map(([k,l,i])=>{const on=tab===k;const c=on?(TYPES[k]?TYPES[k].c:'var(--accent)'):'';return `<button style="${on?'color:'+c:''}" class="${on?'on':''}" onclick="go('${k}')"><span><svg viewBox="0 0 24 24">${i}</svg></span>${l}</button>`}).join('')+`<button class="side" onclick="if(tab!=='cfg')gear()"><span><svg viewBox="0 0 24 24"><path d="M4 7h16M4 17h16M9 4v6M15 14v6"/></svg></span>Ajustes</button>`}
let lastKey='',lastPos=0;
function render(){nav();$('#fab').hidden=tab==='cfg';$('#view').className=tab==='D'?'dash':tab==='cfg'?'cfg':'list';draw();$('#view').querySelectorAll('.row[onclick]').forEach(e=>e.tabIndex=0);motion()}
function motion(){const v=$('#view'),key=tab+ymOf()+dm,pos='DRFVI'.indexOf(tab)*1e6+cur.y*12+cur.m;v.classList.remove('anim');if(key===lastKey)return;
  v.style.setProperty('--dx',(pos>=lastPos?28:-28)+'px');lastKey=key;lastPos=pos;void v.offsetWidth;v.classList.add('anim');
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  v.querySelectorAll('.num').forEach(e=>{const end=e.textContent,n=Number(end.replace(/[^\d,-]/g,'').replace(',','.')),t0=performance.now();
    const f=t=>{const p=Math.max(0,Math.min(1,(t-t0)/600));e.textContent=p<1?brl(n*(1-(1-p)**3)):end;if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
function quickAdd(){openSheet('RFI'.includes(tab)?tab:'V')}
function switchType(k){const a=$('#f_amt').value,nm=$('#f_name').value,dt=$('#f_dt').value;$('#sheet').remove();openSheet(k);$('#sheet').classList.add('still');$('#f_amt').value=a;$('#f_name').value=nm;$('#f_dt').value=dt}
document.addEventListener('visibilitychange',()=>{const m=ymNow();if(!document.hidden&&m!==quickAdd.m){cur={y:+m.slice(0,4),m:+m.slice(5)-1};if(!sh)render()}quickAdd.m=m});
quickAdd.m=today().slice(0,7);
function draw(){if(tab==='cfg')vCfg();else if(tab==='D')vDash();else vList(tab)}
const monNav=()=>`<div class="mon"><button onclick="mv(-1)">‹</button><b>${MESES[cur.m]} ${cur.y}</b><button onclick="mv(1)">›</button></div>`;
function mv(d){cur.m+=d;if(cur.m>11){cur.m=0;cur.y++}if(cur.m<0){cur.m=11;cur.y--}render()}
function parseAmt(s){s=String(s).trim().replace(/[R$\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=parseFloat(s);return isFinite(n)?Math.round(n*100)/100:NaN}
function choice(msg,opts){return new Promise(res=>{const o=document.createElement('div');o.className='ov';o.style.zIndex=40;
  o.innerHTML=`<div class="dlg"><p>${msg}</p>${opts.map((t,i)=>`<button class="btn ${i===opts.length-1?'ghost':'sec'}" data-i="${i}">${t}</button>`).join('')}</div>`;
  o.onclick=e=>{const b=e.target.closest('button');if(b){o.remove();res(+b.dataset.i)}};document.body.appendChild(o)})}
// ---------- Listas por tipo
function vList(type){
  const ym=ymOf();ensure(ym);const T=TYPES[type];setTitle(T.p);
  const its=itemsIn(ym,type).sort(type==='V'?(a,b)=>b.date.localeCompare(a.date)||b.id-a.id:(a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
  const tot=sum(its),rec=sum(itemsIn(ym,'R'));let sub='';
  if(type==='F'){const pd=sum(its.filter(i=>i.paid));sub=`<div class="mut">Pago ${brl(pd)} · Pendente ${brl(tot-pd)}</div><div class="bar"><i style="width:${tot?pd/tot*100:0}%;background:var(--R)"></i></div>`}
  else if(type==='V'){const c={};its.forEach(i=>c[i.cat]=(c[i.cat]||0)+i.amount);const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];sub=`<div class="mut">${its.length} lançamentos${top?` · maior: ${esc(top[0])} (${brl(top[1])})`:''}</div>`}
  else if(type==='I'){sub=`<div class="mut">${rec?Math.round(tot/rec*100)+'% da receita do mês':'Sem receita lançada no mês'}</div>`}
  else sub=`<div class="mut">${its.length} entradas no mês</div>`;
  const pp=i=>i.par?` · 💳 ${i.par[0]}/${i.par[1]}`:'';
  const meta=i=>type==='V'?`${dbr(i.date)} · ${esc(i.cat)}${pp(i)}`:`${type==='F'?'Vence dia ':'Dia '}${i.date.slice(8)}${i.par?pp(i):(i.tpl?' · 🔁 mensal':'')}`;
  const parcT=sum(its.filter(i=>i.par));if(parcT>0)sub+=`<div class="mut">💳 Em parcelas neste mês: ${brl(parcT)}</div>`;
  const hint={R:'Cadastre seu salário e outras entradas. Marque "Repetir todo mês" para aparecerem sozinhos nos próximos meses.',F:'Cadastre aluguel, internet, assinaturas... Eles se repetem todo mês e você pode ajustar o valor quando mudar.',V:'Lance seus gastos do dia a dia: mercado, lazer, transporte...',I:'Registre seus aportes (Tesouro, ações, FIIs...).'}[type];
  $('#view').innerHTML=monNav()+`<div class="card" style="border-left:6px solid ${T.c}"><div class="mut">Total de ${T.p.toLowerCase()} no mês</div><div class="num" style="font-size:32px;font-weight:800;color:${tot?T.c:'var(--tx)'}">${brl(tot)}</div>${sub}</div>
  <div class="card">${its.length?its.map(i=>`<div class="row" onclick="openSheet('${type}',${i.id})">${type==='F'?`<button class="chkb ${i.paid?'on':''}" onclick="togglePaid(${i.id},event)">${i.paid?'✓':''}</button>`:`<span class="dot" style="background:${T.c}"></span>`}<div class="grow"><div style="${i.paid?'text-decoration:line-through;opacity:.6':''}">${esc(i.name)}${i.par?` <span class="mut">${i.par[0]}/${i.par[1]}</span>`:''}</div><div class="mut">${meta(i)}</div></div><div class="val" style="color:${T.c}">${brl(i.amount)}</div></div>`).join(''):`<div class="empty">Nenhum item neste mês.<br>${hint}</div>`}</div>`;
}
function togglePaid(id,e){e.stopPropagation();const it=S.items.find(i=>i.id===id);it.paid=!it.paid;save();render()}
// ---------- Formulário (adicionar/editar)
let sh=null;
function canon(type,name){const l=[...S.cats[type],...S.items.filter(i=>i.type===type).map(i=>i.cat)].find(x=>x.toLowerCase()===name.toLowerCase());return l||name}
function openSheet(type,id){
  const it=id?S.items.find(i=>i.id===id):null,T=TYPES[type];sh={type,id:id||null};
  const d=it?it.date:today();
  const lab={R:'Data de recebimento',F:'Vencimento',I:'Data do aporte',V:'Data'}[type];
  const nl={R:'Descrição (opcional)',F:'Nome do gasto fixo (ex.: Aluguel)',I:'Nome do investimento (ex.: Tesouro Selic)',V:'Descrição (opcional)'}[type];
  const pick=type==='V'||type==='R',cats=[...S.cats[type]];if(it&&!cats.includes(it.cat))cats.push(it.cat);const sel=it?it.cat:cats[0];
  const o=document.createElement('div');o.className='ov';o.id='sheet';
  o.innerHTML=`<div class="sheet"><h3 style="color:${T.c};font-size:17px">${it?'Editar':'Adicionar'} · ${T.n}</h3>
  ${it?'':`<div class="types">${Object.keys(TYPES).map(k=>`<button class="${k===type?'on':''}" onclick="switchType('${k}')">${TYPES[k].n}</button>`).join('')}</div>`}
  <label>Valor (R$)</label><input id="f_amt" class="big" inputmode="decimal" placeholder="0,00" value="${it?String(it.amount).replace('.',','):''}">
  <label>${nl}</label><input id="f_name" ${!pick?'list="dl"':''} value="${it?esc(it.name===it.cat&&pick?'':it.name):''}"><datalist id="dl">${S.cats[type].map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  ${pick?`<label>Categoria</label><input type="hidden" id="f_cat" value="${esc(sel||'')}"><div class="chips">${cats.map(c=>`<button class="${c===sel?'on':''}" onclick="pickCat(this)">${esc(c)}</button>`).join('')}<button class="add" onclick="newCat('${type}',this)">+ categoria</button></div>`:''}
  <label>${lab}</label><input id="f_dt" type="date" value="${d}">
  ${type==='F'||type==='V'?`<label>Parcelado? Parcela atual / total (opcional)</label><div style="display:flex;gap:8px;align-items:center"><input id="f_px" inputmode="numeric" placeholder="Atual (X)" value="${it&&it.par?it.par[0]:''}"><b>/</b><input id="f_py" inputmode="numeric" placeholder="Total (Y)" value="${it&&it.par?it.par[1]:''}"></div><div class="mut">Ex.: 3 / 10 = terceira de dez parcelas. As seguintes entram sozinhas nos próximos meses.</div>`:''}
  ${type==='F'?`<label class="chk"><input type="checkbox" id="f_paid" ${it&&it.paid?'checked':''}>Já paguei este mês</label>`:''}
  ${type!=='V'?`<label class="chk"><input type="checkbox" id="f_rep" ${it?(it.tpl?'checked':''):(type==='F'?'checked':'')}>Repetir todo mês</label><div class="mut">Desmarcar interrompe a repetição nos meses seguintes.</div>`:''}
  <button class="btn" style="background:${T.c}" onclick="saveSheet()">${it?'Salvar alterações':'Adicionar'}</button>
  <button class="btn ghost" onclick="closeSheet()">Cancelar</button>${it?'<button class="btn red" onclick="delSheet()">Excluir</button>':''}</div>`;
  o.onclick=e=>{if(e.target===o)closeSheet()};document.body.appendChild(o);
  if(!it)$('#f_amt').focus({preventScroll:true})
}
function closeSheet(){const o=$('#sheet');if(o){o.removeAttribute('id');o.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));o.classList.add('out');setTimeout(()=>o.remove(),220)}sh=null}
function stopTpl(t,ym){t.to=addM(ym,-1);S.items=S.items.filter(x=>!(x.tpl===t.id&&x.date.slice(0,7)>ym));if(t.to<t.from)S.tpls=S.tpls.filter(x=>x!==t)}
function refreshTpl(t){S.items=S.items.filter(x=>!(x.tpl===t.id&&t.to&&x.date.slice(0,7)>t.to));S.items.forEach(x=>{if(x.tpl===t.id)x.par=t.total?[t.n0+mdiff(t.from,x.date.slice(0,7)),t.total]:null})}
async function saveSheet(){
  const{type,id}=sh;const amount=parseAmt($('#f_amt').value);if(!(amount>0)){fieldErr('f_amt','Informe um valor maior que zero');return}
  let name=$('#f_name').value.trim();const date=$('#f_dt').value||today();let cat;
  if(type==='V'||type==='R'){cat=$('#f_cat').value||'Outros';if(!name)name=cat}else{if(!name){fieldErr('f_name','Informe um nome');return}name=canon(type,name);cat=name}
  const paid=type==='F'?$('#f_paid').checked:false,day=+date.slice(8,10),ym=date.slice(0,7);
  let parc=null;
  if(type==='F'||type==='V'){const px=$('#f_px').value.trim(),py=$('#f_py').value.trim();
    if(px||py){const x=parseInt(px),y=parseInt(py);if(!(x>=1&&y>=2&&x<=y&&y<=120)){fieldErr('f_py','Use atual/total, por exemplo 3/10');return}parc=[x,y]}}
  const rep=parc?true:(type!=='V'?$('#f_rep').checked:false);
  const mkTpl=()=>{const t={id:uid(),type,name,cat,amount,day,from:ym,to:parc?addM(ym,parc[1]-parc[0]):null,skip:[],n0:parc?parc[0]:null,total:parc?parc[1]:null};S.tpls.push(t);return t.id};
  if(!id){const it={id:uid(),type,date,name,cat,amount,paid,tpl:null,par:parc};if(rep)it.tpl=mkTpl();S.items.push(it);toast(parc?'Parcelado adicionado ✓':'Adicionado ✓')}
  else{const it=S.items.find(i=>i.id===id),oldYm=it.date.slice(0,7),t=it.tpl?S.tpls.find(x=>x.id===it.tpl):null;
    if(t&&rep){const bak=clone(t);
      if(parc){const n0=parc[0]-mdiff(t.from,ym);if(n0<1){toast('Parcela inconsistente com o início da série');return}t.n0=n0;t.total=parc[1];t.to=addM(t.from,t.total-n0)}
      else if(t.total){t.n0=null;t.total=null;t.to=null}
      if(ym!==oldYm)t.skip.push(oldYm);
      if(amount!==it.amount||name!==it.name||day!==t.day||cat!==it.cat){
        const c=await choice('Aplicar a alteração também aos próximos meses?',['Só este mês','Este e os próximos meses','Voltar']);if(c===2){Object.assign(t,bak);return}
        if(c===1){Object.assign(t,{name,cat,amount,day});S.items.forEach(x=>{if(x.tpl===t.id&&x.date.slice(0,7)>ym&&!x.paid){Object.assign(x,{name,cat,amount,date:dateFor(x.date.slice(0,7),day)})}})}
      }
    }else if(t&&!rep){stopTpl(t,oldYm);it.tpl=null}
    else if(!t&&rep){it.tpl=mkTpl()}
    Object.assign(it,{date,name,cat,amount,paid});
    if(it.tpl){const tt=S.tpls.find(x=>x.id===it.tpl);if(tt)refreshTpl(tt)}else it.par=null;
    toast('Salvo ✓')}
  if(!id)cur={y:+ym.slice(0,4),m:+ym.slice(5)-1};
  save();closeSheet();render()
}
async function delSheet(){
  const it=S.items.find(i=>i.id===sh.id),t=it.tpl?S.tpls.find(x=>x.id===it.tpl):null,ym=it.date.slice(0,7);
  if(t){const c=await choice(it.par?`Esta é a parcela ${it.par[0]}/${it.par[1]}. Remover:`:'Este item se repete todo mês. Remover:',[it.par?'Só esta parcela':'Só este mês',it.par?'Esta e as próximas parcelas':'Este e os próximos meses','Voltar']);if(c===2)return;
    if(c===0)t.skip.push(ym);else stopTpl(t,ym)}
  else if(!confirm('Excluir este item?'))return;
  S.items=S.items.filter(x=>x.id!==it.id);save();closeSheet();toast('Excluído');render()
}
// ---------- Gráficos
function setup(c){const r=window.devicePixelRatio||1,w=c.clientWidth,h=+c.getAttribute('height');c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.scale(r,r);return{x,w,h}}
function donut(c,d,center){const{x,w,h}=setup(c);const tot=d.reduce((s,e)=>s+e.v,0)||1,cx=w/2,cy=h/2,R=Math.min(w,h)/2-6;let a=-Math.PI/2;
  d.forEach(e=>{const b=a+e.v/tot*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,R,a,b);x.closePath();x.fillStyle=e.c;x.fill();a=b});
  x.beginPath();x.arc(cx,cy,R*.6,0,7);x.fillStyle=getComputedStyle(document.body).getPropertyValue('--card').trim()||'#fff';x.fill();
  x.fillStyle=getComputedStyle(document.body).color;x.font='bold 15px -apple-system,sans-serif';x.textAlign='center';x.fillText(center,cx,cy+5)}
function bars(c,mt){const{x,w,h}=setup(c);const mx=Math.max(1,...mt.map(t=>Math.max(t.r,t.f+t.v,t.i)));const base=h-20,gw=w/12,bw=Math.max(3,gw/4);const tc=getComputedStyle(document.body).color;
  x.font='10px -apple-system,sans-serif';x.textAlign='center';
  mt.forEach((t,i)=>{[[t.r,cv('R')],[t.f+t.v,cv('F')],[t.i,cv('I')]].forEach(([v,col],j)=>{const bh=v/mx*(base-8);x.fillStyle=col;x.fillRect(i*gw+gw/2+(j-1.5)*bw,base-bh,bw-1,bh)});x.fillStyle=tc;x.fillText(MESES[i].slice(0,3),i*gw+gw/2,h-5)})}
function line(c,v){const{x,w,h}=setup(c);const mn=Math.min(0,...v),mx=Math.max(1,...v),p=14,base=h-20;const Y=s=>p+(mx-s)/(mx-mn)*(base-p*2);const X=i=>w/24+i*(w/12);const tc=getComputedStyle(document.body).color;
  x.strokeStyle='#999';x.lineWidth=.5;x.beginPath();x.moveTo(0,Y(0));x.lineTo(w,Y(0));x.stroke();
  x.strokeStyle=cv('V');x.lineWidth=3;x.beginPath();v.forEach((s,i)=>i?x.lineTo(X(i),Y(s)):x.moveTo(X(i),Y(s)));x.stroke();
  x.fillStyle=cv('V');v.forEach((s,i)=>{x.beginPath();x.arc(X(i),Y(s),3,0,7);x.fill()});
  x.fillStyle=tc;x.font='10px -apple-system,sans-serif';x.textAlign='center';MESES.forEach((m,i)=>x.fillText(m.slice(0,3),X(i),h-5))}
function catList(a){const c={};a.filter(i=>i.type==='F'||i.type==='V').forEach(i=>c[i.cat]=(c[i.cat]||0)+i.amount);let l=Object.entries(c).sort((x,y)=>y[1]-x[1]);
  if(l.length>10){const rest=l.slice(9).reduce((s,e)=>s+e[1],0);l=[...l.slice(0,9),['Outras',rest]]}return l}
function legend(l,pal){const tot=l.reduce((s,e)=>s+e[1],0)||1;return l.map(([k,v],i)=>`<div style="margin-top:10px"><div style="display:flex;justify-content:space-between;gap:8px"><span><span class="dot" style="display:inline-block;background:${pal[i%pal.length]}"></span> ${esc(k)}</span><b style="white-space:nowrap">${brl(v)} <span class="mut">${Math.round(v/tot*100)}%</span></b></div><div class="bar"><i style="width:${v/l[0][1]*100}%;background:${pal[i%pal.length]}"></i></div></div>`).join('')}
const delta=(a,b)=>!b?(a?'novo':'—'):`${a>=b?'▲':'▼'} ${Math.abs(Math.round((a-b)/b*100))}%`;
// ---------- Dashboard
function setDm(x){dm=x;render()}
function yv(d){cur.y+=d;render()}
function vDash(){
  setTitle('Dashboard');
  const tg=`<div class="seg"><button class="${dm==='m'?'on':''}" onclick="setDm('m')">Mensal</button><button class="${dm==='y'?'on':''}" onclick="setDm('y')">Anual</button></div>`;
  if(dm==='m'){
    const ym=ymOf();ensure(ym);const a=itemsIn(ym),t=totals(a),pt=totals(itemsIn(addM(ym,-1))),cl=catList(a),gastos=t.f+t.v;
    const fx=a.filter(i=>i.type==='F'),fp=sum(fx.filter(i=>i.paid));
    $('#view').innerHTML=tg+monNav()+`<div class="card hero"><div class="mut">Saldo do mês</div><div style="font-size:28px;font-weight:800" class="num ${t.saldo<0?'neg':'pos'}">${brl(t.saldo)}</div><div class="mut">${t.r?`Gastou ${Math.round(gastos/t.r*100)}% · Investiu ${Math.round(t.i/t.r*100)}% da receita`:'Sem receitas lançadas'}</div>${regua(t)}</div>
    <div class="kpis"><div class="kpi" style="--c:var(--R)"><small>Receitas</small><b class="num">${brl(t.r)}</b></div><div class="kpi" style="--c:var(--F)"><small>Gastos fixos</small><b class="num">${brl(t.f)}</b></div><div class="kpi" style="--c:var(--V)"><small>Gastos variáveis</small><b class="num">${brl(t.v)}</b></div><div class="kpi" style="--c:var(--I)"><small>Investimentos</small><b class="num">${brl(t.i)}</b></div></div>
    ${a.length?`<div class="card"><h3>Últimos lançamentos</h3>${[...a].sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id).slice(0,4).map(i=>`<div class="row" onclick="openSheet('${i.type}',${i.id})"><span class="dot" style="background:${TYPES[i.type].c}"></span><div class="grow"><div>${esc(i.name)}</div><div class="mut">${dbr(i.date)}</div></div><div class="val">${i.type==='R'?'+':'−'} ${brl(i.amount)}</div></div>`).join('')}</div>`:''}
    ${t.saldo<0?`<div class="card neg">As saídas passaram a receita em ${brl(-t.saldo)}.</div>`:''}
    ${cl.length?`<div class="card"><h3>Gastos por categoria</h3><canvas id="d2" height="190"></canvas>${legend(cl,PAL)}</div>`:''}
    ${fx.length?`<div class="card"><h3>Gastos fixos pagos</h3><div class="mut">${fx.filter(i=>i.paid).length} de ${fx.length} · ${brl(fp)} de ${brl(t.f)}</div><div class="bar" style="height:12px"><i style="width:${t.f?fp/t.f*100:0}%;background:var(--R)"></i></div></div>`:''}
    <div class="card"><h3>Comparado com ${MESES[(cur.m+11)%12]}</h3>${[['Receitas',t.r,pt.r],['Gastos fixos',t.f,pt.f],['Gastos variáveis',t.v,pt.v],['Investimentos',t.i,pt.i]].map(([n,x,y])=>`<div class="row"><div class="grow">${n}<div class="mut">antes: ${brl(y)}</div></div><div class="val">${brl(x)} <span class="mut">${delta(x,y)}</span></div></div>`).join('')}</div>`;
    if(cl.length)donut($('#d2'),cl.map(([k,v],i)=>({v,c:PAL[i%PAL.length]})),brl(gastos));
  }else{
    for(let i=0;i<12;i++)ensure(`${cur.y}-${pad(i+1)}`);
    const mt=MESES.map((_,m)=>totals(inMonth(cur.y,m)));let acc=0;const accs=mt.map(t=>acc+=t.saldo);
    const T=mt.reduce((s,t)=>({r:s.r+t.r,f:s.f+t.f,v:s.v+t.v,i:s.i+t.i}),{r:0,f:0,v:0,i:0});const gastos=T.f+T.v,saldo=T.r-gastos-T.i;
    const act=mt.filter(t=>t.f+t.v>0).length,gm=mt.map(t=>t.f+t.v),mx=Math.max(...gm),cl=catList(S.items.filter(i=>i.date.startsWith(cur.y+'-')));
    $('#view').innerHTML=tg+`<div class="mon"><button onclick="yv(-1)">‹</button><b>${cur.y}</b><button onclick="yv(1)">›</button></div>
    <div class="card" style="text-align:center;border-top:6px solid var(--F)"><div class="mut">Gasto total no ano (fixos + variáveis)</div><div style="font-size:32px;font-weight:800;color:var(--F)">${brl(gastos)}</div>
    <div class="mut">${act?`Média de ${brl(gastos/act)} por mês (${act} ${act>1?'meses':'mês'} com gastos)`:'Sem gastos lançados'}${mx>0?` · mês mais caro: ${MESES[gm.indexOf(mx)]} (${brl(mx)})`:''}</div></div>
    <div class="kpis"><div class="kpi" style="--c:var(--R)"><small>Receitas no ano</small><b class="num">${brl(T.r)}</b></div><div class="kpi" style="--c:var(--I)"><small>Investido no ano</small><b class="num">${brl(T.i)}</b></div><div class="kpi" style="--c:var(--F)"><small>Fixos no ano</small><b class="num">${brl(T.f)}</b></div><div class="kpi" style="--c:var(--V)"><small>Variáveis no ano</small><b class="num">${brl(T.v)}</b></div></div>
    <div class="card" style="text-align:center"><div class="mut">Saldo do ano</div><div style="font-size:26px;font-weight:800" class="${saldo<0?'neg':'pos'}">${brl(saldo)}</div></div>
    <div class="card"><h3>Mês a mês</h3><canvas id="y1" height="200"></canvas><div class="mut" style="text-align:center;margin-top:6px"><span style="color:var(--R)">■</span> Receitas &nbsp; <span style="color:var(--F)">■</span> Gastos &nbsp; <span style="color:var(--I)">■</span> Investimentos</div></div>
    <div class="card"><h3>Saldo acumulado</h3><canvas id="y2" height="170"></canvas></div>
    ${cl.length?`<div class="card"><h3>Gastos por categoria no ano</h3><canvas id="y3" height="190"></canvas>${legend(cl,PAL)}</div>`:''}
    <div class="card"><h3>Detalhe por mês</h3>${MESES.map((n,i)=>`<div class="row" onclick="cur.m=${i};dm='m';render()"><div class="grow"><div>${n}</div><div class="mut">Rec. ${brl(mt[i].r)} · Gastos ${brl(mt[i].f+mt[i].v)}</div></div><div class="val ${mt[i].saldo<0?'neg':'pos'}">${brl(mt[i].saldo)}</div></div>`).join('')}</div>
    <div class="mut" style="text-align:center">Meses futuros incluem os valores previstos dos itens que se repetem todo mês.</div>`;
    bars($('#y1'),mt);line($('#y2'),accs);if(cl.length)donut($('#y3'),cl.map(([k,v],i)=>({v,c:PAL[i%PAL.length]})),brl(gastos));
  }
}
// ---------- Ajustes
function vCfg(){
  setTitle('Ajustes');
  $('#view').innerHTML=`<div class="card"><h3>Exportar para Excel</h3><div class="mut">Gera um .xlsx com lançamentos, resumo anual, totais por categoria e uma aba para cada mês com dados.</div>
  <label>Ano do resumo</label><select id="xy">${[...new Set([cur.y,new Date().getFullYear(),...S.items.map(t=>+t.date.slice(0,4))])].sort().map(y=>`<option ${y===cur.y?'selected':''}>${y}</option>`).join('')}</select>
  <button class="btn sec" onclick="exportXlsx()">📤 Exportar Excel</button></div>
  <div class="card"><h3>Backup dos dados</h3><div class="mut">Seus dados ficam só neste aparelho. Faça backup de vez em quando e antes de trocar de iPhone.</div>
  <button class="btn ghost" onclick="exportJson()">Salvar backup (.json)</button>
  <label style="margin-top:14px">Restaurar backup</label><input type="file" accept=".json,application/json" onchange="importJson(this)"></div>
  <div class="card"><h3>Categorias e sugestões</h3><div class="mut" style="margin-bottom:8px">Em Variáveis e Receitas, são as categorias do formulário. Em Fixos e Investimentos, viram sugestões de nome.</div>${Object.keys(TYPES).map(k=>`<div style="margin-bottom:12px"><b style="color:${TYPES[k].c}">${TYPES[k].p}</b><div>${S.cats[k].map((c,i)=>`<span class="tag">${esc(c)}<u onclick="delCat('${k}',${i})">✕</u></span>`).join('')}</div>
  <div style="display:flex;gap:8px;margin-top:6px"><input id="nc_${k}" placeholder="Novo item"><button class="btn" style="width:auto;margin:0;padding:0 18px;background:${TYPES[k].c}" onclick="addCat('${k}')">+</button></div></div>`).join('')}</div>
  <div class="card"><h3>Zona de risco</h3><button class="btn red" onclick="wipe()">Apagar todos os dados</button><div class="mut" style="margin-top:8px">${S.items.length} itens guardados.</div></div>`;
}
function addCat(k){const v=$('#nc_'+k).value.trim();if(!v)return;if(!S.cats[k].includes(v))S.cats[k].push(v);save();vCfg()}
function delCat(k,i){if(confirm('Remover da lista? Itens já lançados mantêm o nome.')){S.cats[k].splice(i,1);save();vCfg()}}
function wipe(){if(confirm('Apagar TODOS os dados? Não dá para desfazer.')&&confirm('Tem certeza? Faça backup antes se precisar.')){S.items=[];S.tpls=[];save();toast('Dados apagados');vCfg()}}
async function deliver(blob,name){
  try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function exportJson(){deliver(new Blob([JSON.stringify(S)],{type:'application/json'}),`backup-financas-${today()}.json`)}
function importJson(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{let d=JSON.parse(r.result);if(d.tx&&!d.items)d=fromV1(d);if(!d.items||!d.cats)throw 0;clean(d);if(confirm(`Restaurar ${d.items.length} itens? Isso substitui os dados atuais.`)){S=clean(d);save();toast('Restaurado ✓');vCfg()}}catch(e){toast('Arquivo inválido')}};r.readAsText(f)}
function buildXlsx(year){
  const H=t=>({v:t,s:1});const order=['R','F','V','I'];const tx=[...S.items].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
  const L=[[H('Data'),H('Tipo'),H('Categoria'),H('Descrição'),H('Valor')]];
  tx.forEach(t=>L.push([{v:t.date,t:'d',s:3},TYPES[t.type].n,t.cat,t.name+(t.par?` (${t.par[0]}/${t.par[1]})`:''),{v:t.amount,s:2}]));
  const n=Math.max(tx.length+1,2);const rg=c=>`Lançamentos!$${c}$2:$${c}$${n+500}`;
  const sif=(ty,m)=>`SUMIFS(${rg('E')},${rg('B')},"${ty}",${rg('A')},">="&DATE(${year},${m},1),${rg('A')},"<"&DATE(${year},${m+1},1))`;
  const R=[[H('Mês'),H('Receitas'),H('Gastos fixos'),H('Gastos variáveis'),H('Investimentos'),H('Saldo'),H('Saldo acumulado')]];
  MESES.forEach((nm,i)=>{const t=totals(inMonth(year,i)),r=i+2;
    R.push([nm,{f:sif('Receita',i+1),v:t.r,s:2},{f:sif('Gasto fixo',i+1),v:t.f,s:2},{f:sif('Gasto variável',i+1),v:t.v,s:2},{f:sif('Investimento',i+1),v:t.i,s:2},{f:`B${r}-C${r}-D${r}-E${r}`,v:t.saldo,s:2},{f:`SUM($F$2:F${r})`,s:2}])});
  const all=MESES.map((_,i)=>totals(inMonth(year,i)));const cs=k=>all.reduce((s,t)=>s+t[k],0);
  R.push([{v:'Total',s:4},...['B','C','D','E','F'].map((c,j)=>({f:`SUM(${c}2:${c}13)`,v:[cs('r'),cs('f'),cs('v'),cs('i'),cs('saldo')][j],s:4}))]);
  const C=[[H('Tipo'),H('Categoria'),H(`Total ${year}`)]];
  const cats={};order.forEach(k=>{cats[k]=[...S.cats[k]];S.items.filter(t=>t.type===k).forEach(t=>{if(!cats[k].includes(t.cat))cats[k].push(t.cat)})});
  order.forEach(k=>cats[k].forEach(c=>{const v=S.items.filter(t=>t.type===k&&t.cat===c&&t.date.startsWith(year+'-')).reduce((s,t)=>s+t.amount,0);
    C.push([TYPES[k].n,c,{f:`SUMIFS(${rg('E')},${rg('B')},"${TYPES[k].n}",${rg('C')},B${C.length+1},${rg('A')},">="&DATE(${year},1,1),${rg('A')},"<"&DATE(${year+1},1,1))`,v,s:2}])}));
  const sheets=[{name:'Resumo anual',rows:R,widths:[14,16,16,18,16,16,18]},{name:'Lançamentos',rows:L,widths:[12,16,22,32,14]},{name:'Por categoria',rows:C,widths:[16,24,16]}];
  MESES.forEach((nm,i)=>{const a=inMonth(year,i).sort((x,y)=>x.date.localeCompare(y.date));if(!a.length)return;const t=totals(a);
    const rows=[[H('Data'),H('Tipo'),H('Categoria'),H('Descrição'),H('Valor')]];a.forEach(x=>rows.push([{v:x.date,t:'d',s:3},TYPES[x.type].n,x.cat,x.name+(x.par?` (${x.par[0]}/${x.par[1]})`:''),{v:x.amount,s:2}]));
    const de=a.length+1;rows.push([]);const base=rows.length+1;
    rows.push([{v:'Receitas',s:4},'','','',{f:`SUMIF(B2:B${de},"Receita",E2:E${de})`,v:t.r,s:4}]);
    rows.push([{v:'Gastos fixos',s:4},'','','',{f:`SUMIF(B2:B${de},"Gasto fixo",E2:E${de})`,v:t.f,s:4}]);
    rows.push([{v:'Gastos variáveis',s:4},'','','',{f:`SUMIF(B2:B${de},"Gasto variável",E2:E${de})`,v:t.v,s:4}]);
    rows.push([{v:'Investimentos',s:4},'','','',{f:`SUMIF(B2:B${de},"Investimento",E2:E${de})`,v:t.i,s:4}]);
    rows.push([{v:'Saldo do mês',s:4},'','','',{f:`E${base}-E${base+1}-E${base+2}-E${base+3}`,v:t.saldo,s:4}]);
    sheets.push({name:nm,rows,widths:[16,16,22,32,16]})});
  return XLSX_LITE.build(sheets)
}
function exportXlsx(){if(!S.items.length){toast('Sem lançamentos para exportar');return}const y=+$('#xy').value;cur.y=y;deliver(buildXlsx(y),`controle-financeiro-${y}.xlsx`)}
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
render();
function regua(t){const out=t.f+t.v+t.i,base=Math.max(t.r,out);if(!base)return'';
  const p=[['Fixos',t.f,'F'],['Variáveis',t.v,'V'],['Investido',t.i,'I'],['Sobra',Math.max(0,t.saldo),'R']].filter(x=>x[1]>0);
  return `<div class="regua">${p.map(([n,v,k])=>`<i style="flex:${v};background:var(--${k})"></i>`).join('')}</div><div class="leg">${p.map(([n,v,k])=>`<span><em style="background:var(--${k})"></em>${n} <b>${brl(v)}</b> ${Math.round(v/base*100)}%</span>`).join('')}</div>`}
function fieldErr(id,msg){document.querySelectorAll('.err').forEach(e=>e.remove());const f=$('#'+id),e=document.createElement('div');e.className='err';e.setAttribute('role','alert');e.textContent=msg;f.after(e);f.focus()}
addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.row'))e.target.click();if(e.key==='Escape'&&!$('.dlg'))closeSheet()});
let lastW=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lastW&&tab==='D'){lastW=innerWidth;render()}});
function pickCat(b){$('#f_cat').value=b.textContent;[...b.parentNode.children].forEach(x=>x.classList.toggle('on',x===b))}
function newCat(type,add){const n=(prompt('Nome da nova categoria')||'').trim();if(!n)return;const c=canon(type,n);if(!S.cats[type].includes(c)){S.cats[type].push(c);save()}
  let b=[...add.parentNode.children].find(x=>x!==add&&x.textContent===c);if(!b){b=document.createElement('button');b.textContent=c;b.onclick=()=>pickCat(b);add.before(b)}pickCat(b)}
const cv=k=>getComputedStyle(document.documentElement).getPropertyValue('--'+k).trim();
let lastY=0;addEventListener('scroll',()=>{$('#fab').classList.toggle('away',innerWidth<900&&scrollY>lastY&&scrollY>60);lastY=scrollY},{passive:true});
