import type { projects } from '../data/portfolio';

type Project = (typeof projects)[number];

export function PosterArtwork({ project }: { project: Project }) {
  if (project.id === 'rag-pdf') {
    return (
      <svg viewBox="0 0 420 520" aria-hidden="true" focusable="false">
        <rect width="420" height="520" fill="#f1eadf" />
        <path d="M0 0h420v70H0z" fill="#39233f" />
        <path d="M26 93h368v1H26z" fill="#39233f" opacity=".45" />
        <path d="M27 37h116v3H27zm0 11h72v3H27z" fill="#f1eadf" />
        <text x="17" y="245" fill="#39233f" fontFamily="Arial, Helvetica, sans-serif" fontSize="152" fontWeight="900" letterSpacing="-12">RAG</text>
        <path d="M0 276h420v126H0z" fill="#ff736b" />
        <path d="M272 276h148L294 402h-96z" fill="#39233f" />
        <text x="23" y="378" fill="#f1eadf" fontFamily="Arial, Helvetica, sans-serif" fontSize="104" fontWeight="900" letterSpacing="-8">PDF</text>
        <path d="M26 430h278v2H26zm0 10h190v2H26z" fill="#39233f" />
        <path d="M26 474h154v3H26z" fill="#39233f" />
        <path d="M380 432v63" stroke="#3159f4" strokeWidth="8" />
      </svg>
    );
  }

  if (project.id === 'sentinel') {
    return (
      <svg viewBox="0 0 420 520" aria-hidden="true" focusable="false">
        <rect width="420" height="520" fill="#c6aaff" />
        <path d="M0 0h420v72H0z" fill="#39233f" />
        <path d="M23 36h152v3H23zm0 11h98v3H23z" fill="#f1eadf" />
        <path d="M0 112h420v248H0z" fill="#ff736b" />
        <path d="M0 112h128L0 240z" fill="#f1eadf" />
        <text x="52" y="274" fill="#39233f" fontFamily="Arial, Helvetica, sans-serif" fontSize="58" fontWeight="900" letterSpacing="-4">SENTINEL</text>
        <path d="M0 360h294L188 520H0z" fill="#39233f" />
        <text x="25" y="484" fill="#f1eadf" fontFamily="Arial, Helvetica, sans-serif" fontSize="116" fontWeight="900" letterSpacing="-10">S</text>
        <path d="M240 411h150v2H240zm0 11h112v2H240z" fill="#39233f" />
        <path d="M386 378v118" stroke="#3159f4" strokeWidth="8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 420 520" aria-hidden="true" focusable="false">
      <rect width="420" height="520" fill="#b9e8cf" />
      <path d="M0 0h420v78H0z" fill="#39233f" />
      <path d="M26 35h148v3H26zm0 12h94v3H26z" fill="#b9e8cf" />
      <path d="M0 118h420v236H0z" fill="#c6aaff" />
      <text x="13" y="278" fill="#39233f" fontFamily="Arial, Helvetica, sans-serif" fontSize="161" fontWeight="900" letterSpacing="-15">SEO</text>
      <path d="M0 354h420v105H0z" fill="#ff736b" />
      <path d="M0 354h118v105H0z" fill="#39233f" />
      <text x="130" y="426" fill="#39233f" fontFamily="Arial, Helvetica, sans-serif" fontSize="45" fontWeight="900" letterSpacing="-3">SENSEI</text>
      <path d="M26 483h210v2H26z" fill="#39233f" />
      <path d="M374 464v34" stroke="#f1eadf" strokeWidth="8" />
    </svg>
  );
}
