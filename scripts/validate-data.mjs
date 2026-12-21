// Fails the build if the commit-activity data is unsound (unknown repository, wrong names or colours, totals that
// do not add up). Runs before `astro build` (npm "prebuild") so invalid data can never reach the page.
import fs from 'node:fs'
import { validate } from './lib/commits.mjs'
const d = JSON.parse(fs.readFileSync(new URL('../src/data/rhythm.json', import.meta.url), 'utf8'))
const bad = validate(d)
if (bad.length) { console.error('src/data/rhythm.json is not valid:\n - ' + bad.join('\n - ')); process.exit(1) }
console.log(`rhythm.json ok: ${d.total} commits, ${d.activeDays} days, ${d.start}..${d.end}, ${d.repos.map((r) => `${r.name} ${r.commits}`).join(', ')}`)
