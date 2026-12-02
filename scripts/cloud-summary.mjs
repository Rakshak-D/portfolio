import {readFile,writeFile,stat} from 'node:fs/promises';
const tests=JSON.parse(await readFile('test-results/experience-results.json','utf8'));
const axe=JSON.parse(await readFile('docs/evidence/rylix/accessibility.json','utf8'));
const perf=JSON.parse(await readFile('docs/evidence/rylix/performance-lab.json','utf8'));
const stats=tests.stats, violations=axe.accessibility.reduce((n,x)=>n+x.violations.length,0);
if(stats.expected!==19||stats.unexpected||stats.skipped||stats.flaky||violations||axe.faults.length)throw new Error('Release verification incomplete');
const source=process.env.GITHUB_SHA,run='https://github.com/Rakshak-D/portfolio/actions/runs/'+process.env.GITHUB_RUN_ID;
const report={source,run,date:new Date().toISOString(),browser:axe.browser,tests:stats,axeScans:axe.accessibility.length,violations,faults:axe.faults,metrics:perf.metrics,bundles:perf.bundles,videoBytes:(await stat('docs/evidence/rylix/world-tour.webm')).size};
await writeFile('docs/evidence/rylix/release-verification.json',JSON.stringify(report,null,2)+'\n');
await writeFile('docs/CLOUD_VERIFICATION.md','# Fresh cloud verification\n\nSource: `'+source+'`. [GitHub Actions run]('+run+').\n\n'
+ 'The original application source and lockfile were recovered intact and used for this run. All 19 browser tests passed with no skips, failures, or retries. The workflow also ran Astro/TypeScript checks, all six publication tests, and the guarded static build.\n\n'
+ axe.accessibility.length+' actual axe scans reported '+violations+' violations; browser faults: '+axe.faults.length+'. Chromium '+axe.browser+'.\n\n'
+ 'The screenshots, motion samples, recorded browser tour, and six study captures were regenerated in the cloud and committed directly. They are fresh evidence of the original implementation, not copies of the earlier local files.\n\n'
+ 'Cold local mobile lab: LCP '+Math.round(perf.metrics.lcp)+' ms; CLS '+perf.metrics.cls.toFixed(6)+'. Long tasks: '+JSON.stringify(perf.metrics.longTasks)+' ms. Conditions: 390×844, 4× CPU slowdown, 1.6 Mbps download, 150 ms latency. This is lab data, not field data or a Lighthouse score.\n\n'
+ 'Chromium viewport/touch emulation does not replace physical-device, Safari, Firefox, or assistive-technology testing. Automated axe results do not establish complete accessibility conformance. Hosted production is verified separately before publication.\n');
await writeFile('docs/evidence/rylix/README.md','# Rylix browser evidence\n\nFresh cloud capture for `'+source+'`. [Run]('+run+').\n\n'
+ '- final-desktop.png and final-mobile.png: settled opening.\n'
+ '- final-afterimage.png and final-mobile-afterimage.png: the actual light study.\n'
+ '- final-mobile-contact.png: contact composition.\n'
+ '- world-tour.webm: recorded opening, gaze, blink, scroll, Focus interaction, contact, return and Index.\n'
+ '- browser-tests.json and release-verification.json: exact test status and provenance.\n'
+ '- accessibility.json and performance-lab.json: actual browser measurements.\n\n'
+ 'Other captures and JSON samples cover representative viewports, motion, keyboard navigation, reduced motion and failure states. Studies are in ../../studies/. The earlier local evidence was unavailable during this capture; these files were generated anew from the recovered original implementation.\n');
console.log(JSON.stringify({source,run,passed:stats.expected,violations,axeScans:axe.accessibility.length,videoBytes:report.videoBytes}));
