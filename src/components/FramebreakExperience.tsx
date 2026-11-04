import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { designOnlyNote, identity } from '../data/portfolio';
import '../styles/framebreak.css';

function RagPdfArtwork() {
  return (
    <svg className="framebreak__artwork" viewBox="0 0 900 560" preserveAspectRatio="xMinYMid slice" role="img" aria-labelledby="rag-art-title rag-art-desc">
      <title id="rag-art-title">RAG-PDF editorial artwork, design-only sample</title>
      <desc id="rag-art-desc">An original paper-and-ink poster built from large RAG and PDF letterforms divided by a cobalt diagonal cut.</desc>
      <rect width="900" height="560" fill="#eeece5" />
      <path d="M0 0h900v92H0z" fill="#171715" />
      <path d="M0 92h900v4H0z" fill="#3159f4" />
      <path d="M38 40h214v4H38zm0 17h148v4H38z" fill="#eeece5" />
      <text x="50" y="308" fill="#171715" fontFamily="Arial, Helvetica, sans-serif" fontSize="222" fontWeight="900" letterSpacing="-19">RAG</text>
      <path d="M0 334h900v166H0z" fill="#3159f4" />
      <path d="M0 334h344L246 500H0z" fill="#171715" />
      <text x="302" y="474" fill="#eeece5" fontFamily="Arial, Helvetica, sans-serif" fontSize="183" fontWeight="900" letterSpacing="-15">PDF</text>
      <path d="M38 524h245v3H38zm711-474v242" stroke="#171715" strokeWidth="3" />
      <path d="M672 96h228v3H672z" fill="#171715" />
      <path d="M38 126h82v3H38zm0 13h52v3H38z" fill="#171715" />
    </svg>
  );
}

export default function FramebreakExperience() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLAnchorElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.dataset.framebreakHydrated = 'true';
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    panelRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setIsOpen(false);
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const togglePreview = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (isOpen) {
      setIsOpen(false);
      window.requestAnimationFrame(() => triggerRef.current?.focus());
      return;
    }
    setIsOpen(true);
  };

  const closePreview = () => {
    setIsOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <div className={`framebreak-proof${isOpen ? ' is-open' : ''}`}>
      <div className="proof-caption">
        <span>FRAMEBREAK / THE CUT</span>
        <span>INTERNAL CONCEPT</span>
      </div>

      <section className="framebreak__canvas" aria-label="Framebreak identity and project preview proof">
        <div className="framebreak__identity">
          <h1 className="framebreak__name">
            <span className="sr-only">{identity.name}</span>
            <span className="framebreak__name-art" aria-hidden="true"><span>RAKSHAK</span><span className="framebreak__last-line">D</span></span>
          </h1>
          <p className="framebreak__descriptor">{identity.descriptor}</p>
        </div>

        <section
          id="rag-preview-panel"
          ref={panelRef}
          className="framebreak__aperture"
          role="region"
          aria-labelledby="rag-preview-title"
          aria-hidden={!isOpen}
          tabIndex={-1}
        >
          <div className="framebreak__art-stage">
            <RagPdfArtwork />
            <span className="framebreak__aperture-mark" aria-hidden="true"><span>RAG—PDF</span></span>
          </div>
          <div className="framebreak__preview-copy">
            <div className="framebreak__preview-title"><span>PROJECT STUDY</span><h2 id="rag-preview-title">RAG-PDF</h2></div>
            <p>{designOnlyNote}</p>
          </div>
          <div className="framebreak__preview-head">
            <span>PROJECT PREVIEW</span>
            <button type="button" onClick={closePreview} aria-label="Close RAG-PDF preview" disabled={!isOpen} tabIndex={isOpen ? 0 : -1}>Close <span aria-hidden="true">×</span></button>
          </div>
        </section>

        <div className="framebreak__cut-edge" aria-hidden="true" />
        <a
          ref={triggerRef}
          className="framebreak__trigger"
          href="#rag-pdf-detail"
          aria-controls="rag-preview-panel"
          aria-expanded={isOpen}
          onClick={togglePreview}
        >
          {isOpen ? 'Close preview' : 'Open RAG-PDF'} <span aria-hidden="true">↗</span>
        </a>
      </section>

      <article id="rag-pdf-detail" className="framebreak__fallback" aria-labelledby="rag-fallback-title">
        <h2 id="rag-fallback-title">RAG-PDF</h2>
        <p>{designOnlyNote}</p>
      </article>
    </div>
  );
}
