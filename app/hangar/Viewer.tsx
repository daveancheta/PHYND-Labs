"use client";

import { useEffect, useRef, useState } from "react";
import { modes, parts, type Mode, type Part } from "./parts";
import styles from "./hangar.module.css";
import type { createHangar } from "./room";

export default function Viewer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createHangar> | null>(null);
  const [status, setStatus] = useState("Opening hangar…");
  const [lights, setLights] = useState(true);

  const [mode,setMode]=useState<Mode>("Cutaway");
  const [part,setPart]=useState<Part|null>(null);
  const [spread,setSpread]=useState(1);
  const [opening,setOpening]=useState(1);
  const [hover,setHover]=useState<{id:Part,x:number,y:number}|null>(null);
  const pointer=useRef<{x:number,y:number}|null>(null);

  function inspect(next:Mode,id:Part|null=null){
    setHover(null);
    setMode(next);
    setPart(id);
    scene.current?.inspect(next,id,next==="Cutaway"?opening:spread);
  }

  useEffect(() => {
    let active = true;
    import("./room").then(({ createHangar }) => {
      if (!active || !canvas.current) return;
      scene.current = createHangar(canvas.current);
      setStatus("");
    }).catch(() => {
      if (active) setStatus("Unable to open the hangar. Check WebGL 2 and reload.");
    });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} tabIndex={0} aria-label={`MQ-9 Reaper, ${part?parts[part][0]:mode}. Arrow keys orbit, plus and minus zoom.`}
        onPointerLeave={()=>setHover(null)}
        onPointerMove={e=>{
          if(e.pointerType!=="mouse"||e.buttons||part||mode==="Exterior")return;
          const id=scene.current?.pick(e.clientX,e.clientY);
          setHover(id?{id,x:Math.min(e.clientX+16,window.innerWidth-165),y:e.clientY-36}:null);
        }}
        onPointerDown={e=>{setHover(null);pointer.current=e.isPrimary?{x:e.clientX,y:e.clientY}:null;}}
        onPointerUp={e=>{
          const start=pointer.current;
          pointer.current=null;
          if(!start || Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
          const hit=scene.current?.pick(e.clientX,e.clientY);
          if(hit)inspect(mode,hit);
        }}
        onKeyDown={e => { if (scene.current?.key(e.key)) e.preventDefault(); }} />
      {hover && <span className={styles.tooltip} style={{left:hover.x,top:hover.y}}>{parts[hover.id][0]}</span>}
      <div className={styles.title}>
        <span>Aircraft hangar</span>
        <h1>MQ-9 Reaper</h1>
      </div>
      <div className={styles.modes} role="group" aria-label="Aircraft display">
        {modes.map(name=><button key={name} disabled={!!status} aria-pressed={mode===name}
          onClick={()=>inspect(name)}>{name}</button>)}
      </div>
      {status && <p role="status">{status}</p>}
      <div className={styles.dock}>
        {mode!=="Exterior" && <section className={styles.inspector}>
          <div>
            <select aria-label="Inspect a part" value={part??""}
              onChange={e=>inspect(mode,(e.target.value||null) as Part|null)}>
              <option value="">All parts</option>
              {(Object.keys(parts) as Part[]).map(id=><option key={id} value={id}>{parts[id][0]}</option>)}
            </select>
            {part ? <button onClick={()=>inspect(mode)}>Show all</button> :
              <label>{mode==="Cutaway"?"Panels":"Spacing"} <input type="range" min="0" max="100"
                aria-valuetext={mode==="Cutaway"?Math.round(opening*100)+"% open":Math.round(spread*100)+"% separated"}
                value={Math.round((mode==="Cutaway"?opening:spread)*100)}
                onChange={e=>{
                  const amount=Number(e.target.value)/100;
                  if(mode==="Cutaway")setOpening(amount);
                  else setSpread(amount);
                  scene.current?.inspect(mode,null,amount,false);
                }}/></label>}
          </div>
          <p aria-live="polite">{part?parts[part][1]:"Select a part to inspect it. Drag to orbit or pinch to zoom."}</p>
          <small>Illustrative layout &middot; <a href="https://www.ga-asi.com/remotely-piloted-aircraft/mq-9a" target="_blank" rel="noreferrer">General Atomics</a> &middot; <a href="https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104470/mq-9-reaper/" target="_blank" rel="noreferrer">US Air Force</a></small>
        </section>}
        {mode==="Exterior" && <p>Drag to orbit · Scroll or pinch to zoom</p>}
        <div role="group" aria-label="Hangar controls">
          {mode==="Exterior" ? ["Overview", "Nose", "Wing", "Tail"].map((name, i) =>
            <button key={name} disabled={!!status} onClick={() => scene.current?.view(i)}>{name}</button>) : <button onClick={()=>inspect(mode,part)}>Reset view</button>}
          <button disabled={!!status} aria-pressed={lights} onClick={() => {
            scene.current?.light(!lights);
            setLights(!lights);
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>
            </svg>Lights
          </button>
        </div>
      </div>
    </>
  );
}
