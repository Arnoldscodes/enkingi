"""Sandbox browser access regression check. Run from a copy under /tmp/browser/.
Choose visitor/customer/seller/admin; signed-in modes use lovable auth-session.
Optional fixture JSON supplies IDs of temporary audit-only shops/products/orders.
"""
import asyncio,json,re,sys
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
MODE=sys.argv[1];BASE='http://localhost:8080'
config={}
for line in Path('/dev-server/.env').read_text().splitlines():
    if line.startswith(('VITE_SUPABASE_URL=','VITE_SUPABASE_PUBLISHABLE_KEY=')):
        k,v=line.split('=',1);config[k]=v.strip('"\'')
DB=config['VITE_SUPABASE_URL'];KEY=config['VITE_SUPABASE_PUBLISHABLE_KEY']
ROUTES=['/admin','/seller','/seller/products','/seller/orders','/seller/careers','/seller/stock','/seller/sale','/seller/ideni','/seller/reports','/seller/plan']
HEADINGS={'/admin':'Admin console','/seller':'Access audit shop','/seller/products':'Products','/seller/orders':'My orders','/seller/careers':'Careers','/seller/stock':'Stock book','/seller/sale':'New shop sale','/seller/ideni':'Ideni book','/seller/reports':'Sales reports','/seller/plan':'eNkingi Pro'}
expect.set_options(timeout=15000)
async def main():
    errors=[];reqs=[]
    fixture=json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv)>2 else None
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(headless=True)
        initial=await (browser.new_context(viewport={'width':1280,'height':1800}) if MODE=='visitor' else signed_in_context(browser,viewport={'width':1280,'height':1800}))
        state=await initial.storage_state();await initial.close()
        origin=next((o for o in state['origins'] if o['origin']==BASE),None)
        if origin is None:origin={'origin':BASE,'localStorage':[]};state['origins'].append(origin)
        origin['localStorage'].append({'name':'enkingi-lang','value':'en'})
        headers={'apikey':KEY,'Content-Type':'application/json','Prefer':'return=representation'}
        if MODE!='visitor':
            session=json.loads(next(s['value'] for s in origin['localStorage'] if s['name'].startswith('sb-')))
            headers['Authorization']='Bearer '+session['access_token'];uid=session['user']['id']
        context=await browser.new_context(viewport={'width':1280,'height':1800},storage_state=state)
        def attach(p):
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:print('CONSOLE ERROR:',m.text.split('\n')[0]) if m.type=='error' else None)
            p.on('request',lambda r:reqs.append(r.url))
            p.on('response',lambda r:errors.append(f'HTTP {r.status} {r.url}') if r.status>=400 and r.url.startswith(BASE) and not(r.status==504 and '/node_modules/.vite/' in r.url) else None)
            p.on('requestfailed',lambda r:errors.append(f'REQFAIL {r.url}') if r.url.startswith(BASE) and 'ERR_ABORTED' not in (r.failure or '') else None)
        context.on('page',attach);page=await context.new_page()
        async def api(path,method='GET',data=None):
            r=await context.request.fetch(DB+'/rest/v1/'+path,method=method,headers=headers,data=json.dumps(data) if data is not None else None)
            return r.status,await r.json() if await r.text() else None
        try:
            if MODE!='visitor':
                status,roles=await api('user_roles?select=role&user_id=eq.'+uid)
                assert status==200
                names={r['role'] for r in roles}
                assert ('admin' in names)==(MODE=='admin'),names
                assert ('seller' in names)==(MODE in ('seller','admin')),names
                print('PASS identity:',MODE)
            for route in ROUTES:
                reqs.clear()
                response=await page.goto(BASE+route,wait_until='domcontentloaded')
                html=await response.text()
                assert '<h1 class="text-2xl font-bold">Admin console' not in html
                blocked=MODE in ('visitor','customer') or (MODE=='seller' and route=='/admin')
                if blocked:
                    expected='/auth' if MODE=='visitor' else '/'
                    await expect(page).to_have_url(re.compile(re.escape(BASE+expected)+r'(?:\?.*)?$'))
                    await expect(page.get_by_role('heading',name='Welcome to eNkingi',exact=True) if MODE=='visitor' else page.get_by_role('main')).to_be_visible()
                    private=[u for u in reqs if '/rest/v1/' in u and (re.search(r'/rest/v1/(orders|order_items|applications|shop_sales|shop_sale_items|credit_customers|credit_entries|shop_plans|plan_payments|profiles|contact_messages|analytics_events)(?:\?|$)',u) or 'owner_id=eq.' in u or 'seller_id=eq.' in u)]
                    assert not private,private
                    await expect(page.get_by_role('heading',name='Admin console',exact=True)).to_have_count(0)
                    print(f'PASS {MODE} {route}: redirected to {expected}; no dashboard data requests')
                else:
                    await expect(page).to_have_url(re.compile(re.escape(BASE+route)+r'/?$'))
                    await expect(page.get_by_role('heading',name=HEADINGS[route],exact=True)).to_be_visible()
                    print(f'PASS {MODE} {route}: allowed')
            for table in ['orders','order_items','shop_plans','plan_payments','shop_sales','shop_sale_items','credit_customers','credit_entries']:
                status,rows=await api(table+'?select=*&limit=100')
                if MODE in ('visitor','customer'):
                    assert status in (401,403) or (status==200 and rows==[]),(table,status,rows)
            if MODE!='visitor':
                for method,path,payload in [('POST','user_roles',{'user_id':uid,'role':'admin'}),('PATCH','user_roles?user_id=eq.'+uid+'&role=eq.customer',{'role':'admin'}),('DELETE','user_roles?user_id=eq.'+uid+'&role=eq.customer',None)]:
                    status,body=await api(path,method,payload);assert status in (401,403),(method,status,body)
                print(f'PASS {MODE}: cannot insert, update or delete roles')
                if fixture and MODE in ('seller','admin'):
                    for entity,field,own,other in [('products','title',fixture['own_product'],fixture['other_product']),('sellers','description',fixture['own_shop'],fixture['other_shop']),('orders','notes',fixture['own_order'],fixture['other_order'])]:
                        status,rows=await api(entity+'?select=id&id=eq.'+other)
                        assert status==200 and len(rows)==(1 if MODE=='admin' else 0),(entity,rows)
                        status,rows=await api(entity+'?id=eq.'+other,'PATCH',{field:'Audit cross-shop edit'})
                        assert (status==200 and len(rows)==(1 if MODE=='admin' else 0)) or (MODE=='seller' and status in (401,403)),(entity,status,rows)
                        status,rows=await api(entity+'?id=eq.'+own,'PATCH',{field:'Access audit item' if entity=='products' else 'Audit own-shop edit'})
                        assert status==200 and len(rows)==1,(entity,status,rows)
                    print(f'PASS {MODE}: own-shop edits allowed; other-shop private reads/edits '+('allowed for admin' if MODE=='admin' else 'blocked'))
            else:
                for table in ['products','categories','sellers']:
                    status,rows=await api(table+'?select=id&limit=1');assert status==200 and rows,(table,status)
                for path,heading in [('/products','Shop Ruyenzi'),('/stores','Local businesses'),('/cart','Your cart is empty')]:
                    await page.goto(BASE+path,wait_until='domcontentloaded')
                    await expect(page.get_by_role('heading',name=heading,exact=True)).to_be_visible()
                    print('PASS visitor public:',path)
                status,products=await api('products?select=title,slug,sellers(business_name,slug)&is_active=eq.true&limit=1');item=products[0]
                await page.goto(BASE+'/products/'+item['slug'],wait_until='domcontentloaded')
                await expect(page.get_by_role('heading',name=item['title'],exact=True)).to_be_visible()
                await page.goto(BASE+'/stores/'+item['sellers']['slug'],wait_until='domcontentloaded')
                await expect(page.get_by_role('heading',name=item['sellers']['business_name'],exact=True)).to_be_visible()
                await page.goto(BASE+'/checkout',wait_until='domcontentloaded')
                await expect(page).to_have_url(BASE+'/auth')
                await expect(page.get_by_role('heading',name='Welcome to eNkingi',exact=True)).to_be_visible()
                print('PASS visitor: product/shop details public; checkout retains sign-in requirement')
            if MODE=='admin':
                # Only add and delete a cart row belonging to this temporary account.
                status,items=await api('products?select=id&is_active=eq.true&stock=gt.0&limit=1')
                assert status==200 and items
                status,cart=await api('cart_items','POST',{'user_id':uid,'product_id':items[0]['id'],'quantity':1})
                assert status==201 and len(cart)==1
                try:
                    await page.goto(BASE+'/checkout',wait_until='domcontentloaded')
                    await expect(page.get_by_role('heading',name='Checkout',exact=True)).to_be_visible()
                    await expect(page.get_by_label('Area in Ruyenzi',exact=True)).to_have_value('Ruyenzi')
                    await expect(page.get_by_label('Landmark',exact=True)).to_be_visible()
                    await expect(page.get_by_role('radio',name='MTN MoMo',exact=True)).to_be_visible()
                    print('PASS signed-in checkout: cart, delivery and payment form; no order placed')
                finally:
                    status,_=await api('cart_items?id=eq.'+cart[0]['id'],'DELETE')
                    assert status==200
                await page.goto(BASE+'/admin',wait_until='domcontentloaded')
                await expect(page.get_by_role('heading',name='Admin console',exact=True)).to_be_visible()
                await expect(page.get_by_role('button',name='Reject optional',exact=True)).to_be_visible()
                await page.get_by_role('button',name='Reject optional',exact=True).click()
                await page.get_by_role('button',name='Account',exact=True).click()
                await page.get_by_role('menuitem',name='Sign out',exact=True).click()
                await expect(page).to_have_url(BASE+'/auth')
                await expect(page.get_by_role('heading',name='Welcome to eNkingi',exact=True)).to_be_visible()
                await page.go_back(wait_until='domcontentloaded')
                await expect(page).to_have_url(BASE+'/auth')
                await expect(page.get_by_role('heading',name='Admin console',exact=True)).to_have_count(0)
                print('PASS sign-out: login redirect, Back cannot restore dashboard')
            assert not errors,errors
        except Exception:
            print('FAILED',MODE,page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(Path(__file__).with_name('failure.png')));raise
        finally:await browser.close()
asyncio.run(main())
