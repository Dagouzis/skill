'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { compile, sounds, json, validID } = require('../lib/story.cjs')
const root = path.resolve(__dirname, '../assets')
const book = compile(require('../examples/library.json'))

test('the offline example resolves every cue to the bundled CC0 effects', () => {
  const manifest = json(path.join(root, 'manifest.json'))
  const cues = sounds(book, root)
  assert.equal(cues.length, 5)
  assert.deepEqual(cues.map((x) => x.id).sort(), manifest.audio_sfx.map((x) => x.id).sort())
  for (const { id, file } of cues) {
    assert.equal(path.basename(file), id + '.ogg')
    assert.equal(fs.readFileSync(file).subarray(0, 4).toString(), 'OggS')
    assert.match(
      fs.readFileSync(path.join(path.dirname(file), 'LICENSE.txt'), 'utf8'),
      /Creative Commons Zero, CC0/,
    )
  }
})
test('a silent story has no dependency on an asset directory', () => {
  assert.deepEqual(
    sounds(compile(require('../examples/warehouse.json')), path.join(root, 'missing')),
    [],
  )
  assert.throws(() => sounds({ cues: [{ id: 'unknown' }] }, root), /unknown/)
})
test('file identifiers cannot refer to platform devices or relative paths', () => {
  for (const id of ['..', '/name', 'CON', 'prn', 'con.txt', 'LPT1', 'cOm9', 'Nul', 'ab\\cd', null]) {
    assert.equal(validID(id), false)
    assert.throws(() => compile({ ...require('../examples/warehouse.json'), id }))
  }
  assert.equal(validID('my-Story_02'), true)
})
