import { brandMark } from "./brandMark";
import Link from "next/link";
export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg viewBox="0 0 44 36" fill="currentColor" aria-hidden="true">
        <path d={brandMark} />
      </svg>
      PHYND Labs
    </Link>
  );
}
export function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
