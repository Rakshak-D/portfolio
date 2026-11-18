export const featuredCaseStudyMetadata = {
  'rag-pdf': {
    sourceRevision: '7e9522618296af6a7f25652cc8161009d9a92685',
    workReturnUrl: '/#work-rag-pdf',
    pageClass: 'rag-study',
  },
  'seo-sensei': {
    sourceRevision: 'eefd2393cb3447d15e4068159b5c1bdd6dd1605c',
    workReturnUrl: '/#work-seo-sensei',
    pageClass: 'seo-study',
  },
  aura: {
    sourceRevision: 'b3e46b8f3f24b67919a396d4b93517fd5dec46b8',
    workReturnUrl: '/#work-aura',
    pageClass: 'aura-study',
  },
} as const;

export type FeaturedCaseStudyId = keyof typeof featuredCaseStudyMetadata;
