// A co-visible camera input and output can autoplay, each on its own clock.
window.ViewportPlayer=(()=>{
  const items=new Map(),near=new Set(),inFlight=new WeakSet(),releaseTimers=new WeakMap();
  let active=new Set(),pinned=null,timer=0,frame=0,warm=null,warmTimer=0,lookAhead=null;
  let lastY=scrollY,direction=1;
  const nearby=new Set();
  const margin=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting)nearby.add(e.target);else nearby.delete(e.target);
    scheduleWarm();
  },{rootMargin:'400px 0px'});
  function unload(v){
    if(!v.hasAttribute('src'))return;
    const item=items.get(v);
    if(item&&v.readyState>=1)item.resume={url:v.getAttribute('src'),time:v.currentTime};
    v.removeAttribute('src');v.preload='none';v.load();
  }
  function clearWarm(){
    const v=warm;warm=null;
    if(v&&!active.has(v))unload(v);
  }
  function enough(v){
    for(let i=0;i<v.buffered.length;i++)
      if(v.buffered.start(i)<=v.currentTime+.05&&v.buffered.end(i)>=Math.min(v.duration-.05,v.currentTime+4))return true;
    return false;
  }
  function scheduleWarm(){
    if(!warmTimer)warmTimer=setTimeout(()=>{warmTimer=0;prepare();},200);
  }
  function prepare(){
    const net=navigator.connection;
    if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||net?.saveData||['slow-2g','2g','3g'].includes(net?.effectiveType)){
      clearWarm();return;
    }
    for(const v of active)if(!items.get(v).allowed()||v.paused||!enough(v)){clearWarm();return;}
    const special=lookAhead?.();
    let candidate=special?.video;
    if(!candidate){
      let min=Infinity;
      for(const v of nearby){
        if(active.has(v)||!items.get(v)?.allowed())continue;
        const r=v.getBoundingClientRect();if(!r.width||!r.height)continue;
        const dist=direction>0?r.top-innerHeight:-r.bottom;
        if(dist < -Math.min(r.height*.4,160)||dist>=min)continue;
        min=dist;candidate=v;
      }
    }
    if(warm!==candidate)clearWarm();
    if(!candidate)return;
    warm=candidate;clearTimeout(releaseTimers.get(warm));warm.preload='auto';
    if(special)special.attach();else items.get(warm).attach();
  }
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      const v=e.target;if(!items.has(v))continue;clearTimeout(releaseTimers.get(v));
      if(e.isIntersecting)near.add(v);
      else{
        near.delete(v);
        if(v.hasAttribute('src'))releaseTimers.set(v,setTimeout(()=>{
          if(!near.has(v)&&!active.has(v)&&v!==warm&&v.paused)unload(v);
        },9000));
      }
    }
    scrollChanged();
  },{threshold:[0,.4,.6,1]});
  function select(){
    if(document.hidden)return [];
    const candidates=[];
    for(const v of near){
      const r=v.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      const h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
      if(h<.45*Math.min(r.height,innerHeight))continue;
      candidates.push({v,d:Math.abs(Math.min(Math.max(innerHeight/2,r.top),r.bottom)-innerHeight/2)+.01*Math.abs((r.top+r.bottom-innerHeight)/2)});
    }
    candidates.sort((a,b)=>a.d-b.d);
    if(!candidates.some(c=>c.v===pinned))pinned=null;
    const first=pinned||candidates[0]?.v;if(!first)return [];
    const kind=items.get(first).kind;
    if(kind==='solo')return [first];
    const other=candidates.find(c=>items.get(c.v).kind===(kind==='input'?'output':'input'));
    return other?[first,other.v]:[first];
  }
  function stop(v){
    if(!v.paused)v.pause();
  }
  function run(start){
    const next=new Set(select().filter(v=>start||active.has(v)));
    const changed=next.size!==active.size||[...next].some(v=>!active.has(v));
    const prev=active;active=next;if(next.has(warm))warm=null;else if(changed)clearWarm();
    for(const v of prev)if(!next.has(v))stop(v);
    for(const v of next){
      const i=items.get(v);
      if(!i.allowed()){stop(v);continue;}
      if(!start)continue;
      v.preload='auto';i.attach();
      if(v.paused&&!inFlight.has(v)){
        inFlight.add(v);v.play().catch(()=>{}).finally(()=>inFlight.delete(v));
      }
    }
    if(start)scheduleWarm();
  }
  function scrollChanged(){
    if(scrollY!==lastY){direction=scrollY>lastY?1:-1;lastY=scrollY;}
    // Pause on exit immediately; only start a new download once scrolling settles.
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;run(false);});
    clearTimeout(timer);timer=setTimeout(()=>run(true),80);
  }
  addEventListener('scroll',scrollChanged,{passive:true,capture:true});
  addEventListener('resize',scrollChanged,{passive:true});
  document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(document.hidden)clearWarm();run(true);});
  addEventListener('pagehide',()=>{clearTimeout(warmTimer);warmTimer=0;clearWarm();for(const v of active)stop(v);active.clear();});
  addEventListener('pageshow',scrollChanged);
  return {
    register(v,kind,attach,allowed){
      const item={kind,attach,allowed};items.set(v,item);observer.observe(v);margin.observe(v);
      for(const event of ['timeupdate','progress','playing'])v.addEventListener(event,()=>{if(active.has(v))scheduleWarm();});
      v.addEventListener('waiting',()=>{if(active.has(v))clearWarm();});
      v.addEventListener('loadedmetadata',()=>{
        const saved=item.resume;item.resume=null;
        if(saved&&saved.url===v.getAttribute('src')&&saved.time>0)v.currentTime=Math.min(saved.time,v.duration);
      });
      v.addEventListener('play',()=>{if(!active.has(v)||document.hidden)stop(v);});
    },
    registerNative(v,kind,attach){
      const reduce=matchMedia('(prefers-reduced-motion: reduce)');
      let paused=false,manual=false;
      this.register(v,kind,attach,()=>!paused&&(!reduce.matches||manual));
      const claim=()=>{attach();this.focus(v);};
      v.addEventListener('pointerdown',claim);
      v.addEventListener('focus',claim);
      v.addEventListener('pause',()=>{
        if(active.has(v)&&!document.hidden&&v.readyState>=1&&v.paused&&!v.ended)paused=true;
      });
      v.addEventListener('play',()=>{if(active.has(v)){paused=false;manual=true;}});
    },
    lookAhead(fn){lookAhead=fn;},
    promote(v){if(warm===v)warm=null;},
    unregister(v){observer.unobserve(v);margin.unobserve(v);near.delete(v);nearby.delete(v);active.delete(v);items.delete(v);clearTimeout(releaseTimers.get(v));},
    active:v=>active.has(v),
    focus(v){pinned=v;near.add(v);run(true);},
    refresh:()=>run(true),
    scrollChanged
  };
})();
