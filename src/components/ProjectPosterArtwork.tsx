import type { ProjectArtworkId } from '../data/project-artwork';

const ink = '#24162e';
const paper = '#f1ece4';
const coral = '#ff7067';
const lilac = '#cab0fa';
const mint = '#b6e7cc';

export default function ProjectPosterArtwork({ artwork }: { artwork: ProjectArtworkId }) {
  if (artwork === 'rag-pdf') {
    return (
      <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
        <rect width="420" height="560" fill={paper} />
        <path d="M0 0h420v70H0z" fill={ink} />
        <path d="M28 35h138v3H28zm0 12h82v3H28z" fill={paper} />
        <path d="M0 91h420v1H0z" fill={ink} opacity=".32" />
        <g className="poster-plate poster-plate--rag-type" data-ink-plate="rag-type">
          <text x="14" y="258" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="178" fontWeight="800" letterSpacing="-18">RAG</text>
        </g>
        <g className="poster-plate poster-plate--rag-coral" data-ink-plate="rag-coral">
          <path d="M0 292h286v134H0z" fill={coral} />
          <path d="M286 292h134L286 426h-96z" fill={ink} />
        </g>
        <g className="poster-plate poster-plate--rag-pdf" data-ink-plate="rag-pdf">
          <text x="17" y="397" fill={paper} fontFamily="Bricolage Grotesque, sans-serif" fontSize="122" fontWeight="800" letterSpacing="-12">PDF</text>
        </g>
        <path d="M22 454h282v2H22zm0 12h181v2H22z" fill={ink} />
        <path d="M22 502h130v3H22z" fill={ink} />
        <path d="M371 454v76" stroke={lilac} strokeWidth="10" />
        <path d="M332 0h88v70h-88z" fill={coral} />
      </svg>
    );
  }

  if (artwork === 'sentinel') {
    return (
      <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
        <rect width="420" height="560" fill={paper} />
        <g className="poster-plate poster-plate--sentinel-guard" data-ink-plate="sentinel-guard">
          <path d="M0 0h116v560H0z" fill={ink} />
          <path d="M116 0h12v560h-12z" fill={coral} />
        </g>
        <g className="poster-plate poster-plate--sentinel-lilac" data-ink-plate="sentinel-lilac">
          <path d="M148 42h232v172H148z" fill={lilac} />
          <text x="143" y="194" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="120" fontWeight="800" letterSpacing="-13">SEN</text>
        </g>
        <g className="poster-plate poster-plate--sentinel-coral" data-ink-plate="sentinel-coral">
          <path d="M148 229h272v112H192l-44-36z" fill={coral} />
          <text x="238" y="320" fill={paper} fontFamily="Fraunces, Georgia, serif" fontSize="92" fontStyle="italic" fontWeight="600" letterSpacing="-5">TI</text>
        </g>
        <path d="M148 366h230v152H148z" fill={ink} />
        <text x="152" y="485" fill={paper} fontFamily="Bricolage Grotesque, sans-serif" fontSize="112" fontWeight="800" letterSpacing="-11">NEL</text>
        <path d="M378 366h42v152h-42z" fill={mint} />
        <path d="M148 532h272v3H148zM148 544h182v3H148z" fill={ink} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
      <rect width="420" height="560" fill={paper} />
      <g className="poster-plate poster-plate--seo-heading" data-ink-plate="seo-heading">
        <path d="M0 0h420v76H0z" fill={mint} />
        <text x="22" y="58" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="30" fontWeight="800" letterSpacing="-1">SEO-SENSEI</text>
      </g>
      <g className="poster-plate poster-plate--seo-lilac" data-ink-plate="seo-lilac">
        <path d="M0 102h420v208H0z" fill={lilac} />
        <text x="14" y="264" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="176" fontWeight="800" letterSpacing="-19">SEO</text>
      </g>
      <path d="M0 310h120v250H0z" fill={ink} />
      <g className="poster-plate poster-plate--seo-coral" data-ink-plate="seo-coral">
        <path d="M120 310h300v84H120z" fill={coral} />
      </g>
      <g className="poster-plate poster-plate--seo-mint" data-ink-plate="seo-mint">
        <path d="M120 394h202v76H120z" fill={mint} />
      </g>
      <path d="M120 470h300v90H120z" fill={paper} />
      <text x="20" y="397" fill={paper} fontFamily="Fraunces, Georgia, serif" fontSize="62" fontStyle="italic" fontWeight="600">S</text>{' '}
      <g className="poster-plate poster-plate--seo-coral-type" data-ink-plate="seo-coral-type">
        <text x="137" y="370" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="62" fontWeight="800" letterSpacing="-5">SEN</text>
      </g>
      <g className="poster-plate poster-plate--seo-mint-type" data-ink-plate="seo-mint-type">
        <text x="137" y="453" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="58" fontWeight="800" letterSpacing="-4">SEI</text>
      </g>
      <text x="18" y="523" fill={ink} fontFamily="Fraunces, Georgia, serif" fontSize="39" fontStyle="italic">Sensei</text>
      <path d="M348 487h52v4h-52zm0 13h34v4h-34z" fill={ink} />
    </svg>
  );
}
