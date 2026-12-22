"use client";

import { useEffect, useRef, useState } from "react";
import { parts, type Part } from "../hangar/parts";
import type { createScanner } from "./scene";
import { initial, modes, axes, cores, steps, type Settings } from "./settings";
import s from "../aerodynamics/lab.module.css";
import local from "./scanner.module.css";

export default function Scanner(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const monitor=useRef<HTMLCanvasElement>(null);
  const lab=useRef<ReturnType<typeof createScanner>|null>(null);
  const [status,setStatus]=useState("Preparing the scanner…");
  const [config,setConfig]=useState(initial);
  const [playing,setPlaying]=useState(false);
  const [speed,setSpeed]=useState(1);
  const [view,setView]=useState(0);
  const {slice,axis,mode,part,cuts}=config;
  const index=slice[axis];
  useEffect(()=>{
    let active=true;
    import("./scene").then(({createScanner})=>{
      if(!active||!canvas.current||!monitor.current)return;
      lab.current=createScanner(canvas.current,monitor.current);
      setStatus("");
      setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    }).catch(error=>{
      console.error(error);
      if(active)setStatus("Unable to start the scanner. Check WebGL 2 support and reload.");
    });
    return ()=>{
      active=false;
      lab.current?.dispose();
      lab.current=null;
    };
  },[]);
  useEffect(()=>{lab.current?.update(config);},[config]);
  useEffect(()=>{
    if(!playing)return;
    const timer=setInterval(()=>{
      setConfig(prev=>{
        const slice=[...prev.slice];
        slice[prev.axis]=Math.min(steps,slice[prev.axis]+1);
        return {...prev,slice};
      });
    },60/speed);
    return ()=>clearInterval(timer);
  },[playing,speed]);
  useEffect(()=>{
    if(playing&&index===steps){
      const id=requestAnimationFrame(()=>setPlaying(false));
      return ()=>cancelAnimationFrame(id);
    }
  },[playing,index]);

  function position(i:number,n:number){
    setPlaying(false);
    const next=[...slice];
    next[i]=Math.max(0,Math.min(steps,n));
    setConfig({...config,axis:i,slice:next,cuts:cuts.map((on,j)=>j===i||on)});
  }
  function choosePart(id:Part|null){
    setPlaying(false);
    const next=[...slice];
    if(id)next[axis]=lab.current?.center(id,axis)??index;
    setConfig({...config,mode:"X-ray",part:id,slice:next});
  }
  function play(){
    if(!playing&&index===steps)position(axis,0);
    setPlaying(!playing);
  }
  function switchMode(next:Settings["mode"]){
    setPlaying(false);
    const positions=[...slice];
    if(next==="Reconstruct")positions[axis]=0;
    setConfig({...config,mode:next,slice:positions,cuts:axes.map((_,i)=>i===axis)});
    if(next==="Reconstruct")setPlaying(true);
  }
  return <div className={s.workspace}>
    <section className={s.stage} aria-label="3D scanning chamber">
      <canvas ref={canvas} tabIndex={0} aria-label="Aircraft scan. Drag to orbit, scroll to zoom, or use the arrow keys to step through slices."
        onPointerMove={e=>{if(e.buttons)setView(-1);}}
        onKeyDown={e=>{
          if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
            e.preventDefault();
            position(axis,index+(e.key==="ArrowLeft"?-1:1));
          }
        }}/>
      {status?<p role="status">{status}</p>:<>
        <div className={s.readout}>
          <span data-still={!playing}>{index===steps?"Complete":playing?"Scanning":"Paused"}</span>
          <strong>{axes[axis]} · {index+1} / {steps+1}</strong>
        </div>
        <div className={s.views} role="group" aria-label="Camera angle">
          {["Orbit","Side","Front","Top"].map((name,i)=>
            <button key={name} aria-pressed={view===i} onClick={()=>{setView(i);lab.current?.view(i);}}>{name}</button>)}
        </div>
      </>}
    </section>
    <aside>
      <h1>Virtual CT scanner</h1>
      <p>Drag to orbit. Scroll or pinch to zoom.</p>
      <fieldset className={local.panel} disabled={!!status}>
        <div className={local.group} role="group" aria-label="Display mode">
          {modes.map(name=><button key={name} aria-pressed={name===mode} onClick={()=>switchMode(name)}>{name}</button>)}
        </div>
        <div className={local.caption}><strong>{axes[axis]} cross-section</strong><span>Auto fit</span></div>
        <canvas ref={monitor} width={600} height={310} className={local.monitor} aria-label="Live geometry cross-section"/>
        <div className={local.key}><span>Airframe</span><span>Systems</span><span>Selected</span></div>
        <div className={local.group} role="group" aria-label="Scan axis">
          {axes.map((name,i)=><button key={name} aria-pressed={i===axis} onClick={()=>{
            setPlaying(false);
            const next=[...slice];
            if(part)next[i]=lab.current?.center(part,i)??next[i];
            setConfig({...config,axis:i,slice:next,cuts:axes.map((_,j)=>j===i)});
          }}>{name}</button>)}
        </div>
        {axes.map((name,i)=>i===axis||mode==="Section"?
          <div className={local.plane} key={name}>
            {mode==="Section"&&<input type="checkbox" aria-label={"Enable "+name+" clipping"} checked={cuts[i]}
              onChange={()=>setConfig({...config,cuts:cuts.map((on,j)=>i===j?!on:on)})}/>}
            <span>{name}</span>
            <input type="range" min={0} max={steps} value={slice[i]} aria-label={name+" slice"} onChange={e=>position(i,+e.target.value)}/>
            <output>{(slice[i]/steps*100).toFixed(1)}%</output>
          </div>:null)}
        <div className={local.group}>
          <button aria-label="Previous slice" disabled={!index} onClick={()=>position(axis,index-1)}>−1</button>
          <button className={local.play} onClick={play}>{playing?"Pause":index===steps?"Replay":"Scan"}</button>
          <button aria-label="Next slice" disabled={index===steps} onClick={()=>position(axis,index+1)}>+1</button>
          <select aria-label="Scan speed" value={speed} onChange={e=>setSpeed(+e.target.value)}>
            {[.5,1,2,4].map(n=><option key={n} value={n}>{n}×</option>)}
          </select>
        </div>
        <label className={s.switch}>Show gantry<input type="checkbox" role="switch" checked={config.gantry}
          onChange={e=>setConfig({...config,gantry:e.target.checked})}/></label>
        <label className={local.focus}>Highlight component
          <select value={part??""} onChange={e=>choosePart((e.target.value||null) as Part|null)}>
            <option value="">All systems</option>
            {cores.map(id=><option key={id} value={id}>{parts[id][0]}</option>)}
          </select>
        </label>
        {part&&<p>{parts[part][1]}</p>}
        <p className={s.note}>Virtual slices of an illustrative 3D model. The monitor shows the full active plane, independent of other cuts.</p>
      </fieldset>
    </aside>
  </div>;
}
