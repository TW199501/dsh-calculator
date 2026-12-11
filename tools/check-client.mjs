/**
 * Client contract and behaviour checks: the browser artifact is a single
 * script, so the parser and keypad blocks are extracted by their markers and
 * the module is loaded into a VM the same way the browser module table does.
 *
 * Run from anywhere: `node tools/check-client.mjs`.
 */
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const same = (actual, expected, message) => assert.equal(JSON.stringify(actual), JSON.stringify(expected), message)

/* 1. Evaluator. */
const start = source.indexOf('/* calc-evaluator:start */')
const end = source.indexOf('/* calc-evaluator:end */')
assert.ok(start >= 0 && end > start, 'evaluator markers present')
const evaluator = new Function(`${source.slice(start, end)}
return { evaluateExpression, formatResult, evaluatorErrorKey, normalizeExpression };`)()

const cases = [
  ['1+2*3', 7], ['(12 + 8) * 3.5', 70], ['2^3^2', 512], ['-2^2', -4], ['2^-2', 0.25],
  ['10/4', 2.5], ['7%3', 1], ['(1+2)*(3+4)/7', 3], ['.5 + .5', 1], ['  4  ', 4],
  ['2--3', 5], ['+5', 5], ['−3 + 1', -2], ['３＋４', 7], ['3.5 × 2', 7], ['9 ÷ 4', 2.25],
]
for (const [input, want] of cases) {
  assert.equal(evaluator.evaluateExpression(input), want, `evaluate ${JSON.stringify(input)}`)
}

const failures = [
  ['1/0', 'divide-by-zero'], ['5%0', 'divide-by-zero'], ['1+', 'syntax'], ['1.2.3', 'syntax'],
  ['abc', 'syntax'], ['()', 'syntax'], ['', 'syntax'], ['2(3)', 'syntax'], ['1e3', 'syntax'], ['9^9999', 'overflow'],
]
for (const [input, want] of failures) {
  assert.throws(() => evaluator.evaluateExpression(input), (error) => error.message === want, `failure ${JSON.stringify(input)}`)
}
assert.equal(evaluator.evaluatorErrorKey(new Error('divide-by-zero')), 'errorDivideByZero')
assert.equal(evaluator.evaluatorErrorKey(new Error('overflow')), 'errorOverflow')
assert.equal(evaluator.evaluatorErrorKey(new Error('syntax')), 'errorSyntax')

const formats = [
  [0.1 + 0.2, '0.3'], [1 / 3, '0.333333333333'], [1e15, '1e+15'], [1.234567890123e15, '1.234568e+15'],
  [1e-10, '1e-10'], [999999999999999, '1e+15'], [Number.MAX_SAFE_INTEGER, '9.007199e+15'], [-0, '0'],
  [70, '70'], [2.5, '2.5'],
]
for (const [value, want] of formats) {
  assert.equal(evaluator.formatResult(value), want, `format ${value}`)
}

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

const operatorResults = { divide: 3, multiply: 12, minus: 4, plus: 8, power: 36 }
for (const [area, want] of Object.entries(operatorResults)) {
  const key = KEYPAD.find((entry) => entry.area === area)
  assert.equal(evaluator.evaluateExpression(`6 ${key.insert} 2`), want, `operator ${area} evaluates`)
}
const percentKey = KEYPAD.find((key) => key.area === 'pct')
assert.equal(evaluator.evaluateExpression(`7 ${percentKey.insert} 3`), 1, 'percent key is a remainder')
const openKey = KEYPAD.find((key) => key.area === 'open')
const closeKey = KEYPAD.find((key) => key.area === 'close')
assert.equal(evaluator.evaluateExpression(`${openKey.insert}1 + 2${closeKey.insert} * 3`), 9, 'parenthesis keys build a grouped expression')

assert.equal(appendKey('12', '3'), '123')
assert.equal(appendKey('12', '.'), '12.')
assert.equal(appendKey('12.', '.'), '12.', 'second decimal point in the same number is ignored')
assert.equal(appendKey('12.5+3', '.'), '12.5+3.', 'a new number may start a decimal point')
assert.equal(appendKey('12+', '.'), '12+.', 'a trailing operator allows a decimal point')
assert.equal(appendKey('1.2+', '5'), '1.2+5')

assert.ok(source.includes('record(event.detail > 0)'), 'equals refocuses only for pointer presses')
assert.ok(source.includes('record(true)'), 'form submit refocuses the field')
assert.ok(!source.includes("h('output'"), 'the result is not a second live region')
assert.ok(source.includes("role: 'status'"), 'feedback keeps one stable live role')

/* 3. Load the artifact and exercise its registrations, dictionaries and history. */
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
  'keyMultiply', 'keyDivide', 'keyMinus', 'keyPlus', 'keyDecimal', 'keyEquals', 'copied', 'copyFailed',
  'historyTitle', 'clearHistory', 'historyEmpty', 'historyNote', 'statusEmpty', 'statusRecorded',
  'statusDuplicate', 'errorSyntax', 'errorDivideByZero', 'errorOverflow', 'reuse',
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
assert.ok(locale[2]['zh-TW'].keyClear.includes('AC'), 'AC accessible name contains its visible text in zh-TW')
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
same(injected.hooks.history.getSnapshot(), [], 'history starts empty')
let notifications = 0
const stop = injected.hooks.history.subscribe(() => { notifications += 1 })
assert.equal(injected.pushEntry('1 + 1', '2'), true)
assert.equal(injected.pushEntry('2 + 2', '4'), true)
same(injected.hooks.history.getSnapshot(), [
  { expression: '2 + 2', value: '4' },
  { expression: '1 + 1', value: '2' },
], 'newest entry first')
const afterFirst = notifications
assert.equal(injected.pushEntry('2 + 2', '4'), false, 'newest duplicate is ignored')
assert.equal(notifications, afterFirst, 'duplicate publishes nothing')
for (let index = 0; index < 30; index += 1) injected.pushEntry(`x${index}`, String(index))
assert.equal(injected.hooks.history.getSnapshot().length, 20, 'history is capped')
injected.clearHistory()
same(injected.hooks.history.getSnapshot(), [], 'clear empties the history')
stop()

console.log('all calculator checks passed:', cases.length, 'evaluations,', failures.length, 'failures,', formats.length, 'formats,', KEYPAD.length, 'keys,', referenceKeys.length, 'dictionary keys')
