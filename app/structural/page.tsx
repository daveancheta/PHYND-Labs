import Fullscreen from "../Fullscreen";
﻿import Link from "next/link";
import { Brand } from "../Brand";
import styles from "../aerodynamics/lab.module.css";
import Lab from "./Lab";

export const metadata={
  title:"Structural Testing Lab | PHYND Labs",
  description:"Inspect materials, animate wing flex and explore a landing gear compression cycle in 3D.",
};

export default function Structural(){
  return (
    <main className={styles.lab}>
      <header>
        <Brand />
        <Link href="/hangar">Hangar</Link>
        <Fullscreen />
        <Link href="/aerodynamics">Wind tunnel</Link>
      </header>
      <Lab />
    </main>
  );
}
