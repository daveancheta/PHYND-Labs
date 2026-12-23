import Fullscreen from "./Fullscreen";
﻿import Image from "next/image";
import Link from "next/link";
import { FlightSequence } from "./FlightSequence";
import { Landscape } from "./Landscape";
import { Brand, Arrow } from "./Brand";
import { Sound } from "./Sound";
import WingPreview from "./WingPreview";
import s from "./home.module.css";

const labs = [
  {
    path: "hangar", title: "Aircraft anatomy",
    description: "Open five maintenance panels or fade the skin to see inside. Isolate 13 assemblies, trace electrical connections and watch the aircraft come apart.",
    action: "Enter hangar",
  },
  {
    path: "scanner", title: "CT and X-ray scanner",
    description: "Move the gantry along three axes. Compare the live cross-section with the full aircraft, then rebuild the model one slice at a time.",
    action: "Start a scan",
  },
  {
    path: "factory", title: "Robotic assembly",
    description: "Follow the wings and propeller from conveyor to aircraft. Jump between four stations or watch the 32-second cycle at up to 8× speed.",
    action: "Visit factory",
  },
  {
    path: "aerodynamics", title: "Wind tunnel",
    description: "Inject smoke and adjust the wind. Switch to the wingtip camera to see vortices form, then compare the pressure colors with lift and drag arrows.",
    action: "Explore airflow",
  },
  {
    path: "structural", title: "Structural testing",
    description: "Bend the wings, add vibration and slow down a landing gear compression cycle. Inspect woven composite, metal and rubber samples up close.",
    action: "Run a test",
  },
  {
    path: "simulator", title: "Flight simulator",
    description: "Follow an automatic flight over the desert range. Switch between daylight and dusk, try the thermal view or replay a launch in slow motion.",
    action: "Launch simulator",
  },
];

const questions = [
  ["Where should I start?", "Start in the hangar. Choose Cutaway, tap a panel and select a component to see what it does. Choose Show all to return to the aircraft."],
  ["Can I pilot the MQ-9?", "The simulator flies an automatic route. You control the camera, aircraft configuration, lighting and playback. Pause the flight to inspect the model from any angle."],
  ["How accurate are the experiments?", "The aircraft, internal layout and assembly sequence are illustrative. Airflow, stress colors and instrument traces show how the animations change. The thermal palette maps brightness to color. These displays cannot establish real aircraft performance or safety limits."],
  ["How do I save a test?", "In the wind tunnel or structural lab, select Record, change the settings and choose Stop. Download Report for a printable HTML summary or CSV for the recorded data. Save your results before leaving the page or starting a new recording."],
  ["What do I need to run the labs?", "Use a browser with WebGL 2 and hardware acceleration enabled. Drag to orbit and scroll or pinch to zoom. The labs run in your browser without an account or a separate installation."],
];

function Launch() {
  return <Link prefetch={false} className="launch" href="/simulator">Launch simulator <Arrow /></Link>;
}

export default function Home() {
  return (
    <main id="top">
      <div className="flightTrack">
        <section className="hero">
          <FlightSequence />
          <Landscape hero />
          <header>
            <Brand />
            <nav aria-label="On this page">
              <a href="#labs">Labs</a>
              <a href="#instruments">Instruments</a>
              <a href="#aircraft">Aircraft</a>
              <a href="#faq">FAQ</a>
            </nav>
            <Fullscreen />
            <Launch />
          </header>
          <div className="intro">
            <div className="label">Interactive aerospace labs</div>
            <h1>PHYND Labs</h1>
            <p>Explore the MQ-9 Reaper in 3D. Look inside the airframe, test its wings and follow a flight across the desert.</p>
            <div className={s.entry}>
              <a className="primary" href="#labs">Explore all labs <Arrow /></a>
              <Link prefetch={false} href="/hangar">Enter hangar <Arrow /></Link>
            </div>
          </div>
          <div className="heroBase">
            <a href="#labs"><Arrow /> Scroll to explore</a>
            <Sound />
          </div>
        </section>
      </div>

      <section id="labs" className={s.directory}>
        <div id="about" className={s.heading}>
          <h2>Choose a lab</h2>
          <p>Six ways to explore one aircraft. Start with a component, follow the assembly line or take the whole model into the air.</p>
        </div>
        <div className={s.labs}>
          {labs.map(({path,title,description,action})=>(
            <Link key={path} href={"/"+path} prefetch={false} className={s.lab}>
              <div className={s.preview}>
                <Image src={"/previews/"+path+".png"} alt="" width={1120} height={720}
                  sizes="(max-width: 640px) 90vw, (max-width: 1000px) 43vw, 28vw"/>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              <span>{action}<Arrow /></span>
            </Link>
          ))}
        </div>
      </section>

      <section id="instruments" className={s.instruments}>
        <div>
          <div className="label">Virtual instruments</div>
          <h2>Read the motion</h2>
          <p>Turn up vibration in this six-second wing test. Watch the small ripples grow along the curve, then move the cursor to compare two moments.</p>
          <p>In both testing labs, switch on thermal imaging or follow two live signals on the scope. Record up to 30 seconds, step through the replay at 120 virtual frames per second and export a report or CSV.</p>
          <div className={s.links}>
            <Link href="/structural" prefetch={false}>Structural lab <Arrow /></Link>
            <Link href="/aerodynamics" prefetch={false}>Wind tunnel <Arrow /></Link>
          </div>
        </div>
        <WingPreview />
      </section>

      <section id="aircraft" className="feature block">
        <div className="label">Aircraft profile</div>
        <h2>MQ-9 Reaper</h2>
        <p>Look for the long, narrow wings, the V-shaped tail and the rear propeller. In the hangar, orbit from nose to tail to see how they fit together.</p>
        <dl>
          {[
            ["Max speed","240","KTAS"],
            ["Max altitude","50,000","ft"],
            ["Endurance","27+","hrs"],
          ].map(([label,num,unit])=>(
            <div key={label}><dt>{label}</dt><dd>{num} <small>{unit}</small></dd></div>
          ))}
        </dl>
        <a className="source" href="https://www.ga-asi.com/remotely-piloted-aircraft/mq-9a" target="_blank" rel="noopener noreferrer">
          MQ-9A specifications from General Atomics ↗
        </a>
        <div className="aircraftLinks">
          <Link className="launch" href="/hangar" prefetch={false}>Inspect the aircraft <Arrow /></Link>
        </div>
      </section>

      <section id="environments" className={s.range}>
        <Landscape />
        <div>
          <div className="label">Flight simulator</div>
          <h2>Over the desert range</h2>
          <p>Fly above a fictional test range at dusk. Start close to the fuselage, then pull back to see the roads and ridgelines passing below. Notice how the camera angle changes your sense of speed.</p>
          <Link href="/simulator" prefetch={false} className="primary">Launch simulator <Arrow /></Link>
        </div>
      </section>

      <section id="faq" className="block faq">
        <div>
          <div className="label">FAQ</div>
          <h2>Before you start</h2>
        </div>
        <div>
          {questions.map(([q,a])=>(
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>
      <footer>
        <Brand />
        <span>© 2026 PHYND Labs</span>
        <a href="#top">Back to top ↑</a>
        <Launch />
      </footer>
    </main>
  );
}
