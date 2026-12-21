"use client";

import Simulator from "./Simulator";
import { useRef, useState } from "react";

const specs = [
  ["Max speed", "240", "KTAS", "M3 19a10 10 0 1 1 18 0H3ZM12 15l5-7M5 13h1m6-7v1m6 6h1"],
  ["Max altitude", "50,000", "FT", "M1 20 10 4l5 9 3-5 5 12ZM7 10l3 2 3-2"],
  ["Endurance", "27+", "HRS", "M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 8v5l3 2M9 1h6"],
];

function Icon({path}:{path:string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"><path d={path}/></svg>;
}

export default function Home() {
  const panel = useRef<HTMLDialogElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const [sound,setSound] = useState(false);
  const [view,setView] = useState("Aircraft");

  function open(name:string) {
    setView(name);
    panel.current?.showModal();
  }

  async function toggleSound() {
    if (!audio.current) {
      const context = audio.current = new AudioContext();
      const buffer = context.createBuffer(1,context.sampleRate*5,context.sampleRate);
      const samples = buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++){
        samples[i] = Math.random()*2-1;
      }
      const wind = context.createBufferSource();
      wind.buffer = buffer;
      wind.loop = true;
      const filter = context.createBiquadFilter();
      filter.frequency.value = 340;
      const gain = context.createGain();
      gain.gain.value = 0.32;
      wind.connect(filter).connect(gain).connect(context.destination);
      wind.start();
    }
    if(sound) await audio.current.suspend();
    else await audio.current.resume();
    setSound(!sound);
  }

  return <main><div id="overview">
    <header>
      <a href="#overview" className="brand">
        <svg viewBox="0 0 44 36" fill="currentColor" aria-hidden="true"><path d="M0 3h44L20 33l-4-12L32 9H5zm7 10h15l-8 6h-3z"/></svg>
        Phynd Labs
      </a>
      <nav>
        <a href="#overview" aria-current="page">Overview</a>
        <a href="#simulation">Simulator</a><button onClick={()=>open("Aircraft")}>Aircraft</button>
        <button onClick={()=>open("About")}>About</button>
      </nav>
      <button className="sound" aria-pressed={sound} onClick={toggleSound}>
        <Icon path="M2 10v4m5-8v12m5-15v18m5-14v10m5-8v6"/>
        Sound {sound?"on":"off"}
      </button>
    </header>
    <section>
      <div className="label">Military drone simulator</div>
      <h1>MQ-9 <br/>Reaper</h1>
      <p>Follow the MQ-9 in flight over mountain ranges, desert ridges, and islands. Rotate the 3D model and explore each landscape from above.</p>
      <a className="primary" href="#simulation"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg>Launch simulation</a><button className="profile" onClick={()=>open("Aircraft")}>Aircraft details <Icon path="M5 19 19 5M6 5h13v13"/></button>
    </section>
    <footer>
      {specs.map(([label,value,unit,path])=>
        <div className="stat" key={label}><Icon path={path}/><div><small>{label}</small>{value} <span>{unit}</span></div></div>
      )}
      <button className="expand" aria-label="View full image" onClick={()=>open("Image")}><Icon path="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></button>
    </footer></div><Simulator/>
    <dialog ref={panel} className={view==="Image"?"image":""} aria-label={view} onClick={event=>{if(event.target===event.currentTarget) panel.current?.close()}}>
      <button className="close" aria-label="Close" onClick={()=>panel.current?.close()}><Icon path="M5 5l14 14M19 5 5 19"/></button>
      {view==="Aircraft" && <article>
        <div className="label">Aircraft profile</div><h2>MQ-9 Reaper</h2>
        <p>The MQ-9A first flew in 2001. Its long wings and rear-mounted turboprop give it a distinctive silhouette and allow it to stay airborne for more than a day.</p>
        {specs.map(([label,value,unit])=><div className="row" key={label}>{label}<strong>{value} {unit}</strong></div>)}
        <a href="https://www.ga-asi.com/remotely-piloted-aircraft/mq-9a" target="_blank" rel="noopener noreferrer">Manufacturer specifications ↗</a>
      </article>}
      {view==="About" && <article><div className="label">About the project</div><h2>Phynd Labs</h2><p>We’re building a military drone simulator, starting with the MQ-9 Reaper. The 3D preview follows an automatic flight path over three fictional landscapes. The model is illustrative and flight controls are still in development.</p><button className="primary" onClick={()=>setView("Aircraft")}>Explore aircraft →</button></article>}
    </dialog>
  </main>;
}



