(() => {
  document.querySelectorAll('#real-world-videos, .additional-task-gallery').forEach(gallery=>{
  const tabs=[...gallery.querySelectorAll('[role="tab"]')];
  let syncPanel=null, syncVideos=[], syncFrame=0, syncRun=0;
  function setPlayIcon(button,state='play'){
    const label=state==='pause'?'Pause all':state==='loading'?'Loading…':'Play all';
    button.setAttribute('aria-label',label);button.title=label;
    button.innerHTML=state==='pause'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z"/></svg>';
    button.insertAdjacentHTML('beforeend',`<span class="sync-play-label">${label}</span>`);
    button.disabled=state==='loading';
  }
  function updateProgress(panel){
    const range=panel.querySelector('[data-sync-progress]');if(!range)return;
    const duration=Math.max(0,...[...panel.querySelectorAll('.real-world-task video')].map(v=>Number(v.dataset.duration)));
    range.max=String(duration);range.value=panel.dataset.syncTime||'0';
    const format=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
    panel.querySelector('[data-sync-clock]').textContent=`${format(Number(range.value))} / ${format(duration)}`;
    range.style.setProperty('--progress',`${duration?100*Number(range.value)/duration:0}%`);
  }
  function stopSync(){
    syncRun++;cancelAnimationFrame(syncFrame);
    const videos=syncVideos;syncVideos=[];syncPanel=null;
    videos.forEach(video=>{video.pause();delete video.dataset.groupSync;});
    gallery.querySelectorAll('[data-sync-play]').forEach(button=>setPlayIcon(button));
  }
  async function startSync(panel,paused=false){
    const videos=[...panel.querySelectorAll('.real-world-task video')];
    const resume=syncPanel===panel?Math.min(...videos.filter(v=>!v.ended).map(v=>v.currentTime)):Number(panel.dataset.syncTime||0);
    stopSync();
    const run=syncRun;
    syncPanel=panel;syncVideos=videos;
    const button=panel.querySelector('[data-sync-play]');
    setPlayIcon(button,'loading');
    panel.querySelector('[data-sync-status]').textContent='';
    document.querySelectorAll('video').forEach(video=>{if(!videos.includes(video))video.pause();});
    try{
      await Promise.all(videos.map(video=>new Promise((resolve,reject)=>{
        if(video.readyState>=3){resolve();return;}
        const cleanup=()=>{clearTimeout(timer);video.removeEventListener('canplay',ready);video.removeEventListener('error',failed);};
        const ready=()=>{cleanup();resolve();};
        const failed=()=>{cleanup();reject(new Error('Video unavailable'));};
        const timer=setTimeout(failed,15000);
        video.addEventListener('canplay',ready);video.addEventListener('error',failed);
        video.preload='auto';video.load();
      })));
      if(run!==syncRun)return;
      const duration=Math.max(...videos.map(v=>v.duration));
      const time=!Number.isFinite(resume)||(!paused&&resume>=duration-.1)?0:resume;
      videos.forEach(video=>{video.dataset.groupSync='true';video.muted=true;video.playbackRate=1;video.currentTime=Math.min(time,Math.max(0,video.duration-.04));});
      panel.dataset.syncTime=String(time);updateProgress(panel);
      if(paused){stopSync();return;}
      await Promise.all(videos.filter(v=>time<v.duration).map(video=>video.play()));
      if(run!==syncRun)return;
      const master=videos.reduce((a,b)=>a.duration>b.duration?a:b);
      setPlayIcon(button,'pause');
      function align(){
        if(run!==syncRun)return;
        panel.dataset.syncTime=String(master.currentTime);updateProgress(panel);
        videos.forEach(video=>{
          const target=Math.min(master.currentTime,Math.max(0,video.duration-.04));
          if(Math.abs(video.currentTime-target)>.18)video.currentTime=target;
          if(video!==master&&master.currentTime>=video.duration){video.pause();}
          if(video.paused&&master.currentTime<video.duration-.04&&!video.ended)video.play().catch(()=>{});
        });
        if(master.ended){stopSync();return;}
        syncFrame=requestAnimationFrame(align);
      }
      syncFrame=requestAnimationFrame(align);
    }catch(error){
      if(run!==syncRun)return;
      stopSync();panel.querySelector('[data-sync-status]').textContent='Unable to play all videos. Please try again.';
    }
  }
  document.addEventListener('play',event=>{if(syncPanel&&event.target.tagName==='VIDEO'&&!syncVideos.includes(event.target))stopSync();},true);
  const panels=[...gallery.querySelectorAll('[role="tabpanel"], [data-sync-panel]')];
  panels.forEach(panel=>{
    panel.querySelectorAll('video').forEach(video=>video.dataset.duration=video.dataset.duration||'31');
    const controls=document.createElement('div');controls.className='dataset-demo-sync';controls.dataset.panel=panel.id;
    controls.innerHTML='<button type="button" data-sync-play></button><input type="range" min="0" max="31" step="0.01" value="0" data-sync-progress aria-label="Synchronized task video progress"><span data-sync-clock class="dataset-demo-clock"></span><span data-sync-status role="status"></span>';
    panel.prepend(controls);
    const play=controls.querySelector('button'),progress=controls.querySelector('input');setPlayIcon(play);updateProgress(panel);
    play.addEventListener('click',()=>syncPanel===panel?stopSync():startSync(panel));
    let seekPlaying=false,dragging=false;
    progress.addEventListener('input',()=>{
      if(!dragging){seekPlaying=syncPanel===panel;dragging=true;}
      stopSync();panel.dataset.syncTime=progress.value;updateProgress(panel);
    });
    progress.addEventListener('change',()=>{dragging=false;startSync(panel,!seekPlaying);});
  });
  function select(tab){
    stopSync();gallery.querySelectorAll('video').forEach(video=>video.pause());
    tabs.forEach(button=>{button.setAttribute('aria-selected',String(button===tab));button.tabIndex=button===tab?0:-1;});
    panels.forEach(panel=>panel.hidden=panel.id!==tab.getAttribute('aria-controls'));
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      select(tabs[next]);tabs[next].focus();
    });
  });
  });
})();
