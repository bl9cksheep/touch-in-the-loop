(() => {
 const index=document.querySelector('#chapter-index');
 const links=[...index.querySelectorAll('nav a')];
 const targets=links.map(link=>document.querySelector(link.getAttribute('href')));
 const toggle=index.querySelector('button');
 function close(){index.classList.remove('is-open');toggle.setAttribute('aria-expanded','false');}
 toggle.addEventListener('click',()=>{const open=index.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(open));});
 links.forEach(link=>link.addEventListener('click',close));
 document.addEventListener('keydown',event=>{if(event.key==='Escape')close();});
 document.addEventListener('click',event=>{if(!index.contains(event.target))close();});
 let pending=false;
 function update(){
  pending=false;
  index.hidden=false;
  const overview=document.querySelector('#project-video');
  const anchorTop=overview.getBoundingClientRect().top+scrollY+parseFloat(getComputedStyle(overview).paddingTop);
  const compact=matchMedia('(max-width:1399px)').matches;
  const dockTop=compact?16:Math.max(24,(innerHeight-index.offsetHeight)/2);
  const pinned=scrollY>=anchorTop-dockTop;
  index.style.position=pinned?'fixed':'absolute';
  index.style.top=`${pinned?dockTop:anchorTop}px`;
  index.style.transform='none';
  if(!pinned)close();
  let active=0;
  targets.forEach((target,i)=>{if(target&&target.getBoundingClientRect().top<=Math.min(200,innerHeight*.25))active=i;});
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-4)active=links.length-1;
  links.forEach((link,i)=>{if(i===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);addEventListener('load',schedule);
 new ResizeObserver(schedule).observe(document.querySelector('.touch-hero'));
 update();
})();
