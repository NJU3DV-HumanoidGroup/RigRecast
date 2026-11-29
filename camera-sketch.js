"use strict";
// These are command-relative diagrams. No output-pose estimate is implied.
window.RecamSketch = (() => {
  const blue="#2878b9", coral="#d45242", ink="#435951", gray="#c8d3cd";
  const clamp=t=>Math.max(0,Math.min(1,t)), smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const smoother=t=>{t=clamp(t);return t*t*t*(10-15*t+6*t*t);};
  const rad=d=>d*Math.PI/180;
  const truckCameras={0:[0,-34,0],1:[9,-32,0],2:[27,24,-135],3:[-27,-22,45],4:[27,-22,-45],5:[-27,24,135],6:[0,34,180]};
  const cameras={...truckCameras,2:truckCameras[5],5:truckCameras[2]};
  function state(kind,t,meta={}) {
    t=clamp(t);const phase=smooth(t/.5);
    const lane=t<.35?smooth(t/.35):t<.55?1:t<.85?1-smooth((t-.55)/.3):0;
    const laneYaw=t<.35?-Math.sin(Math.PI*t/.35):t<.55?0:t<.85?Math.sin(Math.PI*(t-.55)/.3):0;
    return {t,yaw:kind==='spin'?360*smooth(t):kind==='turn'?180*phase:kind==='sweep'?60*Math.sin(2*Math.PI*smooth(t)):
      kind==='drift'?90*smoother((t*120-20)/20):kind==='lane'?10*laneYaw:(meta.yaw||0),
      lateral:kind==='lane'?3.5*lane:(meta.lateral||0),rise:kind==='drone'?8*phase:(meta.rise||0),
      back:kind==='drone'?2.5*phase:0,
      pitch:kind==='drone'?Math.atan2(phase*Math.sin(rad(55)),1-phase+phase*Math.cos(rad(55)))*180/Math.PI:0};
  }
  function draw(canvas,kind,time,meta={}) {
    const ctx=canvas.getContext('2d'),s=state(kind,clamp(time/12),meta);
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==320*pixelRatio){canvas.width=320*pixelRatio;canvas.height=380*pixelRatio;}
    ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);ctx.clearRect(0,0,320,380);
    ctx.fillStyle="#f8faf8";ctx.fillRect(0,0,320,380);
    function text(str,x,y,color=ink,size=13,align='center') {ctx.fillStyle=color;ctx.font=`${size}px Arial`;ctx.textAlign=align;ctx.fillText(str,x,y);}
    function line(points,color=gray,width=1.5,dashed=false){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dashed?[5,5]:[]);points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);}
    function arrow(x,y,x2,y2,color=ink){line([[x,y],[x2,y2]],color,2);const a=Math.atan2(y2-y,x2-x);line([[x2-8*Math.cos(a-.45),y2-8*Math.sin(a-.45)],[x2,y2],[x2-8*Math.cos(a+.45),y2-8*Math.sin(a+.45)]],color,2);}
    function camera(x,y,yaw,color,label='',scale=1){ctx.save();ctx.translate(x,y);ctx.rotate(-rad(yaw));ctx.scale(scale,scale);
      ctx.fillStyle=color+'18';ctx.strokeStyle=color;ctx.lineWidth=1.8;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-17,-36);ctx.lineTo(17,-36);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff";ctx.fillRect(-7,-5,14,10);ctx.strokeRect(-7,-5,14,10);ctx.restore();if(label)text(label,x,y+20,color,12);}
    function car(x,y,yaw=0,color=ink,scale=1){ctx.save();ctx.translate(x,y);ctx.rotate(-rad(yaw));ctx.scale(scale,scale);
      ctx.fillStyle="#fff";ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-20,-37,40,74,8);ctx.fill();ctx.stroke();
      ctx.strokeRect(-14,-22,28,17);ctx.strokeRect(-14,15,28,11);
      for(const xx of [-24,21])for(const yy of [-23,17]){ctx.fillStyle=color;ctx.fillRect(xx,yy,3,13);}ctx.restore();}
    function road(){line([[53,34],[53,331]]);line([[267,34],[267,331]]);for(const x of [107,213]){
      for(let y=8+(s.t*100)%40;y<332;y+=40)line([[x,y],[x,y+18]],gray,1);}
      arrow(286,112,286,48);text('forward',282,132,ink,10);}
    function rig(angle,selected,truck=false){road();
      if(kind==='drift'){
        car(160,194,0,blue);
        for(const [id,[x,y,h]] of Object.entries(cameras))if(id!=='1')camera(160+x*1.7,194+y*1.7,h,blue,'',.48);
      }
      if(truck){ctx.fillStyle='#fff';ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(136,108,48,132);ctx.strokeRect(136,74,48,34);text('truck',160,267,ink,13);}else car(160,194,angle);
      Object.entries(truck?truckCameras:cameras).filter(([id])=>!(kind==='drift'&&id==='1')&&!(truck&&id==='6')&&!(kind==='rig'&&meta.all&&id==='0')).forEach(([id,[x,y,h]])=>{
        const a=rad(angle),px=x*Math.cos(a)+y*Math.sin(a),py=-x*Math.sin(a)+y*Math.cos(a);
        const color=selected===null||Number(id)===selected?coral:gray;
        camera(160+px*(truck?1:1.5),(truck?105:194)+py*(truck?1:1.5),h+angle,color,String(id),.63);
      });
      if(kind!=='drift')camera(160,truck?285:143,0,blue,truck?'car input':'',.75);
    }
    let readout='';
    if(kind==='elevation'||kind==='drone'){
      text('SIDE VIEW',160,27,ink,11);line([[24,295],[294,295]],gray,2);
      ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(54,273,62,14);ctx.strokeRect(67,262,30,11);
      for(const x of [68,102]){ctx.beginPath();ctx.arc(x,291,6,0,7);ctx.stroke();}
      camera(102,259,-90,blue,'input',.8);
      const x=102-s.back*12,y=256-s.rise*20;
      camera(x,y,-90-s.pitch,coral,'target',1);
      line([[x,259],[x,y]],coral,1.5,true);text(`+${s.rise.toFixed(1)} m`,x+12,(y+259)/2,coral,13,'left');
      if(kind==='drone'){ctx.strokeStyle=coral;ctx.lineWidth=2;line([[x-22,y-19],[x+22,y-19]],coral,2);for(const px of [x-23,x+23]){ctx.beginPath();ctx.ellipse(px,y-22,10,3,0,0,7);ctx.stroke();}}
      text('Forward travel continues',160,339,ink,12);readout=kind==='drone'?`+${s.rise.toFixed(1)} m / down ${s.pitch.toFixed(0)}°`:`Elevation +${s.rise.toFixed(1)} m`;
    }else if(kind==='yaw'){
      text('HEADING OPTIONS',160,28,ink,11);ctx.strokeStyle=gray;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(160,173,90,0,7);ctx.stroke();ctx.setLineDash([]);
      for(const d of [0,45,90,135,180,-135,-90,-45]){const x=160-Math.sin(rad(d))*88,y=173-Math.cos(rad(d))*88;camera(x,y,d,meta.all||Math.abs(d-s.yaw)<.1?coral:gray,'',.56);}
      car(160,173,0,ink,.7);camera(160,164,0,blue,'',.65);arrow(160,173,160-Math.sin(rad(s.yaw))*76,173-Math.cos(rad(s.yaw))*76,coral);
      text('Same moving center',160,314,ink,13);text('Ring denotes headings, not positions',160,336,ink,11);readout=meta.all?'Virtual heading sweep + telephoto':`Target heading ${s.yaw>0?'left ':s.yaw<0?'right ':''}${Math.abs(s.yaw)}°`;
    }else if(kind==='rig'||kind==='truck'||kind==='drift'){
      rig(kind==='drift'?s.yaw:0,meta.camera===undefined?null:meta.camera,kind==='truck');
      if(kind==='drift'){arrow(160,313,160,280,coral);text('Same ego path / rotated rigid rig',160,354,ink,12);readout=`Rig yaw left ${s.yaw.toFixed(0)}°`;
      }else if(kind==='truck'){text('Native height / shifted rig origin',160,340,ink,11);readout='Mean-overlap alignment';}
      else{text('Front',160,49,ink,12);text('Rear',160,330,ink,12);readout=meta.all?'cam0 → six calibrated cameras':`cam0 → cam${meta.camera}`;}
    }else if(['shift','lane','spin','turn','sweep'].includes(kind)){
      road();line([[160,310],[160,48]],blue,1.4,true);car(160,236,0,ink,.85);
      if(kind==='shift'||kind==='lane'){
        const x=160-s.lateral*10;camera(160,196,0,blue,'',.8);camera(x,kind==='shift'?196:164,s.yaw,coral,'',.9);
        arrow(160,140,x,140,coral);text(`${Math.abs(s.lateral).toFixed(1)} m`,(160+x)/2,124,coral,13);
        if(kind==='lane'){const points=[];for(let i=0;i<=100;i++){const q=state('lane',i/100);points.push([160-q.lateral*10,300-i*2.3]);}line(points,coral,1.5,true);}
        readout=kind==='lane'?`Left offset ${s.lateral.toFixed(1)} m`:`Fixed ${s.lateral>0?'left':'right'} ${Math.abs(s.lateral)} m`;
      }else{
        const y=270-s.t*150;camera(160,196,0,blue,'',.65);camera(160,y,s.yaw,coral,'',1);
        ctx.strokeStyle=coral;ctx.lineWidth=2;ctx.beginPath();ctx.arc(160,y,31,-Math.PI/2,-Math.PI/2-rad(s.yaw),s.yaw>=0);ctx.stroke();
        text('Camera turns / ego path continues',160,350,ink,11);readout=`Camera yaw ${s.yaw.toFixed(0)}°`;
      }
    }else{
      road();car(160,275,0,blue,.8);
      if(kind==='replace'){car(160,124,0,blue,.8);arrow(122,190,195,190,coral);car(211,223,0,coral,.55);text('Swap asset, retain its path',160,351,ink,12);readout='Requested asset replacement';}
      else if(kind==='cutin'){line([[218,230],[213,170],[160,115]],coral,2,true);car(218-58*smooth(s.t),210-90*s.t,0,coral,.8);readout='Cut-in request / result pending';}
      else{car(116-40*smooth(s.t),145,0,coral,.8);car(204+40*smooth(s.t),115,0,coral,.8);arrow(116,208,74,208,coral);arrow(204,185,246,185,coral);readout='Bilateral yield / result pending';}
    }
    line([[20,366],[300,366]],gray,2);line([[20,366],[20+280*s.t,366]],coral,2);
    canvas.dataset.progress=s.t.toFixed(5);canvas.dataset.kind=kind;canvas.dataset.yaw=s.yaw.toFixed(4);canvas.dataset.rise=s.rise.toFixed(4);
    return readout;
  }
  function drawMini(canvas,kind,time,meta={}) {
    const ratio=Math.min(window.devicePixelRatio||1,2),size=92;
    if(canvas.width!==size*ratio){canvas.width=size*ratio;canvas.height=size*ratio;}
    const c=canvas.getContext('2d'),s=state(kind,clamp(time/12),meta);
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,size,size);
    const angle=kind==='drift'?s.yaw:0;
    function body(yaw,color,dashed=false){c.save();c.translate(46,48);c.rotate(-rad(yaw));
      c.strokeStyle=color;c.lineWidth=1.7;c.setLineDash(dashed?[3,2]:[]);
      if(kind==='truck'){
        c.fillStyle='#e5ebe8';c.fillRect(-12,-31,24,19);c.strokeRect(-12,-31,24,19);
        c.strokeRect(-13,-9,26,38);c.strokeRect(-9,-28,18,6);
        c.fillStyle=color;for(const y of [-22,13,24]){c.fillRect(-17,y,4,8);c.fillRect(13,y,4,8);}
        c.beginPath();c.moveTo(-13,-6);c.lineTo(13,-6);c.moveTo(-11,22);c.lineTo(11,22);c.stroke();
      }else{c.strokeRect(-10,-20,20,40);c.strokeRect(-7,-14,14,8);}c.restore();}
    function camera(x,y,yaw,color,cone=true){c.save();c.translate(x,y);c.rotate(-rad(yaw));
      c.strokeStyle=color;c.lineWidth=2;c.fillStyle=color;
      if(cone){c.beginPath();c.moveTo(0,0);c.lineTo(-7,-14);c.lineTo(7,-14);c.closePath();c.globalAlpha=.18;c.fill();c.globalAlpha=1;c.stroke();}
      c.fillRect(-3,-2,6,4);c.restore();}
    if(kind==='drift')body(0,blue,true);
    body(angle,ink);
    const inputAnchor=meta.inputAnchor||(kind==='truck'?[25,77]:[46,27]);
    camera(inputAnchor[0],inputAnchor[1],0,blue);
    if(kind==='yaw')camera(46,27,s.yaw,coral);
    else if(!meta.input){
      for(const [id,[x,y,h]] of Object.entries(kind==='truck'?truckCameras:cameras)){
        if((kind==='truck'&&id==='6')||(kind==='drift'&&id==='1'))continue;
        const a=rad(angle),px=(x*Math.cos(a)+y*Math.sin(a))*.75,py=kind==='truck'?y*.35-21:(-x*Math.sin(a)+y*Math.cos(a))*.75;
        const chosen=Number(id)===meta.camera;
        camera(46+px,48+py,h+angle,chosen?coral:gray,chosen);
      }
    }
    canvas.dataset.progress=s.t.toFixed(5);canvas.dataset.yaw=(kind==='yaw'?s.yaw:angle).toFixed(4);
    canvas.dataset.camera=meta.camera===undefined?'':String(meta.camera);
    canvas.dataset.rig=kind==='truck'?'truck':'car';
  }
  return {draw,drawMini,state};
})();
