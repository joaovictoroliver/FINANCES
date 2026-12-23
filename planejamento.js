'use strict';
// Grupo 1, orçamento, busca, previsto x realizado, metas e carteira
(()=>{
const nv=v=>Number.isFinite(Number(v))?Number(v):0;
function norm(){S.budgets=Object.fromEntries(Object.entries(S.budgets||{}).map(([k,v])=>[k,nv(v)]));
  S.goals=(Array.isArray(S.goals)?S.goals:[]).map(g=>({id:nv(g.id),name:String(g.name),target:nv(g.target),saved:nv(g.saved)}));
  S.rend=(Array.isArray(S.rend)?S.rend:[]).map(r=>({date:String(r.date),v:nv(r.v)}))}
const card=(t,h)=>`<div class="card extra"><h3>${t}</h3>${h}</div>`;
const bar=(a,b)=>`<div class="bar"><i style="width:${b?Math.min(100,a/b*100):0}%;background:var(--${a>b?'F':'R'})"></i></div>`;
const row=(a,b,attr='')=>`<div class="row" ${attr}><div class="grow">${a}</div><div class="val">${b}</div></div>`;
const ask=(msg,def='')=>{const s=prompt(msg,def);if(s===null)return null;const n=parseAmt(s);if(!(n>=0)){toast('Valor inválido');return null}return n};
const done=()=>{save();render()};

window.setBudget=i=>{const c=S.cats.V[i],n=ask(`Limite mensal para ${c} (0 remove)`,String(S.budgets[c]||'').replace('.',','));if(n===null)return;if(n)S.budgets[c]=n;else delete S.budgets[c];done()};
window.newGoal=()=>{const name=(prompt('Nome da meta')||'').trim();if(!name)return;const target=ask('Valor desejado');if(!target)return;S.goals.push({id:Date.now(),name,target,saved:0});done()};
window.editGoal=id=>{const g=S.goals.find(x=>x.id===id),n=ask(`Quanto já está guardado para ${g.name}? (0 remove a meta)`,String(g.saved).replace('.',','));if(n===null)return;
  if(n)g.saved=n;else if(confirm('Remover esta meta?'))S.goals=S.goals.filter(x=>x!==g);done()};
window.addRend=()=>{const v=ask('Rendimento recebido');if(!v)return;S.rend.push({date:today(),v});done()};
window.addResgate=()=>{const v=ask('Valor resgatado');if(!v)return;if(!S.cats.R.includes('Resgate'))S.cats.R.push('Resgate');
  S.items.push({id:Date.now()*1000,type:'R',name:'Resgate',cat:'Resgate',amount:v,date:today(),tpl:null,par:null,paid:false});done();toast('Resgate lançado nas receitas')};

function home(){const a=inMonth(cur.y,cur.m),t=totals(a),p=new Date(cur.y,cur.m-1,1),q=totals(inMonth(p.getFullYear(),p.getMonth())),out=t.f+t.v,old=q.f+q.v;
  let h='';
  if(S.items.length&&(!S.lastBackup||Date.now()-nv(S.lastBackup)>30*864e5))h+=card('Faça um backup','<div class="mut">Seus dados ficam só neste aparelho.</div><button class="btn sec" onclick="exportJson()">Salvar backup</button>');
  if(old)h+=card('Comparado ao mês anterior',`<div>Gastos ${Math.abs(Math.round((out-old)/old*100))}% ${out>old?'maiores':'menores'} (${brl(old)} antes)</div>`);
  const due=a.filter(i=>i.type==='F'&&!i.paid).sort((x,y)=>x.date.localeCompare(y.date));
  if(due.length)h+=card('Contas a vencer',due.map(i=>row(`${esc(i.name)}<div class="mut ${i.date<today()?'neg':''}">${i.date<today()?'Atrasada · ':''}${dbr(i.date)}</div>`,brl(i.amount),`onclick="openSheet('F',${i.id})"`)).join(''));
  h+=card('Orçamento por categoria',S.cats.V.map((c,i)=>{const spent=sum(a.filter(x=>x.type==='V'&&x.cat===c)),lim=S.budgets[c];
    return row(`${esc(c)}<div class="mut ${lim&&spent>lim*.8?'neg':''}">${lim?`${brl(spent)} de ${brl(lim)}${spent>lim?' · estourado':spent>lim*.8?' · perto do limite':''}`:'Tocar para definir limite'}</div>${lim?bar(spent,lim):''}`,'',`onclick="setBudget(${i})"`)}).join(''));
  return h}
function year(){const a=S.items.filter(i=>i.date.startsWith(cur.y+'-')),real=i=>i.date<=today()&&(i.type!=='F'||i.paid);
  const x=totals(a.filter(real)),y=totals(a.filter(i=>!real(i)));
  return card('Realizado x previsto',[['Receitas','r'],['Fixos','f'],['Variáveis','v'],['Investimentos','i']].map(([n,k])=>row(n,`${brl(x[k])}<div class="mut">previsto ${brl(y[k])}</div>`)).join(''))}
function invest(){const inv=sum(S.items.filter(i=>i.type==='I'&&i.date<=today())),res=sum(S.items.filter(i=>i.type==='R'&&i.cat==='Resgate'&&i.date<=today())),ren=S.rend.reduce((s,r)=>s+r.v,0);
  return card('Carteira',row('Aportado',brl(inv))+row('Rendimentos',brl(ren))+row('Resgatado',brl(res))+row('<b>Saldo investido</b>',brl(inv+ren-res))+'<button class="btn sec" onclick="addRend()">Registrar rendimento</button><button class="btn ghost" onclick="addResgate()">Registrar resgate</button>')+
  card('Metas',S.goals.map(g=>row(`${esc(g.name)}<div class="mut">${brl(g.saved)} de ${brl(g.target)} · faltam ${brl(Math.max(0,g.target-g.saved))}</div><div class="bar"><i style="width:${g.target?Math.min(100,g.saved/g.target*100):0}%;background:var(--R)"></i></div>`,'',`onclick="editGoal(${g.id})"`)).join('')+'<button class="btn ghost" onclick="newGoal()">Nova meta</button>')}

window.search=q=>{const out=$('#found'),k=q.trim().toLowerCase();out.innerHTML=!k?'':S.items.filter(i=>i.type===tab&&`${i.name} ${i.cat} ${brl(i.amount)} ${dbr(i.date)}`.toLowerCase().includes(k))
  .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50).map(i=>row(`${esc(i.name)}<div class="mut">${esc(i.cat)} · ${dbr(i.date)}</div>`,brl(i.amount),`tabindex="0" onclick="openSheet('${i.type}',${i.id})"`)).join('')||'<div class="empty">Nada encontrado.</div>'};

const base=draw;
draw=function(){base();norm();const v=$('#view');
  if(tab==='D')v.insertAdjacentHTML('beforeend',dm==='m'?home():year());
  else if('RFVI'.includes(tab)){const s=totals(inMonth(cur.y,cur.m)).saldo;
    v.insertAdjacentHTML('beforeend',`<div class="card extra"><div class="mut">Disponível após saídas</div><b class="${s<0?'neg':'pos'}">${brl(s)}</b><input type="search" aria-label="Buscar em todos os meses" placeholder="Buscar em todos os meses" oninput="search(this.value)"><div id="found"></div></div>`+(tab==='I'?invest():''))}};

const del=delSheet;
delSheet=async function(){const before=clone(S);await del();
  const ids=new Set(S.items.map(i=>i.id)),gone=before.items.filter(i=>!ids.has(i.id));if(!gone.length)return;
  document.querySelector('.undo')?.remove();const b=document.createElement('button');b.className='undo';b.textContent='Excluído · Desfazer';
  b.onclick=()=>{S.items.push(...gone.filter(g=>!S.items.some(i=>i.id===g.id)));
    before.tpls.forEach(t=>{if(!gone.some(g=>g.tpl===t.id))return;const n=S.tpls.findIndex(x=>x.id===t.id);n<0?S.tpls.push(t):S.tpls[n]=t});b.remove();done()};
  document.body.append(b);setTimeout(()=>b.remove(),20000)};
const exp=exportJson;
exportJson=function(){S.lastBackup=Date.now();save();return exp()};
lastKey='';render();
})();
