import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import postcss from 'postcss';

const stylesheetFiles = [
  'src/styles/global.css',
  'src/styles/site.css',
  'src/styles/tokens.css',
  'src/styles/case-study.css',
  'src/styles/aura.css',
  'src/styles/rag-pdf.css',
  'src/styles/seo-sensei.css',
  'src/styles/sentinel.css',
];

const forbiddenProperties = new Set(['all', 'top', 'right', 'bottom', 'left', 'width', 'height', 'margin', 'font-size']);
const grandfatheredTransitions = new Map([
  ['.portfolio__name', ['font-size', 'left', 'top']],
  ['.portfolio__poster', ['left', 'top', 'width']],
  ['.portfolio__scene[data-state="work"] .portfolio__poster[data-exploring="true"]', ['left', 'top', 'width']],
]);

function transitionProperties(value: string): string[] {
  return [...value.matchAll(/(?:^|,)\s*([a-z-]+)(?=\s|,|$)/g)].map((match) => match[1]);
}

test('new motion CSS does not animate layout properties outside the three M9-B exceptions', async () => {
  const rootPath = process.cwd();
  const violations: string[] = [];
  const observedGrandfathered = new Map<string, string[]>();

  for (const file of stylesheetFiles) {
    const css = await readFile(path.join(rootPath, file), 'utf8');
    const root = postcss.parse(css, { from: file });

    root.walkDecls((declaration) => {
      const rule = declaration.parent;
      if (rule?.type !== 'rule') return;

      if (declaration.prop === 'transition' || declaration.prop === 'transition-property') {
        const animated = transitionProperties(declaration.value).filter((property) => forbiddenProperties.has(property));
        if (!animated.length) return;
        const signature = `${file}|${rule.selector}`;
        if (file === 'src/styles/site.css' && grandfatheredTransitions.has(rule.selector)) {
          observedGrandfathered.set(rule.selector, [...new Set([...(observedGrandfathered.get(rule.selector) ?? []), ...animated])].sort());
          return;
        }
        violations.push(`${signature}: ${animated.join(', ')}`);
      }

      let parent = rule.parent as { type?: string; name?: string; parent?: unknown } | undefined;
      let insideKeyframes = false;
      while (parent) {
        if (parent.type === 'atrule' && /keyframes$/i.test(parent.name ?? '')) insideKeyframes = true;
        parent = parent.parent as typeof parent;
      }
      if (insideKeyframes && forbiddenProperties.has(declaration.prop)) {
        violations.push(`${file}|@keyframes|${declaration.prop}`);
      }
    });
  }

  for (const [selector, expected] of grandfatheredTransitions) {
    assert.deepEqual(observedGrandfathered.get(selector), [...expected].sort(), `Grandfathered M9-B transition changed: ${selector}`);
  }
  assert.deepEqual(violations, [], 'New animated layout properties are outside the approved M9-0 scope.');
});
