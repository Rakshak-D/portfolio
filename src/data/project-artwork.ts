export const projectArtworkIds = ['rag-pdf', 'seo-sensei', 'aura', 'sentinel'] as const;

export type ProjectArtworkId = (typeof projectArtworkIds)[number];
