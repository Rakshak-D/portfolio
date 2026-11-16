import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { createEvidenceOutputRun, resolveEvidenceOutputDirectory, resolveEvidenceOutputPath } from './m9-0-output.mjs';

const root = path.resolve('C:/portfolio-test-root');
const evidence = path.join(root, 'docs/portfolio/evidence/m9-0');

test('evidence output directory must be a new direct child of the M9-0 evidence root', () => {
  assert.equal(resolveEvidenceOutputDirectory('docs/portfolio/evidence/m9-0/run-1', root), path.join(evidence, 'run-1'));
  assert.throws(() => resolveEvidenceOutputDirectory(undefined, root), /required/i);
  assert.throws(() => resolveEvidenceOutputDirectory('docs/portfolio/evidence/m9-0', root), /inside/i);
  assert.throws(() => resolveEvidenceOutputDirectory('docs/portfolio/evidence/m9-0/run/nested', root), /direct child/i);
  assert.throws(() => resolveEvidenceOutputDirectory('../outside/run-1', root), /inside/i);
});

test('evidence output file paths cannot escape the reserved run directory', () => {
  const runDirectory = path.join(evidence, 'run-1');
  assert.equal(resolveEvidenceOutputPath(runDirectory, 'screenshots/home.png'), path.join(runDirectory, 'screenshots/home.png'));
  assert.throws(() => resolveEvidenceOutputPath(runDirectory, '../../outside.png'), /inside/i);
  assert.throws(() => resolveEvidenceOutputPath(runDirectory, path.resolve(root, 'outside.png')), /relative/i);
});

test('reserving an existing evidence folder refuses to overwrite retained files', async () => {
  const retained = path.resolve('docs/portfolio/evidence/m9-0/r6');
  await assert.rejects(createEvidenceOutputRun(retained), /already exists|EEXIST|file already exists/i);
  assert.equal((await stat(retained)).isDirectory(), true);
});
