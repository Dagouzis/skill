'use strict'

// Exercise the executable as a local user would, with no shell and no implicit
// project-relative working directory. Only the opt-in smoke test needs FFmpeg.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const cli = path.join(root, 'kit.cjs')
const example = path.join(root, 'examples', 'library.json')
const read = (file) => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
const json = (file) => JSON.parse(read(file))

function workspace(t) {
  const parent = fs.realpathSync(os.tmpdir())
  const cwd = fs.mkdtempSync(path.join(parent, 'explainer cli '))
  t.after(() => {
    // Never remove the supplied temp root or follow a replacement link.
    if (path.dirname(cwd) === parent && fs.realpathSync(cwd) === cwd && fs.lstatSync(cwd).isDirectory())
      fs.rmSync(cwd, { recursive: true, maxRetries: 3 })
  })
  return cwd
}

function invoke(cwd, args, { reject = false, media = false } = {}) {
  const env = { ...process.env }
  delete env.NODE_PATH
  if (!media) {
    env.FFMPEG_PATH = path.join(cwd, 'no ffmpeg installed')
    env.FFPROBE_PATH = path.join(cwd, 'no ffprobe installed')
  }
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    shell: false,
    windowsHide: true,
    timeout: media ? 120000 : 30000,
  })
  if (result.error) throw result.error
  const diagnostic = [args.join(' '), result.stdout, result.stderr].join('\n')
  assert.equal(result.signal, null, diagnostic)
  if (reject) {
    assert.ok(result.status > 0, diagnostic)
    assert.ok(result.stderr.trim(), diagnostic)
  } else assert.equal(result.status, 0, diagnostic)
  return result.stdout
}

function fixture(cwd, id = 'TestClip', effect = 'impactWood_light_000') {
  const file = 'input story.json'
  const story = {
    id,
    title: '小测试',
    sources: ['虚构测试'],
    fps: 24,
    shots: [
      {
        seconds: 0.5,
        type: 'compare',
        title: '数量变化',
        caption: '从 {from} 到 {to}',
        from: 2,
        to: 3,
        unit: '件',
        sfx: [{ at: 'hit', id: effect }],
      },
    ],
  }
  fs.writeFileSync(path.join(cwd, file), JSON.stringify(story), { flag: 'wx' })
  return file
}
const runDirs = (out) =>
  fs
    .readdirSync(path.join(out, 'runs'), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => path.join(out, 'runs', e.name))
const expectedSrt = '1\n00:00:00,000 --> 00:00:00,500\n从 2 到 3'
function checkSub(file) {
  assert.equal(read(file).replace(/\r\n/g, '\n').trim(), expectedSrt)
}

test('new creates an editable copy in the caller’s episodes directory without overwriting edits', (t) => {
  const cwd = workspace(t),
    id = 'Part-1_A'
  invoke(cwd, ['new', id])
  const local = path.join(cwd, 'episodes', id + '.json')
  const story = json(local)
  assert.equal(story.id, id)
  assert.ok(story.shots.length)
  const edited = JSON.stringify({ ...story, title: '保留手工修改' })
  fs.writeFileSync(local, edited)
  invoke(cwd, ['new', id], { reject: true })
  assert.equal(read(local), edited)
})

test('new and preview reject traversal, separators and reserved device IDs on every platform', (t) => {
  const cwd = workspace(t)
  for (const id of ['../escaped', 'bad/name', 'bad\\name', 'CON', 'lPt1', 'hello world', 'a'.repeat(49)])
    invoke(cwd, ['new', id], { reject: true })
  assert.deepEqual(fs.readdirSync(cwd), [])
  const file = fixture(cwd, '../escaped')
  invoke(cwd, ['preview', file, '--out', 'my results'], { reject: true })
  assert.deepEqual(fs.readdirSync(cwd), [file])
})

test('check resolves the shipped example and its cues without FFmpeg or a working-directory asset library', (t) => {
  const cwd = workspace(t)
  const result = invoke(cwd, ['check', example])
  const summary = JSON.parse(result.trim().split(/\r?\n/).at(-1))
  assert.equal(summary.episode, json(example).id)
  assert.ok(summary.frames > 0 && summary.cues > 0)
  assert.deepEqual(fs.readdirSync(cwd), [])
})

test('preview creates isolated JPEG, timeline and SRT runs inside a custom output path', (t) => {
  const cwd = workspace(t),
    file = fixture(cwd),
    folder = 'results with spaces',
    out = path.join(cwd, folder)
  const args = ['preview', file, '--out', folder]
  invoke(cwd, args)
  const [first] = runDirs(out)
  assert.ok(first)
  const preview = fs.readdirSync(first).filter((name) => name.endsWith('.jpg'))
  assert.ok(preview.length >= 2)
  for (const name of preview) {
    const jpg = fs.readFileSync(path.join(first, name))
    assert.equal(jpg.readUInt16BE(0), 0xffd8)
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9)
  }
  const timeline = json(path.join(first, 'timeline.json'))
  assert.equal(timeline.id, 'TestClip')
  assert.equal(timeline.frames, 12)
  assert.equal(timeline.cues.length, 1)
  assert.equal(timeline.cues[0].frame, timeline.shots[0].hit)
  checkSub(path.join(first, 'TestClip.srt'))
  invoke(cwd, [...args, '--no-sfx'])
  const runs = runDirs(out)
  assert.equal(runs.length, 2)
  const second = runs.find((dir) => dir !== first)
  assert.deepEqual(json(path.join(second, 'timeline.json')).cues, [])
  assert.deepEqual(json(path.join(first, 'timeline.json')), timeline)
  assert.equal(fs.existsSync(path.join(cwd, 'output')), false)
  for (const dir of [out, ...runs]) assert.ok(!fs.readdirSync(dir).some((file) => file.endsWith('.mp4')))
})

test('missing effect fails explicitly, while --no-sfx allows a silent check', (t) => {
  const cwd = workspace(t),
    file = fixture(cwd, 'SilentClip', 'not_in_manifest')
  invoke(cwd, ['check', file], { reject: true })
  invoke(cwd, ['check', file, '--no-sfx'])
  assert.deepEqual(fs.readdirSync(cwd), [file])
})

test(
  'render publishes versioned 1080p video and matching SRT, preserving the previous pair',
  { skip: process.env.EXPLAINER_SMOKE !== '1' },
  (t) => {
    const cwd = workspace(t),
      file = fixture(cwd),
      out = path.join(cwd, 'finished clips')
    const run = () => invoke(cwd, ['render', file, '--out', out], { media: true })
    run()
    const stem = (version) => path.join(out, 'TestClip_v00' + version)
    const first = fs.readFileSync(stem(1) + '.mp4')
    assert.ok(first.length > 0)
    checkSub(stem(1) + '.srt')
    run()
    assert.deepEqual(fs.readFileSync(stem(1) + '.mp4'), first)
    const runs = runDirs(out)
    assert.equal(runs.length, 2)
    const reports = runs.map((dir) => json(path.join(dir, 'qa.json')))
    for (const version of [1, 2]) {
      const mp4 = stem(version) + '.mp4'
      assert.ok(fs.statSync(mp4).size > 0)
      checkSub(stem(version) + '.srt')
      const qa = reports.find((report) => path.resolve(report.finalFile) === mp4)
      assert.ok(qa, 'missing QA for ' + mp4)
      const video = qa.result.streams.find((s) => s.codec_type === 'video')
      const audio = qa.result.streams.find((s) => s.codec_type === 'audio')
      assert.deepEqual(
        [video.codec_name, video.width, video.height, +video.nb_read_frames],
        ['h264', 1920, 1080, 12],
      )
      assert.equal(audio.codec_name, 'aac')
      assert.ok(Math.abs(+audio.duration - 0.5) <= 1 / 24)
    }
  },
)
