import type { SVGProps } from "react";

/**
 * Line icons for the Marina Walk page that the shared icon set doesn't have.
 * They use the current text colour and are hidden from screen readers.
 */
type IconProps = SVGProps<SVGSVGElement>;

/** Coffee cup with steam (the "Cafes" figure). */
export function CafeIcon(props: IconProps) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M17 4c-1.5 1.6-1.5 3.2 0 4.8s1.5 3.2 0 4.8M23 4c-1.5 1.6-1.5 3.2 0 4.8s1.5 3.2 0 4.8M29 4c-1.5 1.6-1.5 3.2 0 4.8s1.5 3.2 0 4.8" />
      <path d="M7 19h29v8a11 11 0 0 1-11 11h-7A11 11 0 0 1 7 27v-8Z" />
      <path d="M36 21h2.5a4.5 4.5 0 0 1 0 9H35" />
      <path d="M4 41h36" />
    </svg>
  );
}

/** Calendar with a check mark (the "Make a Reservation" buttons). */
export function ReserveIcon(props: IconProps) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="2" y="3.5" width="16" height="14.5" rx="2" />
      <path d="M2 8h16M6 1.5v4M14 1.5v4" />
      <path d="m7 13 2 2 4-4" />
    </svg>
  );
}
