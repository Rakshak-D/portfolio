import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { designOnlyNote, identity, projects } from '../data/portfolio';
import { PosterArtwork } from './PosterArtwork';
import '../styles/bridge.css';

type ProjectId = (typeof projects)[number]['id'];
type ViewState = 'identity' | 'field' | 'focus';
type ActivePan = { pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean };

export default function BridgeExperience() {
  const [view, setView] = useState<ViewState>('identity');
  const [selectedId, setSelectedId] = useState<ProjectId | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const apertureRef = useRef<HTMLAnchorElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const activeTriggerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const returnStateRef = useRef<ViewState>('field');
  const panRef = useRef<ActivePan | null>(null);
  const suppressClickRef = useRef(false);

  const selectedProject = projects.find((project) => project.id === selectedId);

  useEffect(() => {
    document.documentElement.dataset.bridgeHydrated = 'true';
  }, []);

  useEffect(() => {
    if (view === 'identity') return;
    if (view === 'field') {
      const target = restoreFocusRef.current;
      restoreFocusRef.current = null;
      (target ?? fieldRef.current)?.focus({ preventScroll: true });
      return;
    }
    previewRef.current?.focus({ preventScroll: true });
  }, [view]);

  useEffect(() => {
    if (view !== 'identity' || !restoreFocusRef.current) return;
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    target.focus({ preventScroll: true });
  }, [view]);

  useEffect(() => {
    if (view === 'identity') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (view === 'focus') {
        restoreFocusRef.current = activeTriggerRef.current;
        setView(returnStateRef.current);
        return;
      }
      restoreFocusRef.current = apertureRef.current;
      setView('identity');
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
        x: Math.max(-110, Math.min(110, active.originX + dx)),
        y: Math.max(-55, Math.min(55, active.originY + dy)),
      });
    };
    const handleEnd = (event: globalThis.PointerEvent) => {
      const active = panRef.current;
      if (!active || event.pointerId !== active.pointerId) return;
      if (active.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => { suppressClickRef.current = false; }, 0);
      }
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

  const startPan = (event: PointerEvent<HTMLDivElement>) => {
    if (view !== 'field' || event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 761px) and (pointer: fine)').matches) return;
    if ((event.target as HTMLElement).closest('.bridge__poster')) return;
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
    restoreFocusRef.current = null;
    setView('field');
  };

  const selectProject = (event: MouseEvent<HTMLAnchorElement>, projectId: ProjectId) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    activeTriggerRef.current = event.currentTarget;
    returnStateRef.current = view === 'identity' ? 'identity' : 'field';
    restoreFocusRef.current = null;
    setSelectedId(projectId);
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
    <div className="bridge-proof">
      <div className="proof-caption bridge__caption">
        <span>FRAME / ATLAS STUDY</span>
        <span>INTEGRATION PROOF · NOT APPROVED</span>
      </div>

      <div className="bridge__layout" data-state={view}>
        <section className={`bridge__scene${isPanning ? ' is-panning' : ''}`} aria-label="Identity and project field" onPointerDown={startPan}>
          <div className="bridge__identity" aria-hidden={view !== 'identity'} inert={view !== 'identity'}>
            <h1 className="bridge__wordmark"><span>RAKSHAK</span><span className="bridge__wordmark-d">D</span></h1>
            <p className="bridge__descriptor">{identity.descriptor}</p>
            <p className="bridge__instruction">The RAG-PDF cut releases the poster field.</p>
          </div>

          <div
            className="bridge__field"
            id="bridge-field"
            ref={fieldRef}
            role="region"
            aria-label={view === 'identity' ? 'RAG-PDF project aperture' : 'Spatial project field'}
            tabIndex={-1}
          >
            <div className="bridge__field-label" aria-hidden={view === 'identity'}>
              <span>Project field</span>
              <span className="bridge__pan-hint bridge__pan-hint--desktop">Drag open space to explore · select a poster to focus it</span>
              <span className="bridge__pan-hint bridge__pan-hint--touch">Tap a poster or title to focus it</span>
            </div>
            <div className="bridge__poster-field" style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0)` }}>
              {projects.map((project) => {
                const isAperture = project.id === 'rag-pdf';
                const isSelected = project.id === selectedId;
                return (
                  <a
                    key={project.id}
                    ref={isAperture ? apertureRef : undefined}
                    className={`bridge__poster bridge__poster--${project.id}`}
                    href={isAperture && view === 'identity' ? '#bridge-project-index' : `#bridge-static-project-${project.id}`}
                    aria-label={isAperture && view === 'identity' ? 'Open the spatial project field through the RAG-PDF aperture' : `Focus ${project.title} poster, design-only sample`}
                    aria-current={isSelected ? 'true' : undefined}
                    aria-hidden={view === 'identity' && !isAperture}
                    tabIndex={view === 'identity' && !isAperture ? -1 : 0}
                    data-selected={isSelected}
                    data-project={project.id}
                    onClick={isAperture && view === 'identity' ? enterField : (event) => selectProject(event, project.id)}
                  >
                    <PosterArtwork project={project} />
                    <span className="bridge__poster-label">{project.title}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="bridge__rail">
          <nav className="bridge__index" id="bridge-project-index" aria-label="Project index">
            <h2>Project index</h2>
            <ol>
              {projects.map((project) => (
                <li key={project.id}>
                  <a
                    href={`#bridge-static-project-${project.id}`}
                    aria-current={selectedId === project.id ? 'true' : undefined}
                    onClick={(event) => selectProject(event, project.id)}
                  >{project.title}<span aria-hidden="true">↗</span></a>
                </li>
              ))}
            </ol>
          </nav>

          {view === 'identity' ? (
            <p className="bridge__rail-note">Select the exposed poster to release these titles into the field. Project facts remain unverified.</p>
          ) : view === 'field' ? (
            <div className="bridge__rail-note bridge__field-note">
              <p>Choose a poster or an index title to focus its artwork. Drag only open space on desktop.</p>
              <button type="button" onClick={returnToIdentity}>Back to identity</button>
            </div>
          ) : null}
        </aside>

        {view === 'focus' && selectedProject && (
          <section
            ref={previewRef}
            className="bridge__preview"
            role="region"
            aria-labelledby="bridge-preview-title"
            tabIndex={-1}
          >
            <div className="bridge__preview-art" aria-hidden="true"><PosterArtwork project={selectedProject} /></div>
            <div className="bridge__preview-copy">
              <p>Selected poster</p>
              <h2 id="bridge-preview-title">{selectedProject.title}</h2>
              <p className="bridge__design-note">{designOnlyNote}</p>
            </div>
            <button type="button" onClick={returnFromFocus}>Back to {returnStateRef.current === 'identity' ? 'identity' : 'field'}</button>
          </section>
        )}
      </div>

      <section className="bridge__fallback" aria-label="Project titles and navigation">
        <p>{designOnlyNote}</p>
        <nav aria-label="Project index without JavaScript">
          <ol>
            {projects.map((project) => <li key={project.id}><a href={`#bridge-static-project-${project.id}`}>{project.title}</a></li>)}
          </ol>
        </nav>
        {projects.map((project) => (
          <article id={`bridge-static-project-${project.id}`} key={project.id}>
            <h2>{project.title}</h2>
            <p>{designOnlyNote}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
