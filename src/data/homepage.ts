import type { ProjectArtworkId } from './project-artwork';

export const homepageContent = {
  name: 'Rakshak D',
  descriptor: 'Final-year B.E. AI/ML student',
  about: 'At Malnad College of Engineering in Hassan, I’m completing a B.E. in Artificial Intelligence & Machine Learning. I’m curious about retrieval systems, local language-model applications and practical AI tools.',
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
  sourceUrl: string;
  caseStudyUrl?: string;
};

export const homepageProjects: readonly HomepageProject[] = [
  {
    id: 'rag-pdf',
    title: 'RAG-PDF',
    artwork: 'rag-pdf',
    summary: 'An experimental notebook pipeline for querying PDF content through text and image retrieval.',
    details: [
      'PDF loading extracts page-level text blocks and images with their page and position metadata.',
      'Retrieval supports semantic, BM25, and hybrid modes, with answer generation through a local Ollama model.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/rag-pdf',
    caseStudyUrl: '/work/rag-pdf',
  },
  {
    id: 'sentinel',
    title: 'Sentinel',
    artwork: 'sentinel',
    summary: 'An in-progress local-first Python CLI for manually managed tasks and source-cited evidence from an offline fixture.',
    details: [
      'Manual task entries can be created, listed, completed, and reopened in local storage.',
      'The evidence briefing uses a packaged synthetic GitHub fixture; no live GitHub reader is implemented.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/sentinel',
    caseStudyUrl: '/work/sentinel',
  },
  {
    id: 'seo-sensei',
    title: 'SEO-Sensei',
    artwork: 'seo-sensei',
    summary: 'A deterministic analyzer for observable technical and content signals in webpage HTML, with optional Gemini recommendations.',
    details: [
      'Checks cover metadata, headings, links, images, structured data, and social markup.',
      'Its score is an engineering heuristic, not a search-ranking prediction or measured traffic result.',
    ],
    sourceUrl: 'https://github.com/Rakshak-D/SEO-Sensei',
    caseStudyUrl: '/work/seo-sensei',
  },
];
