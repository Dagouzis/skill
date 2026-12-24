'use strict'
const { drawMotif, drawHost } = require('./motifs.cjs')
const { fmt, assert } = require('./story.cjs')
const { sin, cos, PI, abs, max, min, round, exp } = Math,
  tau = 2 * PI
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  ease = (a, b, x) => smooth((x - a) / (b - a))
function spring(x) {
  let v = clamp(x) - 1
  return 1 + 2.4 * v ** 3 + 1.4 * v * v
}
const cream = '#fff2cf',
  gold = '#ffc763',
  jade = '#5efad3',
  red = '#ff6261',
  ink = '#06111c'
const { resolveFonts } = require('./fonts.cjs')
function makePainter(lib, width, plan) {
  const { serif, sans } = resolveFonts(lib)
  const canvas = lib.createCanvas(width, (width * 9) / 16),
    k = width / 1600
  let c = canvas.getContext('2d'),
    seed = 1
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const save = () => c.save(),
    end = () => c.restore(),
    fade = (v) => {
      c.globalAlpha *= clamp(v)
    }
  const at = (x, y, z = 1) => {
    c.translate(x, y)
    c.scale(z, z)
  }
  function rect(x, y, w, h, col, r = 0) {
    if (w <= 0 || h <= 0) return
    c.fillStyle = col
    if (!r) c.fillRect(x, y, w, h)
    else {
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fill()
    }
  }
  function dot(x, y, r, col, h = r) {
    if (h <= 0 || r <= 0) return
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, tau)
    c.fillStyle = col
    c.fill()
  }
  function line(x, y, a, b, col, w = 1) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
  function path(d, col, edge, n = 1) {
    const p = new lib.Path2D(d)
    if (col) {
      c.fillStyle = col
      c.fill(p)
    }
    if (edge) {
      c.lineWidth = n
      c.strokeStyle = edge
      c.stroke(p)
    }
    return p
  }
  function grad(y, h, ...cols) {
    let g = c.createLinearGradient(0, y, 0, y + h)
    cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v))
    return g
  }
  function halo(x, y, w, h, col, a = 0.4) {
    save()
    at(x, y)
    c.scale(w, h)
    fade(a)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    for (const [r, op] of [
      [0, 'ff'],
      [0.24, '99'],
      [0.62, '2f'],
      [1, '00'],
    ])
      g.addColorStop(r, col + op)
    rect(-1, -1, 2, 2, g)
    end()
  }
  function light(col, r = 18) {
    c.shadowBlur = k * r
    c.shadowColor = col
  }
  function text(s, x, y, px, col, mw, f = serif, weight = 800, align = 'center') {
    c.font = weight + ' ' + px + 'px "' + f + '"'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = col
    let ratio = min(1, mw / max(c.measureText(s).width, 1))
    assert(ratio > 0.45, '字数过多，请缩短文案 ' + s)
    if (ratio < 1) c.font = weight + ' ' + Math.floor(px * ratio) + 'px "' + f + '"'
    c.fillText(s, x, y)
  }
  function tile(w, h, paint) {
    let temp = lib.createCanvas(w, h),
      old = c
    c = temp.getContext('2d')
    paint()
    c = old
    return temp
  }
  const isBook = plan.shots.some((s) => s.icon === 'book')
  // Scenic back plate. Every pass uses its own seed, so checking a single frame is reproducible.
  const plate = tile(1900, 920, () => {
    seed = 337
    rect(0, 0, 1900, 920, grad(0, 920, '#040b19', '#243647', '#713036', '#10101d'))
    for (let i = 0; i < 450; i++) dot(rnd() * 1900, rnd() * 550, rnd() * 1.8, '#ffe9ad7c')
    for (let i = 0; i < 3; i++) {
      for (let x = 0; x < 1900; ) {
        let w = 42 + 130 * rnd(),
          h = 220 + 120 * i + 215 * rnd()
        rect(x, h, w, 870 - h, ['#1a2b3c', '#172333', '#101827'][i])
        rect(x + w * 0.52, h - 14, w * 0.29, 17, '#1b2635')
        for (let a = 6; a < w - 7; a += 15)
          for (let b = h + 8; b < 720; b += 21)
            if (rnd() < 0.3) rect(x + a, b, 6, 10, rnd() < 0.25 ? '#fddd9e9b' : '#4eece329')
        x += w + 6
      }
    }
    for (let j of [0, 1]) {
      save()
      if (j) {
        c.translate(1900, 0)
        c.scale(-1, 1)
      }
      if (isBook) {
        rect(0, 0, 436, 900, '#160f19')
        for (let y = 96; y < 920; y += 133) {
          let x = 3
          while (x < 414) {
            const w = 11 + 24 * rnd(),
              h = 39 + 74 * rnd()
            rect(
              x,
              y - h,
              w,
              h,
              grad(y - h, h, ...(rnd() < 0.47 ? ['#21394b', '#07131f'] : ['#632a2a', '#2e151c'])),
              3,
            )
            for (const yy of [y - h + 7, y - h + 11, y - 13]) rect(x + 1, yy, w - 2, 2, '#f2b15385')
            if (rnd() < 0.47) rect(x + 4, y - h + 17, w - 8, 10, '#e2b77080')
            x += w + 1
          }
          rect(0, y, 438, 12, '#30171a')
          rect(0, y, 438, 2, '#cf8b4577')
        }
        rect(421, 0, 24, 920, '#2b1c20')
        rect(440, 0, 2, 920, '#eaa357')
      }
      for (let x of [462, 676]) rect(x, 0, 11, 900, '#070e1d')
      end()
    }
    rect(0, 0, 1900, 920, grad(0, 920, '#01060d5c', '#16112908', '#05060f'))
  })
  const grain = tile(480, 270, () => {
    seed = 993
    let im = c.createImageData(480, 270)
    for (let i = 0; i < im.data.length; i += 4) {
      let b = rnd() * 255
      im.data[i] = im.data[i + 1] = im.data[i + 2] = b
      im.data[i + 3] = 10
    }
    c.putImageData(im, 0, 0)
  })
  function setting(t, i, level, accent, hero) {
    const drift = 23 * sin(t * 0.27)
    rect(0, 0, 1600, 900, ink)
    save()
    fade(hero ? 0.87 : 0.37)
    c.drawImage(plate, -148 + drift, -8, 1900, 920)
    end()
    halo(720 + drift * 2, 402, 1040, 576, accent, hero ? 0.15 : 0.07 + level * 0.045)
    if (hero) {
      for (let j of [0, 1]) {
        save()
        at(j ? 1430 : 191, -20)
        c.rotate(0.048 * sin(t * 1.7 + j))
        line(0, -90, 0, 120, '#111322', 8)
        rect(-17, 79, 34, 32, '#a17d53', 6)
        dot(0, 138, 38, '#fff4ae', 26)
        path('M-86 143L-38 97H38L86 143Z', grad(95, 49, '#385160', '#0e1626'), '#f2b26e', 2.6)
        rect(-85, 142, 170, 6, '#ffd786', 3)
        path('M-83 148L-281 706H281L83 148Z', grad(148, 558, '#ffae4238', '#f1873200'))
        halo(0, 152, 179, 190, gold, 0.5 + level * 0.18)
        end()
      }
    }
    seed = 682
    for (let j = 0; j < 115; j++) {
      let z = rnd(),
        x = 1650 * rnd() + sin(t + j) * 15 - 19,
        y = (rnd() * 980 + 1060 - (t % 24) * 19 * (0.3 + z)) % 970
      dot(x, y, z * 1.75, '#ffe49f61')
      if (j % 18 === 0) halo(x, y, 24, 24, gold, 0.23)
    }
  }
  function trim(x, y, w, h, col) {
    rect(x, y, w, h, col + '88', 10)
    rect(x + 2, y + 2, w - 4, h - 4, grad(y, h, '#142538', '#081523', '#07121d'), 9)
    for (const dx of [0, 1])
      for (const dy of [0, 1]) {
        let q = x + dx * w,
          b = y + dy * h
        line(q, b, q + 29 * (1 - 2 * dx), b, col, 3)
        line(q, b, q, b + 25 * (1 - 2 * dy), col, 3)
        dot(q + 11 * (1 - 2 * dx), b + 11 * (1 - 2 * dy), 2.5, col)
      }
  }
  function display(v, x, y, maxw, h, col) {
    const str = typeof v === 'number' ? fmt(v) : v
    const size = min(h / 1.55, maxw / Array.from(str).reduce((a, b) => a + (b === '.' ? 0.33 : 1), 0))
    save()
    at(x, y, size)
    c.transform(1, 0, -0.045, 1, 0, 0)
    at(-Array.from(str).reduce((a, b) => a + (b === '.' ? 0.33 : 1), 0) / 2, 0)
    for (const s of str) {
      if (s === '.') {
        dot(0.13, 0.69, 0.08, col)
        at(0.33, 0)
        continue
      }
      at(0.5, 0)
      const mask =
        s === '-'
          ? 'g'
          : ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abfgcd'][+s]
      for (const [id, a, b, r] of [
        ['a', 0, -0.73, 0],
        ['b', 0.36, -0.365, 1],
        ['c', 0.36, 0.365, 1],
        ['d', 0, 0.73, 0],
        ['e', -0.36, 0.365, 1],
        ['f', -0.36, -0.365, 1],
        ['g', 0, 0, 0],
      ]) {
        save()
        at(a, b)
        c.rotate((PI / 2) * r)
        if (!mask.includes(id)) fade(0.06)
        else light(col, 14)
        path('M-0.35 0L-0.278 -0.065H0.278L0.35 0L0.278 0.065H-0.278Z', col)
        end()
      }
      at(0.5, 0)
    }
    end()
  }
  function sweep(x, y, w, h, u, col) {
    if (u <= 0 || u >= 1) return
    save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    at(x - 90 + (w + 180) * u, y)
    c.transform(1, 0, -0.26, 1, 0, 0)
    rect(0, 0, 66, h, col + '16')
    rect(72, 0, 6, h, col + '2d')
    end()
  }
  function bloom(x, y, a, col) {
    if (a < 0 || a > 0.85) return
    let u = clamp(a / 0.85)
    save()
    fade((1 - u) ** 2)
    seed = 28
    halo(x, y, 465, 55, col, 0.58)
    halo(x, y, 240, 230, col, 0.39)
    c.beginPath()
    c.arc(x, y, 48 + 216 * ease(0, 1, u), 0, tau)
    c.strokeStyle = col
    c.lineWidth = 4 * (1 - u)
    c.stroke()
    for (let j = 0; j < 46; j++) {
      let phi = rnd() * tau,
        dist = 45 + (122 + rnd() * 221) * Math.sqrt(u),
        w = rnd() * 4 + 1
      const dx = cos(phi) * dist,
        dy = sin(phi) * dist
      line(x + dx, y + dy + 50 * u, x + dx * 1.09, y + dy * 1.09 + 50 * u, col, w * 0.52)
    }
    end()
  }
  function words(s, y, w, h) {
    let segments = s.split(/([+-]?\d+(?:\.\d+)?%?)/g)
    c.font = '800 ' + h + 'px "' + serif + '"'
    const widths = segments.map((x) => c.measureText(x).width),
      total = widths.reduce((a, b) => a + b, 0),
      z = min(1, w / total)
    assert(h * z >= 30, '字幕过密，请拆成两个镜头 ' + s)
    save()
    at(800, y, z)
    at(-total / 2, 0)
    for (let [i, v] of segments.entries()) {
      if (v) text(v, 0, 0, h, i % 2 ? gold : cream, widths[i] + 3, serif, 800, 'left')
      at(widths[i], 0)
    }
    end()
  }
  function ornament(s, t, i, u) {
    if (s.type !== 'host') {
      text(s.title, 800, 129, 61, cream, 1305)
      const a = (1 - ease(0, 0.22, u)) * 36
      for (let d of [-1, 1]) {
        line(800 + d * (18 + a), 198, 800 + d * 219, 198, gold + 'a8', 1.4)
      }
      save()
      at(800, 198)
      c.rotate(PI / 4)
      rect(-6, -6, 12, 12, gold)
      end()
    }
    rect(0, 730, 1600, 170, grad(730, 145, '#02051000', '#040711f0', '#01040b'))
    words(s.caption, 817, 1435, 52)
    let progress = (s.start + u * s.frames) / plan.frames
    rect(72, 874, 1456, 2, '#ffce7138')
    rect(72, 873, 1456 * progress, 3, gold)
    for (let a of plan.shots)
      dot(72 + (1456 * a.start) / plan.frames, 874, 3, a.start <= s.start ? gold : '#634334')
  }
  function opening(s, i, t, u, d, pulse) {
    let reveal = spring((d + 0.4) / 0.4)
    save()
    at(385, 455, 1 + 0.033 * sin(u * 2.4))
    at(-385, -455)
    halo(348, 423, 449, 394, '#ed8a34', 0.24)
    drawHost(c, 351, 476 + 5 * sin(t * 3), 585, t)
    end()
    rect(0, 723, 1600, 98, grad(723, 98, '#95614a', '#48251f', '#080a18'))
    rect(0, 722, 1600, 4, '#ffc265')
    for (let j = 0; j < 5; j++) line(0, 737 + j * 9, 1600, 737 + j * 9, '#4d253261')
    let x = 1098,
      y = 307 + sin(t * 2.6) * 7
    halo(x, y, 291, 209, gold, 0.34)
    for (let j of [0, 1]) {
      save()
      at(x, y)
      c.rotate(t * (j ? -0.15 : 0.23))
      c.beginPath()
      c.arc(0, 0, 148 + j * 18, 0.18, 5.89)
      c.strokeStyle = j ? '#ffcf7180' : '#ffc070'
      c.lineWidth = j ? 1 : 2
      c.setLineDash(j ? [3, 12] : [68, 17])
      c.stroke()
      end()
    }
    drawMotif(c, s.icon, x, y, (219 + 9 * pulse) * (0.7 + 0.3 * reveal), t)
    bloom(x, y, d, gold)
    save()
    at(1096, 555 - (1 - reveal) * 28)
    text(s.title, 0, 0, 79, cream, 883)
    const w = 454
    line(-w / 2, 78, -w / 2 + 68, 78, gold, 2)
    line(w / 2, 78, w / 2 - 68, 78, gold, 2)
    text(s.kicker, 0, 78, 36, gold, 300)
    end()
  }

  function processChain(s, t, sec, mark) {
    const n = s.steps.length,
      step = 1400 / n,
      w = step - 65
    for (let j = 0; j < n; j++) {
      let x = 800 + (j - (n - 1) / 2) * step,
        arrive = mark * (0.18 + (0.82 * j) / (n - 1)),
        dt = sec - arrive
      if (j) {
        const travel = clamp(1 + dt / min(0.44, (mark * 0.82) / (n - 1)))
        let x0 = x - step / 2 - 53
        rect(x0, 463, 106, 5, '#404855')
        rect(x0, 462, 106 * travel, 6, gold)
        if (travel > 0 && travel < 1) halo(x0 + 106 * travel, 464, 82, 45, gold, 0.9)
      }
      let z = spring(1 + dt / min(0.36, mark * 0.6))
      if (z < 0.01) continue
      save()
      fade(z)
      at(x, 464 + (1 - z) * 76)
      c.scale(z, 1)
      c.rotate(-0.11 * (1 - z))
      let col = j === n - 1 ? jade : gold
      halo(0, 6, w * 0.8, 267, col, 0.23)
      trim(-w / 2, -141, w, 282, col)
      text('0' + (j + 1), 0, -68, 41, col, 115, serif)
      line(-53, -24, 53, -24, col + 'ab', 1.8)
      wordsAtCenter(s.steps[j], 0, 39, 56, w - 40)
      function wordsAtCenter(str, x, y, sz, wd) {
        text(str, x, y, sz, col === gold ? cream : jade, wd)
      }
      for (let j = -2; j <= 2; j++) rect(j * 17 - 3, 97, 7, 4, col)
      sweep(-w * 0.5, -141, w, 282, dt / 0.49, col)
      end()
      bloom(x, 470, dt, col)
    }
  }
  function book(x, y, z, i) {
    save()
    at(x, y, z / 100)
    c.rotate(-0.12)
    at(-50, -50)
    const tint = ['#156766', '#b04534', '#214b75'][i % 3]
    path('M20 8H77Q84 8 84 15V88H19Q11 88 11 80V16Q11 8 20 8Z', tint, '#ffe5ac', 1.5)
    rect(13, 11, 10, 74, '#10142a93', 4)
    rect(17, 11, 1.6, 75, gold)
    rect(26, 15, 52, 54, '#ffd388', 1)
    rect(28, 17, 48, 50, tint)
    rect(34, 25, 36, 5, '#ffddb3')
    rect(38, 35, 28, 1.8, gold)
    save()
    at(52, 51)
    c.rotate(0.7854)
    rect(-5, -5, 10, 10, gold)
    end()
    rect(13, 75, 73, 11, cream, 4)
    line(20, 80, 84, 80, '#b77746')
    path('M62 78H73V98L67 93L62 98Z', '#ec4634')
    end()
  }
  function split(s, sec, t, mark, dt) {
    const source = 342,
      dx = 900,
      dy = 169
    for (let i = 0; i < 2; i++) {
      const ty = 460 + (2 * i - 1) * dy,
        cn = i ? gold : jade
      const pathData = 'M539 460 C690 460 708 ' + ty + ' 886 ' + ty
      path(pathData, null, '#061720', 31)
      path(pathData, null, cn + '67', 3)
      save()
      c.setLineDash([6, 26])
      c.lineDashOffset = -149 * sec
      path(pathData, null, cn, 8)
      end()
      path('M886 ' + ty + 'l-29 -18v36Z', cn)
    }
    function tray(x, y, w, h, col) {
      const X = x - w / 2,
        Y = y + h / 2
      halo(x, y, w * 0.72, h * 0.96, col, 0.12)
      rect(X, Y - h, w, h, '#0c1c29e6', 12)
      rect(X, Y - 8, w, 16, grad(Y - 8, 16, col, '#695039', '#2a171b'), 5)
      for (const z of [X, X + w - 6]) {
        rect(z, Y - h, 6, h, col + '7f', 3)
        dot(z + 3, Y - h, 6, col)
        dot(z + 3, Y - 3, 4, col)
      }
    }
    tray(source, 496, 454, 310, gold)
    text(s.labels[0] + ' ' + s.from + ' ' + s.unit, source, 279, 53, cream, 454)
    for (let j = 0; j < 2; j++) {
      const y = j ? 635 : 314,
        col = j ? gold : jade
      tray(1195, y, 581, 165, col)
      save()
      fade(ease(j ? mark - 0.22 : mark * 0.21, j ? mark : mark * 0.39, sec))
      text(s.labels[1 + j] + ' ' + (j ? s.rest : s.to) + ' ' + s.unit, 1195, y - 128, 48, col, 540)
      end()
    }
    let times = []
    const dur = mark * 0.37
    for (let q = 0; q < s.from; q++) {
      let extra = q >= s.to,
        ix = extra ? q - s.to : q,
        n = extra ? s.rest : s.to
      let columns = Math.min(4, s.from),
        rows = Math.ceil(s.from / columns)
      let z = min(100, 300 / rows)
      let slot = s.from - 1 - q
      let x0 = source + ((slot % columns) - (columns - 1) / 2) * z,
        y0 = 646 - z * 0.57 - Math.floor(slot / columns) * z
      let targetSize = min(137, 544 / min(n, 8), 156 / Math.ceil(n / 8))
      let x1 = 1195 + ((ix % 8) - (min(n, 8) - 1) / 2) * targetSize,
        y1 = (extra ? 713 : 392) - targetSize * (0.56 + Math.floor(ix / 8))
      let phase = s.from === 1 ? 1 : q / (s.from - 1),
        land = mark * (0.59 + 0.41 * phase)
      let u = ease(land - dur, land, sec),
        sz = (z * (1 - u) + targetSize * u) * (1 + 0.08 * sin(Math.PI * u))
      const x = x0 * (1 - u) + x1 * u,
        y = y0 * (1 - u) + y1 * u - sin(PI * u) * (extra ? 65 : 82)
      const node = { x, y, sz, q, u, land, col: extra ? gold : jade }
      times.push(node)
    }
    for (const { x, y, sz, q, u, land, col } of times.sort((a, b) => sin(PI * a.u) - sin(PI * b.u))) {
      save()
      at(x, y)
      c.rotate(sin(u * PI) * 0.4)
      if (u > 0 && u < 1) halo(-19, 0, 122, 86, col, 0.25)
      if (s.icon === 'book') book(0, 0, sz, q)
      else drawMotif(c, s.icon, 0, 0, sz, t)
      end()
      if (sec > land && sec - land < 0.23) halo(x, y, 104, 67, col, 0.52 * (1 - (sec - land) / 0.23))
    }
    bloom(1195, s.rest ? 635 : 314, dt, s.rest ? gold : jade)
  }
  function counts(s, t, sec, mark) {
    let n = max(s.from, s.to, 1),
      nz = abs(s.delta),
      cols = n <= 5 ? n : n <= 10 ? 5 : Math.ceil(n / 3),
      rows = Math.ceil(n / cols)
    const dy = min(191, 412 / rows),
      dx = min(205, 1084 / cols),
      h = min(dx * 0.81, dy * 0.84)
    if (s.icon === 'book' || s.icon === 'box') {
      const roll = ease(0.0, mark, sec),
        cx = 566,
        cy = 460 + (rows * dy) / 2 + 8,
        hw = (cols * dx) / 2 + 4
      save()
      at(cx, cy)
      rect(-hw, -8, hw * 2, 18, grad(-8, 18, '#f7c070', '#734131', '#402323'), 6)
      for (const side of [-1, 1]) {
        const xx = (hw - 58) * side
        line(xx, 10, xx, 34, '#bc8250', 12)
        dot(xx, 39, 20, gold)
        dot(xx, 39, 15, ink)
        dot(xx, 39, 5, cream)
        line(side * hw, 0, side * hw, -rows * dy - 12, '#c18553', 7)
        line(side * hw, -rows * dy - 11, side * (hw - 33), -rows * dy - 11, gold, 7)
        save()
        at(xx, 39)
        c.rotate(roll * 8)
        line(0, -14, 0, 14, '#c78247', 3)
        end()
      }
      end()
    }
    const p = clamp((sec / mark - 0.23) / 0.77)
    let nr = s.from + Math.sign(s.delta) * Math.floor(nz * p + 1e-6)
    let col = s.delta >= 0 ? gold : jade
    halo(1286, 417, 335, 380, col, 0.22)
    text('当前数量', 1312, 314, 35, cream, 246)
    display(nr, 1311, 467, 334, 166, col)
    text(s.unit, 1312, 633, 42, col, 239)
    line(1088, 296, 1088, 638, '#c288507a', 1.6)
    for (let j = 0; j < n; j++) {
      const row = Math.floor(j / cols),
        x = 566 + ((j % cols) - (cols - 1) / 2) * dx,
        y = 460 + (row - (rows - 1) / 2) * dy
      rect(x - dx * 0.47, y - dy * 0.46, dx * 0.94, dy * 0.92, '#ead09235', 12)
      rect(x - dx * 0.47 + 1.5, y - dy * 0.46 + 1.5, dx * 0.94 - 3, dy * 0.92 - 3, '#060f1bea', 12)
      let added = j >= s.from,
        lost = j >= s.to,
        unit = nz ? (added ? (j - s.from + 1) / nz : (s.from - j) / nz) : 0
      let dt = sec - (0.23 + 0.77 * unit) * mark
      const span = min(0.29, (0.8 * mark) / (nz || 1))
      let q = added ? spring(1 + dt / span) : lost ? 1 - ease(-span, 0, dt) : 1
      // Every slot has the same start and end position, even as an item leaves.
      if (lost && q < 0.99) {
        save()
        fade(1 - q)
        line(x - 18, y + 18, x + 18, y - 18, red, 4)
        line(x - 18, y - 18, x + 18, y + 18, red, 4)
        end()
      }
      if (q > 0.002) {
        save()
        fade(q)
        at(x, y + (1 - q) * (lost ? 90 : -64), q)
        c.rotate((q - 1) * 0.26)
        if (s.icon === 'book') book(0, 0, h, j)
        else drawMotif(c, s.icon, 0, 0, h, t)
        end()
      }
      if ((added || lost) && dt >= 0 && dt < 0.28)
        halo(x, y, dx * 0.72, dy * 0.72, col, 0.54 * (1 - dt / 0.28))
    }
    bloom(1312, 462, sec - mark, col)
  }
  function graph(s, t, sec, mark) {
    const vals = s.values,
      n = vals.length,
      start = 159,
      step = 1275 / (n - 1),
      hi = max(...vals),
      lo = min(...vals),
      span = hi - lo || 1
    let focus = s.focus,
      finish = focus === n - 1 ? mark : mark + (s.frames / plan.fps - mark) * 0.77
    let cursor =
      sec <= mark ? focus * ease(0, mark, sec) : focus + (n - 1 - focus) * ease(mark, finish, sec)
    let xx = (j) => start + j * step,
      yy = (j) => 606 - 253 * ((vals[j] - lo) / span + (hi === lo ? 0.5 : 0))
    trim(83, 257, 1434, 465, s.sync === 'climax' ? gold : '#557997')
    for (let j = 0; j < 6; j++) line(start, 346 + 53 * j, 1435, 346 + 53 * j, '#a0bee51f', 1.4)
    let d = 'M' + xx(0) + ' ' + yy(0)
    for (let j = 0; j < n; j++) {
      const x = xx(j)
      line(x, 327, x, 636, '#c0edff17', 1)
      text(s.labels[j], x, 673, 30, cursor >= j ? cream : '#859eb3', min(step * 0.97, 148), sans, 500)
      if (j > 0) d += 'L' + x + ' ' + yy(j)
    }
    save()
    c.beginPath()
    c.rect(start - 12, 290, cursor * step + 12, 351)
    c.clip()
    path(d + 'V636H159Z', grad(350, 290, '#f0b04545', '#f0b04500'))
    for (let j = 1; j < n; j++) {
      let col = vals[j] >= vals[j - 1] ? gold : jade
      light(col, 13)
      line(xx(j - 1), yy(j - 1), xx(j), yy(j), col, 6)
    }
    end()
    let j = min(n - 2, Math.floor(cursor)),
      x = xx(cursor),
      y = yy(j) + (yy(j + 1) - yy(j)) * (cursor - j)
    for (let m = 0; m <= cursor; m++) {
      let col = m === focus ? gold : cream
      dot(xx(m), yy(m), 9, col)
      dot(xx(m), yy(m), 4, ink)
      if (m === 0 || m === focus || m === n - 1) {
        text(fmt(vals[m]) + ' ' + s.unit, xx(m), yy(m) - 38, 34, col, min(step * 0.95, 145))
      }
    }
    const col = vals[j + 1] < vals[j] ? jade : gold
    halo(x, y, 101, 98, col, 0.73)
    dot(x, y, 10, cream)
    if (cursor >= focus) {
      line(xx(focus), yy(focus) + 14, xx(focus), 636, gold + '84', 2)
      bloom(xx(focus), yy(focus), sec - mark, gold)
      if (s.badge) {
        let bx = 400,
          by = 340,
          best = -Infinity
        for (let cx of [400, 1200, 800])
          for (let cy of [340, 558]) {
            let clearance = 300
            for (let q = cx - 168; q <= cx + 168; q += 8) {
              const u = (q - start) / step,
                l = Math.floor(u),
                py = yy(l) + (u - l) * (yy(l + 1) - yy(l))
              clearance = min(clearance, abs(py - cy))
            }
            if (abs(cx - xx(focus)) < 229) clearance -= 70
            if (clearance > best) {
              bx = cx
              by = cy
              best = clearance
            }
          }
        let a = spring((sec - mark + 0.12) / 0.16)
        if (best < 60) {
          by = 203
          bx = 1170
          a *= 0.62
        }
        save()
        fade(a)
        at(bx, by, 1 + 0.3 * (1 - a))
        c.rotate(-0.092)
        light(red, 10)
        rect(-146, -39, 292, 78, red, 6)
        c.shadowBlur = 0
        rect(-141, -34, 282, 68, '#251222', 4)
        text(s.badge, 0, 0, 39, '#ff6f62', 256)
        end()
      }
    }
  }
  function compare(s, sec, mark, t) {
    const col = s.delta > 0 ? gold : s.delta < 0 ? jade : cream
    const a = clamp(sec / mark),
      r = spring((sec - mark + 0.05) / 0.29)
    for (const j of [0, 1]) {
      const center = j ? 1160 : 440,
        m = j ? col : cream
      save()
      at(center, 423)
      fade(j ? 0.45 + 0.55 * a : 1)
      trim(-282, -159, 564, 318, j ? col : '#9b6b44')
      text(j ? '变化后' : '原来', 0, -95, 37, m, 250)
      display(
        j
          ? Number(
              (s.from + s.delta * ease(0.09, 1, a)).toFixed(
                Number.isInteger(s.from) && Number.isInteger(s.to) ? 0 : 2,
              ),
            )
          : s.from,
        0,
        5,
        464,
        99,
        m,
      )
      text(s.unit, 0, 105, 32, m, 207)
      if (j) sweep(-282, -159, 564, 318, (sec - mark) / 0.5, m)
      end()
    }
    for (let j = -1; j <= 1; j++) {
      save()
      fade(0.57 + 0.4 * sin(sec * 6 - j))
      at(800 + 43 * j, 420)
      path('M-11 -32 L11 0 -11 32', null, col, 8)
      end()
    }
    bloom(1160, 415, sec - mark, col)
    save()
    fade(r)
    at(800, 671, 1.3 - 0.3 * r)
    c.rotate(0.025 * (1 - r))
    let change =
      s.delta === 0
        ? '保持不变'
        : s.pct !== null
          ? (s.delta > 0 ? '增加 ' : '减少 ') + s.pct.replace(/^-/, '')
          : '相差 ' + fmt(abs(s.delta)) + ' ' + s.unit
    light(col, 18)
    text(change, 0, 0, 76, col, 1020)
    end()
  }
  return function draw(s, i, f) {
    const sec = f / plan.fps,
      t = (s.start + f) / plan.fps,
      u = f / s.frames,
      mark = s.hit / plan.fps,
      dt = sec - mark
    const beat = s.pulses.reduce(
      (a, b) => max(a, b.f <= f ? b.w * exp((-(f - b.f) * 12) / plan.fps) : 0),
      0,
    )
    const peak = s.sync === 'climax'
    let accent = peak ? gold : i % 2 ? jade : '#ffae49'
    c.resetTransform()
    c.scale(k, k)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    setting(t, i, beat, accent, s.type === 'host')
    const from = 1 - ease(0, 0.14, u),
      shock = peak && dt >= 0 ? exp(-dt * 8) : 0
    save()
    at(800 + from * 25, 450, 1 + 0.038 * from + beat * 0.005 + shock * 0.036)
    at(-800, -450)
    if (s.type === 'host') opening(s, i, t, u, dt, beat)
    else if (s.type === 'flow') split(s, sec, t, mark, dt)
    else if (s.type === 'chain') processChain(s, t, sec, mark)
    else if (s.type === 'count') counts(s, t, sec, mark)
    else if (s.type === 'trend') graph(s, t, sec, mark)
    else compare(s, sec, mark, t)
    end()
    let shade = c.createRadialGradient(800, 413, 362, 800, 413, 966)
    shade.addColorStop(0, '#02091900')
    shade.addColorStop(1, '#020310a1')
    rect(0, 0, 1600, 900, shade)
    if (shock > 0) halo(854, 421, 980, 524, gold, 0.18 * shock)
    for (let x = 0; x < 1600; x += 480) for (let y = 0; y < 900; y += 270) c.drawImage(grain, x, y)
    ornament(s, t, i, u)
    const cutIn = i > 0 && sec < 0.19,
      cutOut = i < plan.shots.length - 1 && (s.frames - f) / plan.fps < 0.14
    if (cutIn || cutOut) {
      const u = cutIn ? ease(0, 0.19, sec) : ease(0.14, 0, (s.frames - f) / plan.fps)
      save()
      at(1870 * u, 0)
      c.transform(1, 0, -0.28, 1, 0, 0)
      rect(cutIn ? -1970 : 0, -3, 1971, 911, '#060f1c')
      rect(0, -3, 6, 911, accent)
      rect(cutIn ? -40 : 40, -3, 3, 911, accent + '70')
      end()
    }
    const remaining = (plan.frames - s.start - f - 1) / plan.fps
    save()
    fade(1 - ease(0, 0.2, t) + 1 - ease(0, 0.29, remaining))
    rect(0, 0, 1600, 900, '#030811')
    end()
    return canvas
  }
}
module.exports = { makePainter }
