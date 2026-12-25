'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { buildClock, audioPlan } = require('../lib/edit-clock.cjs')

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, [actual, expected].join(' vs '))
const beats = {
  confidence: 0.85,
  beats: [1.1, 3.2, 4.1, 5.35, 6.02].map((time) => ({ time, strength: 0.8 })),
  peaks: [{ time: 0.91, strength: 0.03 }],
  climax: 5.6,
}
const doc = {
  fps: 30,
  shots: [
    { seconds: 2, hit: 0.5, sync: 'beat' },
    { seconds: 2, sync: 'lock' },
    { seconds: 2, hit: 0.45, sync: 'climax' },
  ],
}

test('snaps poses in the requested shot, preserves locked action and cuts', () => {
  const clock = buildClock(doc, beats)
  assert.equal(clock.frames, 180)
  assert.deepEqual(clock.cuts, [
    { start: 0, end: 60, hit: 33 },
    { start: 60, end: 120, hit: 93 },
    { start: 120, end: 180, hit: 168 },
  ])
  assert.deepEqual(
    clock.report.cuts.map((c) => c.source),
    ['beat', 'locked', 'climax'],
  )
  close(clock.artAt(1.1), 1)
  close(clock.artAt(5.6), 4.9)
  for (let f = 60; f <= 120; f++) close(clock.artAt(f / 30), f / 30)
  assert.notEqual(buildClock(doc, { ...beats, climax: 2.5 }).report.cuts[2].source, 'climax')
})

test('no analysis, unreliable beats and distant events keep original timing', () => {
  for (const analysis of [
    null,
    { ...beats, confidence: 0.07 },
    { confidence: 0.7, beats: [{ time: 0.4, strength: 1 }], peaks: [] },
  ]) {
    const clock = buildClock(doc, analysis)
    assert.deepEqual(
      clock.cuts.map((s) => s.hit),
      [30, 93, 147],
    )
    for (let f = 0; f <= clock.frames; f++) close(clock.artAt(f / 30), f / 30)
  }
})

test('manual retiming can extend the ending, moves caption boundaries and round trips', () => {
  const anchors = [
    [0.5, 0.3],
    [2, 2.2],
    [3, 3],
    [4.5, 4.6],
    [6, 7.1],
  ]
  const input = { ...doc, anchors }
  const before = JSON.stringify(input)
  const c = buildClock(input, beats)
  assert.equal(JSON.stringify(input), before)
  assert.equal(c.frames, 213)
  assert.equal(c.cuts[1].start, 66)
  assert.equal(c.cuts.at(-1).end, 213)
  for (const [art, film] of anchors) {
    close(c.clockAt(art), film)
    close(c.artAt(film), art)
  }
  for (const [i, cut] of c.cuts.entries()) {
    close(c.artAt(cut.start / 30), i * 2)
    close(c.artAt(cut.end / 30), (i + 1) * 2)
    assert.ok(cut.start <= cut.hit && cut.hit < cut.end)
  }
  for (let f = 1; f <= c.frames; f++) {
    const t = f / 30
    assert.ok(c.artAt(t) > c.artAt((f - 1) / 30))
    close(c.clockAt(c.artAt(t)), t)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(c.report)), c.report)
})

test('short cuts use cumulative rounding and event frames stay in the shot', () => {
  const clock = buildClock({
    fps: 24,
    shots: Array.from({ length: 50 }, (_, i) => ({ seconds: 0.145, hit: i % 2 })),
  })
  assert.equal(clock.frames, Math.round(24 * 50 * 0.145))
  for (const [i, cut] of clock.cuts.entries()) {
    assert.equal(cut.start, i ? clock.cuts[i - 1].end : 0)
    assert.equal(cut.hit, i % 2 ? cut.end - 1 : cut.start)
  }
})

test('rejects malformed inputs, reversed or compressed cuts and anchors', () => {
  for (const anchors of [
    {},
    [[1]],
    [[0, 2]],
    [[-1, 1]],
    [[NaN, 0]],
    [
      [1, 1],
      [0.9, 2],
    ],
    [
      [1, 1],
      [1, 2],
    ],
    [
      [1, 1],
      [2, 0.99],
    ],
    [
      [1, 1],
      [1.1, 1.001],
    ],
    [[6.5, 7]],
    [[5, 7]],
    [[6, 0.034]],
  ])
    assert.throws(() => buildClock({ ...doc, anchors }))
  for (const shot of [
    { seconds: 0 },
    { seconds: 2, sync: 'x' },
    { seconds: 1, hit: 2 },
    { seconds: '2' },
  ])
    assert.throws(() => buildClock({ shots: [shot] }))
  assert.throws(() => buildClock({ shots: [] }))
  assert.throws(() => buildClock({ ...doc, fps: 0 }))
})

test('sample-accurate graph aligns both sides of joins, without padding or looping', () => {
  const graph = audioPlan(
    {
      offset: 0.1,
      gain: -2,
      join: {
        at: 2.25,
        from: 11 + 1 / 48000,
        overlap: 0.375,
      },
    },
    16,
    6,
  )
  const r = graph.report
  assert.equal(r.samples, 288000)
  assert.equal(r.overlap, 18000)
  assert.equal(r.fadeSamples, 3840)
  assert.deepEqual(r.segments, [
    [4800, 130800],
    [528001, 708001],
  ])
  assert.equal(r.segments.reduce((n, [a, b]) => n + b - a, 0) - r.overlap, r.samples)
  const direct = audioPlan({ offset: 0.4, fade: 0 }, 4, 3.6)
  assert.equal(direct.report.fadeSamples, 0)
  assert.deepEqual(direct.report.segments, [[19200, 192000]])
  assert.equal(direct.report.overlap, 0)
})

test('rejects missing samples and invalid mix inputs before encoding', () => {
  const join = { at: 2, from: 6 + 1 / 48000, overlap: 0.2 }
  for (const spec of [
    { offset: -1 },
    { offset: 4 + 1 / 48000 },
    { gain: 0.1 },
    { fade: 7 },
    { gain: '1dB' },
    { join },
    { join: { ...join, from: 1, overlap: 0 } },
    { join: { ...join, from: 1, at: 5.9 } },
    { join: { ...join, at: NaN } },
    { join: { ...join, from: 1 }, offset: 9 },
  ])
    assert.throws(() => audioPlan(spec, 10, 6))
  assert.throws(() => audioPlan({}, Infinity, 6))
  assert.throws(() => audioPlan({}, 10, 0))
})

test(
  'FFmpeg retains exact sample positions across a splice',
  {
    skip: process.env.EXPLAINER_SMOKE !== '1',
  },
  () => {
    const { execFileSync } = require('node:child_process')
    const rate = 48000
    const raw = Buffer.alloc(5 * rate * 8)
    // Two isolated impulses mark unblended positions, one in each source range.
    const mark = (frame, channel) => raw.writeFloatLE(0.25, frame * 8 + 4 * channel)
    mark(19200 + 3, 0)
    mark(182400 + 1, 1)
    const { filter } = audioPlan(
      {
        offset: 0.2,
        fade: 0,
        join: { at: 1, from: 3.4, overlap: 0.3 },
      },
      5,
      2.1,
    )
    const data = execFileSync(
      process.env.FFMPEG_PATH || 'ffmpeg',
      [
        '-v',
        'error',
        '-f',
        'f32le',
        '-ar',
        String(rate),
        '-ac',
        '2',
        '-i',
        'pipe:0',
        '-filter_complex',
        filter,
        '-map',
        '[mix]',
        '-f',
        'f32le',
        'pipe:1',
      ],
      { input: raw, windowsHide: true, maxBuffer: raw.length, timeout: 20000 },
    )
    assert.equal(data.length, 100800 * 8)
    close(data.readFloatLE((9600 + 3) * 8), 0.25)
    close(data.readFloatLE((67200 + 1) * 8 + 4), 0.25)
  },
)
