(() => {
  const gallery=document.querySelector('#dataset-videos');
  if(!gallery)return;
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
    const duration=Math.max(0,...[...panel.querySelectorAll('.dataset-demo-card:not([hidden]) video')].map(v=>Number(v.dataset.duration)));
    range.max=String(duration);range.value=panel.dataset.syncTime||'0';
    const format=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
    panel.querySelector('[data-sync-clock]').textContent=`${format(Number(range.value))} / ${format(duration)}`;
    range.style.setProperty('--progress',`${duration?100*Number(range.value)/duration:0}%`);
  }
  function stopSync(){
    syncRun++;cancelAnimationFrame(syncFrame);
    const videos=syncVideos;syncVideos=[];syncPanel=null;
    videos.forEach(video=>video.pause());
    gallery.querySelectorAll('[data-sync-play]').forEach(button=>setPlayIcon(button));
  }
  async function startSync(panel,paused=false){
    const videos=[...panel.querySelectorAll('.dataset-demo-card:not([hidden]) video')];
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
      videos.forEach(video=>{video.muted=true;video.playbackRate=1;video.currentTime=Math.min(time,Math.max(0,video.duration-.04));});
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
          const target=Math.min(master.currentTime,video.duration);
          if(Math.abs(video.currentTime-target)>.18)video.currentTime=target;
          if(video.paused&&master.currentTime<video.duration&&!video.ended)video.play().catch(()=>{});
        });
        if(videos.every(v=>v.ended)){stopSync();return;}
        syncFrame=requestAnimationFrame(align);
      }
      syncFrame=requestAnimationFrame(align);
    }catch(error){
      if(run!==syncRun)return;
      stopSync();panel.querySelector('[data-sync-status]').textContent='Unable to play all videos. Please try again.';
    }
  }
  document.addEventListener('play',event=>{if(syncPanel&&event.target.tagName==='VIDEO'&&!syncVideos.includes(event.target))stopSync();},true);
  function select(tab){
    stopSync();
    gallery.querySelectorAll('video').forEach(video=>video.pause());
    tabs.forEach(button=>{
      const active=button===tab;
      button.setAttribute('aria-selected',String(active));
      button.tabIndex=active?0:-1;
      document.getElementById(button.getAttribute('aria-controls')).hidden=!active;
    });
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      select(tabs[next]);tabs[next].focus();
    });
  });
  fetch('static/data/dataset-demos.json').then(response=>{
    if(!response.ok)throw new Error('Could not load demo list');
    return response.json();
  }).then(clips=>{
    ['within','cross','outcome'].forEach(group=>{
      const panel=document.getElementById(`demo-panel-${group}`);
      const categories=[...new Set(clips.filter(clip=>clip.group===group).map(clip=>clip.tag))];
      const filters=document.createElement('div');filters.className='dataset-demo-filters';
      filters.setAttribute('role','group');filters.setAttribute('aria-label','Demo categories');
      categories.forEach((category,index)=>{
        const button=document.createElement('button');button.type='button';button.textContent=category;
        button.setAttribute('aria-pressed',String(index===0));
        button.addEventListener('click',()=>{
          stopSync();panel.dataset.syncTime='0';
          panel.querySelectorAll('video').forEach(video=>video.pause());
          panel.dataset.selectedCategory=category;
          filters.querySelectorAll('button').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
          panel.querySelectorAll('.dataset-demo-card').forEach(card=>{card.hidden=card.dataset.category!==category;});
          updateProgress(panel);
        });
        filters.append(button);
      });
      const controls=document.createElement('div');controls.className='dataset-demo-sync';
      const play=document.createElement('button');play.type='button';play.dataset.syncPlay='';setPlayIcon(play);
      play.addEventListener('click',()=>{if(syncPanel===panel){stopSync();}else{startSync(panel);}});
      const progress=document.createElement('input');progress.type='range';progress.min='0';progress.max='0';progress.step='0.01';progress.value='0';progress.dataset.syncProgress='';progress.setAttribute('aria-label','Synchronized video progress');
      let seekPlaying=false,dragging=false;
      progress.addEventListener('input',()=>{
        if(!dragging){seekPlaying=syncPanel===panel;dragging=true;}
        stopSync();panel.dataset.syncTime=progress.value;updateProgress(panel);
      });
      progress.addEventListener('change',()=>{dragging=false;startSync(panel,!seekPlaying);});
      const clock=document.createElement('span');clock.dataset.syncClock='';clock.className='dataset-demo-clock';
      const status=document.createElement('span');status.dataset.syncStatus='';status.setAttribute('role','status');
      controls.append(play,progress,clock,status);
      const toolbar=document.createElement('div');toolbar.className='dataset-demo-toolbar';toolbar.append(filters,controls);
      panel.dataset.selectedCategory=categories[0];panel.append(toolbar);
    });
    clips.forEach(clip=>{
    const card=document.createElement('article');card.className='dataset-demo-card';
    card.dataset.category=clip.tag;
    card.hidden=clip.tag!==document.getElementById(`demo-panel-${clip.group}`).dataset.selectedCategory;
    const video=document.createElement('video');
    video.controls=true;video.playsInline=true;video.preload='none';video.dataset.duration=String(clip.duration);
    video.poster=`static/images/video-posters/dataset/${clip.id}.jpg?v=${clip.version||1}`;
    video.src=`static/videos/dataset/${clip.id}.mp4?v=${clip.version||1}`;
    video.setAttribute('aria-label',`${clip.tag}: ${clip.title}`);
    video.addEventListener('play',()=>{
      if(syncVideos.includes(video))return;
      stopSync();document.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause();});
    });

    const media=document.createElement('div');media.className='dataset-demo-media';
    media.append(video);
    const caption=document.createElement('div');caption.className='dataset-demo-caption';
    const tag=document.createElement('span');tag.textContent=clip.tag;
    const title=document.createElement('h4');title.textContent=clip.title;
    caption.append(tag,title);card.append(media,caption);
    document.getElementById(`demo-panel-${clip.group}`).append(card);
    });
    const within=document.getElementById('demo-panel-within');
    const withinCards=[...within.querySelectorAll('.dataset-demo-card')];
    const comparison=document.createElement('div');comparison.className='within-comparison';
    const nominal=document.createElement('div');nominal.className='within-nominal';
    const alternatives=document.createElement('div');alternatives.className='within-alternatives';
    const nominalHeading=document.createElement('h4');nominalHeading.className='within-group-heading';nominalHeading.textContent='Nominal execution';
    const alternativesHeading=document.createElement('h4');alternativesHeading.className='within-group-heading';alternativesHeading.textContent='Alternative strategies';
    const alternativesGrid=document.createElement('div');alternativesGrid.className='within-alternatives-grid';
    nominal.append(nominalHeading,withinCards[0]);alternativesGrid.append(...withinCards.slice(1));
    alternatives.append(alternativesHeading,alternativesGrid);comparison.append(nominal,alternatives);within.append(comparison);
    gallery.querySelectorAll('.dataset-demo-panel').forEach(updateProgress);
  }).catch(()=>{
    gallery.querySelectorAll('[role="tabpanel"]').forEach(panel=>{panel.textContent='Videos could not be loaded. Please refresh the page.';});
  });
})();
