import { FlightSequence } from "./FlightSequence";
import { Landscape } from "./Landscape";
import Link from "next/link";
import { Brand, Arrow } from "./Brand";
import { Sound } from "./Sound";

const questions = [
  [
    "Can I pilot the MQ-9?",
    "The current preview flies an automatic path. You control the camera and playback. Pause the flight to look closely at the model from any angle.",
  ],
  [
    "What do I need to run it?",
    "Open the simulator in a browser with WebGL 2 and hardware acceleration enabled. Drag with a mouse or a finger to orbit. Use the plus and minus buttons to zoom, or Reset view to return to the starting angle.",
  ],
  [
    "How closely does it match the real aircraft?",
    "The shape is an interpretation of the MQ-9A. The figures on this page describe the real aircraft. The preview illustrates motion and scale without reproducing real flight dynamics or operational systems.",
  ],
  [
    "Is the desert range a real place?",
    "The simulator generates a fictional, uninhabited desert range in 3D.",
  ],
  [
    "Do I need an account?",
    "No sign-up or download is required. The simulator opens directly in your browser.",
  ],
];

function Launch() {
  return (
    <Link prefetch={false} className="launch" href="/simulator">
      Launch simulator <Arrow />
    </Link>
  );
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
            <nav>
              <a href="#about">About</a>
              <a href="#aircraft">Aircraft</a>
              <Link href="/aerodynamics">Wind tunnel</Link>
              <a href="#environments">Desert range</a>
              <a href="#faq">FAQ</a>
            </nav>
            <Launch />
          </header>
          <div className="intro">
            <div className="label">Drone simulation studio</div>
            <h1>PHYND Labs</h1>
            <p>
              We build interactive flight simulations that bring unmanned
              aircraft and the landscapes below them into your browser.
            </p>
            <Link className="primary" href="/hangar">
              Enter hangar <Arrow />
            </Link>
          </div>
          <div className="heroBase">
            <a href="#about">
              <Arrow /> Scroll to explore
            </a>
            <Sound />
          </div>
        </section>
      </div>

      <section className="block about" id="about">
        <div>
          <div className="label">About PHYND Labs</div>
          <Landscape />
        </div>
        <div>
          <h2>What does flight look like from outside the cockpit?</h2>
          <div className="story">
            <p>
              At PHYND Labs, we start with a view you rarely get from the
              ground. Come alongside the aircraft, look back over a wing, or
              pull away until the shape of the valley comes into focus.
            </p>
            <p>
              Fly over a desert test range with the MQ-9 Reaper. Move the camera
              closer to the ground to see how the view changes your sense of speed.
            </p>
          </div>
        </div>
      </section>

      <section id="aircraft" className="feature block">
        <div className="label">Our first aircraft</div>
        <h2>MQ-9 Reaper</h2>
        <p>
          Look for the long, narrow wings, the V-shaped tail and the propeller
          mounted at the rear. Orbit from the nose to the tail to see how those
          shapes fit together.
        </p>
        <dl>
          {[
            ["Max speed", "240", "KTAS"],
            ["Max altitude", "50,000", "ft"],
            ["Endurance", "27+", "hrs"],
          ].map(([label, num, unit]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {num} <small>{unit}</small>
              </dd>
            </div>
          ))}
        </dl>
        <a
          className="source"
          href="https://www.ga-asi.com/remotely-piloted-aircraft/mq-9a"
          target="_blank"
          rel="noopener noreferrer"
        >
          MQ-9A specifications from General Atomics ↗
        </a>
        <div className="aircraftLinks">
          <Launch />
          <Link className="launch" href="/aerodynamics">Aerodynamics lab <Arrow /></Link>
          <Link className="launch" href="/structural">Structural lab <Arrow /></Link>
          <Link className="launch" href="/factory">Robotic factory <Arrow /></Link>
          <Link className="launch" href="/scanner">CT scanner <Arrow /></Link>
        </div>
      </section>

      <section className="block worlds" id="environments">
        <div className="label">Environment</div>
        <h2>Explore the desert range</h2>
        <div className="gallery">
          <Link prefetch={false} className="desertFeature" href="/simulator">
            <div
              className="photo"
              style={{ backgroundImage: "url(/range/day.webp)" }}
            />
            <div className="legend">
              <h3>Desert range</h3>
              <Arrow />
            </div>
            <p>Follow the dirt roads across the range or watch a launch in slow motion.</p>
          </Link>
        </div>
      </section>

      <section id="faq" className="block faq">
        <div>
          <div className="label">FAQ</div>
          <h2>Before you fly</h2>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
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
