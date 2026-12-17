// Dimensions in centimetres. Each curve interpolates the hand-placed stations
// of the pattern, so piping, edge stitching and the cut fabric share a seam.
(() => {
  'use strict';
  const { sin, cos, exp, PI, abs, pow, sign } = Math;
  const turn = 2 * PI;
  const sides = [-1, 1];
  const signedPow = (x, k) => sign(x) * pow(abs(x), k);
  const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

  function curve(rows, t) {
    const end = rows.length - 1;
    const pos = Math.max(0, Math.min(t, 1)) * end;
    const i = Math.min(end - 1, Math.floor(pos));
    const d = pos - i;
    const a = rows[Math.max(i - 1, 0)], b = rows[i], c = rows[i + 1], e = rows[Math.min(i + 2, end)];
    return b.map((y, col) => {
      const tangent = (c[col] - a[col]) / 2;
      const next = (e[col] - y) / 2;
      const delta = c[col] - y;
      return y + d * (tangent + d * (3 * delta - 2 * tangent - next + d * (tangent + next - 2 * delta)));
    });
  }

  function head(g) {
    g.part(null, '#d2cec4', 'skin');
    g.loft([
      [142, 0, -.9, 10, 8.6], [148, 0, -.6, 7.5, 6.7],
      [150, 0, -.4, 6.6, 6], [154, 0, -.4, 6.05, 5.7],
      [157, 0, -.65, 5.95, 5.95], [163, 0, -.4, 6.2, 6.4]
    ]);
    // The centre of the sections moves back from the chin towards the occiput.
    // Leave the face largely blank, with a shallow ridge and cheek planes.
    const skull = [
      [157.35, .08, 7.4, .08], [157.65, 2.1, 7, 1.6],
      [158.6, 4.5, 4.4, 4.4], [160.35, 5.85, 2.0, 6.85],
      [162.6, 6.55, .45, 8.55], [165.1, 7.05, -.1, 9.3],
      [167.6, 7.4, -.25, 9.53], [170.8, 7.45, -.3, 9.52],
      [173.55, 7.12, -.5, 9.08], [176.3, 6.18, -.7, 7.84],
      [178.5, 4.4, -.85, 5.6], [179.7, 2.12, -.95, 2.7],
      [180, .05, -.95, .05]
    ];
    g.surface(44, 41, (u, v) => {
      const a = turn * u;
      const [y, rx, mid, rz] = curve(skull, v);
      const x = sin(a) * rx;
      let z = mid + cos(a) * rz;
      if (cos(a) > 0) {
        const gauss = (cx, cy, w, h) => exp(-(((abs(x) - cx) / w) ** 2 + ((y - cy) / h) ** 2));
        z += (.54 * gauss(0, 165.65, 1.74, 3.05) + .15 * gauss(0, 164.3, 1.48, 1.22)
          + .15 * gauss(3.6, 165, 2.45, 2.16) - .078 * gauss(3.2, 167.7, 2.3, 1.7)
          + .09 * gauss(3.2, 169.4, 2.9, 1.8) + .21 * gauss(0, 158.65, 2.64, 1.31)) * cos(a);
      }
      return [x, y, z];
    }, true);
    for (const side of sides) {
      g.oval([side * 7.1, 165.4, -.26], [.95, 2.4, 1.51], [.22, -.1 * side, -.16 * side], 12, 8);
    }
  }

  function shades(g, id) {
    const amber = id === 'archive-amber-shades';
    const frame = '#161619';
    for (const side of sides) {
      g.group([side * 3.66, 167.55, 9.48], [0, side * .31, side * .055], () => {
        const lens = (u, r) => {
          const a = u * turn;
          const y = signedPow(cos(a), .82);
          const x = signedPow(sin(a), .83) * (1 + .13 * y);
          return [3.04 * x * r, 2.19 * y * r, .39 * (1 - r * r)];
        };
        g.part(id, amber ? '#f0b13c' : '#252329', 'glass');
        g.surface(26, 4, (u, v) => lens(u, .01 + .99 * v), true);
        g.part(id, frame, 'leather');
        g.tube(sample(26, u => lens(u, 1)).slice(0, -1), .33, 6, true);
        g.oval([side * 3.19, 1.16, 0], [.72, .55, .39], [0, 0, 0], 10, 6);
        g.part(id, '#bfb89e', 'metal');
        g.oval([side * 3.36, 1.22, .38], [.22, .1, .09], [0, 0, 0], 8, 4);
      });
      g.part(id, frame, 'leather');
      g.tube([[side * 6.7, 168.8, 8.5], [side * 7.6, 168.7, 7.1], [side * 7.8, 168, .5],
        [side * 7.6, 167.7, -1.64], [side * 7.2, 166.1, -3.2]], [.43, .39, .25, .26, .32]);
    }
    g.tube([[-1, 168.3, 10.48], [0, 168.54, 10.6], [1, 168.3, 10.48]], .35);
  }

  const caps = {
    '9760': ['#b44239', '#ad392f', '#d69081'],
    '9762': ['#655a40', '#c4a47f', '#a49472'],
    '9763': ['#dfdac9', '#d5cbb8', '#b6aa95'],
    '9765': ['#68666a', '#535258', '#b0a9a0'],
    '9776': ['#222127', '#1b191e', '#737177']
  };
  function baseballCap(g, id) {
    const [body, visor, stitch] = caps[id];
    const profile = [
      [168.2, 8.16, 10.0], [168.48, 8.49, 10.36], [169.1, 8.55, 10.47],
      [172.4, 8.4, 10.33], [175.7, 7.52, 9.44], [178.5, 5.97, 7.48],
      [180.55, 3.26, 4.19], [181.22, .08, .09]
    ];
    function crown(u, v, bump = 0) {
      const a = turn * u;
      const [y, rx, rz] = curve(profile, v);
      const t = cos(a);
      const drape = .14 * cos(6 * a) * sin(v * PI) + .05 * sin(13 * a + v * 3) + bump;
      return [(rx + drape) * sin(a), y + 2.15 * t * (1 - v) + bump * v,
        -.43 + (rz + drape) * t];
    }
    g.part(id, body, id === '9765' ? 'denim' : 'cloth');
    g.surface(42, 17, crown, true);
    g.oval([0, 181.3, -.4], [.88, .41, .88], [0, 0, 0], 12, 6);
    g.part(id, stitch);
    for (let k = 0; k < 6; k++) {
      g.tube(sample(12, v => crown(k / 6, v, .08)), .068, 5);
      g.part(id, '#343132', 'rubber');
      g.oval(crown((k + .5) / 6, .655, .03), [.19, .19, .19], [0, 0, 0], 8, 5);
      g.part(id, stitch);
    }
    g.tube(sample(42, u => crown(u, .122, .04)).slice(0, -1), .068, 5, true);

    function peak(u, v) {
      const x = u * 2 - 1, ax = abs(x);
      const front = 16.78 - 2.93 * x * x - 2.1 * ax ** 8;
      const under = 9.4 - 4.28 * x * x;
      return [x * (7.18 + .77 * sin(PI * v)),
        170.65 - 1.9 * x * x - v * (1.05 + .37 * x * x) + .14 * sin(v * PI),
        under + v * (front - under)];
    }
    g.part(id, visor);
    g.surface(28, 5, peak);
    g.tube(sample(28, u => peak(u, 1)), .16);
    for (const u of [0, 1]) g.tube(sample(5, v => peak(u, v)), .16);
    g.part(id, stitch);
    for (const v of [.79, .9]) g.tube(sample(26, u => peak(u, v)), .06, 5);
    if (id === '9760' || id === '9763' || id === '9776') {
      g.part(id, id === '9763' ? '#3c3c36' : '#dfd7be', 'knit');
      // Embroidered contrast mark follows the curved panel.
      const mark = (x, y) => crown(x * .016, .402 + .041 * y, .17);
      if (id === '9763') {
        for (let n = -3; n <= 3; n++) g.tube([mark(n * .73, -.47), mark(n * .73 + .18, .46)], .13, 5);
      } else if (id === '9776') {
        for (const s of sides) {
          g.tube([mark(0, -.86), mark(1.4 * s, -.08), mark(2.35 * s, .82)], .105);
          for (let n = 0; n < 3; n++) g.tube([mark((.7 + n * .56) * s, n * .4 - .49),
            mark((.57 + n * .56) * s, n * .4 + .12)], .115);
        }
      } else {
        g.tube([mark(-2.3, -.52), mark(-1, .21), mark(.19, .35), mark(1.17, .87), mark(2.2, .84)],
          [.1, .42, .32, .25, .09]);
      }
    }
  }

  const beanies = { '9761': '#143fdb', '9764g': '#c3ce38', '9764b': '#232326' };
  function beanie(g, id) {
    g.part(id, beanies[id], 'knit', 'rib');
    const body = [
      [166.15, 8.49, 10.54], [167.35, 8.96, 11.11], [171.45, 8.71, 10.97],
      [175, 8.4, 10.16], [178, 7.16, 8.57], [180.65, 5.4, 6.5],
      [182.4, 3, 3.62], [182.78, .09, .09]
    ];
    const fold = [
      [166.2, 8.45, 10.29], [166.55, 9.11, 11.24], [167.3, 9.44, 11.62],
      [171, 9.29, 11.46], [171.61, 9.01, 11.24], [171.63, 8.48, 10.32]
    ];
    function fabric(u, v, cuff) {
      const [y, rx, rz] = curve(cuff ? fold : body, v);
      const a = turn * u;
      const rib = .098 * cos(46 * a) * (cuff ? 1 : 1 - v) + .11 * sin(7 * a + 2 * v);
      return [(rx + rib) * sin(a), y + 3.38 * cos(a) * (cuff ? 1 - .12 * v : 1 - v),
        -.37 - (cuff ? 0 : v * v * 1.56) + (rz + rib) * cos(a)];
    }
    g.surface(48, 16, (u, v) => fabric(u, v, false), true);
    g.surface(138, 7, (u, v) => fabric(u, v, true), true);
    if (id === '9761') {
      g.part(id, '#dedfda');
      const patch = (u, v) => {
        const [x, y, z] = fabric((u - .5) * .095, .31 + v * .38, true);
        return [x, y, z + .14];
      };
      g.surface(12, 2, patch);
      g.part(id, '#203b9a');
      g.tube([patch(.08, .28), patch(.29, .73), patch(.46, .37), patch(.66, .67), patch(.92, .29)], .19);
    }
  }

  function bandana(g, id) {
    const panel = (u, v) => {
      const a = turn * u;
      const tilt = cos(a), rise = sin(v * PI / 2);
      const r = cos(v * PI / 2) + .081 * sin(v * PI);
      const seam = (.18 * sin(a * 11 + v * 6) + .22 * sin(a * 6)) * (1 - tilt) / 2;
      return [(8.35 + seam) * sin(a) * r, 166.6 + 14.2 * rise + 4.8 * tilt * (1 - rise),
        -.61 + (10.47 + seam) * r * tilt];
    };
    g.part(id, '#202025');
    g.surface(44, 16, panel, true);
    g.tube(sample(44, u => panel(u, 0)).slice(0, -1), .2, 6, true);
    g.oval([0, 163, -10.3], [3.1, 2, 2.2]);
    for (const s of sides) {
      g.surface(8, 8, (u, v) => [
        s * (1.15 + 8.4 * v + (u - .5) * 6.3 * sin(v * PI)),
        163 - (s === 1 ? 10.2 : 4.7) * v + 1.33 * sin(5.2 * u) * sin(PI * v),
        -10.42 - 3.3 * v - 1.35 * sin(v * PI) * cos(5 * u)
      ]);
    }
    g.part(id, '#c4c1bb');
    for (let row = 0; row < 3; row++) {
      const count = 13 - row * 2;
      for (let col = 0; col < count; col++) {
        const u = (col + row * .42) / count, v = .105 + .155 * row;
        g.tube(sample(9, t => panel(u + .012 * sin(t * turn) + .016 * t, v + .038 * cos(t * turn))), .079, 4);
      }
    }
  }

  function hood(g, id) {
    g.part(id, '#bb1427', 'knit', 'rib');
    // Draw the front from crown to point as one piece. The cape grows out
    // of its outer edges, with selvedges following the opening to the hem.
    // y, opening x/z, cheek x/z, shoulder x/z, side x, nape z.
    const pattern = [
      [114, 2.6, 17.3, 2.65, 17.3, 2.7, 17.3, 3, 0],
      [119, 1.7, 17.4, 3.46, 17.8, 5.7, 17.25, 6, 0],
      [124, .9, 17.9, 4.4, 18.48, 8.4, 17.27, 9, 0],
      [134, .83, 18.8, 5.3, 19.4, 9.25, 17.74, 10.9, -10],
      [143, 1.7, 17.8, 5.75, 18.3, 10.2, 16.7, 12.1, -14.4],
      [148.2, 3.3, 15.6, 7.32, 15.67, 10.6, 13.56, 12.2, -13.34],
      [152.75, 4.45, 12.74, 7.85, 12.6, 10.55, 9, 11.79, -12.92],
      [156.3, 5.76, 9.48, 8.43, 8.6, 10.13, 5.74, 10.62, -12.8],
      [161, 7.27, 7.37, 8.9, 6.33, 9.65, 4.7, 10.1, -13.54],
      [168, 7.86, 7.37, 9.43, 5.36, 9.89, 3.75, 10.1, -13.32],
      [173.5, 7.76, 8.71, 8.84, 6.52, 9.37, 4.19, 9.69, -12.34],
      [177.6, 5.1, 9.3, 7.1, 7.8, 8.37, 4.52, 8.72, -10.83],
      [179, 1.4, 9.82, 5.12, 8.62, 7.4, 4.37, 7.91, -9.57],
      [180.4, 0, 8.45, 4.62, 6.56, 6, 3.88, 6.4, -8.29],
      [182.5, 0, 4.62, 2.59, 3.06, 3.14, 2.09, 3.67, -5.61],
      [183.1, 0, -.5, .02, -.5, .03, -.53, .04, -.59]
    ];
    const stations = pattern.length - 1;
    for (const s of sides) {
      function knit(u, v) {
        const [y, a, b, c, d, e, f, width, back] = curve(pattern, v);
        const points = [[a,b],[c,d],[e,f],[width,0],[width*.89,back*.52],[width*.55,back*.88],[0,back]];
        const [x, z] = curve(points, u / 6);
        const crease = .24 * sin(u*PI*1.5) * sin(4*u+v*7) * sin(v*PI);
        return [s * x, y, z + crease];
      }
      g.surface(12, stations * 3, (u, v) => knit(2 * u, v));
      g.surface(16, (stations - 4) * 3, (u, v) => {
        const [x, y, z] = knit(2 + 4 * u, (4 + (stations - 4) * v) / stations);
        const tuck = Math.max(0, 1 - v * 7) ** 2 * Math.min(1, u * 4);
        return [x * (1 - tuck * .3), y + tuck * 1.65, z * (1 - tuck * .35)];
      });
      g.surface(4, 12, (u, v) => {
        const [x,y,z] = knit(2, 4 * v / stations);
        const r = v * (1 - v) * 7;
        return [x - s * u * r, y, z - Math.sqrt(u) * r * 1.43];
      });
      g.tube(sample(45, v => knit(0, v)), sample(45, v => .16 + .57 * sin(PI * v)), 8);
      g.tube(sample(12, v => knit(2, 4 * v / stations)), .28, 6);
    }
  }

  function scarf(g, id) {
    const black = id === 'archive-black-rib-scarf';
    const tartan = id === '9755';
    const base = black ? '#232225' : tartan ? '#c73331' : '#787855';
    const thread = tartan ? '#312324' : '#34382f';
    g.part(id, base, 'knit', black ? 'rib' : 'check', thread);
    g.surface(48, 17, (u, v) => {
      const a = u * turn, b = v * turn;
      const fold = .37 * cos(b * 4 + 1.45 * sin(a * 2)) + .32 * sin(a * 4 + b);
      const w = (3.47 + fold) * sin(b);
      return [(10.4 + w) * sin(a), 149.34 - 4.17 * cos(a) + 3.8 * cos(b) + .95 * sin(2 * a),
        2.44 + (14.63 + w) * cos(a)];
    }, true, true);
    for (const s of sides) {
      const end = (s > 0 ? 102 : 87) + (black ? 11 : 0);
      const points = [
        [152, s * 9.6, 4.14, 3.2], [148.02, s * 10.2, 12, 3.6],
        [139, s * 9.4, 16.28, 3.9], [130, s * 8.62, 17.65, 4.52],
        [(130 + end) * .5, black ? -s * 1.91 : s * 7.54, (black ? s * 2 : 0) + 17.63, 4.9],
        [end, black ? -s * 7 : s > 0 ? 9.5 : -4.55, 16.8, 5.47]
      ];
      function tail(u, v) {
        const [y, x, z, width] = curve(points, v);
        const t = sin(turn * u);
        return [x + t * width, y + (v * .9 * t), z + 1.14 * cos(turn * u) + .52 * sin(t * 5 + v * 7)];
      }
      g.surface(20, 18, tail, true);
      if (!black) {
        g.part(id, tartan ? '#d89b59' : '#c9b182', 'knit');
        g.tube(sample(22, v => tail(.07, v)), .117, 5);
        for (let i = 1; i < 6; i++) g.tube(sample(12, u => tail(.5 * u - .25, i / 6)), .105, 5);
      }
      for (let i = 0; i < 15; i++) {
        g.part(id, i % 4 < 2 ? base : black ? '#272725' : thread, 'knit');
        const [x, y, z] = tail(Math.asin(i / 7 - 1) / turn, 1);
        g.tube([[x, y, z], [x + .33 * sin(i), y - 2.21, z + .25], [x + .52 * cos(i), y - 6.33 + .71 * sin(i), z - .23]],
          [.24, .21, .13], 5);
      }
      g.part(id, base, 'knit', black ? 'rib' : 'check', thread);
    }
  }

  // A single folded webbing strip that can turn over the shoulder or through
  // the fingers. Its leading edge and return edge follow the same spline.
  function webbing(g, anchors, width, length = 26) {
    g.surface(10, length, (u, v) => {
      const [x, y, z, a = 0] = curve(anchors, v);
      const w = width * .5 * signedPow(sin(u * turn), .52);
      const d = .22 * signedPow(cos(u * turn), .55);
      return [x + w * cos(a) + d * sin(a), y, z + d * cos(a) - w * sin(a)];
    }, true);
  }

  function tote(g, id) {
    const canvas = id === '9759';
    const body = canvas ? '#e2cfb2' : '#242428';
    const binding = canvas ? '#ceb698' : '#171719';
    const finish = canvas ? 'cloth' : 'leather';
    // The tote turns towards the outside of the leg. The inside panel clears
    // the trouser leg even on wide fits.
    g.group([-35, 0, 7], [0, -.78, 0], () => {
      const rows = [
        [26, .1, .1], [26.4, 13.1, 4.67], [27.9, 14.7, 5.87], [32, 14.8, 6.08],
        [44, 14, 5.1], [53, 14.56, 4.66], [59, 14.72, 4.73],
        [59.55, 14.45, 4.5], [58.9, 13.87, 4.15], [49, 12, 3.7], [48, .1, .1]
      ];
      function bag(u, v) {
        const a = turn * u, [y, rx, rz] = curve(rows, v);
        const fold = .42 * sin(8 * a + v * 7) + .24 * sin(a * 13 - 2 * v);
        const x = signedPow(sin(a), .38);
        return [rx * x, y + x * .62 + .86 * x * x, (rz + fold) * signedPow(cos(a), .42)];
      }
      g.part(id, body, finish);
      g.surface(42, 20, bag, true);
      g.part(id, binding, finish);
      for (const h of [.198, .69])
        g.tube(sample(42, u => bag(u, h)).slice(0, -1), .16, 6, true);
      for (const side of sides) {
        for (const face of sides) {
          const x = side * 6.9;
          const grip = 1.44 + side * 1.95;
          const strap = [[54, x, 5.12], [60, x, 4.84], [74, .55 * (grip + x), 2.58],
            [82.55, grip, 1.05], [83.4, 1.44, .9]];
          webbing(g, strap.map(([y, xx, zz]) => [xx, y, zz * face - 5.64 * ((y - 54) / 29.4)]), canvas ? 2.14 : 2.96, 15);
          if (!canvas) {
            g.part(id, '#1b1b20', 'leather');
            webbing(g, [[x, 27.3, face * 5.81], [x, 32, face * 6.27],
              [x, 45, face * 5.51], [x, 55, face * 5.09]], 2.87, 12);
            g.part(id, '#48484a', 'metal');
            g.oval([x, 55, face * 5.38], [.31, .31, .19], [0, 0, 0], 8, 5);
            g.part(id, binding, finish);
          }
        }
      }
      if (canvas) {
        // Sewn contrast monogram on the canvas front.
        g.part(id, '#3f3328');
        const ink = (x, y) => [x, y, 5.82];
        g.tube(sample(19, u => ink(-5.7 + 2.94 * cos(u * turn) + sin(u * turn), 46 + 3.15 * sin(u * turn))), .29);
        g.tube([ink(-1.9, 49), ink(4, 49)], .26);
        g.tube([ink(1.3, 49), ink(-.4, 43)], .32);
        g.tube([ink(3, 43), ink(4.73, 49), ink(7, 49), ink(8, 48), ink(7, 46.21),
          ink(4, 46.21), ink(6, 46.21), ink(7.6, 45.2), ink(6.38, 43), ink(3, 43)], .27);
      }
    });
  }

  function crescent(g, id, outer) {
    const grey = id === '9758';
    const color = grey ? '#77777a' : '#242429';
    const strap = grey ? '#2d2c30' : '#1c1b20';
    const radius = grey ? 6.9 : 8.05;
    const cx = outer ? -39.8 : -38.4;
    function sling(u, v) {
      const a = turn * u, t = v * 2 - 1;
      const bulk = Math.sqrt(Math.max(.0001, 1 - t * t));
      const pucker = .51 * sin(a * 6 + t * 8) + .47 * sin(a * 5 - t * 4);
      return [cx + 3.6 * t * t + sin(a) * (radius + pucker) * bulk,
        91 + 18 * t * t + (11.34 + .62 * cos(4 * a + 6 * t)) * cos(a) * bulk,
        -4 + 20 * t];
    }
    g.part(id, color, grey ? 'denim' : 'cloth');
    g.surface(32, 32, sling, true);
    g.part(id, strap);
    for (const k of [0, .5]) g.tube(sample(32, v => sling(k, v)), .24, 6);
    const h = outer ? 152 : 150;
    const path = [
      [cx + 2.4, 108, 15.1, .9], [-30.6, 115, 15.46, .46],
      [-23.74, 126, 14.44, .28], [-18.73, 141, 12.42, .21],
      [-17.5, h - 3, 8, .1], [-17.3, h, .16, 0], [-17.69, h - 2.5, -8, 0],
      [-18.6, 140, -13, -.16], [-23.7, 124, -16, -.38], [-31, 115, -21, -.95],
      [cx + 2, 108, -23, -1.03]
    ];
    webbing(g, path, grey ? 3.35 : 5.1, 34);
    if (grey) {
      g.part(id, '#c0af8e', 'metal');
      const [x, y, z] = curve(path, .185);
      g.tube([[x - 2.81, y - 1.3, z + 1.2], [x + 1, y - 2.8, z + .31],
        [x + 2.57, y + .97, z], [x - 1.4, y + 2.64, z + .92]], .24, 6, true);
      g.part(id, '#37333f');
      for (const a of [-.54, 0, .54])
        g.oval([cx - radius - .12, 92.1, .3 + a * 3.2], [.32, 2.85, .89], [a, 0, 0], 10, 6);
    }
  }

  window.FitParts.accessories = function (g, pieces) {
    head(g);
    const outer = pieces.some(p => p.category === 'Outerwear');
    for (const { id } of pieces) {
      if (caps[id]) baseballCap(g, id);
      else if (beanies[id]) beanie(g, id);
      else if (id === '9717') hood(g, id);
      else if (id === '9718' || id === '9755' || id === 'archive-black-rib-scarf') scarf(g, id);
      else if (id === 'archive-black-bandana') bandana(g, id);
      else if (id === 'archive-shades' || id === 'archive-amber-shades') shades(g, id);
      else if (id === '9759' || id === '9766') tote(g, id);
      else if (id === '9758' || id === '9767') crescent(g, id, outer);
    }
  };
})();
