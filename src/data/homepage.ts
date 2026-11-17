import type { ProjectArtworkId } from './project-artwork';

export const homepageContent = {
  name: 'Rakshak D',
  professionalDesignation: 'AI/ML Developer',
  heroIntroduction: 'AI/ML student interested in retrieval and local language models. I build small tools to try them out.',
  statement: "RAG-PDF searches a PDF's text and images and keeps the page and position of every passage it finds.",
  education: "I'm pursuing a B.E. in Artificial Intelligence & Machine Learning at Malnad College of Engineering, with graduation expected in 2027.",
  careerInterests: "I'm looking for AI/ML internships and entry-level roles focused on LLMs, retrieval systems, and AI agents.",
  workPreference: 'Open to opportunities in Bengaluru and remote roles.',
  emailUrl: 'mailto:rakshakmce@gmail.com',
  emailAddress: 'rakshakmce@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/rakshak-d',
  githubUrl: 'https://github.com/Rakshak-D',
} as const;

export type HomepageProject = {
  id: ProjectArtworkId;
  title: string;
  artwork: ProjectArtworkId;
  summary: string;
  details: readonly string[];
  statusLine?: string;
  sourceUrl: string;
  caseStudyUrl?: string;
};

export const projectCatalog: Readonly<Record<ProjectArtworkId, HomepageProject>> = {
  'rag-pdf': {
    id: 'rag-pdf',
    title: 'RAG-PDF',
    artwork: 'rag-pdf',
    statusLine: 'Experimental notebook pipeline.',
    summary: 'An experimental notebook pipeline for querying PDF content through text and image retrieval.',
    details: [
      'PDF loading extracts page-level text blocks and images with their page and position metadata.',
      'Retrieval supports semantic, BM25, and hybrid modes, with answer generation through a local Ollama model.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/rag-pdf',
    caseStudyUrl: '/work/rag-pdf',
  },
  'seo-sensei': {
    id: 'seo-sensei',
    title: 'SEO-Sensei',
    artwork: 'seo-sensei',
    statusLine: 'Working analyzer; interface being rebuilt.',
    summary: 'A deterministic analyzer for observable technical and content signals in webpage HTML, with optional Gemini recommendations.',
    details: [
      'Checks cover metadata, headings, links, images, structured data, and social markup.',
      'Its score is an engineering heuristic, not a search-ranking prediction or measured traffic result.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/SEO-Sensei',
    caseStudyUrl: '/work/seo-sensei',
  },
  aura: {
    id: 'aura',
    title: 'AURA',
    artwork: 'aura',
    statusLine: 'Working self-hosted app; being rewritten.',
    summary: 'A self-hosted productivity application with authenticated task, reminder, and schedule workflows alongside optional local model and document-retrieval paths.',
    details: [
      'FastAPI routes and SQLAlchemy persist user-scoped task, reminder, routine, and chat records in SQLite.',
      'Schedule assembly uses explicit rules; optional model inference and document retrieval were not runtime-verified in this review.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/AURA',
    caseStudyUrl: '/work/aura',
  },
  sentinel: {
    id: 'sentinel',
    title: 'Sentinel',
    artwork: 'sentinel',
    statusLine: 'In progress.',
    summary: 'An in-progress local-first Python CLI for manually managed tasks and source-cited evidence from an offline fixture.',
    details: [
      'Manual task entries can be created, listed, completed, and reopened in local storage.',
      'The evidence briefing uses a packaged synthetic GitHub fixture; no live GitHub reader is implemented.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/sentinel',
    caseStudyUrl: '/work/sentinel',
  },
};

export const featuredProjectIds = ['rag-pdf', 'seo-sensei', 'aura'] as const satisfies readonly ProjectArtworkId[];
export const secondaryProjectIds = ['sentinel'] as const satisfies readonly ProjectArtworkId[];

export const homepageProjects = featuredProjectIds.map((id) => projectCatalog[id]);
export const secondaryProjects = secondaryProjectIds.map((id) => projectCatalog[id]);

export function countFeaturedCaseStudies(projects: readonly HomepageProject[]): number {
  return projects.filter((project) => project.caseStudyUrl).length;
}

export const featuredCaseStudyCount = countFeaturedCaseStudies(homepageProjects);

export const toolboxGroups = [
  {
    project: 'RAG-PDF',
    area: 'Retrieval',
    technologies: ['PyMuPDF', 'BGE embeddings', 'OpenCLIP', 'ChromaDB', 'BM25', 'Cross-encoder reranking'],
  },
  {
    project: 'RAG-PDF',
    area: 'Language models',
    technologies: ['Ollama'],
  },
  {
    project: 'AURA',
    area: 'Language models / backend',
    technologies: ['llama.cpp with Phi-3 Mini', 'Python', 'FastAPI'],
  },
  {
    project: 'SEO-Sensei',
    area: 'Backend / optional language models',
    technologies: ['Python', 'FastAPI', 'Gemini API (optional)'],
  },
] as const;
