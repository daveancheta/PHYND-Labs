import Fullscreen from "../Fullscreen";
﻿import Link from "next/link";
import { Brand, Arrow } from "../Brand";
import Viewer from "./Viewer";
import styles from "./hangar.module.css";

export const metadata = {
  title: "Aircraft Anatomy Lab | PHYND Labs",
  description: "Explore the MQ-9 Reaper with interactive access panels, transparent skin and animated assembly in the hangar.",
};

export default function Hangar() {
  return (
    <main className={styles.room}>
      <header>
        <Brand />
        <Link href="/scanner">Scanner</Link>
        <Link href="/factory">Factory</Link>
        <Link href="/aerodynamics">Wind tunnel</Link>
        <Fullscreen />
        <Link href="/simulator" prefetch={false}>Simulator <Arrow /></Link>
      </header>
      <Viewer />
    </main>
  );
}
