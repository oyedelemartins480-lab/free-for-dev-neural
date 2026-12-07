import type { SVGProps } from 'react';

/** The free·for·dev mark: three linked neurons in the lobe colours. Same drawing as app/icon.svg. */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <defs>
        <radialGradient id="lg-c"><stop offset="0" stopColor="#4FD1FF" stopOpacity=".7" /><stop offset="1" stopColor="#4FD1FF" stopOpacity="0" /></radialGradient>
        <radialGradient id="lg-m"><stop offset="0" stopColor="#FF6FD8" stopOpacity=".65" /><stop offset="1" stopColor="#FF6FD8" stopOpacity="0" /></radialGradient>
        <radialGradient id="lg-v"><stop offset="0" stopColor="#A594FF" stopOpacity=".65" /><stop offset="1" stopColor="#A594FF" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="19" cy="34" r="17" fill="url(#lg-c)" />
      <circle cx="44" cy="18" r="14" fill="url(#lg-m)" />
      <circle cx="44" cy="47" r="14" fill="url(#lg-v)" />
      <g stroke="currentColor" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M19 34 Q30 22 44 18" /><path d="M19 34 Q30 44 44 47" /><path d="M44 18 Q50 32 44 47" />
      </g>
      <circle className="n" cx="19" cy="34" r="8.5" fill="#4FD1FF" />
      <circle className="n n2" cx="44" cy="18" r="7" fill="#FF6FD8" />
      <circle className="n n3" cx="44" cy="47" r="7" fill="#A594FF" />
    </svg>
  );
}
