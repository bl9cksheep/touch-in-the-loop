(() => {
  'use strict';
  const root = document.querySelector('#atlas-explorer');
  if (!root) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = n => n.toLocaleString('en-US');
  const tip = document.querySelector('#atlas-tooltip');
  const dialog = document.querySelector('#atlas-chart-dialog');
  let data, family = null, outcome = null, expanded = null;
  const sum = (rows, key) => rows.reduce((n, d) => n + d[key], 0);
  const point = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  function arc(cx, cy, r0, r1, a, b) {
    const p = point(cx, cy, r1, a), q = point(cx, cy, r1, b);
    const u = point(cx, cy, r0, b), v = point(cx, cy, r0, a), large = b-a > Math.PI ? 1 : 0;
    return `M${p} A${r1},${r1} 0 ${large} 1 ${q} L${u} A${r0},${r0} 0 ${large} 0 ${v} Z`;
  }
  const text = (x,y,value,attrs='') => `<text x="${x}" y="${y}" ${attrs}>${esc(value)}</text>`;
  function mark(attrs, title, detail, action) {
    return `${attrs} class="atlas-mark" tabindex="0" role="button" aria-label="${esc(title+', '+detail)}" data-tip-title="${esc(title)}" data-tip-detail="${esc(detail)}" ${action}`;
  }
  function taxonomy() {
    let a = 0, paths = '';
    data.families.forEach(f => {
      const total = sum(f.behaviors,'tasks'), b = a + total / 105 * Math.PI*2;
      const dim = family && family !== f.name ? .22 : 1;
      paths += `<path ${mark(`d="${arc(220,190,82,124,a,b)}" fill="${f.color}" opacity="${dim}"`,f.name,`${total} tasks · ${f.behaviors.length} contact behaviors`,`data-family="${esc(f.name)}"`)} />`;
      let c = a;
      f.behaviors.forEach(d => {
        const e = c + d.tasks/105*Math.PI*2;
        paths += `<path ${mark(`d="${arc(220,190,128,178,c,e)}" fill="${f.color}" opacity="${dim*.65}"`,d.name,`${d.tasks} tasks · ${fmt(d.trajectories)} trajectories`,`data-family="${esc(f.name)}"`)} />`;
        c = e;
      });
      a = b;
    });
    const selected = data.families.find(f=>f.name===family);
    return `<svg viewBox="0 0 440 390" role="group" aria-label="Task taxonomy: inner ring families, outer ring contact behaviors">${paths}${text(220,183,selected?sum(selected.behaviors,'tasks'):105,'text-anchor="middle" class="atlas-center-number"')}${text(220,211,selected?selected.name:'tasks','text-anchor="middle" class="atlas-center-label"')}</svg>`;
  }
  function outcomes() {
    let a = 0, paths = '';
    data.outcomes.forEach(d => {
      const b = a + d.value/100*Math.PI*2, dim = outcome && outcome!==d.name ? .25 : 1;
      paths += `<path ${mark(`d="${arc(220,190,98,174,a,b)}" fill="${d.color}" opacity="${dim}"`,d.name,`${d.value.toFixed(2)}% of trajectories`,`data-outcome="${esc(d.name)}"`)} />`;
      if(d.value>=7){const p=point(220,190,139,(a+b)/2);paths+=text(p[0],p[1]+4,d.value.toFixed(2)+'%',`text-anchor="middle" class="atlas-percent" opacity="${dim}"`);}
      a=b;
    });
    const d=data.outcomes.find(d=>d.name===outcome);
    return `<svg viewBox="0 0 440 390" role="group" aria-label="Execution outcome percentages">${paths}${text(220,183,d?d.value.toFixed(2)+'%':'Outcomes','text-anchor="middle" class="atlas-center-outcome"')}${text(220,211,d?d.name:'All trajectories','text-anchor="middle" class="atlas-center-label"')}</svg>`;
  }
  function behaviors() {
    let rows=data.families.filter(f=>!family||f.name===family).flatMap(f=>f.behaviors.map(d=>({...d,family:f.name,color:f.color})));
    if(document.querySelector('#atlas-sort').value==='count') rows.sort((a,b)=>b.trajectories-a.trajectories);
    const w=1060,h=475,left=60,right=20,top=30,bottom=178,plotH=h-top-bottom,max=2500,step=(w-left-right)/rows.length;
    let shapes='';
    [0,500,1000,1500,2000,2500].forEach(n=>{const y=top+plotH*(1-n/max);shapes+=`<line x1="${left}" x2="${w-right}" y1="${y}" y2="${y}" class="atlas-grid-line"/>`+text(left-10,y+4,fmt(n),'text-anchor="end" class="atlas-axis"');});
    rows.forEach((d,i)=>{
      const bw=Math.min(step*.72,80),x=left+i*step+(step-bw)/2,y=top+plotH*(1-d.trajectories/max),cx=x+bw/2;
      shapes+=`<rect ${mark(`x="${x}" y="${y}" width="${bw}" height="${top+plotH-y}" rx="2" fill="${d.color}"`,d.name,`${fmt(d.trajectories)} trajectories · ${d.tasks} tasks · ${d.family}`,`data-inspect="true"`)} />`;
      shapes+=text(cx,y-8,fmt(d.trajectories),'text-anchor="middle" class="atlas-bar-value"');
      shapes+=text(cx,top+plotH+17,d.name,`transform="rotate(-48 ${cx} ${top+plotH+17})" text-anchor="end" class="atlas-bar-label"`);
    });
    return `<svg viewBox="0 0 ${w} ${h}" class="atlas-bars-svg" role="group" aria-label="Trajectory counts for ${esc(family||'all task families')}">${shapes}</svg>`;
  }
  const charts={taxonomy,outcomes,behaviors};
  function render() {
    Object.entries(charts).forEach(([k,f])=>document.querySelector('#atlas-'+k).innerHTML=f());
    document.querySelectorAll('.atlas-family-legend').forEach(el=>el.innerHTML=data.families.map(f=>`<button type="button" data-family="${esc(f.name)}" aria-pressed="${family===f.name}"><i style="background:${f.color}"></i>${esc(f.name)} <span>${sum(f.behaviors,'tasks')}</span></button>`).join(''));
    document.querySelector('#atlas-outcome-legend').innerHTML=data.outcomes.map(d=>`<button type="button" data-outcome="${esc(d.name)}" aria-pressed="${outcome===d.name}"><i style="background:${d.color}"></i>${esc(d.name)} <span>${d.value.toFixed(2)}%</span></button>`).join('');
    const fs=data.families.filter(f=>!family||f.name===family),total=fs.reduce((n,f)=>n+sum(f.behaviors,'trajectories'),0);
    document.querySelector('#atlas-selection').textContent=`${family||'All families'} · ${fmt(total)} trajectories`;
    if(expanded) document.querySelector('#atlas-dialog-content').innerHTML=charts[expanded]();
  }
  function showTip(el) {
    tip.replaceChildren();
    const title=document.createElement('strong'),detail=document.createElement('span');
    title.textContent=el.dataset.tipTitle;detail.textContent=el.dataset.tipDetail;tip.append(title,detail);tip.hidden=false;
    const r=el.getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,r.left+r.width/2-tip.offsetWidth/2))+'px';
    tip.style.top=Math.max(8,Math.min(innerHeight-tip.offsetHeight-8,r.top-tip.offsetHeight-10))+'px';
  }
  function onClick(e) {
    const f=e.target.closest('[data-family]'),o=e.target.closest('[data-outcome]'),expand=e.target.closest('[data-chart-expand]');
    if(f){family=family===f.dataset.family?null:f.dataset.family;tip.hidden=true;render();}
    else if(o){outcome=outcome===o.dataset.outcome?null:o.dataset.outcome;tip.hidden=true;render();}
    else if(expand){expanded=expand.dataset.chartExpand;document.querySelector('#atlas-dialog-title').textContent={taxonomy:'Tasks & contact behaviors',outcomes:'Execution outcomes',behaviors:'Trajectories by contact behavior'}[expanded];document.querySelector('#atlas-dialog-content').innerHTML=charts[expanded]();dialog.showModal();}
    else {const m=e.target.closest('.atlas-mark');if(m)showTip(m);}
  }
  [root,dialog].forEach(el=>{
    el.addEventListener('click',onClick);
    el.addEventListener('pointerover',e=>{const m=e.target.closest('.atlas-mark');if(m)showTip(m);});
    el.addEventListener('pointerout',e=>{if(e.target.closest('.atlas-mark'))tip.hidden=true;});
    el.addEventListener('focusin',e=>{if(e.target.matches('.atlas-mark'))showTip(e.target);});
    el.addEventListener('focusout',()=>tip.hidden=true);
    el.addEventListener('keydown',e=>{if(e.target.matches('.atlas-mark')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
  });
  // Keep tooltips in the dialog's top layer when enlarged.
  dialog.addEventListener('close',()=>{expanded=null;tip.hidden=true;root.append(tip);});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();else if(dialog.open)dialog.append(tip);});
  root.addEventListener('click',()=>{if(dialog.open)dialog.append(tip);});
  document.querySelector('#atlas-dialog-close').onclick=()=>dialog.close();
  document.querySelector('#atlas-sort').onchange=()=>{tip.hidden=true;render();};
  document.querySelector('#atlas-reset').onclick=()=>{family=null;outcome=null;document.querySelector('#atlas-sort').value='family';tip.hidden=true;render();};
  window.addEventListener('scroll',()=>tip.hidden=true,{passive:true});
  fetch('static/data/touchatlas.json').then(r=>{if(!r.ok)throw Error('Data unavailable');return r.json();}).then(d=>{data=d;render();}).catch(()=>{root.innerHTML='<p>Chart data could not be loaded. Please reload the page.</p>';});
})();
