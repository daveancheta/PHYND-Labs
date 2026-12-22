"use client";

import { useState } from "react";
import { duration, initial, motion } from "./structural/settings";
import s from "./home.module.css";

export default function WingPreview(){
  const [vibration,setVibration]=useState(50);
  const [time,setTime]=useState(2.8);
  const settings={...initial,vibration};
  const level=(phase:number)=>motion(settings,phase).bend/1.55;
  const height=(phase:number)=>170-150*level(phase);
  const path=Array.from({length:401},(_,i)=>
    (i?"L":"M")+i+" "+height(i/400).toFixed(2)
  ).join(" ");
  const phase=time/duration;
  const x=400*phase;
  return (
    <div className={s.scope}>
      <div className={s.reading}><h3>Wing flex</h3><output>{(level(phase)*100).toFixed(1)}% motion</output></div>
      <svg viewBox="0 0 400 180" role="img" aria-label="Relative wing motion across a six-second cycle">
        <path d={path+" L400 170 H0 Z"} fill="#63ecd911"/>
        <path d={path} stroke="#63ecd9" fill="none" strokeWidth="2"/>
        <path d={"M"+x+" 0V180"} stroke="#ff8955" strokeDasharray="4 3"/>
        <circle cx={x} cy={height(phase)} r="5" fill="#ff8955" stroke="#0c2232" strokeWidth="2"/>
      </svg>
      <div className={s.ticks}>{[0,1,2,3,4,5,6].map(n=><span key={n}>{n} s</span>)}</div>
      <label>Cycle position <output>{time.toFixed(2)} s</output>
        <input type="range" min="0" max={duration} step=".01" value={time} aria-label="Cycle position in seconds" onChange={e=>setTime(+e.target.value)}/>
      </label>
      <label>Vibration <output>{vibration}%</output>
        <input type="range" min="0" max="100" value={vibration} aria-label="Vibration percentage" onChange={e=>setVibration(+e.target.value)}/>
      </label>
      <small>Illustrative motion at 75% flex amplitude</small>
    </div>
  );
}
