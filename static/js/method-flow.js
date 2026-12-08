(async () => {
  const figure=document.querySelector('.method-main-figure');if(!figure)return;
  const button=figure.querySelector('.zoom-figure'),image=button.querySelector('img');
  const NS='http://www.w3.org/2000/svg';
  try{
    const [source,metadata]=await Promise.all([fetch('static/images/method-animation.svg?v=bold-corrected').then(r=>{if(!r.ok)throw Error();return r.text();}),fetch('static/data/method-vector.json?v=images-no-language').then(r=>r.json())]);
    const sourceSvg=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
    if(sourceSvg.localName!=='svg')throw Error();
    const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 2160 1080');
    svg.classList.add('method-source-vector');svg.setAttribute('aria-hidden','true');
    const defs=sourceSvg.querySelector('defs').cloneNode(true);svg.append(defs);
    const overlay=document.createElementNS(NS,'g');overlay.setAttribute('transform','translate(25.05267029 3.35895217) scale(1.65294963 1.65317784)');svg.append(overlay);
    button.append(svg);
    const items=[];
    metadata.forEach(info=>{
      const nodes=[...sourceSvg.querySelectorAll(`[data-drawing="${info.index}"]`)];
      nodes.forEach((original,i)=>{
        const node=original.cloneNode(true);let branch=node;
        for(let parent=original.parentElement;parent&&parent!==sourceSvg;parent=parent.parentElement){const group=parent.cloneNode(false);group.append(branch);branch=group;}
        overlay.append(branch);
        const fill=node.getAttribute('fill'),stroke=node.getAttribute('stroke'),width=node.getAttribute('stroke-width');
        const item={...info,node,fill,stroke,width,gradient:null};
        const arrow=['feedback','state-arrow','state-up','action-arrow','output'].includes(info.role)||(info.role==='inject'&&info.type==='f')||(info.role==='input'&&info.index===1554);
        if(arrow&&fill&&fill!=='none'){
          const gradient=document.createElementNS(NS,'linearGradient'),id=`method-flow-gradient-${info.index}-${i}`;
          gradient.id=id;gradient.setAttribute('spreadMethod','repeat');
          const horizontal=!['feedback','inject','state-up'].includes(info.role)&&info.rect[2]-info.rect[0]>info.rect[3]-info.rect[1];
          gradient.setAttribute('x1','0');gradient.setAttribute('x2',horizontal?'1':'0');gradient.setAttribute('y1','0');gradient.setAttribute('y2',horizontal?'0':'1');
          const color=info.role==='action-arrow'?'#087d62':'#7135c4';
          [[0,fill],[.18,fill],[.32,color],[.52,color],[.68,fill],[1,fill]].forEach(([offset,color])=>{const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',String(offset));stop.setAttribute('stop-color',color);gradient.append(stop);});
          defs.append(gradient);item.gradient=gradient;item.horizontal=horizontal;item.paint=`url(#${id})`;
        }
        if(info.role==='action'){
          const wrap=document.createElementNS(NS,'g');node.parentNode.insertBefore(wrap,node);wrap.append(node);item.wrap=wrap;
        }
        items.push(item);
      });
    });
    const tokenColumns=[...new Set(items.filter(i=>i.role==='token').map(i=>i.rect[0].toFixed(2)))].map(Number).sort((a,b)=>a-b);
    const feedbackOrder=[600,540,601,602,661,603,662,663,723,665,724,725];
    const actionXs=[...new Set(items.filter(i=>i.role==='action').map(i=>i.rect[0]))].sort((a,b)=>a-b);
    const mix=(from,to,amount)=>{const a=from.match(/^#([0-9a-f]{6})$/i),b=to.match(/^#([0-9a-f]{6})$/i);if(!a||!b)return from;return '#'+[0,2,4].map(i=>Math.round(parseInt(a[1].slice(i,i+2),16)*(1-amount)+parseInt(b[1].slice(i,i+2),16)*amount).toString(16).padStart(2,'0')).join('');};
    let time=0,playing=false,last=0,frame=0,inView=false;
    function render(time){
      svg.setAttribute('data-flow-time',time.toFixed(2));
      // All three layers remain active. A shared tactile clock drives both
      // feedback routes; state arrival modulates generation without stopping it.
      const cycle=(value)=>((value%1)+1)%1;
      const wave=(value)=>Math.pow((1+Math.cos(2*Math.PI*value))/2,3);
      const inputEnd=4.2,outputStart=23.8; // 1.5 s input, 7 s coordinated execution, 1.5 s output.
      const flowTime=Math.max(0,Math.min(27.999,(time-inputEnd)/(outputStart-inputEnd)*28));
      const inMain=time>=inputEnd&&time<outputStart;
      const envelope=(p)=>p<=0||p>=1?0:Math.sin(Math.PI*p);
      items.forEach(item=>{
        const {role,phase,node,rect}=item;
        const x=Math.max(0,Math.min(1,((rect[0]+rect[2])/2-310)/780));
        const column=['wam','expert','inject'].includes(role)?phase:rect[0]<530?0:rect[0]<790?1:2;
        // One spatial clock for all layers: a column receives touch,
        // updates its state, and injects into its matching WAM step.
        const lane=flowTime/28-column/3-1/6;
        const stepLight=(index)=>{const distance=Math.abs(((flowTime/28*12-.5-index+18)%12)-6);return .08+.92*Math.pow(Math.max(0,1-distance/.85),.65);};
        const feedback=wave(lane+.045);
        const injection=wave(lane-.025);
        const generation=wave(lane);
        let strength=.12;
        if(role==='input')strength=envelope(time/inputEnd);
        if(role==='touch')strength=.2+.8*wave(flowTime/28+.07);
        if(['crac','action'].includes(role)){const center=(rect[0]+rect[2])/2;const index=actionXs.reduce((best,x,i)=>Math.abs(x+10-center)<Math.abs(actionXs[best]+10-center)?i:best,0);strength=stepLight(index);}
        if(role==='action-arrow')strength=.12+.88*wave(lane+.06);
        if(role==='feedback')strength=stepLight(feedbackOrder.indexOf(item.index));
        if(role==='aggregation')strength=.12+.88*wave(lane+.03);
        if(role==='state-up')strength=.12+.88*wave(lane+.02);
        if(role==='state'||role==='state-arrow')strength=.12+.88*wave(lane+.01);
        if(role==='inject')strength=.12+.88*injection;
        if(role==='wam'||role==='expert')strength=.12+.88*injection;
        if(role==='token'){
          const order=tokenColumns.indexOf(Number(rect[0].toFixed(2)));
          const tokenLane=order===0?0:order===1?1:2;
          const rowY=rect[1]<155?82.5:rect[1]<230?163.9:235.6;
          const row=Math.max(0,Math.min(3,Math.round((rect[1]-rowY)/17.25)));
          strength=stepLight(tokenLane*4+row);
        }
        if(role==='output'){const delay=[753,754].includes(item.index)?.8:0;strength=envelope((time-outputStart-delay)/(28-outputStart-delay));}
        if(!inMain&&!['input','output'].includes(role))strength=0;
        node.setAttribute('data-flow-strength',strength.toFixed(3));
        node.setAttribute('opacity',String(Math.pow(strength,1.5)*(role==='expert'?.30:.78)));
        if(item.gradient){
          node.setAttribute('fill',item.paint);
          // The light stays inside the original arrow geometry.
          const period=7;
          // The bright band reaches each arrow tip at its column's peak.
          const arrival=role==='feedback'?-.045:role==='inject'?.025:role==='state-up'?-.02:0;
          const progress=role==='input'?Math.min(1,time/inputEnd)-.42:role==='output'?Math.max(0,(time-outputStart)/(28-outputStart))-.42:role==='feedback'?cycle(flowTime/28*12-feedbackOrder.indexOf(item.index))-.42:cycle(flowTime/period-column/3-arrival+.58);
          item.gradient.setAttribute('gradientTransform',item.horizontal?`translate(${progress} 0)`:`translate(0 ${progress})`);
          node.setAttribute('stroke',item.paint);node.setAttribute('stroke-width',role==='action-arrow'?'.35':'.9');
          node.style.filter=`drop-shadow(0 0 ${1+strength*2}px ${role==='action-arrow'?'#389c84':'#9670cd'})`;
        }else{
          if(item.stroke){node.setAttribute('stroke-width',String(Number(item.width||1)*(1+strength*2.3)));node.style.filter=`drop-shadow(0 0 ${strength*2.8}px ${item.stroke})`;}
          if(role==='token'&&item.stroke){node.setAttribute('stroke',mix(item.stroke,'#087bc3',strength));node.setAttribute('stroke-width',String(.7+strength*2.1));node.style.filter=`drop-shadow(0 0 ${strength*4}px #42b5e8)`;}
          if(['wam','inject'].includes(role)&&item.stroke){node.setAttribute('stroke',mix(item.stroke,'#8044cf',injection));node.setAttribute('stroke-width',String(Number(item.width||1)*(1+injection*3)));node.style.filter=`drop-shadow(0 0 ${injection*5}px #a06cde)`;}
          if(['input','output'].includes(role)&&item.stroke){
            const color=rect[1]<155?'#258cc4':rect[1]<235?'#d77b52':'#269d82';
            node.setAttribute('stroke',color);node.setAttribute('vector-effect','non-scaling-stroke');
            node.setAttribute('stroke-width',String(1+strength*2.4));
            node.style.filter=`drop-shadow(0 0 ${strength*4}px ${color})`;
          }
          if(item.wrap)item.wrap.removeAttribute('transform');
          if(item.fill&&item.fill!=='none'){
            const tint=role==='action'?'#299e80':['state','aggregation'].includes(role)?'#bba0df':role==='crac'?'#e4cd88':role==='expert'?(rect[1]<155?'#bbd7ee':rect[1]<235?'#f3cab7':'#b7ded1'):null;
            if(role==='expert'){const activeColor=rect[1]<155?'#92c6ee':rect[1]<235?'#f2b18e':'#83d3ba';node.setAttribute('fill',mix(mix(item.fill,activeColor,generation*.65),'#c4a0ed',injection*.78));}
            else if(role==='token'){const color=rect[1]<155?'#55b6ef':rect[1]<235?'#ef976b':'#41c4a4';node.setAttribute('fill',mix(item.fill,color,strength*.85));}
            else if(role==='input'&&[25,26,27].includes(item.index)){const color=item.index===25?'#78bee9':item.index===26?'#efad8d':'#79cbb5';node.setAttribute('fill',mix(item.fill,color,strength*.7));}
            else node.setAttribute('fill',tint?mix(item.fill,tint,strength):item.fill);
          }
        }
      });
    }
    // Crossfade the entire animation layer across the ten-second boundary.
    // The incoming cycle advances during the overlap, so it never restarts
    // from a different frame when the next cycle becomes the active layer.
    let outgoing=null;
    const overlap=1.68; // 0.6 real seconds at 2.8 timeline units per second.
    function present(){
      if(outgoing){outgoing.remove();outgoing=null;}
      overlay.removeAttribute('opacity');
      const sceneTime=overlap+time/28*(28-overlap);
      render(sceneTime);
      if(sceneTime>28-overlap){
        outgoing=overlay.cloneNode(true);outgoing.setAttribute('aria-hidden','true');
        svg.insertBefore(outgoing,overlay);
        const incomingTime=sceneTime-(28-overlap);
        render(incomingTime);
        const p=incomingTime/overlap,blend=p*p*(3-2*p);
        outgoing.setAttribute('opacity',String(1-blend));
        overlay.setAttribute('opacity',String(blend));
      }
    }
    function setPlaying(value){
      if(playing===value)return;
      playing=value;cancelAnimationFrame(frame);last=0;
      if(playing)frame=requestAnimationFrame(tick);
    }
    function tick(now){if(!playing)return;time=(time+(last?Math.min((now-last)/1000,.1)*2.8:0))%28;last=now;present();frame=requestAnimationFrame(tick);}
    document.addEventListener('visibilitychange',()=>setPlaying(inView&&!document.hidden));
    new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;setPlaying(inView&&!document.hidden);},{threshold:0}).observe(figure);
    present();
  }catch(error){console.error('Method animation could not load',error);}
})();
