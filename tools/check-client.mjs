/**
 * Client contract and behaviour checks: the browser artifact is a single
 * script, so the parser/keypad blocks are extracted by their markers and the
 * module is loaded into a VM the same way the browser module table does.
 *
 * Run from anywhere: `node tools/check-client.mjs`.
 */
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const same = (actual, expected, message) => assert.equal(JSON.stringify(actual), JSON.stringify(expected), message)

/* 1. Evaluator: percentages, mod, operator spellings, errors and display. */
const start = source.indexOf('/* calc-evaluator:start */')
const end = source.indexOf('/* calc-evaluator:end */')
assert.ok(start >= 0 && end > start, 'evaluator markers present')
const evaluator = new Function(`${source.slice(start, end)}
return { evaluateExpression, formatDisplay, formatCompact, describeCalculatorError, DEFAULT_SETTINGS, CalculatorError };`)()

const cases = [
  ['5%', 0.05],
  ['105*5%', 5.25],
  ['105x5%', 5.25],
  ['105X5%', 5.25],
  ['105×5%', 5.25],
  ['100+5%', 105],
  ['100-5%', 95],
  ['200/5%', 4000],
  ['10 mod 3', 1],
  ['10 MOD 3', 1],
  ['50% * 2', 1],
  ['(1+2)*3', 9],
  ['2^3^2', 512],
  ['-2^2', -4],
  ['2^-2', 0.25],
  ['.5 + .5', 1],
  ['−3 + 1', -2],
  ['2--3', 5],
  ['9 ÷ 4', 2.25],
  ['100 ＋ 5％', 105],
  ['１０５＊５％', 5.25],
  ['1/3', 1 / 3],
  ['0.1+0.2', 0.1 + 0.2],
]
for (const [input, want] of cases) {
  assert.equal(evaluator.evaluateExpression(input).value, want, `evaluate ${JSON.stringify(input)}`)
}

const displays = [
  ['105 × 5%', '105 × 5%', '105 × 0.05'],
  ['105x5%', '105 × 5%', '105 × 0.05'],
  ['100+5%', '100 + 5%', '100 + 100 × 0.05'],
  ['10 mod 3', '10 mod 3', '10 mod 3'],
  ['(1+2)*3', '(1 + 2) × 3', '(1 + 2) × 3'],
  ['105*5%', '105 × 5%', '105 × 0.05'],
]
for (const [input, normalized, expanded] of displays) {
  const result = evaluator.evaluateExpression(input)
  assert.equal(result.normalized, normalized, `normalized ${input}`)
  assert.equal(result.expanded, expanded, `expanded ${input}`)
}

const failure = (input) => {
  try {
    evaluator.evaluateExpression(input)
  } catch (error) {
    return error
  }
  assert.fail(`expected ${JSON.stringify(input)} to fail`)
}
const errorCases = [
  ['abc', 'unexpected-char', { char: 'a', position: 1 }],
  ['1+', 'missing-operand', { position: 3 }],
  ['(1+2', 'expected-close-paren', { position: 5 }],
  ['1.2.3', 'number-format', { position: 4 }],
  ['1/0', 'divide-by-zero', { position: 2 }],
  ['10 mod 0', 'divide-by-zero', { position: 4 }],
  ['()', 'missing-operand', { position: 2 }],
  ['5%%', 'unexpected-token', { token: '%', position: 3 }],
  ['%5', 'missing-operand', { position: 1 }],
  ['1e3', 'unexpected-char', { char: 'e', position: 2 }],
  ['2(3)', 'unexpected-token', { token: '(', position: 2 }],
  ['9^9999', 'overflow', {}],
]
for (const [input, code, params] of errorCases) {
  const error = failure(input)
  assert.equal(error.code, code, `error code ${input}`)
  assert.deepEqual(error.params, params, `error params ${input}`)
}

const translations = (key, params) => `${key}:${JSON.stringify(params ?? {})}`
assert.equal(
  evaluator.describeCalculatorError({ code: 'unexpected-char', params: { char: 'a', position: 1 } }, translations),
  'errorUnexpectedChar:{"char":"a","position":1}',
)
assert.equal(
  evaluator.describeCalculatorError({ code: 'divide-by-zero', params: { position: 2 } }, translations),
  'errorDivideByZero:{"position":2}',
)
assert.equal(evaluator.describeCalculatorError({ code: 'overflow', params: {} }, translations), 'errorOverflow:{}')

const formats = [
  [0.1 + 0.2, { decimals: 'unlimited', rounding: 'half-up' }, '0.3'],
  [1 / 3, { decimals: 'unlimited', rounding: 'half-up' }, '0.333333333333'],
  [2.345, { decimals: 'two', rounding: 'half-up' }, '2.35'],
  [2.341, { decimals: 'two', rounding: 'ceil' }, '2.35'],
  [2.349, { decimals: 'two', rounding: 'floor' }, '2.34'],
  [-2.345, { decimals: 'two', rounding: 'half-up' }, '-2.35'],
  [-2.341, { decimals: 'two', rounding: 'ceil' }, '-2.34'],
  [-2.349, { decimals: 'two', rounding: 'floor' }, '-2.35'],
  [2.5, { decimals: 'integer', rounding: 'half-up' }, '3'],
  [2.4, { decimals: 'integer', rounding: 'half-up' }, '2'],
  [5.25, { decimals: 'one', rounding: 'half-up' }, '5.3'],
  [1.005, { decimals: 'two', rounding: 'half-up' }, '1.01'],
  [1.23456, { decimals: 'four', rounding: 'half-up' }, '1.2346'],
]
for (const [value, settings, want] of formats) {
  assert.equal(evaluator.formatDisplay(value, settings), want, `format ${value} ${JSON.stringify(settings)}`)
}
assert.equal(evaluator.formatDisplay(5.25, evaluator.DEFAULT_SETTINGS), '5.25')

/* 2. Keypad data and its CSS grid. */
const keypadStart = source.indexOf('/* calc-keypad:start */')
const keypadEnd = source.indexOf('/* calc-keypad:end */')
assert.ok(keypadStart >= 0 && keypadEnd > keypadStart, 'keypad markers present')
const { KEYPAD, appendKey } = new Function(`${source.slice(keypadStart, keypadEnd)}
return { KEYPAD, appendKey };`)()

assert.equal(KEYPAD.length, 22, '22 keys fill the 5x5 grid with two spans')
const areas = KEYPAD.map((key) => key.area)
assert.equal(new Set(areas).size, areas.length, 'grid area names are unique')
assert.equal(KEYPAD.filter((key) => key.action === 'equals').length, 1, 'one equals key')
assert.equal(KEYPAD.filter((key) => key.action === 'clear').length, 1, 'one AC key')
assert.equal(KEYPAD.filter((key) => key.action === 'backspace').length, 1, 'one backspace key')
assert.equal(KEYPAD.find((key) => key.area === 'pct').kind, 'operator', '% is styled as an operator')
assert.equal(KEYPAD.find((key) => key.area === 'pct').insert, '%', '% inserts a percentage postfix')
assert.equal(KEYPAD.find((key) => key.area === 'back').icon, 'backspace', 'backspace uses an inline icon')
assert.equal(KEYPAD.find((key) => key.area === 'back').label, undefined, 'backspace has no text label')
for (const key of KEYPAD) {
  const hasLabel = typeof key.label === 'string' && key.label.length > 0
  const hasIcon = key.icon !== undefined
  assert.equal(hasLabel !== hasIcon, true, `key ${key.area} has exactly one visible mark`)
  if (key.action === undefined) {
    assert.ok(typeof key.insert === 'string' && key.insert.length > 0, `key ${key.area} inserts something`)
  }
  if (/^[0-9]$/.test(key.label ?? '')) assert.equal(key.aria, undefined, `digit ${key.area} uses its visible name`)
  else assert.ok(key.aria !== undefined, `key ${key.area} has a localized accessible name`)
}

const cssSource = source.slice(source.indexOf('const CSS = `'), source.indexOf('`;', source.indexOf('const CSS = `')))
const areasSpec = cssSource.match(/grid-template-areas:([^;]+);/)
assert.ok(areasSpec !== null, 'grid-template-areas declared')
const rows = [...areasSpec[1].matchAll(/"([^"]+)"/g)].map((match) => match[1].trim().split(/\s+/))
assert.equal(rows.length, 5, 'five keypad rows')
for (const row of rows) assert.equal(row.length, 5, 'five keypad columns')
assert.deepEqual([...new Set(rows.flat())].sort(), [...new Set(areas)].sort(), 'CSS areas match keypad keys')
assert.equal(rows.flat().filter((name) => name === 'zero').length, 2, 'zero spans two columns')
assert.equal(rows.flat().filter((name) => name === 'equals').length, 3, 'equals spans three rows')
assert.ok(/\.dsh-calc-key:active\{background:var\(--dsw-alias-interactive-bg-active\);\}/.test(cssSource), 'keys have a pressed state')
assert.ok(cssSource.includes('--dsh-calc-accent:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary))'), 'operators use the app accent with a fallback')
assert.ok(cssSource.includes('touch-action:manipulation'), 'keys opt out of double-tap zoom')

assert.equal(appendKey('12', '3'), '123')
assert.equal(appendKey('12', '.'), '12.')
assert.equal(appendKey('12.', '.'), '12.', 'second decimal point in the same number is ignored')
assert.equal(appendKey('12.5+3', '.'), '12.5+3.', 'a new number may start a decimal point')
assert.equal(appendKey('12+', '.'), '12+.', 'a trailing operator allows a decimal point')
assert.equal(appendKey('1.2+', '5'), '1.2+5')

/* 3. Layout and page structure. */
assert.ok(cssSource.includes('grid-template-columns:minmax(0,1fr) minmax(260px,340px)'), 'two-column layout')
assert.ok(cssSource.includes('@media (max-width:900px)'), 'right column stacks below 900px')
assert.ok(cssSource.includes('.dsh-calc-sideInner'), 'calculation panel exists')
assert.ok(cssSource.includes('.dsh-calc-overlay'), 'settings dialog has a locked backdrop')
assert.ok(!source.includes("displayed ?? '—'"), 'the isolated em-dash placeholder is gone')
assert.ok(source.includes("className: 'dsh-calc-entry'"), 'history rows are rendered as entries')
assert.ok(source.includes('dsh-calc-entryStep'), 'entries show the expanded process')
assert.ok(source.includes("label: '%'"), 'percentage key exists')
assert.ok(source.includes('percentage %'), 'the subtitle mentions percentages')
assert.ok(source.includes('remainder mod'), 'the subtitle mentions mod')

/* 4. Load the artifact and exercise registrations, dictionaries and sources. */
let loaded = null
const sandbox = { window: { __ModuleLoader__: { load: (module) => { loaded = module } } } }
vm.runInNewContext(source, sandbox)
assert.equal(loaded.id, manifest.name, 'module id equals the package name')
const fakeReact = { createElement: (...args) => args }
const plugin = loaded.factory((specifier) => {
  assert.equal(specifier, 'react', 'artifact requires only React from the module table')
  return fakeReact
})
assert.deepEqual([...plugin.inject], ['slots', 'locale'])

const registrations = []
const ctx = {
  effect(fn) { const dispose = fn(); assert.equal(typeof dispose, 'function'); return dispose },
  locale: {
    register(namespace, dicts) { registrations.push(['locale', namespace, dicts]); return () => {} },
    bind(namespace) { return (key, params) => (params === undefined ? `${namespace}.${key}` : `${namespace}.${key}:${JSON.stringify(params)}`) },
  },
  slots: {
    inject(key, callback) { registrations.push(['inject', key]); callback(); return () => {} },
    register(options, component) { registrations.push(['register', { ...options, inject: undefined }, typeof component, options.inject]); return () => {} },
  },
}
plugin.apply(ctx)

const locale = registrations.find(([kind]) => kind === 'locale')
assert.equal(locale[1], 'calculator')
const referenceKeys = Object.keys(locale[2].en).sort()
const expectedKeys = [
  'panel', 'title', 'subtitle', 'inputLabel', 'placeholder', 'resultLabel', 'record', 'copyResult',
  'keypadLabel', 'keyClear', 'keyOpen', 'keyClose', 'keyBackspace', 'keyPercent', 'keyPower',
  'keyMultiply', 'keyDivide', 'keyMinus', 'keyPlus', 'keyDecimal', 'keyEquals',
  'processTitle', 'settingsLabel', 'clearAllLabel', 'copyEntryLabel',
  'historyEmpty', 'historyNote',
  'settingsTitle', 'decimalsLabel', 'decimalsInteger', 'decimalsOne', 'decimalsTwo', 'decimalsThree',
  'decimalsFour', 'decimalsUnlimited', 'roundingLabel', 'roundingHalfUp', 'roundingCeil', 'roundingFloor',
  'settingsNote', 'done',
  'statusEmpty', 'statusRecorded', 'statusDuplicate', 'copied', 'copyFailed', 'reuseEntry',
  'errorUnexpectedChar', 'errorMissingOperand', 'errorExpectedCloseParen', 'errorNumberFormat',
  'errorUnexpectedToken', 'errorDivideByZero', 'errorOverflow',
].sort()
assert.deepEqual(referenceKeys, expectedKeys, 'dictionary carries exactly the used keys')
for (const id of ['zh', 'zh-TW']) {
  assert.deepEqual(Object.keys(locale[2][id]).sort(), referenceKeys, `dictionary ${id} key parity`)
  for (const key of referenceKeys) assert.ok(locale[2][id][key].length > 0, `${id}.${key} non-empty`)
}
const placeholders = referenceKeys.filter((key) => locale[2].en[key].includes('{'))
for (const key of placeholders) {
  for (const id of ['en', 'zh', 'zh-TW']) {
    const tokens = [...locale[2][id][key].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
    assert.deepEqual(tokens, [...locale[2].en[key].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(), `${id}.${key} placeholders`)
  }
}
for (const key of KEYPAD) {
  if (key.aria === undefined) continue
  for (const id of ['en', 'zh', 'zh-TW']) assert.ok(locale[2][id][key.aria] !== undefined, `${id}.${key.aria} exists`)
}
assert.ok(locale[2].en.keyClear.includes('AC'), 'AC accessible name contains its visible text')
assert.equal(locale[2]['zh-TW'].keyPercent, '百分比', 'the percentage key is labelled as a percentage')
assert.ok(locale[2]['zh-TW'].subtitle.includes('mod'), 'the subtitle documents mod')
assert.deepEqual(registrations.filter(([kind]) => kind === 'inject').map(([, key]) => key), ['main', 'sidebar.panellist'])

const main = registrations.find(([kind, options]) => kind === 'register' && options.key !== undefined)
const panel = registrations.find(([kind, options]) => kind === 'register' && options.id !== undefined)
assert.equal(main[1].name, 'main')
assert.equal(main[1].key, 'calculator')
assert.equal(main[1].locale, 'calculator')
assert.equal(panel[1].name, 'sidebar.panellist')
assert.equal(panel[1].id, 'calculator', 'sidebar listing id addresses the matching main panel key')
assert.equal(panel[1].order, 20)
assert.equal(panel[1].locale, 'calculator')
assert.equal(panel[2], 'function', 'page component registered')
assert.equal(typeof panel[1].label(), 'string', 'label thunk resolves for the sidebar row')

const injected = main[3]()
assert.ok(injected.hooks && injected.hooks.history, 'history observable exposed as a hook source')
assert.ok(injected.hooks.settings, 'settings observable exposed as a hook source')
same(injected.hooks.history.getSnapshot(), [], 'history starts empty')
same(injected.hooks.settings.getSnapshot(), { decimals: 'unlimited', rounding: 'half-up' }, 'settings start at the defaults')
let notifications = 0
const stop = injected.hooks.history.subscribe(() => { notifications += 1 })
assert.equal(injected.pushEntry({ expression: '1 + 1', normalized: '1 + 1', expanded: '1 + 1', value: 2 }), true)
assert.equal(injected.pushEntry({ expression: '105 × 5%', normalized: '105 × 5%', expanded: '105 × 0.05', value: 5.25 }), true)
same(injected.hooks.history.getSnapshot(), [
  { expression: '105 × 5%', normalized: '105 × 5%', expanded: '105 × 0.05', value: 5.25, id: 2 },
  { expression: '1 + 1', normalized: '1 + 1', expanded: '1 + 1', value: 2, id: 1 },
], 'newest entry first with stable ids')
const afterFirst = notifications
assert.equal(injected.pushEntry({ expression: '105x5%', normalized: '105 × 5%', expanded: '105 × 0.05', value: 5.25 }), false, 'duplicate normalized entry is ignored')
assert.equal(notifications, afterFirst, 'duplicate publishes nothing')
for (let index = 0; index < 30; index += 1) {
  injected.pushEntry({ expression: `x${index}`, normalized: `x${index}`, expanded: `x${index}`, value: index })
}
assert.equal(injected.hooks.history.getSnapshot().length, 20, 'history is capped')
injected.clearHistory()
same(injected.hooks.history.getSnapshot(), [], 'clear empties the history')
stop()

let settingsNotifications = 0
const stopSettings = injected.hooks.settings.subscribe(() => { settingsNotifications += 1 })
injected.updateSettings({ decimals: 'two' })
same(injected.hooks.settings.getSnapshot(), { decimals: 'two', rounding: 'half-up' }, 'decimal places update')
injected.updateSettings({ rounding: 'ceil' })
same(injected.hooks.settings.getSnapshot(), { decimals: 'two', rounding: 'ceil' }, 'rounding updates')
injected.updateSettings({ decimals: 'bogus', rounding: 'floor' })
same(injected.hooks.settings.getSnapshot(), { decimals: 'two', rounding: 'floor' }, 'unknown decimal keys are ignored')
assert.equal(settingsNotifications, 3, 'only real changes publish')
assert.equal(evaluator.formatDisplay(5.256, injected.hooks.settings.getSnapshot()), '5.25', 'settings drive formatting (floor)')
stopSettings()

console.log('all calculator checks passed:', cases.length, 'evaluations,', errorCases.length, 'errors,', formats.length, 'formats,', KEYPAD.length, 'keys,', referenceKeys.length, 'dictionary keys')
