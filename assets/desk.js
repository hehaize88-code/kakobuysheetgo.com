const el=s=>document.querySelector(s)
el('#fold').onclick=()=>document.body.classList.toggle('folded')
if(el('#dismiss'))el('#dismiss').onclick=()=>el('.tip').remove()
const nav=el(".cms")?"content":location.pathname.includes('/products')?'content':new URLSearchParams(location.search).get('view')
for(const a of document.querySelectorAll('.rail a:not(.word)'))if(new URL(a.href).searchParams.get('view')===nav)a.classList.add('current')
document.addEventListener('click',e=>{if(!e.target.closest('.tools details'))el('.tools details').open=false})
el('#clear').onclick=async()=>{
 const b=el('#clear'),old=b.innerHTML
 b.disabled=true
 try{
 await Promise.all(['/','/admin.css','/admin.js','/desk.css','/desk.js','/site.css','/app.js','/logo.png'].map(async u=>{const r=await fetch(u,{cache:'reload'});if(!r.ok)throw Error()}))
 b.textContent='本机缓存已刷新'
 }catch{b.textContent='刷新失败'}finally{setTimeout(()=>{b.innerHTML=old;b.disabled=false},2000)}
}
