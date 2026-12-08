(() => {
  const figure=document.querySelector('#atlas-original');
  if(!figure)return;
  const modal=document.querySelector('#atlas-original-dialog');
  const NS='http://www.w3.org/2000/svg';
  const fmt=n=>n.toLocaleString('en-US');
  const point=(cx,cy,r,a)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];
  function arc(cx,cy,r0,r1,a,b){const p=point(cx,cy,r1,a),q=point(cx,cy,r1,b),u=point(cx,cy,r0,b),v=point(cx,cy,r0,a),l=b-a>Math.PI?1:0;return `M${p} A${r1},${r1} 0 ${l} 1 ${q} L${u} A${r0},${r0} 0 ${l} 0 ${v} Z`;}
  const overlay=figure.querySelector('svg');
  function add(tag,attrs,name,detail){const e=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));e.setAttribute('class','atlas-hotspot');e.setAttribute('tabindex','0');e.setAttribute('role','button');e.setAttribute('aria-label',name+': '+detail);e.dataset.name=name;e.dataset.detail=detail;overlay.append(e);}
  let ready=false;
  fetch('static/data/touchatlas.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
    let a=0,index=0;
    data.families.forEach(f=>{
      // Angular spans match the existing image; labels and pixels are not redrawn.
      const tasks=f.behaviors.reduce((n,b)=>n+b.tasks,0),b=a+tasks/105*Math.PI*2;
      const total=f.behaviors.reduce((n,b)=>n+b.trajectories,0);
      add('path',{d:arc(500,461,103,178,a,b)},f.name,`${f.behaviors.length} contact behaviors · ${fmt(total)} trajectories`);
      let c=a;
      f.behaviors.forEach(d=>{
        const end=c+d.tasks/105*Math.PI*2;
        add('path',{d:arc(500,461,182,303,c,end)},d.name,`${fmt(d.trajectories)} trajectories · ${f.name}`);
        const height=d.trajectories*(177/2404);
        add('rect',{x:889+index*35.55,y:358-height,width:26,height},d.name,`${fmt(d.trajectories)} trajectories · ${f.name}`);
        c=end;index++;
      });a=b;
    });
    a=0;
    data.outcomes.forEach(d=>{const b=a+d.value/100*Math.PI*2;add('path',{d:arc(1627,634,78,157,a,b)},d.name,`${d.value.toFixed(2)}% of trajectories`);a=b;});
    ready=true;
  }).catch(()=>{figure.querySelector('.atlas-original-detail').textContent='Original figure. Click the image to inspect it in detail.';});
  function wire(host){
    const tip=document.createElement('div');tip.className='atlas-original-tip';tip.hidden=true;host.append(tip);
    const status=host.querySelector('.atlas-original-detail');
    function inspect(e,pin=false){
      if(pin){host.querySelectorAll('.is-selected').forEach(n=>n.classList.remove('is-selected'));e.classList.add('is-selected');status.textContent=e.dataset.name+' — '+e.dataset.detail;}
      tip.replaceChildren();const title=document.createElement('strong'),detail=document.createElement('span');title.textContent=e.dataset.name;detail.textContent=e.dataset.detail;tip.append(title,detail);tip.hidden=false;
      const r=e.getBoundingClientRect();tip.style.left=Math.max(12,Math.min(innerWidth-tip.offsetWidth-12,r.left+r.width/2-tip.offsetWidth/2))+'px';tip.style.top=Math.max(12,Math.min(innerHeight-tip.offsetHeight-12,r.top-tip.offsetHeight-8))+'px';
    }
    host.addEventListener('pointerover',e=>{const n=e.target.closest('.atlas-hotspot');if(n)inspect(n);});
    host.addEventListener('pointerout',e=>{if(e.target.closest('.atlas-hotspot'))tip.hidden=true;});
    host.addEventListener('focusin',e=>{if(e.target.matches('.atlas-hotspot'))inspect(e.target);});
    host.addEventListener('focusout',()=>tip.hidden=true);
    host.addEventListener('click',e=>{const n=e.target.closest('.atlas-hotspot');if(n&&host===modal)inspect(n,true);});
    host.addEventListener('keydown',e=>{if(e.target.matches('.atlas-hotspot')&&['Enter',' '].includes(e.key)){e.preventDefault();inspect(e.target,true);}});
    window.addEventListener('scroll',()=>tip.hidden=true,{passive:true});
    return tip;
  }
  // Fixed-position tooltips must live outside transformed figure containers.
  const tip=wire(figure);document.body.append(tip);
  const modalTip=wire(modal);
  const stage=figure.querySelector('.atlas-original-stage');
  stage.tabIndex=0;
  stage.setAttribute('role','button');
  stage.setAttribute('aria-label','Enlarge TouchAtlas figure');
  function expandFigure(){
    tip.hidden=true;
    const clone=figure.querySelector('.atlas-original-stage').cloneNode(true);
    clone.removeAttribute('tabindex');
    clone.removeAttribute('role');
    clone.removeAttribute('aria-label');
    clone.querySelector('img').loading='eager';
    document.querySelector('#atlas-original-expanded').replaceChildren(clone);
    modal.querySelector('.atlas-original-detail').textContent='';
    modal.showModal();
  };
  stage.addEventListener('click',expandFigure);
  stage.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();expandFigure();}});
  document.querySelector('#atlas-original-close').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
  modal.addEventListener('close',()=>modalTip.hidden=true);
})();
