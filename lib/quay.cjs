'use strict'

// Side elevation. The crane and deck share the same slot coordinates, even while the ship settles.
const { sin, cos, min, max, PI } = Math
const clip = (x) => min(1, max(0, x))
function ease(a, b, v) {
  const k = clip((v - a) / (b - a))
  return k * k * (3 - 2 * k)
}
const mix = (a, b, k) => a + (b - a) * k
const mod = (i, n) => ((i % n) + n) % n
const hull = '#123846',
  shade = '#15323d',
  jade = '#398a89',
  linen = '#fff1c7',
  rust = '#ad382b'

function coast(G, p, t, dawn, dock, direction) {
  const { C, at, end, rect: b, ell: o, pathD: d, line: l, grad, shine } = G
  const drift = (0.5 - p) * (dock ? 15 : direction * 132)
  // Two moving cloud banks over a slowly rising sun.
  b(
    0,
    0,
    1600,
    900,
    grad(
      0,
      0,
      0,
      494,
      ...(dawn
        ? ['#276279', '#9ac1b2', '#fce29f', '#ff9760']
        : ['#143d53', '#457889', '#85b1b1', '#e7c599']),
    ),
  )
  const x = (dock ? 1225 : direction > 0 ? 1138 : 440) + 0.21 * drift,
    y = dawn ? 293 - 91 * p : 244 - 17 * p
  const glow = C.createRadialGradient(x, y, 23, x, y, 410)
  glow.addColorStop(0, '#fff1b0ed')
  glow.addColorStop(1, '#ffda7d00')
  o(x, y, 410, 410, glow)
  o(x, y, 89, 89, dawn ? '#fff7c5' : '#ffe6ad')
  for (let i = 0; i < 7; i++) {
    at(i * 269 - 39 + t * 5 + drift * 0.16, 109 + ((i * 81) % 171), 0.57 + (i % 4) * 0.2)
    d(
      'M-178 0L-82-8Q-54-27-33-18Q-9-53 40-25Q69-28 84-11L215 0L46 4L114 10L-53 9L-23 3Z',
      '#fff3d77d',
    )
    l(-117, 15, -37, 15, '#ffefbc99', 3)
    end()
  }
  at(drift * 0.28, 0)
  d(
    'M-140 399L42 204L135 227L251 184L357 288L440 270L568 328L664 246L785 298L849 283L1060 372L1272 254L1378 278L1516 190L1730 303V496H-140Z',
    dawn ? '#7e9f95' : '#5d8890',
  )
  d(
    'M251 184L307 254L238 220L147 256ZM664 246L774 322L669 273L584 325ZM1272 254L1173 331L1271 293L1394 291Z',
    '#f7dea362',
  )
  end()
  at(drift * 0.56, 0)
  d(
    'M-160 280L12 304L111 238L224 315L351 336L470 417L617 357L738 359L849 415L1058 339L1141 357L1297 303L1373 325L1551 233L1730 305V500H-160Z',
    dawn ? '#3b747b' : '#386579',
  )
  d(
    'M-155 314L39 383L112 276L111 238L206 333L262 367L406 422L491 430L616 357L570 433L845 488H-155ZM1000 495L1297 303L1264 370L1406 349L1551 233L1492 355L1670 273L1790 493Z',
    '#1847586e',
  )
  for (let j = 0; j < 5; j++) o(j * 440 - 85, 375 + 11 * (j % 2), 260, 12, '#fff1bd2a')
  end()
  at(drift, 0)
  // A long waterfront assembled from one repeatable set of warehouses.
  for (let i = 0; i < 31; i++) {
    const u = i * 61 - 118,
      high = 33 + ((i * 61) % 87),
      h = 484 - high
    b(u, h, 62, high, ['#779997', '#588489', '#b7a883', '#9f7965', '#4d7a85'][i % 5])
    b(u, h, 17, high, '#133e506e')
    b(u - 2, h - 4, 65, 6, '#ffe09c')
    b(u + 7, h - 13, 19, 10, '#426576')
    for (let j = 0; j < 3; j++)
      for (let m = h + 8; m < 472; m += 15) {
        C.fillStyle = (m + i + 11 * j) % 7 < 2 ? '#ffda77' : '#315665'
        C.fillRect(u + 21 + j * 13, m, 8, 8)
      }
  }
  for (let i = 0; i < 19; i++) {
    at(i * 103 - 142, 486)
    b(0, -42, 97, 42, '#295363')
    d('M-4-42L21-59H90L102-42Z', i % 2 ? '#854c42' : '#204959')
    l(-4, -42, 102, -42, '#edb378', 3)
    for (let q = 0; q < 6; q++) b(8 + q * 15, -32, 7, 25, '#dfa45b')
    end()
  }
  b(-160, 482, 1920, 11, '#113644')
  end()
  if (!dock) {
    at((direction > 0 ? 235 : 1358) + 1.32 * drift, 493)
    d('M-211 2L-130-25L-36-46L17-34L60-45L122-13L198 2Z', '#153f4e')
    d('M-28-36L-14-166H14L28-36Z', linen, hull, 4)
    d('M-22-80L-20-109H20L22-80ZM-16-139L-14-166H14L16-139Z', rust)
    b(-21, -210, 42, 45, hull, 2)
    b(-13, -204, 26, 29, '#ffd46a')
    d('M-31-208L-4-231L4-231L31-208Z', rust, shade, 3)
    l(0, -229, 0, -251, shade, 3)
    b(-29, -171, 58, 7, shade)
    shine(0, -190, 0.44 + 0.19 * sin(t * 4), linen)
    end()
  }
  for (let i = 0; i < 7; i++) {
    at(
      mod(123 + i * 209 + t * 29 + drift, 1790) - 92,
      138 + ((i * 47) % 81),
      0.45 + (i % 4) * 0.16,
      0.19 * sin(t * 0.8 + i),
    )
    const f = 15 * sin(t * 3 + i)
    d('M-31 ' + f + 'Q-10 -13 0 1Q8 -16 32 ' + f + 'Q9 -7 0 9Q-13 -5 -31 ' + f + 'Z', shade)
    end()
  }
  b(0, 493, 1600, 407, grad(0, 493, 0, 865, '#7fbaac', '#267889', '#115369', '#10364b'))
  for (let i = 0; i < 120; i++) {
    const u = mod(i * 193 + t * (8 + (i % 9)) + drift * 1.6, 1850) - 139,
      v = 495 + ((i * 73) % 356)
    l(u, v, u + 16 + ((i * 29) % 94), v, i % 3 ? '#b2eed87d' : '#0b3a538c', 2 + (i % 3))
  }
  for (let i = 0; i < 62; i++) {
    const u = x + sin(i * 3.77 + t * 0.71) * (28 + i * 3),
      v = 497 + 5.5 * i
    b(u - 8, v, 14 + ((i * 59) % 42) + sin(t * 2 + i) * 10, 2 + (i % 4), '#ffeba1b0', 1)
  }
}

// Recessed bays with open doors stay legible at phone size.
function box(G, x, y, isEmpty, index) {
  const { C, at, end, rect: b, line: l, pathD: d, night } = G
  at(x, y)
  const col = isEmpty ? '#87dec5' : ['#e95534', '#ffc14c', '#369f9c'][index % 3]
  b(-99, -90, 198, 89, col, 5, night, 4)
  b(-93, -84, 186, 77, isEmpty ? '#225761' : '#00000023', 3, shade, 2.4)
  if (isEmpty) {
    d('M-87-14L-54-34H54L87-14Z', '#538f8e')
    b(-58, -64, 116, 34, '#0c2f43', 1)
    for (const side of [-1, 1]) {
      at(0, 0)
      C.scale(side, 1)
      d('M92 -81L58-67V-28L92-11Z', '#76bfb3', shade, 3)
      l(72, -57, 72, -36, shade, 4)
      l(85, -64, 85, -29, shade, 2)
      for (let i = 0; i < 2; i++) b(89, -63 + i * 32, 8, 8, linen)
      end()
    }
    C.setLineDash([11, 8])
    l(-76, -77, 76, -77, linen, 4)
    l(-76, -14, 76, -14, linen, 4)
    C.setLineDash([])
  } else {
    for (let j = 0; j < 11; j++) {
      const u = -80 + j * 16
      b(u - 3, -79, 8, 65, '#071a343e', 2)
      l(u - 4, -79, u - 4, -15, '#fff6c277', 2)
    }
    b(-86, -74, 33, 17, linen, 1)
    b(-82, -70, 11, 9, night)
    b(-68, -70, 11, 9, col)
  }
  l(-89, -87, 89, -87, '#ffe4a994', 2)
  for (const s of [-1, 1]) for (const q of [-85, -8]) b(s * 91 - 5, q, 10, 4, night, 2)
  end()
}
function slot(i, n) {
  // Every top box bears directly on the lower corner castings.
  const top = i >= 3,
    column = top ? [0, -1, 1][i - 3] : i - (min(3, n) - 1) / 2
  return { x: 75 + column * 207, y: top ? -209 : -115 }
}

function vessel(G, count, empty, t, carry, moving) {
  const { at, end, rect: b, ell: o, line: l, pathD: d, grad, night, gold, orange } = G
  o(-9, 13, 487, 31, '#0a273a88')
  if (moving) {
    for (let j = 0; j < 23; j++) {
      const k = mod(j * 0.193 + t * 0.59, 1),
        x = -426 - 362 * k,
        y = 4 + 39 * k + 14 * sin(j)
      o(x, y, 13 + 58 * k, 2 + 2 * k, '#e4f4d2ab')
    }
    for (let j = 0; j < 5; j++) {
      const k = mod(t * 0.39 + j / 5, 1)
      o(-381 - 102 * k, -297 - 44 * k, 12 + 24 * k, 6 + 14 * k, '#fff8df56')
    }
  }
  // Pilot house, navigation lights and mast.
  at(-359, -115)
  b(-76, -180, 30, 88, rust, 2, night, 3)
  b(-79, -188, 36, 21, night)
  b(-53, -206, 6, 126, hull)
  l(-76, -194, -16, -194, night, 4)
  b(-39, -179, 11, 14, gold, 1, night, 3)
  d('M-80 0V-82H66L90 0Z', linen, night, 4)
  b(-77, -82, 31, 81, '#d5ae79')
  for (let i = 0; i < 4; i++) o(i * 34 - 35, -51, 9, 9, shade, night, 2)
  b(-74, -27, 152, 8, rust)
  d('M-69-79L-78-152H83L70-79Z', linen, night, 4)
  b(-83, -158, 172, 10, jade, 2, night, 3)
  for (let i = 0; i < 5; i++) {
    at(-58 + 30 * i, -140)
    d('M-5 0H18L14 37H-4Z', grad(-3, 0, 17, 26, '#bceacf', '#165971', '#0a2b40'), shade, 3)
    end()
  }
  b(-87, -89, 173, 10, jade, 2, night, 3)
  l(52, -155, 52, -192, night, 4)
  d('M52 -190L8 ' + (-191 + 3 * sin(t * 4)) + 'L19-182L7-171L52-174Z', orange, rust, 2)
  end()
  for (let i = 0; i < count - (carry ? 1 : 0); i++) {
    const spot = slot(i, count)
    box(G, spot.x, spot.y, i >= count - empty, i)
  }
  // Painted steel ribs, guardrails and life ring.
  for (let j = 0; j < 5; j++) l(400 + j * 23, -140, 400 + j * 23, -112, night, 3)
  l(400, -140, 504, -140, night, 3)
  d(
    'M-520-119L340-119L382-134L525-134Q510-72 472-31L412 9H-431L-500-39Z',
    grad(0, -130, 0, 9, '#23706e', '#153b51', '#0b2c3e'),
    night,
    5,
  )
  d('M-499-39H474L412 9H-431Z', rust, night, 3)
  d('M-514-108H342L383-122H519', null, linen, 5)
  l(-460, -15, 432, -15, '#e9774b', 4)
  for (let j = 0; j < 22; j++) {
    const u = j * 36 - 343
    o(u, -74, 6.9, 6.9, night, j % 6 === 0 ? gold : '#7bb4a7', 2.5)
  }
  b(365, -91, 74, 13, '#ffd889', 6)
  o(-411, -74, 22, 22, null, orange, 11)
  for (let j = 0; j < 4; j++) {
    at(-411, -74, 1, (PI * j) / 2)
    b(-6, -28, 12, 12, linen)
    end()
  }
  for (let i = 0; i < 32; i++) {
    const x = mod(i * 83 - t * 37, 947) - 477
    const y = 8 + sin(t * 2 + i) * 7 + (13 * (i % 3)) / 2
    l(x, y, x + 34 + (i % 4) * 9, y, i % 3 ? '#a3ddce' : '#f4f1d3', i % 3 ? 3 : 5)
  }
  if (moving)
    for (let i = 0; i < 16; i++) {
      const k = mod(t * 1.17 + i / 16, 1)
      o(430 + 47 * k, 6 - 30 * sin(PI * k) + ((i * 3) % 7), 6 - k * 4, 4 - k * 2, linen)
    }
}

function pier(G, t) {
  const { rect: b, at, end, ell: o, line: l, pathD: d, night, gold } = G
  // Truss, winch house and ballast. Crates sit on the quay independently of the tide.
  for (const x of [90, 201]) {
    l(x, 92, x, 556, night, 47)
    l(x, 92, x, 556, '#b6462b', 39)
    l(x - 13, 92, x - 13, 556, '#ffab59', 5)
  }
  for (let i = 0; i < 5; i++) {
    const y = 110 + 82 * i
    l(90, y, 201, y + 78, night, 17)
    l(90, y, 201, y + 78, '#e76132', 11)
    l(201, y, 90, y + 78, night, 12)
    l(201, y, 90, y + 78, rust, 6)
  }
  b(-20, 57, 1431, 53, '#23475a', 3, night, 5)
  for (let i = 0; i < 31; i++)
    l(i * 46, i % 2 ? 106 : 59, 46 + i * 46, i % 2 ? 59 : 106, '#e76939', 11)
  for (const y of [47, 102]) b(-18, y, 1457, 17, '#dc6135', 3, night, 4)
  d('M59 116H290L266 240H81Z', gold, night, 4)
  for (let i = 0; i < 4; i++) b(85 + i * 48, 133, 40, 63, '#27556a', 3, night, 3)
  b(66, 209, 211, 12, rust)
  l(69, 0, 397, 47, night, 5)
  l(220, -9, 1190, 47, night, 5)
  for (let j = 0; j < 8; j++) b(40 * j - 6, 562, 25, 231, '#273746')
  b(-10, 553, 419, 76, '#775545', 2, night, 4)
  b(-8, 546, 417, 23, '#dbac72', 3, night, 3)
  for (let j = 0; j < 5; j++) {
    at(29 + j * 83, 610)
    o(0, 0, 35, 35, shade, night, 5)
    o(0, 0, 16, 16, '#724831', night, 5)
    d('M-24 -11Q-9 -32 12 -22', null, '#71807b', 4)
    end()
  }
  for (let i = 0; i < 5; i++) {
    at(10 + (i % 3) * 117 + (i % 2) * 3, i < 3 ? 458 : 366)
    b(0, 0, 112, 87, '#d08643', 2, night, 4)
    for (let j = 1; j < 4; j++) l(0, j * 22, 112, j * 22, '#99592b', 3)
    l(12, 8, 101, 79, '#f2bf73', 11)
    for (const x of [9, 94]) b(x, 2, 11, 82, '#f3cd84', 0, shade, 1)
    end()
  }
  const k = 0.5 + 0.5 * sin(t * 4)
  o(1412, 82, 8, 8, '#ffbd59', night, 2)
  o(1412, 82, 15 + 5 * k, 15 + 5 * k, '#ffbd594c')
}

function lift(G, p, t, hit, count, empty, y) {
  const { at, end, rect: b, ell: o, line: l, pathD: d, night, gold } = G
  const carrying = count > 0
  const target = carrying ? slot(count - 1, count) : { x: 40, y: -115 }
  const before = p / hit,
    after = (p - hit) / (1 - hit)
  const reach = ease(0, 0.72, before),
    leave = ease(0.35, 1, after)
  const x = carrying ? mix(390, 970 + target.x, reach) - leave * 231 : 994 + 16 * sin(t * 2)
  const low = y + target.y - (carrying ? 96 : 32)
  const bottom =
    mix(carrying ? 205 : 241, low, ease(carrying ? 0.63 : 0.1, 1, before)) -
    ease(0.06, 0.68, after) * (low - 222)
  for (let i = -1; i <= 1; i += 2) {
    l(x + 38 * i, 115, x + 32 * i, bottom - 19, night, 6)
    l(x + 32 * i, 115, x + 32 * i, bottom - 19, '#eec679', 1.6)
  }
  b(x - 75, 88, 150, 49, '#f5b838', 5, night, 4)
  for (let j = -1; j <= 1; j += 2) o(x + j * 52, 100, 15, 15, '#34566c', night, 4)
  at(x, bottom)
  if (carrying && p < hit) box(G, 0, 96, empty > 0, count - 1)
  b(-64, -33, 128, 30, '#ffc342', 5, night, 4)
  for (let i = 0; i < 6; i++) l(-54 + i * 19, -9, -45 + i * 19, -26, shade, 9)
  if (carrying) {
    b(-107, -8, 214, 12, jade, 2, night, 3)
    for (let j = -1; j <= 1; j += 2) b(j * 98 - 6, -3, 12, 10, gold, 2, night, 2)
  } else {
    const sway = 0.12 * sin(t * 4) + 0.42 * sin(after * 18) * sin(PI * clip(after))
    at(0, -4, 1, sway)
    d('M0 0V8C-32 22-9 45 10 30L18 19', null, night, 15)
    d('M0 0V8C-32 22-9 45 10 30L18 19', null, '#db8042', 8)
    end()
  }
  end()
  if (after > 0 && after < 0.37) {
    const a = sin((PI * after) / 0.37)
    for (let j = -1; j <= 1; j += 2)
      for (let k = -1; k <= 1; k++) {
        at(x + j * (carrying ? 109 : 43), low + (carrying ? 46 : 13), a, k * 0.55)
        l(j * 13, 0, j * 58, 0, night, 12)
        l(j * 13, 0, j * 58, 0, gold, 7)
        end()
      }
  }
}

module.exports = function draw(G, s, p, t, hit = 0.6) {
  const dock = s.scene === 'dock',
    direction = s.reverse ? -1 : 1
  const count = dock && s.mode === 'missing' ? 0 : s.count || 0,
    empty = s.empty || 0
  const { at, end, C } = G
  coast(G, p, t, s.dawn, dock, direction)
  const y = 637 + (dock ? 1.8 : 4.8) * sin(t * 2.7)
  if (dock) {
    pier(G, t)
    at(970, y)
    vessel(G, count, empty, t, count > 0 && p < hit, false)
    end()
    lift(G, p, t, hit, count, empty, y)
  } else {
    at(800 + direction * 334 * (p - 0.5), y, 1.029, 0.009 * sin(t * 1.77))
    C.scale(direction, 1)
    vessel(G, count, empty, t, false, true)
    end()
  }
}
