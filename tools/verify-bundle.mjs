/**
 * Static invariants for the calculator bundle: manifest wiring, the Loader
 * patch, locale display metadata, icon constraints, and the Client artifact's
 * identity and registration entry points.
 *
 * Run from anywhere: `node tools/verify-bundle.mjs`. Exits non-zero when any
 * group fails and lists every problem it found.
 */
import fs from 'node:fs'
import path from 'node:path'

const here = import.meta.dirname
const root = path.resolve(here, '..')
const problems = []
const fail = message => problems.push(message)

const read = relative => fs.readFileSync(path.join(root, relative), 'utf8')
const exists = relative => fs.existsSync(path.join(root, relative))

const LANGUAGE_ID = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u

// --- manifest -----------------------------------------------------------------
let manifest
try {
  manifest = JSON.parse(read('package.json'))
} catch (error) {
  fail(`package.json: ${error.message}`)
}

if (manifest) {
  if (manifest.type !== 'module') fail('package.json: type must be "module"')
  if (typeof manifest.name !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/u.test(manifest.name)) {
    fail(`package.json: unexpected package name ${JSON.stringify(manifest.name)}`)
  }
  if (typeof manifest.version !== 'string' || !SEMVER.test(manifest.version)) {
    fail(`package.json: unexpected version ${JSON.stringify(manifest.version)}`)
  }
  if (manifest.license !== 'MIT') fail('package.json: license must be "MIT"')
  if (typeof manifest.description !== 'string' || manifest.description.trim() === '') {
    fail('package.json: description must be a non-empty string')
  }
  if (typeof manifest.repository?.url !== 'string' || !manifest.repository.url.startsWith('git+https://github.com/')) {
    fail('package.json: repository.url must be a git+https GitHub URL')
  }

  const exports = manifest.exports ?? {}
  for (const [subpath, target] of Object.entries({
    '.': './index.js',
    './client': './client.js',
    './locale/*.json': './locale/*.json',
    './icon': './icon.svg',
  })) {
    if (exports[subpath] !== target) fail(`package.json: exports["${subpath}"] must be "${target}"`)
  }

  const patch = manifest.dsh?.bundle?.patch
  if (typeof patch !== 'string' || !patch) fail('package.json: dsh.bundle.patch is missing')
  else if (!exists(patch.replace(/^\.\//u, ''))) fail(`package.json: patch file ${patch} does not exist`)

  const client = manifest.dsh?.client
  if (client?.platform !== 'web') fail('package.json: dsh.client.platform must be "web"')
  for (const dependency of [
    '@deepseek-ai/dsh-client-locale',
    '@deepseek-ai/dsh-client-ui-layout',
    '@deepseek-ai/dsh-client-ui-sidebar',
  ]) {
    if (!Array.isArray(client?.inject) || !client.inject.includes(dependency)) {
      fail(`package.json: dsh.client.inject must list ${dependency}`)
    }
  }

  for (const entry of [
    'index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'LICENSE',
    'locale/en.json', 'locale/zh.json', 'locale/zh-TW.json',
  ]) {
    if (!exists(entry)) fail(`package.json: missing resource ${entry}`)
  }
  for (const entry of manifest.files ?? []) {
    if (entry.includes('*')) continue
    if (!exists(entry)) fail(`package.json: files entry ${entry} does not exist`)
  }
  if ((manifest.files ?? []).some(entry => entry.startsWith('tools') || entry.startsWith('tests') || entry.startsWith('.github'))) {
    fail('package.json: tooling must stay out of the packed files list')
  }
}

// --- Loader patch -------------------------------------------------------------
if (exists('cordis.patch.yml')) {
  const patch = read('cordis.patch.yml')
  const name = manifest?.name
  if (!/^- insert:/mu.test(patch)) fail('cordis.patch.yml: expected a top-level "- insert:" list')
  if (!/id: calculator/mu.test(patch)) fail('cordis.patch.yml: expected the "calculator" row id')
  if (name && !patch.includes(`name: '${name}'`)) fail(`cordis.patch.yml: does not insert ${name}`)
}

// --- locale metadata ----------------------------------------------------------
const localeDir = path.join(root, 'locale')
let localeFiles = []
try {
  localeFiles = fs.readdirSync(localeDir).filter(file => file.endsWith('.json'))
} catch (error) {
  fail(`locale/: ${error.message}`)
}
if (!localeFiles.includes('en.json')) fail('locale/en.json is required for display metadata')
for (const file of localeFiles) {
  const language = file.slice(0, -'.json'.length)
  if (!LANGUAGE_ID.test(language)) fail(`locale/${file}: filename must be a language id`)
  let parsed
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(localeDir, file), 'utf8'))
  } catch (error) {
    fail(`locale/${file}: ${error.message}`)
    continue
  }
  for (const field of ['title', 'description']) {
    const value = parsed?.meta?.[field]
    if (typeof value !== 'string' || value.trim() === '') fail(`locale/${file}: meta.${field} must be a non-empty string`)
    else if (/[\u200B\uFEFF]/u.test(value)) fail(`locale/${file}: meta.${field} contains a zero-width space or BOM`)
  }
  if (parsed?.meta?.detail !== undefined) {
    const detail = parsed.meta.detail
    if (typeof detail !== 'string' || !/\.(?:md|markdown)$/u.test(detail)) fail(`locale/${file}: meta.detail must name a Markdown file`)
    else if (!exists(detail)) fail(`locale/${file}: meta.detail file ${detail} does not exist`)
  }
}
for (const required of ['en.json', 'zh.json', 'zh-TW.json']) {
  if (!localeFiles.includes(required)) fail(`locale/: missing ${required}`)
}

// --- icon ---------------------------------------------------------------------
if (exists('icon.svg')) {
  const icon = read('icon.svg')
  const bytes = fs.statSync(path.join(root, 'icon.svg')).size
  if (bytes > 256 * 1024) fail(`icon.svg: ${bytes} bytes exceeds the 256 KiB icon limit`)
  if (!/^<svg[\s>]/u.test(icon.trimStart())) fail('icon.svg: must start with an <svg> root element')
  if (!icon.trimEnd().endsWith('</svg>')) fail('icon.svg: must end with </svg>')
  if (!/viewBox="[^"]+"/u.test(icon)) fail('icon.svg: missing a viewBox')
  for (const forbidden of ['<script', '<style', '<foreignObject', '<image', '<animate', 'onload=', 'onclick=']) {
    if (icon.includes(forbidden)) fail(`icon.svg: must not contain ${forbidden}`)
  }
  if (/<text[\s>]/u.test(icon)) fail('icon.svg: draw lettering as paths instead of <text>')
}

// --- client half --------------------------------------------------------------
if (exists('client.js')) {
  const client = read('client.js')
  const loadedId = /id:\s*'([^']+)'/u.exec(client)?.[1]
  if (!loadedId) fail('client.js: no __ModuleLoader__.load({ id }) found')
  else if (manifest?.name && loadedId !== manifest.name) {
    fail(`client.js: module id ${loadedId} must equal the package name ${manifest.name}`)
  }
  for (const marker of ['calc-evaluator:start', 'calc-evaluator:end', 'calc-keypad:start', 'calc-keypad:end']) {
    if (!client.includes(`/* ${marker} */`)) fail(`client.js: missing the ${marker} marker`)
  }
  for (const registration of ["ctx.slots.inject('main'", "ctx.slots.inject('sidebar.panellist'"]) {
    if (!client.includes(registration)) fail(`client.js: expected ${registration}`)
  }
  try {
    // Parse-only: never executes the module body.
    new Function(client)
  } catch (error) {
    fail(`client.js: ${error.message}`)
  }
}

// --- report -------------------------------------------------------------------
if (problems.length > 0) {
  console.error(`verify-bundle: ${problems.length} problem(s)`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}
console.log(`verify-bundle: ok (${manifest.name}@${manifest.version}, ${localeFiles.length} locale files)`)
