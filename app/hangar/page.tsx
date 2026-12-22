import Link from "next/link";
import { Brand, Arrow } from "../Brand";
import Viewer from "./Viewer";
import styles from "./hangar.module.css";

export const metadata = {
  title: "MQ-9 Reaper Hangar | PHYND Labs",
  description: "Inspect the parked MQ-9 Reaper from every angle in a 3D maintenance hangar.",
};

export default function Hangar() {
  return (
    <main className={styles.room}>
      <header>
        <Brand />
        <Link href="/aerodynamics">Wind tunnel</Link>
        <Link href="/simulator" prefetch={false}>Simulator <Arrow /></Link>
      </header>
      <Viewer />
    </main>
  );
}
