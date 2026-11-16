import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractLocalMarkdownTargets } from './m9-0-evidence-links.mjs';

test('evidence link inventory includes local Markdown targets and skips web or in-page links', () => {
  const targets = extractLocalMarkdownTargets([
    '[report](r6/REPORT.md)',
    '![capture](./after/home.png "desktop")',
    '[website](https://example.com/path)',
    '[section](#validation)',
    '[mail](mailto:owner@example.com)',
  ].join('\n'));

  assert.deepEqual(targets.map(({ target }) => target), ['r6/REPORT.md', './after/home.png']);
});
