import Link from "next/link";
export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg viewBox="0 0 44 36" fill="currentColor" aria-hidden="true">
        <path d="M0 3h44L20 33l-4-12L32 9H5zm7 10h15l-8 6h-3z" />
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
