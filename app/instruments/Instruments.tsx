"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { fps, limit, sample, type Config, type Frame, type Recorder } from "./frames";
import { channels, report, traces } from "./telemetry";
import s from "./instruments.module.css";

type Props<S extends Config>={
  source:RefObject<{instruments:Recorder<S>}|null>;
  onReview:(active:boolean)=>void;
  onThermal:(active:boolean)=>void;
};

export default function Instruments<S extends Config>({source,onReview,onThermal}:Props<S>){
  const recording=useRef<Frame<S>[]>([]);
  const live=useRef<Frame<S>[]>([]);
  const started=useRef("");
  const start=useRef(0);
  const cursor=useRef(0);
  const [mode,setMode]=useState<"live"|"record"|"review">("live");
  const [thermal,setThermal]=useState(false);
  const [playing,setPlaying]=useState(false);
  const [speed,setSpeed]=useState(.25);
  const [duration,setDuration]=useState(0);
  const [scope,setScope]=useState(true);
  const [display,setDisplay]=useState<{frame:Frame<S>,paths:string[],length:number}|null>(null);
  const reviewing=mode==="review";
  const saving=mode==="record";

  const show=useCallback((frame:Frame<S>,frames:Frame<S>[],length:number)=>{
    const span=length||6;
    const paths=traces(frames,length?0:Math.max(0,frame.t-span),span);
    setDisplay({frame,paths,length});
  },[]);
  function seek(time:number){
    const frames=recording.current;
    const end=frames[frames.length-1].t;
    cursor.current=Math.max(0,Math.min(time,end));
    const frame=sample(frames,cursor.current);
    source.current?.instruments.review(frame);
    onThermal(frame.thermal);
    show(frame,frames,end);
  }
  function review(){
    setMode("review");
    setPlaying(false);
    onReview(true);
    seek(0);
  }
  function stop(){
    const frames=recording.current;
    const t=Math.max(.001,Math.min(limit,(performance.now()-start.current)/1000));
    const final=source.current?.instruments.snapshot(t);
    if(final&&t>frames[frames.length-1].t)frames.push(final);
    setDuration(frames[frames.length-1].t);
    review();
  }
  function record(){
    const first=source.current?.instruments.snapshot(0);
    if(!first)return;
    started.current=new Date().toISOString();
    start.current=performance.now();
    recording.current=[first];
    live.current=[];
    setDuration(0);
    setMode("record");
  }
  function exit(){
    setPlaying(false);
    setMode("live");
    onReview(false);
    onThermal(thermal);
    source.current?.instruments.review(null);
    live.current=[];
  }

  useEffect(()=>{
    let id=0,previous=0,refresh=0;
    function tick(now:number){
      const device=source.current?.instruments;
      if(!device)return;
      if(mode==="review"){
        if(!playing)return;
        const next=cursor.current+(previous?(now-previous)*speed/1000:0);
        previous=now;
        cursor.current=Math.min(duration,next);
        const frame=sample(recording.current,cursor.current);
        device.review(frame);
        onThermal(frame.thermal);
        if(now-refresh>65||next>=duration){
          show(frame,recording.current,duration);
          refresh=now;
        }
        if(next>=duration){setPlaying(false);return;}
      }else{
        const t=mode==="record"?Math.max(0,Math.min(limit,(now-start.current)/1000)):now/1000;
        const frame=device.snapshot(t);
        if(mode==="record"){
          const frames=recording.current;
          if(t>frames[frames.length-1].t)frames.push(frame);
          if(t>=limit){
            setDuration(limit);
            setMode("review");
            onReview(true);
            cursor.current=0;
            device.review(frames[0]);
            onThermal(frames[0].thermal);
            show(frames[0],frames,limit);
            return;
          }
        }
        if(t>=0&&now-refresh>50){
          live.current.push(frame);
          while(live.current[0].t<t-6)live.current.shift();
          if(scope||mode==="record")show(frame,live.current,0);
          refresh=now;
        }
      }
      id=requestAnimationFrame(tick);
    }
    if(mode!=="live"||scope)id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[source,mode,playing,speed,duration,scope,onReview,onThermal,show]);

  const reading=display&&channels(display.frame);
  const time=display?.frame.t??0;
  return <section className={s.panel} aria-label="Virtual testing instruments">
    <div className={s.row}>
      <button aria-pressed={scope} onClick={()=>setScope(!scope)}>Scope</button>
      <button aria-pressed={reviewing?display?.frame.thermal:thermal} disabled={reviewing}
        onClick={()=>{
          source.current?.instruments.thermal(!thermal);
          setThermal(!thermal);
          onThermal(!thermal);
        }}>Thermal</button>
      {reviewing?<button onClick={exit}>Go live</button>:
        <button className={s.record} data-active={saving} onClick={saving?stop:record}>{saving?"Stop":"Record"}</button>}
    </div>
    {scope&&reading&&display&&<>
      <div className={s.values}>
        {reading.names.map((label,i)=><span key={label}>{label} <b>{reading.values[i].toFixed(1)}</b></span>)}
      </div>
      <svg className={s.scope} viewBox="0 0 500 100" preserveAspectRatio="none" role="img" aria-label="Illustrative two-channel oscilloscope">
        <path d={display.paths[0]} stroke="#62edd8"/>
        <path d={display.paths[1]} stroke="#ffa26d"/>
        {reviewing&&<path d={"M"+(500*time/(display.length||1))+" 0v100"} stroke="white"/>}
      </svg>
      <div className={s.caption}><span>{reading.test}</span><span>{reviewing?"Recorded":"Live · 6 s"}</span></div>
    </>}
    {saving&&<p role="status">Recording {time.toFixed(1)} / {limit} s</p>}
    {reviewing&&<>
      <div className={s.caption}><strong>{time.toFixed(3)} / {duration.toFixed(2)} s</strong><span>Frame {Math.floor(time*fps+1e-7)}</span></div>
      <input type="range" aria-label="Recording position" min={0} max={duration} step="any" value={Math.min(time,duration)}
        onChange={e=>{setPlaying(false);seek(+e.target.value);}}/>
      <div className={s.row}>
        <button aria-label="Previous frame" onClick={()=>{setPlaying(false);seek(time-1/fps);}}>−1</button>
        <button onClick={()=>{if(time>=duration)seek(0);setPlaying(!playing);}}>{playing?"Pause":"Play"}</button>
        <button aria-label="Next frame" onClick={()=>{setPlaying(false);seek(time+1/fps);}}>+1</button>
        <select aria-label="Replay speed" value={speed} onChange={e=>setSpeed(+e.target.value)}>
          {[.1,.25,.5,1].map(n=><option key={n} value={n}>{n}×</option>)}
        </select>
      </div>
      <p>High-speed review interpolates camera and motion at 120 virtual frames/s. Settings change at their recorded times.</p>
    </>}
    {!saving&&duration>0&&<div className={s.row}>
      {!reviewing&&<button onClick={review}>Replay</button>}
      <button onClick={()=>report(recording.current,started.current,"html")}>Report</button>
      <button onClick={()=>report(recording.current,started.current,"csv")}>CSV</button>
    </div>}
    <p>{duration>0&&!saving?"Download before leaving or recording again.":"Record up to 30 s for slow motion and export."}</p>
    {(reviewing?display?.frame.thermal:thermal)&&<p>Thermal colors represent simulated brightness. No temperature data is collected.</p>}
  </section>;
}
