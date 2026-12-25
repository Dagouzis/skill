'use strict'
const { assert } = require('./story.cjs')
const { buildClock } = require('./edit-clock.cjs')
const own = (o, key) => Object.hasOwn(o, key)
const obj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o)
const validId = (x) =>
  typeof x === 'string' &&
  /^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(x) &&
  !/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(x)
function keys(o, allowed, where) {
  assert(obj(o), where + ' 要用对象')
  for (const k of Object.keys(o)) assert(allowed.split(' ').includes(k), where + ' 未知字段 ' + k)
}
function text(x, n, where) {
  assert(
    typeof x === 'string' &&
      x.trim() &&
      ![...x].some((c) => c.charCodeAt(0) < 32) &&
      [...x].length <= n,
    where + ' 需要单行文字，最多 ' + n + ' 字',
  )
  return x.trim()
}
const count = (x) => Number.isInteger(x) && x >= 0 && x <= 6
const effects = {
  bell: 'impactBell_heavy_000',
  wood: 'impactWood_medium_001',
  tap: 'impactWood_light_000',
}
const extra = {
  table: 'from item sign cameo',
  street: 'from item sign cameo',
  dock: 'mode dawn',
  sail: 'reverse dawn',
  route: 'labels reverse',
}
function validate(raw) {
  keys(raw, 'id title fps sources shots anchors audio', '节目')
  const doc = structuredClone(raw)
  assert(validId(doc.id), 'id 需为英文开头的单词、数字、横线或下划线，最多48位，不能使用设备名')
  doc.title = text(doc.title, 16, 'title')
  doc.fps ??= 30
  assert([24, 25, 30].includes(doc.fps), 'fps 支持 24、25、30')
  assert(
    Array.isArray(doc.sources) &&
      doc.sources.length > 0 &&
      doc.sources.every((v) => typeof v === 'string' && v.trim()),
    'sources 需包含史料或虚构说明',
  )
  if (own(doc, 'audio')) {
    keys(doc.audio, 'offset gain fade join', 'audio')
    if (own(doc.audio, 'join')) keys(doc.audio.join, 'at from overlap', 'audio.join')
  }
  assert(
    Array.isArray(doc.shots) && doc.shots.length > 0 && doc.shots.length <= 200,
    'shots 支持 1 到 200 镜',
  )
  doc.shots.forEach((s, i) => {
    const w = '镜头 ' + (i + 1)
    assert(
      obj(s) && typeof s.scene === 'string' && own(extra, s.scene),
      w + ' 缺少场景或场景不支持',
    )
    keys(s, 'scene place seconds caption count empty hit sync sfx transition ' + extra[s.scene], w)
    s.caption = text(s.caption, 27, w + ' caption')
    s.place = text(s.place ?? doc.title, 18, w + ' place')
    assert(
      Number.isFinite(s.seconds) && s.seconds >= 0.6 && s.seconds <= 60,
      w + ' seconds 需为 0.6 到 60 秒',
    )
    s.hit ??= 0.55
    assert(Number.isFinite(s.hit) && s.hit >= 0.25 && s.hit <= 0.8, w + ' hit 需为 0.25 到 0.8')
    for (const k of ['reverse', 'dawn', 'cameo'])
      if (own(s, k)) assert(typeof s[k] === 'boolean', w + ' ' + k + ' 应为布尔值')
    if (own(s, 'sfx'))
      assert(typeof s.sfx === 'string' && own(effects, s.sfx), w + ' sfx 需为 bell、wood 或 tap')
    if (own(s, 'transition'))
      assert(
        i > 0 && ['wipe', 'light'].includes(s.transition),
        w + ' transition 仅支持第二镜起的 wipe 或 light',
      )
    s.empty ??= 0
    assert(
      count(s.count) && count(s.empty) && s.empty <= s.count,
      w + ' 需满足 0 ≤ empty ≤ count ≤ 6，且均为整数',
    )
    if (s.scene === 'route') {
      assert(
        s.count >= 1 && Array.isArray(s.labels) && s.labels.length === 2,
        w + ' route 需要两个站点及至少一个箱子',
      )
      s.labels = s.labels.map((v) => text(v, 6, w + ' labels'))
    }
    if (s.scene === 'street' || s.scene === 'table') {
      s.from ??= s.count
      assert(count(s.from), w + ' from 需要 0 到 6 的整数')
      if (own(s, 'sign')) s.sign = text(s.sign, 6, w + ' sign')
      assert(
        ['box', 'tea', 'rice', 'letter', 'coin', 'ticket'].includes(s.item),
        w + ' item 不在道具表中',
      )
      assert(!s.empty || s.item === 'box', w + ' empty 仅用于箱子')
    }
    if (s.scene === 'dock')
      assert(
        (s.mode === 'missing' && s.count === 0) || (s.mode === 'load' && s.count > 0),
        w + ' 空吊须为 missing 和 0 箱，装运须为 load 和至少 1 箱',
      )
  })
  const base = buildClock(doc)
  assert(base.report.seconds <= 600 && base.report.artSeconds <= 600, '单集最多十分钟')
  return doc
}
function plan(doc, analysis = null) {
  const clock = buildClock(doc, analysis)
  const warnings = [],
    cues = []
  if (doc.shots.filter((s) => s.cameo).length > 1)
    warnings.push('黑猫多次出场，检查是否抢了主角的戏。')
  if (doc.shots.filter((s) => s.sync === 'climax').length > 1)
    warnings.push('有多个高潮标记，请复核情绪主次。')
  const shots = doc.shots.map((s, i) => {
    const { start, end, hit } = clock.cuts[i],
      frames = end - start
    if (frames < Math.round(doc.fps * 0.5)) throw Error('镜头 ' + (i + 1) + ' 重排后太短')
    const cps = ([...s.caption].length * doc.fps) / frames
    if (cps > 7.5)
      warnings.push('镜头 ' + (i + 1) + ' 每秒 ' + cps.toFixed(1) + ' 字，建议减字或延长。')
    if (s.sfx) cues.push({ id: effects[s.sfx], frame: hit, db: s.sfx === 'bell' ? -12 : -9 })
    return { ...s, title: s.place, start, frames, hitFrame: hit }
  })
  return {
    clock,
    p: { id: doc.id, title: doc.title, fps: doc.fps, frames: clock.frames, shots, cues },
    warnings,
  }
}
module.exports = { validate, plan, validId }
