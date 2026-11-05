import type { ProjectArtworkId } from './project-artwork';

export const homepageContent = {
  name: 'Rakshak D',
  descriptor: 'Final-year B.E. AI/ML student',
  about: 'I am interested in retrieval systems, language models and agents.',
  githubUrl: 'https://github.com/Rakshak-D',
} as const;

export const homepageProjects = [
  { id: 'rag-pdf', title: 'RAG-PDF', artwork: 'rag-pdf' },
  { id: 'sentinel', title: 'Sentinel', artwork: 'sentinel' },
  { id: 'seo-sensei', title: 'SEO-Sensei', artwork: 'seo-sensei' },
] as const satisfies readonly { id: ProjectArtworkId; title: string; artwork: ProjectArtworkId }[];
