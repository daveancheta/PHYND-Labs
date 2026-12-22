"use client";

import { useEffect, useRef, useState } from "react";
import s from "../aerodynamics/lab.module.css";
import local from "./factory.module.css";
import { cameras, checks, duration, stations, type Readout } from "./cycle";
import type { createFactory } from "./scene";

export default function Factory(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const factory=useRef<ReturnType<typeof createFactory>|null>(null);
  const [status,setStatus]=useState("Opening assembly bay…");
  const [playing,setPlaying]=useState(false);
  const [rate,setRate]=useState(1);
  const [camera,setCamera]=useState(0);
  const [{time,results},setData]=useState<Readout>({time:0,results:[null,null,null]});
  const stage=stations.filter(item=>item.start<=time).length-1;
  const complete=time>=duration;
  useEffect(()=>{
    let active=true;
    import("./scene").then(({createFactory})=>{
      if(!active||!canvas.current)return;
      factory.current=createFactory(canvas.current,(data,running)=>{
        setData(data);
        setPlaying(running);
      });
      setStatus("");
    }).catch(error=>{
      console.error(error);
      if(active)setStatus("Unable to open the factory. Check WebGL 2 support and reload.");
    });
    return ()=>{
      active=false;
      factory.current?.dispose();
      factory.current=null;
    };
  },[]);
  function view(index:number){
    setCamera(index);
    factory.current?.view(index);
  }
  return (
    <div className={s.workspace}>
      <section className={s.stage} aria-label="Assembly bay">
        <canvas ref={canvas} tabIndex={0} aria-label="Robotic assembly line. Drag or use arrow keys to orbit. Pinch, scroll or use plus and minus to zoom."
          onPointerMove={e=>{if(e.buttons)setCamera(-1);}}
          onKeyDown={e=>{if(factory.current?.key(e.key)){e.preventDefault();setCamera(-1);}}}/>
        {status?<p role="status">{status}</p>:<>
          <div className={s.readout}>
            <span data-still={!playing&&!complete}>{complete?"Cycle complete":playing?stations[stage].name:"Paused"}</span>
            <strong>{stage===3 ? results.filter(Boolean).length+"/3 aligned":rate+"×"}</strong>
          </div>
          <div className={s.views} role="group" aria-label="Camera presets">
            {cameras.map((name,i)=><button key={name} aria-pressed={camera===i} onClick={()=>view(i)}>{name}</button>)}
          </div>
        </>}
      </section>
      <aside>
        <h1>Robotic assembly</h1>
        <p>Drag to orbit. Scroll or pinch to zoom.</p>
        <fieldset disabled={!!status}>
          <legend>Production cycle</legend>
          <label className={s.slider}>Timeline<output>{time.toFixed(1)} / {duration} s</output>
            <input aria-label="Assembly timeline" type="range" min={0} max={duration} step=".01" value={time}
              onChange={e=>factory.current?.run(false,Number(e.target.value))}/>
          </label>
          <div className={local.rates} role="group" aria-label="Time-lapse speed">
            {[.5,1,2,4,8].map(n=><button key={n} aria-pressed={rate===n}
              onClick={()=>{setRate(n);factory.current?.rate(n);}}>{n}×</button>)}
          </div>
          <div className={s.actions}>
            <button onClick={()=>factory.current?.run(!playing)}>{complete?"Replay":playing?"Pause":"Play"}</button>
            <button onClick={()=>{factory.current?.run(true,0);view(0);}}>Restart</button>
          </div>
        </fieldset>
        <fieldset disabled={!!status}>
          <legend>Stations</legend>
          <div className={local.stations}>
            {stations.map((item,i)=>
              <button key={item.name} aria-pressed={stage===i} onClick={()=>{
                factory.current?.run(true,item.start);
                view(i);
              }}>
                <span>{i<stage||complete?"✓":i+1}</span>{item.name}<small>{item.start}s</small>
              </button>)}
          </div>
          <p>{stations[stage].detail}</p>
        </fieldset>
        <fieldset>
          <legend>Inspection results</legend>
          <div className={local.results} aria-live="polite">
            {checks.map((name,i)=><div key={name}>{name}<span data-pass={results[i]}>
              {results[i]===null?"Pending":results[i]?"Aligned":"Check position"}
            </span></div>)}
          </div>
        </fieldset>
        <p className={s.note}>This illustrative sequence checks positions in the 3D model. It does not evaluate physical assembly quality.</p>
      </aside>
    </div>
  );
}
