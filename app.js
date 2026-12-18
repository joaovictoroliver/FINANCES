
const TYPES={R:{n:'Receita',c:'#2a9d8f',p:'Receitas'},F:{n:'Gasto fixo',c:'#e76f51',p:'Gastos fixos'},V:{n:'Gasto variável',c:'#e9a820',p:'Gastos variáveis'},I:{n:'Investimento',c:'#457b9d',p:'Investimentos'}};
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DEFCATS={R:['Salário','Freelance','Aluguel recebido','13º / Bônus','Outras receitas'],F:['Moradia','Condomínio','Energia','Água','Internet/Telefone','Plano de saúde','Educação','Seguros','Transporte fixo','Assinaturas'],V:['Alimentação','Mercado','Transporte','Lazer','Saúde','Vestuário','Compras','Viagens','Presentes','Outros gastos'],I:['Renda fixa','Tesouro Direto','Ações','FIIs','Fundos','Cripto','Previdência','Reserva de emergência']};
const KEY='cf_v1';
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.tx)S={tx:[],cats:JSON.parse(JSON.stringify(DEFCATS))};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Erro ao salvar: armazenamento cheio')}};
const $=s=>document.querySelector(s);
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dbr=iso=>{const [y,m,d]=iso.split('-');return `${d}/${m}/${y}`};
let tab='add',cur={y:new Date().getFullYear(),m:new Date().getMonth()},form={type:'V',editId:null},yearSel=new Date().getFullYear();
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}
const inMonth=(y,m)=>S.tx.filter(t=>t.date.startsWith(`${y}-${pad(m+1)}`));
const sum=(a,ty)=>a.filter(t=>!ty||t.type===ty).reduce((s,t)=>s+t.amount,0);
function totals(a){const r=sum(a,'R'),f=sum(a,'F'),v=sum(a,'V'),i=sum(a,'I');return{r,f,v,i,saldo:r-f-v-i}}
function nav(){const items=[['add','＋','Lançar'],['month','📅','Mês'],['year','📊','Ano'],['cfg','⚙️','Ajustes']];
  $('#nav').innerHTML=items.map(([k,i,l])=>`<button class="${tab===k?'on':''}" onclick="go('${k}')"><span>${i}</span>${l}</button>`).join('')}
function go(t){tab=t;render();window.scrollTo(0,0)}
function render(){nav();({add:vAdd,month:vMonth,year:vYear,cfg:vCfg})[tab]()}
// ---------- Lançar
function vAdd(){
  const e=form.editId?S.tx.find(t=>t.id===form.editId):null;
  if(e&&!form.loaded){form.type=e.type;form.loaded=1}
  const cats=S.cats[form.type];
  $('#hd').textContent=e?'Editar lançamento':'Novo lançamento';
  const recent=[...S.tx].sort((a,b)=>b.id-a.id).slice(0,5);
  $('#view').innerHTML=`<div class="card"><div class="seg">${Object.keys(TYPES).map(k=>`<button style="${form.type===k?`border-color:${TYPES[k].c};background:${TYPES[k].c};color:#fff`:''}" onclick="setType('${k}')">${TYPES[k].n}</button>`).join('')}</div>
  <label>Valor (R$)</label><input id="amt" class="big" inputmode="decimal" placeholder="0,00" value="${e?String(e.amount).replace('.',','):''}">
  <label>Categoria</label><select id="cat">${cats.map(c=>`<option ${e&&e.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select>
  <label>Descrição (opcional)</label><input id="desc" placeholder="Ex.: almoço, mercado..." value="${e?esc(e.desc):''}">
  <label>Data</label><input id="dt" type="date" value="${e?e.date:today()}">
  <button class="btn" style="background:${TYPES[form.type].c}" onclick="saveTx()">${e?'Salvar alterações':'Salvar lançamento'}</button>
  ${e?'<button class="btn ghost" onclick="cancelEdit()">Cancelar</button>':''}</div>
  ${e?'':`<div class="card"><h3>Últimos lançamentos</h3>${recent.length?recent.map(rowTx).join(''):'<div class="mut">Nenhum lançamento ainda.</div>'}</div>`}`;
  if(!e)setTimeout(()=>{const a=$('#amt');a&&a.focus()},50)
}
function setType(k){form.type=k;vAdd()}
function cancelEdit(){form={type:'V',editId:null};render()}
function parseAmt(s){s=String(s).trim().replace(/[R$\s]/g,'');if(s.includes(',')){s=s.replace(/\./g,'').replace(',','.')}const n=parseFloat(s);return isFinite(n)?Math.round(n*100)/100:NaN}
function saveTx(){
  const amount=parseAmt($('#amt').value);if(!(amount>0)){toast('Informe um valor válido');return}
  const o={type:form.type,amount,cat:$('#cat').value,desc:$('#desc').value.trim(),date:$('#dt').value||today()};
  if(form.editId){const t=S.tx.find(x=>x.id===form.editId);Object.assign(t,o);form={type:o.type,editId:null};toast('Alterado ✓')}
  else{S.tx.push({id:Date.now(),...o});toast('Salvo ✓')}
  save();cur={y:+o.date.slice(0,4),m:+o.date.slice(5,7)-1};vAdd()
}
function rowTx(t){return `<div class="row" onclick="editTx(${t.id})"><span class="dot" style="background:${TYPES[t.type].c}"></span><div class="grow"><div>${esc(t.desc||t.cat)}</div><div class="mut">${dbr(t.date)} · ${esc(t.cat)}</div></div><div class="val" style="color:${TYPES[t.type].c}">${t.type==='R'?'+':'−'}${brl(t.amount)}</div></div>`}
function editTx(id){form={type:S.tx.find(t=>t.id===id).type,editId:id};tab='add';render();
  const b=document.createElement('button');b.className='btn red';b.textContent='Excluir lançamento';b.onclick=()=>{if(confirm('Excluir este lançamento?')){S.tx=S.tx.filter(t=>t.id!==id);save();cancelEdit();toast('Excluído')}};$('#view .card').appendChild(b)}
// ---------- Mês
function vMonth(){
  $('#hd').textContent='Resumo mensal';
  const a=inMonth(cur.y,cur.m),t=totals(a);
  const cats={};a.filter(x=>x.type!=='R').forEach(x=>{cats[x.cat]=(cats[x.cat]||0)+x.amount});
  const cl=Object.entries(cats).sort((x,y)=>y[1]-x[1]);const tot=cl.reduce((s,x)=>s+x[1],0);
  const pal=['#e76f51','#e9a820','#457b9d','#2a9d8f','#8e6bbf','#d4577b','#6c8e3e','#c58940','#3f8fb0','#999'];
  $('#view').innerHTML=`<div class="mon"><button onclick="mv(-1)">‹</button><b>${MESES[cur.m]} ${cur.y}</b><button onclick="mv(1)">›</button></div>
  <div class="kpis"><div class="kpi" style="background:var(--R)"><small>Receitas</small><b>${brl(t.r)}</b></div><div class="kpi" style="background:var(--F)"><small>Gastos fixos</small><b>${brl(t.f)}</b></div>
  <div class="kpi" style="background:#c98f0a"><small>Gastos variáveis</small><b>${brl(t.v)}</b></div><div class="kpi" style="background:var(--I)"><small>Investimentos</small><b>${brl(t.i)}</b></div></div>
  <div class="card" style="text-align:center"><div class="mut">Saldo do mês</div><div style="font-size:28px;font-weight:800" class="${t.saldo<0?'neg':'pos'}">${brl(t.saldo)}</div>
  <div class="mut">${t.r?`Gastou ${Math.round((t.f+t.v)/t.r*100)}% · Investiu ${Math.round(t.i/t.r*100)}% da receita`:'Sem receitas lançadas'}</div></div>
  ${cl.length?`<div class="card"><h3>Para onde foi o dinheiro</h3><canvas id="dn" height="190"></canvas>${cl.map(([k,v],i)=>`<div style="margin-top:10px"><div style="display:flex;justify-content:space-between"><span><span class="dot" style="display:inline-block;background:${pal[i%10]}"></span> ${esc(k)}</span><b>${brl(v)} <span class="mut">${Math.round(v/tot*100)}%</span></b></div><div class="bar"><i style="width:${v/cl[0][1]*100}%;background:${pal[i%10]}"></i></div></div>`).join('')}</div>`:''}
  <div class="card"><h3>Lançamentos (${a.length})</h3>${a.length?[...a].sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id).map(rowTx).join(''):'<div class="mut">Nada neste mês.</div>'}</div>`;
  if(cl.length)donut($('#dn'),cl.map(([k,v],i)=>({v,c:pal[i%10]})),brl(tot))
}
function mv(d){cur.m+=d;if(cur.m>11){cur.m=0;cur.y++}if(cur.m<0){cur.m=11;cur.y--}vMonth()}
function setup(c){const r=window.devicePixelRatio||1,w=c.clientWidth,h=+c.getAttribute('height');c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.scale(r,r);return{x,w,h}}
function donut(c,d,center){const{x,w,h}=setup(c);const tot=d.reduce((s,e)=>s+e.v,0),cx=w/2,cy=h/2,R=Math.min(w,h)/2-6;let a=-Math.PI/2;
  d.forEach(e=>{const b=a+e.v/tot*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,R,a,b);x.closePath();x.fillStyle=e.c;x.fill();a=b});
  x.beginPath();x.arc(cx,cy,R*.6,0,7);x.fillStyle=getComputedStyle(document.body).getPropertyValue('--card').trim()||'#fff';x.fill();
  x.fillStyle=getComputedStyle(document.body).color;x.font='bold 15px -apple-system,sans-serif';x.textAlign='center';x.fillText(center,cx,cy+5)}
// ---------- Ano
function vYear(){
  $('#hd').textContent='Visão anual';
  const mt=MESES.map((_,m)=>totals(inMonth(yearSel,m)));let acc=0;const accs=mt.map(t=>acc+=t.saldo);
  const T=mt.reduce((s,t)=>({r:s.r+t.r,f:s.f+t.f,v:s.v+t.v,i:s.i+t.i}),{r:0,f:0,v:0,i:0});const saldo=T.r-T.f-T.v-T.i;
  $('#view').innerHTML=`<div class="mon"><button onclick="yv(-1)">‹</button><b>${yearSel}</b><button onclick="yv(1)">›</button></div>
  <div class="card" style="text-align:center"><div class="mut">Saldo acumulado no ano</div><div style="font-size:28px;font-weight:800" class="${saldo<0?'neg':'pos'}">${brl(saldo)}</div>
  <div class="mut">Receitas ${brl(T.r)} · Gastos ${brl(T.f+T.v)} · Investido ${brl(T.i)}</div></div>
  <div class="card"><h3>Receitas x Gastos por mês</h3><canvas id="bc" height="200"></canvas><div class="mut" style="text-align:center;margin-top:6px"><span style="color:#2a9d8f">■</span> Receitas &nbsp; <span style="color:#e76f51">■</span> Gastos &nbsp; <span style="color:#457b9d">■</span> Investimentos</div></div>
  <div class="card"><h3>Saldo acumulado</h3><canvas id="lc" height="170"></canvas></div>
  <div class="card"><h3>Mês a mês</h3>${MESES.map((n,i)=>`<div class="row" onclick="cur={y:yearSel,m:${i}};go('month')"><div class="grow"><div>${n}</div><div class="mut">Rec. ${brl(mt[i].r)} · Gastos ${brl(mt[i].f+mt[i].v)}</div></div><div class="val ${mt[i].saldo<0?'neg':'pos'}">${brl(mt[i].saldo)}</div></div>`).join('')}</div>`;
  bars($('#bc'),mt);line($('#lc'),accs)
}
function yv(d){yearSel+=d;vYear()}
function bars(c,mt){const{x,w,h}=setup(c);const mx=Math.max(1,...mt.map(t=>Math.max(t.r,t.f+t.v,t.i)));const base=h-20,gw=w/12,bw=Math.max(3,gw/4);const tc=getComputedStyle(document.body).color;
  x.font='10px -apple-system,sans-serif';x.textAlign='center';
  mt.forEach((t,i)=>{[[t.r,'#2a9d8f'],[t.f+t.v,'#e76f51'],[t.i,'#457b9d']].forEach(([v,col],j)=>{const bh=v/mx*(base-8);x.fillStyle=col;x.fillRect(i*gw+gw/2+(j-1.5)*bw,base-bh,bw-1,bh)});x.fillStyle=tc;x.fillText(MESES[i].slice(0,3),i*gw+gw/2,h-5)})}
function line(c,v){const{x,w,h}=setup(c);const mn=Math.min(0,...v),mx=Math.max(1,...v),pad=14,base=h-20;const Y=s=>pad+(mx-s)/(mx-mn)*(base-pad*2);const X=i=>w/24+i*(w/12);const tc=getComputedStyle(document.body).color;
  x.strokeStyle='#999';x.lineWidth=.5;x.beginPath();x.moveTo(0,Y(0));x.lineTo(w,Y(0));x.stroke();
  x.strokeStyle='#e9a820';x.lineWidth=3;x.beginPath();v.forEach((s,i)=>i?x.lineTo(X(i),Y(s)):x.moveTo(X(i),Y(s)));x.stroke();
  x.fillStyle='#e9a820';v.forEach((s,i)=>{x.beginPath();x.arc(X(i),Y(s),3,0,7);x.fill()});
  x.fillStyle=tc;x.font='10px -apple-system,sans-serif';x.textAlign='center';MESES.forEach((m,i)=>x.fillText(m.slice(0,3),X(i),h-5))}
// ---------- Ajustes
function vCfg(){
  $('#hd').textContent='Ajustes';
  $('#view').innerHTML=`<div class="card"><h3>Exportar para Excel</h3><div class="mut">Gera um .xlsx com lançamentos, resumo anual, totais por categoria e uma aba para cada mês com dados.</div>
  <label>Ano do resumo</label><select id="xy">${[...new Set([yearSel,new Date().getFullYear(),...S.tx.map(t=>+t.date.slice(0,4))])].sort().map(y=>`<option ${y===yearSel?'selected':''}>${y}</option>`).join('')}</select>
  <button class="btn sec" onclick="exportXlsx()">📤 Exportar Excel</button></div>
  <div class="card"><h3>Backup dos dados</h3><div class="mut">Seus dados ficam só neste aparelho. Faça backup de vez em quando e antes de trocar de iPhone.</div>
  <button class="btn ghost" onclick="exportJson()">Salvar backup (.json)</button>
  <label style="margin-top:14px">Restaurar backup</label><input type="file" accept=".json,application/json" onchange="importJson(this)"></div>
  <div class="card"><h3>Categorias</h3>${Object.keys(TYPES).map(k=>`<div style="margin-bottom:10px"><b style="color:${TYPES[k].c}">${TYPES[k].p}</b><div>${S.cats[k].map((c,i)=>`<span class="tag">${esc(c)}<u onclick="delCat('${k}',${i})">✕</u></span>`).join('')}</div>
  <div style="display:flex;gap:8px;margin-top:6px"><input id="nc_${k}" placeholder="Nova categoria"><button class="btn" style="width:auto;margin:0;padding:0 18px;background:${TYPES[k].c}" onclick="addCat('${k}')">+</button></div></div>`).join('')}</div>
  <div class="card"><h3>Zona de risco</h3><button class="btn red" onclick="wipe()">Apagar todos os dados</button><div class="mut" style="margin-top:8px">${S.tx.length} lançamentos guardados.</div></div>`;
}
function addCat(k){const v=$('#nc_'+k).value.trim();if(!v)return;if(!S.cats[k].includes(v))S.cats[k].push(v);save();vCfg()}
function delCat(k,i){if(confirm('Remover a categoria? Lançamentos antigos mantêm o nome.')){S.cats[k].splice(i,1);save();vCfg()}}
function wipe(){if(confirm('Apagar TODOS os lançamentos? Não dá para desfazer.')&&confirm('Tem certeza? Faça backup antes se precisar.')){S.tx=[];save();toast('Dados apagados');vCfg()}}
async function deliver(blob,name){
  try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function exportJson(){deliver(new Blob([JSON.stringify(S)],{type:'application/json'}),`backup-financas-${today()}.json`)}
function importJson(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.tx||!d.cats)throw 0;if(confirm(`Restaurar ${d.tx.length} lançamentos? Isso substitui os dados atuais.`)){S=d;save();toast('Restaurado ✓');vCfg()}}catch(e){toast('Arquivo inválido')}};r.readAsText(f)}
function buildXlsx(year){
  const H=t=>({v:t,s:1});const order=['R','F','V','I'];const tx=[...S.tx].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
  const L=[[H('Data'),H('Tipo'),H('Categoria'),H('Descrição'),H('Valor')]];
  tx.forEach(t=>L.push([{v:t.date,t:'d',s:3},TYPES[t.type].n,t.cat,t.desc,{v:t.amount,s:2}]));
  const n=Math.max(tx.length+1,2);const rg=c=>`Lançamentos!$${c}$2:$${c}$${n+500}`;
  const sif=(ty,m)=>`SUMIFS(${rg('E')},${rg('B')},"${ty}",${rg('A')},">="&DATE(${year},${m},1),${rg('A')},"<"&DATE(${year},${m+1},1))`;
  const R=[[H('Mês'),H('Receitas'),H('Gastos fixos'),H('Gastos variáveis'),H('Investimentos'),H('Saldo'),H('Saldo acumulado')]];
  MESES.forEach((nm,i)=>{const a=inMonth(year,i),t=totals(a),r=i+2;
    R.push([nm,{f:sif('Receita',i+1),v:t.r,s:2},{f:sif('Gasto fixo',i+1),v:t.f,s:2},{f:sif('Gasto variável',i+1),v:t.v,s:2},{f:sif('Investimento',i+1),v:t.i,s:2},{f:`B${r}-C${r}-D${r}-E${r}`,v:t.saldo,s:2},{f:`SUM($F$2:F${r})`,s:2}])});
  const all=MESES.map((_,i)=>totals(inMonth(year,i)));const cs=k=>all.reduce((s,t)=>s+t[k],0);
  R.push([{v:'Total',s:4},...['B','C','D','E','F'].map((c,j)=>({f:`SUM(${c}2:${c}13)`,v:[cs('r'),cs('f'),cs('v'),cs('i'),cs('saldo')][j],s:4}))]);
  const C=[[H('Tipo'),H('Categoria'),H(`Total ${year}`)]];
  const cats={};order.forEach(k=>{cats[k]=[...S.cats[k]];S.tx.filter(t=>t.type===k).forEach(t=>{if(!cats[k].includes(t.cat))cats[k].push(t.cat)})});
  order.forEach(k=>cats[k].forEach(c=>{const v=S.tx.filter(t=>t.type===k&&t.cat===c&&t.date.startsWith(year+'-')).reduce((s,t)=>s+t.amount,0);
    C.push([TYPES[k].n,c,{f:`SUMIFS(${rg('E')},${rg('B')},"${TYPES[k].n}",${rg('C')},B${C.length+1},${rg('A')},">="&DATE(${year},1,1),${rg('A')},"<"&DATE(${year+1},1,1))`,v,s:2}])}));
  const sheets=[{name:'Resumo anual',rows:R,widths:[14,16,16,18,16,16,18]},{name:'Lançamentos',rows:L,widths:[12,16,22,32,14]},{name:'Por categoria',rows:C,widths:[16,24,16]}];
  MESES.forEach((nm,i)=>{const a=inMonth(year,i).sort((x,y)=>x.date.localeCompare(y.date));if(!a.length)return;const t=totals(a);
    const rows=[[H('Data'),H('Tipo'),H('Categoria'),H('Descrição'),H('Valor')]];a.forEach(x=>rows.push([{v:x.date,t:'d',s:3},TYPES[x.type].n,x.cat,x.desc,{v:x.amount,s:2}]));
    const de=a.length+1;rows.push([]);
    const base=rows.length+1;
    rows.push([{v:'Receitas',s:4},'','','',{f:`SUMIF(B2:B${de},"Receita",E2:E${de})`,v:t.r,s:4}]);
    rows.push([{v:'Gastos fixos',s:4},'','','',{f:`SUMIF(B2:B${de},"Gasto fixo",E2:E${de})`,v:t.f,s:4}]);
    rows.push([{v:'Gastos variáveis',s:4},'','','',{f:`SUMIF(B2:B${de},"Gasto variável",E2:E${de})`,v:t.v,s:4}]);
    rows.push([{v:'Investimentos',s:4},'','','',{f:`SUMIF(B2:B${de},"Investimento",E2:E${de})`,v:t.i,s:4}]);
    rows.push([{v:'Saldo do mês',s:4},'','','',{f:`E${base}-E${base+1}-E${base+2}-E${base+3}`,v:t.saldo,s:4}]);
    sheets.push({name:nm,rows,widths:[16,16,22,32,16]})});
  return XLSX_LITE.build(sheets)
}
function exportXlsx(){if(!S.tx.length){toast('Sem lançamentos para exportar');return}const y=+$('#xy').value;yearSel=y;deliver(buildXlsx(y),`controle-financeiro-${y}.xlsx`)}
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
render();
