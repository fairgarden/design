// The design system's rules, kept in step across the docs.
//
//   node scripts/system.mjs          checks them (part of `pnpm lint`)
//   node scripts/system.mjs --write  rewrites the list of rules on the Rules page
//   node scripts/system.mjs forms/   reports only the pages with that in their path
//
// It checks that
// - every rule (`<Rule id="COLOR-3">**The rule.** Why.</Rule>`) has a number of
//   its own and starts with the rule in bold;
// - every link to a rule finds it, and is named by its number;
// - every component page has a System section;
// - every component page opens with what the thing is, then a demo of it;
// - the Rules page lists every rule of the System and the Overview pages;
// - no page sends the reader to a document outside this site;
// - no link is left as its words in brackets.
//
// The pages are read by the parser the site compiles them with.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)
const fromLoader = createRequire(require.resolve('@mdx-js/loader'))
const { createProcessor } = await import(pathToFileURL(fromLoader.resolve('@mdx-js/mdx')).href)
const { default: remarkGfm } = await import('remark-gfm')
const processor = createProcessor({ remarkPlugins: [remarkGfm] })

const pagesDirectory = path.join(import.meta.dirname, '../app/(lib)')
const rulesPage = path.join(pagesDirectory, 'system/rules/page.mdx')
const listStart = "[//]: # 'The list of rules is written by: pnpm system:write'"
const listEnd = "[//]: # 'The end of the list of rules'"

/** Every node of a tree, in order. */
function* walk(node) {
  yield node
  for (const child of node.children ?? []) yield* walk(child)
}
const text = (node) => node.value ?? (node.children ?? []).map(text).join('')
const isRule = (node) => /^mdxJsx/.test(node.type) && node.name === 'Rule'
const slug = (file) => path.relative(pagesDirectory, path.dirname(file)).split(path.sep).join('/')

/** Functions, with nothing to show at the top of their page. */
const withoutDemo = ['foundations/docs-utilities']

const files = fs
  .readdirSync(pagesDirectory, { recursive: true, encoding: 'utf8' })
  .filter((file) => ['page.mdx', 'introduction.mdx'].includes(path.basename(file)))
  .map((file) => path.join(pagesDirectory, file))
  .sort()

const problems = []
const report = (file, node, message) =>
  problems.push(`${path.relative(process.cwd(), file)}:${node?.position?.start.line ?? 1} ${message}`)

const pages = new Map(
  files.map((file) => {
    const source = fs.readFileSync(file, 'utf8')
    const tree = processor.parse({ value: source, path: file })
    const nodes = [...walk(tree)]
    const rules = nodes.filter(isRule).map((node) => {
      const strong = [...walk(node)].find((child) => child.type === 'strong')
      return {
        node,
        id: node.attributes.find((attribute) => attribute.name === 'id')?.value,
        // The words as written, so code and italics stay in the list.
        headline: strong && source.slice(strong.position.start.offset + 2, strong.position.end.offset - 2),
        starts: strong && [...walk(node)].find((child) => child.type === 'text' || child.type === 'strong') === strong,
      }
    })
    return [file, { source, tree, nodes, rules }]
  })
)

const seen = new Map()
for (const [file, { source, tree, nodes, rules }] of pages) {
  const prefixes = new Set()
  for (const { node, id, headline, starts } of rules) {
    if (!id || !/^[A-Z0-9]+(-[A-Z0-9]+)*-[1-9]\d*$/.test(id)) {
      report(file, node, `a rule's id is its prefix and number, such as "COLOR-3", not "${id}"`)
      continue
    }
    prefixes.add(id.replace(/-\d+$/, ''))
    if (seen.has(id)) report(file, node, `${id} is already a rule in ${slug(seen.get(id))}`)
    else seen.set(id, file)
    if (!headline || !starts) report(file, node, `${id} should start with the rule, in bold`)
  }
  if (prefixes.size > 1) report(file, undefined, `a page's rules share one prefix, not ${[...prefixes].join(', ')}`)

  for (const node of nodes) {
    if (node.type !== 'text' && node.type !== 'inlineCode') continue
    const outside = node.value.match(/DESIGN-SYSTEM|§|\bD\d{1,3}\b(?=[\],;)])/)
    if (outside) report(file, node, `"${outside[0]}" points outside these docs`)
    const unlinked = node.type === 'text' && slug(file).includes('/') && node.value.match(/\[[A-Z][^\]]*\]/)
    if (unlinked) report(file, node, `${unlinked[0]} has no address`)
  }

  const depth = slug(file).split('/').length
  const isComponent = depth === 2 && !/^(overview|system)\//.test(slug(file))
  if (isComponent && !/^## System$/m.test(source)) report(file, undefined, 'a component page has a System section')
  if (isComponent && !withoutDemo.includes(slug(file))) {
    const [title, lead, first] = tree.children.filter((node) => node.type !== 'mdxjsEsm')
    const opens = title.type === 'heading' && lead?.type === 'paragraph' && first?.type === 'mdxJsxFlowElement' && /^(Demo|Types)[A-Z]\w*$/.test(first.name)
    if (!opens) report(file, first ?? title, 'a component page opens with its title, one paragraph and a demo')
  }
}

for (const [file, { nodes }] of pages) {
  // A section's index copies its pages' first words, with links that are relative to them.
  if (path.basename(file) === 'page.mdx' && slug(file).split('/').length < 2) continue
  for (const node of nodes) {
    if (node.type !== 'link') continue
    const [target, hash] = node.url.split('#')
    const label = text(node)
    const isNumber = /^[A-Z0-9]+(-[A-Z0-9]+)*-\d+$/.test(label)
    if (/^[a-z]+:|^\//.test(target)) continue
    const linked = target ? path.resolve(path.dirname(file), target) : file
    if (/\.mdx$/.test(linked) && !pages.has(linked)) report(file, node, `no page at ${target}`)
    if (!isNumber && !seen.has(hash)) continue
    if (seen.get(hash) !== linked) report(file, node, `${label} is not a rule on ${target || 'this page'}`)
    else if (label !== hash) report(file, node, `a link to ${hash} is named ${hash}`)
  }
}

// The list: the design principles, the System pages in their own order, then the other Overview pages, each with its rules.
const first = path.join(pagesDirectory, 'overview/principles/page.mdx')
const order = ['system', 'overview'].flatMap((name) => {
  const section = path.join(pagesDirectory, name)
  const index = fs.readFileSync(path.join(section, 'page.mdx'), 'utf8')
  return [...index.matchAll(/\[Contents\]\(\.\/([^)]+)\)/g)].map((match) => path.join(section, match[1]))
}).sort((a, b) => Number(b === first) - Number(a === first))
const list = order
  .filter((file) => pages.get(file)?.rules.length)
  .map((file) => {
    const { nodes, rules } = pages.get(file)
    const title = text(nodes.find((node) => node.type === 'heading' && node.depth === 1))
    const target = file === rulesPage ? '' : path.relative(path.dirname(rulesPage), file)
    const lines = rules.map(({ id, headline }) => `- [${id}](${target}#${id}) ${headline}`)
    return [`### ${title}`, '', ...lines].join('\n')
  })
  .join('\n\n')

if (fs.existsSync(rulesPage)) {
  const source = fs.readFileSync(rulesPage, 'utf8')
  const [before, rest] = source.split(listStart)
  const after = rest?.split(listEnd)[1]
  if (after === undefined) report(rulesPage, undefined, 'the markers around the list of rules are missing')
  else {
    const next = `${before}${listStart}\n\n${list}\n\n${listEnd}${after}`
    if (next !== source && process.argv.includes('--write')) fs.writeFileSync(rulesPage, next)
    else if (next !== source) report(rulesPage, undefined, 'the list of rules is out of date: run `pnpm system:write`')
  }
}

const only = process.argv.slice(2).filter((argument) => !argument.startsWith('--'))
const reported = problems.filter((problem) => !only.length || only.some((part) => problem.includes(`/${part}`)))
if (reported.length) {
  console.error(reported.join('\n'))
  console.error(`\n${reported.length} problem${reported.length === 1 ? '' : 's'} in the design system's rules`)
  process.exitCode = 1
} else console.log(`${seen.size} rules on ${[...pages.values()].filter((page) => page.rules.length).length} pages`)
