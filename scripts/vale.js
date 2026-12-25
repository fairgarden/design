// The writing style of the docs, checked with Vale and the rules in vale/FairGarden.
//
//   node scripts/vale.js            every page, and the text the types hold
//   node scripts/vale.js <file>…    those files, with the suggestions too
//   node scripts/vale.js test       the rules, against the examples each one carries, and against
//                                   what remark-punctuation puts right
//
// Vale is taken from VALE, or from the PATH where it is the version below, or else fetched,
// checked against its checksum before it is run, and kept. Your own global settings are left out.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const VERSION = '3.33.1'
const RELEASES = {
  'linux-x64': ['Linux_64-bit.tar.gz', '72ea3b5b3fd73a06c036e30327feba0d0f90b76bb0921164be389f3feeea6bf1'],
  'linux-arm64': ['Linux_arm64.tar.gz', '5b1f5264c0062dbeda43b1e8ed05d7217089082c1789117652f5804775eb0e7b'],
  'darwin-x64': ['macOS_64-bit.tar.gz', 'c82f9397090f03bb37576cca4230a83a993921df443622169518501cc5d83b4d'],
  'darwin-arm64': ['macOS_arm64.tar.gz', '1fb26df729afdce1c932b22bcbaea08bedbec8d81d45dbf7760ffe371f8366c8'],
}

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const fail = (message) => {
  console.error(message)
  process.exit(1)
}
const isPinned = (command) =>
  spawnSync(command, ['--version'], { encoding: 'utf8' }).stdout?.trim().endsWith(VERSION) ?? false

const findVale = async () => {
  if (process.env.VALE) {
    const command = process.env.VALE.includes(path.sep) ? path.resolve(process.env.VALE) : process.env.VALE
    if (!isPinned(command)) fail(`VALE is ${process.env.VALE}, which isn't Vale ${VERSION}. Leave it out, and Vale is fetched.`)
    return command
  }
  if (isPinned('vale')) return 'vale'

  const cache = path.join(root, 'node_modules', '.cache', 'vale')
  const command = path.join(cache, VERSION, 'vale')
  if (existsSync(command)) return command

  const platform = `${process.platform}-${process.arch}`
  if (!RELEASES[platform]) {
    throw new Error(`There is no Vale to fetch for ${platform}. Install ${VERSION} (https://vale.sh), or set VALE to its path.`)
  }
  const [file, expected] = RELEASES[platform]
  const url = `https://github.com/vale-cli/vale/releases/download/v${VERSION}/vale_${VERSION}_${file}`
  console.error(`Fetching Vale ${VERSION} for ${platform}…`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Fetching ${url} failed: ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (sha256 !== expected) throw new Error(`${url} is not the Vale ${VERSION} release: its SHA-256 is ${sha256}.`)

  mkdirSync(cache, { recursive: true })
  const partial = mkdtempSync(path.join(cache, 'fetching-'))
  writeFileSync(path.join(partial, file), bytes)
  const unpacked = spawnSync('tar', ['-xzf', file, 'vale'], { cwd: partial, stdio: 'inherit' })
  if (unpacked.status !== 0) throw new Error(`Unpacking ${file} failed.`)
  rmSync(path.join(partial, file))
  if (existsSync(path.dirname(command))) rmSync(partial, { recursive: true })
  else renameSync(partial, path.dirname(command))
  return command
}

const vale = await findVale()
const args = process.argv.slice(2)

/**
 * What remark-punctuation puts right in Markdown has to be found in Fluent, where nothing does, and
 * the right form left alone. Only the rules that are on for Fluent and off for Markdown count.
 */
const checkPunctuation = async () => {
  const { kept, samples } = await import('../test/punctuation.samples.js')
  const settings = readFileSync(path.join(root, 'vale/FairGarden/.vale.ini'), 'utf8')
  const [pages, messages] = settings.split(/^\[(?=.*\.ftl)/m)
  const off = (section) => new Set([...section.matchAll(/^(\S+) = NO$/gm)].map(([, rule]) => rule))
  const marks = off(pages).difference(off(messages))

  const folder = mkdtempSync(path.join(tmpdir(), 'fg-vale-'))
  try {
    const lines = samples.flatMap(([typed, shown]) => [
      { text: typed, isTyped: true },
      { text: shown, isTyped: false },
    ])
    for (const text of kept) lines.push({ text, isTyped: false })
    writeFileSync(path.join(folder, 'en.ftl'), lines.map(({ text }, at) => `line-${at} = ${text}\n`).join(''))
    writeFileSync(path.join(folder, '.vale.ini'), `StylesPath = ${path.join(root, 'vale/FairGarden/styles')}\nMinAlertLevel = suggestion\n\n${settings}`)
    const { stdout, stderr } = spawnSync(vale, ['--no-global', '--output=JSON', 'en.ftl'], { cwd: folder, encoding: 'utf8' })
    if (!stdout) fail(`Vale couldn't check the samples: ${stderr}`)
    const alerts = (JSON.parse(stdout)['en.ftl'] ?? []).filter((alert) => marks.has(alert.Check))
    const wrong = lines.flatMap(({ text, isTyped }, at) => {
      const checks = alerts.filter((alert) => alert.Line === at + 1).map((alert) => alert.Check)
      if (isTyped === checks.length > 0) return []
      return [isTyped ? `not found in Fluent: ${text}` : `found in Fluent, though it is right: ${text} (${checks.join(', ')})`]
    })
    console.log(wrong.length ? wrong.join('\n') : ` ${lines.length} lines of Fluent agree with remark-punctuation, by ${marks.size} rules`)
    return wrong.length === 0
  } finally {
    rmSync(folder, { recursive: true })
  }
}

if (args[0] === 'test') {
  const { status } = spawnSync(vale, ['--no-global', 'test', 'vale/FairGarden/styles'], { cwd: root, stdio: 'inherit' })
  process.exit((await checkPunctuation()) ? (status ?? 1) : 1)
}

/** The index of a section is written by the docs from its pages, so .vale.ini has no rule for it. */
const GENERATED = /^docs\/app\/\(lib\)\/[^/]+\/page\.mdx$/

const listed = args.length === 0
const listFiles = () => {
  const git = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'Readme.md', 'docs/app/*.mdx', 'docs/app/*types.md', 'vale/*.md'], {
    cwd: root,
    encoding: 'utf8',
  })
  if (git.status !== 0) fail(`Git couldn't list the pages: ${git.stderr ?? git.error?.message}`)
  return git.stdout.split('\0').filter((file) => file && !GENERATED.test(file) && existsSync(path.join(root, file)))
}
const files = listed ? listFiles() : args.map((file) => path.relative(root, path.resolve(file)))
if (files.length === 0) fail('There are no pages to check.')
for (const file of files) {
  if (!existsSync(path.join(root, file))) fail(`There is no ${file}.`)
  if (!/\.mdx?$/.test(file)) fail(`No rule covers ${file}: only Markdown and MDX are checked here.`)
  if (GENERATED.test(file)) fail(`${file} is written by the docs from the pages in its folder. Check those.`)
}

const run = spawnSync(vale, ['--no-global', '--output=JSON', ...(listed ? [] : ['--minAlertLevel=suggestion']), ...files], {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 256 * 1024 * 1024,
})
if (run.error) fail(`Vale couldn't run: ${run.error.message}`)

let found
try {
  found = JSON.parse(run.stdout)
} catch {
  // Vale says what is wrong with a rule or with its configuration in words.
  console.error(run.stdout || run.stderr)
  process.exit(1)
}

// Vale fails on an error alone. Here a warning counts too, so that none piles up.
let failures = 0
for (const [file, alerts] of Object.entries(found)) {
  for (const alert of alerts) {
    if (alert.Severity !== 'suggestion') failures += 1
    console.log(`${file}:${alert.Line}:${alert.Span[0]}  ${alert.Severity}  ${alert.Message}  ${alert.Check}`)
  }
}
console.log(failures ? `\n${failures} to change, in ${files.length} files.` : `The writing style of ${files.length} files is right.`)
process.exit(failures ? 1 : 0)
