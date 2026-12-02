import { readFile, appendFile, writeFile } from 'node:fs/promises';
const tests = JSON.parse(await readFile('test-results/experience-results.json', 'utf8'));
const stats = tests.stats;
if (stats.unexpected || stats.flaky || stats.skipped || stats.expected < 19) throw new Error('Incomplete browser verification');
await appendFile('docs/VERIFICATION.md', '\n## Browser suite\n\n' + stats.expected + ' passed; ' + stats.unexpected + ' failed; ' + stats.skipped + ' skipped; ' + stats.flaky + ' flaky. Duration: ' + (stats.duration / 1000).toFixed(1) + ' seconds.\n\nSource revision: ' + process.env.GITHUB_SHA + '. Run: https://github.com/Rakshak-D/portfolio/actions/runs/' + process.env.GITHUB_RUN_ID + '\n');
await writeFile('docs/evidence/rylix/README.md', '# Rylix browser evidence\n\nFresh cloud evidence for source ' + process.env.GITHUB_SHA + '.\n\n'
  + '- final-desktop.png and final-mobile.png: settled opening composition.\n'
  + '- final-afterimage.png and final-afterimage-refocused.png: actual Focus interaction.\n'
  + '- final-mobile-afterimage.png and final-mobile-contact.png: mobile composition.\n'
  + '- final-index.png: native navigation dialog.\n'
  + '- world-tour.webm: actual recorded browser interaction.\n'
  + '- browser-tests.json: complete browser test report.\n'
  + '- accessibility.json: five actual axe scans.\n'
  + '- performance-lab.json: throttled local timing, not field data or a Lighthouse score.\n\n'
  + 'The browser suite also saves representative viewport, motion, reduced-motion, no-JavaScript, and failure-state evidence. These files were regenerated after the workspace interruption and do not pretend to be byte-identical copies of the earlier local evidence.\n');
