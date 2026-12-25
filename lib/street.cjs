'use strict'

// The counter and the desk share a baseline. Keep a stable inventory while
// changing scale and spacing, including when a shelf is emptied entirely.
const { PI, sin, cos, abs, min, max } = Math
const unit = (x) => max(0, min(1, x))
const mix = (a, b, u) => a + (b - a) * u
function ease(a, b, x) {
  const q = unit((x - a) / (b - a))
  return q * q * (3 - 2 * q)
}
function pulse(x) {
  return sin(PI * unit(x))
}

function signboard(G, text, street) {
  if (!text) return
  const { at, end, rect, line, txt, ell, ink, paper, gold } = G
  const w = max(147, 68 + [...text].length * 26)
  at(800, street ? 161 : 160)
  if (street)
    for (const d of [-1, 1]) {
      line(d * (w - 41), -185, d * (w - 41), -38, ink, 10)
      line(d * (w - 41) - 2, -185, d * (w - 41) - 2, -38, gold, 2)
    }
  rect(-w + 6, -39, 2 * w, 91, '#041c27a8', 9)
  rect(-w, -46, 2 * w, 92, street ? '#a52d22' : '#f2d095', 9, ink, 5)
  rect(7 - w, -39, 2 * w - 14, 78, null, 6, street ? gold : '#a34a25', 2.6)
  for (const d of [-1, 1]) {
    ell(d * (w - 28), 1, 8, 8, street ? gold : '#ab3a2b', ink, 2)
    line(d * (w - 48), -20, d * (w - 48), 20, street ? gold : '#ab3a2b', 2)
  }
  txt(text, 0, -2, 47, street ? paper : ink)
  end()
}

function streetBack(G, p, t) {
  const { at, end, rect, ell, line, pathD, grad, ink, night, red, teal, white, paper, gold } = G
  rect(0, 0, 1600, 900, grad(0, 0, 0, 525, '#348c9e', '#ffc97c', '#c86946'))
  at(-15 + 15 * p, 0)
  for (let i = 0; i < 11; i++) {
    const x = i * 155 - 20,
      y = 107 + 54 * sin(i * 2)
    rect(x, y, 164, 410, i % 2 ? '#a9774b' : '#ce9763')
    for (let j = 0; j < 3; j++) rect(x + 17 + 45 * j, y + 32, 24, 73, '#554938')
    rect(x - 8, y, 177, 12, '#965332')
  }
  // Recessed gates and warm afternoon shafts of light.
  for (let j = -1; j <= 1; j++) {
    at(800 + j * 650, 0)
    rect(-324, 102, 648, 472, '#985539', 0, ink, 4)
    rect(-304, 145, 608, 430, grad(-289, 128, 210, 620, night, '#2b5e58', '#d68a53'), 3, ink, 8)
    for (let k = -4; k <= 4; k++) {
      const x = 63 * k
      rect(x - 26, 160, 52, 117, k % 2 ? '#e68547' : '#ffbf61', 0, ink, 5)
      line(x, 160, x, 277, '#552e22', 6)
      line(x - 26, 220, x + 26, 220, '#553927', 6)
      rect(x - 27, 284, 56, 280, '#511c1238')
    }
    rect(-308, 276, 616, 16, '#693325', 1, ink, 3)
    rect(-308, 276, 616, 4, '#cb7e48')
    for (let d of [-1, 1]) {
      rect(d * 305 - 23, 168, 47, 400, '#733323', 2, ink, 4)
      rect(d * 305 - 17, 177, 8, 398, '#cc6e38')
      rect(d * 305 - 23, 344, 47, 35, '#1b3b38', 2, ink, 4)
      ell(d * 305, 360, 5, 5, gold)
    }
    end()
  }
  for (let j = 0; j < 2; j++)
    pathD('M' + (746 + j * 122) + ' 160l-460 385h102l457-385Z', '#ffdd7114')
  end()
  // Striped valance. Its scallops lift slightly in the moving air.
  line(-20, 104, 1620, 104, night, 22)
  for (let j = 0; j < 24; j++) {
    const x = -35 + j * 73,
      y = 110 + 5 * sin(t * 2 + j * 0.36),
      f = j % 2 ? paper : teal
    rect(x, 0, 74, y, f)
    ell(x + 37, y, 36.6, 23, f)
    rect(x + 4, 0, 5, y - 4, '#ffebba39')
    line(x + 7, y, x + 66, y, j % 2 ? '#c9a866' : '#16514c', 2)
  }
  for (const x of [230, 1370]) {
    at(x, 106, 0.94, 0.055 * sin(t * 1.8 + x * 0.002))
    line(0, 0, 0, 218, night, 5)
    rect(-6, 170, 12, 67, red, 3, ink, 3)
    ell(0, 105, 73, 82, grad(-72, 89, 71, 78, '#92261c', '#ff8d32', red, '#7e2726'), ink, 4)
    for (let k = 1; k <= 2; k++) ell(0, 105, 24 * k, 81, null, '#9c301d', 2)
    for (let j = -3; j < 4; j++) {
      const b = 69 * Math.sqrt(1 - (j * 0.23) ** 2)
      line(-b, 105 + j * 18, b, 105 + j * 18, '#5e2a244c', 2)
    }
    for (const y of [18, 171]) {
      rect(-35, y, 70, 22, '#2f443c', 5, ink, 4)
      rect(-31, y + 6, 62, 5, gold, 2)
    }
    ell(-35, 68, 10, 13, white)
    end()
  }
  for (let j = 0; j < 29; j++) {
    const x = ((j * 383 + t * (16 + (j % 9))) % 1680) - 40
    ell(x, 204 + ((j * 71) % 245) + 12 * sin(j + t), (j % 3) + 1, (j % 3) + 1, '#ffd2778a')
  }
}

function deskBack(G, p) {
  const { rect, line, pathD, grad, ink } = G
  rect(0, 0, 1600, 900, grad(20, 80, 1390, 720, '#80432b', '#bc6b3d', '#7b412d'))
  for (let i = 0; i < 10; i++) {
    const y = i * 100 + 22
    line(0, y, 1600, y, '#59251a', 6)
    line(0, y + 4, 1600, y + 4, '#ea9d68', 3)
    for (let k = 0; k < 8; k++) {
      const x = ((k * 411 + 117 * i) % 1680) - 46
      line(x, y + 13 + k * 9, x + 126, y + 12 + k * 9, '#572f2242', 2)
    }
  }
  const x = 85 * p
  pathD('M' + (386 + x) + ' 0l-653 800h214L' + (566 + x) + ' 0Z', '#fff6aa27')
  pathD('M' + (617 + x) + ' 0l-652 820h61L' + (670 + x) + ' 0Z', '#fff6aa27')
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++)
      line(800 + side * (173 + 13 * k), 25, 800 + side * (649 + 13 * k), 145, ink, 3)
    line(800 + side * 207, 37, 800 + side * 673, 153, '#fee19e', 3)
  }
}

function counter(G, street) {
  const { rect, ell, line, grad, ink, gold } = G
  if (!street) {
    rect(50, 287, 1516, 535, '#290e0e66', 33)
    rect(41, 270, 1518, 539, grad(30, 220, 1470, 775, '#3a7c6c', '#204f49', '#123b3a'), 30, ink, 7)
    for (const x of [51, 62]) rect(x, 229 + x, 1600 - 2 * x, 621 - 2 * x, null, 25, '#edbc75', 2.5)
    for (const x of [88, 1512])
      for (const y of [316, 762]) {
        ell(x, y, 12, 12, gold, ink, 3)
        line(x - 6, y + 5, x + 6, y - 5, '#733227', 4)
      }
    for (let i = 0; i < 56; i++) line(89 + i * 26, 330, 89 + i * 26, 738, '#ffecc10b', 1.8)
    return
  }
  rect(0, 410, 1600, 490, grad(0, 410, 0, 700, '#a05a33', '#e5a156', '#c97848'), 1, ink, 5)
  for (const y of [415, 472, 556, 693]) {
    line(0, y, 1600, y, '#73372a', 5)
    line(0, y + 5, 1600, y + 5, '#ffdf84', 3)
  }
  for (let i = -9; i <= 9; i++) line(800 + 63 * i, 417, 800 + 135 * i, 701, '#7e392f', 2.8)
  for (let i = 0; i < 44; i++) {
    const x = ((i * 537) % 1634) - 64,
      y = 430 + ((i * 41) % 243)
    line(x, y, x + 56 + (i % 27), y, '#7e3e2254', 2.3)
  }
  rect(0, 699, 1600, 216, grad(0, 707, 0, 850, '#834427', '#51281c'))
  for (let i = 0; i < 16; i++) rect(8 + 106 * i, 728, 94, 161, '#683823', 6, ink, 3)
  rect(-36, 706, 1672, 29, '#b26935', 3, ink, 6)
  line(0, 710, 1600, 710, '#fbc778', 5)
}

function peek(G, street, maxCount, p, t, hit) {
  const { at, end, pathD, ell, rect, line, night, ink, teal, paper, pad, white, gold } = G
  const up = ease(hit - 0.27, hit - 0.075, p) * (1 - ease(hit + 0.07, min(0.99, hit + 0.25), p))
  if (up < 0.01) return
  const y = street ? 410 : 269,
    k = street ? 0.644 : 0.507
  const x = street && maxCount > 1 ? 800 : 1180
  at(x + 13 * sin(t * 3.7), y + k * (198 - 333 * up), k, -0.05 + 0.043 * sin(3 * t))
  rect(-144, 38, 288, 246, teal, 74, ink, 5)
  pathD('M-45 73L0 129L45 73V138L0 175L-45 138Z', paper, night, 3)
  pathD(
    'M-135-50L-153-155Q-154-170-134-160L-66-115Q0-136 63-115L137-159Q152-167 150-147L136-47Z',
    night,
    ink,
    8,
  )
  pathD('M-130-130L-90-101L-124-84Z M125-129L85-103L121-87Z', '#e38868')
  ell(0, -10, 154, 116, night)
  for (const d of [-1, 1]) {
    const g = 1 - 0.95 * pulse((p - hit + 0.066) / 0.061)
    const dx = 63 * d + (x > 1000 ? -10 : 11) * (2 * ease(hit - 0.02, hit + 0.08, p) - 1)
    ell(64 * d, -20, 51, 48, '#213f43', gold, 6)
    ell(63 * d, -20, 29, 36 * g, '#ffdb74')
    ell(dx, -12, 13, 28 * g, night)
    if (g > 0.82) ell(dx + 4, -24, 4, 6, white)
    for (let i = 0; i < 3; i++)
      line(101 * d, 24 + i * 9, 184 * d - 6 * d * (i % 2), 10 + i * 25, pad, 2.5)
  }
  line(-13, -22, 13, -22, gold, 5)
  pathD('M-14 19Q0 12 14 19L0 31Z', '#ef8965')
  pathD('M-26 36Q-19 50 0 32Q20 52 28 36', null, white, 4)
  at(-7, -111, 1, -0.08)
  pathD('M-85 0Q-75-89 28-70Q82-56 83 0Z', '#34695c', night, 5)
  rect(-82, -11, 163, 25, '#469279', 9, night, 5)
  ell(0, 0, 14, 14, gold)
  end()
  end()
}

// Two hinged doors foreshorten, pass edge-on, then show the corrugated inside.
function box(G, open, t) {
  const { C, rect, ell, line, pathD, grad, ink, night, gold, pad, teal, white, sea, at, end } = G
  pathD('M-148-191L-134-211H134L148-191Z', '#ffab61', ink, 4)
  for (let i = -5; i <= 5; i++) line(i * 23, -207, i * 25, -194, '#b4532d', 6)
  rect(-149, -192, 298, 193, '#dc6032', 5, ink, 5)
  rect(-138, -182, 276, 169, grad(0, -183, 0, -9, night, '#234449', '#5e9486'), 0, ink, 4)
  rect(-92, -148, 184, 100, '#10323c', 2, ink, 3)
  for (let j = -4; j <= 4; j++) {
    rect(20 * j - 6, -143, 13, 92, '#1d4c54')
    line(20 * j + 6, -141, 20 * j + 6, -52, '#367171', 2)
  }
  pathD('M-135 -17L-92 -50H92L135 -17Z', '#538577')
  for (let k = -4; k <= 4; k++) line(k * 19, -49, k * 28, -18, '#224643', 2)
  for (const d of [-1, 1]) {
    line(137 * d, -180, 92 * d, -149, '#386068', 3)
    line(137 * d, -17, 92 * d, -49, sea, 2)
    line(137 * d, -107, 92 * d, -106, ink, 3)
  }
  for (let j = 0; j < 11; j++) {
    const x = j * 24 - 131
    pathD('M' + x + ' -12h12l-6 9h-12Z', gold)
  }
  const a = open * 1.736,
    dx = cos(a)
  for (const d of [-1, 1]) {
    // Keep the side panels inside their own slot, even at a six-box count.
    at(139 * d, -98)
    C.transform(-d * dx, 0, 0, 1, 0, 0)
    if (abs(dx) > 0.008) {
      const f = dx > 0 ? '#d95230' : teal
      rect(0, -86, 139, 171, f, 2, ink, 3)
      for (let j = 0; j < 4; j++) {
        rect(8 + 32 * j, -79, 24, 157, dx > 0 ? '#a73221' : '#13574f', 3)
        rect(11 + 32 * j, -79, 15, 154, dx > 0 ? '#cb4226' : '#328479', 3)
        line(15 + 32 * j, -74, 15 + 32 * j, 67, dx > 0 ? '#ff7641' : sea, 2.5)
      }
      for (const x of [29, 111]) {
        rect(x - 5, -82, 10, 162, '#d7c799', 2, ink, 2.5)
        for (const h of [-68, 36, 64]) rect(x - 8, h, 16, 9, '#a19d79', 2, ink, 2)
      }
      rect(78, 22, 42, 8, pad, 2, ink, 2)
      if (d === 1) {
        rect(45, -66, 52, 38, pad, 2, night, 2)
        pathD('M60 -37V-55m-6 6l6-6 6 6 M81 -37V-55m-6 6l6-6 6 6', null, ink, 3)
      } else {
        rect(47, -65, 48, 29, night, 2)
        for (let j = 0; j < 8; j++) line(52 + j * 5, -60, 52 + j * 5, -41, white, j % 3 ? 2 : 4)
      }
    }
    end()
    line(d * 139 * (1 - dx), -182, d * 139 * (1 - dx), -14, ink, 4)
    for (const y of [-182, -105, -18]) {
      rect(d * 141 - 8, y - 8, 16, 17, '#e2934d', 2, ink, 3)
      ell(d * 141, y, 3.6, 3.6, ink)
    }
  }
  if (open > 0.8) {
    for (let i = 0; i < 5; i++) {
      const x = 84 * sin(0.6 * t + i * 3.72),
        y = -99 + 32 * cos(i * 2 + t)
      ell(x, y, 1.2 + (i % 2), 1.2 + (i % 2), '#ffefb27a')
    }
  }
}

function tea(G, t) {
  const { at, end, ell, line, grad, pathD, night, ink, teal, pad, paper, white, gold, red } = G
  ell(0, -21, 144, 24, pad, night, 5)
  ell(0, -25, 133, 17, paper, teal, 4)
  pathD(
    'M-104-132Q-100-30-42-26L42-26Q100-30 104-132Z',
    grad(-104, 0, 104, 0, '#e5b578', white, paper, '#d39d59'),
    ink,
    5,
  )
  pathD('M-97-97Q0 -67 97-97 M-68-39Q0 -20 68-39', null, teal, 6)
  ell(0, -133, 104, 24, paper, night, 5)
  ell(0, -130, 91, 18, '#ac4d1c', teal, 2)
  ell(0, -127, 77, 12, '#e1852f')
  line(-59, -128, -17, -136, '#ffdfa1', 4)
  for (let j = -1; j <= 1; j++) {
    at(j * 54, -64 - j * j * 6, j === 0 ? 1 : 0.72, 0.2 * j)
    for (let i = 0; i < 5; i++) ell(10 * sin(i * PI * 0.4), 10 * cos(i * PI * 0.4), 7, 7, red)
    ell(0, 0, 5, 5, gold)
    end()
    const sw = 13 * sin(t * 3.8 + j * 2)
    pathD('M' + 47 * j + ' -142q' + (19 + sw) + ' -20 0 -38t' + sw + ' -39', null, '#fffadd98', 5)
  }
}

function rice(G) {
  const { ell, pathD, at, end, line, ink, pad, paper, red, teal, gold, grad } = G
  pathD(
    'M-105-134Q-151-52-107-8Q0 9 107-8Q151-52 105-134Z',
    grad(-114, 0, 103, 0, '#b17944', '#f6d494', '#c88a4d'),
    ink,
    5,
  )
  for (const d of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = d * (80 + i * 10)
      line(x, -116, x + d * 9, -30, '#6c45223d', 3)
    }
  pathD('M-121-124Q-104-158-46-167Q27-220 121-124Z', paper, ink, 4)
  for (let i = 0; i < 55; i++) {
    const x = ((i * 41) % 201) - 100,
      y = -128 - (27 - (i % 27)) * (1 - abs(x) / 100) * 1.61
    at(x, y, 1, i)
    ell(0, 0, 8, 3.6, paper, '#dfb979', 1.7)
    end()
  }
  pathD('M-128-135Q0-115 128-135L119-105Q0-92-119-105Z', pad, ink, 5)
  pathD('M-106-121Q0-106 106-121', null, teal, 4)
  ell(0, -54, 46, 42, red, ink, 4)
  line(0, -82, 0, -26, paper, 3)
  for (let i = 0; i < 3; i++)
    for (const d of [-1, 1]) {
      at(11 * d, -74 + i * 15, 1, 0.9 * d)
      ell(0, 0, 5, 10, gold)
      end()
    }
}

function letter(G) {
  const { rect, pathD, line, ell, pad, paper, gold, red, ink, teal } = G
  rect(-142, -183, 284, 181, '#deac69', 7, ink, 5)
  for (let i = 0; i < 12; i++)
    for (const h of [-176, -18]) {
      const x = -126 + 22 * i
      line(x, h + 6, x + 7, h, i % 2 ? red : teal, 6)
    }
  rect(-127, -159, 254, 132, pad, 3)
  pathD('M-126-28L-6-126L126-28Z', '#f6d9a2', ink, 3)
  pathD('M-126-158H126L0-57Z', paper, ink, 4)
  ell(0, -70, 29, 28, red, ink, 3)
  ell(0, -70, 21, 20, null, '#f5894c', 3)
  pathD('M-15-67L17-80L4-61L-2-69Z', gold)
}

function coin(G, t) {
  const { ell, rect, line, at, end, shine, ink, night, gold, pad } = G
  ell(0, -94, 105, 96, '#ad671f', ink, 5)
  ell(0, -107, 105, 96, '#ffb539', ink, 5)
  ell(0, -107, 93, 85, pad, ink, 3)
  ell(0, -107, 84, 77, gold, '#af6c29', 4)
  at(0, -107)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    line(69 * sin(a), 61 * cos(a), 78 * sin(a), 69 * cos(a), '#9d5c23', 4)
  }
  rect(-38, -34, 76, 68, pad, 4, ink, 3)
  rect(-25, -22, 50, 44, night, 2)
  rect(-22, -14, 44, 34, '#35554a', 2)
  end()
  shine(58, -178, 0.88 * max(0, sin(t * 4)))
}

function ticket(G) {
  const { rect, pathD, line, ell, pad, gold, teal, red, ink } = G
  pathD('M-151-169H151V-107Q116-87 151-66V-3H-151V-66Q-116-87-151-107Z', pad, ink, 5)
  rect(-126, -153, 251, 17, red, 2)
  rect(-126, -31, 251, 12, teal, 2)
  for (let i = 0; i < 9; i++) line(62, -149 + i * 15, 62, -140 + i * 15, ink, 3)
  for (let i = 0; i < 10; i++) line(74 + 5 * i, -119, 74 + 5 * i, -52, ink, i % 3 ? 2.4 : 5)
  rect(-102, -120, 56, 67, teal, 8, ink, 4)
  rect(-89, -109, 29, 24, gold, 2)
  rect(-57, -97, 80, 48, red, 4, ink, 4)
  rect(-5, -124, 18, 30, ink)
  line(-116, -49, 37, -49, ink, 6)
  for (let i = 0; i < 3; i++) ell(-82 + 43 * i, -48, 14, 14, gold, ink, 5)
}

const props = { box, tea, rice, letter, coin, ticket }
function placement(n, index, street, roomForCat) {
  const step = min(1460 / max(1, n), street && roomForCat ? 466 : 550)
  return {
    x: 800 + step * (index - (n - 1) / 2),
    scale: step / 374,
    y: (street ? 651 : 671) - max(0, 455 - step) * 0.19,
  }
}

module.exports = function draw(G, s, p, t, hit = 0.55) {
  const { at, end, ell, shine, save, fade } = G
  const street = s.scene === 'street',
    item = s.item ?? 'box'
  const count = s.count ?? 1,
    from = s.from ?? count,
    empty = s.empty ?? 0
  const n = max(from, count),
    delta = count - from
  const sign = s.sign || ''
  if (street) streetBack(G, p, t)
  else deskBack(G, p)
  if (s.cameo) peek(G, street, n, p, t, hit)
  counter(G, street)
  signboard(G, sign, street)
  // New items land in order. Give the last one the strongest accent.
  const arrange =
    delta < 0 ? ease(hit, min(0.99, hit + 0.19), p) : ease(hit - 0.247, hit - 0.126, p)
  for (let i = 0; i < n; i++) {
    const born = i >= from,
      gone = i >= count,
      changed = born || gone
    const delay = changed && abs(delta) > 1 ? (0.093 * (n - i - 1)) / (abs(delta) - 1) : 0
    const impact = hit - delay
    const add = ease(impact - 0.154, impact, p),
      remove = ease(impact - 0.126, impact, p)
    const amount = born ? add : gone ? 1 - remove : 1
    if (amount < 0.001) continue
    const a = placement(born ? count : from, i, street, s.cameo)
    const b = placement(gone ? from : count, i, street, s.cameo)
    const x = mix(a.x, b.x, arrange),
      base = mix(a.y, b.y, arrange)
    const k = mix(a.scale, b.scale, arrange)
    const openable = item === 'box' && i < count && i >= count - empty
    const unlock = hit - 0.062 + (0.076 * (i - count + 1)) / max(1, empty - 1)
    const open = openable ? ease(unlock - 0.064, unlock + 0.062, p) : 0
    const jump = changed || openable ? 0 : 13 * pulse((p - hit + 0.096) / 0.096)
    const recoil = pulse((p - impact) / 0.085)
    const airborne = 1 - amount
    const y = base - (jump + airborne * 139 + recoil * 3) * k
    const lean = item === 'letter' || item === 'ticket' ? sin(i * 4 + 1.5) * 0.048 : 0
    save()
    fade(unit(amount * 2.6))
    ell(x, base + 5 * k, 149 * k * amount, 18 * k * amount, '#0e161867')
    ell(x, base + 4 * k, 122 * k * amount, 9 * k * amount, '#0d171976')
    at(
      x,
      y,
      k * (1 - airborne * 0.75) * (1 + 0.029 * recoil),
      lean + airborne * (gone ? 0.21 : -0.18),
    )
    G.C.scale(1, 1 - 0.068 * recoil)
    if (item === 'box') box(G, open, t)
    else props[item](G, t + 0.32 * i)
    if (openable) {
      const glint = pulse((p - unlock - 0.015) / 0.118)
      if (glint > 0) shine(22, -95, glint * 0.78)
    } else {
      const glint = pulse((p - impact) / 0.111)
      if (glint > 0) shine(115, -174, glint * 0.92)
    }
    end()
    end()
  }
}
