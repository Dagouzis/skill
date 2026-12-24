'use strict'
const cp = require('node:child_process')
const { assert } = require('./story.cjs')
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const base = { host: 0.36, chain: 0.65, flow: 0.73, count: 0.69, trend: 0.76, compare: 0.56 }
function synchronize(plan, music, manual) {
  const fps = plan.fps,
    beats = music?.beats ?? [],
    peaks = music?.peaks ?? []
  const climax = music?.climax
  if (manual != null)
    assert(
      plan.shots.some((s) => s.sync === 'climax'),
      '--hit 需指定带 sync=climax 的镜头',
    )
  for (const s of plan.shots) {
    const isPeak = s.sync === 'climax',
      nf = s.frames
    const anchor = s.type === 'trend' ? 0.12 + (0.69 * s.focus) / (s.values.length - 1) : base[s.type]
    const target = s.start + Math.round((nf - 1) * anchor)
    const bounds = [
      s.start + Math.ceil(nf * 0.16),
      s.start + Math.floor(nf * (s.type === 'trend' && s.focus < s.values.length - 1 ? 0.74 : 0.84)),
    ]
    const valid = (x) => x >= bounds[0] && x <= bounds[1]
    const frameOf = (time) => Math.round(time * fps)
    let f = clamp(target, ...bounds),
      source = 'fixed'
    if (isPeak && manual != null) {
      f = frameOf(manual)
      assert(
        valid(f),
        '--hit 应落在 ' +
          (bounds[0] / fps).toFixed(3) +
          '–' +
          (bounds[1] / fps).toFixed(3) +
          ' 秒的可演出区间。可调整该镜前后的分镜时长。',
      )
      source = 'manual'
    } else if (isPeak && Number.isFinite(climax) && valid(frameOf(climax))) {
      f = frameOf(climax)
      source = 'climax'
    } else if (s.sync !== 'lock') {
      const tolerance = isPeak ? nf : fps * 0.32
      const choices = []
      for (const [list, id] of [
        [beats, 'beat'],
        [peaks, 'accent'],
      ]) {
        for (const x of list) {
          const frame = frameOf(x.time),
            distance = Math.abs(frame - target)
          if (!valid(frame) || distance > tolerance) continue
          choices.push({
            frame,
            id,
            score:
              x.strength + (id === 'beat' ? 0.1 : 0) - ((isPeak ? 0.53 : 0.78) * distance) / tolerance,
          })
        }
      }
      const pick = choices.sort((a, b) => b.score - a.score)[0]
      if (pick) {
        f = pick.frame
        source = pick.id
      }
    }
    s.hit = f - s.start
    s.hitSource = source
    s.pulses =
      s.sync === 'lock'
        ? []
        : beats
            .filter((x) => frameOf(x.time) >= s.start && frameOf(x.time) < s.start + s.frames)
            .map((x) => ({ f: frameOf(x.time) - s.start, w: x.strength }))
  }
  for (const q of plan.cues) if (q.follow) q.frame = plan.shots[q.shot].start + plan.shots[q.shot].hit
  return plan
}
function decode(ff, file, offset, duration) {
  const rate = 12000
  const r = cp.spawnSync(
    ff,
    [
      '-v',
      'error',
      '-ss',
      String(offset),
      '-i',
      file,
      '-map',
      '0:a:0',
      '-t',
      String(duration),
      '-vn',
      '-ac',
      '1',
      '-ar',
      String(rate),
      '-f',
      'f32le',
      'pipe:1',
    ],
    { windowsHide: true, maxBuffer: Math.max(2e6, Math.ceil(duration * rate * 4) + 1e6) },
  )
  if (r.error) throw r.error
  assert(r.status === 0 && r.stdout.length > 0, '所选文件没有可读的音频区间')
  const a = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 4))
  const result = require('./pulse.cjs').analyze(a, rate)
  return { ...result, offset, usedSeconds: a.length / rate }
}
module.exports = { synchronize, decode }
