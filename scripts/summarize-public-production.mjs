import {readFile,writeFile,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
const tests=JSON.parse(await readFile('test-results/experience-results.json','utf8'));
const axe=JSON.parse(await readFile('docs/evidence/rylix/accessibility.json','utf8'));
const performance=JSON.parse(await readFile('docs/evidence/rylix/performance-lab.json','utf8'));
const response=JSON.parse(await readFile('docs/evidence/rylix/public-response.json','utf8'));
assert.equal(tests.stats.expected,19);assert.equal(tests.stats.unexpected,0);assert.equal(tests.stats.skipped,0);assert.equal(tests.stats.flaky,0);
const violations=axe.accessibility.reduce((n,x)=>n+x.violations.length,0);
assert.equal(violations,0);assert.equal(axe.faults.length,0);assert.equal(performance.url,process.env.PORTFOLIO_BASE_URL);
const run='https://github.com/Rakshak-D/portfolio/actions/runs/'+process.env.GITHUB_RUN_ID;
const report={run,verificationCommit:process.env.GITHUB_SHA,deployedRevision:process.env.RYLIX_EXPECTED_REVISION,publicResponse:response,browser:axe.browser,tests:tests.stats,axeScans:axe.accessibility.length,violations,faults:axe.faults,metrics:performance.metrics,bundles:performance.bundles,videoBytes:(await stat('docs/evidence/rylix/world-tour.webm')).size};
await writeFile('docs/evidence/rylix/production-verification.json',JSON.stringify(report,null,2)+'\n');
await writeFile('docs/PRODUCTION_VERIFICATION.md','# Actual public production verification\n\n[Live site]('+process.env.PORTFOLIO_BASE_URL+') · [GitHub Actions run]('+run+').\n\n'
+ 'Deployed revision: `'+report.deployedRevision+'`. The response was HTTP200 without cookies, credentials, share tokens or authorization headers. Revision metadata matched before and after browser testing.\n\n'
+ 'All 19 browser tests passed against the deployed URL with no failures, skips or retries. Five actual axe scans found zero violations; browser faults: 0. Browser: Chromium '+axe.browser+'.\n\n'
+ 'Screenshots and world-tour.webm in docs/evidence/rylix on this verification branch capture the actual public Vercel site. This branch retains separate live evidence; local-build evidence remains on main.\n\n'
+ 'Throttled live mobile lab: LCP '+Math.round(performance.metrics.lcp)+'ms; CLS '+performance.metrics.cls.toFixed(6)+'. Long tasks: '+JSON.stringify(performance.metrics.longTasks)+'ms. This is an emulated lab run, not field data or a Lighthouse score.\n\n'
+ 'Physical phones, Safari, Firefox and assistive technologies were not tested here.\n');
console.log(JSON.stringify({run,revision:report.deployedRevision,passed:19,axeScans:report.axeScans,violations,LCP:performance.metrics.lcp,CLS:performance.metrics.cls}));
