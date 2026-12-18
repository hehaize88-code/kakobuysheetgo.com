document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("form[data-confirm]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      if (!window.confirm(form.dataset.confirm || "确定继续吗？")) event.preventDefault();
    });
  });

});
document.querySelector('#eye')?.addEventListener('click',()=>{const p=document.querySelector('input[name=password]');p.type=p.type==='password'?'text':'password'})
;(()=>{
 const input=document.querySelector('input[name=activation]')
 if(!input)return
 const file=document.getElementById('activationFile'),out=document.getElementById('activationResult')
 const form=input.form
 const encode=s=>new TextEncoder().encode(s)
 const hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('')
 let sequence=0
 const status=(msg,valid=false)=>{out.textContent=msg;out.classList.toggle('correct',valid)}
 async function check(){
  const turn=++sequence
  input.setCustomValidity('')
  const clean=input.value.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'').trim()
  const code=clean.match(/(?:^|[^\w-])([\w-]{32})(?![\w-])/)?.[1]||clean
  if(code!==input.value)input.value=code
  if(!code)return status('')
  if(!input.dataset.check)return status('请刷新页面检查激活配置')
  if(!window.crypto?.subtle)return status('提交时验证')
  const digest=hex(await crypto.subtle.digest('SHA-256',encode(code)))
  const key=await crypto.subtle.importKey('raw',encode(digest),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  const proof=hex(await crypto.subtle.sign('HMAC',key,encode('activation:'+form.elements.stamp.value)))
  if(sequence!==turn||input.value!==code)return
  const ok=proof===input.dataset.check
  input.setCustomValidity(ok?'':'请使用本站的首次激活文件')
  status(ok?'激活码正确':code.length<32?'请填写完整的激活码':'激活码不匹配',ok)
 }
 input.addEventListener('input',check)
 input.addEventListener('change',check)
 document.querySelector('#loadActivation').onclick=()=>file.click()
 file.onchange=async()=>{
  const f=file.files[0]
  if(!f)return
  file.value=''
  if(f.size>4096)return status('请选择本站激活文件')
  const value=await f.text()
  if(!value.includes('kakobuysheetgo.com')||!value.includes('首次激活码'))return status('文件不匹配')
  input.value=value
  await check()
 }
})()
