'use strict'

// Time in the drawings runs monotonically through the shots. The output uses
// integer frames for cuts and impacts. Only the drawings change speed.
const { assert } = require('./story.cjs')
const EPS = 1e-8
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
function numeric(v, label, min = 0, max = Number.MAX_SAFE_INTEGER) {
  assert(Number.isFinite(v) && v >= min && v <= max, label + ' 超出范围或不是数字')
  return v
}

// Monotone Hermite interpolation of [art seconds, output frame]. The harmonic
// mean at a knot limits the slope to twice the slower adjacent interval.
function curve(points, linear = new Set()) {
  const last = points.length - 1
  const slopes = points.slice(1).map(([x, y], i) => {
    const [px, py] = points[i]
    assert(x - px > EPS && Number.isSafeInteger(y) && y > py, '时间锚点倒序或被压到同一帧')
    return (y - py) / (x - px)
  })
  const tangent = points.map((_, i) => {
    if (i === 0) return slopes[0]
    if (i === last) return slopes[last - 1]
    return 2 / (1 / slopes[i - 1] + 1 / slopes[i])
  })
  return (art) => {
    if (art <= 0) return 0
    if (art >= points[last][0]) return points[last][1]
    let lo = 0,
      hi = last
    while (hi - lo > 1) {
      const mid = Math.floor((hi + lo) / 2)
      if (points[mid][0] > art) hi = mid
      else lo = mid
    }
    const [x0, y0] = points[lo],
      [x1, y1] = points[hi]
    const h = x1 - x0,
      u = (art - x0) / h
    if (linear.has(x0)) return y0 + (y1 - y0) * u
    return (
      y0 +
      (y1 - y0) * u * u * (3 - 2 * u) +
      h * u * (1 - u) * ((1 - u) * tangent[lo] - u * tangent[hi])
    )
  }
}

function manualPoints(anchors, total, fps) {
  assert(Array.isArray(anchors), 'anchors 需要二维数组')
  const points = []
  for (const pair of anchors) {
    assert(Array.isArray(pair) && pair.length === 2, '每个锚点需要原画秒和成片秒')
    let art = numeric(pair[0], '锚点原画秒', 0, total + EPS)
    if (Math.abs(art - total) < EPS) art = total
    const film = numeric(pair[1], '锚点成片秒')
    if (art === 0) assert(film === 0, '时间轴必须从零开始')
    points.push([art, Math.round(film * fps)])
  }
  if (!points.length || points[0][0] !== 0) points.unshift([0, 0])
  if (points.at(-1)[0] !== total) points.push([total, Math.round(total * fps)])
  return points
}

function selectHit(analysis, fps, start, end, target, sync) {
  const duration = end - start
  const guard = Math.ceil(duration * 0.16)
  const inside = (n) => n >= start + guard && n <= end - guard
  if (!inside(target) || !(analysis?.confidence >= 0.3 && analysis.confidence <= 1)) return null
  if (sync === 'climax' && Number.isFinite(analysis.climax)) {
    const frame = Math.round(analysis.climax * fps)
    if (inside(frame)) return { frame, source: 'climax' }
  }
  const reach = Math.min(fps * 0.32, 0.2 * duration)
  let best = null
  for (const [source, candidates] of [
    ['beat', analysis.beats],
    ['accent', analysis.peaks],
  ]) {
    if (!Array.isArray(candidates)) continue
    for (const item of candidates) {
      if (!Number.isFinite(item?.time) || !Number.isFinite(item.strength) || item.strength < 0.2)
        continue
      const frame = Math.round(item.time * fps)
      const d = Math.abs(frame - target)
      if (!inside(frame) || d > reach) continue
      const score = Math.min(1, item.strength) + (source === 'beat' ? 0.12 : 0) - d / reach
      if (!best || score > best.score) best = { frame, source, score }
    }
  }
  return best
}

function buildClock(doc, analysis = null) {
  assert(isObject(doc) && Array.isArray(doc.shots) && doc.shots.length, '缺少 shots')
  const { fps = 30, anchors = [] } = doc
  assert(Number.isSafeInteger(fps) && fps > 0, 'fps 应为正整数')
  let total = 0
  const shots = doc.shots.map((s, i) => {
    const name = '镜头 ' + (i + 1)
    assert(isObject(s), name + ' 需要对象')
    const { sync = 'beat', hit = 0.55 } = s
    assert(['beat', 'climax', 'lock'].includes(sync), name + ' sync 不支持')
    const start = total
    total += numeric(s.seconds, name + ' seconds', 1 / fps)
    return {
      start,
      end: total,
      artHit: start + s.seconds * numeric(hit, name + ' hit', 0, 1),
      sync,
    }
  })
  const points = manualPoints(anchors, total, fps)
  const manual = anchors.length > 0
  const project = curve(points)
  const frames = points.at(-1)[1]
  const origins = []
  // A manual map owns the whole edit. Without one, pin every scene boundary
  // before snapping actions so one scene never steals frames from another.
  const boundaries = [0, ...shots.map((s) => Math.round(project(s.end)))]
  const extra = []
  const fixedSegments = []
  for (const [i, shot] of shots.entries()) {
    const { start, artHit, sync } = shot
    const a = boundaries[i],
      b = boundaries[i + 1]
    assert(b > a, '镜头 ' + (i + 1) + ' 重排后不足一帧')
    if (i && !points.some(([x]) => Math.abs(x - start) < EPS)) extra.push([start, a])
    const target = clamp(Math.round(project(artHit)), a, b - 1)
    const fixed = manual || sync === 'lock' || artHit === start || artHit === shot.end
    const pick = fixed ? null : selectHit(analysis, fps, a, b, target, sync)
    if (pick) extra.push([artHit, pick.frame])
    // Keep fixed shots linear, even if either neighbour snaps to a beat.
    if (!manual && !pick) fixedSegments.push(start)
    origins.push(manual ? 'manual' : sync === 'lock' ? 'locked' : pick?.source || 'fixed')
  }
  const knots = points.concat(extra).sort((a, b) => a[0] - b[0])
  const renderFrame = curve(knots, new Set(fixedSegments))
  const cuts = shots.map(({ artHit }, i) => {
    const start = boundaries[i],
      end = boundaries[i + 1]
    return { start, end, hit: clamp(Math.round(renderFrame(artHit)), start, end - 1) }
  })
  const report = {
    fps,
    frames,
    seconds: frames / fps,
    artSeconds: total,
    manual,
    cuts: cuts.map((c, i) => ({ ...c, source: origins[i] })),
    anchors: knots.map(([x, y]) => [x, y / fps]),
  }
  function artAt(sec) {
    assert(Number.isFinite(sec), '成片时间无效')
    const frame = sec * fps
    if (frame <= 0) return 0
    if (frame >= frames) return total
    let lo = 0,
      hi = total
    for (let i = 0; i < 48; i++) {
      const mid = (lo + hi) / 2
      if (renderFrame(mid) < frame) lo = mid
      else hi = mid
    }
    return (lo + hi) / 2
  }
  function clockAt(art) {
    assert(Number.isFinite(art), '原画时间无效')
    return renderFrame(art) / fps
  }
  return { frames, artAt, clockAt, cuts, report }
}

// Build one graph for analysis and muxing. All boundaries are sample indices
// after resampling. Each input interval is half-open and must exist in full.
function audioPlan(spec = {}, sourceDuration, filmSeconds) {
  assert(isObject(spec), '音频选项需要对象')
  const rate = 48000
  const sample = (v, key) => Math.round(rate * numeric(v, key, 0, Number.MAX_SAFE_INTEGER / rate))
  const available = sample(sourceDuration, '源音轨时长')
  const count = sample(filmSeconds, '成片时长')
  assert(available && count, '音频和成片须有正时长')
  const { offset = 0, gain = 0, fade = Math.min(0.08, filmSeconds), join } = spec
  const first = sample(offset, 'offset'),
    tail = sample(fade, 'fade')
  numeric(gain, 'gain', -60, 0)
  assert(tail <= count, '淡出超过成片长度')
  const segments = []
  function trim(begin, length) {
    const end = begin + length
    assert(end <= available && length > 0, '音源长度不足，请调整选段或剪辑时长')
    segments.push([begin, end])
    return 'atrim=start_sample=' + begin + ':end_sample=' + end + ',asetpts=N/SR/TB'
  }
  let filter = '[0:a:0]aformat=sample_rates=48000:channel_layouts=stereo,'
  let overlap = 0
  if (join != null) {
    assert(isObject(join), 'join 需要 at、from 和 overlap')
    const at = sample(join.at, 'join.at')
    const second = sample(join.from, 'join.from')
    overlap = sample(join.overlap, 'join.overlap')
    assert(overlap >= 2 && at + overlap <= count, '音频交叉淡化范围无效')
    filter += 'asplit=2[head][tail];[head]' + trim(first, at + overlap) + '[a];'
    filter += '[tail]' + trim(second, count - at) + '[b];'
    filter += '[a][b]acrossfade=ns=' + overlap + ':c1=tri:c2=tri'
  } else filter += trim(first, count)
  if (gain) filter += ',volume=' + gain + 'dB'
  if (tail) filter += ',afade=t=out:ss=' + (count - tail) + ':ns=' + tail
  filter += '[mix]'
  const report = { sampleRate: rate, samples: count, segments, overlap, fadeSamples: tail, gain }
  return { filter, report }
}
module.exports = { buildClock, audioPlan }
