const menuButton=document.querySelector('[data-menu-toggle]');
const menu=document.querySelector('.mobile-nav');
if(menuButton&&menu){menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menu.hidden=!open;});}

menu?.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{if(menuButton){menuButton.setAttribute('aria-expanded','false');menu.hidden=true;}}));
