document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("form[data-confirm]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      if (!window.confirm(form.dataset.confirm || "确定继续吗？")) event.preventDefault();
    });
  });

});
document.querySelector('#eye')?.addEventListener('click',()=>{const p=document.querySelector('input[name=password]');p.type=p.type==='password'?'text':'password'})
