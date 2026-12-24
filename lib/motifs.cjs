// ExplainerKit • vector sprites. All art is drawn in a 100 × 100 local square.
// The timeline supplies seconds, including when seeking to a single frame.
'use strict'

const GOLD = '#ffce77',
  IVORY = '#fff0cc',
  INK = '#0b1626'
const { sin, cos, PI } = Math
const smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x))

function scope(c, fn) {
  c.save()
  try {
    fn()
  } finally {
    c.restore()
  }
}

function brush(c) {
  // A segment with one, two or three pairs is a line, quadratic or cubic.
  function path(points, fill, edge = null, width = 1) {
    c.beginPath()
    c.moveTo(...points[0])
    for (let j = 1; j < points.length; j++) {
      const p = points[j]
      if (p.length === 2) c.lineTo(...p)
      else if (p.length === 4) c.quadraticCurveTo(...p)
      else c.bezierCurveTo(...p)
    }
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = width
      c.stroke()
    }
  }
  function oval(x, y, w, h, fill, a = 0) {
    c.beginPath()
    c.ellipse(x, y, w, h, a, 0, 2 * PI)
    c.fillStyle = fill
    c.fill()
  }
  function grad(x1, y1, x2, y2, ...colors) {
    const g = c.createLinearGradient(x1, y1, x2, y2)
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  return { c, path, oval, grad, line: (p, col, w = 1) => path(p, null, col, w) }
}

function frame(c, x, y, size, t, painter) {
  if (![x, y, size, t].every(Number.isFinite))
    throw new TypeError('Expected finite sprite coordinates, size and seconds')
  if (size <= 0) return
  scope(c, () => {
    c.translate(x - size / 2, y - size / 2)
    c.scale(size / 100, size / 100)
    c.shadowColor = 'transparent'
    c.shadowBlur = 0
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.setLineDash([])
    c.beginPath()
    c.rect(0, 0, 100, 100)
    c.clip()
    painter(brush(c), t)
    c.beginPath()
  })
}

function books({ c, path, line, grad, oval }, t) {
  oval(49, 84, 46, 6, '#02081994')
  // Cloth spines, staggered edges, gilt tooling and a silk page marker.
  function volume(x, y, w, light, dark, angle) {
    scope(c, () => {
      c.translate(x, y)
      c.rotate(angle)
      const cover = grad(0, -4, 0, 21, light, dark)
      path(
        [
          [7, 0],
          [w - 9, -6],
          [w + 1, -3],
          [w, 16],
          [8, 22],
          [-1, 23, -2, 3, 7, 0],
        ],
        cover,
        '#bd8956',
        1.1,
      )
      path(
        [
          [10, 3],
          [w, -3],
          [w - 2, 5, w, 13],
          [10, 19],
        ],
        grad(0, 0, 0, 22, '#ffdda3', '#fff4d0', '#d6a86b'),
      )
      line(
        [
          [14, 9],
          [w - 3, 3],
        ],
        '#c0874d',
        0.85,
      )
      line(
        [
          [12, 14],
          [w - 6, 8],
        ],
        '#b47443',
        0.65,
      )
      path(
        [
          [6, 1],
          [20, 0],
          [16, 11, 21, 21],
          [5, 22],
          [-3, 19, -3, 4, 6, 1],
        ],
        grad(-1, 0, 18, 1, dark, light, dark),
      )
      line(
        [
          [8, 2],
          [3, 7, 4, 17, 9, 20],
        ],
        GOLD,
        1.25,
      )
      line(
        [
          [14, 2],
          [9, 6, 10, 17, 14, 20],
        ],
        GOLD,
        0.95,
      )
      line(
        [
          [20, 1],
          [w, -5],
        ],
        light,
        2,
      )
      line(
        [
          [16, 20],
          [w, 14],
        ],
        dark,
        2.1,
      )
    })
  }
  volume(8, 63, 84, '#3daf9d', '#155564', 0.02)
  volume(16, 42, 77, '#ee7c54', '#892938', 0.053)
  volume(8, 24, 78, '#558db6', '#203d6a', -0.03)
  path(
    [
      [14, 24],
      [29, 13],
      [88, 6],
      [85, 17],
    ],
    grad(0, 8, 0, 24, '#5093bc', '#203c69'),
    '#779aba',
    0.8,
  )
  line(
    [
      [30, 18],
      [73, 12],
    ],
    GOLD,
    0.8,
  )
  const q = 1.5 * sin(3 * t)
  path(
    [
      [52, 29],
      [64, 28],
      [65, 41, 67 + q, 53],
      [60 + q, 49],
      [54 + q, 55],
    ],
    '#ee3945',
    '#7d2238',
    0.9,
  )
  line(
    [
      [55, 31],
      [57 + q, 48],
    ],
    '#ffb178',
    1,
  )
}

function carton({ path, line, grad, oval }) {
  oval(49, 87, 46, 6, '#020819a8')
  path(
    [
      [6, 26],
      [45, 8],
      [94, 23],
      [56, 43],
    ],
    '#ffd998',
    GOLD,
    1.1,
  )
  path(
    [
      [6, 26],
      [56, 43],
      [56, 92],
      [6, 72],
    ],
    grad(6, 30, 57, 82, '#e9ac60', '#b26b37'),
    GOLD,
    1.3,
  )
  path(
    [
      [56, 43],
      [94, 23],
      [94, 71],
      [56, 92],
    ],
    grad(55, 45, 92, 76, '#a96938', '#73412c'),
    '#f5b771',
    1.2,
  )
  path(
    [
      [24, 18],
      [36, 12],
      [84, 29],
      [84, 46],
      [74, 51],
      [74, 34],
    ],
    '#b5713d',
  )
  path(
    [
      [66, 15],
      [79, 19],
      [41, 38],
      [41, 53],
      [27, 48],
      [27, 33],
    ],
    '#fff0b0',
  )
  line(
    [
      [57, 46],
      [57, 90],
    ],
    '#ffe5a2',
    1.2,
  )
  path(
    [
      [12, 48],
      [33, 56],
      [33, 72],
      [12, 64],
    ],
    IVORY,
  )
  for (const n of [15, 18, 21, 25, 29])
    line(
      [
        [n, 46 + n * 0.36],
        [n, 56 + n * 0.36],
      ],
      '#4b2b23',
      n === 21 ? 2 : 1,
    )
  for (const n of [68, 82]) {
    const y = 59 - (n - 68) * 0.54
    line(
      [
        [n, y],
        [n, y + 14],
      ],
      '#ffdf8e',
      2.8,
    )
    path(
      [
        [n - 5, y + 5],
        [n, y - 5],
        [n + 5, y + 1],
      ],
      IVORY,
    )
  }
  line(
    [
      [64, 79],
      [89, 65],
    ],
    GOLD,
    1.8,
  )
}

function bowl({ path, line, grad, oval }, t) {
  oval(50, 87, 36, 4, '#00081491')
  for (let i = 0; i < 3; i++) {
    const x = 36 + 14 * i,
      b = 3.5 * sin(t * 3 - i),
      h = 9 + 3 * cos(2 * t + i)
    line(
      [
        [x, 29],
        [x + b * 2, 22, x - b * 2, 18, x + b, h],
      ],
      grad(0, h, 0, 29, '#fff3dd00', '#ffefdcac', '#ffe9bb20'),
      2,
    )
  }
  path(
    [
      [31, 75],
      [69, 75],
      [68, 86],
      [33, 86],
    ],
    '#8b2126',
    GOLD,
    1.2,
  )
  path(
    [
      [5, 44],
      [9, 92, 91, 92, 95, 44],
    ],
    grad(5, 44, 95, 44, '#501427', '#bc2837', '#fa4930', '#c51b2a', '#64162d'),
    GOLD,
    1.5,
  )
  line(
    [
      [11, 57],
      [41, 74, 73, 67, 89, 57],
    ],
    GOLD,
    1.5,
  )
  line(
    [
      [19, 67],
      [50, 84, 81, 67],
    ],
    '#ffbe68',
    1.2,
  )
  oval(50, 44, 45, 15, '#ffecb2')
  oval(50, 44, 42, 12, '#9d4316')
  for (let i = 0; i < 4; i++) {
    const y = 39 + 3.5 * i
    line(
      [
        [16, y],
        [27, y - 6, 37, y + 6, 51, y],
        [67, y - 5, 73, y + 5, 84, y],
      ],
      '#ffd27c',
      1.9,
    )
  }
  for (let x of [17, 75]) {
    path(
      [
        [x, 43],
        [x - 4, 24],
        [x + 11, 21],
        [x + 15, 40],
      ],
      '#163731',
      '#5e8e57',
      1,
    )
  }
  oval(62, 39, 15, 10, '#fff2be', 0.25)
  oval(62, 39, 7, 6.4, '#ff9318')
  oval(60, 37, 3, 1.7, '#ffe277')
  for (const [x, y] of [
    [29, 35],
    [36, 36],
    [31, 42],
    [40, 44],
    [26, 47],
    [35, 49],
  ]) {
    oval(x, y, 4, 2.3, '#c0da5b', 0.5)
    oval(x, y, 2.2, 1.2, '#257148', 0.5)
  }
  oval(50, 69, 8, 8, GOLD)
  oval(50, 69, 6.4, 6.4, '#972a29')
  path(
    [
      [50, 64],
      [54, 69],
      [50, 74],
      [46, 69],
    ],
    GOLD,
  )
}

function drop({ path, oval, line, grad }, t) {
  const h = 1.7 * sin(2.3 * t)
  oval(50, 91, 26 + h, 3, '#309acc42')
  path(
    [
      [50, 6 + h],
      [44, 25, 18, 43, 18, 59],
      [18, 99, 82, 99, 82, 59],
      [82, 43, 57, 24, 50, 6 + h],
    ],
    grad(26, 13, 70, 88, '#96fcf2', '#41c9e7', '#1765bc', '#0e407c'),
    '#94fff5',
    2.1,
  )
  line(
    [
      [27, 55],
      [30, 44, 39, 38],
    ],
    '#e0fffe',
    4.8,
  )
  oval(28, 64, 2.5, 2.7, IVORY)
  path(
    [
      [46, 76],
      [64, 74, 72, 57],
      [72, 73, 57, 81, 46, 76],
    ],
    '#68eadb',
  )
}

function person({ c, path, oval, line, grad }, t) {
  const k = sin(3.1 * t)
  oval(48, 93, 32, 3, '#020914be')
  path(
    [
      [40, 54],
      [54, 54],
      [47, 73],
      [33, 87],
      [40, 90],
      [40, 93],
      [21, 93],
      [21, 88],
      [34, 69],
    ],
    '#243958',
    '#9aa3ad',
    1.2,
  )
  path(
    [
      [45, 52],
      [58, 51],
      [60, 70],
      [68, 86],
      [78, 89],
      [78, 93],
      [58, 93],
      [50, 74],
      [40, 62],
    ],
    '#325575',
    '#f4c079',
    1.4,
  )
  scope(c, () => {
    c.translate(0, k)
    path(
      [
        [45, 23],
        [56, 21],
        [57, 33],
        [45, 34],
      ],
      '#c98556',
    )
    path(
      [
        [39, 19],
        [39, 5, 57, 6, 59, 12],
        [61, 18],
        [64, 21],
        [60, 22],
        [59, 28],
        [46, 27],
      ],
      '#ffd19b',
    )
    path(
      [
        [41, 24],
        [26, 9, 48, 1, 61, 9],
        [66, 13, 56, 16],
        [50, 16],
        [47, 23],
      ],
      INK,
      GOLD,
      1.4,
    )
    oval(56, 17, 1.25, 1.25, INK)
    path(
      [
        [40, 28],
        [55, 29],
        [62, 43],
        [59, 61],
        [30, 60],
        [31, 33, 40, 28],
      ],
      grad(31, 28, 55, 59, '#387f89', '#103859'),
      '#d4e6ce',
      1.4,
    )
    path(
      [
        [42, 27],
        [58, 27],
        [58, 32],
        [40, 32],
      ],
      '#ff9145',
    )
    path(
      [
        [25, 33],
        [37, 33],
        [36, 54],
        [23, 54],
      ],
      '#99462b',
      GOLD,
      1.4,
    )
    line(
      [
        [44, 36],
        [43, 48],
        [56, 55],
      ],
      '#233958',
      10.4,
    )
    line(
      [
        [44, 36],
        [43, 48],
        [56, 55],
      ],
      '#4f9c9d',
      7,
    )
    oval(59, 56, 4.8, 3.5, '#ffd397', 0.42)
  })
}

function host({ c, path, oval, line, grad }, t) {
  const phase = (t + 2.6) % 4.8
  const blink = 1 - smooth((phase - 4.02) / 0.09) + smooth((phase - 4.16) / 0.1)
  const beat = (t + 4.5) % 4.5,
    point = smooth(beat / 0.57) * (1 - smooth((beat - 2.1) / 0.61))
  const lift = sin(t * 2.4) * 0.54
  const cloth = grad(10, 67, 68, 99, '#233e59', '#112640', '#081320')
  const fur = grad(30, 9, 30, 68, '#1a2a3b', '#081524', '#030813')
  // Tailored high collar, piping and loop closures.
  path(
    [
      [7, 96],
      [8, 69, 21, 65, 27, 63],
      [51, 61],
      [69, 67, 73, 75, 73, 96],
    ],
    cloth,
    '#e7ae5f',
    1.05,
  )
  path(
    [
      [20, 56],
      [58, 55],
      [60, 71],
      [43, 76],
      [20, 69],
    ],
    '#152d49',
    '#d09a58',
    1,
  )
  line(
    [
      [20, 69],
      [43, 76],
      [43, 96],
    ],
    GOLD,
    0.86,
  )
  line(
    [
      [19, 79],
      [16, 86, 17, 95],
    ],
    '#355875',
    1.6,
  )
  for (const y of [81, 89]) {
    line(
      [
        [38, y],
        [48, y],
      ],
      GOLD,
      0.9,
    )
    oval(39, y, 1.5, 1.5, '#b87630')
    oval(47, y, 1.45, 1.45, GOLD)
  }
  path(
    [
      [27, 75],
      [31, 80],
      [27, 85],
      [23, 80],
    ],
    GOLD,
  )
  path(
    [
      [27, 77],
      [29, 80],
      [27, 83],
      [25, 80],
    ],
    '#27bdaf',
  )
  scope(c, () => {
    c.translate(39, 39 + lift)
    c.rotate(0.018 * sin(1.7 * t) - 0.05 * point)
    path(
      [
        [-31, -4],
        [-34, -15, -30, -32],
        [-12, -22],
        [1, -26, 12, -22],
        [29, -32],
        [33, -19, 30, -6],
        [35, 8, 31, 20, 14, 23],
        [3, 26, -7, 26, -19, 22],
        [-34, 18, -36, 5, -31, -4],
      ],
      fur,
      GOLD,
      1.05,
    )
    for (const side of [-1, 1]) {
      scope(c, () => {
        c.scale(side, 1)
        path(
          [
            [17, -21],
            [27, -27],
            [28, -14],
          ],
          '#a75243',
        )
        path(
          [
            [7, 7],
            [19, -3, 29, 1],
            [26, 14, 9, 16, 0, 10],
          ],
          '#16273a',
        )
        for (let j = 0; j < 3; j++)
          line(
            [
              [20, 7 + j * 2],
              [36 - j, 3 + j * 6],
            ],
            '#ffc977',
            0.53,
          )
        line(
          [
            [6, -11],
            [12, -15 + point * side, 20, -14],
          ],
          '#c79257',
          1.15,
        )
        line(
          [
            [24, -4],
            [31, -7],
          ],
          GOLD,
          1.1,
        )
        oval(13, -0.5, 11.3, 11.3, GOLD)
        oval(13, -0.5, 10.3, 10.3, grad(6, -9, 17, 11, '#314855', '#132136'))
        if (blink > 0.08) {
          oval(13, -0.5, 6.35, 5.3 * blink, '#ffbf4e')
          oval(13 + side * (1.05 + 1.55 * point), -0.5, 1.9, 5.24 * blink, '#131320')
          oval(13 - side * 0.6, -2, 1.06, 1.06 * blink, '#fff8c9')
        } else
          line(
            [
              [7, -0.5],
              [13, 2, 19, -0.5],
            ],
            GOLD,
            1.15,
          )
        line(
          [
            [15, -9],
            [21, -5],
          ],
          '#fffcdbb8',
          1.02,
        )
        line(
          [
            [14, -7],
            [17, -5],
          ],
          '#fff8d47a',
          0.58,
        )
      })
    }
    line(
      [
        [-2, -2],
        [0, -4, 2, -2],
      ],
      GOLD,
      1.1,
    )
    path(
      [
        [-2.7, 6],
        [0, 4.3, 2.7, 6],
        [0, 9],
      ],
      '#fc9272',
    )
    const lip = sin(t * 10) ** 2 * (0.74 + 0.26 * cos(t * 5))
    oval(0, 12.7, 2.8, 1.35 + 1.7 * lip, '#611f2f')
    oval(0.3, 13.6, 1.85, 0.5 + lip, '#ea836a')
    line(
      [
        [-6, 10],
        [0, 13.5, 0, 8],
        [0, 13.5, 6, 10],
      ],
      IVORY,
      0.78,
    )
  })
  // Articulated sleeve and pointing paw. Pivoting at the elbow keeps the shoulder stable.
  const elbow = 71 + 1.5 * point
  line(
    [
      [61, 72],
      [65, 85, elbow, 84],
    ],
    GOLD,
    12.2,
  )
  line(
    [
      [61, 72],
      [65, 85, elbow, 84],
    ],
    '#142b47',
    10.5,
  )
  scope(c, () => {
    c.translate(elbow, 84)
    c.rotate(-0.46 - 0.98 * point + 0.04 * sin(t * 3))
    path(
      [
        [-2, 5],
        [2, 7, 15, 4],
        [15, -5],
        [0, -5],
        [-5, -5, -6, 4, -2, 5],
      ],
      cloth,
      GOLD,
      0.94,
    )
    line(
      [
        [11, -4.6],
        [11, 4.6],
      ],
      '#ffbc52',
      1.45,
    )
    // Wrist translation is independent of finger orientation.
    c.translate(12, 0)
    c.rotate(0.41 + 1.31 * point)
    path(
      [
        [-3, -3],
        [0, -6, 3, -5],
        [11, -5],
        [14, -4, 13, -1, 11, -1],
        [6, 0],
        [8, 4, 4, 5],
        [1, 6, -3, 5],
        [-6, 2, -3, -3],
      ],
      '#111e30',
      GOLD,
      0.83,
    )
    line(
      [
        [5, 2],
        [2, 2],
      ],
      '#738397',
      0.7,
    )
  })
}

const painters = Object.freeze({ book: books, box: carton, bowl, person, drop })
function drawMotif(c, kind, x, y, size, t = 0) {
  if (!Object.hasOwn(painters, kind)) throw new RangeError('Unknown motif: ' + kind)
  frame(c, x, y, size, t, painters[kind])
}
function drawHost(c, x, y, size, t = 0) {
  frame(c, x, y, size, t, host)
}
module.exports = { drawMotif, drawHost }
