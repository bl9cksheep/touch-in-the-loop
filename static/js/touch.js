const methodContent={wam:["Visuo-Tactile World Action Model","Jointly predicts future visual observations, tactile observations, and actions. Visual, tactile, and action experts share a Mixture-of-Transformers backbone with asymmetric attention.","approximately 1.0 s generation"],crac:["Contact-Reactive Action Correction","Uses observed touch, predicted touch, and robot state to predict gated action residuals. The robot applies the latest refinement to its nominal action at each control step.","residual updates every 33 ms"],sim:["Streaming Interaction Modulation","Aggregates live touch and action residuals into a recurrent Interaction State. Updated tokens modulate subsequent denoising steps of the tactile and action experts without restarting next-chunk generation.","approximately 133 ms"]};
const moduleFigures={wam:['static/images/module-wam.svg?v=bold-fixed','Asymmetric MoT attention mask from the manuscript'],sim:['static/images/module-sim.svg?v=no-title','Streaming Interaction Modulation, manuscript subfigure (a)'],crac:['static/images/module-crac.svg?v=no-title','Contact-Reactive Action Correction, manuscript subfigure (b)']};
const tabs=[...document.querySelectorAll('[data-step]')];
function activate(tab){tabs.forEach(b=>{b.setAttribute('aria-selected',String(b===tab));b.tabIndex=b===tab?0:-1});const c=methodContent[tab.dataset.step],panel=document.querySelector('#method-detail');panel.setAttribute('aria-labelledby',tab.id);panel.querySelector('h3').textContent=c[0];panel.querySelector('p').textContent=c[1];panel.querySelector('span').textContent=c[2];const [src,alt]=moduleFigures[tab.dataset.step],figure=document.querySelector('.method-module-layout .module-figure'),button=figure.querySelector('button'),img=button.querySelector('img');figure.dataset.module=tab.dataset.step;button.dataset.image=src;button.setAttribute('aria-label','Enlarge '+alt);img.src=src;img.alt=alt}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;activate(tabs[n]);tabs[n].focus()}})});
const dialog=document.querySelector('#figure-dialog');document.querySelectorAll('.zoom-figure').forEach(b=>b.addEventListener('click',()=>{const img=document.querySelector('#enlarged-figure');img.src=b.dataset.image;img.alt=b.querySelector('img').alt;dialog.showModal()}));document.querySelector('#close-figure').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});

// Keep audio and playback focused on the selected video.
document.querySelectorAll('video').forEach(video => {
  video.addEventListener('play', () => {
    if(video.dataset.groupSync==='true')return;
    document.querySelectorAll('video').forEach(other => { if (other !== video) other.pause(); });
  });
});

// Keep every module panel at the CRAC figure's fitted height when switching tabs.
const moduleLayout=document.querySelector('.method-module-layout');
const moduleFigure=moduleLayout?.querySelector('.module-figure');
if(moduleFigure){
  const sizeModulePanels=()=>{const width=moduleFigure.getBoundingClientRect().width;const height=Math.min(300,Math.max(0,width-22)*369.5/647)+22;moduleLayout.style.setProperty('--module-panel-height',`${height}px`);};
  new ResizeObserver(sizeModulePanels).observe(moduleFigure);
  sizeModulePanels();
}
