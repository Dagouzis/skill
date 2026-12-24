'use strict'
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const files = require('./files.cjs')
const root = path.resolve(__dirname, '..')
const name = 'code-explainer-video'

function install() {
  const args = process.argv.slice(2)
  if (args.length && !(args.length === 2 && args[0] === '--dest' && args[1].trim()))
    throw new Error('Usage: npm run install-skill -- --dest <skills-directory>')
  const parent = path.resolve(
    args[1] || path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills'),
  )
  const target = path.join(parent, name)
  const npm = process.env.npm_execpath
  if (!npm || !fs.existsSync(npm)) throw new Error('Run via npm run install-skill.')
  for (const filename of files) {
    const from = path.resolve(root, filename)
    if (
      path.relative(root, from).startsWith('..') ||
      !fs.lstatSync(from).isFile() ||
      path.relative(fs.realpathSync(root), fs.realpathSync(from)).startsWith('..')
    )
      throw new Error('Missing or unsafe source file ' + filename)
  }
  fs.mkdirSync(parent, { recursive: true })
  if (fs.lstatSync(target, { throwIfNoEntry: false }))
    throw new Error('Already exists, left untouched: ' + target)
  const stage = fs.mkdtempSync(path.join(parent, '.explainer-stage-'))
  try {
    // Only expose the discovery file after dependencies are ready.
    for (const filename of files) {
      if (filename === 'SKILL.md') continue
      const dest = path.join(stage, filename)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(path.join(root, filename), dest, fs.constants.COPYFILE_EXCL)
    }
    const task = spawnSync(
      process.execPath,
      [npm, 'ci', '--ignore-scripts', '--prefer-offline', '--no-fund', '--no-audit'],
      { cwd: stage, stdio: 'inherit', windowsHide: true },
    )
    if (task.status !== 0) throw task.error || new Error('npm ci failed')
    const check = spawnSync(process.execPath, ['-e', "require('@napi-rs/canvas').createCanvas(2,2)"], {
      cwd: stage,
      stdio: 'inherit',
      windowsHide: true,
    })
    if (check.status !== 0) throw check.error || new Error('Canvas check failed')
    if (fs.lstatSync(target, { throwIfNoEntry: false }))
      throw new Error('Target created during installation. Left untouched.')
    fs.renameSync(stage, target)
    fs.copyFileSync(
      path.join(root, 'SKILL.md'),
      path.join(target, 'SKILL.md'),
      fs.constants.COPYFILE_EXCL,
    )
    console.log('Installed ' + target)
  } catch (err) {
    console.error('Incomplete install: ' + (fs.existsSync(stage) ? stage : target))
    throw err
  }
}
try {
  install()
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
}
