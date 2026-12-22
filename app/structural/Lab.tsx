"use client";

import Instruments from "../instruments/Instruments";
import { useEffect, useRef, useState } from "react";
import s from "../aerodynamics/lab.module.css";
import local from "./structural.module.css";
import { initial, tests, samples, duration, type Settings } from "./settings";
import type { createLab } from "./scene";

export default function Lab(){
  const [reviewing,setReviewing]=useState(false);
  const [thermal,setThermal]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const lab=useRef<ReturnType<typeof createLab>|null>(null);
  const [status,setStatus]=useState("Preparing the test bay…");
  const [config,setConfig]=useState(initial);
  const [phase,setPhase]=useState(.45);
  const materials=config.test==="Materials";
  useEffect(()=>{
    let active=true;
    import("./scene").then(({createLab})=>{
      if(!active||!canvas.current)return;
      const settings={...initial,paused:matchMedia("(prefers-reduced-motion: reduce)").matches};
      lab.current=createLab(canvas.current,settings,setPhase);
      setConfig(settings);
      setStatus("");
    }).catch(error=>{
      console.error(error);
      if(active)setStatus("Could not start the lab. Check WebGL 2 support and reload.");
    });
    return ()=>{
      active=false;
      lab.current?.dispose();
      lab.current=null;
    };
  },[]);
  function change(patch:Partial<Settings>,time?:number){
    const next={...config,...patch};
    setConfig(next);
    lab.current?.configure(next,time);
  }
  return (
    <div className={s.workspace}>
      <section className={s.stage} aria-label="Structural test bay">
        <canvas ref={canvas} tabIndex={0}
          aria-label={config.test+". Drag or use arrow keys to orbit. Pinch, scroll or use plus and minus to zoom."}
          onKeyDown={e=>{if(lab.current?.key(e.key))e.preventDefault();}}/>
        {thermal&&<div className={s.thermal}>Thermal <i/> Bright</div>}
        {status?<p role="status">{status}</p>:reviewing?<div className={s.readout}>Test replay</div>:<>
          <div className={s.readout}>
            <span data-still={config.paused||materials}>{materials?samples[config.sample][0]:config.paused?"Paused":config.test}</span>
            {!materials&&<strong>{config.speed}×</strong>}
          </div>
          {config.stress&&!materials&&<div className={s.legend} hidden={thermal}><div>Low <i/> High</div></div>}
          <div className={s.views} role="group" aria-label="Test selection">
            {tests.map(test=><button key={test} aria-pressed={test===config.test} onClick={()=>change({test})}>{test}</button>)}
          </div>
        </>}
      </section>
      <aside>
        <h1>Structural testing lab</h1>
        <p>{reviewing?"Review the recorded camera and instrument readings.":"Drag to orbit. Scroll or pinch to zoom."}</p>
        {!status&&<Instruments<Settings> source={lab} onReview={setReviewing} onThermal={setThermal}/>}
        {!reviewing&&<>
        {materials?<fieldset disabled={!!status}>
          <legend>Material inspection</legend>
          <div className={local.samples}>
            {samples.map(([name],i)=><button key={name} aria-pressed={config.sample===i} onClick={()=>change({sample:i})}>{name}</button>)}
          </div>
          <p>{samples[config.sample][1]}</p>
          <p className={s.note}>These generic samples illustrate surface finishes. They do not identify materials used in the aircraft.</p>
        </fieldset>:<>
          <fieldset disabled={!!status}>
            <legend>{config.test}</legend>
            <label className={s.slider}>
              {config.test==="Wing flex"?"Flex amplitude":"Compression"}<output>{config.amplitude}%</output>
              <input type="range" min="0" max="100" aria-label="Deformation amplitude" value={config.amplitude}
                onChange={e=>change({amplitude:Number(e.target.value)})}/>
            </label>
            {config.test==="Wing flex"&&<label className={s.slider}>
              Vibration<output>{config.vibration}%</output>
              <input type="range" min="0" max="100" aria-label="Vibration" value={config.vibration}
                onChange={e=>change({vibration:Number(e.target.value)})}/>
            </label>}
            <label className={s.switch}>
              Stress map
              <input type="checkbox" role="switch" checked={config.stress} onChange={e=>change({stress:e.target.checked})}/>
            </label>
          </fieldset>
          <fieldset disabled={!!status}>
            <legend>Playback</legend>
            <div className={local.rates} role="group" aria-label="Playback speed">
              {[.1,.25,.5,1].map(speed=><button key={speed} aria-pressed={config.speed===speed} onClick={()=>change({speed})}>{speed}×</button>)}
            </div>
            <label className={s.slider}>
              Cycle<output>{(phase*duration).toFixed(1)} / {duration} s</output>
              <input type="range" min="0" max="1000" aria-label="Scrub test cycle" value={Math.round(phase*1000)}
                onChange={e=>change({paused:true},Number(e.target.value)/1000)}/>
            </label>
            <div className={s.actions}>
              <button onClick={()=>change({paused:!config.paused})}>{config.paused?"Play":"Pause"}</button>
              <button onClick={()=>change({paused:false},0)}>Restart</button>
            </div>
          </fieldset>
          <p className={s.note}>Scrub to freeze a frame. Colors show illustrative relative stress. Motion is exaggerated and does not represent aircraft load limits.</p>
        </>}
        <button disabled={!!status} className={local.reset} onClick={()=>lab.current?.view()}>Reset view</button>
        </>}
      </aside>
    </div>
  );
}
