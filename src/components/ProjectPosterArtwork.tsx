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
          <path d="M286 292h134L286 426h-80z" fill={ink} />
        </g>
        <g className="poster-plate poster-plate--rag-pdf" data-ink-plate="rag-pdf">
          <text x="17" y="397" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="122" fontWeight="800" letterSpacing="-12">PDF</text>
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
          <text x="238" y="320" fill={ink} fontFamily="Fraunces, Georgia, serif" fontSize="92" fontStyle="italic" fontWeight="600" letterSpacing="-5">TI</text>
        </g>
        <path d="M148 366h230v152H148z" fill={ink} />
        <text x="152" y="485" fill={paper} fontFamily="Bricolage Grotesque, sans-serif" fontSize="112" fontWeight="800" letterSpacing="-11">NEL</text>
        <path d="M378 366h42v152h-42z" fill={mint} />
        <path d="M148 532h272v3H148zM148 544h182v3H148z" fill={ink} />
      </svg>
    );
  }

  if (artwork === 'aura') {
    return (
      <svg viewBox="0 0 420 560" aria-hidden="true" focusable="false">
        <rect width="420" height="560" fill={paper} />
        <g className="poster-plate poster-plate--aura-title" data-ink-plate="aura-title">
          <path d="M0 0h420v88H0z" fill={mint} />
          <text x="20" y="68" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="58" fontWeight="800" letterSpacing="-5">AURA</text>
          <path d="M20 99h160v3H20z" fill={ink} />
          <path d="M364 0h56v88h-56z" fill={coral} />
        </g>

        <text x="26" y="137" fill={ink} fontFamily="IBM Plex Sans, sans-serif" fontSize="16" fontWeight="700" letterSpacing="1">A DAY, HELD IN LOCAL TIME</text>

        <g className="poster-plate poster-plate--aura-routine" data-ink-plate="aura-routine">
          <path d="M52 153v253" stroke={ink} strokeWidth="5" />
          <path d="M42 166h20m-20 77h20m-20 77h20m-20 77h20" stroke={ink} strokeWidth="2" />
          <rect x="83" y="151" width="285" height="58" fill={mint} />
          <path d="M83 151h11v58H83z" fill={ink} />
          <text x="108" y="186" fill={ink} fontFamily="IBM Plex Sans, sans-serif" fontSize="17" fontWeight="700" letterSpacing="1">FIXED ROUTINE</text>
          <path d="M108 195h226v3H108z" fill={ink} opacity=".7" />
        </g>

        <g className="poster-plate poster-plate--aura-task" data-ink-plate="aura-task">
          <rect x="120" y="226" width="248" height="58" fill={coral} />
          <path d="M120 226h11v58h-11z" fill={ink} />
          <text x="146" y="261" fill={ink} fontFamily="IBM Plex Sans, sans-serif" fontSize="17" fontWeight="700" letterSpacing="1">MANAGED TASK</text>
          <path d="M145 270h198v3H145z" fill={ink} opacity=".7" />
        </g>

        <g className="poster-plate poster-plate--aura-event" data-ink-plate="aura-event">
          <path d="M52 320h30m0 0 14-15m-14 15 14 15m-14-15h40" fill="none" stroke={coral} strokeWidth="3" />
          <circle cx="52" cy="320" r="7" fill={coral} />
          <rect x="120" y="294" width="248" height="58" fill={ink} />
          <text x="145" y="329" fill={paper} fontFamily="IBM Plex Sans, sans-serif" fontSize="17" fontWeight="700" letterSpacing="1">EVENT → REMINDER</text>
          <path d="M120 362h162v3H120z" fill={lilac} />
          <path d="M120 372h93v3H120z" fill={ink} />
        </g>

        <g className="poster-plate poster-plate--aura-local" data-ink-plate="aura-local">
          <path d="M27 425h366v91H27z" fill="none" stroke={lilac} strokeWidth="4" strokeDasharray="10 7" />
          <path d="M27 425h13v91H27z" fill={lilac} />
          <text x="58" y="463" fill={ink} fontFamily="Bricolage Grotesque, sans-serif" fontSize="23" fontWeight="800" letterSpacing="-1">LOCAL MODEL</text>
          <text x="58" y="493" fill={ink} fontFamily="IBM Plex Sans, sans-serif" fontSize="15" fontWeight="700" letterSpacing="1">OPTIONAL · SEPARATE PATH</text>
        </g>

        <path d="M20 533h248v3H20zm0 10h151v3H20z" fill={ink} />
        <path d="M343 533h56v20h-56z" fill={coral} />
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
