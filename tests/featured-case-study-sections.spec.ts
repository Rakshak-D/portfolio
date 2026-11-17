import { expect, test } from '@playwright/test';

const ragPdfSections = [
  {
    id: 'overview',
    heading: 'Overview',
    copy: 'RAG-PDF is an experimental notebook project for exploring how text and embedded images in a PDF can be retrieved together. It keeps passages connected to their page and position, so a result can be traced back to part of the source document. The pinned repository documents this notebook-based retrieval pipeline; it does not show a complete web application.',
  },
  {
    id: 'my-contribution',
    heading: 'My contribution',
    copy: 'I developed RAG-PDF. Separate frontend work involved Codex assistance, and that frontend is not demonstrated by the pinned notebook snapshot.',
  },
  {
    id: 'how-it-works',
    heading: 'How it works',
    copy: 'The notebook loader uses PyMuPDF to extract text blocks and image references from a PDF. It groups text into overlapping chunks and keeps page, bounding-box, and identifier metadata with each passage and related image. For text, the pipeline combines BGE embeddings with BM25; for images, it uses OpenCLIP. When caption text is available, its representation can be blended with the image embedding. ChromaDB stores the two retrieval paths separately. A query can use semantic search, keyword search, or a hybrid of the two; hybrid modes use adaptive weights and reciprocal rank fusion to combine candidates. A cross-encoder reranks text results. The formatter then selects passages and images for the local Ollama generation path. Text and image results keep their page references as they move toward generation, so their source location remains inspectable in the notebook. That structure lets the experiments compare text-only, image-only, and combined retrieval while retaining each result\'s place in the PDF. These mechanisms explain how the experiment is organized, while leaving its measured answer quality as a separate question.',
  },
  {
    id: 'evidence',
    heading: 'Evidence',
    copy: 'The pinned repository contains notebooks for document loading, chunking, embeddings, vector storage, retrieval, and language-model integration. It also includes a manual question set and configurations for comparing retrieval approaches. Some notebooks have saved outputs, while the retrieval stage and main pipeline do not. The source and notebook structure can therefore be inspected, but the available material does not provide a repeatable end-to-end run tied to fixed inputs, configuration, and results.',
  },
  {
    id: 'limits',
    heading: 'Limitations',
    copy: 'This remains an experimental notebook pipeline, not a verified deployed product or complete web application. The pinned snapshot does not establish OCR capability or reproducible retrieval and answer quality. The reports do not consistently link results to the same question set, runtime, and configuration, and the included overlap measures are heuristic. The Ollama path is defined in source but was not runtime-verified in this review. Nothing in this notebook snapshot demonstrates the separate frontend work. Notebook output or portfolio artwork should not be presented as a running application capture.',
  },
  {
    id: 'links',
    heading: 'Links',
    copy: '',
  },
] as const;

const seoSenseiSections = [
  {
    id: 'overview',
    heading: 'Overview',
    copy: 'SEO-Sensei spans two distinct versions. The original October 2025 hackathon project was a four-person team effort. The technical mechanisms described here come from a later implementation at commit eefd2393cb3447d15e4068159b5c1bdd6dd1605c, dated October 5, 2026; they should not be read as a description of what the team delivered at the hackathon. Current rebuilding work continues beyond that source pin and has not been fully audited for this case study.',
  },
  {
    id: 'my-contribution',
    heading: 'My contribution',
    copy: 'During the October 2025 hackathon, I primarily worked on the SEO analyzer and Chrome extension as part of the four-person team. This contribution statement applies to that hackathon version. It does not assign the later implementation or current rebuild to me or to the earlier team.',
  },
  {
    id: 'how-it-works',
    heading: 'How it works',
    copy: 'In the pinned 2026 implementation, a client sends a URL to an authenticated API endpoint. The service validates the address, fetches the page’s HTML within configured limits, and parses its visible technical and content signals into a typed result. The deterministic analyzer covers metadata, headings, links, images, structured data, social markup, and indexability signals. An optional Gemini path can suggest recommendations after the deterministic analysis; it does not change the score. The Streamlit dashboard and browser extension use the API, while the extension does not fetch the target page itself. The fetch path checks destinations, validates network addresses, and rechecks same-host redirects, with limits on redirect count, response size, and request time.',
  },
  {
    id: 'evidence',
    heading: 'Evidence',
    copy: 'The pinned revision provides parser and fetch-boundary tests for HTML fixtures, unsafe destinations, and redirect handling. The API, analyzer, fetcher, and Gemini boundary can be inspected in the source links below. Those tests exercise selected code paths; they do not show live Gemini recommendation quality or establish that the current rebuild behaves identically.',
  },
  {
    id: 'limits',
    heading: 'Limitations',
    copy: 'The score is an engineering heuristic over selected HTML signals, not a Google ranking or a prediction of traffic. It describes the fetched HTML, not how a search engine ultimately ranks a page. The inspected implementation does not establish backlink authority, page speed, Core Web Vitals, search intent, or overall content quality. Gemini is optional, and fake-client tests do not demonstrate live provider behavior. Fetch safeguards reduce exposure to unsafe requests but depend on the HTTP stack, operating system, DNS, and network path; they are not a universal security guarantee. Deployment and real-world outcomes were not established by the pinned source. The later rebuild’s functionality and authorship need separate review before making claims about it. The repository image assests/images/Extension.png is excluded because its provenance and displayed score are unverified.',
  },
  { id: 'links', heading: 'Links', copy: '' },
] as const;

const auraSections = [
  {
    id: 'overview',
    heading: 'Overview',
    copy: 'AURA is a productivity application for authenticated task, routine, schedule, reminder, and chat workflows. In the examined source, application records are stored through SQLAlchemy and SQLite, while the core schedule is assembled with explicit rules. Separate local-model and document-retrieval paths are also present, but they are optional and have not been demonstrated running as part of this review.',
  },
  {
    id: 'my-contribution',
    heading: 'My contribution',
    copy: 'I developed AURA.',
  },
  {
    id: 'how-it-works',
    heading: 'How it works',
    copy: 'FastAPI routes handle authenticated requests and user-scoped records. SQLAlchemy persists application data in SQLite. The task and routine workflow uses explicit schedule rules, while a separate reminder service manages due reminders and notification delivery. WebSocket connections carry notifications. The source also defines an authenticated, bounded chat/action path, separate from task planning. The examined deployment supports one host and one Uvicorn worker: scheduler state and WebSocket connections are process-local, so the inspected setup does not support simply adding multiple application workers while keeping those behaviors coordinated. The source also defines a lazy adapter for local inference through llama-cpp-python and a document-retrieval path using SentenceTransformers and ChromaDB. These optional paths are separate from the deterministic task and schedule core. In practice, that means the source-backed story is about saved task and routine state plus rule-based planning; a chat model is not required for the schedule itself. The notification channel is for reminders, not a claim of streaming model responses.',
  },
  {
    id: 'evidence',
    heading: 'Evidence',
    copy: 'The pinned implementation links below cover the API, persistence models, schedule and reminder services, and optional model/retrieval adapters. Tests at the pin cover authentication, database integrity, and reminder reliability. Together, those checks provide code-level evidence for access boundaries, saved records, and reminder behavior in the tested environment. CI at the same pinned revision passed Python, frontend, browser, container, persistence, and backup-restore checks. That supports the tested behavior in that revision and environment; it is not evidence of public availability or user outcomes.',
  },
  {
    id: 'limits',
    heading: 'Limitations',
    copy: 'Application records persist in SQLite. The reviewed deployment supports one host and one Uvicorn worker; scheduler execution and WebSocket connections rely on that single-process setup. Supporting multiple workers would require additional coordination. Reminder delivery is at-least-once, so retries or a crash can produce duplicate notifications. The local model and retrieval paths were not runtime-verified, and no model-quality result was established. The source manifest names Phi-3 Mini, but no local model was loaded or evaluated for this case study. The source does not establish public deployment, an autonomous assistant, or outcomes for users. “Self-hosted” describes the project’s intended operating model; it should not be read as a public deployment claim.',
  },
  { id: 'links', heading: 'Links', copy: '' },
] as const;

test('RAG-PDF presents the approved six-part narrative as visible, ordered sections', async ({ page }) => {
  await page.goto('/work/rag-pdf');

  const main = page.locator('main#main');
  await expect(main).toHaveCount(1);
  const sections = main.locator('[data-case-study-section]');
  await expect(sections).toHaveCount(6);
  await expect(sections.locator('h2')).toHaveText(ragPdfSections.map(({ heading }) => heading));

  for (const section of ragPdfSections.filter(({ copy }) => copy)) {
    const region = main.locator(`[data-case-study-section="${section.id}"]`);
    await expect(region).toBeVisible();
    await expect(region.locator('[data-approved-copy]')).toHaveText(section.copy);
    await expect(page.getByText(section.copy, { exact: true })).toHaveCount(1);
  }

  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }))
    .toHaveAttribute('href', '/#work-rag-pdf');
  await expect(page.locator('#at-a-glance')).toBeVisible();
});

test('SEO-Sensei presents the approved six-part narrative as visible, ordered sections', async ({ page }) => {
  await page.goto('/work/seo-sensei');

  const main = page.locator('main#main');
  await expect(main).toHaveCount(1);
  const sections = main.locator('[data-case-study-section]');
  await expect(sections).toHaveCount(6);
  await expect(sections.locator('h2')).toHaveText(seoSenseiSections.map(({ heading }) => heading));

  for (const section of seoSenseiSections.filter(({ copy }) => copy)) {
    const region = main.locator(`[data-case-study-section="${section.id}"]`);
    await expect(region).toBeVisible();
    await expect(region.locator('[data-approved-copy]')).toHaveText(section.copy);
    await expect(page.getByText(section.copy, { exact: true })).toHaveCount(1);
  }

  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }))
    .toHaveAttribute('href', '/#work-seo-sensei');
});

test('AURA presents the approved six-part narrative as visible, ordered sections', async ({ page }) => {
  await page.goto('/work/aura');

  const main = page.locator('main#main');
  await expect(main).toHaveCount(1);
  const sections = main.locator('[data-case-study-section]');
  await expect(sections).toHaveCount(6);
  await expect(sections.locator('h2')).toHaveText(auraSections.map(({ heading }) => heading));

  for (const section of auraSections.filter(({ copy }) => copy)) {
    const region = main.locator(`[data-case-study-section="${section.id}"]`);
    await expect(region).toBeVisible();
    await expect(region.locator('[data-approved-copy]')).toHaveText(section.copy);
    await expect(page.getByText(section.copy, { exact: true })).toHaveCount(1);
  }

  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Work' }))
    .toHaveAttribute('href', '/#work-aura');

  const evidenceLinks = page.getByRole('navigation', { name: 'AURA evidence references' }).getByRole('link');
  await expect(evidenceLinks).toHaveCount(5);
  const targetHeights = await evidenceLinks.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));
  expect(targetHeights.every((height) => height >= 44)).toBe(true);
});

test('featured case-study narratives and anchors remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  for (const [route, sections] of [
    ['/work/rag-pdf', ragPdfSections],
    ['/work/seo-sensei', seoSenseiSections],
    ['/work/aura', auraSections],
  ] as const) {
    await page.goto(route);
    const main = page.locator('main#main');
    await expect(main).toHaveCount(1);
    await expect(main.locator('[data-case-study-section] h2')).toHaveText(sections.map(({ heading }) => heading));

    for (const section of sections.filter(({ copy }) => copy)) {
      await expect(main.locator(`[data-case-study-section="${section.id}"] [data-approved-copy]`)).toHaveText(section.copy);
    }

    const contributionLink = page.getByRole('link', { name: 'My contribution' }).first();
    await contributionLink.click();
    await expect(page).toHaveURL(new RegExp(`#my-contribution$`));
    await expect(page.locator('#my-contribution')).toBeInViewport();
  }

  await context.close();
});

test('legacy technical fragments still open content inside native disclosures', async ({ page }) => {
  const fragments = [
    { route: '/work/rag-pdf', id: 'technical-details' },
    { route: '/work/rag-pdf', id: 'page-model' },
    { route: '/work/rag-pdf', id: 'retrieval' },
    { route: '/work/seo-sensei', id: 'system' },
    { route: '/work/seo-sensei', id: 'technical-details' },
    { route: '/work/aura', id: 'technical-details' },
  ];

  for (const fragment of fragments) {
    await page.goto(`${fragment.route}#${fragment.id}`);
    const target = page.locator(`#${fragment.id}`);
    await expect(target).toBeVisible();
    const disclosure = target.locator('xpath=ancestor::details[1]');
    if (await disclosure.count()) await expect(disclosure).toHaveAttribute('open', '');
  }
});
