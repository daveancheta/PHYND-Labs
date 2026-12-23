import Fullscreen from "../Fullscreen";
import Link from "next/link";
import Simulator from "../Simulator";
import { Brand } from "../Brand";
import { FlightSoundProvider, Sound } from "../Sound";
import "./simulator.css";

export const metadata = { title: "MQ-9 Flight Simulator | PHYND Labs" };
export default function Flight() {
  return (
    <FlightSoundProvider>
    <main>
      <header className="simHead">
        <Brand />
        <Link href="/hangar">Hangar</Link>
        <Sound />
        <Fullscreen />
        <Link href="/">← Home</Link>
      </header>
      <Simulator />
    </main>
    </FlightSoundProvider>
  );
}
