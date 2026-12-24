'use strict'
// Offline analysis, no decoder, side effects, or synthetic beat markers.
const clamp = (x) => Math.min(1, Math.max(0, x))
const round = (x) => Math.round(x * 1000) / 1000
const empty = () => ({ bpm: null, confidence: 0, beats: [], peaks: [], climax: null })
function quantile(values, q) {
  const sorted = Array.from(values).sort((a, b) => a - b)
  return sorted[Math.floor((sorted.length - 1) * q)] || 0
}

// Reuse a radix-2 FFT and a Hann window for all frames, 10 ms hop.
function features(samples, rate) {
  const hop = Math.round(rate / 100),
    hz = rate / hop
  const n = 2 ** Math.round(Math.log2(0.043 * rate))
  const count = 1 + Math.floor((samples.length - n) / hop)
  const flux = new Float32Array(count),
    energy = new Float32Array(count)
  const vec = () => new Float64Array(n)
  const re = vec(),
    im = vec(),
    cs = vec(),
    sn = vec(),
    win = vec(),
    rev = new Uint32Array(n)
  const band = new Uint8Array(n / 2),
    sums = new Float64Array(24),
    last = [sums.slice(), sums.slice()]
  const scale = 2 / (n * n * 0.375),
    limit = Math.min(rate / 2, 5700)
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n
    cs[i] = Math.cos(a)
    sn[i] = -Math.sin(a)
    win[i] = 0.5 - 0.5 * cs[i]
    rev[i] = (rev[i >> 1] >> 1) | (i & 1 ? n >> 1 : 0)
    if (i < n / 2)
      band[i] = Math.min(
        23,
        Math.floor((24 * Math.log1p((i * rate) / n / 120)) / Math.log1p(limit / 120)),
      )
  }
  for (let f = 0; f < count; f++) {
    const start = f * hop
    let mean = 0
    for (let j = 0; j < n; j++) mean += samples[start + j]
    mean /= n
    for (let j = 0; j < n; j++) re[rev[j]] = (samples[start + j] - mean) * win[j]
    im.fill(0)
    for (let step = 2; step <= n; step *= 2) {
      const half = step >> 1,
        delta = n / step
      for (let j = 0; j < n; j += step)
        for (let k = 0; k < half; k++) {
          const a = j + k,
            b = a + half,
            v = k * delta
          const x = cs[v] * re[b] - sn[v] * im[b],
            y = sn[v] * re[b] + cs[v] * im[b]
          re[b] = re[a] - x
          im[b] = im[a] - y
          re[a] += x
          im[a] += y
        }
    }
    sums.fill(0)
    for (let k = 1; k < n / 2 && (k * rate) / n <= limit; k++)
      sums[band[k]] += (re[k] * re[k] + im[k] * im[k]) * scale
    let rise = 0,
      total = 0
    const prior = last[f & 1]
    for (let k = 0; k < 24; k++) {
      total += sums[k]
      const v = Math.log1p(65 * Math.sqrt(sums[k]))
      rise += Math.max(0, v - prior[k]) * (k < 6 ? 1.3 : 1)
      prior[k] = v
    }
    energy[f] = total
    if (f >= 2) flux[f] = rise // log spectral flux over 20 ms
  }
  return { flux, energy, hz, offset: (n / 2 - hop) / rate }
}

function pick(flux, energy, hz) {
  const n = flux.length,
    candidates = []
  let maximum = 0
  for (const e of energy) if (e > maximum) maximum = e
  const gate = Math.max(1e-5, maximum * 1e-5) // -50 dBFS and relative floor
  if (maximum < gate) return []
  const radius = Math.round(0.42 * hz)
  for (let i = 2; i < n - 1; i++) {
    const x = flux[i]
    if (x < 0.36 || x < flux[i - 1] || x <= flux[i + 1] || energy[i] < gate) continue
    let s = 0,
      ss = 0,
      num = 0
    for (let j = Math.max(2, i - radius); j <= Math.min(n - 1, i + radius); j++) {
      if (Math.abs(j - i) <= 3) continue
      const v = flux[j]
      s += v
      ss += v * v
      num++
    }
    if (!num) continue
    const mu = s / num,
      sigma = Math.sqrt(Math.max(0, ss / num - mu * mu))
    if (x < Math.max(mu * 2.1 + 0.12, mu + 1.15 * sigma)) continue
    candidates.push({ i, weight: x - mu })
  }
  const ref = quantile(
    candidates.map((p) => p.weight),
    0.95,
  )
  const kept = []
  for (const p of candidates) {
    p.strength = round(clamp(p.weight / ref))
    if (p.strength < 0.12) continue
    const prev = kept.at(-1)
    if (prev && p.i - prev.i < hz * 0.135) {
      if (p.weight > prev.weight) kept[kept.length - 1] = p
    } else kept.push(p)
  }
  return kept
}

// Normalized onset autocorrelation and double-period support. Each accepted
// beat must have neighboring onsets, never extrapolate over empty sections.
function tempo(peaks, n, hz) {
  const none = { bpm: null, confidence: 0, beats: [] }
  if (peaks.length < 5) return none
  const env = new Float32Array(n)
  for (const p of peaks)
    for (let j = -5; j <= 5; j++) {
      if (p.i + j >= 0 && p.i + j < n) env[p.i + j] += p.strength * Math.exp((-j * j) / 6)
    }
  const lo = Math.ceil((60 * hz) / 188),
    hi = Math.floor((60 * hz) / 60)
  const ac = new Float64Array(hi * 2 + 4)
  let total = 0
  for (const x of env) total += x * x
  for (let lag = lo - 1; lag < ac.length; lag++) {
    let sum = 0
    for (let i = lag; i < n; i++) sum += env[i] * env[i - lag]
    ac[lag] = sum / total
  }
  const base = quantile(ac.subarray(lo, hi + 1), 0.5)
  const score = (k) => 0.78 * ac[k] + 0.22 * ac[2 * k]
  let lag = lo
  for (let k = lo + 1; k <= hi; k++) if (score(k) > score(lag)) lag = k
  const y = score(lag),
    l = score(lag - 1),
    r = score(lag + 1)
  if (y < 0.18 || y - base < 0.1) return none
  const period = lag + Math.max(-0.5, Math.min(0.5, (0.5 * (l - r)) / (l - 2 * y + r || 1)))
  const beats = [],
    tol = Math.max(3.2, period * 0.085)
  for (let k = 0; k < peaks.length; k++) {
    const p = peaks[k]
    let support = 0
    for (const side of [-1, 1])
      for (let j = k + side; j >= 0 && j < peaks.length; j += side) {
        const d = Math.abs(peaks[j].i - p.i)
        if (d > 2 * period + tol) break
        if (Math.abs(d - period) <= tol) support += 1
        else if (Math.abs(d - 2 * period) <= tol) support += 0.45
      }
    if (support < 1) continue
    const prev = beats.at(-1)
    if (prev && p.i - prev.i < period * 0.7) {
      if (prev.weight < p.weight) beats[beats.length - 1] = p
    } else beats.push(p)
  }
  const confidence = clamp((y - base) / 0.52) * clamp((beats.length - 2) / 6)
  if (beats.length < 5 || confidence < 0.3) return none
  return { bpm: Math.round((600 * hz) / period) / 10, confidence: round(confidence), beats }
}

// Compare a local baseline against both halves of a sustained new level.
// A loud isolated transient does not by itself qualify.
function climaxOf(peaks, energy, hz) {
  const half = Math.round(0.62 * hz),
    span = 2 * half,
    n = energy.length
  const active = energy.filter((x) => x >= 1e-5)
  if (!peaks.length || active.length < half) return null
  const ref = quantile(active, 0.8),
    db = new Float32Array(n),
    smooth = Math.round(0.15 * hz)
  let rolling = 0
  for (let i = 0; i < n; i++) {
    rolling += energy[i] - (i >= smooth ? energy[i - smooth] : 0)
    db[i] = Math.min(
      4,
      Math.max(-15, 10 * Math.log10(Math.max(1e-12, rolling / Math.min(i + 1, smooth)) / ref)),
    )
  }
  function mean(start, len) {
    let s = 0
    for (let i = start; i < start + len; i++) s += db[i]
    return s / len
  }
  let best = null,
    bestScore = -Infinity
  for (const p of peaks) {
    const i = p.i
    if (p.strength < 0.34 || i < span || i + span + smooth > n) continue
    const pre = mean(i - span, span),
      post1 = mean(i + smooth, half),
      post2 = mean(i + smooth + half, half)
    const floor = Math.min(post1, post2),
      lift = floor - pre
    if (lift < 1.1 || floor < -7) continue
    const score = p.strength * 3.5 + 0.54 * Math.min(10, lift) + 0.46 * floor + (1.6 * i) / n
    if (score > bestScore) {
      best = p
      bestScore = score
    }
  }
  return best
}

function analyze(samples, sampleRate) {
  if (!(samples instanceof Float32Array)) throw new TypeError('Expected mono Float32Array')
  if (!Number.isFinite(sampleRate) || sampleRate < 4000 || sampleRate > 192000)
    throw new RangeError('Invalid sample rate')
  if (samples.length < 0.2 * sampleRate) return empty()
  let max = 0
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) throw new RangeError('Non-finite PCM sample')
    max = Math.max(max, Math.abs(samples[i]))
  }
  if (max < 0.003) return empty()
  const { flux, energy, hz, offset } = features(samples, sampleRate)
  const peaks = pick(flux, energy, hz)
  if (!peaks.length) return empty()
  const grid = tempo(peaks, flux.length, hz),
    hit = climaxOf(peaks, energy, hz)
  const mark = (p) => ({ time: round(p.i / hz + offset), strength: p.strength })
  return {
    bpm: grid.bpm,
    confidence: grid.confidence,
    beats: grid.beats.map(mark),
    peaks: peaks.map(mark),
    climax: hit ? mark(hit).time : null,
  }
}

module.exports = { analyze }
