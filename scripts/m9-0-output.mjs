import { lstat, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';

export function resolveEvidenceOutputDirectory(value, repositoryRoot = process.cwd()) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('M9 output directory is required. Choose a new direct child of docs/portfolio/evidence/m9-0/.');
  }

  const root = path.resolve(repositoryRoot);
  const evidenceRoot = path.resolve(root, 'docs/portfolio/evidence/m9-0');
  const directory = path.isAbsolute(value) ? path.resolve(value) : path.resolve(root, value);
  const relative = path.relative(evidenceRoot, directory);

  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('M9 output directory must be inside docs/portfolio/evidence/m9-0/.');
  }
  if (path.dirname(directory) !== evidenceRoot) {
    throw new Error('M9 output directory must be a direct child of docs/portfolio/evidence/m9-0/.');
  }

  return directory;
}

export function resolveEvidenceOutputPath(runDirectory, relativePath) {
  if (typeof relativePath !== 'string' || !relativePath.trim() || path.isAbsolute(relativePath)) {
    throw new Error('Evidence output file path must be a non-empty relative path.');
  }
  const directory = path.resolve(runDirectory);
  const file = path.resolve(directory, relativePath);
  const relative = path.relative(directory, file);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Evidence output file must stay inside its reserved run directory.');
  }
  return file;
}

export async function createEvidenceOutputRun(value, repositoryRoot = process.cwd()) {
  const directory = resolveEvidenceOutputDirectory(value, repositoryRoot);
  const evidenceRoot = path.dirname(directory);
  const rootInfo = await lstat(evidenceRoot);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error('M9 evidence root must be a real directory, not a symbolic link.');
  }

  // mkdir without recursive mode reserves the destination atomically and refuses collisions.
  await mkdir(directory);
  let completed = false;

  return {
    directory,
    pathFor(relativePath) {
      return resolveEvidenceOutputPath(directory, relativePath);
    },
    async complete() {
      completed = true;
    },
    async discardOnFailure() {
      if (!completed) await rm(directory, { recursive: true, force: true });
    },
  };
}
