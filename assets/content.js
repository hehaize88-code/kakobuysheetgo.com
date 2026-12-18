;(()=>{
 const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
 const cms=one('.cms')
 if(matchMedia('(max-width:800px)').matches)cms.classList.add('closed')
 one('#treeToggle').onclick=()=>cms.classList.toggle('closed')
 one('#expand').onclick=e=>{const open=e.target.classList.toggle('open');e.target.textContent=open?'全部收起':'全部展开';all('.tree details').forEach(d=>d.open=open)}
 if(one('#bulk')){
  const rows=all('[name=row]'),master=one('#selectall')
  master.onchange=()=>rows.forEach(c=>c.checked=master.checked)
  const refresh=()=>{const n=rows.filter(c=>c.checked).length;master.checked=n===rows.length&&n>0;master.indeterminate=n>0&&n<rows.length;all('#bulk button').forEach(b=>b.disabled=!n)}
  master.addEventListener('change',refresh);rows.forEach(c=>c.onchange=refresh)
  all('.sheet input[type=number]').forEach(n=>n.oninput=()=>{n.closest('tr').querySelector('[name=row]').checked=true;refresh()})
  refresh()
  one('[name=attr]').onchange=e=>e.target.form.requestSubmit()
  return
 }
 const form=one('.product-form')
 const tab=i=>{all('.tabBody').forEach((a,j)=>a.hidden=i!==j);all('.tabs button').forEach((b,j)=>b.classList.toggle('active',i===j))}
 all('[data-tab]').forEach(b=>b.onclick=()=>{tab(Number(b.dataset.tab));scrollTo(0,0)})
 form.addEventListener('invalid',e=>{const parent=e.target.closest('.tabBody');if(parent?.hidden)tab(all('.tabBody').indexOf(parent))},true)
 const rows=one('#extraRows')
 one('#newField').onclick=()=>{
  if(rows.children.length>=30)return alert('最多 30 个字段。')
  const d=document.createElement('div')
  d.innerHTML='<input name="fieldname" maxlength="60" placeholder="字段名" required><input name="fieldvalue" maxlength="300" placeholder="字段值"><button type="button">移除</button>'
  rows.append(d);d.firstChild.focus()
 }
 rows.onclick=e=>{if(e.target.matches('button'))e.target.parentElement.remove()}
 const levels=()=>one('[name=level]').hidden=!one('[value=level]').checked
 all('[name=discount]').forEach(r=>r.onchange=levels);levels()
 one('#tagBtn').onclick=()=>one('#tags').hidden=!one('#tags').hidden
 all('#tags button').forEach(b=>b.onclick=()=>{const t=one('[name=tags]');t.value=[...new Set([...t.value.split(/[,，]/),b.textContent].map(v=>v.trim()).filter(Boolean))].join(',')})
 const images=one('[name=images]'),cover=one('[name=cover]'),save=one('.submitBar button'),add=one('#addImg'),pick=one('#pickCover')
 async function processImage(file){
  const wm=images.dataset.wm,edge=Number(images.dataset.edge)
  if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw Error('请选择 JPG、PNG、WebP 或 GIF 图片。')
  if(file.size>1572864)throw Error('单张图片不能超过 1.5 MB。')
  if((!wm&&!edge)||file.type==='image/gif')return file
  const img=await createImageBitmap(file),c=document.createElement('canvas'),scale=edge?Math.min(1,edge/Math.max(img.width,img.height)):1
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
  const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);img.close()
  if(wm){g.font=Math.max(10,c.width/28)+'px sans-serif';g.fillStyle='#ffffffcc';g.shadowColor='black';g.shadowBlur=4;g.textAlign='right';g.fillText(wm,c.width*.96,c.height*.94,c.width*.9)}
  const blob=await new Promise(resolve=>c.toBlob(resolve,file.type,.9))
  if(!blob||blob.size>1572864)throw Error('处理后图片过大。')
  return new File([blob],file.name,{type:blob.type})
 }
 const sid=one('[name=source_id]'),links=one('#buyLinks'),origin=one('[name=source_url]')
 let generated='https://weidian.com/item.html?itemID='+sid.value
 function updateLinks(){
  const id=sid.value.trim()
  links.hidden=!/^\d+$/.test(id)
  const auto=!origin.value||origin.value===generated
  generated=links.hidden?'':'https://weidian.com/item.html?itemID='+id
  if(auto)origin.value=generated
  const list=all('#buyLinks a')
  for(const a of list)a.href=a.dataset.url.replaceAll('WDNUMBER',id)
  links.querySelector('summary').textContent='已生成微店原链接和 '+(list.length-1)+' 个平台购买链接'
 }
 sid.oninput=updateLinks;updateLinks()
 const gallery=one('.gallery'),zoom=one('#imageZoom'),preview=one('#coverPreview'),stored=one('[name=main_image]'),urls=one('[name=image_urls]')
 const figures=()=>all('.gallery figure')
 function sync(){
  const transfer=new DataTransfer(),order=[]
  figures().forEach((box,i)=>{
   box.dataset.position=i+1
   if(box.file){
    order.push('n'+transfer.files.length)
    transfer.items.add(box.file)
   }else order.push(box.dataset.key)
   box.setAttribute('aria-label','图片 '+(i+1)+'，使用方向键调整顺序，回车放大')
  })
  images.files=transfer.files
  one('[name=image_order]').value=order.join(',')
  const manual=stored.value&&!figures().some(b=>b.dataset.original===stored.value.split('?')[0])
  gallery.classList.toggle('customCover',!!cover.files.length||!!manual)
  add.setCustomValidity(figures().length||cover.files.length||stored.value||urls.value.trim()?'':'请上传商品图片')
 }
 const read=async file=>{
  const src=await new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.onerror=()=>reject(Error('图片读取失败'))
   reader.readAsDataURL(file)
  })
  const img=new Image();img.src=src
  await img.decode().catch(()=>{throw Error(file.name+' 无法预览，请换一张图片。')})
  return src
 }
 const openImage=img=>{zoom.querySelector('img').src=img.src;zoom.showModal()}
 zoom.onclick=()=>zoom.close()
 function reorder(box,target){
  if(!target||target===box)return
  const group=figures()
  if(group.indexOf(target)<group.indexOf(box))target.before(box);else target.after(box)
  sync()
 }
 function wire(box){
  const img=box.querySelector('img'),remove=document.createElement('button')
  img.draggable=false;box.tabIndex=0
  if(!box.file)box.dataset.original=img.getAttribute('src').split('?')[0]
  remove.type='button';remove.textContent=box.file?'移除':'删除'
  remove.onclick=()=>{
   if(!box.file){
    const record=document.createElement('input')
    record.type='hidden';record.name='delete_image';record.value=box.dataset.key.slice(1)
    const undo=document.createElement('button');undo.type='button';undo.textContent='撤销删除第 '+box.dataset.position+' 张'
    const next=box.nextElementSibling
    undo.onclick=()=>{(next.isConnected?next:add).before(box);record.remove();undo.remove();sync()}
    one('#removedPics').append(record,undo)
   }
   box.remove();sync()
  }
  box.append(remove)
  box.onkeydown=e=>{
   if(e.target!==box)return
   if(e.key==='Enter'||e.key===' '){e.preventDefault();openImage(img);return}
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
   e.preventDefault()
   reorder(box,figures()[figures().indexOf(box)+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)])
   box.focus()
  }
  box.onpointerdown=e=>{
   if(e.button!==0||e.target===remove||!e.isPrimary)return
   e.preventDefault()
   box.setPointerCapture(e.pointerId)
   let drag=false,target=null
   box.onpointermove=v=>{
    if(!drag&&Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<6)return
    drag=true;box.classList.add('moving')
    target?.classList.remove('destination')
    target=document.elementFromPoint(v.clientX,v.clientY)?.closest('.gallery figure')
    if(target&&target!==box)target.classList.add('destination')
   }
   box.onpointerup=box.onpointercancel=v=>{
    box.onpointermove=box.onpointerup=box.onpointercancel=null
    box.classList.remove('moving');target?.classList.remove('destination')
    if(v.type==='pointercancel')return
    if(drag)reorder(box,target);else openImage(img)
   }
  }
 }
 figures().forEach(wire)
 pick.onclick=()=>cover.click()
 add.onclick=()=>images.click()
 stored.oninput=urls.oninput=sync
 for(const field of [cover,images])field.onchange=async()=>{
  const input=[...field.files]
  if(!input.length){sync();return}
  save.disabled=pick.disabled=add.disabled=true
  try{
   if(field===images&&input.length+figures().filter(b=>b.file).length>10)throw Error('每次最多上传 10 张图片。')
   const next=[]
   for(const file of input){
    const f=await processImage(file),img=new Image()
    img.src=await read(f);img.alt=file.name
    next.push({f,img})
   }
   if(field===images){
    for(const {f,img} of next){
     const box=document.createElement('figure')
     box.file=f;box.append(img);wire(box);add.before(box)
    }
   }else{
    const {f,img}=next[0],dt=new DataTransfer();dt.items.add(f);cover.files=dt.files
    const remove=document.createElement('button')
    remove.type='button';remove.textContent='撤销'
    img.onclick=()=>openImage(img)
    remove.onclick=()=>{cover.value='';preview.replaceChildren();sync()}
    preview.replaceChildren(img,remove)
   }
  }catch(e){alert(e.message);if(field===cover){cover.value='';preview.replaceChildren()}}
  finally{save.disabled=pick.disabled=add.disabled=false;sync()}
 }
 sync()
 form.addEventListener('submit',e=>{
  if(save.disabled){e.preventDefault();return}
  sync();updateLinks()
  if(!figures().length&&!cover.files.length&&!urls.value.trim()&&(!stored.value||stored.value.startsWith('/media/')&&one('[name=delete_image]'))){
   e.preventDefault();tab(0);add.focus();alert('请上传商品图片');return
  }
  save.disabled=true
 })
 window.addEventListener('pageshow',()=>{save.disabled=false;sync()})
})()
