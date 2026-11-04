import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { designOnlyNote, identity } from '../data/portfolio';
import '../styles/framebreak.css';

function RagPdfArtwork() {
  return (
    <svg className="framebreak__artwork" viewBox="0 0 640 430" role="img" aria-labelledby="rag-art-title rag-art-desc">
      <title id="rag-art-title">RAG-PDF design-only poster artwork</title>
      <desc id="rag-art-desc">An original abstract composition of paper layers, a cobalt aperture, and oversized type.</desc>
      <rect width="640" height="430" fill="#eeece5" />
      <path d="M0 0h214v430H0z" fill="#3159f4" />
      <path d="M214 0h426v430H214z" fill="#dfddd5" />
      <path d="M214 0h228L327 430H99z" fill="#171715" />
      <path d="M264 28h304v15H264zm0 28h242v8H264zm0 18h286v8H264z" fill="#eeece5" opacity=".7" />
      <text x="28" y="187" fill="#eeece5" fontFamily="Arial, sans-serif" fontSize="72" fontWeight="900" letterSpacing="-8">RAG</text>
      <text x="28" y="266" fill="#171715" fontFamily="Arial, sans-serif" fontSize="67" fontWeight="900" letterSpacing="-5">PDF</text>
      <path d="M264 268h280v2H264zm0 16h226v2H264zm0 16h258v2H264z" fill="#171715" opacity=".5" />
      <circle cx="535" cy="338" r="43" fill="#3159f4" />
      <path d="M516 338h38m-19-19v38" stroke="#eeece5" strokeWidth="3" />
      <text x="27" y="401" fill="#eeece5" fontFamily="Consolas, monospace" fontSize="12" letterSpacing="2">VISUAL STUDY / CONTENT UNVERIFIED</text>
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
        <span><b>01</b> FRAMEBREAK / THE CUT</span>
        <span>IDENTITY STUDY <i>·</i> INTERNAL CONCEPT</span>
      </div>

      <section className="framebreak__canvas" aria-label="Framebreak identity and project preview proof">
        <div className="framebreak__grid" aria-hidden="true" />
        <div className="framebreak__topline">
          <span>RAKSHAK D <i>—</i> PERSONAL PORTFOLIO</span>
          <span>OPENING / 001</span>
        </div>

        <div className="framebreak__identity">
          <p className="framebreak__eyebrow"><span className="framebreak__dot" /> A NAME BECOMES A WINDOW</p>
          <h1 className="framebreak__name">
            <span className="sr-only">{identity.name}</span>
            <span className="framebreak__name-art" aria-hidden="true"><span>RAKSHAK</span><span className="framebreak__last-line">D</span></span>
          </h1>
          <p className="framebreak__descriptor">{identity.descriptor}</p>
        </div>

        <div className="framebreak__cut" aria-hidden="true" />
        <section
          id="rag-preview-panel"
          ref={panelRef}
          className="framebreak__aperture"
          role="region"
          aria-labelledby="rag-preview-title"
          aria-hidden={!isOpen}
          tabIndex={-1}
        >
          <div className="framebreak__preview-head">
            <span>SELECTED THROUGH THE CUT</span>
            <button type="button" onClick={closePreview} aria-label="Close RAG-PDF preview" disabled={!isOpen} tabIndex={isOpen ? 0 : -1}>Close <span aria-hidden="true">×</span></button>
          </div>
          <RagPdfArtwork />
          <div className="framebreak__preview-copy">
            <div><p className="framebreak__preview-kicker">PROJECT / DESIGN-ONLY SAMPLE</p><h2 id="rag-preview-title">RAG-PDF</h2></div>
            <p>{designOnlyNote}</p>
          </div>
        </section>

        <div className="framebreak__bottomline">
          <span>01 <i>—</i> 01</span>
          <a
            ref={triggerRef}
            className="framebreak__trigger"
            href="#rag-pdf-detail"
            aria-controls="rag-preview-panel"
            aria-expanded={isOpen}
            onClick={togglePreview}
          >
            {isOpen ? 'Close the project frame' : 'Open the cut to inspect RAG-PDF'} <span aria-hidden="true">↗</span>
          </a>
          <span>SCROLL TO READ</span>
        </div>
      </section>

      <article id="rag-pdf-detail" className="framebreak__fallback" aria-labelledby="rag-fallback-title">
        <p className="framebreak__fallback-label">PROJECT INDEX <span>01 / 01</span></p>
        <div><h2 id="rag-fallback-title">RAG-PDF</h2><p>{designOnlyNote}</p></div>
        <p className="framebreak__fallback-art">Original poster artwork<br />for visual review only.</p>
      </article>
    </div>
  );
}
