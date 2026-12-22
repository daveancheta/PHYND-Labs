"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { FlightSound } from "./Sound";
import { cameraHints, type CameraMode } from "./cameraModes";
import { environments, environmentId, RANGE } from "./environments";
import { hasDisplayProp } from "./rangeTake";
import type { createScene, Readout } from "./scene";

const icons = {
  expand: "M9 3H3v6 M15 3h6v6 M3 15v6h6 M15 21h6v-6",
  collapse: "M3 9h6V3 M15 3v6h6 M3 15h6v6 M15 21v-6h6",
  day: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z",
  dusk: "M2 16h20M6 20h12M6 16a6 6 0 0 1 12 0M12 4v2M3 8l2 2M21 8l-2 2",
  thermal: "M4 3h16v18H4zM12 3v18M4 8h8m0 4H4m0 4h8",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  replay: "M4 5v5h5M4 10a8.5 8.5 0 1 1 1.7 8M11 9l5 3-5 3z",
  launch: "m3 12 18-9-8 18-2-7-8-2Zm8 2L21 3",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  pause: "M9 5v14M15 5v14",
  play: "M7 4v16l13-8z",
};

function Icon({name}:{name:keyof typeof icons}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name==="pause"?3:1.8}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>;
}

const initial: Readout={speed:0,altitude:0,heading:0,phase:"ready",progress:0};

export default function Simulator() {
  const mixer = useContext(FlightSound);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const pointer = useRef<{id:number; x:number; y:number} | null>(null);
  const [status, setStatus] = useState("Loading 3D scene…");
  const [focus, setFocus] = useState(false);
  const [paused, setPaused] = useState(false);
  const [camera, setCamera] = useState<CameraMode>("Orbit");
  const [land, setLand] = useState<number>(RANGE);
  const [throttle, setThrottle] = useState(65);
  const [loadout,setLoadout]=useState(1);
  const [dusk,setDusk]=useState(false);
  const [thermal,setThermal]=useState(false);
  const [data,setData]=useState(initial);
  const {phase}=data;
  const filming=phase==="launch"||phase==="replay";
  const range=land===RANGE;

  useEffect(() => {
    if (!focus) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setFocus(false);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [focus]);

  useEffect(() => {
    let active = true;
    import("./scene")
      .then(({ createScene }) => {
        if (!active || !canvas.current) return;
        const id=environmentId(new URLSearchParams(window.location.search).get("terrain"));
        scene.current = createScene(canvas.current, () => mixer?.current, id, next=>{
          if (active) setData(prev=>
            prev.phase===next.phase && prev.progress===next.progress && prev.speed===next.speed &&
            prev.heading===next.heading && prev.altitude===next.altitude ? prev : next);
        });
        setLand(id);
        scene.current.playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
        setPaused(!scene.current.playing);
        setStatus("");
      })
      .catch((error) => {
        if (!active)return;
        console.error("Unable to start the simulator",error);
        setStatus("3D preview unavailable. Enable WebGL 2 and reload to try again.");
      });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [mixer]);

  function selectLand(id:number){
    if(!scene.current || land===id || filming)return;
    if(camera==="Range"){
      scene.current.camera("Orbit");
      setCamera("Orbit");
    }
    scene.current.terrain(id);
    setLand(id);
    setData(prev=>({...prev,phase:"ready",progress:0}));
  }

  function start(){
    const replay=phase==="complete";
    if(replay?scene.current?.replay():scene.current?.launch()){
      setPaused(false);
      setData(prev=>({...prev,phase:replay?"replay":"launch",progress:0}));
    }
  }

  function resetRange(){
    scene.current?.resetRange();
    setData(prev=>({...prev,phase:"ready",progress:0}));
  }

  function environment(id:number){
    return <button key={id} disabled={!!status||filming} aria-pressed={land===id}
      className={id===RANGE?"rangeCard":""} onClick={()=>selectLand(id)}>
      <span style={{backgroundImage:`url(/district${id}.webp)`}} />
      {environments[id][0]}
    </button>;
  }

  const stageLabel=phase==="launch"?"Launch sequence":phase==="replay"?"Replay · ½×":"Auto flight";
  return (
    <div id="simulation" className={focus ? "focused" : ""}>
      <section className="viewer" aria-label="Aircraft view">
        <div className="stage">
          <canvas ref={canvas}
            aria-label={filming?stageLabel:`MQ-9 Reaper, ${camera} camera. ${cameraHints[camera]}`}
            data-interactive={!filming && (camera==="Orbit"||camera==="Sensor")}
            onPointerDown={event=>{
              if(filming || camera!=="Sensor" || !event.isPrimary)return;
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer.current={id:event.pointerId,x:event.clientX,y:event.clientY};
            }}
            onPointerMove={event=>{
              const last=pointer.current;
              if(!last||last.id!==event.pointerId||filming)return;
              scene.current?.drag(event.clientX-last.x,event.clientY-last.y);
              last.x=event.clientX;
              last.y=event.clientY;
            }}
            onLostPointerCapture={()=>{pointer.current=null;}}
          />
          {status && <div className="loading" role="status">{status}</div>}
          <div className="flightTitle">
            <h1>MQ-9 Reaper</h1>
            {!status && <span data-paused={paused} role="status">{paused?"Paused":stageLabel}</span>}
          </div>
          <div className="displayControls">
            <div className="illumination" role="group" aria-label="Lighting">
              {(["day","dusk"] as const).map((key,i)=>
                <button key={key} disabled={!!status} aria-pressed={dusk===!!i}
                  onClick={()=>{scene.current?.daylight(!!i);setDusk(!!i);}}>
                  <Icon name={key}/>{i?"Dusk":"Day"}
                </button>
              )}
            </div>
            <button disabled={!!status} className="thermal" aria-label="Thermal filter" aria-pressed={thermal}
              title="Thermal-style grayscale" onClick={()=>{scene.current?.thermal(!thermal);setThermal(!thermal)}}>
              <Icon name="thermal"/><span>Thermal</span>
            </button>
            <button aria-pressed={focus} aria-label={focus?"Exit focus view":"Expand flight view"}
              title={focus?"Exit focus view (Esc)":"Expand flight view"} onClick={()=>setFocus(!focus)}>
              <Icon name={focus?"collapse":"expand"}/>
            </button>
          </div>
          {!status && <div className="flightStrip">
            <dl className="flightData" aria-label="Simulated flight data">
              <div><dt>Speed</dt><dd>{data.speed} <small>kt</small></dd></div>
              <div><dt>Altitude</dt><dd>{data.altitude} <small>ft</small></dd></div>
              <div><dt>Heading</dt><dd>{data.heading}°</dd></div>
            </dl>
            {range && <div className="rangeActions">
              {filming ? <div className="takeProgress">
                <span>{stageLabel}</span><progress aria-label="Sequence progress" max={1} value={data.progress}/>
              </div> : phase==="ready"&&!hasDisplayProp(loadout) ?
                <span className="propNote">Choose a Hellfire loadout to launch.</span> :
                <button className="runTake" onClick={start}>
                  <Icon name={phase==="complete"?"replay":"launch"}/>
                  {phase==="complete"?"Replay ½×":"Launch"}
                </button>}
              <button onClick={resetRange} title="Restore the test range" disabled={phase==="ready"}>
                <Icon name="reset"/>Reset range
              </button>
            </div>}
          </div>}
        </div>
        <fieldset disabled={!!status} className="viewBar" aria-label="View controls">
          <label className="cameraPicker">
            <Icon name="camera"/>
            <select aria-label="Camera mode" disabled={filming} value={camera} onChange={event=>{
              const next=event.target.value as CameraMode;
              scene.current?.camera(next);
              setCamera(next);
            }}>
              {Object.keys(cameraHints).filter(name=>name!=="Range"||range).map(name=><option key={name}>{name}</option>)}
            </select>
          </label>
          <div className="tools">
            <button className="playback" onClick={()=>{
              if(scene.current)scene.current.playing=paused;
              setPaused(!paused);
            }}><Icon name={paused?"play":"pause"}/>{paused?"Play":"Pause"}</button>
            <button disabled={filming} aria-label="Zoom out" onClick={()=>scene.current?.zoom(1.25)}><Icon name="minus"/></button>
            <button disabled={filming} aria-label="Zoom in" onClick={()=>scene.current?.zoom(.8)}><Icon name="plus"/></button>
            <button disabled={filming} aria-label="Reset camera" title="Reset camera" onClick={()=>scene.current?.reset()}>
              <Icon name="reset"/><span>Reset view</span>
            </button>
          </div>
          <p className="viewHint" aria-live="polite">{filming?"Camera follows the scripted sequence.":cameraHints[camera]}</p>
        </fieldset>
      </section>
      <aside className="settings" aria-label="Flight settings">
        <h2>Environment</h2>
        <div className="lands">
          {environment(RANGE)}
          {environments.map((_,id)=>id===RANGE?null:environment(id))}
        </div>
        <h2>Aircraft</h2>
        <fieldset className="configuration" aria-label="Aircraft settings" disabled={!!status||filming}>
          <label>
            <span>Throttle</span>
            <input type="range" min="0" max="100" value={throttle}
              aria-label="Throttle" aria-valuetext={throttle+"%"} onChange={event=>{
                const value=event.target.valueAsNumber;
                setThrottle(value);
                if(scene.current)scene.current.throttle=value/100;
              }}/>
            <output>{throttle}%</output>
          </label>
          <label>
            Loadout
            <select value={loadout} onChange={event=>{
              const value=Number(event.target.value);
              setLoadout(value);
              scene.current?.loadout(value);
            }}>
              <option value="0">Empty pylons</option>
              <option value="1">4 × AGM-114 Hellfire</option>
              <option value="2">8 × AGM-114 Hellfire</option>
              <option value="3">4 Hellfires + 2 GBU-12 Paveway II</option>
              <option value="4">4 Hellfires + 2 GBU-38 JDAM</option>
              <option value="5">4 Hellfires + 2 GBU-49</option>
              <option value="6">2 external fuel tanks</option>
            </select>
          </label>
          <label>
            Wings
            <select defaultValue="20" onChange={event=>scene.current?.wings(event.target.value==="24")}>
              <option value="20">Standard · 20 m</option>
              <option value="24">Extended range · 24 m</option>
            </select>
          </label>
          <label>
            <input type="checkbox" onChange={event=>scene.current?.gear(event.target.checked)}/>
            <span>Landing gear down</span>
          </label>
        </fieldset>
      </aside>
    </div>
  );
}
