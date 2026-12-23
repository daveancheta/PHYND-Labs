import Fullscreen from "../Fullscreen";
﻿import Link from "next/link";
import { Brand } from "../Brand";
import styles from "../aerodynamics/lab.module.css";
import Factory from "./Factory";

export const metadata={
  title:"Robotic Assembly Factory | PHYND Labs",
  description:"Explore a virtual robotic assembly line with synchronized arms and animated component inspection.",
};

export default function FactoryPage(){
  return (
    <main className={styles.lab}>
      <header>
        <Brand />
        <Link href="/hangar">Hangar</Link>
        <Fullscreen />
        <Link href="/structural">Structural lab</Link>
      </header>
      <Factory />
    </main>
  );
}
