'use strict'
const test = require('node:test'),
  assert = require('node:assert/strict')
const fs = require('node:fs'),
  path = require('node:path'),
  canvas = require('@napi-rs/canvas')
const { resolveFonts } = require('../lib/fonts.cjs')
const old = process.env.EXPLAINER_FONT
test.beforeEach(() => {
  delete process.env.EXPLAINER_FONT
})
test.afterEach(() => {
  if (old === undefined) delete process.env.EXPLAINER_FONT
  else process.env.EXPLAINER_FONT = old
})
function registry(names, blank = false) {
  let ch = ''
  return {
    GlobalFonts: { families: names.map((family) => ({ family })) },
    createCanvas: () => ({
      getContext: () => ({
        clearRect() {},
        fillText(s) {
          ch = s
        },
        getImageData: () => ({ data: Buffer.from(blank ? 'same' : ch) }),
      }),
    }),
  }
}
test('system families and single-family fallback', () => {
  const win = ['SimSun', 'Noto Serif SC', 'Microsoft YaHei', 'SimHei']
  assert.deepEqual(resolveFonts(registry(win)), { serif: win[1], sans: win[2] })
  for (const name of ['PingFang SC', 'Noto Sans CJK SC', 'Noto Serif CJK SC', '微软雅黑'])
    assert.deepEqual(resolveFonts(registry([name])), { serif: name, sans: name })
  for (const lib of [registry(['Arial']), registry(['SimSun'], true)])
    assert.throws(() => resolveFonts(lib), /EXPLAINER_FONT/)
})
test('custom path with spaces takes precedence and registers once', (t) => {
  const lib = registry(['SimSun']),
    file = path.resolve('a folder', 'font test.ttf')
  process.env.EXPLAINER_FONT = file
  t.mock.method(fs, 'statSync', (p) => ({ isFile: () => p === file }))
  let calls = 0,
    alias
  lib.GlobalFonts.registerFromPath = (p, n) => {
    assert.equal(p, file)
    calls++
    alias = n
    return {}
  }
  lib.GlobalFonts.has = (n) => n === alias
  const result = resolveFonts(lib)
  assert.deepEqual(result, { serif: alias, sans: alias })
  assert.deepEqual(resolveFonts(lib), result)
  assert.equal(calls, 1)
})
test('invalid override fails instead of silently falling back', () => {
  for (const file of [__dirname, __filename, path.join(__dirname, 'missing typeface.ttf')]) {
    process.env.EXPLAINER_FONT = file
    assert.throws(() => resolveFonts(canvas), /EXPLAINER_FONT.*Noto/)
  }
})
