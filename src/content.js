const flags=['头条','推荐','加推','标粗','有图','外链']
const listing='/yc.php/products'
function readFields(f){
 const data={flags:flags.filter(x=>f.getAll('flags').includes(x)),show_stock:f.has('show_stock')}
 for(const k of ['tags','discount','level','stock','sales','code','params'])data[k]=String(f.get(k)||'').trim().slice(0,k==='params'?5000:500)
 const values=f.getAll('fieldvalue')
 data.custom=f.getAll('fieldname').slice(0,30).map((name,i)=>[String(name).trim().slice(0,60),String(values[i]||'').slice(0,300)]).filter(r=>r[0])
 return data
}
async function contentRoute(request,db,url,session,categories){
 const q=url.searchParams,cat=integer(q.get('cat')),path=url.pathname
 if(request.method==='POST'&&path===listing+'/bulk'){
  const f=await request.formData()
  if(!csrfValid(f,session))return new Response('Forbidden',{status:403})
  const ids=[...new Set(f.getAll('row').map(i=>integer(i)).filter(Boolean))].slice(0,60)
  const op=f.get('op')
  if(ids.length&&['1','0','sort'].includes(op))await db.batch(ids.map(id=>op==='sort'?db.prepare('UPDATE products SET sort_order=? WHERE id=?').bind(integer(f.get('rank'+id),100,0,999999),id):db.prepare('UPDATE products SET status=? WHERE id=?').bind(Number(op),id)))
  return redirect(listing+url.search)
 }
 if(request.method!=='GET')return new Response('Method not allowed',{status:405})
 const m=path.match(/^\/yc\.php\/products\/(\d+)\/(edit|preview)$/)
 if(m||path===listing+'/new'){
  const product=m?await getProduct(db,Number(m[1]),true):null
  if(m&&!product)return new Response('未找到文档',{status:404})
  if(m?.[2]==='preview')return adminHtml(renderProductDetail({settings:{...DEFAULT_SETTINGS,...await getSettings(db)},product,related:[],origin:url.origin}))
  if(product)product.extra=JSON.parse((await db.prepare('SELECT data FROM product_fields WHERE product_id=?').bind(product.id).first())?.data||'{}')
  const tags=(await db.prepare("SELECT label FROM desk_items WHERE kind='tags' AND removed=0 ORDER BY id DESC LIMIT 40").all()).results
  return adminHtml(renderProductForm({session,categories,product,cat,tags}))
 }
 if(![listing,'/yc.php'].includes(path))return new Response('未找到页面',{status:404})
 const query=(q.get('q')||'').trim().slice(0,100),attr=q.get('attr')||'',order=q.get('order')||''
 const where=[],args=[]
 if(cat&&cat!==1){where.push('p.category_id=?');args.push(cat)}
 if(query){where.push('(instr(lower(p.title),lower(?))>0 OR instr(p.source_id,?)>0 OR p.id=?)');args.push(query,query,query)}
 if(flags.includes(attr)){
  const auto=attr==='有图'?" OR p.main_image<>''":attr==='外链'?" OR p.source_url<>''":""
  where.push("(EXISTS(SELECT 1 FROM json_each(x.data,'$.flags') WHERE value=?)"+auto+")");args.push(attr)
 }else if(['yes','no'].includes(attr)){where.push('p.status=?');args.push(Number(attr==='yes'))}
 const sorts={up:'p.sort_order ASC',down:'p.sort_order DESC',yes:'p.status DESC',no:'p.status ASC',views:'p.views DESC',old:'p.id ASC'}
 const tail=' FROM products p LEFT JOIN product_fields x ON x.product_id=p.id LEFT JOIN categories c ON c.id=p.category_id '+(where.length?'WHERE '+where.join(' AND '):'')
 const total=(await db.prepare('SELECT count(*) n'+tail).bind(...args).first()).n
 const pages=Math.max(1,Math.ceil(total/60)),page=integer(q.get('page'),1,1,pages)
 const products=(await db.prepare('SELECT p.*,c.name category_name,c.slug category_slug'+tail+' ORDER BY '+(Object.hasOwn(sorts,order)?sorts[order]+',':'')+' p.id DESC LIMIT 60 OFFSET ?').bind(...args,(page-1)*60).all()).results
 const notice=q.has('saved')?'产品已保存。':q.has('deleted')?'产品已删除。':q.has('rate_saved')?'美元换算汇率已保存。':q.has('rate_error')?'汇率应在 1 到 20 之间。':''
 return adminHtml(renderAdminProducts({session,products,categories,cat,query,attr,order,total,pages,page,notice,rate:(await getSettings(db)).cny_per_usd||'7.20'}))
}
function contentShell(categories,cat,inner){
 const branch=(id,name)=>`<details ${categories.some(c=>c.parent_id===id&&c.id===cat)?'open':''}><summary><a href="${listing}?cat=${id}">${name}</a></summary>${categories.filter(c=>c.parent_id===id).map(c=>`<a class="leaf ${c.id===cat?'chosen':''}" href="${listing}?cat=${c.id}">${escapeHtml(c.name)}</a>`).join('')}</details>`
 return `<link rel="stylesheet" href="/content.css?v=4"><script defer src="/content.js?v=4"></script><div class="cms"><aside class="tree"><div>${icon('file-text')}内容栏目</div><button type="button" id="expand">全部展开</button>${branch(1,'All Products')}${branch(2,'Agents')}<a class="leaf" href="${listing}?cat=3">Shopping Website</a></aside><button id="treeToggle" aria-label="切换内容栏目">‹</button><section class="docs">${inner}</section></div>`
}
function renderAdminProducts({session,products,categories,cat,query,attr,order,total,pages,page,notice,rate}){
 const e=escapeHtml,csrf=`<input type="hidden" name="csrf" value="${session.csrf}">`
 const suffix=(args={})=>'?'+e(new URLSearchParams({cat,q:query,attr,order,page,...args}).toString())
 const sort=(name,key,rev)=>`<a href="${listing}${suffix({page:1,order:order===key?rev:key})}">${name}<small>${order===key?'▴':order===rev?'▾':'◆'}</small></a>`
 const rows=products.map(p=>`<tr><td><input type="checkbox" name="row" form="bulk" value="${p.id}" aria-label="选择 ${p.id}"></td><td>${p.id}</td><td><div class="docTitle">${p.main_image?`<a class="pic" href="${e(safeUrl(p.main_image))}" target="_blank">${icon('gallery-horizontal')}<img loading="lazy" src="${e(safeUrl(p.main_image))}" alt="预览"></a>`:''}<a href="${listing}/${p.id}/edit" title="${e(p.title)} · ¥${p.price} · ${e(p.source_id)}">${e(p.title)}</a></div></td><td>${e(p.category_name)}</td><td class="${p.status?'approved':''}">${p.status?'● 是':'○ 否'}</td><td>${p.views}</td><td>${new Date((p.created_at+28800)*1000).toISOString().slice(0,10)}</td><td><a href="${listing}/${p.id}/edit">编辑</a><form method="post" action="${listing}/${p.id}/delete" data-confirm="确定永久删除文档 ${p.id} 及其图片吗？">${csrf}<button>删除</button></form><a href="${p.status?productUrl(p):listing+'/'+p.id+'/preview'}" target="_blank">浏览</a></td><td><input name="rank${p.id}" type="number" min="0" max="999999" value="${p.sort_order}" form="bulk" aria-label="排序 ${p.id}"></td></tr>`).join('')
 const body=`<div class="docbar"><a class="blue" href="${listing}/new?cat=${cat}">＋发布文档</a><form method="get" action="${listing}"><input type="hidden" name="cat" value="${cat}"><select name="attr" aria-label="文档属性"><option value="">--属性--</option>${[...flags,'yes','no'].map(f=>`<option value="${f}" ${attr===f?'selected':''}>${f==='yes'?'已审核':f==='no'?'未审核':f}</option>`).join('')}</select><input type="search" name="q" placeholder="标题搜索..." aria-label="搜索标题或商品 ID" value="${e(query)}"><button aria-label="搜索"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg></button></form></div>
 <div class="sheet"><table><thead><tr><th><input type="checkbox" id="selectall" aria-label="全选本页"></th><th>ID</th><th>标题</th><th>栏目</th><th>${sort('审核','yes','no')}</th><th><a href="${listing}${suffix({order:'views',page:1})}">点击</a></th><th>发布时间</th><th>操作</th><th>${sort('排序','up','down')}</th></tr></thead><tbody>${rows||'<tr><td colspan="9" class="blank">'+(query||attr?'没有匹配的文档':'暂无文档')+'</td></tr>'}</tbody></table></div>
 <div class="below"><form id="bulk" method="post" action="${listing}/bulk${suffix()}"><button name="op" value="1">审核</button><button name="op" value="0">隐藏</button><button name="op" value="sort">保存排序</button>${csrf}</form><span>共 ${total} 条　${page} / ${pages} 页</span>${page>1?`<a href="${listing}${suffix({page:page-1})}">上一页</a>`:''}${page<pages?`<a href="${listing}${suffix({page:page+1})}">下一页</a>`:''}</div>
 <div class="below">${['article','tags','links','trash'].map(k=>tile(k)).join('')}<details><summary>汇率设置</summary><form method="post" action="/yc.php/settings/currency">${csrf}1 USD = ¥ <input name="cny_per_usd" type="number" min="1" max="20" step=".01" required value="${e(rate)}"><button class="blue">保存汇率</button></form></details></div>`
 return adminLayout('内容管理 · 产品管理',contentShell(categories,cat,body),{session,notice})
}
function renderProductForm({session,categories,product,cat=0,tags=[],error=''}) {
 const p=product||{},x=p.extra||{},e=escapeHtml,selected=p.category_id||cat
 const input=(k,extra='',fallback='')=>`<input name="${k}" value="${e(p[k]??x[k]??fallback)}" ${extra}>`
 const area=(k,n=5)=>`<textarea name="${k}" rows="${n}">${e(p[k]??x[k]??'')}</textarea>`
 const line=(label,field,required=false)=>`<div class="field"><span>${required?'<em>*</em> ':''}${label}</span><div>${field}</div></div>`
 const radio=(v,t)=>`<label><input type="radio" name="discount" value="${v}" ${(x.discount||'default')===v?'checked':''}>${t}</label>`
 const upload=`type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" data-wm="${e(session.imagePrefs?.wm||'')}" data-edge="${e(session.imagePrefs?.maxedge||'')}"`
 const basics=[
 line('文档标题',input('title','required aria-label="文档标题" maxlength="200"'),true),
 line('栏目分类',`<select required name="category_id" aria-label="栏目分类">${categories.filter(c=>c.parent_id===1).map(c=>`<option value="${c.id}" ${selected===c.id?'selected':''}>${e(c.name)}</option>`).join('')}</select><span title="选择商品所属分类">ⓘ</span>`,true),
 line('图片集',`<div class="gallery">${(p.images||[]).map(im=>`<figure data-key="i${Number(im.id)}"><img draggable="false" src="${e(safeUrl(im.url))}" alt="商品图"></figure>`).join('')}<button type="button" id="addImg" title="每次最多上传 10 张，单张不超过 1.5 MB" aria-label="添加图片"></button><input name="images" ${upload} multiple></div><input type="hidden" name="image_order"><small class="imgNote">点击放大，拖动调整顺序。首图默认用作封面。</small><div id="removedPics"></div>`,true),
 line('价格',input('price','aria-label="价格（人民币 ¥）" title="价格（人民币 ¥）" required type="number" step=".01" min="0" placeholder="原价"'),true),
 line('微店商品 ID',input('source_id','aria-label="商品平台 ID" placeholder="请输入微店商品 ID" inputmode="numeric" pattern="[0-9]+" required maxlength="100"')+`<button type="button" data-tab="1">[字段管理]</button><details id="buyLinks" hidden><summary></summary><div><a data-url="https://weidian.com/item.html?itemID=WDNUMBER" target="_blank" rel="noopener noreferrer">微店原链接</a>${purchasePlatforms('WDNUMBER').map(([name,,url])=>`<a data-url="${e(url)}" target="_blank" rel="noopener noreferrer">${e(name)}</a>`).join('')}</div></details>`,true)
 ].join('')+`<details class="extras"><summary>其他选项（使用默认值）</summary>${[
 line('副标题',input('subtitle','maxlength="200"')),
 line('文档属性',flags.map(f=>`<label><input name="flags" type="checkbox" value="${f}" ${x.flags?.includes(f)?'checked':''}>${f}</label>`).join('')),
 line('文档标签',input('tags','placeholder="多个标签之间以逗号隔开" maxlength="500"')+`<button type="button" id="tagBtn">显示常用标签</button><div id="tags" hidden>${tags.map(t=>`<button type="button">${e(t.label)}</button>`).join(' ')||tile('tags','添加常用标签')}</div>`),
 line('封面图片',`<div class="cover">${input('main_image','placeholder="▧" aria-label="封面图片网址"')}<button type="button" id="pickCover">选择上传...</button><input name="cover" ${upload}></div><span id="coverPreview"></span>`),
 line('会员折扣价',radio('default','系统默认')+radio('level','指定会员级别')+radio('none','不参与')+input('level','placeholder="会员级别" maxlength="60"')),
 line('库存',input('stock','type="number" min="0"',99999)+`<label><input type="checkbox" name="show_stock" ${x.show_stock===false?'':'checked'}>页面显示商品库存</label>`),
 line('虚拟销量',input('sales','type="number" min="0"')+'<span title="后台记录的虚拟销量">ⓘ</span>'),
 line('商品编码',input('code','class="short" maxlength="100"'))
 ].join('')}</details><dialog id="imageZoom"><button type="button" aria-label="关闭图片">×</button><img alt="商品大图"></dialog>`
 const panels=[basics,
 line('原始购买链接',input('source_url','type="url"'))+line('划线价（人民币）',input('crossed_price','type="number" step=".01" min="0"'))+line('字段管理',`<div id="extraRows">${(x.custom||[]).map(([k,v])=>`<div><input name="fieldname" maxlength="60" value="${e(k)}"><input name="fieldvalue" maxlength="300" value="${e(v)}"><button type="button">移除</button></div>`).join('')}</div><button id="newField" type="button">＋ 添加字段</button>`)+line('产品参数',area('params'))+line('产品说明',area('description',10))+line('附加图片网址',area('image_urls')+'<small>每行一个，最多 20 个</small>'),
 line('SEO 标题',input('seo_title','maxlength="200"'))+line('SEO 关键词',input('seo_keywords','maxlength="300"'))+line('SEO 描述',area('seo_description')),
 line('审核',`<select name="status"><option value="1">是（显示）</option><option value="0" ${Number(p.status)===0?'selected':''}>否（隐藏）</option></select>`)+line('排序',input('sort_order','type="number" min="0" max="999999"',100))]
 const back=listing+(selected?'?cat='+selected:'')
 const body=`<nav class="tabs"><a href="${back}" aria-label="返回列表">←</a>${['基础内容','产品参数','SEO优化','更多设置'].map((t,i)=>`<button type="button" data-tab="${i}" class="${i===0?'active':''}">${t}</button>`).join('')}<button type="button" title="更多设置" data-tab="3">${icon('settings')}</button></nav>
 <form class="product-form" method="post" action="${listing}/save" enctype="multipart/form-data"><input type="hidden" name="csrf" value="${session.csrf}"><input type="hidden" name="id" value="${Number(p.id)||0}"><input type="hidden" name="editor" value="1">
 ${panels.map((html,i)=>`<div class="tabBody" ${i?'hidden':''}>${html}</div>`).join('')}
 <div class="submitBar"><button type="submit" class="blue">确认提交</button><a href="${back}">返回</a></div></form>`
 return adminLayout(p.id?'编辑文档':'发布文档',contentShell(categories,selected,body),{session,error})
}
