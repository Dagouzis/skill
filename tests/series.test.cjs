'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const cp = require('node:child_process')
const api = require('../kit.cjs')
const { validate, plan } = require('../lib/episode.cjs')
const { makeRenderer } = require('../lib/illustrate.cjs')
const { subtitle } = require('../lib/story.cjs')
const example = require('../examples/boxes.json')
const cli = path.resolve(__dirname, '../series.cjs')
function temp(t) {
  const parent = fs.realpathSync(os.tmpdir())
  const dir = fs.mkdtempSync(path.join(parent, 'explainer-v2-'))
  t.after(() => {
    if (
      path.dirname(dir) === parent &&
      fs.realpathSync(dir) === dir &&
      fs.lstatSync(dir).isDirectory()
    )
      fs.rmSync(dir, { recursive: true, maxRetries: 3 })
  })
  return dir
}
function run(cwd, ...args) {
  return cp.spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 90000,
  })
}
test('a fresh example renders all five settings and has aligned sound cues', () => {
  const doc = validate(example),
    { clock, p, warnings } = plan(doc)
  assert.equal(clock.frames, 1020)
  assert.deepEqual(warnings, [])
  assert.equal(new Set(p.shots.map((s) => s.scene)).size, 5)
  const draw = makeRenderer(api.loadCanvas(), doc, clock, 480)
  for (const [i, c] of clock.cuts.entries()) {
    const a = Buffer.from(draw(i, c.hit).data()),
      b = Buffer.from(draw(i, c.end - 7).data())
    assert.notDeepEqual(a, b)
    assert.deepEqual(Buffer.from(draw(i, c.hit).data()), a)
  }
  assert.equal(p.cues.length, 7)
  assert.ok(p.cues.every((c) => clock.cuts.some((s) => s.hit === c.frame)))
  assert.equal(subtitle(p).trim().split('\n\n').length, doc.shots.length)
})
test('invalid stories stop before rendering', () => {
  for (const field of [
    { count: 7 },
    { mode: 'load' },
    { empty: 2 },
    { hit: 1 },
    { mode: 'miss' },
    { transition: 'wipe' },
    { typo: 1 },
    { caption: 'hi\nthere' },
  ])
    assert.throws(() => validate({ ...example, shots: [{ ...example.shots[0], ...field }] }))
  assert.throws(() => validate({ ...example, id: '../new' }))
  assert.throws(() => validate({ ...example, audio: { track: 'url' } }))
})
test('new, check, preview from a different directory with spaces, preserving edits', (t) => {
  const wd = temp(t),
    folder = 'a new show'
  const r = run(wd, 'new', 'Change', '--out', folder)
  assert.equal(r.status, 0, r.stderr)
  const input = path.join(wd, folder, 'Change.json')
  const doc = {
    ...JSON.parse(fs.readFileSync(input, 'utf8')),
    title: '邮票去哪儿',
    shots: [
      {
        scene: 'table',
        item: 'letter',
        count: 2,
        from: 0,
        seconds: 2,
        caption: '两封信',
        sign: '邮局',
      },
      { scene: 'street', item: 'ticket', count: 1, seconds: 2, caption: '一张票', sign: '售票处' },
    ],
    anchors: [
      [2, 2.2],
      [4, 4.4],
    ],
  }
  fs.writeFileSync(input, JSON.stringify(doc))
  assert.notEqual(run(wd, 'new', 'Change', '--out', folder).status, 0)
  assert.deepEqual(JSON.parse(fs.readFileSync(input, 'utf8')), doc)
  const checked = run(wd, 'check', input)
  assert.equal(checked.status, 0, checked.stderr)
  const prev = run(wd, 'preview', input)
  assert.equal(prev.status, 0, prev.stderr)
  const base = path.join(wd, 'output', 'runs'),
    out = path.join(base, fs.readdirSync(base)[0])
  const info = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json'), 'utf8'))
  assert.equal(info.frames, 132)
  assert.equal(info.cuts[0].end, 66)
  const lines = fs.readFileSync(path.join(out, 'captions.srt'), 'utf8').split('\n')
  assert.equal(lines[1], '00:00:00,000 --> 00:00:02,200')
  assert.equal(lines[5], '00:00:02,200 --> 00:00:04,400')
  assert.ok(fs.statSync(path.join(out, 'sheet-1.jpg')).size > 5000)
})
test(
  'actual 540p exports with and without sound, including a local media edit',
  { skip: process.env.EXPLAINER_SMOKE !== '1' },
  (t) => {
    const wd = temp(t),
      input = path.join(wd, 'cut.json')
    const d = { ...example, shots: [{ ...example.shots[0], seconds: 1.2 }] }
    const encode = (args) => {
      const result = run(wd, 'draft', input, ...args)
      assert.equal(result.status, 0, result.stderr)
      const dir = result.stdout
        .split(/\r?\n/)
        .find((v) => v.startsWith('Run: '))
        .slice(5)
      const report = JSON.parse(fs.readFileSync(path.join(dir, 'qa.json'), 'utf8'))
      return { dir, report, path: path.join(dir, report.file) }
    }
    fs.writeFileSync(input, JSON.stringify(d))
    const one = encode([])
    assert.equal(one.report.streams.length, 2)
    const { prepare } = require('../series.cjs')
    const normal = prepare(one.path, {}, 1.2)
    const soft = prepare(one.path, { audio: { gain: -60 } }, 1.2)
    assert.deepEqual(normal.analysis, soft.analysis)
    assert.notEqual(normal.edit.filter, soft.edit.filter)
    assert.equal(encode(['--no-sfx']).report.streams.length, 1)
    d.shots[0].seconds = 0.8
    d.audio = { join: { at: 0.3, from: 0.4, overlap: 0.12 } }
    fs.writeFileSync(input, JSON.stringify(d))
    const mixed = encode(['--bgm', one.path, '--no-sfx'])
    assert.equal(mixed.report.streams.length, 2)
    const tm = JSON.parse(fs.readFileSync(path.join(mixed.dir, 'timeline.json'), 'utf8'))
    assert.equal(tm.audio.overlap, 5760)
    assert.equal(tm.frames, 24)
  },
)

test('a full-length board reuses its audio files within Windows argument limits', () => {
  const { muxArgs } = require('../series.cjs')
  const file = 'asset path with spaces/'.repeat(10) + 'wood.ogg'
  const cues = Array.from({ length: 200 }, (_, i) => ({ file, frame: i * 60, db: -10 }))
  const args = muxArgs('in.mp4', 'final.mp4', { frames: 12000, fps: 30 }, cues, null)
  assert.equal(args.filter((a) => a === file).length, 1)
  assert.equal(args[args.indexOf('-map') + 1], '1:v:0')
  assert.ok(args.map((f) => JSON.stringify(f)).join(' ').length < 30000)
})
