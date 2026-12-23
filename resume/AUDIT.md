# Maintaining the résumé

Edit [the public LaTeX source](final/Rakshak-D-Public-Resume.tex). Keep the single-column Latin Modern design, selectable text, ruled sections and explicit break after NORTH POLE. The website build needs only the checked-in PDF.

With pdfLaTeX and Poppler on PATH, run `node resume/build.mjs` from the root. It compiles the public source twice in an isolated directory and checks for overfull boxes, two A4 pages, text order and common private contact patterns. It updates [the public PDF](final/Rakshak-D-Public-Resume.pdf) and [the website copy](../public/Rakshak-D-AI-ML.pdf). Review both rendered pages, extracted text and URI annotations before committing. Run `npm run test:unit` to check that both copies match.

Keep all private sources, PDFs and contact information outside version control and deployment. Apply factual edits to the local master separately, then compare both text extractions while excluding private contact details. The public build never reads the master.

## Verification notes

- The four-person RAG-PDF research project and six configurations on ten queries are separate from the [desktop evaluation](https://github.com/Rakshak-D/rag-pdf/blob/v1.1.0/docs/operations/evaluation.md). Its MiniLM hybrid found an accepted page in the first five passages on 32 of 36 queries, versus 29 for keyword search. The [desktop evidence check](https://github.com/Rakshak-D/rag-pdf/blob/v1.1.0/backend/product/chat.py) recognizes a limited set of unit expressions.
- The [Punctum 3.0.0 release](https://github.com/Rakshak-D/Punctum/releases/tag/v3.0.0) reports 95 unit tests and 46 device tests on each of four Android emulator versions. The app plays music. The two widgets show a disc and a tape.
- [CORTEX engineering notes](https://github.com/Rakshak-D/CORTEX/blob/main/docs/ENGINEERING.md) distinguish the local evaluator from the competition benchmark. The [participation certificate](../public/screens/hackerrank-orchestrate-certificate.png) is the source for the rank and denominator.
- Education, individual responsibilities and hackathon placements depend in part on owner-supplied records. The project evaluation figures are published results. This portfolio does not rerun those benchmarks.
- On 23 December 2026, 15 of 16 public PDF URLs returned HTTP 200. The DataCamp verifier returned HTTP 403 to automated requests. Verify the original credential directly when updating it.
