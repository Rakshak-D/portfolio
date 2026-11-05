import type { projects } from '../data/portfolio';

type Project = (typeof projects)[number];

const ink = '#24162e';
const paper = '#f1ece4';
const coral = '#ff7067';
const lilac = '#cab0fa';
const mint = '#b6e7cc';

export default function UnifiedPosterArtwork({ project }: { project: Project }) {
  if (project.id === 'rag-pdf') {
    return (
      <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
        <rect width="420" height="560" fill={paper} />
        <path d="M0 0h420v70H0z" fill={ink} />
        <path d="M28 35h138v3H28zm0 12h82v3H28z" fill={paper} />
        <path d="M0 91h420v1H0z" fill={ink} opacity=".32" />
        <text x="14" y="258" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="178" fontWeight="800" letterSpacing="-18">RAG</text>
        <path d="M0 292h286v134H0z" fill={coral} />
        <path d="M286 292h134L286 426h-96z" fill={ink} />
        <text x="17" y="397" fill={paper} fontFamily="Bricolage Grotesque, sans-serif" fontSize="122" fontWeight="800" letterSpacing="-12">PDF</text>
        <path d="M22 454h282v2H22zm0 12h181v2H22z" fill={ink} />
        <path d="M22 502h130v3H22z" fill={ink} />
        <path d="M371 454v76" stroke={lilac} strokeWidth="10" />
        <path d="M332 0h88v70h-88z" fill={coral} />
      </svg>
    );
  }

  if (project.id === 'sentinel') {
    return (
      <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
        <rect width="420" height="560" fill={lilac} />
        <path d="M0 0h420v82H0z" fill={ink} />
        <path d="M26 38h120v3H26zm0 13h76v3H26z" fill={mint} />
        <circle cx="210" cy="268" r="151" fill={coral} />
        <circle cx="210" cy="268" r="104" fill={ink} />
        <path d="M59 260h302v16H59z" fill={paper} />
        <path d="M194 117h32v302h-32z" fill={mint} />
        <circle cx="210" cy="268" r="32" fill={paper} />
        <circle cx="210" cy="268" r="11" fill={ink} />
        <path d="M0 455h420v105H0z" fill={paper} />
        <text x="18" y="526" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="62" fontWeight="800" letterSpacing="-5">SENTINEL</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
      <rect width="420" height="560" fill={paper} />
      <path d="M0 0h420v76H0z" fill={mint} />
      <text x="22" y="58" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="30" fontWeight="800" letterSpacing="-1">SEO-SENSEI</text>
      <path d="M0 102h420v208H0z" fill={lilac} />
      <text x="14" y="264" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="176" fontWeight="800" letterSpacing="-19">SEO</text>
      <path d="M0 310h120v250H0z" fill={ink} />
      <path d="M120 310h300v84H120z" fill={coral} />
      <path d="M120 394h202v76H120z" fill={mint} />
      <path d="M120 470h300v90H120z" fill={paper} />
      <text x="20" y="397" fill={paper} fontFamily="Fraunces, Georgia, serif" fontSize="62" fontStyle="italic" fontWeight="600">S</text>
      <text x="137" y="370" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="62" fontWeight="800" letterSpacing="-5">SEN</text>
      <text x="137" y="453" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="58" fontWeight="800" letterSpacing="-4">SEI</text>
      <text x="18" y="523" fill={ink} fontFamily="Fraunces, Georgia, serif" fontSize="39" fontStyle="italic">Sensei</text>
      <path d="M348 487h52v4h-52zm0 13h34v4h-34z" fill={ink} />
    </svg>
  );
}
