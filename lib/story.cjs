'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = (ok, why) => {
  if (!ok) throw new Error(why)
}
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
const fmt = (x) => Number(x.toFixed(2)).toString()
const safeNum = (x, where) => {
  assert(Number.isFinite(x) && Math.abs(x) <= 999999999, where + ' 数值无效或超出显示范围')
  return x
}
const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
function keys(obj, allowed, where) {
  assert(isObject(obj), where + ' 应为对象')
  for (const k of Object.keys(obj)) assert(allowed.split(' ').includes(k), where + ' 未知字段 ' + k)
}
function compute(data) {
  assert(isObject(data), 'data 应为对象')
  const env = Object.create(null),
    stack = new Set()
  function resolve(v, d = 0) {
    assert(d <= 48, '公式过深')
    if (typeof v === 'number') return safeNum(v, 'data')
    if (typeof v === 'string') {
      if (Object.hasOwn(env, v)) return env[v]
      assert(Object.hasOwn(data, v), '未知数据 ' + v)
      assert(!stack.has(v), '循环引用 ' + v)
      stack.add(v)
      env[v] = resolve(data[v], d + 1)
      stack.delete(v)
      return env[v]
    }
    assert(
      Array.isArray(v) && v.length === 3 && ['+', '-', '*', '/'].includes(v[0]),
      '公式应为 [运算符, 数字或键, 数字或键]',
    )
    const a = resolve(v[1], d + 1),
      b = resolve(v[2], d + 1)
    if (v[0] === '/') assert(b !== 0, '除数为零')
    const raw = v[0] === '+' ? a + b : v[0] === '-' ? a - b : v[0] === '*' ? a * b : a / b
    return safeNum(+raw.toPrecision(14), '公式')
  }
  for (const key of Object.keys(data)) {
    assert(
      /^[a-zA-Z][a-zA-Z0-9_]*$/.test(key) && !['from', 'to', 'delta', 'pct', 'rest'].includes(key),
      '数据键无效或被占用 ' + key,
    )
    resolve(key)
  }
  return { env, resolve }
}
const types = {
  host: 'icon kicker',
  count: 'icon from to unit',
  trend: 'values labels unit badge',
  chain: 'steps',
  flow: 'icon from to unit labels',
  compare: 'from to unit',
}
function validID(id) {
  return (
    typeof id === 'string' &&
    /^[a-zA-Z][A-Za-z0-9_-]{0,47}$/.test(id) &&
    !/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(id)
  )
}
function compile(story) {
  keys(story, 'id title sources fps data shots', '节目')
  assert(validID(story.id), 'id 需英文开头，限英文数字下划线或短横线')
  const fps = story.fps ?? 24
  assert([24, 25, 30].includes(fps), 'fps 支持 24、25 或 30')
  assert(
    Array.isArray(story.sources) &&
      story.sources.length &&
      story.sources.every((s) => typeof s === 'string' && s.trim()),
    '需写明资料来源或虚构演示',
  )
  const { env, resolve } = compute(story.data ?? {})
  assert(Array.isArray(story.shots) && story.shots.length > 0, '缺少镜头')
  let frames = 0
  function str(v, dict, n, where) {
    assert(typeof v === 'string' && v.trim() && !/[\r\n]/.test(v), where + ' 需单行文字')
    const s = v.replace(/\{([A-Za-z0-9_]+)\}/g, (_, k) => {
      assert(Object.hasOwn(dict, k), where + ' 缺少参数 ' + k)
      return typeof dict[k] === 'number' ? fmt(dict[k]) : dict[k]
    })
    assert(!/[{}]/.test(s) && [...s].length <= n, where + ' 占位符不合规或超过 ' + n + ' 字')
    return s
  }
  const title = str(story.title, env, 34, '片名')
  const cues = []
  const shots = story.shots.map((s, i) => {
    const loc = '镜头 ' + (i + 1)
    assert(s && Object.hasOwn(types, s.type), loc + ' 未知镜头类型')
    keys(s, 'type seconds title caption sfx sync focus ' + types[s.type], loc)
    assert(Number.isFinite(s.seconds) && s.seconds >= 0.5 && s.seconds <= 90, loc + ' 时长需 0.5–90 秒')
    const n = Math.round(s.seconds * fps),
      local = { ...env },
      o = { type: s.type, start: frames, frames: n }
    if (['count', 'compare', 'trend', 'flow'].includes(s.type)) {
      if (s.type === 'trend') {
        assert(
          Array.isArray(s.values) &&
            s.values.length >= 2 &&
            s.values.length <= 12 &&
            Array.isArray(s.labels) &&
            s.labels.length === s.values.length,
          loc + ' 需 2–12 个数值及等量标签',
        )
        o.values = s.values.map((v) => resolve(v))
        o.labels = s.labels.map((l) => str(l, env, s.values.length > 7 ? 4 : 7, loc + ' 横轴'))
        o.from = o.values[0]
        o.to = o.values.at(-1)
      } else {
        o.from = resolve(s.from)
        o.to = resolve(s.to)
      }
      if (s.type === 'flow') {
        assert(
          Number.isInteger(o.from) &&
            o.from >= 1 &&
            o.from <= 16 &&
            Number.isInteger(o.to) &&
            o.to >= 0 &&
            o.to <= o.from,
          loc + ' 分流需要 1–16 件，移出数量不超过总数',
        )
        assert(Array.isArray(s.labels) && s.labels.length === 3, loc + ' 分流需要三项标签')
        o.labels = s.labels.map((x) => str(x, local, 6, loc + ' 标签'))
        o.rest = o.from - o.to
        local.rest = o.rest
      }
      if (s.type === 'count')
        assert(
          [o.from, o.to].every((v) => Number.isInteger(v) && v >= 0 && v <= 20),
          loc + ' 实物数量需 0–20 的整数，超出可用 trend 或 compare',
        )
      o.delta = +(o.to - o.from).toPrecision(13)
      o.pct = o.from > 0 ? fmt((100 * o.delta) / o.from) + '%' : null
      Object.assign(local, { from: o.from, to: o.to, delta: o.delta })
      if (o.pct !== null) local.pct = o.pct
      o.unit = str(s.unit, local, 5, loc + ' 单位')
    }
    if (s.type === 'trend') {
      o.focus = s.focus ?? o.values.length - 1
      if (s.badge !== undefined) o.badge = str(s.badge, local, 10, loc + ' 印章')
      assert(
        Number.isInteger(o.focus) && o.focus > 0 && o.focus < o.values.length,
        loc + ' focus 需为非起点的有效索引',
      )
    } else assert(s.focus === undefined, loc + ' 仅 trend 支持 focus')
    o.sync = s.sync ?? 'beat'
    assert(['beat', 'climax', 'lock'].includes(o.sync), loc + ' sync 仅支持 beat / climax / lock')
    if (['host', 'count', 'flow'].includes(s.type)) {
      assert(['person', 'book', 'box', 'bowl', 'drop'].includes(s.icon), loc + ' icon 无效')
      o.icon = s.icon
    }
    if (s.type === 'host') o.kicker = str(s.kicker, local, 16, loc + ' 题注')
    if (s.type === 'chain') {
      assert(
        Array.isArray(s.steps) && s.steps.length >= 2 && s.steps.length <= 4,
        loc + ' 需 2–4 个环节',
      )
      o.steps = s.steps.map((x) => str(x, local, 8, loc + ' 环节'))
    }
    o.title = str(s.title, local, 23, loc + ' 标题')
    o.caption = str(s.caption, local, 42, loc + ' 字幕')
    assert(s.sfx === undefined || Array.isArray(s.sfx), loc + ' sfx 格式异常')
    for (const cue of s.sfx ?? []) {
      keys(cue, 'at id db', loc + ' 音效')
      const offset = cue.at === 'hit' ? 0 : Math.round(cue.at * fps),
        db = cue.db ?? -10
      assert(
        typeof cue.id === 'string' &&
          /^[a-zA-Z0-9_-]+$/.test(cue.id) &&
          (cue.at === 'hit' || (Number.isFinite(cue.at) && cue.at >= 0 && offset < n)) &&
          Number.isFinite(db) &&
          db >= -48 &&
          db <= 0,
        loc + ' 音效 ID、时间或音量无效',
      )
      cues.push({ id: cue.id, frame: frames + offset, shot: i, follow: cue.at === 'hit', db })
    }
    frames += n
    return o
  })
  assert(shots.filter((s) => s.sync === 'climax').length <= 1, '仅指定一个主要高潮，其他镜头可用 beat')
  return { id: story.id, title, fps, sources: story.sources, frames, data: env, shots, cues }
}
function subtitle(plan) {
  const stamp = (f) => {
    let m = Math.round((f * 1000) / plan.fps)
    const pad = (x, n = 2) => String(x).padStart(n, '0')
    return (
      pad(Math.floor(m / 3600000)) +
      ':' +
      pad(Math.floor(m / 60000) % 60) +
      ':' +
      pad(Math.floor(m / 1000) % 60) +
      ',' +
      pad(m % 1000, 3)
    )
  }
  return plan.shots
    .map((s, i) =>
      [i + 1, stamp(s.start) + ' --> ' + stamp(s.start + s.frames), s.caption, ''].join('\n'),
    )
    .join('\n')
}
function sounds(plan, root) {
  if (!plan.cues.length) return []
  const db = json(path.join(root, 'manifest.json'))
  const map = new Map(db.audio_sfx.map((a) => [a.id, a]))
  assert(map.size === db.audio_sfx.length, '素材 ID 重复')
  return plan.cues.map((q) => {
    const item = map.get(q.id)
    assert(item, '素材清单未找到 ' + q.id)
    const file = path.resolve(root, item.path)
    assert(
      path
        .relative(root, file)
        .match(/^audio_ir[\\/]sfx[\\/]kenney_(impact|scifi)[\\/][a-zA-Z0-9_-]+\.ogg$/i) &&
        fs.existsSync(file),
      '音效文件缺失或路径未经核对 ' + q.id,
    )
    assert(
      !path.relative(fs.realpathSync(root), fs.realpathSync(file)).startsWith('..') &&
        path.parse(file).name === q.id,
      '音效必须位于素材目录内且文件名与 ID 相同',
    )
    assert(
      /CC0/.test(fs.readFileSync(path.join(path.dirname(file), 'LICENSE.txt'), 'utf8')),
      '需核对音效许可 ' + q.id,
    )
    return { ...q, file }
  })
}
module.exports = { compile, subtitle, sounds, json, fmt, assert, validID }
