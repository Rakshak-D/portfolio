/**
 * Build-time content only. Import publishedProjects in Astro frontmatter;
 * never import this catalogue in a browser script or copy it into public/.
 */

type ProjectIdentity = {
  slug: string;
  title: string;
  order: number;
  repository: `https://github.com/${string}/${string}`;
};

export type ProjectMedia = {
  type: 'image' | 'video';
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Required for video; a real still from the same recording. */
  poster?: string;
  provenance: {
    kind: 'application-screenshot' | 'application-recording' | 'verified-replay';
    capturedAt: string;
    sourceCommit: string;
    /** Identify sample data and distinguish recordings/replays from live use. */
    context: string;
  };
};

export type DraftProject = ProjectIdentity & {
  status: 'draft';
  lastInspectedCommit: string;
  reviewedAt: string;
  holdReason: string;
};

export type PublishedProject = ProjectIdentity & {
  status: 'published';
  exhibitLabel: string;
  summary: string;
  verifiedCommit: string;
  reviewedAt: string;
  media: readonly [ProjectMedia, ...ProjectMedia[]];
  liveUrl?: string;
};

export type Project = DraftProject | PublishedProject;

/** Draft records are authoring data; only the filtered export reaches pages. */
export const projectCatalog: readonly Project[] = [
  {
    status: 'draft',
    slug: 'rag-pdf',
    title: 'RAG-PDF',
    order: 10,
    repository: 'https://github.com/Rakshak-D/rag-pdf',
    lastInspectedCommit: 'd8efd8b7ece3afab261fb35090b5107e46710a53',
    reviewedAt: '2026-12-02',
    holdReason: 'Verify the intended new figure and multimodal version, then capture its actual behavior before publication.',
  },
  {
    status: 'draft',
    slug: 'seo-sensei',
    title: 'SEO-Sensei',
    order: 20,
    repository: 'https://github.com/Rakshak-D/SEO-Sensei',
    lastInspectedCommit: 'f3a024b83653f738fd55124d3c012e94b1605b57',
    reviewedAt: '2026-12-02',
    holdReason: 'Complete the planned improvements and release gates; quality PR #16 is still draft and unmerged.',
  },
  {
    status: 'draft',
    slug: 'dock',
    title: 'Dock',
    order: 30,
    repository: 'https://github.com/Rakshak-D/dock',
    lastInspectedCommit: '9eb7414044e3f2307cd717de657bb78ef10941e0',
    reviewedAt: '2026-12-02',
    holdReason: 'Complete the application and verify an actual agent transaction before capturing its exhibit.',
  },
];

const sha = /^[a-f0-9]{40}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imageExtension = /\.(?:avif|webp|png|jpe?g)$/;
const videoExtension = /\.(?:webm|mp4)$/;

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Project publication: ${message}`);
}

function hasText(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= max;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function mediaPath(value: string | undefined, slug: string): boolean {
  return typeof value === 'string'
    && value.startsWith(`/projects/${slug}/`)
    && /^[a-zA-Z0-9/_-]+\.[a-z0-9]+$/.test(value)
    && !value.includes('//');
}

/** Runs on import during an Astro build, even when no projects are published. */
export function validateProjectCatalog(catalog: readonly Project[]): void {
  const slugs = new Set<string>();
  const orders = new Set<number>();
  for (const project of catalog) {
    const label = typeof project.slug === 'string' ? project.slug : '(missing slug)';
    requireValue(typeof project.slug === 'string' && slugPattern.test(project.slug), `${label}: use a lowercase URL slug.`);
    requireValue(!slugs.has(project.slug), `${label}: duplicate slug.`);
    requireValue(Number.isInteger(project.order) && project.order >= 0 && !orders.has(project.order), `${label}: order must be a unique nonnegative integer.`);
    slugs.add(project.slug);
    orders.add(project.order);
    requireValue(hasText(project.title, 70), `${label}: a concise title is required.`);
    requireValue(/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(project.repository), `${label}: use the canonical GitHub repository URL.`);
    requireValue(validDate(project.reviewedAt), `${label}: reviewedAt must be a real YYYY-MM-DD date.`);
    requireValue(project.status === 'draft' || project.status === 'published', `${label}: status must be draft or published.`);

    if (project.status === 'draft') {
      requireValue(sha.test(project.lastInspectedCommit), `${label}: record the inspected commit.`);
      requireValue(hasText(project.holdReason, 300), `${label}: record why publication is held.`);
      continue;
    }

    requireValue(!('holdReason' in project) && !('lastInspectedCommit' in project), `${label}: remove draft-only fields before publishing.`);
    requireValue(sha.test(project.verifiedCommit), `${label}: a verified 40-character commit is required.`);
    requireValue(hasText(project.exhibitLabel, 60), `${label}: a concise exhibit label is required.`);
    requireValue(hasText(project.summary, 240), `${label}: a factual summary of at most 240 characters is required.`);
    requireValue(Array.isArray(project.media) && project.media.length > 0, `${label}: real application media is required.`);
    if (project.liveUrl !== undefined) {
      const url = new URL(project.liveUrl);
      requireValue(url.protocol === 'https:' && !url.username && !url.password, `${label}: liveUrl must use HTTPS without credentials.`);
    }

    for (const media of project.media) {
      requireValue(media.type === 'image' || media.type === 'video', `${label}: media type must be image or video.`);
      requireValue(mediaPath(media.src, project.slug), `${label}: media must be inside /projects/${project.slug}/.`);
      requireValue((media.type === 'image' ? imageExtension : videoExtension).test(media.src), `${label}: media extension does not match its type.`);
      requireValue(hasText(media.alt, 240), `${label}: describe the application media with alt text.`);
      requireValue(Number.isInteger(media.width) && media.width > 0 && Number.isInteger(media.height) && media.height > 0, `${label}: media needs its real pixel dimensions.`);
      requireValue(Boolean(media.provenance), `${label}: media provenance is required.`);
      requireValue(['application-screenshot', 'application-recording', 'verified-replay'].includes(media.provenance.kind), `${label}: use a supported provenance kind.`);
      requireValue(media.provenance.sourceCommit === project.verifiedCommit, `${label}: media must demonstrate the verified commit.`);
      requireValue(validDate(media.provenance.capturedAt) && media.provenance.capturedAt <= project.reviewedAt, `${label}: capture date must be valid and no later than review.`);
      requireValue(hasText(media.provenance.context, 240), `${label}: explain the media's sample data and recording context.`);
      if (media.type === 'video') {
        requireValue(media.provenance.kind !== 'application-screenshot', `${label}: a video cannot be labelled as a screenshot.`);
        requireValue(mediaPath(media.poster, project.slug) && imageExtension.test(media.poster!), `${label}: video requires a local image poster.`);
      } else {
        requireValue(media.provenance.kind !== 'application-recording', `${label}: an image cannot be labelled as a recording.`);
      }
    }
  }
}

/** Use this result for navigation, home exhibits, static routes and metadata. */
export function selectPublishedProjects(catalog: readonly Project[]): readonly PublishedProject[] {
  validateProjectCatalog(catalog);
  return Object.freeze(catalog
    .filter((project): project is PublishedProject => project.status === 'published')
    .sort((a, b) => a.order - b.order));
}

export const publishedProjects = selectPublishedProjects(projectCatalog);

export function getPublishedProject(slug: string): PublishedProject | undefined {
  return publishedProjects.find((project) => project.slug === slug);
}
