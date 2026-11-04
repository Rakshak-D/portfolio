import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { designOnlyNote, identity, projects } from '../data/portfolio';
import { PosterArtwork } from './PosterArtwork';
import '../styles/atlas.css';

type ProjectId = (typeof projects)[number]['id'];
type ActivePan = { pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean };

export default function AtlasExperience() {
  const [selectedId, setSelectedId] = useState<ProjectId | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panRef = useRef<ActivePan | null>(null);
  const suppressClickRef = useRef(false);
  const activeTriggerRef = useRef<HTMLAnchorElement | null>(null);
  const previewRef = useRef<HTMLElement>(null);

  const selectedProject = projects.find((project) => project.id === selectedId);

  useEffect(() => {
    document.documentElement.dataset.atlasHydrated = 'true';
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    previewRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setSelectedId(null);
      window.requestAnimationFrame(() => activeTriggerRef.current?.focus());
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProject]);

  useEffect(() => {
    if (!isPanning) return;
    const handleMove = (event: globalThis.PointerEvent) => {
      const active = panRef.current;
      if (!active || event.pointerId !== active.pointerId) return;
      const dx = event.clientX - active.startX;
      const dy = event.clientY - active.startY;
      if (Math.hypot(dx, dy) > 4) active.moved = true;
      if (!active.moved) return;
      const x = Math.max(-145, Math.min(145, active.originX + dx));
      const y = Math.max(-80, Math.min(80, active.originY + dy));
      setPan({ x, y });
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
    if (event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 761px) and (pointer: fine)').matches) return;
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

  const selectProject = (event: MouseEvent<HTMLAnchorElement>, projectId: ProjectId) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    activeTriggerRef.current = event.currentTarget;
    setSelectedId(projectId);
  };

  const closePreview = () => {
    setSelectedId(null);
    window.requestAnimationFrame(() => activeTriggerRef.current?.focus());
  };

  return (
    <div className="atlas-proof">
      <div className="proof-caption proof-caption--atlas">
        <span><b>02</b> KINETIC ATLAS</span>
        <span>SPATIAL INDEX <i>·</i> INTERNAL CONCEPT</span>
      </div>

      <div className="atlas__intro">
        <div><p className="atlas__eyebrow">{identity.name} <span>/</span> PROJECT EXPLORATION</p><h1>Work, <em>in orbit.</em></h1></div>
        <p className="atlas__intro-note"><span>{identity.descriptor}.</span> Select a poster to focus a project preview. Titles only; project evidence remains unverified.</p>
      </div>

      <div className="atlas__layout">
        <div
          className={`atlas__field${selectedProject ? ' has-selection' : ''}${isPanning ? ' is-panning' : ''}`}
          role="region"
          aria-label="Spatial project poster field"
          onPointerDown={startPan}
        >
          <div className="atlas__field-label"><span>FIELD / 03</span><span className="atlas__hint atlas__hint--desktop">Hold and drag to pan</span><span className="atlas__hint atlas__hint--touch">Tap a poster or use the index</span></div>
          <div className="atlas__poster-field" style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0)` }}>
            {projects.map((project, index) => {
              const isSelected = project.id === selectedId;
              return (
                <a
                  key={project.id}
                  className={`atlas__poster atlas__poster--${project.id}`}
                  href={`#project-${project.id}`}
                  aria-label={`Select ${project.title} poster, design-only sample`}
                  aria-current={isSelected ? 'true' : undefined}
                  data-selected={isSelected}
                  onClick={(event) => selectProject(event, project.id)}
                >
                  <PosterArtwork project={project} />
                  <span className="atlas__poster-label"><span>{String(index + 1).padStart(2, '0')} / {project.title}</span><span>DESIGN ONLY</span></span>
                </a>
              );
            })}
          </div>
          <span className="atlas__field-coordinates" aria-hidden="true">X / Y <i>—</i> OPEN FIELD</span>
        </div>

        <aside className="atlas__rail">
          <nav className="atlas__index" aria-label="Project index">
            <p className="atlas__index-heading">PROJECT INDEX <span>03</span></p>
            <ol>
              {projects.map((project, index) => (
                <li key={project.id}>
                  <a
                    href={`#project-${project.id}`}
                    aria-current={selectedId === project.id ? 'true' : undefined}
                    onClick={(event) => selectProject(event, project.id)}
                  >
                    <span>{String(index + 1).padStart(2, '0')}</span><strong>{project.title}</strong><span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ol>
            <p className="atlas__index-note">Design-only sample titles.<br />Details and evidence unverified.</p>
          </nav>

          <section
            ref={previewRef}
            className="atlas__preview"
            role="region"
            aria-labelledby="atlas-preview-title"
            aria-hidden={!selectedProject}
            tabIndex={-1}
          >
            {selectedProject ? (
              <>
                <div className="atlas__preview-top"><span>FOCUSED PREVIEW</span><button type="button" onClick={closePreview} aria-label={`Close ${selectedProject.title} preview`}>Close <span aria-hidden="true">×</span></button></div>
                <h2 id="atlas-preview-title">{selectedProject.title}</h2>
                <p>{designOnlyNote}</p>
              </>
            ) : (
              <>
                <div className="atlas__preview-top"><span>FOCUSED PREVIEW</span></div>
                <p className="atlas__preview-empty">Choose a poster or index entry to focus its artwork.</p>
              </>
            )}
          </section>
        </aside>
      </div>

      <section className="atlas__fallback-index" aria-label="Project descriptions for no-script reading">
        {projects.map((project, index) => (
          <article id={`project-${project.id}`} key={project.id}>
            <p>PROJECT / {String(index + 1).padStart(2, '0')}</p>
            <h2>{project.title}</h2>
            <p>{designOnlyNote}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
