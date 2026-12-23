import Fullscreen from "../Fullscreen";
﻿import Link from "next/link";
import { Brand } from "../Brand";
import Tunnel from "./Tunnel";
import styles from "./lab.module.css";

export const metadata = {
  title: "Aerodynamics Lab | PHYND Labs",
  description: "Explore airflow, pressure and forces in an interactive illustrative wind tunnel.",
};

export default function Aerodynamics() {
  return (
    <main className={styles.lab}>
      <header>
        <Brand />
        <Link href="/hangar">Hangar</Link>
        <Link href="/structural">Structural lab</Link>
        <Fullscreen />
        <Link href="/simulator" prefetch={false}>Simulator</Link>
      </header>
      <Tunnel />
    </main>
  );
}
