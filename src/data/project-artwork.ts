export const projectArtworkIds = ['rag-pdf', 'sentinel', 'seo-sensei'] as const;

export type ProjectArtworkId = (typeof projectArtworkIds)[number];
