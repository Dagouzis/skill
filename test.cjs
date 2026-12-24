'use strict'
// Pure behavioral tests. Run from the project directory with node --test test.cjs.
// Event lists represent times in seconds. No media, fonts, canvas or FFmpeg are involved.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { compile, subtitle } = require('./lib/story.cjs')
const { synchronize } = require('./lib/sync.cjs')

function compare(overrides = {}) {
  return {
    type: 'compare',
    seconds: 2,
    title: '变化 {delta}',
    from: 10,
    to: 8,
    unit: '件',
    caption: '从 {from} 到 {to}',
    ...overrides,
  }
}
function story(shots = [compare()], props = {}) {
  return {
    id: 'TestClip',
    fps: 24,
    title: '虚构项目',
    sources: ['虚构数字，仅用于测试'],
    data: {},
    shots,
    ...props,
  }
}
function timeline() {
  return compile(
    story([
      compare({ sync: 'lock' }),
      compare({
        sfx: [
          { id: 'first', at: 0 },
          { id: 'attached', at: 'hit' },
          { id: 'fixed', at: 0.5 },
        ],
      }),
      {
        type: 'trend',
        seconds: 2,
        values: [1, 5, 2],
        labels: ['甲', '乙', '丙'],
        focus: 1,
        unit: '件',
        title: '峰值',
        caption: '回落到 {to} 件',
        sync: 'climax',
        sfx: [{ id: 'last', at: 'hit' }],
      },
    ]),
  )
}
const beat = (time, strength = 1) => ({ time, strength })

test('changing a single input updates the counts, chart, captions and SRT together', () => {
  const script = story(
    [
      {
        type: 'host',
        seconds: 1,
        title: '仓库',
        caption: '初始 {stock} 箱',
        kicker: '库存',
        icon: 'box',
      },
      {
        type: 'chain',
        seconds: 1,
        title: '到货',
        caption: '送来 {batch} 箱',
        steps: ['原有 {stock} 箱', '到货 {batch} 箱'],
      },
      compare({ type: 'count', icon: 'box', unit: '箱', from: 'stock', to: 'peak' }),
      {
        type: 'trend',
        seconds: 2,
        title: '出库 {sent} 箱',
        values: ['stock', 'peak', 'left'],
        labels: ['开仓', '进货', '打烊'],
        caption: '剩 {to} 箱，变化 {pct}',
        unit: '箱',
      },
    ],
    {
      title: '期末 {left} 箱',
      data: { left: ['-', 'peak', 'sent'], peak: ['+', 'stock', 'batch'], stock: 5, batch: 6, sent: 2 },
    },
  )
  const a = compile(script)
  script.data.batch = 9
  const b = compile(script)
  assert.deepEqual(a.shots[3].values, [5, 11, 9])
  assert.equal(a.shots[3].caption, '剩 9 箱，变化 80%')
  assert.deepEqual(b.shots[3].values, [5, 14, 12])
  assert.equal(b.title, '期末 12 箱')
  assert.equal(b.shots[1].steps[1], '到货 9 箱')
  assert.equal(b.shots[2].to, 14)
  assert.equal(b.shots[2].title, '变化 9')
  assert.match(subtitle(b), /剩 12 箱，变化 140%/)
  assert.doesNotMatch(subtitle(b), /[{}]|到货 6 箱|剩 9 箱/)
})

test('a different subject uses fractional prices and separate percentage bases', () => {
  const run = (price) =>
    compile(
      story(
        [
          compare({ unit: '元', from: 'oldPrice', to: 'price', caption: '单价 {to}，变动 {pct}' }),
          compare({
            type: 'count',
            icon: 'bowl',
            unit: '碗',
            from: ['/', 'budget', 'oldPrice'],
            to: ['/', 'budget', 'price'],
            caption: '能买 {to} 碗，变化 {pct}',
          }),
        ],
        { data: { oldPrice: 10, price, budget: 100 } },
      ),
    )
  assert.deepEqual(
    run(12.5).shots.map((s) => s.caption),
    ['单价 12.5，变动 25%', '能买 8 碗，变化 -20%'],
  )
  assert.deepEqual(
    run(20).shots.map((s) => s.caption),
    ['单价 20，变动 100%', '能买 5 碗，变化 -50%'],
  )
})

test('zero or negative baseline never invents a percentage; valid quantity limits are inclusive', () => {
  const q = compare({ type: 'count', icon: 'person', from: 0, to: 20 })
  const result = compile(story([q, compare({ from: -3, to: -2 })]))
  assert.deepEqual(
    result.shots.map((s) => s.pct),
    [null, null],
  )
  assert.equal(result.shots[0].delta, 20)
  assert.throws(() => compile(story([{ ...q, caption: '{pct}' }])), /pct/)
  for (const to of [-1, 2.2, 21]) assert.throws(() => compile(story([{ ...q, to }])))
})

test('reject malformed, undefined, cyclic, overflowing or unsafe data before rendering', () => {
  for (const data of [
    { v: ['/', 9, 0] },
    { x: 'unknown' },
    { x: 'y', y: 'x' },
    { x: Infinity },
    { x: NaN },
    { x: ['**', 2, 3] },
    { x: ['+', 1] },
    { x: ['*', 100000, 100000] },
    { pct: 5 },
    { x: 'constructor' },
  ])
    assert.throws(() => compile(story(undefined, { data })))
  for (const patch of [
    { id: '../output' },
    { sources: [] },
    { fps: 29.97 },
    { shots: [] },
    { titel: 'typo' },
  ])
    assert.throws(() => compile(story(undefined, patch)))
  for (const patch of [
    { type: 'invalid' },
    { seconds: 0.49 },
    { seconds: 90.01 },
    { sync: 'loose' },
    { caption: '{undefined}' },
    { caption: '双\n行' },
    { caption: '字'.repeat(43) },
    { focus: 0 },
    { unknown: true },
  ])
    assert.throws(() => compile(story([compare(patch)])))
})

test('trend labels, focus and lengths must match a drawable series', () => {
  const curve = {
    type: 'trend',
    seconds: 1,
    title: '走势',
    caption: '变化 {delta}',
    unit: '滴',
    values: [10, 15, 8],
    labels: ['早', '午', '晚'],
  }
  assert.equal(compile(story([curve])).shots[0].focus, 2)
  for (const patch of [
    { focus: 0 },
    { focus: 1.5 },
    { focus: 3 },
    { labels: ['早'] },
    { values: [1], labels: ['早'] },
    { values: Array(13).fill(1), labels: Array(13).fill('A') },
  ])
    assert.throws(() => compile(story([{ ...curve, ...patch }])))
})

test('sound times use the actual rounded frame interval and safe asset IDs', () => {
  const cue = (at, db = -10, id = 'click') => compile(story([compare({ sfx: [{ at, db, id }] })]))
  assert.equal(cue(47 / 24, -48).cues[0].frame, 47)
  assert.equal(cue(0, 0).cues[0].frame, 0)
  for (const at of [-0.001, 1.999, 2, Infinity, '0.5']) assert.throws(() => cue(at))
  assert.throws(() => cue(1, 1))
  assert.throws(() => cue(1, -49))
  assert.throws(() => cue(1, 0, '../outside'))
})

test('a manual absolute hit overrides a detected peak but preserves duration, SRT and explicit SFX times', () => {
  const p = timeline(),
    before = subtitle(p)
  const cut = p.shots.map((s) => [s.start, s.frames])
  const events = { climax: 5.125, beats: [beat(3), beat(5.25)] }
  synchronize(p, events, 4.75)
  assert.equal(p.shots[2].hitSource, 'manual')
  assert.equal(p.shots[2].hit, 18)
  assert.deepEqual(
    p.cues.map((q) => q.frame),
    [48, 72, 60, 114],
  )
  synchronize(p, events, 5.25)
  assert.deepEqual(
    p.cues.map((q) => q.frame),
    [48, 72, 60, 126],
  )
  assert.deepEqual(
    p.shots.map((s) => [s.start, s.frames]),
    cut,
  )
  assert.equal(p.frames, 144)
  assert.equal(subtitle(p), before)
})

test('one climax only; manual hits must leave room to show the rest of an interior trend', () => {
  const peak = compare({ sync: 'climax' })
  assert.throws(() => compile(story([peak, peak])), /高潮/)
  assert.throws(() => synchronize(compile(story()), null, 1), /hit/)
  for (const t of [0, 4.01, 5.6, 6, NaN]) assert.throws(() => synchronize(timeline(), null, t), /hit/)
  assert.equal(synchronize(timeline(), { climax: 5 }).shots[2].hitSource, 'climax')
  assert.equal(synchronize(timeline(), { climax: 1, beats: [beat(4.88)] }).shots[2].hitSource, 'beat')
})

test('lock ignores events; a local strong beat wins over a weak neighbor, while distant beats cannot pull a normal shot', () => {
  const before = synchronize(timeline(), null)
  const p = synchronize(timeline(), {
    beats: [beat(1), beat(3.083, 0.12), beat(3.167, 0.98), beat(3.95)],
  })
  assert.deepEqual(p.shots[0], before.shots[0])
  assert.deepEqual(p.shots[0].pulses, [])
  assert.equal(p.shots[1].hit, 28)
  assert.equal(p.shots[1].hitSource, 'beat')
  assert.equal(p.cues[1].frame, 76)
  assert.equal(synchronize(timeline(), { beats: [beat(2.45)] }).shots[1].hitSource, 'fixed')
  assert.equal(synchronize(timeline(), { peaks: [beat(3)] }).shots[1].hitSource, 'accent')
})

test('beats near cuts stay in bounds after quantization, never duplicate at a cut or extend the clip', () => {
  const p = compile(story([compare({ seconds: 1 }), compare({ seconds: 1 })]))
  synchronize(p, { beats: [beat(0.999), beat(1.999, 0.4)] })
  for (const s of p.shots)
    for (const pulse of s.pulses)
      assert.ok(Number.isInteger(pulse.f) && pulse.f >= 0 && pulse.f < s.frames)
  assert.deepEqual(
    p.shots.flatMap((s) => s.pulses.map((x) => s.start + x.f)),
    [24],
  )
  assert.equal(p.frames, 48)
})

test('silence and no analysis use the same deterministic timing, even after a previous sync', () => {
  const p = timeline()
  synchronize(p, { beats: [beat(3)], climax: 5 })
  synchronize(p, { beats: [], peaks: [], climax: null })
  assert.deepEqual(p, synchronize(timeline(), null))
  assert.ok(p.shots.every((s) => s.hitSource === 'fixed' && s.pulses.length === 0))
  for (const cue of p.cues.filter((q) => q.follow))
    assert.equal(cue.frame, p.shots[cue.shot].start + p.shots[cue.shot].hit)
})

test('SRT rounds absolute frame timestamps at minute and hour boundaries without gaps', () => {
  const first = compare({ seconds: 59 + 23 / 24, caption: '一' })
  const second = compare({ seconds: 0.5, caption: '二' })
  assert.equal(
    subtitle(compile(story([first, second]))),
    '1\n00:00:00,000 --> 00:00:59,958\n一\n\n2\n00:00:59,958 --> 00:01:00,458\n二\n',
  )
  for (const fps of [24, 25, 30]) {
    const p = compile(story([...Array(40).fill(compare({ seconds: 90 })), second], { fps }))
    const end = fps === 25 ? '520' : '500'
    assert.ok(subtitle(p).endsWith('41\n01:00:00,000 --> 01:00:00,' + end + '\n二\n'))
  }
})

test('flow distributes only available objects and derives the caption', () => {
  const shot = {
    type: 'flow',
    icon: 'book',
    seconds: 4,
    labels: ['送来', '上架', '留下'],
    title: '每分钟',
    unit: '本',
    from: 6,
    to: 4,
    caption: '还剩 {rest} 本',
  }
  assert.equal(compile(story([shot])).shots[0].caption, '还剩 2 本')
  assert.equal(compile(story([{ ...shot, to: 0 }])).shots[0].rest, 6)
  assert.throws(() => compile(story([{ ...shot, to: 7 }])), /分流/)
})
test('a silent input does not create music cues', () => {
  const result = require('./lib/pulse.cjs').analyze(new Float32Array(12000 * 5), 12000)
  assert.deepEqual(result, { bpm: null, confidence: 0, beats: [], peaks: [], climax: null })
})
test('the shipped examples compile and return their own result', () => {
  const lib = compile(require('./examples/library.json'))
  assert.equal(lib.frames, 480)
  assert.equal(lib.shots[1].rest, 2)
  assert.equal(lib.shots[3].values[lib.shots[3].focus], 10)
  assert.equal(lib.shots[4].pct, '-60%')
  assert.equal(compile(require('./examples/warehouse.json')).shots.at(-1).pct, '-25%')
})
