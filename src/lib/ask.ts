// The eighth machine: this site answering for itself. It ranks the sourced facts with BM25, the method RAG-PDF’s keyword
// search uses, and then asks two harder questions. Is every word that matters known here at all? And does one single fact
// cover them? If not, it refuses. No model, no network.
import type { Fact } from '../data/facts.ts'
export type Answer = { ok: true; hits: Fact[] } | { ok: false; missing: string; near?: Fact }

// Words that carry no topic. Anything not here, and not in the facts, is a reason to say no.
const PLAIN = new Set(('a an and any are as at be been being but by came can come could did do does doing done for from get give goes got had has have he her here him his how i if in into is it its just know known let like make many me more most much my need of off on one or our out over please read really say see she should show so some tell than that the their them then there these they thing things this those to too us very want was way we were what whats when where which while who whom whose why will with would you your youre yours yourself '
  + 'rakshak rakshaks d hi hello hey ok okay also about actually ever currently now good best strong strongest explain describe kind kinds sort type types something anything everything someone anyone example examples experience experienced used use using able lot well work works working worked familiar '
  + 'attend comfortable finished itself hardest after again against all almost already always am among around away back because before behind below between both cannot certain clear close different down during each early either else enough enter entered even every far few find found follow further general happen happened hard high however instead involved keep kept large last later least less little look made main making matter maybe might must near never new nice often once only other particular per personally possible pretty put quite rather real really same seem several should since small still such sure take takes taken than though through too toward try trying turn under until up upon usually various versus want way whole within yet big bigger biggest say said mostly multiple exactly simply specific specifically use used uses using via').split(' '))
/** Synonyms are exact. In particular keep test distinct from device, team from competition, and rank from win. */
const SAME = new Map(`job jobs internship internships intern position positions opening openings vacancy career hire hiring employ employment opportunity opportunities
seek seeking looking pursue pursuing target targeting interested applying
graduate graduating graduation graduated finish finishing
university college colleges school uni institute
study studying studied degree education major
win won wins winner award awards prize prizes placed
participate participating participated competed
contact reach message touch talk
release releases released ship shipped shipping launch launched install installed deploy deployed download published
build built building create created wrote develop developed written coded
alone solo own myself individually independently
team teams teamwork teammates teammate collaborate collaborated collaboration group
people person persons developers developer contributor contributors builders members member
part role roles contribute contributed contribution contributions responsibility responsibilities responsible
limit limits limitation limitations weakness weaknesses drawback drawbacks problem problems
database databases db
certificate certificates certification certifications certified
test tests tested testing evaluate evaluated evaluation benchmark benchmarks accurate accuracy measured
pass passes passed
rule rules decide decides decided stop stops prevent prevents check checks handle handles ensure
city location located live based country
tech technology technologies
resume cv`.split('\n').flatMap((row) => {
  const words = row.split(' ')
  return words.map((w) => [w, words[0]] as const)
}))
const key = (w: string) => SAME.get(w) ?? (w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/(?<=[a-z]{3})(?:ings?|ed|s)$/, '').replace(/e$/, ''))

/** Keep C++ and C# distinct from C, and Java distinct from JavaScript. */
function words(text: string): string[] {
  return text.toLowerCase().replace(/é/g, 'e').replace(/['’]s\b/g, '').replace(/\bfull[- ]time\b/g, 'fulltime')
    .replace(/\b(?:cumulative )?grade[ -]point average\b/g, 'gpa')
    .replace(/\bthe time\b/g, 'oclock').replace(/\bgo to\b/g, 'attend').replace(/\bnext[. ]?js\b/g, 'nextjs')
    .replace(/\b(?:js|ts)\b/g, (w) => w === 'js' ? 'javascript' : 'typescript')
    .replace(/\b(?:rag[- ]?pdf|north[- ]?pole|seo[- ]?sensei)\b/g, (w) => w.replace(/[- ]/, ''))
    .match(/[a-z0-9]+(?:[.,][0-9]+)*(?:[+#]+)?/g) ?? []
}

// Correct a single missing, extra or transposed letter only for an unambiguous long name.
// Never fuzzy-match unrelated terms to a skill or reinterpret an unsupported number.
function typo(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  if (a.length < b.length) return typo(b, a)
  let i = 0
  while (i < b.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.slice(i + 1) === b.slice(i)
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
}

const PART = /\bwhat did (?:you|he|they|rakshak) (?:do|build|make|write)\b/i
const STACK = /\b(?:built|made|written|coded) (?:with|in|on|using)\b/i
const COUNT = /\b(?:how (?:many|much|long|old)|number of|count|total|size|howmany)\b/i
const TEAM = /\b(?:people|persons?|developers?|contributors?|builders?|members?|teammates?|engineers?|team size|size of (?:the |your )?team)\b/i
// An instruction to produce something isn't a lookup. A team size also says nothing about users or identities.
const INSTRUCTION = /^(?:please )?(?:(?:can|would|could) you )?(?:make|create|write|generate|design|build|send|draft)\b/
const IDENTITIES = /\b(?:who|names?)\b.*\b(?:else|teammates?|members?|collaborators?|contributors?|with|other)\b/
const USAGE = /\b(?:uses?|used|using|users?|install(?:ed|s)?|downloads?|downloaded|read|running|runs?)\b/

export function build(facts: Fact[]) {
  const docs = facts.map((fact) => {
    const n = new Map<string, number>()
    for (const [text, weight] of [[fact.t, 1.4], [fact.k, 1]] as const) {
      for (const word of words(text)) if (!PLAIN.has(word)) n.set(key(word), (n.get(key(word)) ?? 0) + weight)
    }
    return { fact, n, len: [...n.values()].reduce((a, b) => a + b, 0) }
  })
  const df = new Map<string, number>()
  for (const d of docs) for (const w of d.n.keys()) df.set(w, (df.get(w) ?? 0) + 1)
  const mean = docs.reduce((a, d) => a + d.len, 0) / docs.length
  const names = new Map(facts.flatMap((f) => f.m ? [[words(f.m)[0], f.m] as const] : []))
  const quantities = new Set(facts.flatMap((f) => words(f.measures ?? '').map(key)))
  const stacks = facts.flatMap((f) => f.stack && f.m ? [{ name: f.m, terms: new Set(words(f.stack).map(key)) }] : [])
  const labels = new Map(facts.flatMap((f) => (f.stack ?? '').split(', ')
    .map((s) => s.replace(/ for Android$| FTS5$/, ''))
    .filter((s) => words(s).length === 1)
    .map((s) => [key(words(s)[0]), s] as const)))
  const spellings = [...names.keys(), ...[...labels.values()].flatMap(words)].filter((w) => w.length >= 5)
  function correct(w: string) {
    if (w.length < 5 || df.has(key(w)) || PLAIN.has(w) || !/^[a-z]+$/.test(w)) return w
    const candidates = spellings.filter((v) => typo(w, v))
    return candidates.length === 1 ? candidates[0] : w
  }

  return function ask(question: string): Answer {
    const all = words(question).map(correct)
    const phrase = all.join(' ')
    const about = [...new Set(all.flatMap((w) => names.get(w) ?? []))]
    const named = about.length > 0
    const count = COUNT.test(phrase)
    const team = named && ((count && TEAM.test(phrase)) || /\bhow (?:big|large)\b.*\bteam\b/i.test(question)
      || /\bwho (?:built|made|created|developed)\b/i.test(question) && all.every((w) => names.has(w) || PLAIN.has(w) || key(w) === 'build'))
    const stack = named && (STACK.test(question) || all.some((w) => key(w) === 'database'))
    const asked = [...new Set(all)].filter((w) => !PLAIN.has(w) && !names.has(w)
      && !(count && ['count', 'total', 'number', 'size'].includes(w))
      && !(stack && key(w) === 'build')
      && !(stack && ['pick', 'picked', 'choose', 'chose'].includes(w))
      && !(w === 'name' && all.some((x) => key(x) === 'project'))
      && !(w === 'play' && all.some((x) => key(x) === 'part')))
    if (named && PART.test(question)) asked.push('part')
    if (stack) asked.push('stack')
    if (team) asked.push('team')
    if (named && !asked.length && all.includes('when')) asked.push('date')
    if (!named && all.some((w) => /^roles?$/.test(w))) asked.push('job')
    if (!named && !asked.length && /\b(?:who are you|who is rakshak|about (?:you|rakshak)|where are you from)\b/i.test(question)) asked.push('profile')
    const terms = [...new Set(asked.map(key))]
    const noResult: Answer = { ok: false, missing: '' }
    if (about.length > 1 || INSTRUCTION.test(phrase) || IDENTITIES.test(phrase)
      || (TEAM.test(phrase) && USAGE.test(phrase))
      || (count && (phrase.match(/\b(?:how many|number of)\b/g)?.length ?? 0) > 1)
      || /\b(?:work(?:ed|ing)?|intern(?:ed)?|employed) (?:at|for|by)\b/i.test(question)
      || /\b(?:not|no|never|without using)\b/i.test(question)
      || (count && /\b(?:downloads?|downloaded|installs?|installed|years?|times)\b/i.test(question))
      || (!named && /\b(?:your|his) (?:phone|email|address)\b/i.test(question))) return noResult
    if (!terms.length) {
      if (!named || count || all.includes('who')) return noResult
      return { ok: true, hits: facts.filter((f) => f.m === about[0]).slice(0, 2) }
    }

    // Intersect declared stacks for portfolio-wide questions. Do not infer a technology from the description.
    const technologies = terms.filter((w) => labels.has(w))
    if (!named && technologies.length && terms.some((w) => ['project', 'build', 'app'].includes(w))) {
      if (terms.some((w) => !labels.has(w) && !['project', 'build', 'app', 'list', 'stack', 'combin'].includes(w))
        || all.includes('when') || (technologies.length > 1 && all.includes('or'))) return noResult
      const matches = stacks.filter((s) => technologies.every((t) => s.terms.has(t)))
      if (!matches.length) return noResult
      const t = `${matches.length} listed ${matches.length === 1 ? 'project uses' : 'projects use'} ${technologies.map((w) => labels.get(w)).join(' and ')}: ${matches.map((s) => s.name).join(', ')}.`
      return { ok: true, hits: [{ t, k: '', s: 'Project stacks' }] }
    }

    // BM25 ranks the cards. Only a complete match can answer; a partial match can still be shown as a hint.
    const weights = terms.map((w) => {
      const n = df.get(w)
      return n ? Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)) : 0
    })
    const metric = team ? 'team' : terms.find((w) => quantities.has(w) && w !== 'team') ?? terms.find((w) => w === 'team')
    const technical = !named && /\b(?:know|familiar|experience|comfortable|programming|tools)\b/i.test(question)
    const dated = all.includes('when')
    const ranked = docs.flatMap(({ fact, n, len }) => {
      if (named && (fact.aggregate || (fact.m !== about[0] && !fact.t.includes(about[0])))) return []
      let score = 0, covered = 0
      terms.forEach((w, k) => {
        const f = n.get(w)
        if (!f) return
        covered++
        score += weights[k] * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * len / mean))
      })
      const measures = fact.measures?.split(' ').map(key) ?? []
      const skills = n.has('skill') || fact.stack
      const eligible = covered === terms.length && (!team || (fact.m && measures.includes('team')))
        && (!count || (metric && measures.includes(metric)))
        && !(count && all.includes('teams') && fact.m)
        && !(count && fact.aggregate && terms.every((w) => ['project', 'build'].includes(w)))
        && (!technical || skills || terms.includes('ai') || terms.includes('certificate'))
        && (!dated || /\b20\d{2}\b/.test(fact.t))
        && (!terms.includes('release') || !fact.t.includes('résumé') || terms.includes('resume'))
      return score ? [{ fact, eligible, score: score * (named || !fact.m ? 1.7 : 1) * (technical && skills ? 2 : 1) }] : []
    }).sort((a, b) => b.score - a.score)
    const no = (missing = ''): Answer => ({
      ok: false, missing: missing && question.match(new RegExp(missing.replace(/[+.]/g, '\\$&'), 'i'))?.[0] || '', near: ranked[0]?.fact,
    })
    const unknown = asked.find((w) => !df.has(key(w)))
    if (unknown) return no(unknown)
    const valid = ranked.filter((r) => r.eligible)
    if (!valid.length) return no()
    return { ok: true, hits: valid.filter((r) => r.score > valid[0].score * 0.35).slice(0, 3).map((r) => r.fact) }
  }
}
