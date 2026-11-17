import { useEffect, useLayoutEffect, useRef, useState, type AnimationEvent as ReactAnimationEvent, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { featuredCaseStudyCount, homepageContent, homepageProjects, secondaryProjects } from '../data/homepage';
import { prefersReducedMotion, subscribeMotionPreference } from '../lib/motion-preference';
import ProjectPosterArtwork from './ProjectPosterArtwork';

type View = 'identity' | 'work' | 'project';
type Project = (typeof homepageProjects)[number];
type ProjectId = Project['id'];

const useFocusLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type ExplorationGesture = {
  target: HTMLAnchorElement;
  scene: HTMLElement;
  pointerId: number;
  startX: number;
  startY: number;
  startOffsetX: number;
  startOffsetY: number;
  startRect: DOMRect;
  moved: boolean;
  cancelled: boolean;
};

function ProjectCopy({ project, summaryId }: { project: Project; summaryId?: string }) {
  return (
    <div className="portfolio__project-copy">
      <p className="portfolio__reading-label">Project notes</p>
      <p className="portfolio__project-summary" id={summaryId}>{project.summary}</p>
      <ul className="portfolio__project-details">
        {project.details.map((detail) => <li key={detail}>{detail}</li>)}
      </ul>
      <div className="portfolio__project-actions">
        {project.caseStudyUrl && (
          <a className="portfolio__case-study-link" href={project.caseStudyUrl}>
            View case study <span aria-hidden="true">↗</span>
          </a>
        )}
      </div>
    </div>
  );
}

export default function PortfolioHome() {
  const [view, setView] = useState<View>('identity');
  const [handoffActive, setHandoffActive] = useState(false);
  const [aboutEntered, setAboutEntered] = useState(false);
  const [selectedId, setSelectedId] = useState<ProjectId>('rag-pdf');
  const apertureRef = useRef<HTMLAnchorElement>(null);
  const aboutRef = useRef<HTMLElement>(null);
  const selectedIndexRef = useRef<HTMLAnchorElement>(null);
  const focusRef = useRef<HTMLElement>(null);
  const activeTriggerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const focusGenerationRef = useRef(0);
  const restoreProjectFocusAfterLayoutRef = useRef(false);
  const returnStateRef = useRef<View>('work');
  const explorationRef = useRef<ExplorationGesture | null>(null);
  const suppressClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const selectedProject = homepageProjects.find((project) => project.id === selectedId) ?? homepageProjects[0];

  useEffect(() => {
    document.documentElement.dataset.portfolioHydrated = 'true';
  }, []);

  useEffect(() => {
    const about = aboutRef.current;
    if (!about || typeof IntersectionObserver === 'undefined') return;

    const entryInset = Math.round(window.innerHeight * 0.18);
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setAboutEntered(true);
      observer.disconnect();
    }, { rootMargin: `0px 0px -${entryInset}px 0px`, threshold: 0 });

    observer.observe(about);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return subscribeMotionPreference(({ mode }) => {
      if (mode === 'still') setHandoffActive(false);
    });
  }, []);

  useEffect(() => {
    const requestedProjectId = new URLSearchParams(window.location.search).get('project');
    if (requestedProjectId === 'sentinel') {
      window.location.replace('/work/sentinel');
      return;
    }
    const requestedProject = homepageProjects.find((project) => project.id === requestedProjectId);

    if (requestedProject) {
      restoreProjectFocusAfterLayoutRef.current = true;
      setSelectedId(requestedProject.id);
      setView('work');
      return;
    }

    if (window.location.hash === '#work' || window.location.hash === '#work-index') setView('work');
  }, []);

  useEffect(() => {
    const synchronizeViewFromHistory = () => {
      const hash = window.location.hash;
      if (hash === '#work' || hash === '#work-index') {
        setHandoffActive(false);
        setView('work');
      } else if (!hash || hash === '#home') {
        setHandoffActive(false);
        setView('identity');
      }
    };

    window.addEventListener('popstate', synchronizeViewFromHistory);
    window.addEventListener('hashchange', synchronizeViewFromHistory);
    return () => {
      window.removeEventListener('popstate', synchronizeViewFromHistory);
      window.removeEventListener('hashchange', synchronizeViewFromHistory);
    };
  }, []);

  useFocusLayoutEffect(() => {
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (view === 'project') {
      const focusRegion = focusRef.current;
      if (window.matchMedia('(max-width: 700px)').matches) {
        focusRegion?.focus({ preventScroll: true });
        focusRegion?.closest('.portfolio__scene')?.scrollIntoView({ block: 'start', behavior: 'instant' });
      } else {
        focusRegion?.focus();
      }
    } else if (target) {
      focusGenerationRef.current += 1;
      if (target.isConnected) {
        const targetBounds = target.getBoundingClientRect();
        const header = document.querySelector<HTMLElement>('.portfolio__header');
        const alreadyVisible = Boolean(
          header?.contains(target)
          || (
            targetBounds.width > 0
            && targetBounds.height > 0
            && targetBounds.left >= 0
            && targetBounds.right <= window.innerWidth
            && targetBounds.top >= (header?.getBoundingClientRect().bottom ?? 0)
            && targetBounds.bottom <= window.innerHeight
          )
        );
        if (!alreadyVisible) {
          target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
        target.focus({ preventScroll: true });
      }
    } else if (view === 'work') {
      if (restoreProjectFocusAfterLayoutRef.current) {
        const focusGeneration = ++focusGenerationRef.current;
        const focusBeforeDeferredRestore = document.activeElement;
        const frame = window.requestAnimationFrame(() => {
          if (focusGenerationRef.current !== focusGeneration) return;
          restoreProjectFocusAfterLayoutRef.current = false;
          if (document.activeElement !== focusBeforeDeferredRestore) return;
          selectedIndexRef.current?.focus({ preventScroll: true });
        });
        return () => {
          window.cancelAnimationFrame(frame);
          if (focusGenerationRef.current === focusGeneration) focusGenerationRef.current += 1;
        };
      }
      selectedIndexRef.current?.focus();
    }
  }, [selectedId, view]);

  useEffect(() => {
    if (view === 'identity') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      restoreProjectFocusAfterLayoutRef.current = false;
      focusGenerationRef.current += 1;
      if (view === 'project') {
        restoreFocusRef.current = activeTriggerRef.current;
        setView(returnStateRef.current);
      } else {
        restoreFocusRef.current = apertureRef.current;
        setHandoffActive(false);
        setView('identity');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view]);

  useEffect(() => {
    if (view === 'work' || !explorationRef.current) return;
    const gesture = explorationRef.current;
    gesture.cancelled = true;
    gesture.target.dataset.exploring = 'false';
  }, [view]);

  useEffect(() => () => {
    if (suppressClickTimerRef.current !== null) window.clearTimeout(suppressClickTimerRef.current);
  }, []);

  const startExploration = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (view !== 'work' || event.button !== 0) return;
    const scene = event.currentTarget.closest<HTMLElement>('.portfolio__scene');
    if (!scene) return;

    const target = event.currentTarget;
    const readOffset = (property: string) => Number.parseFloat(target.style.getPropertyValue(property)) || 0;
    explorationRef.current = {
      target,
      scene,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startOffsetX: readOffset('--poster-offset-x'),
      startOffsetY: readOffset('--poster-offset-y'),
      startRect: target.getBoundingClientRect(),
      moved: false,
      cancelled: false,
    };

    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      explorationRef.current = null;
    }
  };

  const moveExploration = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    const gesture = explorationRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.cancelled || view !== 'work') return;

    const pointerDeltaX = event.clientX - gesture.startX;
    const pointerDeltaY = event.clientY - gesture.startY;
    if (!gesture.moved && Math.hypot(pointerDeltaX, pointerDeltaY) < 6) return;

    gesture.moved = true;
    gesture.target.dataset.exploring = 'true';
    event.preventDefault();

    const sceneBounds = gesture.scene.getBoundingClientRect();
    const margin = 18;
    const deltaX = Math.max(
      sceneBounds.left + margin - gesture.startRect.left,
      Math.min(pointerDeltaX, sceneBounds.right - margin - gesture.startRect.right),
    );
    const deltaY = Math.max(
      sceneBounds.top + margin - gesture.startRect.top,
      Math.min(pointerDeltaY, sceneBounds.bottom - margin - gesture.startRect.bottom),
    );
    gesture.target.style.setProperty('--poster-offset-x', `${gesture.startOffsetX + deltaX}px`);
    gesture.target.style.setProperty('--poster-offset-y', `${gesture.startOffsetY + deltaY}px`);
  };

  const finishExploration = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    const gesture = explorationRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (event.type === 'pointercancel' || event.type === 'lostpointercapture') gesture.cancelled = true;
    explorationRef.current = null;
    gesture.target.dataset.exploring = 'false';
    if (gesture.moved || gesture.cancelled) {
      suppressClickRef.current = true;
      if (suppressClickTimerRef.current !== null) window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
        suppressClickTimerRef.current = null;
      }, 0);
    }
    if (gesture.target.hasPointerCapture(event.pointerId)) {
      gesture.target.releasePointerCapture(event.pointerId);
    }
  };

  const enterWork = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    restoreProjectFocusAfterLayoutRef.current = false;
    focusGenerationRef.current += 1;
    activeTriggerRef.current = event.currentTarget;
    restoreFocusRef.current = event.currentTarget;
    setHandoffActive(!prefersReducedMotion());
    setView('work');
  };

  const showWorkFromNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    restoreProjectFocusAfterLayoutRef.current = false;
    focusGenerationRef.current += 1;
    restoreFocusRef.current = event.currentTarget;
    if (window.location.hash !== '#work-index') window.history.pushState(null, '', '#work-index');
    setHandoffActive(view === 'identity' && !prefersReducedMotion());
    setView('work');
    window.requestAnimationFrame(() => document.querySelector<HTMLElement>('.portfolio__scene')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  };

  const showIdentityFromNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    restoreProjectFocusAfterLayoutRef.current = false;
    focusGenerationRef.current += 1;
    restoreFocusRef.current = event.currentTarget;
    setHandoffActive(false);
    setView('identity');
  };

  const selectProject = (event: MouseEvent<HTMLAnchorElement>, project: Project) => {
    event.preventDefault();
    restoreProjectFocusAfterLayoutRef.current = false;
    focusGenerationRef.current += 1;
    activeTriggerRef.current = event.currentTarget;
    returnStateRef.current = view === 'identity' ? 'identity' : 'work';
    restoreFocusRef.current = null;
    setHandoffActive(false);
    setSelectedId(project.id);
    setView('project');
  };

  const returnFromProject = () => {
    focusGenerationRef.current += 1;
    restoreFocusRef.current = activeTriggerRef.current;
    setHandoffActive(false);
    setView(returnStateRef.current);
  };

  const returnToIdentity = () => {
    restoreProjectFocusAfterLayoutRef.current = false;
    focusGenerationRef.current += 1;
    restoreFocusRef.current = apertureRef.current;
    setHandoffActive(false);
    setView('identity');
  };

  const finishHandoff = (event: ReactAnimationEvent<SVGSVGElement>) => {
    if (event.animationName === 'framebreak-handoff-cut') setHandoffActive(false);
  };

  return (
    <div className="portfolio-home" data-handoff={handoffActive ? 'active' : undefined}>
      <a className="portfolio__skip" href="#main">Skip to content</a>

      <header className="portfolio__header">
        <a className="portfolio__mark" href="#home" aria-label="RD — Rakshak D home">RD</a>
        <nav className="portfolio__navigation" aria-label="Main navigation">
          <a href="#home" onClick={showIdentityFromNavigation}>Home</a>
          <a href="#work-index" onClick={showWorkFromNavigation}>Work</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main id="main" className="portfolio__main" tabIndex={-1}>
        <section
          className="portfolio__scene"
          id="work"
          data-state={view}
          aria-labelledby={view === 'identity' ? 'home-name' : undefined}
          aria-label={view === 'identity' ? undefined : view === 'work' ? 'Work preview' : `${selectedProject.title} project view`}
        >
          {handoffActive && view === 'work' && (
            <svg
              className="portfolio__framebreak-cut"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
              onAnimationEnd={finishHandoff}
            >
              <path className="portfolio__framebreak-cut-desktop" pathLength="1" d="M 21.5 8.2 C 22.8 8.4 24.2 9.2 25.8 10.8" />
              <path className="portfolio__framebreak-cut-tablet" pathLength="1" d="M 24.2 5.8 C 26.3 7.3 28.6 10.3 30.5 13.4" />
              <path className="portfolio__framebreak-cut-mobile" pathLength="1" d="M 38 4.5 C 56 1.5 66 7 53.3 27" />
              <path className="portfolio__framebreak-cut-narrow" pathLength="1" d="M 40.5 4.2 C 70 1 82 8 53.2 26" />
            </svg>
          )}
          <div className="portfolio__identity" id="home">
            <h1 className="portfolio__name" id="home-name" aria-label={homepageContent.name}>
              <span>Rakshak</span><span className="portfolio__initial">D</span>
            </h1>
            <div className="portfolio__identity-copy">
              <p className="portfolio__descriptor">{homepageContent.professionalDesignation}</p>
              <p className="portfolio__identity-statement">{homepageContent.heroIntroduction}</p>
            </div>
          </div>

          <div className="portfolio__art-field" role="region" aria-label="Project artwork field">
            {homepageProjects.map((project) => {
              const isAperture = project.artwork === 'rag-pdf';
              const isCurrent = selectedId === project.id;
              const visible = view === 'work' || (view === 'identity' && isAperture) || (view === 'project' && isCurrent);
              const tabIndex = view === 'work' || (view === 'identity' && isAperture) ? 0 : -1;

              return (
                <a
                  key={project.id}
                  ref={isAperture ? apertureRef : undefined}
                  className={`portfolio__poster portfolio__poster--${project.id}`}
                  href={`#project-${project.id}`}
                  aria-label={view === 'identity' && isAperture
                    ? 'Explore Work through RAG-PDF artwork'
                    : view === 'project' && isCurrent
                      ? `Selected ${project.title} poster artwork`
                      : `Open ${project.title} project introduction`}
                  aria-current={isCurrent ? 'true' : undefined}
                  aria-hidden={!visible}
                  aria-disabled={view === 'project' && isCurrent ? 'true' : undefined}
                  tabIndex={tabIndex}
                  data-current={isCurrent}
                  draggable={false}
                  onPointerDown={startExploration}
                  onPointerMove={moveExploration}
                  onPointerUp={finishExploration}
                  onPointerCancel={finishExploration}
                  onLostPointerCapture={finishExploration}
                  onDragStart={(event) => event.preventDefault()}
                  onClick={(event) => {
                    if (suppressClickRef.current) {
                      event.preventDefault();
                      suppressClickRef.current = false;
                      if (suppressClickTimerRef.current !== null) {
                        window.clearTimeout(suppressClickTimerRef.current);
                        suppressClickTimerRef.current = null;
                      }
                      return;
                    }
                    if (view === 'identity' && isAperture) enterWork(event);
                    else if (view !== 'project') selectProject(event, project);
                    else event.preventDefault();
                  }}
                >
                  <span className="portfolio__poster-art" aria-hidden="true">
                    <ProjectPosterArtwork artwork={project.artwork} />
                  </span>
                  {view === 'identity' && isAperture && (
                    <span className="portfolio__aperture-cue">Explore Work <span aria-hidden="true">↗</span></span>
                  )}
                </a>
              );
            })}
          </div>

          {view === 'work' && (
            <>
              <p className="portfolio__explore-hint">Move a poster to uncover the layers.</p>
              <button className="portfolio__return-identity" type="button" onClick={returnToIdentity}>← Identity</button>
            </>
          )}

          {view === 'project' && (
            <section className="portfolio__focus" ref={focusRef} role="region" aria-labelledby="portfolio-focus-title" tabIndex={-1}>
              <div className="portfolio__focus-band">
                <h2 id="portfolio-focus-title">{selectedProject.title}</h2>
                <button type="button" onClick={returnFromProject}>← Back to Work</button>
              </div>
            </section>
          )}

          <p className="visually-hidden" aria-live="polite">
            {view === 'work' ? 'Work preview open.' : view === 'project' ? `${selectedProject.title} selected. ${selectedProject.summary}` : ''}
          </p>
        </section>

        {view === 'project' && (
          <section
            className="portfolio__project-introduction"
            role="region"
            aria-label={`${selectedProject.title} project introduction`}
            aria-describedby={`portfolio-project-summary-${selectedProject.id}`}
          >
            <ProjectCopy project={selectedProject} summaryId={`portfolio-project-summary-${selectedProject.id}`} />
          </section>
        )}

        <section className="portfolio__work-index" id="work-index" aria-labelledby="work-heading">
          <h2 id="work-heading">Work</h2>
          <nav aria-label="Project selection">
            <ol>
              {homepageProjects.map((project, index) => (
                <li key={project.id}>
                  <a
                    href={`#project-${project.id}`}
                    ref={selectedId === project.id ? selectedIndexRef : undefined}
                    aria-current={selectedId === project.id ? 'true' : undefined}
                    onClick={(event) => selectProject(event, project)}
                  >
                    <span className="portfolio__index-number">0{index + 1}</span>
                    <span>{project.title}</span>
                    <span className="portfolio__index-arrow" aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </section>

        <section className="portfolio__secondary-work" id="secondary-work" aria-labelledby="secondary-work-heading">
          <header className="portfolio__secondary-work-intro">
            <p className="portfolio__section-label">Beyond the featured field</p>
            <h2 id="secondary-work-heading">Other engineering work</h2>
          </header>
          <div className="portfolio__secondary-work-list">
            {secondaryProjects.map((project) => (
              <article key={project.id} id={`secondary-project-${project.id}`}>
                <div>
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                </div>
                <nav aria-label={`${project.title} links`}>
                  {project.caseStudyUrl && <a href={project.caseStudyUrl}>Read the {project.title} case study</a>}
                  <a href={project.sourceUrl} target="_blank" rel="noopener noreferrer">Open source repository</a>
                </nav>
              </article>
            ))}
          </div>
        </section>

        <section
          className="portfolio__about"
          id="about"
          ref={aboutRef}
          data-about-entered={aboutEntered ? 'true' : undefined}
          aria-labelledby="about-heading"
        >
          <header className="portfolio__about-intro">
            <p className="portfolio__section-label">About</p>
            <h2 id="about-heading">About</h2>
            <p className="portfolio__about-name">{homepageContent.name}</p>
            <p className="portfolio__about-descriptor">{homepageContent.professionalDesignation}</p>
          </header>

          <div className="portfolio__about-body">
            <section className="portfolio__about-interests" aria-labelledby="about-interests-heading">
              <p className="portfolio__section-label">Study & interests</p>
              <h3 id="about-interests-heading">Questions I return to</h3>
              <p>{homepageContent.education}</p>
              <p>{homepageContent.careerInterests}</p>
              <p>{homepageContent.workPreference}</p>
            </section>

            <section className="portfolio__about-work" aria-labelledby="about-work-heading">
              <div className="portfolio__about-work-intro">
                <p className="portfolio__section-label">Engineering work</p>
                <h3 id="about-work-heading">{featuredCaseStudyCount} featured case studies, grounded in repository evidence.</h3>
              </div>
              <nav aria-label="Engineering case studies">
                <ol>
                  {homepageProjects.map((project) => project.caseStudyUrl && (
                    <li key={project.id}>
                      <a href={project.caseStudyUrl}>
                        <span>{project.title}</span>
                        <span className="portfolio__about-link-action">Read case study <span aria-hidden="true">↗</span></span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </section>
          </div>
        </section>

        <section className="portfolio__contact" id="contact" aria-labelledby="contact-heading">
          <div className="portfolio__contact-intro">
            <p className="portfolio__section-label">Contact</p>
            <h2 id="contact-heading">Contact</h2>
            <p>Email is the most direct way to reach me.</p>
          </div>
          <nav className="portfolio__contact-links" aria-label="Professional contact links">
            <a className="portfolio__contact-link portfolio__contact-link--email" href={homepageContent.emailUrl}>
              <span className="portfolio__contact-kind">Email</span>
              <strong className="portfolio__contact-destination">{homepageContent.emailAddress}</strong>
              <span className="portfolio__contact-action">Send an email <span aria-hidden="true">↗</span></span>
            </a>
            <a className="portfolio__contact-link" href={homepageContent.linkedinUrl} target="_blank" rel="noopener noreferrer">
              <span className="portfolio__contact-kind">LinkedIn</span>
              <strong className="portfolio__contact-destination">linkedin.com/in/rakshak-d</strong>
              <span className="portfolio__contact-action">Open profile <span aria-hidden="true">↗</span></span>
            </a>
            <a className="portfolio__contact-link" href={homepageContent.githubUrl} target="_blank" rel="noopener noreferrer">
              <span className="portfolio__contact-kind">GitHub</span>
              <strong className="portfolio__contact-destination">github.com/Rakshak-D</strong>
              <span className="portfolio__contact-action">Open profile <span aria-hidden="true">↗</span></span>
            </a>
          </nav>
        </section>
      </main>

      <footer className="portfolio__footer">
        <span>Rakshak D</span>
        <a href="#home">Back to top ↑</a>
      </footer>
    </div>
  );
}
