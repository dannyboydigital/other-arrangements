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
    // A single surface runs up the neck, under the chin and over the skull.
    // The rings tilt up towards the nape so the jaw blends into the neck.
    // Centre height, half-width, centre depth, front/back radius, ring slope.
    const profile = [
      [142, 11.6, -.88, 8.3, 0], [146, 8.6, -.74, 7.12, 0],
      [149, 6.63, -.54, 6.45, .06], [152, 5.88, -.69, 5.96, .22],
      [154.7, 5.5, -.81, 5.88, .64], [157.3, 5.37, -.92, 6.21, 1.34],
      [158.93, 5.4, -.71, 6.68, 1.81], [159.9, 5.49, -.44, 7.25, 2.36],
      [160.62, 5.77, -.03, 7.95, 3.06], [161.26, 6.12, .21, 8.39, 3.04],
      [162.61, 6.54, .19, 8.79, 2.91], [164.16, 6.93, -.04, 9.13, 2.52],
      [165.89, 7.27, -.22, 9.29, 2.04], [167.72, 7.52, -.3, 9.54, 1.31],
      [169.79, 7.58, -.37, 9.6, .74], [171.86, 7.52, -.45, 9.47, .43],
      [173.86, 7.18, -.55, 8.91, .23], [175.94, 6.42, -.72, 7.99, .1],
      [177.71, 5.12, -.84, 6.45, .05], [179, 3.7, -.91, 4.65, .03],
      [179.79, 1.8, -.94, 2.31, 0], [180, 0, -.95, 0, 0]
    ];
    const gauss = (d, w) => exp(-((d / w) ** 2));
    const rows = sample(56, v => curve(profile, v));
    g.surface(52, 56, (u, v) => {
      const a = turn * u, forward = cos(a);
      const [height, rx, mid, rz, slope] = rows[Math.round(56*v)];
      const y = height - slope * forward;
      const x = sin(a) * rx;
      let z = mid + forward * rz;
      if (forward > 0) {
        const form = (cx, cy, w, h) => gauss(abs(x) - cx, w) * gauss(y - cy, h);
        // Shallow relief, like the matte cast heads in the original stills.
        z += (.55 * form(0, 165.96, 1.38, 2.87) + .33 * form(0, 164.13, 1.28, 1.03)
          + .35 * form(3.71, 165.38, 2.58, 2.19) - .18 * form(3.25, 167.75, 2.19, 1.36)
          + .2 * form(3.45, 169.2, 2.74, 1.66) + .11 * form(0, 161.63, 2.71, 1.24)
          + .12 * form(0, 158.8, 2.62, 1.09) + .19 * form(0, 153.72, 1.29, 1.81)
          + .25 * form(1.6 + .37 * (y - 150), 154.54, .95, 5.03)) * forward;
      }
      return [x, y, z];
    }, true);
    for (const side of sides) {
      // Tapered, low-relief ears with a turned outer rim.
      g.group([side * 7.07, 165.51, -.33], [.16, -.19 * side, -.16 * side], () => {
        g.surface(20, 10, (u,v) => {
          const a = u * turn, t = v * PI, r = sin(t);
          const y = r * cos(a);
          const rim = .16 * gauss(v - .32, .095) - .23 * gauss(v, .21);
          return [side * (.88 * cos(t) + rim), 2.42 * y, r * sin(a) * (1.29 + .33*y)];
        }, true);
      });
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
      const creases = (.21 * sin(9*a + 7*v) + .13 * cos(15*a - 2*v)
        + .12 * cos(29*v + 4*sin(3*a))) * sin(PI*v) * (1-v)**2;
      const drape = -.19 * cos(6*a) * sin(v*PI) + .074 * sin(13*a + v*3) + bump + creases;
      return [(rx + drape) * sin(a), y + 2.15 * t * (1 - v) + bump * v + .11*sin(5*a)*sin(v*PI),
        -.43 + (rz + drape) * t];
    }
    g.part(id, body, id === '9765' ? 'denim' : 'cloth');
    g.surface(60, 21, crown, true);
    // Contrast stonewashed denim inserts on both side panels.
    if (id === '9765') {
      g.part(id, '#48464b', 'denim');
      for (const side of sides)
        g.surface(10, 14, (u,v) => crown(side*(.079+.143*u),.29 + v*(.39+.14*sin(PI*u)),.14));
      g.part(id, body, 'denim');
    }
    g.oval([0, 181.3, -.4], [.88, .41, .88], [0, 0, 0], 12, 6);
    g.part(id, stitch);
    for (let k = 0; k < 6; k++) {
      for (const s of sides)
        g.tube(sample(14, v => crown(k / 6 + s*.004, v, .09)), .057, 4);
      g.part(id, '#343132', 'rubber');
      g.oval(crown((k + .5) / 6, .655, .03), [.19, .19, .19], [0, 0, 0], 8, 5);
      g.part(id, stitch);
    }
    g.tube(sample(60, u => crown(u, .122, .04)).slice(0, -1), .068, 5, true);
    // Rear cinch band and brushed slide buckle.
    g.part(id, '#292729');
    g.surface(18, 4, (u,v) => crown(.5+(u-.5)*.174, .046+(.18+.21*sin(PI*u))*v,.11));
    g.part(id, visor);
    g.surface(18, 4, (u,v) => crown(.5+(u-.5)*.194,.03+v*.252,.23));
    g.part(id, '#b8a47c', 'metal');
    g.tube([[-1.6,166.4,-11.18],[.1,166.4,-11.24],[.1,168.4,-11.39],[-1.6,168.4,-11.22]],.123,6,true);

    function peak(u, v) {
      const x = u * 2 - 1, ax = abs(x);
      const front = 16.96 - 2.45 * x * x - 3.15 * ax ** 7;
      const under = 9.4 - 4.28 * x * x;
      return [x * (7.18 + .73 * sin(PI * v)),
        170.65 - 2.15 * x * x - v * (.92 + .57 * x * x) + .16 * sin(v * PI),
        under + v * (front - under)];
    }
    g.part(id, visor);
    g.surface(32, 8, peak);
    g.part(id, body);
    g.surface(32, 8, (u,v)=>{const [x,y,z]=peak(u,v);return [x,y-.21,z]});
    g.part(id, visor);
    g.tube(sample(28, u => peak(u, 1)), .16);
    for (const u of [0, 1]) g.tube(sample(5, v => peak(u, v)), .16);
    g.part(id, stitch);
    for (const v of [.68, .777, .868]) g.tube(sample(30, u => peak(u, v)), .052, 4);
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

  function hood(g, id, outer) {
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
        const front = Math.max(0,1-u/3);
        const drape = Math.max(0,1-v*2.4);
        const crease = sin(u*PI*1.5) * sin(4*u+v*7) * sin(v*PI)
          * (.31 + .62*front + .14*cos(8*v));
        const sag = sin(u*PI/6) * sin(v*PI) * sin(3.2*u+8*v+s) * .56;
        const pace = (outer ? .18 : 2.6) * drape;
        return [s*x + drape*(.32*sin(9*v+s)-.2), y + sag + drape*(1.2*s),
          z + crease - pace + .52*sin(12*v+s) * drape];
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
      g.part(id, '#a31c28', 'knit');
      g.tube(sample(44, v => knit(.23, .82*v)), .145, 5);
      g.part(id, '#bb1427', 'knit', 'rib');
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
    g.group([-38.2, .1, 7], [0, -.76, -.04], () => {
      const rows = [
        [26, .1, .1], [26.4, 13.1, 4.67], [27.9, 14.7, 5.87], [32, 14.8, 6.08],
        [44, 14, 5.1], [53, 14.56, 4.66], [59, 14.72, 4.73],
        [59.55, 14.45, 4.5], [58.9, 13.87, 4.15], [49, 12, 3.7], [48, .1, .1]
      ];
      function bag(u, v) {
        const a = turn * u, [y, rx, rz] = curve(rows, v);
        const x = signedPow(sin(a), .41);
        const stress = exp(-(((y-32)/4.9)**2)) + .65*exp(-(((y-56)/4.2)**2));
        const fold = (.43*sin(8*a+v*7) + .23*sin(a*13 - 2*v) +
          stress * (.52*sin(x*13+y*1.1) + .26*cos(8*a-v*3))) * (canvas ? 1 : .59);
        return [rx*x + .41*sin(v*11)*x, y + x*.62 + 1.09*x*x,
          (rz + fold*.61) * signedPow(cos(a), .46)];
      }
      g.part(id, body, finish);
      g.surface(56, 34, bag, true);
      g.part(id, binding, finish);
      for (const h of [.198, .69])
        g.tube(sample(56, u => bag(u, h)).slice(0, -1), .16, 6, true);
      if (!canvas) {
        // The leather carryall has a slip pocket on each gusset.
        for (const side of sides) {
          const pocket = (u,v) => {
            const [x,y,z] = bag(side*.25 + (u-.5)*.29, .209 + .224*v);
            const flare = sin(u*PI) * (.62 + v*.68);
            return [x + side*flare, y -.91*sin(PI*u), z*1.08];
          };
          g.part(id, '#27272b', finish);
          g.surface(17, 11, pocket);
          g.part(id, '#131317', finish);
          g.tube(sample(17,u=>pocket(u,1)),.21,6);
          for (const edge of [0,1]) g.tube(sample(12,v=>pocket(edge,v)),.15,6);
        }
      }
      g.part(id, binding, finish);
      for (const side of sides) {
        for (const face of sides) {
          const x = side * 6.9;
          const grip = 1.44 + side * 1.95;
          const strap = [[53.6, x, 5.41], [60, x, 5.19], [68, .82*x+.18*grip, 4.3],
            [74, .55 * (grip + x), 2.58], [82.55, grip, 1.05], [83.4, 1.44, .9]];
          webbing(g, strap.map(([y, xx, zz]) => [xx, y, zz * face - 5.64 * Math.max(0, (y - 60) / 23.4)]), canvas ? 2.14 : 2.96, 18);
          if (!canvas) {
            g.part(id, '#1b1b20', 'leather');
            const embossed = [[x, 27.3, face * 5.97], [x, 32, face * 6.36],
              [x, 45, face * 5.51], [x, 55, face * 5.32]];
            webbing(g, embossed, 2.87, 12);
            g.part(id, '#373638', finish);
            for (const edge of [-1.18,1.18]) g.tube(sample(13, t => {
              const [px,py,pz] = curve(embossed,t);
              return [px+edge,py,pz+face*.19];
            }), .067, 4);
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
    const color = grey ? '#79787a' : '#29292d';
    const strap = grey ? '#353337' : '#242429';
    const trim = grey ? '#525053' : '#171719';
    // The panel hangs from the shoulder to the outside hip, pinching under
    // the arm. The back corner is higher where the strap lifts it.
    const ease = outer ? 2.2 : 0;
    const sections = [
      [-17.78, 114.9, 13.9 + ease, grey ? 1.78 : 2.64, .54],
      [-18.6, 109.6, 13.05 + ease, 3.6, 2.25], [-20.2, 100.6, 11.9 + ease, 5.21, 5.1],
      [-21.8, 94.38, 8.2 + ease*.72, 5.24, 8.71], [-22.81, 91.25, 2.2, 4.18, 11.57],
      [-23.96, 90.16, -4.82, 4.56, 12.45], [-28.07, 90.62, -10.17, 7.32, 13.22],
      [-32.92, 92.64, -14.57, 9.76, 14.54], [-34.69, 97.84, -18.92, 9.19, 12.39],
      [-34.54, 104.63, -21.94, 6.33, 8.3], [-33.32, 110.34, -21.52, 4.1, 4.69],
      [-32, 115, -20.02, grey ? 2.16 : 2.74, .67]
    ];
    const compress = grey ? .84 : 1;
    function sling(u, v) {
      const a = turn * u, t = v * 2 - 1;
      const [x, y, z, rx, ry] = curve(sections, v);
      const fold = (.57 * sin(a*4 + v*12) + .37*sin(a*7 - v*15)
        + .31 * cos(a*11 + v*24) + .42 * sin(8*a + 19*v)) * sin(PI*v);
      const bulge = (rx * compress + fold) * sin(a);
      const drape = (ry * compress + fold) * cos(a);
      const front = Math.max(0,1-v*3.4), back = Math.max(0, v*3-2);
      return [x + bulge + .17*drape, y + drape - front*bulge*.38 + back*bulge*.67,
        z - drape * (.83*front - back*.8) + .35*bulge * Math.sin(PI*v) + fold*.39];
    }
    g.part(id, color, grey ? 'denim' : 'cloth');
    g.surface(32, 42, sling, true);
    g.part(id, trim);
    for (const k of [0,.5,.543]) g.tube(sample(40, v => sling(k, v)), k === .543 ? .085 : .21, 6);
    for (const v of [0, 1]) g.panel(sample(28, u => sling(u,v)).slice(0,-1));
    const h = outer ? 149.47 : 148.16;
    const path = [
      [-17.78, 114.9, 13.9 + ease, -.28], [-16.81, 125, outer ? 15.91 : 12.21, -.37],
      [-16.71, 140.25, outer ? 16 : 12.38, -.31], [-16.32, h-2.6, 10.81 + ease*.45, -.23],
      [-16.31, h-.16, 5.47, -.07], [-16.7,h,-.4,0], [-17.23,h-.88,-7.43,.11],
      [-19.3, 139, outer ? -14.3 : -10.9, .18], [-23.45, 128.73, -15.7, .36],
      [-28.1, 120.37, -18.54, .29], [-32, 115, -20.02, .16]
    ];
    g.part(id, strap, grey ? 'leather' : 'cloth');
    const width = grey ? 3.23 : 5.18;
    webbing(g, path, width, 42);
    g.part(id, grey ? '#676163' : '#3e3c42');
    for (const side of sides) {
      const w = (width * .5 - .24) * side;
      g.tube(sample(42, t => {
        const [x,y,z,a]=curve(path,t);
        return [x+w*cos(a), y+.11*sin(PI*t), z-w*sin(a)+.19*cos(PI*t)];
      }), .071, 5);
    }
    if (grey) {
      g.part(id, '#b9ae9b', 'metal');
      const [x, y, z, angle] = curve(path, .106);
      g.group([x,y,z+.27],[0,angle,-.06],()=>{
        g.tube([[-1.97,-1.44,0],[1.97,-1.44,0],[1.97,1.44,0],[-1.97,1.44,0]], .21, 7, true);
        g.tube([[0,-1.51,.07],[0,.32,.05]], .12, 6);
      });
      for (let n=0; n<5; n++) {
        const [x,y,z]=curve(path,.145+n*.021);
        g.oval([x,y,z+.2],[.21,.24,.12], [0,0,0], 8,5);
      }
      g.part(id, '#383544');
      const [mx,my,mz] = sling(.75,.648);
      for (const a of [-.67, 0, .67])
        g.oval([mx-.24, my+4.37, mz + a*3.36], [.45, 3.25, .99], [a, .1, -.1], 12, 7);
    }
  }

  window.FitParts.accessories = function (g, pieces) {
    head(g);
    const outer = pieces.some(p => p.category === 'Outerwear');
    const glasses = pieces.some(p => p.id === 'archive-shades' || p.id === 'archive-amber-shades');
    for (const { id } of pieces) {
      if (caps[id]) {
        if (glasses) g.group([0, 2.15, 14.25], [-.084,0,0], () => baseballCap(g,id));
        else baseballCap(g, id);
      }
      else if (beanies[id]) beanie(g, id);
      else if (id === '9717') hood(g, id, outer);
      else if (id === '9718' || id === '9755' || id === 'archive-black-rib-scarf') scarf(g, id);
      else if (id === 'archive-black-bandana') bandana(g, id);
      else if (id === 'archive-shades' || id === 'archive-amber-shades') shades(g, id);
      else if (id === '9759' || id === '9766') tote(g, id);
      else if (id === '9758' || id === '9767') crescent(g, id, outer);
    }
  };
})();
