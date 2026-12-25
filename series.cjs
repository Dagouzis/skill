#!/usr/bin/env node
'use strict'
const fs = require('node:fs'),
  path = require('node:path'),
  cp = require('node:child_process')
const { encode, checkVideo, ff, probe, publish, assets, loadCanvas } = require('./kit.cjs')
const { json, assert, sounds, subtitle } = require('./lib/story.cjs')
const { validate, plan, validId } = require('./lib/episode.cjs')
const { makeRenderer } = require('./lib/illustrate.cjs')
const { audioPlan } = require('./lib/edit-clock.cjs')
const { analyze } = require('./lib/pulse.cjs')
const help =
  'ExplainerKit ' +
  require('./package.json').version +
  '\n' +
  '  node series.cjs new ID [--out DIR]\n' +
  '  node series.cjs check|preview|draft|render FILE.json [--out DIR] [--bgm FILE] [--no-sfx]\n' +
  '  See references/series.md for timing, caption and music edit options.'
function parse(args, creating) {
  const opt = Object.create(null)
  for (let i = 0; i < args.length; i++) {
    const k = args[i]
    assert(!Object.hasOwn(opt, k), '重复选项 ' + k)
    assert((creating ? ['--out'] : ['--out', '--bgm', '--no-sfx']).includes(k), '不支持的选项 ' + k)
    if (k === '--no-sfx') {
      opt[k] = true
      continue
    }
    const v = args[++i]
    assert(v && v.trim() && !v.startsWith('--'), k + ' 需要文件或路径')
    opt[k] = path.resolve(v)
  }
  return opt
}
function run(bin, args, limit = 4 * 1024 ** 2) {
  const r = cp.spawnSync(bin, args, { windowsHide: true, maxBuffer: limit })
  if (r.error) throw r.error
  assert(r.status === 0, r.stderr.toString().slice(0, 1500) || '媒体处理失败')
  return r.stdout
}
const mediaSource = (file) => ['-protocol_whitelist', 'file', '-i', file]
function prepare(file, doc, len) {
  assert(fs.statSync(file).isFile(), '需要本地音频或视频文件')
  assert(
    /\.(wav|mp[34]|m4[av]|flac|ogg|opus|mov|webm|mkv|aac|aiff?)$/i.test(file),
    '请提供可剪辑的本地音视频文件',
  )
  const q = JSON.parse(
    run(probe, [
      '-v',
      'error',
      '-select_streams',
      'a:0',
      '-show_entries',
      'stream=duration:format=duration',
      '-of',
      'json',
      ...mediaSource(file),
    ]),
  )
  const track = q.streams[0]
  assert(track, '所选文件没有音轨')
  const duration = Number(track.duration ?? q.format.duration)
  const edit = audioPlan(doc.audio, duration, len)
  // A change in listening volume must not move a storyboard cue.
  const analysisEdit = edit.report.gain ? audioPlan({ ...doc.audio, gain: 0 }, duration, len) : edit
  const pcm = run(
    ff,
    [
      '-v',
      'error',
      '-nostdin',
      ...mediaSource(file),
      '-filter_complex',
      analysisEdit.filter,
      '-map',
      '[mix]',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-f',
      'f32le',
      'pipe:1',
    ],
    48 * 1024 * 1024,
  )
  const mono = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 4))
  assert(Math.abs(mono.length / 16000 - len) < 0.025, '解码后可用音频长度与成片不符')
  return { file, edit, analysis: analyze(mono, 16000) }
}
function muxArgs(video, output, p, cues, song) {
  const a = ['-v', 'error', '-n', '-nostdin'],
    filters = [],
    parts = []
  let index = 0
  if (song) {
    a.push(...mediaSource(song.file))
    filters.push(song.edit.filter)
    parts.push('[mix]')
    index++
  }
  // Decode each reusable effect once. Even 200 cues fit a Windows command
  // line without repeating a long filename and resampler for every cue.
  const groups = new Map()
  for (const cue of cues) {
    const key = JSON.stringify([cue.file, cue.db])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(cue)
  }
  for (const group of groups.values()) {
    const { file, db } = group[0]
    a.push(...mediaSource(file))
    const labels = group.map((_, j) => '[x' + (parts.length + j) + ']')
    filters.push(
      '[' +
        index +
        ':a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,volume=' +
        (db - (song ? 5 : 0)) +
        'dB' +
        (group.length > 1 ? ',asplit=' + group.length : '') +
        labels.join(''),
    )
    for (const [j, cue] of group.entries()) {
      const tag = '[c' + parts.length + ']'
      filters.push(
        labels[j] + 'adelay=' + Math.round((48000 * cue.frame) / p.fps) + 'S:all=1' + tag,
      )
      parts.push(tag)
    }
    index++
  }
  a.push(...mediaSource(video))
  const n = Math.round((48000 * p.frames) / p.fps)
  if (cues.length) {
    filters.push(
      parts.join('') +
        'amix=inputs=' +
        parts.length +
        ':normalize=0:dropout_transition=0,apad=whole_len=' +
        n +
        ',atrim=end_sample=' +
        n +
        ',alimiter=limit=0.87:level=false:latency=true,atrim=end_sample=' +
        n +
        ',asetpts=N/SR/TB[final]',
    )
  }
  a.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    index + ':v:0',
    '-map',
    cues.length ? '[final]' : '[mix]',
    '-map_metadata',
    '-1',
    '-map_chapters',
    '-1',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-ar',
    '48000',
    '-b:a',
    '256k',
    '-movflags',
    '+faststart',
    output,
  )
  return a
}
function stills(runDir, clock, p, draw, canvas) {
  const cols = Math.min(3, p.shots.length),
    tw = 480,
    th = 270
  // Paginate to keep contact sheets small even on long projects.
  for (let start = 0; start < p.shots.length; start += 12) {
    const cuts = clock.cuts.slice(start, start + 12),
      sheet = canvas.createCanvas(tw * cols, th * Math.ceil(cuts.length / cols)),
      ctx = sheet.getContext('2d')
    ctx.fillStyle = '#092331'
    ctx.fillRect(0, 0, sheet.width, sheet.height)
    cuts.forEach(({ start: a, end: b, hit }, i) => {
      const index = i + start
      const focus = Math.max(a, Math.min(b - 1, hit + Math.round(p.fps * 0.22)))
      const margin = Math.min(Math.floor((b - a) * 0.2), Math.ceil(0.32 * p.fps))
      for (const f of new Set([a + margin, hit, focus, b - 1 - margin])) {
        const frame = draw(index, f)
        fs.writeFileSync(
          path.join(runDir, 'shot-' + String(index + 1).padStart(2, '0') + '-f' + f + '.jpg'),
          frame.toBuffer('image/jpeg', 92),
        )
        if (f === focus) ctx.drawImage(frame, (i % cols) * tw, Math.floor(i / cols) * th, tw, th)
      }
    })
    fs.writeFileSync(
      path.join(runDir, 'sheet-' + (start / 12 + 1) + '.jpg'),
      sheet.toBuffer('image/jpeg', 95),
    )
  }
}
async function main(args) {
  const [mode, file, ...rest] = args
  if (!mode || ['--help', 'help', '-h'].includes(mode)) {
    console.log(help)
    return
  }
  assert(
    ['new', 'check', 'preview', 'draft', 'render'].includes(mode) && file && !file.startsWith('--'),
    help,
  )
  const opt = parse(rest, mode === 'new')
  if (mode === 'new') {
    assert(validId(file), '需要不含路径的英文短名称')
    const doc = json(path.join(__dirname, 'examples', 'boxes.json'))
    doc.id = file
    const target = opt['--out'] || path.resolve('episodes')
    fs.mkdirSync(target, { recursive: true })
    const copy = path.join(target, file + '.json')
    fs.writeFileSync(copy, JSON.stringify(doc, null, 2) + '\n', { flag: 'wx' })
    console.log(copy)
    return
  }
  const doc = validate(json(path.resolve(file))),
    base = plan(doc)
  const song = opt['--bgm'] ? prepare(opt['--bgm'], doc, base.clock.report.seconds) : null
  const { clock, p, warnings } = song ? plan(doc, song.analysis) : base
  if (doc.audio && !song) warnings.push('没有提供 --bgm，忽略选段参数。本次仅按画面与音效验收。')
  if (song && !doc.anchors?.length && song.analysis.confidence < 0.3)
    warnings.push('节拍置信度不足，保留画面原时间。')
  const cues = opt['--no-sfx'] ? [] : sounds(p, assets)
  const canvas = loadCanvas(),
    w = mode === 'render' ? 1920 : 960,
    draw = makeRenderer(canvas, doc, clock, w)
  for (const warning of warnings) console.warn(warning)
  console.log(
    p.id +
      ' · ' +
      p.frames +
      ' frames · ' +
      clock.report.seconds.toFixed(3) +
      's · ' +
      cues.length +
      ' effects · ' +
      (song ? 'BGM' : 'no BGM'),
  )
  if (mode === 'check') {
    for (const [i, c] of clock.cuts.entries()) draw(i, c.hit)
    console.log('OK')
    return
  }
  const target = opt['--out'] || path.resolve('output')
  const runs = path.join(target, 'runs')
  fs.mkdirSync(runs, { recursive: true })
  const work = fs.mkdtempSync(path.join(runs, p.id + '-'))
  console.log('Run: ' + work)
  const write = (name, obj) =>
    fs.writeFileSync(path.join(work, name), JSON.stringify(obj, null, 2) + '\n')
  const sub = path.join(work, 'captions.srt')
  fs.writeFileSync(sub, subtitle(p))
  write('timeline.json', {
    ...clock.report,
    id: p.id,
    shots: p.shots,
    warnings,
    cues: cues.map(({ id, frame, db }) => ({ id, frame, db })),
    audio: song?.edit.report ?? null,
  })
  if (song) write('analysis.json', song.analysis)
  if (mode === 'preview') {
    stills(work, clock, p, draw, canvas)
    return
  }
  const video = path.join(work, 'video.mp4'),
    audio = Boolean(cues.length || song)
  await encode(video, p, w, (s, i, f) => draw(i, f + s.start))
  const dest = audio ? path.join(work, 'mix.mp4') : video
  if (audio) run(ff, muxArgs(video, dest, p, cues, song))
  const checked = checkVideo(dest, p, w, audio)
  const master = mode === 'render' ? publish(dest, sub, p, target) : dest
  write('qa.json', { file: path.basename(master), ...checked, warnings })
  console.log('OK ' + master)
}
if (require.main === module)
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
module.exports = { main, prepare, muxArgs }
