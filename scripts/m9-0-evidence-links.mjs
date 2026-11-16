import { access, lstat, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const linkPattern = /!?\[([^\]]*)\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+[^)]*)?\)/g;

export function extractLocalMarkdownTargets(markdown) {
  const targets = [];
  for (const match of markdown.matchAll(linkPattern)) {
    const target = match[2].startsWith('<') ? match[2].slice(1, -1) : match[2];
    if (!target || target.startsWith('#') || target.startsWith('//') || /^[a-z][a-z\d+.-]*:/i.test(target)) continue;
    targets.push({ label: match[1], target });
  }
  return targets;
}

async function collectMarkdown(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    const details = await lstat(file);
    if (details.isSymbolicLink()) continue;
    if (details.isDirectory()) files.push(...await collectMarkdown(file));
    else if (details.isFile() && entry.name.toLowerCase().endsWith('.md')) files.push(file);
  }
  return files;
}

async function verify() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const directories = [
    path.join(root, 'docs/portfolio/evidence/m9-0'),
    path.join(root, 'docs/portfolio/proofs'),
  ];
  const files = [];
  for (const directory of directories) {
    try {
      files.push(...await collectMarkdown(directory));
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  const missing = [];
  let linksChecked = 0;
  for (const source of files) {
    const markdown = await readFile(source, 'utf8');
    for (const { label, target } of extractLocalMarkdownTargets(markdown)) {
      const pathname = decodeURIComponent(target.split(/[?#]/, 1)[0]);
      if (!pathname) continue;
      const destination = pathname.startsWith('/')
        ? path.resolve(root, `.${pathname}`)
        : path.resolve(path.dirname(source), pathname);
      const relative = path.relative(root, destination);
      linksChecked += 1;
      if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
        missing.push({ source: path.relative(root, source), label, target, reason: 'target escapes repository root' });
        continue;
      }
      try {
        await access(destination);
      } catch {
        missing.push({ source: path.relative(root, source), label, target, reason: 'target does not exist' });
      }
    }
  }

  if (missing.length) {
    for (const item of missing) console.error(`${item.source}: [${item.label}](${item.target}) — ${item.reason}`);
    console.error(`Found ${missing.length} broken local evidence reference(s) in ${files.length} Markdown files (${linksChecked} local links checked).`);
    process.exitCode = 1;
  } else {
    console.log(`Checked ${linksChecked} local references across ${files.length} Markdown files; all resolve inside the repository.`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await verify();
}
