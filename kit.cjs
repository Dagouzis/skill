'use strict'
const fs = require('node:fs'),
  path = require('node:path'),
  cp = require('node:child_process')
const { once } = require('node:events')
const { compile, subtitle, sounds, json, assert } = require('./lib/story.cjs')
const { synchronize, decode } = require('./lib/sync.cjs')
const assets = path.join(__dirname, 'assets')
const ff = process.env.FFMPEG_PATH || 'ffmpeg'
const probe = process.env.FFPROBE_PATH || 'ffprobe'
const help = `ExplainerKit v${require('./package.json').version}
  node series.cjs --help  (illustrated shorts)
  node kit.cjs doctor
  node kit.cjs new ID
  node kit.cjs check|preview|draft|render FILE.json [options]
  --out DIR     Results directory (default ./output)
  --no-sfx      Skip storyboard sound effects
  --voice FILE  Narration track
  --bgm FILE    Authorized local soundtrack
  --offset SEC  Start within the selected soundtrack
  --gain DB     Soundtrack gain from -60 to 0
  --hit SEC     Manual climax time within the film
`
function options(args) {
  const opt = Object.create(null)
  for (let i = 0; i < args.length; i++) {
    const key = args[i]
    assert(!Object.hasOwn(opt, key), '重复参数 ' + key)
    if (key === '--no-sfx') {
      opt[key] = true
      continue
    }
    assert(
      ['--voice', '--bgm', '--offset', '--hit', '--gain', '--out'].includes(key),
      '无效的参数 ' + key,
    )
    const val = args[++i]
    assert(val?.trim() && !val.startsWith('--'), key + ' 需要指定参数值')
    opt[key] = val
  }
  return opt
}
function exec(name, args) {
  const r = cp.spawnSync(name, args, { encoding: 'utf8', windowsHide: true })
  if (r.error) throw r.error
  assert(r.status === 0, r.stderr || name + ' 非正常结束')
  return r.stdout
}
function info(file, count = false) {
  return JSON.parse(
    exec(probe, [
      '-v',
      'error',
      ...(count ? ['-count_frames'] : []),
      '-show_entries',
      'stream=codec_type,codec_name,width,height,duration,nb_read_frames,avg_frame_rate:format=duration',
      '-of',
      'json',
      file,
    ]),
  )
}
function checkVideo(file, p, width, audio) {
  const result = info(file, true),
    v = result.streams.find((x) => x.codec_type === 'video'),
    a = result.streams.find((x) => x.codec_type === 'audio')
  assert(
    v?.codec_name === 'h264' &&
      v.width === width &&
      v.height === (width * 9) / 16 &&
      +v.nb_read_frames === p.frames &&
      v.avg_frame_rate === p.fps + '/1',
    '画面尺寸、编码、帧率或实际帧数未通过验收',
  )
  assert(Math.abs(+v.duration - p.frames / p.fps) < 1 / p.fps, '时长异常')
  assert(
    audio ? a?.codec_name === 'aac' && Math.abs(+a.duration - v.duration) <= 1 / p.fps : !a,
    '音轨或音画时长异常',
  )
  return result
}
function loadCanvas() {
  try {
    const canvas = require('@napi-rs/canvas')
    canvas.createCanvas(2, 2)
    return canvas
  } catch (e) {
    throw new Error(
      'Canvas 加载失败。请在项目根目录执行 npm ci --ignore-scripts 并检查系统架构。\n' + e.message,
    )
  }
}
function requireVideo() {
  const enc = exec(ff, ['-hide_banner', '-encoders'])
  assert(/\blibx264\b/.test(enc) && /\baac\b/.test(enc), 'FFmpeg 需带有 libx264 和 AAC 编码器')
  exec(probe, ['-version'])
}
function doctor() {
  const problems = []
  function verify(label, fn) {
    try {
      console.log('[OK]', label, fn())
    } catch (e) {
      problems.push(label)
      console.error('[FAIL]', label, e.message)
    }
  }
  verify('Node.js', () => {
    assert(parseInt(process.versions.node) >= 20, '需要 Node.js 20+')
    return process.version
  })
  verify('Canvas / CJK', () => {
    const { serif, sans } = require('./lib/fonts.cjs').resolveFonts(loadCanvas())
    return [serif, sans].join(' / ')
  })
  verify('Examples / SFX', () => {
    const p = compile(json(path.join(__dirname, 'examples', 'library.json')))
    compile(json(path.join(__dirname, 'examples', 'warehouse.json')))
    return sounds(p, assets).length + ' cues'
  })
  verify('FFmpeg / ffprobe', () => {
    requireVideo()
    return exec(ff, ['-version']).split('\n')[0]
  })
  if (problems.length) process.exitCode = 1
}
async function encode(dst, p, w, draw) {
  const proc = cp.spawn(
    ff,
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-n',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      w + 'x' + (w * 9) / 16,
      '-r',
      String(p.fps),
      '-i',
      'pipe:0',
      '-vf',
      'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-threads',
      '6',
      '-preset',
      'fast',
      '-crf',
      '17',
      '-movflags',
      '+faststart',
      dst,
    ],
    { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(proc, 'close')
  let failure
  proc.stdin.on('error', (e) => {
    failure = e
  })
  try {
    for (const [i, s] of p.shots.entries()) {
      console.log('镜头 ' + (i + 1) + '/' + p.shots.length + '  ' + s.title)
      for (let j = 0; j < s.frames; j++) {
        if (failure) throw failure
        const frame = draw(s, i, j)
        if (!proc.stdin.write(Buffer.from(frame.data()))) await once(proc.stdin, 'drain')
      }
    }
  } finally {
    proc.stdin.end()
  }
  const [rc] = await done
  assert(rc === 0, 'FFmpeg 渲染失败')
}
function mix(movie, output, p, cues, voice, song, analysis, db) {
  const args = ['-v', 'error', '-n', '-i', movie],
    filters = [],
    tags = []
  const add = (name, fx) => {
    args.push('-i', name)
    const n = tags.length + 1
    filters.push('[' + n + ':a:0]aresample=48000,' + fx + '[s' + n + ']')
    tags.push('[s' + n + ']')
  }
  if (voice) add(voice, 'asetpts=PTS-STARTPTS')
  for (const cue of cues)
    add(
      cue.file,
      'volume=' + cue.db + 'dB,adelay=' + Math.round((cue.frame / p.fps) * 48000) + 'S:all=1',
    )
  if (song) {
    const end = analysis.offset + analysis.usedSeconds
    const fade = Math.min(0.55, analysis.usedSeconds * 0.22)
    add(
      song,
      'atrim=start=' +
        analysis.offset +
        ':end=' +
        end +
        ',asetpts=PTS-STARTPTS,volume=' +
        db +
        'dB,afade=t=in:d=0.05,afade=t=out:st=' +
        (analysis.usedSeconds - fade) +
        ':d=' +
        fade,
    )
  }
  const sec = p.frames / p.fps
  filters.push(
    tags.join('') +
      'amix=inputs=' +
      tags.length +
      ':normalize=0,alimiter=limit=0.9:level=0:latency=1,apad=whole_dur=' +
      sec +
      ',atrim=duration=' +
      sec +
      '[a]',
  )
  exec(ff, [
    ...args,
    '-filter_complex',
    filters.join(';'),
    '-map',
    '0:v:0',
    '-map',
    '[a]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    output,
  ])
}
function publish(file, sub, p, target) {
  for (let i = 1; i <= 9999; i++) {
    const stem = path.join(target, p.id + '_v' + String(i).padStart(3, '0'))
    if (fs.existsSync(stem + '.mp4') || fs.existsSync(stem + '.srt')) continue
    fs.copyFileSync(file, stem + '.mp4', fs.constants.COPYFILE_EXCL)
    fs.copyFileSync(sub, stem + '.srt', fs.constants.COPYFILE_EXCL)
    return stem + '.mp4'
  }
  throw new Error('输出版本号已用完')
}
async function main() {
  const [mode, file, ...more] = process.argv.slice(2)
  if (!mode || ['help', '--help', '-h'].includes(mode)) {
    console.log(help)
    return
  }
  if (mode === 'doctor') {
    assert(!file, 'doctor 不需要参数')
    doctor()
    return
  }
  if (mode === 'new') {
    assert(require('./lib/story.cjs').validID(file) && !more.length, 'new 需要唯一英文短名称')
    const sample = json(path.join(__dirname, 'examples', 'library.json'))
    sample.id = file
    const dest = path.resolve('episodes', file + '.json')
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, JSON.stringify(sample, null, 2) + '\n', { flag: 'wx' })
    console.log(dest)
    return
  }
  assert(
    ['check', 'preview', 'draft', 'render'].includes(mode) && file,
    '请用 node kit.cjs help 查看可用命令',
  )
  const opt = options(more)
  const target = path.resolve(opt['--out'] || 'output')
  const p = compile(json(file))
  const voice = opt['--voice'] && path.resolve(opt['--voice'])
  const song = opt['--bgm'] && path.resolve(opt['--bgm'])
  const offset = Number(opt['--offset'] ?? 0),
    gain = Number(opt['--gain'] ?? (voice ? -16 : -7))
  const manual = opt['--hit'] != null ? Number(opt['--hit']) : null
  assert(
    Number.isFinite(offset) && offset >= 0 && Number.isFinite(gain) && gain <= 0 && gain >= -60,
    '偏移或音量无效',
  )
  assert(song || (!opt['--offset'] && !opt['--gain']), '--offset 或 --gain 需要 --bgm')
  for (const file of [song, voice]) if (file) assert(fs.statSync(file).isFile(), '请选择本地音频文件')
  const analysis = song ? decode(ff, song, offset, p.frames / p.fps) : null
  synchronize(p, analysis, manual)
  if (opt['--no-sfx']) p.cues = []
  const cues = sounds(p, assets)
  if (analysis) {
    console.log(
      JSON.stringify({
        bpm: analysis.bpm,
        confidence: analysis.confidence,
        climax: analysis.climax,
        used: analysis.usedSeconds,
      }),
    )
    if (analysis.usedSeconds + 0.05 < p.frames / p.fps) console.log('所选音频较短，尾部保留无配乐区间。')
  }
  console.log(p.shots.map((s) => s.hitSource + '@' + ((s.start + s.hit) / p.fps).toFixed(3)).join('  '))
  if (voice) {
    const inf = info(voice),
      a = inf.streams.find((i) => i.codec_type === 'audio')
    assert(
      a &&
        Number.isFinite(+(a.duration ?? inf.format.duration)) &&
        +(a.duration ?? inf.format.duration) <= p.frames / p.fps + 0.0001,
      '配音不可用或超过画面，请重排时间轴',
    )
  }
  const canvas = loadCanvas(),
    { makePainter } = require('./lib/painter.cjs')
  const w = mode === 'render' ? 1920 : 960
  const draw = makePainter(canvas, w, p)
  console.log(
    JSON.stringify({
      episode: p.id,
      frames: p.frames,
      fps: p.fps,
      data: p.data,
      seconds: p.frames / p.fps,
      cues: cues.length,
      voice: !!voice,
    }),
  )
  if (mode === 'check') {
    p.shots.forEach((s, i) => draw(s, i, Math.floor(0.76 * s.frames)))
    return
  }
  if (mode !== 'preview') requireVideo()
  const cache = path.join(target, 'runs')
  fs.mkdirSync(cache, { recursive: true })
  const run = fs.mkdtempSync(path.join(cache, p.id + '-'))
  console.log(run)
  const sub = path.join(run, p.id + '.srt')
  fs.writeFileSync(sub, subtitle(p))
  if (analysis) fs.writeFileSync(path.join(run, 'analysis.json'), JSON.stringify(analysis, null, 2))
  fs.writeFileSync(path.join(run, 'timeline.json'), JSON.stringify(p, null, 2))
  if (mode === 'preview') {
    p.shots.forEach((s, i) => {
      const margin = Math.min(Math.floor(s.frames * 0.24), Math.ceil(p.fps * 0.32))
      const picks = new Set([
        0,
        margin,
        Math.floor(0.45 * s.frames),
        s.hit,
        Math.floor(0.83 * s.frames),
        s.frames - 1 - margin,
        s.frames - 1,
      ])
      for (const j of picks) {
        const img = draw(s, i, j)
        fs.writeFileSync(
          path.join(run, 'f' + String(s.start + j).padStart(6, '0') + '.jpg'),
          img.toBuffer('image/jpeg', 92),
        )
      }
    })
    return
  }
  const clip = path.join(run, 'video.mp4')
  await encode(clip, p, w, draw)
  const audio = Boolean(cues.length || voice || song)
  const mixed = audio ? path.join(run, 'mix.mp4') : clip
  if (audio) mix(clip, mixed, p, cues, voice, song, analysis, gain)
  const result = checkVideo(mixed, p, w, audio)
  const finalFile = mode === 'render' ? publish(mixed, sub, p, target) : mixed
  fs.writeFileSync(path.join(run, 'qa.json'), JSON.stringify({ finalFile, result }, null, 2))
  console.log('验收通过 ' + finalFile)
}
module.exports = { ff, probe, loadCanvas, encode, checkVideo, publish, assets }
if (require.main === module) main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
