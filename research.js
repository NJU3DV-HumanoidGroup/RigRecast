(() => {
  "use strict";
  const q=s=>document.querySelector(s);
  const methods=[...q("#angle tbody").rows].map(row=>[row.cells[0].textContent,...[...row.cells].slice(1).map(c=>Number(c.textContent))]);
  const ours=methods.find(row=>row[0]==="RigRecast"), rivals=methods.filter(row=>row!==ours),select=q("#angle-method");
  rivals.forEach(([name],i)=>select.add(new Option(name,String(i))));select.value=String(rivals.findIndex(row=>row[0]==="NeoVerse"));
  function plot(){
    const chart=q("#angle-chart");chart.replaceChildren();
    function svg(type,attrs,caption){const el=document.createElementNS("http://www.w3.org/2000/svg",type);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(caption!==undefined)el.textContent=caption;chart.append(el);return el;}
    const xs=[1,70,140,178].map(v=>52+v/180*510),y=v=>198-v*174,base=rivals[Number(select.value)];
    [0,.25,.5,.75,1].forEach(t=>{svg("line",{x1:49,x2:568,y1:y(t),y2:y(t),stroke:"#d4dace"});svg("text",{x:41,y:y(t)+4,"text-anchor":"end"},t.toFixed(2))});
    xs.forEach((x,i)=>svg("text",{x:x,y:223,"text-anchor":"middle"},["1°","70°","140°","178°"][i]));
    for(const [row,color,dashed] of [[base,"#855332",true],[ours,"#235844",false]]){
      const values=row.slice(1);
      svg("polyline",{points:values.map((v,i)=>xs[i]+","+y(v)).join(" "),fill:"none",stroke:color,"stroke-width":3,"stroke-dasharray":dashed?"5 4":"none"});
      values.forEach((v,i)=>svg("circle",{cx:xs[i],cy:y(v),r:4.5,fill:dashed?"white":color,stroke:color,"stroke-width":2}));
    }
    q("#chart-cap").textContent="Traffic IoU by approximate viewing angle. Solid: RigRecast. Dashed: "+base[0]+".";
  }
  select.onchange=plot;plot();
  document.querySelectorAll("[data-table]").forEach(b=>b.onclick=()=>{
    document.querySelectorAll("[data-table]").forEach(x=>{const active=x===b;x.setAttribute("aria-pressed",active);q("#"+x.dataset.table).hidden=!active;});
  });
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  for(const v of document.querySelectorAll("[data-film]")){
    let paused=false,manual=false;
    const attach=()=>{if(!v.hasAttribute("src"))v.src=v.dataset.film;};
    ViewportPlayer.register(v,'solo',attach,()=>!paused&&(!reduce.matches||manual));
    function claim(){attach();ViewportPlayer.focus(v);}
    v.addEventListener("pointerdown",claim);
    v.addEventListener("focus",claim);
    v.addEventListener("pause",()=>{if(ViewportPlayer.active(v)&&!document.hidden&&v.paused&&!v.ended)paused=true;});
    v.addEventListener("play",()=>{if(ViewportPlayer.active(v)){paused=false;manual=true;}});
  }
  for(const b of document.querySelectorAll("[data-detail]")){
    b.onclick=()=>{const active=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",String(active));b.closest(".plate").classList.toggle("detail",active);};
  }
})();
