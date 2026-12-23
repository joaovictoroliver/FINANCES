# Uso: pip install playwright && playwright install chromium && python testes.py
import asyncio,functools,http.server,threading
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(Q,directory='.'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(service_workers='block');pg=await c.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.accept('100' if d.type=='prompt' else None)))
    await pg.goto('http://127.0.0.1:8766/index.html');ev=pg.evaluate
    def check(n,ok):print('OK ' if ok else 'FALHOU ',n)
    check('1.500 vale 1500',await ev("parseAmt('1.500')")==1500)
    await ev("""(()=>{const x=(id,type,amount)=>({id,type,name:type,cat:type==='V'?'Outros':type,amount,date:today(),tpl:null,par:null,paid:false});
      S.items.push(x(1,'R',1000),x(2,'V',100),x(3,'F',200),x(4,'I',300));save();render()})()""")
    check('saldo',await ev("totals(S.items).saldo")==400)
    await pg.click("#nav button[onclick=\"go('V')\"]")
    check('disponível',('400,00' in await pg.inner_text('#view')))
    await pg.fill('input[type=search]','outros');check('busca',await pg.locator('#found .row').count()==1)
    await pg.click('#found .row');await pg.click('#sheet .btn.red');await pg.click('.undo');check('desfazer',await ev('S.items.length')==4)
    await pg.click("#nav button[onclick=\"go('I')\"]");await pg.click('text=Registrar resgate');check('resgate soma no saldo',await ev("totals(S.items).saldo")==500)
    await pg.click('text=Registrar rendimento');check('rendimento',await ev('S.rend.length')==1)
    await pg.click('text=Nova meta');check('meta',await ev('S.goals.length')==1)
    await pg.click("#nav button[onclick=\"go('D')\"]");await pg.click('text=Tocar para definir limite >> nth=0');check('orçamento',await ev('Object.keys(S.budgets).length')==1)
    await pg.click('#view .seg button >> nth=1');check('realizado x previsto','Realizado x previsto' in await pg.inner_text('#view'))
    await pg.set_viewport_size({'width':320,'height':640});check('320px sem rolagem lateral',await ev('document.documentElement.scrollWidth<=innerWidth'))
    await pg.reload();check('persistência',await ev('S.goals.length===1&&S.rend.length===1'))
    check('sem erros JS',not errs);print(errs or '');await b.close()
asyncio.run(main())
