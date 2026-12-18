import {DatabaseSync} from 'node:sqlite'
import {D1Mock} from './mock.js'
import worker from './dist/server/index.js'
import assert from 'node:assert/strict'
import test from 'node:test'
test('empty catalog and account',async()=>{
 const database=new DatabaseSync(':memory:'),env={DB:new D1Mock(database)},ctx={waitUntil(){}}
 const get=path=>worker.fetch(new Request('https://kakobuysheetgo.com'+path),env,ctx)
 for(const path of ['/','/AllProducts/','/shoes/','/admin.css','/bg.jpg','/sitemap.xml'])assert.equal((await get(path)).status,200,path)
 assert.equal(database.prepare('select count(*) n from products').get().n,0)
 let response=await get('/yc.php'),body=await response.text()
 const password=crypto.randomUUID()
 function credentials(html){
 return new URLSearchParams({username:'admin',password,captcha:html.match(/class="captcha">(\d+)/)[1],stamp:html.match(/name="stamp" value="([^"]+)/)[1],proof:html.match(/name="proof" value="([^"]+)/)[1]})
 }
 const testCode=crypto.randomUUID().replaceAll('-','')
 env.ACTIVATION_SHA256=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(testCode))).toString('hex')
 const submit=body=>worker.fetch(new Request('https://kakobuysheetgo.com/yc.php/login',{method:'POST',body}),env,ctx)
 assert.equal((await submit(credentials(body))).status,400)
 assert.equal(database.prepare('select password_hash from owner').get().password_hash,null)
 for(const base of ['http://kakobuysheetgo.com','http://www.kakobuysheetgo.com','https://www.kakobuysheetgo.com']){
 const r=await worker.fetch(new Request(base+'/shoes/?p=1'),env,ctx)
 assert.equal(r.status,308)
 assert.equal(r.headers.get('Location'),'https://kakobuysheetgo.com/shoes/?p=1')
 }
 const loginBody=credentials(body)
 loginBody.set('activation','首次激活码：'+testCode+' 请勿转发')
  response = await worker.fetch(new Request("https://kakobuysheetgo.com/yc.php/login", { method: "POST", body: loginBody }), env, ctx);
  assert.equal(response.status, 303);
  const cookie = response.headers.get("Set-Cookie").split(";")[0];

  response = await worker.fetch(new Request("https://kakobuysheetgo.com/yc.php/products/new", { headers: { Cookie: cookie } }), env, ctx);
  body = await response.text();
  assert.equal(response.status, 200);
  assert.match(body, /价格（人民币 ¥）/);
  assert.doesNotMatch(body, />CnFans<\/option>/);
  const csrf = body.match(/name="csrf" value="([^"]+)"/)?.[1];
  assert.ok(csrf);
 const adminGet=path=>worker.fetch(new Request("https://kakobuysheetgo.com/yc.php"+path,{headers:{Cookie:cookie}}),env,ctx)
 const home=await (await adminGet('')).text()
 assert.match(home,/快捷导航/)
 assert.match(home,/服务器信息/)
 for(const view of 'columns content ads info seo shop members map url channel trash templates water thumb tags api stats shortcuts live hidden views images article links security'.split(' ')){
  const res=await adminGet('?view='+view)
  assert.equal(res.status,200,view)
  assert.match(await res.text(),/class="rail"/)
 }
 assert.match(await (await adminGet('/products')).text(),/产品管理/)
 const send=(view,data)=>worker.fetch(new Request('https://kakobuysheetgo.com/yc.php?view='+view,{method:'POST',headers:{Cookie:cookie},body:new URLSearchParams({csrf,...data})}),env,ctx)
 assert.equal((await send('shortcuts',{keys:'add'})).status,303)
 assert.match(await (await adminGet('')).text(),/增加产品/)
 assert.equal((await send('article',{label:'test'})).status,303)
 assert.equal((await send('article',{remove:'1',id:'1'})).status,303)
 assert.match(await (await adminGet('?view=trash')).text(),/test/)
 assert.equal((await send('trash',{id:'1'})).status,303)

  response = await worker.fetch(new Request("https://kakobuysheetgo.com/yc.php/settings/currency", {
    method: "POST",
    headers: { Cookie: cookie },
    body: new URLSearchParams({ csrf, cny_per_usd: "7.00" }),
  }), env, ctx);
  assert.equal(response.status, 303);
  assert.equal(database.prepare("SELECT value FROM settings WHERE key = 'cny_per_usd'").get().value, "7.00");

  const form = new FormData();
  form.set("csrf", csrf);
  form.set("title", "Integration Test Product");
  form.set("category_id", "4");
  form.set("status", "1");
  form.set("price", "19.99");
  form.set("editor","1");form.set("stock","68");form.set("flags","推荐");form.set("sort_order","25");form.set("code","ABC123");
  form.set("crossed_price", "25.00");
  form.set("source_id", "1234567890");
  form.set("seo_description", "A test product");
  form.append("cover",new File([new Uint8Array([137,80,78,71])],"cover.png",{type:"image/png"}));
  form.append("images", new File([new Uint8Array([137, 80, 78, 71])], "test.png", { type: "image/png" }));
  response = await worker.fetch(new Request("https://kakobuysheetgo.com/yc.php/products/save", { method: "POST", headers: { Cookie: cookie }, body: form }), env, ctx);
  assert.equal(response.status, 303);
  assert.match(response.headers.get("Location"), /saved=1/);
  const added = database.prepare("SELECT * FROM products WHERE source_id = ?").get("1234567890");
  assert.equal(added.title, "Integration Test Product");
  assert.match(added.main_image, /^\/media\/products\//);
  assert.equal(database.prepare("SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?").get(added.id).count, 2);
  assert.equal(database.prepare("SELECT COUNT(*) AS count FROM uploaded_files").get().count, 2);

  response = await worker.fetch(new Request(`https://kakobuysheetgo.com/shoes/${added.id}.html`), env, ctx);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Integration Test Product/);

 const post=(path,body)=>worker.fetch(new Request('https://kakobuysheetgo.com/yc.php/'+path,{method:'POST',body,headers:{Cookie:cookie}}),env,ctx)
 const list=await (await adminGet('/products?q=1234567890')).text()
 assert.match(list,/Integration Test Product/)
 assert.match(list,/发布文档/)
 const edit=await (await adminGet('/products/'+added.id+'/edit')).text()
 assert.match(edit,/name="source_id" value="1234567890"/)
 assert.match(edit,/name="stock" value="68"/)
 assert.match(edit,/name="code" value="ABC123"/)
 assert.match(edit,/name="params"/)
 assert.match(await (await adminGet('/products?attr='+encodeURIComponent('推荐'))).text(),/Integration Test Product/)
 assert.doesNotMatch(await (await adminGet('/products?cat=5')).text(),/Integration Test Product/)
 assert.equal((await post('products/bulk',new URLSearchParams({csrf,row:added.id,op:'0'}))).status,303)
 assert.equal((await adminGet('/products/'+added.id+'/preview')).status,200)
 assert.equal((await get('/shoes/'+added.id+'.html')).status,404)
 assert.equal((await post('products/bulk',new URLSearchParams({csrf,row:added.id,op:'1'}))).status,303)
 form.delete('cover');form.delete('images');form.set('id',added.id);form.set('status','0');form.set('title','hidden')
 assert.equal((await post('products/save',form)).status,303)
 assert.equal((await get('/shoes/'+added.id+'.html')).status,404)
 assert.equal((await post('products/'+added.id+'/delete',new URLSearchParams({csrf}))).status,303)
 assert.equal(database.prepare('select count(*) n from products').get().n,0)
 assert.equal((await post('login',credentials(await (await get('/yc.php')).text()))).status,303)
 const publish=new FormData()
 for(const [key,value] of Object.entries({csrf,editor:1,title:'Gallery test',category_id:4,source_id:'7738861130',price:'99',image_order:'n0,n1,n2'}))publish.set(key,value)
 for(const k of [1,2,3])publish.append('images',new File([new Uint8Array([k])],k+'.png',{type:'image/png'}))
 assert.equal((await post('products/save',publish)).status,303)
 const record=database.prepare('SELECT * FROM products').get()
 const photos=()=>database.prepare('SELECT * FROM product_images ORDER BY sort_order,id').all()
 const [first,second,third]=photos()
 assert.equal(record.main_image,first.url)
 assert.equal(record.source_url,'https://weidian.com/item.html?itemID=7738861130')
 const detail=await (await get('/shoes/'+record.id+'.html')).text()
 const links=[...detail.matchAll(/<a href="([^"]+)"[^>]+class="platform-option"/g)]
 assert.equal(links.length,40)
 assert.ok(links.every(m=>m[1].includes('7738861130')))
 publish.delete('images');publish.set('id',record.id);publish.set('main_image',first.url)
 publish.set('image_order','i'+third.id+',n0,i'+first.id)
 publish.append('delete_image',second.id)
 publish.append('images',new File([new Uint8Array([4])],'4.png',{type:'image/png'}))
 assert.equal((await post('products/save',publish)).status,303)
 assert.deepEqual(photos().map(p=>p.id),[third.id,third.id+1,first.id])
 assert.equal(database.prepare('SELECT main_image FROM products').get().main_image,third.url)
 assert.equal((await get(second.url)).status,404)
 database.close()
})
