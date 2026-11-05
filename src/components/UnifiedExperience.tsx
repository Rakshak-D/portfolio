import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { designOnlyNote, identity, projects } from '../data/portfolio';
import UnifiedPosterArtwork from './UnifiedPosterArtwork';

type Project = (typeof projects)[number];
type ProjectId = Project['id'];
type ViewState = 'identity' | 'field' | 'focus';
type ActivePan = { pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean };

export default function UnifiedExperience() {
  const [view, setView] = useState<ViewState>('identity');
  const [selectedId, setSelectedId] = useState<ProjectId>('rag-pdf');
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const apertureRef = useRef<HTMLAnchorElement>(null);
  const firstPosterRef = useRef<HTMLAnchorElement>(null);
  const focusRef = useRef<HTMLElement>(null);
  const activeTriggerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const returnStateRef = useRef<ViewState>('field');
  const panRef = useRef<ActivePan | null>(null);
  const selectedProject = projects.find((project) => project.id === selectedId) ?? projects[0];

  useEffect(() => {
    document.documentElement.dataset.unifiedHydrated = 'true';
  }, []);

  useEffect(() => {
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (view === 'identity') {
      target?.focus({ preventScroll: true });
    } else if (view === 'field') {
      (target ?? firstPosterRef.current)?.focus({ preventScroll: true });
    } else {
      focusRef.current?.focus({ preventScroll: true });
    }
  }, [view]);

  useEffect(() => {
    if (view === 'identity') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (view === 'focus') {
        restoreFocusRef.current = activeTriggerRef.current;
        setView(returnStateRef.current);
      } else {
        restoreFocusRef.current = apertureRef.current;
        setView('identity');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view]);

  useEffect(() => {
    if (!isPanning) return;
    const handleMove = (event: globalThis.PointerEvent) => {
      const active = panRef.current;
      if (!active || event.pointerId !== active.pointerId) return;
      const dx = event.clientX - active.startX;
      const dy = event.clientY - active.startY;
      if (Math.hypot(dx, dy) > 4) active.moved = true;
      if (!active.moved) return;
      setPan({
        x: Math.max(-64, Math.min(64, active.originX + dx)),
        y: Math.max(-34, Math.min(34, active.originY + dy)),
      });
    };
    const handleEnd = (event: globalThis.PointerEvent) => {
      const active = panRef.current;
      if (!active || event.pointerId !== active.pointerId) return;
      panRef.current = null;
      setIsPanning(false);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [isPanning]);

  const startPan = (event: PointerEvent<HTMLElement>) => {
    if (view !== 'field' || event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 761px) and (pointer: fine)').matches) return;
    if ((event.target as HTMLElement).closest('.unified__poster')) return;
    panRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
    setIsPanning(true);
  };

  const enterField = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    activeTriggerRef.current = event.currentTarget;
    restoreFocusRef.current = event.currentTarget;
    setView('field');
  };

  const focusProject = (event: MouseEvent<HTMLAnchorElement>, project: Project) => {
    event.preventDefault();
    activeTriggerRef.current = event.currentTarget;
    returnStateRef.current = view === 'identity' ? 'identity' : 'field';
    restoreFocusRef.current = null;
    setSelectedId(project.id);
    setView('focus');
  };

  const returnFromFocus = () => {
    restoreFocusRef.current = activeTriggerRef.current;
    setView(returnStateRef.current);
  };

  const returnToIdentity = () => {
    restoreFocusRef.current = apertureRef.current;
    setView('identity');
  };

  return (
    <div className="unified-page">
      <a className="unified__skip" href="#unified-main">Skip to content</a>
      <header className="unified__header">
        <a className="unified__brand" href="/" aria-label="Rakshak D — return to portfolio review">RD</a>
        <a className="unified__index-link" href="#unified-index">Project index <span aria-hidden="true">↘</span></a>
      </header>

      <main id="unified-main" className="unified__main">
        <section
          className={`unified__stage${isPanning ? ' is-panning' : ''}`}
          data-state={view}
          aria-label={view === 'identity' ? 'Rakshak D identity and project discovery' : view === 'field' ? 'Spatial project collection' : `${selectedProject.title} project framing`}
          onPointerDown={startPan}
        >
          <div className="unified__identity">
            <h1 className="unified__name" aria-label={identity.name}>
              <span className="unified__name-word">Rakshak</span>
              <span className="unified__name-initial">D</span>
            </h1>
            <p className="unified__descriptor" aria-label={identity.descriptor}>Final-year B.E. <em>AI/ML student</em></p>
          </div>

          <div className="unified__field" role="region" aria-label={view === 'identity' ? 'RAG-PDF project aperture' : 'Project artwork field'}>
            <div className="unified__poster-plane" style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0)` }}>
              {projects.map((project) => {
                const isAperture = project.id === 'rag-pdf';
                const isCurrent = selectedId === project.id;
                return (
                  <a
                    key={project.id}
                    ref={isAperture ? apertureRef : isCurrent ? firstPosterRef : undefined}
                    className={`unified__poster unified__poster--${project.id}`}
                    href={isAperture && view === 'identity' ? '#unified-index' : `#unified-static-${project.id}`}
                    aria-label={isAperture && view === 'identity' ? 'Open the project field through the RAG-PDF artwork aperture' : `Focus ${project.title}, a design-only project title study`}
                    aria-current={isCurrent ? 'true' : undefined}
                    aria-hidden={view === 'identity' ? !isAperture : view === 'focus' ? !isCurrent : false}
                    tabIndex={view === 'field' || (view === 'identity' && isAperture) || (view === 'focus' && isCurrent) ? 0 : -1}
                    data-current={isCurrent}
                    onClick={isAperture && view === 'identity' ? enterField : (event) => focusProject(event, project)}
                  >
                    <span className="unified__poster-art" aria-hidden="true"><UnifiedPosterArtwork project={project} /></span>
                    {isAperture && view === 'identity' && (
                      <span className="unified__aperture-cue">Explore <span aria-hidden="true">↗</span></span>
                    )}
                  </a>
                );
              })}
            </div>
          </div>

          {view !== 'identity' && view !== 'focus' && (
            <button className="unified__return unified__return--identity" type="button" onClick={returnToIdentity}>← Rakshak D</button>
          )}

          {view === 'focus' && selectedProject && (
            <section className="unified__focus-copy" ref={focusRef} role="region" aria-labelledby="unified-focus-title" tabIndex={-1}>
              <div className="unified__focus-title-band">
                <p className="unified__focus-kicker">Project study</p>
                <h2 id="unified-focus-title">{selectedProject.title}</h2>
              </div>
              <div className="unified__focus-meta">
                <p className="unified__design-note">{designOnlyNote}</p>
                <button className="unified__return" type="button" onClick={returnFromFocus}>← Back to collection</button>
              </div>
            </section>
          )}
        </section>

        <nav className="unified__index" id="unified-index" aria-label="Project index">
          <h2>Index</h2>
          <ol>
            {projects.map((project, index) => (
              <li key={project.id}>
                <a
                  href={`#unified-static-${project.id}`}
                  aria-current={selectedId === project.id ? 'true' : undefined}
                  onClick={(event) => focusProject(event, project)}
                >
                  <span className="unified__index-number">{String(index + 1).padStart(2, '0')}</span>
                  <span>{project.title}</span>
                  <span className="unified__index-arrow" aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </main>

      <section className="unified__static" aria-label="Project titles and no-JavaScript navigation">
        <p>{designOnlyNote}</p>
        <nav aria-label="Project index without JavaScript">
          <ol>{projects.map((project) => <li key={project.id}><a href={`#unified-static-${project.id}`}>{project.title}</a></li>)}</ol>
        </nav>
        {projects.map((project) => (
          <article key={project.id} id={`unified-static-${project.id}`}>
            <h2>{project.title}</h2>
            <p>{designOnlyNote}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
