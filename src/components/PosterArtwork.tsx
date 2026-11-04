import type { projects } from '../data/portfolio';

type Project = (typeof projects)[number];

export function PosterArtwork({ project }: { project: Project }) {
  if (project.id === 'rag-pdf') {
    return (
      <svg viewBox="0 0 420 520" aria-hidden="true" focusable="false">
        <rect width="420" height="520" fill="#c6aaff" />
        <path d="M0 0h112v520H0z" fill="#ff736b" />
        <path d="M112 0h308v520H112z" fill="#39233f" />
        <path d="M0 335 220 90l170 245v185H0z" fill="#b9e8cf" />
        <path d="M112 0h160L112 201z" fill="#ff736b" />
        <text x="25" y="76" fill="#39233f" fontFamily="Consolas, monospace" fontSize="13" fontWeight="700" letterSpacing="2">FIELD / 01</text>
        <text x="24" y="247" fill="#39233f" fontFamily="Arial, sans-serif" fontSize="51" fontWeight="900" letterSpacing="-4">RAG</text>
        <text x="134" y="293" fill="#c6aaff" fontFamily="Arial, sans-serif" fontSize="60" fontWeight="900" letterSpacing="-5">PDF</text>
        <path d="M30 373h183v8H30zm0 20h130v5H30zm165 45h178v3H195zm0 12h148v3H195z" fill="#39233f" />
        <text x="27" y="490" fill="#39233f" fontFamily="Consolas, monospace" fontSize="11" fontWeight="700" letterSpacing="1">DESIGN STUDY / DETAILS UNVERIFIED</text>
      </svg>
    );
  }

  if (project.id === 'sentinel') {
    return (
      <svg viewBox="0 0 420 520" aria-hidden="true" focusable="false">
        <rect width="420" height="520" fill="#ff736b" />
        <path d="M0 0h420v132H0z" fill="#39233f" />
        <circle cx="237" cy="301" r="145" fill="#b9e8cf" />
        <circle cx="237" cy="301" r="104" fill="#c6aaff" />
        <circle cx="237" cy="301" r="61" fill="#39233f" />
        <path d="M238 157v287M93 301h288" stroke="#39233f" strokeWidth="2" />
        <text x="24" y="72" fill="#c6aaff" fontFamily="Consolas, monospace" fontSize="13" fontWeight="700" letterSpacing="2">FIELD / 02</text>
        <text x="24" y="229" fill="#39233f" fontFamily="Arial, sans-serif" fontSize="42" fontWeight="900" letterSpacing="-3">SENTINEL</text>
        <text x="27" y="490" fill="#39233f" fontFamily="Consolas, monospace" fontSize="11" fontWeight="700" letterSpacing="1">DESIGN STUDY / DETAILS UNVERIFIED</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 420 520" aria-hidden="true" focusable="false">
      <rect width="420" height="520" fill="#b9e8cf" />
      <path d="M0 0h420v520H0z" fill="#c6aaff" />
      <path d="M0 0h420v104H0zM0 416h420v104H0z" fill="#39233f" />
      <path d="M38 145h344v230H38z" fill="#ff736b" />
      <path d="M64 171h292v177H64z" fill="#b9e8cf" />
      <circle cx="330" cy="205" r="51" fill="#39233f" />
      <path d="M65 307 168 195l68 76 48-48 70 84H65z" fill="#ff736b" />
      <text x="23" y="73" fill="#c6aaff" fontFamily="Consolas, monospace" fontSize="13" fontWeight="700" letterSpacing="2">FIELD / 03</text>
      <text x="53" y="260" fill="#39233f" fontFamily="Arial, sans-serif" fontSize="48" fontWeight="900" letterSpacing="-4">SEO</text>
      <text x="25" y="403" fill="#39233f" fontFamily="Arial, sans-serif" fontSize="25" fontWeight="900" letterSpacing="-1">SENSEI</text>
      <text x="27" y="490" fill="#c6aaff" fontFamily="Consolas, monospace" fontSize="11" fontWeight="700" letterSpacing="1">DESIGN STUDY / DETAILS UNVERIFIED</text>
    </svg>
  );
}
