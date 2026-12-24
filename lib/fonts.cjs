'use strict'
const fs = require('node:fs'),
  path = require('node:path')
const serifNames = [
  'Noto Serif SC',
  'Noto Serif CJK SC',
  'Noto Serif CJK',
  'Source Han Serif SC',
  'Source Han Serif CN',
  '思源宋体',
  'Songti SC',
  'STSong',
  'SimSun',
  '宋体',
  'AR PL UMing CN',
  'FandolSong',
]
const sansNames = [
  'Microsoft YaHei',
  '微软雅黑',
  'Noto Sans CJK SC',
  'Noto Sans SC',
  'Noto Sans CJK',
  'Source Han Sans SC',
  'Source Han Sans CN',
  '思源黑体',
  'PingFang SC',
  '苹方-简',
  'Hiragino Sans GB',
  'Heiti SC',
  'SimHei',
  '黑体',
  'WenQuanYi Micro Hei',
  'WenQuanYi Zen Hei',
  'Droid Sans Fallback',
  'Microsoft YaHei UI',
]
const help =
  '请安装 Noto Sans CJK SC 或 Noto Serif SC，或将 EXPLAINER_FONT 设为本地中文字体文件的完整路径。'
const custom = new WeakMap()
let seq = 1
// Tofu glyphs can measure a full em. Check three rendered glyphs instead.
function readable(canvas, name) {
  const c = canvas.createCanvas(48, 48).getContext('2d'),
    masks = new Set()
  c.font = '800 32px "' + name + '"'
  for (const ch of '图书量') {
    c.clearRect(0, 0, 48, 48)
    c.fillText(ch, 4, 36)
    const data = c.getImageData(0, 0, 48, 48).data
    if (!data.some(Boolean)) return false
    masks.add(Buffer.from(data).toString('base64'))
  }
  return masks.size === 3
}
function resolveFonts(canvas) {
  const file = process.env.EXPLAINER_FONT,
    fonts = canvas.GlobalFonts
  if (file?.trim()) {
    const filename = path.resolve(file)
    try {
      if (!fs.statSync(filename).isFile()) throw Error('指定路径不是文件')
      const prev = custom.get(fonts)
      if (prev && prev.filename === filename && fonts.has(prev.name))
        return { serif: prev.name, sans: prev.name }
      const name = 'ExplainerLocal' + seq++,
        key = fonts.registerFromPath(filename, name)
      if (!key || !fonts.has(name)) throw Error('字体文件未能注册')
      if (!readable(canvas, name)) {
        fonts.remove(key)
        throw Error('无法显示中文样字')
      }
      custom.set(fonts, { filename, name })
      return { serif: name, sans: name }
    } catch (cause) {
      throw new Error('EXPLAINER_FONT 加载失败 (' + (cause.code || cause.message) + ')。' + help, {
        cause,
      })
    }
  }
  const families = new Map(fonts.families.map(({ family }) => [family.toLowerCase(), family]))
  const choose = (names) =>
    names.map((n) => families.get(n.toLowerCase())).find((n) => n && readable(canvas, n))
  const serif = choose(serifNames),
    sans = choose(sansNames)
  if (!serif && !sans) throw Error('未检测到可用的中文字体。' + help)
  return { serif: serif || sans, sans: sans || serif }
}
module.exports = { resolveFonts }
