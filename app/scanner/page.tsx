import Fullscreen from "../Fullscreen";
﻿import Link from "next/link";
import { Brand } from "../Brand";
import styles from "../aerodynamics/lab.module.css";
import Scanner from "./Scanner";

export const metadata={
  title:"Virtual CT and X-ray Scanner | PHYND Labs",
  description:"Scan an illustrative aircraft model, inspect cross-sections and reconstruct the aircraft layer by layer.",
};

export default function ScannerPage(){
  return <main className={styles.lab}>
    <header>
      <Brand />
      <Link href="/hangar">Hangar</Link>
      <Fullscreen />
      <Link href="/factory">Factory</Link>
    </header>
    <Scanner />
  </main>;
}
