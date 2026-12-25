'use strict'
const { resolveFonts } = require('./fonts.cjs')
const quay = require('./quay.cjs'),
  street = require('./street.cjs')
const clamp = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const palette = {
  ink: '#112b31',
  night: '#091e25',
  paper: '#fff1ca',
  pad: '#f3deb0',
  gold: '#ffc251',
  orange: '#ef5632',
  sea: '#83d3c3',
  red: '#b83020',
  white: '#fff8e6',
  olive: '#3b695c',
  teal: '#19766f',
}
function makeTools(canvas, C, fonts) {
  const { Path2D } = canvas,
    save = () => C.save(),
    end = () => C.restore(),
    fade = (a) => (C.globalAlpha *= clamp(a))
  function at(x, y, k = 1, r = 0) {
    save()
    C.translate(x, y)
    C.rotate(r)
    C.scale(k, k)
  }
  function finish(f, s, w) {
    if (f) {
      C.fillStyle = f
      C.fill()
    }
    if (s) {
      C.lineWidth = w
      C.strokeStyle = s
      C.stroke()
    }
  }
  function rect(x, y, w, h, f, b = 0, s, n = 3) {
    C.beginPath()
    if (b) C.roundRect(x, y, w, h, b)
    else C.rect(x, y, w, h)
    finish(f, s, n)
  }
  function ell(x, y, a, b, f, s, n = 3) {
    C.beginPath()
    C.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
    finish(f, s, n)
  }
  function line(x, y, X, Y, c, n = 3) {
    C.beginPath()
    C.moveTo(x, y)
    C.lineTo(X, Y)
    finish(null, c, n)
  }
  function pathD(d, c, s, w = 2) {
    const p = new Path2D(d)
    if (c) {
      C.fillStyle = c
      C.fill(p)
    }
    if (s) {
      C.strokeStyle = s
      C.lineWidth = w
      C.stroke(p)
    }
  }
  function grad(x, y, X, Y, ...stops) {
    const g = C.createLinearGradient(x, y, X, Y)
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
    return g
  }
  function txt(
    m,
    x,
    y,
    z = 36,
    col = palette.ink,
    align = 'center',
    weight = 800,
    font = 'sans',
    lim = 1480,
  ) {
    C.font =
      weight + ' ' + z + 'px "' + (/serif|song|ming/i.test(font) ? fonts.serif : fonts.sans) + '"'
    C.fillStyle = col
    C.textAlign = align
    C.textBaseline = 'middle'
    C.fillText(String(m), x, y, lim)
  }
  function shine(x, y, k, col = palette.white) {
    if (k <= 0) return
    at(x, y, k)
    pathD('M0-32Q2-2 25 0Q2 2 0 32Q-2 2-25 0Q-2-2 0-32', col)
    end()
  }
  return { C, save, end, fade, at, rect, ell, line, pathD, grad, txt, shine, ...palette }
}

// A two-stop route. The count is literal, including the empty units.
function route(g, s, p, t, hit) {
  const { C, at, end, rect, ell, line, pathD, grad, txt, shine, save, ink, gold, paper, sea } = g
  rect(0, 0, 1600, 900, grad(0, 0, 0, 875, '#0b303c', '#256064', '#124348'))
  for (let i = 0; i < 42; i++) line(i * 40, 0, i * 40, 900, '#95e6cc13', 1.5)
  for (let i = 0; i < 24; i++) line(0, i * 40, 1600, i * 40, '#95e6cc13', 1.5)
  for (let i = 0; i < 104; i++) {
    const x = ((i * 181 + 17 * t) % 1660) - 44,
      y = 490 + ((i * 97) % 394)
    pathD('M' + x + ' ' + y + 'q9 8 18 0q9 8 18 0', null, '#95e6cc34', 2)
  }
  for (const k of [0, 1]) {
    const x = k ? 1388 : 212
    at(x, 400)
    ell(0, 134, 218, 79, '#0c303b40')
    ell(0, 110, 185, 56, '#1c4a46', ink, 5)
    ell(0, 92, 187, 52, '#caba7a', ink, 5)
    ell(0, 85, 182, 44, '#578b61')
    for (let j = -2; j < 3; j++) {
      const h = [97, 139, 111, 180, 78][k ? 2 - j : j + 2],
        xx = j * 51 - 25
      rect(xx, 88 - h, 52, h, j % 2 ? '#eaab63' : '#f4d796', 2, ink, 4)
      rect(xx + 33, 88 - h, 17, h, '#c47a44')
      for (let u = 0; u < h - 24; u += 25)
        rect(xx + 9, 102 - h + u, 16, 12, (k + j + u) & 1 ? '#2c5652' : '#ffe2a0')
      pathD('M' + (xx - 3) + ' ' + (91 - h) + 'l28-22 31 22Z', '#c44d34', ink, 3)
    }
    rect(-127, 147, 254, 71, ink, 13, paper, 3)
    txt(s.labels[k], 0, 179, 38, paper, 'center', 800, 'serif', 219)
    end()
  }
  const trace = 'M339 382Q800 39 1261 382'
  pathD(trace, null, '#122a32', 23)
  pathD(trace, null, '#c4eedc50', 12)
  save()
  C.setLineDash([22, 18])
  C.lineDashOffset = (s.reverse ? 1 : -1) * t * 46
  pathD(trace, null, paper, 4)
  end()
  const n = s.count
  const first = s.reverse ? 1261 : 339,
    last = 1600 - first
  for (let k = 0; k < n; k++) {
    const travel = ease((p - 0.025) / (hit - 0.025)),
      rank = k - (n - 1) / 2
    const x =
      first + (last - first) * travel + rank * 96 * (s.reverse ? -1 : 1) * (1 - 0.18 * travel)
    const y =
      (1 - travel) * 410 +
      travel * 408 -
      697 * travel * (1 - travel) +
      Math.sin(5 * t + k * 0.9) * 3
    const empty = k >= n - s.empty
    at(x, y, 0.96 + 0.11 * Math.sin(Math.PI * travel), 0.04 * Math.sin(7 * t + k))
    rect(-43, -32, 86, 74, '#0d2835', 6, ink, 4)
    rect(-43, -39, 86, 74, empty ? '#123e45' : '#cd5531', 6, empty ? sea : gold, 4)
    if (!empty)
      for (let j = -2; j <= 2; j++) line(j * 14, -29, j * 14, 23, j % 2 ? '#863623' : '#f48356', 5)
    else {
      rect(-33, -28, 66, 52, '#091d24', 3, '#477f78', 4)
      txt('空', 0, -3, 26, sea)
    }
    end()
  }
  if (p > hit) shine(last, 306, 1.4 * Math.sin(Math.PI * clamp((p - hit) / 0.24)), gold)
  at(800, 481, 1, s.reverse ? Math.PI : 0)
  for (let j = -1; j <= 1; j++) {
    at(j * 37, 0)
    pathD('M-9-10L4 0L-9 10', null, '#f4d398', 5)
    end()
  }
  end()
}
function makeRenderer(canvas, doc, clock, width) {
  const fonts = resolveFonts(canvas),
    height = (width * 9) / 16
  const frame = canvas.createCanvas(width, height),
    C = frame.getContext('2d'),
    g = makeTools(canvas, C, fonts)
  const { at, save, end, fade, rect, line, txt, grad, ink, night, paper, gold } = g
  const texture = canvas.createCanvas(width, height),
    tc = texture.getContext('2d')
  let state = 5939
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 50000; i++) {
    tc.fillStyle = i % 2 ? '#ffe8a921' : '#20130a1d'
    tc.fillRect(
      rand() * width,
      rand() * height,
      1 + (rand() * width) / 1400,
      1 + (rand() * width) / 1400,
    )
  }
  const starts = []
  let d = 0
  for (const s of doc.shots) {
    starts.push(d)
    d += s.seconds
  }
  function draw(index, f) {
    const s = doc.shots[index],
      cut = clock.cuts[index],
      dt = (f + 0.5) / doc.fps
    const t = Math.max(0, clock.artAt(dt) - starts[index]),
      p = clamp(t / s.seconds)
    const hit = s.hit ?? 0.55,
      z = (f - cut.hit) / doc.fps
    C.resetTransform()
    C.clearRect(0, 0, width, height)
    save()
    C.scale(width / 1600, width / 1600)
    C.lineCap = C.lineJoin = 'round'
    rect(0, 0, 1600, 900, night)
    const a =
      1 +
      0.019 * ease(p) +
      (s.sync === 'climax' ? 0.044 : 0.012) *
        (z < 0 ? ease((z + 0.115) / 0.115) : 1 - ease(z / 0.41))
    at(800 * (1 - a), 410 * (1 - a), a)
    const scene = { sail: quay, dock: quay, table: street, street: street, route }[s.scene]
    scene(g, s, p, t, hit)
    end()
    C.drawImage(texture, 0, 0, 1600, 900)
    rect(0, 0, 1600, 187, grad(0, 0, 0, 187, '#05212bcb', '#05212b00'))
    rect(0, 638, 1600, 262, grad(0, 638, 0, 900, '#03141e00', '#081823c2', '#061820f0'))
    if (index !== doc.shots.length - 1) {
      txt(s.place, 65, 58, 34, paper, 'left', 800, 'sans', 650)
      txt(doc.title, 1534, 58, 32, paper, 'right', 800, 'serif', 665)
    }
    const final = index === doc.shots.length - 1
    const k = ease((f - cut.start + 1) / doc.fps / (final ? 0.37 : 0.12))
    save()
    fade(k)
    const size = final ? 62 : 56,
      y = (final ? 777 : 795) + 11 * (1 - k)
    txt(s.caption, 803, y + 4, size, night, 'center', 800, 'sans', 1410)
    txt(s.caption, 800, y, size, final ? '#ffdfa2' : '#fff8e6', 'center', 800, 'sans', 1410)
    end()
    if (final && p > 0.53) {
      const stamp = ease((p - 0.53) / 0.14)
      at(800, (s.sign ? 64 : 113) + 12 * (1 - stamp), 0.95 + 0.05 * stamp)
      fade(stamp)
      for (const sign of [-1, 1]) {
        const edge = Math.min(390, [...doc.title].length * 24 + 23)
        line(sign * edge, 0, sign * (edge + 116 * stamp), 0, gold, 3)
        at(sign * (edge + 121 * stamp), 0, 1, Math.PI / 4)
        rect(-6, -6, 12, 12, gold)
        end()
      }
      txt(doc.title, 2, 4, 46, ink, 'center', 800, 'serif', 728)
      txt(doc.title, 0, 0, 46, paper, 'center', 800, 'serif', 728)
      end()
    }
    const outgoing = doc.shots[index + 1]?.transition
    const w = (f - cut.start + 0.5) / doc.fps,
      left = (cut.end - f - 0.5) / doc.fps
    for (const [kind, v, enter] of [
      [s.transition, w, true],
      [outgoing, left, false],
    ]) {
      if (!kind || v >= 0.18) continue
      if (kind === 'light') {
        save()
        fade(1 - ease(v / 0.18))
        rect(0, 0, 1600, 900, '#fff0c9')
        end()
      }
      if (kind === 'wipe') {
        const x = (enter ? 1 : -1) * ease(v / 0.18) * 1690
        rect(x, 0, 1600, 900, '#186357')
        rect(x + (enter ? 0 : 1566), 0, 34, 900, gold)
      }
    }
    if (final && left < 0.55) {
      save()
      fade(1 - ease(left / 0.55))
      rect(0, 0, 1600, 900, night)
      end()
    }
    end()
    return frame
  }
  return draw
}
module.exports = { makeRenderer, makeTools }
