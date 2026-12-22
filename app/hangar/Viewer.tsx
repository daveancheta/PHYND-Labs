"use client";

import { useEffect, useRef, useState } from "react";
import { branches, modes, panelNames, partIds, parts, systems, type Branch, type Hit, type Mode, type Part } from "./parts";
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
  const [panels,setPanels]=useState(()=>panelNames.map(()=>1));
  const [opacity,setOpacity]=useState(.22);
  const [branch,setBranch]=useState<Branch>("All");
  const [playing,setPlaying]=useState(false);
  const animation=useRef(0);
  const opening=panels.reduce((sum,n)=>sum+n,0)/panels.length;
  const value=mode==="Cutaway"?opening:mode==="Transparent"?opacity:spread;
  const slider=mode==="Cutaway"?"Panels":mode==="Transparent"?"Opacity":"Spacing";
  const [hover,setHover]=useState<{id:Hit,x:number,y:number}|null>(null);
  const pointer=useRef<{x:number,y:number}|null>(null);

  function stop(){
    cancelAnimationFrame(animation.current);
    setPlaying(false);
  }

  function inspect(next:Mode,id:Part|null=null){
    stop();
    setHover(null);
    setMode(next);
    setPart(id);
    scene.current?.inspect(next,id,next==="Transparent"?opacity:spread,true,panels);
  }

  function adjust(amount:number,angles=panels){
    if(mode==="Cutaway")setPanels(angles);
    if(mode==="Transparent")setOpacity(amount);
    if(mode==="Exploded")setSpread(amount);
    scene.current?.inspect(mode,null,amount,false,angles);
  }

  function animate(target:number,index?:number){
    stop();
    setHover(null);
    const start=performance.now();
    const duration=mode==="Exploded"?2400:550;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlaying(true);
    function step(now:number){
      const t=reduced?1:Math.min(1,Math.max(0,(now-start)/duration));
      const eased=t*t*(3-2*t);
      const blend=(from:number)=>from+(target-from)*eased;
      adjust(blend(value),panels.map((v,i)=>index===undefined||i===index?blend(v):v));
      if(t<1)animation.current=requestAnimationFrame(step);
      else setPlaying(false);
    }
    animation.current=requestAnimationFrame(step);
  }

  function togglePanel(index:number){
    animate(panels[index]>.5?0:1,index);
  }

  function cycle(id:Part,step:number){
    inspect(mode,partIds[(partIds.indexOf(id)+step+partIds.length)%partIds.length]);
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
      cancelAnimationFrame(animation.current);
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
          setHover(id!==undefined?{id,x:Math.min(e.clientX+16,window.innerWidth-165),y:e.clientY-36}:null);
        }}
        onPointerDown={e=>{setHover(null);pointer.current=e.isPrimary?{x:e.clientX,y:e.clientY}:null;}}
        onPointerUp={e=>{
          const start=pointer.current;
          pointer.current=null;
          if(!start || Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
          const hit=scene.current?.pick(e.clientX,e.clientY);
          if(typeof hit==="number")togglePanel(hit);
          else if(hit)inspect(mode,hit);
        }}
        onKeyDown={e => { if (scene.current?.key(e.key)) e.preventDefault(); }} />
      {hover && <span className={styles.tooltip} style={{left:hover.x,top:hover.y}}>{typeof hover.id==="number"?panelNames[hover.id]+" panel":parts[hover.id][0]}</span>}
      <div className={styles.title}>
        <span>Aircraft anatomy lab</span>
      </div>
      <div className={styles.modes} role="group" aria-label="Aircraft display">
        {modes.map(name=><button key={name} disabled={!!status} aria-pressed={mode===name}
          onClick={()=>inspect(name)}>{name}</button>)}
      </div>
      {status && <p role="status">{status}</p>}
      {!status && <div className={styles.dock}>
        {mode!=="Exterior" && <section className={styles.inspector}>
          <div>
            <select aria-label="Inspect a part" value={part??""}
              onChange={e=>inspect(mode,(e.target.value||null) as Part|null)}>
              <option value="">All parts</option>
              {(Object.keys(parts) as Part[]).map(id=><option key={id} value={id}>{parts[id][0]}</option>)}
            </select>
            {part ? <button onClick={()=>inspect(mode)}>Show all</button> :
              mode!=="Electrical" && <label>{slider}
                <input type="range" min="0" max="100" value={Math.round(value*100)}
                  aria-label={slider} aria-valuetext={Math.round(value*100)+"%"}
                  onChange={e=>{
                    stop();
                    const next=Number(e.target.value)/100;
                    adjust(next,panels.map(()=>next));
                  }}/>
              </label>}
          </div>
          {part ? <article className={styles.card} aria-live="polite">
            <div>
              <h2>{parts[part][0]}</h2>
              <span>{systems[part]}</span>
            </div>
            <p>{parts[part][1]}</p>
            <div className={styles.options}>
              <button onClick={()=>cycle(part,-1)}>Previous</button>
              <small>{partIds.indexOf(part)+1} of {partIds.length}</small>
              <button onClick={()=>cycle(part,1)}>Next</button>
            </div>
          </article> : <>
            {mode==="Cutaway" && <>
              <div className={styles.options} role="group" aria-label="Maintenance panels">
                {panelNames.map((name,i)=><button key={name}
                  aria-label={name+" panel"} aria-pressed={panels[i]>.5}
                  onClick={()=>togglePanel(i)}>{name}</button>)}
              </div>
              <p>Tap a panel to open or close it. Select a component to isolate it.</p>
            </>}
            {mode==="Transparent" && <p>Adjust the skin opacity. Select a part through the skin to inspect it.</p>}
            {mode==="Exploded" && <>
              <div className={styles.options}>
                <button disabled={spread===0} onClick={()=>animate(0)}>Assemble</button>
                {playing && <button onClick={stop}>Pause</button>}
                <button disabled={spread===1} onClick={()=>animate(1)}>Disassemble</button>
              </div>
              <p>Use spacing to scrub through the movement of each assembly.</p>
            </>}
            {mode==="Electrical" && <>
              <div className={styles.options} role="group" aria-label="Electrical branches">
                {branches.map(name=><button key={name} aria-pressed={name===branch}
                  onClick={()=>{setBranch(name);scene.current?.branch(name);}}>{name}</button>)}
              </div>
              <p><span className={styles.supply}>Supply</span> feeds the <span className={styles.branch}>selected circuits</span>. Paths are schematic.</p>
            </>}
          </>}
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
      </div>}
    </>
  );
}
