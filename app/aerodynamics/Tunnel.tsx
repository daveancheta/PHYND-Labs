"use client";

import Instruments from "../instruments/Instruments";
import { useEffect, useRef, useState } from "react";
import { initial, views, type Settings } from "./settings";
import type { createTunnel } from "./scene";
import s from "./lab.module.css";

const layers = [
  ["lines","Streamlines"], ["vortices","Wingtip vortices"], ["smoke","Smoke injection"],
  ["pressure","Surface pressure"], ["forces","Lift and drag"],
] as const;

export default function Tunnel(){
  const [reviewing,setReviewing]=useState(false);
  const [thermal,setThermal]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const tunnel=useRef<ReturnType<typeof createTunnel>|null>(null);
  const [config,setConfig]=useState(initial);
  const [status,setStatus]=useState("Preparing wind tunnel…");
  const [view,setView]=useState(0);

  useEffect(()=>{
    let active=true;
    import("./scene").then(({createTunnel})=>{
      if(!active || !canvas.current)return;
      const settings={...initial,paused:matchMedia("(prefers-reduced-motion: reduce)").matches};
      tunnel.current=createTunnel(canvas.current,settings);
      setConfig(settings);
      setStatus("");
    }).catch(error=>{
      console.error(error);
      if(active)setStatus("The tunnel could not start. Check WebGL 2 support and reload.");
    });
    return ()=>{
      active=false;
      tunnel.current?.dispose();
      tunnel.current=null;
    };
  },[]);

  function update(patch:Partial<Settings>){
    const next={...config,...patch};
    tunnel.current?.configure(next);
    setConfig(next);
  }
  function camera(index:number){
    tunnel.current?.view(index);
    setView(index);
  }
  return (
    <div className={s.workspace}>
      <section className={s.stage} aria-label="Wind tunnel">
        <canvas ref={canvas} tabIndex={0} onPointerMove={e=>{if(e.buttons)setView(-1);}} aria-label="MQ-9 wind tunnel. Drag to orbit, scroll or pinch to zoom. Keyboard arrows rotate and plus or minus zoom."
          onKeyDown={e=>{if(tunnel.current?.key(e.key)){e.preventDefault();setView(-1);}}}/>
        {thermal&&<div className={s.thermal}>Thermal <i/> Bright</div>}
        {status?<p role="status">{status}</p>:reviewing?<div className={s.readout}>Test replay</div>:<>
          <div className={s.readout}>
            <span data-still={config.paused||!config.speed}>{config.paused?"Paused":config.speed?"Flow on":"Still air"}</span>
            <strong>{config.speed} m/s</strong>
          </div>
          <div className={s.legend} hidden={thermal}>
            {config.pressure && <div>Low <i/> High</div>}
            {config.forces && <div><b>Lift</b><b>Drag</b></div>}
          </div>
          <div className={s.views} role="group" aria-label="Camera presets">
            {views.map((name,i)=><button key={name} aria-pressed={i===view} onClick={()=>camera(i)}>{name}</button>)}
          </div>
        </>}
      </section>
      <aside>
        <h1>Aerodynamics lab</h1>
        <p>{reviewing?"Review the recorded camera and instrument readings.":"Drag to orbit. Scroll or pinch to zoom."}</p>
        {!status&&<Instruments<Settings> source={tunnel} onReview={setReviewing} onThermal={setThermal}/>}
        {!reviewing&&<>
        <fieldset disabled={!!status}>
          <legend>Wind conditions</legend>
          {(["speed","turbulence"] as const).map(key=>
            <label key={key} className={s.slider}>
              {key==="speed"?"Wind speed":"Turbulence"}
              <output>{config[key]}{key==="speed"?" m/s":"%"}</output>
              <input type="range" min={0} max={100} value={config[key]}
                aria-label={key==="speed"?"Wind speed in metres per second":"Turbulence percentage"}
                onChange={e=>update({[key]:Number(e.target.value)})}/>
            </label>)}
        </fieldset>
        <fieldset disabled={!!status}>
          <legend>Visualization</legend>
          {layers.map(([key,label])=>
            <label className={s.switch} key={key}>
              {label}
              <input type="checkbox" role="switch" checked={config[key]} onChange={e=>update({[key]:e.target.checked})}/>
            </label>)}
        </fieldset>
        <div className={s.actions}>
          <button disabled={!!status} onClick={()=>update({paused:!config.paused})}>{config.paused?"Resume":"Pause"}</button>
          <button disabled={!!status} onClick={()=>{update({...initial,paused:config.paused});camera(0);}}>Reset</button>
        </div>
        <p className={s.note}>Illustrative airflow, pressure and forces. The wind controls drive the animation. No aircraft performance is measured.</p>
        </>}
      </aside>
    </div>
  );
}
