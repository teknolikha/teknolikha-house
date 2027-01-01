/* House model, in metres. x = east from the west lot line, n = north from the south lot line, h = height.
   three.js axes: X = x, Y = h, Z = -n. Needs three.js r147. */
const HOUSE = {x: 4.85, n: 4.58, w: 8.0, d: 9.4, t: 0.15, ffl: 0.45, ceil: 3.0, top: 4.3};

function buildScene(opt = {}) {
  const T = THREE, S = new T.Scene(), q = opt.quality || 1;
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
  const house = new T.Group(), garden = new T.Group(), land = new T.Group(), dusk = new T.Group();
  S.add(house, garden, land, dusk);
  const mat = (c, r = .85, m = 0, o = {}) => new T.MeshStandardMaterial({color: new T.Color(c).convertSRGBToLinear(), roughness: r, metalness: m, ...o});
  const M = {
    white: mat('#eeeeea'), grey: mat('#8d9091', .95), plinth: mat('#6f7273', .95), dark: mat('#2b2e31', .5, .3),
    conc: mat('#b9b9b4', .95), tile: mat('#a9aaa6', .7), wood: mat('#8a5a35', .6), inner: mat('#e4dfd6'),
    floor: mat('#cfc5b4', .6), curtain: mat('#efece6', .95, 0, {side: 2}), roof: mat('#d5d9da', .45, .25),
    panel: mat('#0d1b33', .18, .35), cell: mat('#9aa3ad', .4, .7), steel: mat('#c9cccd', .5, .3), road: mat('#a7a59e', .97),
    soil: mat('#5d4733', 1), bark: mat('#5b4a3c', 1), cushion: mat('#d9d6cf', .95), lamp: mat('#fff2d8', .5),
    glass: mat('#50626a', .04, .1, {transparent: true, opacity: .42})
  };
  const box = (g, m, x0, x1, n0, n1, h0, h1, cast = true) => {
    const b = new T.Mesh(new T.BoxGeometry(x1 - x0, h1 - h0, n1 - n0), m);
    b.position.set((x0 + x1) / 2, (h0 + h1) / 2, -(n0 + n1) / 2); b.castShadow = cast; b.receiveShadow = true; g.add(b); return b;
  };
  const H = HOUSE, F = H.ffl, X0 = H.x, N0 = H.n, X1 = X0 + H.w, N1 = N0 + H.d, k = H.t / 2;

  /* ---------- openings: a,b along the wall from the south or west corner; s,t = sill and head above floor ---------- */
  const O = {
    W: [{a: .35, b: 1.8, s: .5, t: 2.4, box: 1}, {a: 3.2, b: 4.2, s: 0, t: 2.4, door: 1}, {a: 5.35, b: 6.15, s: .5, t: 2.4, fins: 1}, {a: 7.0, b: 8.6, s: .7, t: 2.4, box: 1}],
    S: [{a: 1.0, b: 2.8, s: .5, t: 2.4}, {a: 4.25, b: 5.05, s: 0, t: 2.4, back: 1}, {a: 5.3, b: 6.3, s: 1.1, t: 2.4, wide: 1}],
    E: [{a: .65, b: 1.15, s: 1.9, t: 2.4}, {a: 2.35, b: 2.85, s: 1.9, t: 2.4}, {a: 3.9, b: 4.5, s: 1.7, t: 2.4}, {a: 5.1, b: 5.7, s: 1.7, t: 2.4}, {a: 6.7, b: 7.7, s: .9, t: 2.4}],
    N: [{a: 1.1, b: 2.6, s: .9, t: 2.4}, {a: 4.7, b: 5.7, s: .9, t: 2.4}, {a: 6.4, b: 7.3, s: .9, t: 2.4}]
  };
  const wall = (side, len) => {
    const sh = new T.Shape([[-k, 0], [len + k, 0], [len + k, H.top], [-k, H.top]].map(p => new T.Vector2(...p)));
    for (const o of O[side]) sh.holes.push(new T.Path([[o.a, o.s], [o.a, o.t], [o.b, o.t], [o.b, o.s]].map(p => new T.Vector2(...p))));
    const g = new T.Group(), m = new T.Mesh(new T.ExtrudeGeometry(sh, {depth: H.t, bevelEnabled: false}), M.white);
    m.position.z = -k; m.castShadow = m.receiveShadow = true; g.add(m);
    /* inside this group: x along the wall, y up from floor, +z = outside */
    const bx = (mt, a, b, s, t, z0, z1, c = true) => { const e = new T.Mesh(new T.BoxGeometry(b - a, t - s, z1 - z0), mt); e.position.set((a + b) / 2, (s + t) / 2, (z0 + z1) / 2); e.castShadow = c; e.receiveShadow = true; g.add(e); return e; };
    for (const o of O[side]) {
      const f = .05, {a, b, s, t} = o;
      if (o.door || o.back) {
        bx(M.dark, a, a + f, s, t, -.06, .09); bx(M.dark, b - f, b, s, t, -.06, .09); bx(M.dark, a, b, t - f, t, -.06, .09);
        bx(o.door ? M.wood : M.dark, a + f, b - f, .02, t - f, -.03, .03);
        if (o.door) for (let i = 1; i < 6; i++) { const u = a + f + (b - a - 2 * f) * i / 6; bx(M.dark, u - .004, u + .004, .02, t - f, .03, .034, false); }
        bx(M.steel, b - .17, b - .14, .8, 1.5, .05, .08);
        continue;
      }
      for (const [p, r, u, v] of [[a, a + f, s, t], [b - f, b, s, t], [a, b, s, s + f], [a, b, t - f, t]]) bx(M.dark, p, r, u, v, -.05, .05);
      if (b - a > .9) bx(M.dark, (a + b) / 2 - .025, (a + b) / 2 + .025, s, t, -.03, .04);
      bx(M.glass, a + f, b - f, s + f, t - f, -.006, .006, false);
      if (t - s > 1) { bx(M.curtain, a - .1, a + (b - a) * .22, s - .1, t + .1, -.2, -.17); bx(M.curtain, b - (b - a) * .22, b + .1, s - .1, t + .1, -.2, -.17); }
      for (let u = s + .22; u < t - .1 && t - s > 1; u += .22) bx(M.dark, a + f, b - f, u - .006, u + .006, -.075, -.063, false);
      if (o.box) { const d = .6, w = .1; bx(M.grey, a - w, a, s - w, t + w, k, d); bx(M.grey, b, b + w, s - w, t + w, k, d); bx(M.grey, a, b, t, t + w, k, d); bx(M.grey, a, b, s - w, s, k, d); }
      else if (!o.fins) bx(M.dark, a - (o.wide ? 1.25 : .15), b + .15, t + .08, t + .14, k, side === 'E' ? .4 : o.wide ? .8 : .6);
    }
    return g;
  };
  const place = (g, x, n, r) => { g.position.set(x, F, -n); g.rotation.y = r; house.add(g); return g; };
  place(wall('S', H.w), X0, N0, 0);
  place(wall('E', H.d), X1, N0, Math.PI / 2);
  /* north and west walls are mirrored so openings keep measuring from west and south */
  for (const o of O.N) { const a = H.w - o.b; o.b = H.w - o.a; o.a = a; } place(wall('N', H.w), X1, N1, Math.PI);
  for (const o of O.W) { const a = H.d - o.b; o.b = H.d - o.a; o.a = a; } place(wall('W', H.d), X0, N1, -Math.PI / 2);

  /* plinth, floor, ceiling, partitions, parapet cap */
  box(house, M.plinth, X0 - k + .03, X1 + k - .03, N0 - k + .03, N1 + k - .03, -.1, F);
  box(house, M.floor, X0 + k, X1 - k, N0 + k, N1 - k, F, F + .01);
  box(house, M.inner, X0 + k, X1 - k, N0 + k, N1 - k, F + H.ceil, F + H.ceil + .05);
  const p = .05, wl = (x0, x1, n0, n1) => box(house, M.inner, X0 + x0, X0 + x1, N0 + n0, N0 + n1, F, F + H.ceil);
  wl(0, 3.8, 6.4 - p, 6.4 + p); wl(3.8 - p, 3.8 + p, 6, 9.4); wl(3.8, 8, 6 - p, 6 + p); wl(5.5 - p, 5.5 + p, 3.6, 6);
  wl(5.5, 8, 4.8 - p, 4.8 + p); wl(5.5, 8, 3.6 - p, 3.6 + p); wl(6.5 - p, 6.5 + p, 0, 3.6); wl(6.5, 8, 1.8 - p, 1.8 + p); wl(3.8 - p, 3.8 + p, 0, 3.2);
  /* simple furniture seen through the glass */
  box(house, M.cushion, X0 + .5, X0 + 1.4, N0 + .7, N0 + 2.8, F, F + .45); box(house, M.cushion, X0 + .5, X0 + .75, N0 + .7, N0 + 2.8, F + .45, F + .85);
  box(house, M.wood, X0 + 1.2, X0 + 2.8, N0 + 4.6, N0 + 5.5, F + .7, F + .75); box(house, M.cushion, X0 + 5.4, X0 + 7.4, N0 + 6.8, N0 + 8.6, F, F + .55);
  const T0 = F + H.top;
  for (const [a, b, c, d] of [[X0 - k - .03, X1 + k + .03, N0 - k - .03, N0 + k + .03], [X0 - k - .03, X1 + k + .03, N1 - k - .03, N1 + k + .03], [X0 - k - .03, X0 + k + .03, N0, N1], [X1 - k - .03, X1 + k + .03, N0, N1]]) box(house, M.dark, a, b, c, d, T0, T0 + .05);

  /* low-slope metal roof: falls 5 degrees to the south, into a gutter behind the parapet */
  const sl = 5 * Math.PI / 180, roof = new T.Group(); roof.position.set(0, F + 3.22, -(N0 + .35)); roof.rotation.x = sl; house.add(roof);
  const RL = (H.d - .45) / Math.cos(sl), rb = (m, x0, x1, l0, l1, h0, h1) => box(roof, m, x0, x1, l0, l1, h0, h1);
  rb(M.roof, X0 + k, X1 - k, 0, RL, -.04, 0);
  for (let x = X0 + .25; x < X1 - .1; x += .3) rb(M.roof, x - .02, x + .02, 0, RL, 0, .035);
  box(house, M.steel, X0 + k, X1 - k, N0 + k, N0 + .36, F + 3.05, F + 3.1);
  const pw = 1.134, pl = 2.278, px = X0 + (H.w - 5 * pw - 4 * .02) / 2;
  for (const l0 of [1.45, 1.45 + pl + .6]) {
    for (let i = 0; i < 5; i++) {
      const x = px + i * (pw + .02); rb(M.cell, x, x + pw, l0, l0 + pl, .12, .15); rb(M.panel, x + .015, x + pw - .015, l0 + .015, l0 + pl - .015, .15, .156);
      for (let j = 1; j < 6; j++) rb(M.cell, x + pw * j / 6 - .002, x + pw * j / 6 + .002, l0 + .02, l0 + pl - .02, .156, .1575);
      for (let j = 1; j < 12; j++) rb(M.cell, x + .02, x + pw - .02, l0 + pl * j / 12 - (j == 6 ? .008 : .002), l0 + pl * j / 12 + (j == 6 ? .008 : .002), .156, .1575);
    }
    for (const u of [.45, pl - .45]) rb(M.steel, px - .1, px + 5 * pw + .18, l0 + u - .02, l0 + u + .02, .06, .12);
  }

  /* porch: 2.0 x 3.0 m, its flat canopy carries on north to shade the dining window */
  const PX1 = X0 - k, PX0 = PX1 - 2, PN0 = N0 + 2.2, PN1 = PN0 + 3;
  box(house, M.grey, X0 - k - .03, X0 - k, N0 + 2.2, N0 + 3.15, F, F + 2.75); /* grey entry wall */
  box(house, M.grey, X0 - k - .03, X0 - k, N0 + 4.25, N0 + 5.3, F, F + 2.75); box(house, M.grey, X0 - k - .03, X0 - k, N0 + 6.2, N0 + 6.5, F, F + 2.75);
  box(house, M.grey, X0 - k - .03, X0 - k, N0 + 5.3, N0 + 6.2, F, F + .45); box(house, M.grey, X0 - k - .03, X0 - k, N0 + 3.15, N0 + 6.2, F + 2.45, F + 2.75);
  box(house, M.plinth, PX0, PX1, PN0, PN1, -.1, F - .04); box(house, M.tile, PX0 - .03, PX1, PN0 - .03, PN1 + .03, F - .04, F - .01);
  for (let i = 0; i < 2; i++) box(house, M.tile, PX0 - .33 * (2 - i), PX0 - .33 * (1 - i), PN0 + .5, PN1 - .5, -.1, .15 * (i + 1));
  box(house, M.white, PX0 - .2, PX1, PN0 - .2, PN1 + .2, F + 2.75, F + 2.99); box(house, M.dark, PX0 - .22, PX1, PN0 - .22, PN1 + .22, F + 2.99, F + 3.03);
  box(house, M.white, PX1 - .9, PX1, PN1 + .2, N0 + 6.5, F + 2.75, F + 2.99); box(house, M.dark, PX1 - .92, PX1, PN1 + .22, N0 + 6.52, F + 2.99, F + 3.03);
  for (const n of [PN0 + .02, PN1 - .22]) box(house, M.dark, PX0 + .05, PX0 + .25, n, n + .2, F - .01, F + 2.75);
  for (let n = N0 + 5.36; n < N0 + 6.5; n += .125) box(house, M.dark, PX1 - .84, PX1 - .74, n, n + .04, F - .2, F + 2.75);
  box(house, M.dark, PX1 - .84, PX1, N0 + 5.34, N0 + 5.4, F - .2, F - .14); box(house, M.dark, PX1 - .84, PX1, N0 + 6.42, N0 + 6.48, F - .2, F - .14);
  /* porch bench */
  box(house, M.wood, PX0 + .75, PX1 - .15, PN0 + .1, PN0 + .5, F + .4, F + .45); box(house, M.dark, PX0 + .85, PX0 + .9, PN0 + .12, PN0 + .48, F, F + .4); box(house, M.dark, PX1 - .3, PX1 - .25, PN0 + .12, PN0 + .48, F, F + .4);
  /* kitchen steps, condensers, inverter cabinet, downpipe */
  for (let i = 0; i < 3; i++) box(house, M.conc, X0 + 4.05, X0 + 5.25, N0 - k - .3 * (i + 1), N0 - k - .3 * i, -.1, F - .15 * i - .02);
  for (const n of [5.85, 8.0]) { const a = N0 + n; box(house, M.steel, X1 + k + .12, X1 + k + .42, a, a + .75, .25, .8); const f = new T.Mesh(new T.CylinderGeometry(.2, .2, .02, 32), M.dark); f.rotation.z = Math.PI / 2; f.position.set(X1 + k + .43, .53, -(a + .32)); house.add(f); box(house, M.conc, X1 + k + .1, X1 + k + .45, a - .03, a + .78, -.05, .25); }
  box(house, M.steel, X1 + k, X1 + k + .28, N0 + 1.35, N0 + 2.1, .7, 1.95); box(house, M.dark, X1 + k, X1 + k + .5, N0 + 1.2, N0 + 2.25, 2.08, 2.13);
  box(house, M.white, X1 + k, X1 + k + .09, N0 + .1, N0 + .19, 0, F + 3.05);

  /* ---------- garden ---------- */
  const stones = [], st = (x, n, w, d) => stones.push([x, n, box(garden, mat(R() > .5 ? '#bdbdb7' : '#b2b2ad', .95), x - w / 2, x + w / 2, n - d / 2, n + d / 2, -.05, .05), w, d]);
  for (let x = .3; x < 2; x += .55) st(x, N0 + 3.7, .42, 1.3);
  for (let n = .35; n < PN0 - .3; n += .6) st(3.7, n, 1.1, .44);
  for (let n = PN1 + .55; n < 15.1; n += .6) st(3.45, n, .8, .44);
  for (let n = .4; n < N0 - 1.1; n += .6) st(X0 + 4.65, n, 1.0, .44);
  const PA = {x0: 3.75, x1: 7.15, n0: 15.2, n1: 18.6};
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) st(PA.x0 + .425 + i * .85, PA.n0 + .425 + j * .85, .83, .83);
  /* seating: L bench, table, two chairs */
  const sx = PA.x0, sn = PA.n0;
  const slat = (x0, x1, n0, n1, along) => { const c = 4; for (let i = 0; i < c; i++) { const u = along ? [x0, x1, n0 + (n1 - n0) * i / c, n0 + (n1 - n0) * (i + .88) / c] : [x0 + (x1 - x0) * i / c, x0 + (x1 - x0) * (i + .88) / c, n0, n1]; box(garden, M.wood, ...u, .43, .47); } };
  slat(sx + .55, sx + 2.75, sn + 2.8, sn + 3.25, true); slat(sx + 2.8, sx + 3.25, sn + 1.0, sn + 3.25, false);
  for (const [a, b] of [[.65, 2.85], [2.45, 2.85], [2.85, 1.1]]) box(garden, M.conc, sx + a, sx + a + .3, sn + b, sn + b + .35, .05, .43);
  box(garden, M.cushion, sx + .6, sx + 1.6, sn + 2.82, sn + 3.2, .47, .55); box(garden, M.cushion, sx + 2.83, sx + 3.2, sn + 1.1, sn + 2.1, .47, .55);
  box(garden, M.wood, sx + 1.15, sx + 2.15, sn + 1.55, sn + 2.25, .4, .45); box(garden, M.dark, sx + 1.4, sx + 1.9, sn + 1.7, sn + 2.1, .05, .4);
  for (const a of [.75, 1.85]) { box(garden, M.dark, sx + a, sx + a + .6, sn + .35, sn + .95, .38, .42); box(garden, M.cushion, sx + a + .04, sx + a + .56, sn + .39, sn + .93, .42, .5); box(garden, M.dark, sx + a, sx + a + .6, sn + .33, sn + .38, .42, .85); for (const [u, v] of [[0, .35], [.56, .35], [0, .91], [.56, .91]]) box(garden, M.dark, sx + a + u, sx + a + u + .04, sn + v, sn + v + .04, .05, .4); }

  const up = new T.Vector3(0, 1, 0), D = new T.Object3D(), C = new T.Color();
  const inst = (g, geo, m, list, cast = true) => { const I = new T.InstancedMesh(geo, m, list.length); list.forEach((e, i) => { D.position.copy(e.p); D.quaternion.copy(e.q); D.scale.copy(e.s); D.updateMatrix(); I.setMatrixAt(i, D.matrix); I.setColorAt(i, e.c); }); I.castShadow = cast; I.receiveShadow = true; I.frustumCulled = false; g.add(I); return I; };
  const col = (a, b) => C.clone().set(a).convertSRGBToLinear().lerp(new T.Color(b).convertSRGBToLinear(), R());
  const leafGeo = (() => { const g = new T.BufferGeometry(), v = [], ix = [], w = [0, .8, 1, .7, 0]; for (let i = 0; i < 5; i++) { const t = i / 4, y = -t * t * .3; v.push(-w[i] / 2, y + w[i] * .08, t, w[i] / 2, y + w[i] * .08, t); if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const leafMat = new T.MeshStandardMaterial({roughness: .5, side: 2}), fruit = [], leaves = [];
  const cyl = (a, b, r0, r1) => { const d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r1, r0, d.length(), 9), M.bark); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(up, d.normalize()); m.castShadow = m.receiveShadow = true; garden.add(m); };
  const mango = (x, n, rad, ht) => {
    const o = new T.Vector3(x, 0, -n), fork = new T.Vector3(x + .08, 1.5, -n); cyl(o, fork, .17, .12);
    const cy = ht - rad * .72, clumps = [];
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, v = 1 - (i + .5) / 46 * 1.38, s = Math.sqrt(Math.max(0, 1 - v * v)), f = rr(.72, .92); clumps.push(new T.Vector3(x + Math.cos(a) * s * rad * f, cy + v * rad * .72 * f, -n + Math.sin(a) * s * rad * f)); }
    for (let i = 0; i < 46; i += 5) { const mid = fork.clone().lerp(clumps[i], .5); mid.y += .15; cyl(fork, mid, .075, .05); cyl(mid, clumps[i], .05, .015); }
    const per = Math.round(300 * q);
    for (const c of clumps) { const cr = rad * rr(.25, .34), yg = R() > .93;
      for (let i = 0; i < per; i++) { const d = new T.Vector3(rr(-1, 1), rr(-.9, 1), rr(-1, 1)).normalize(), pt = c.clone().addScaledVector(d, cr * Math.cbrt(rr(.35, 1))); d.y -= .55; d.x += rr(-.5, .5); d.z += rr(-.5, .5); d.normalize();
        const L = rr(.17, .27) / Math.sqrt(q), m = new T.Matrix4().lookAt(d, new T.Vector3(), up); leaves.push({p: pt, q: new T.Quaternion().setFromRotationMatrix(m), s: new T.Vector3(L * .3, L, L), c: yg ? col('#5d7a34', '#8a8040') : col('#23481e', '#43702c')}); } }
    for (let i = 0; i < 20; i++) { const a = rr(0, 6.28), f = rr(.75, 1.02) * rad; const t = new T.Vector3(x + Math.cos(a) * f * .9, cy - rad * .3 - rr(0, .25), -n + Math.sin(a) * f * .9); fruit.push({p: t, q: new T.Quaternion(), s: new T.Vector3(.045, .07, .04), c: col('#b9b24a', '#e0a63a')}); }
  };
  mango(2.2, 16.6, 2.5, 4.9); mango(8.6, 17.9, 2.4, 4.7);
  inst(garden, leafGeo, leafMat, leaves); inst(garden, new T.SphereGeometry(1, 10, 8), mat('#fff', .5), fruit);

  /* planting beds: tufts of ornamental grass and low shrubs */
  const beds = [[X0 - .75, N0 + .1, .55, 1.9], [X0 - .75, N0 + 6.75, .55, 2.5], [X0 + .3, N0 - .75, 3.4, .55], [X0 + 5.5, N0 - .75, 2.3, .55], [X0 + .5, N1 + .2, 6.6, .5]], blades = [], shrub = [];
  for (const [x, n, w, d] of beds) {
    box(garden, M.soil, x, x + w, n, n + d, -.05, .04, false);
    const L = Math.max(w, d), cnt = Math.round(L / .42);
    for (let i = 0; i < cnt; i++) { const cx = w > d ? x + (i + .5) * w / cnt : x + w / 2, cn = w > d ? n + d / 2 : n + (i + .5) * d / cnt;
      if (i % 3 == 2) for (let j = 0; j < 240; j++) { const v = new T.Vector3(rr(-1, 1), rr(-.2, 1), rr(-1, 1)).normalize(); shrub.push({p: new T.Vector3(cx + v.x * .24, .14 + v.y * .26, -cn + v.z * .24), q: new T.Quaternion().setFromEuler(new T.Euler(rr(-1, 1), rr(0, 6.28), rr(-1, 1))), s: new T.Vector3(.045, .09, .09), c: col('#3f6b35', '#7d9a5a')}); }
      else for (let j = 0; j < 110; j++) blades.push({p: new T.Vector3(cx + rr(-.05, .05), .02, -cn + rr(-.05, .05)), q: new T.Quaternion().setFromEuler(new T.Euler(rr(-.75, .75), rr(0, 6.28), rr(-.75, .75), 'YXZ')), s: new T.Vector3(.7, rr(.4, .75), 1), c: col('#6f8a48', '#b9ba7c')});
    }
  }
  const bladeGeo = new T.BufferGeometry(); bladeGeo.setAttribute('position', new T.Float32BufferAttribute([-.007, 0, 0, .007, 0, 0, -.005, .55, .03, .005, .55, .03, 0, 1, .12], 3)); bladeGeo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); bladeGeo.computeVertexNormals();
  inst(garden, leafGeo, leafMat, shrub); inst(garden, bladeGeo, leafMat, blades);

  /* lawn */
  const blocked = (x, n) => (x > X0 - .1 && x < X1 + .1 && n > N0 - .1 && n < N1 + .1) || (x > PX0 - .7 && x < PX1 && n > PN0 && n < PN1) || stones.some(s => Math.abs(x - s[0]) < s[3] / 2 + .01 && Math.abs(n - s[1]) < s[4] / 2 + .01) || beds.some(b => x > b[0] && x < b[0] + b[2] && n > b[1] && n < b[1] + b[3]);
  const turf = [], grassN = Math.round(130000 * q * (opt.grass ?? 1)), e0 = new T.Euler();
  for (let i = 0; i < grassN; i++) { const x = rr(-.55, 16.5), n = rr(-.55, 21.5); if (blocked(x, n)) continue; const o = x < 0 || n < 0 || x > 15 || n > 20, s = o ? 1.9 : 1; turf.push({p: new T.Vector3(x, 0, -n), q: new T.Quaternion().setFromEuler(e0.set(rr(-.6, .6), rr(0, 6.28), rr(-.6, .6))), s: new T.Vector3(1.1, rr(.05, .1) * s, .3), c: o ? col('#56682f', '#85854c') : col('#3c5a24', '#647d38')}); }
  const grassMat = new T.MeshStandardMaterial({roughness: .9, side: 2}); grassMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.,1.,0.);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize(normalMatrix * vec3(0.,1.,0.));'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); };
  inst(garden, bladeGeo, grassMat, turf, false);

  /* ---------- farmland around the lot ---------- */
  const tex = (w, h, rep, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };
  const speck = (base, a, b, n) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = R() > .5 ? a : b; g.globalAlpha = rr(.1, .45); g.fillRect(R() * w, R() * h, rr(1, 4), rr(1, 6)); } };
  const plane = (m, x0, x1, n0, n1, h) => { const o = new T.Mesh(new T.PlaneGeometry(x1 - x0, n1 - n0), m); o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, h, -(n0 + n1) / 2); o.receiveShadow = true; land.add(o); return o; };
  const tm = (t, k = .5) => new T.MeshStandardMaterial({map: t, roughness: 1, color: new T.Color(k, k * .96, k)});
  plane(tm(tex(512, 512, [5, 6], speck('#5d7a35', '#46632a', '#7f9648', 9000))), -.6, 16.6, -.6, 21.6, -.005);
  plane(tm(tex(512, 512, [160, 160], speck('#7d8c48', '#5f7337', '#a6a361', 8000))), -400, 400, -400, 400, -.06);
  const greens = ['#7f9c3c', '#93aa4a', '#a9ad55', '#6f9440', '#b9b061'];
  const rice = greens.map(c => tex(256, 256, [1, 1], (g, w, h) => { speck(c, '#50702c', '#c3c678', 2500)(g, w, h); g.globalAlpha = .28; g.fillStyle = '#3c5522'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 5); }));
  const field = (x0, x1, n0, n1) => { const t = rice[Math.floor(R() * 5)].clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / 5, (n1 - n0) / 5); plane(tm(t), x0 + .5, x1 - .5, n0 + .5, n1 - .5, -.02 + R() * .01); };
  for (let i = -6; i < 7; i++) for (let j = -6; j < 7; j++) { const x0 = i * 26 + (i >= 0 ? 17 : -5.5 + 26 - 26), n0 = j * 24 + (j >= 0 ? 22 : -5.5); const x1 = x0 + 26, n1 = n0 + 24; if (i >= 0 || j >= 0 || true) field(i < 0 ? x0 : x0, x1, n0, n1); }
  for (let j = -6; j < 7; j++) if (j != 0) field(-.5, 17, j * 24 + (j > 0 ? -2 : -5.5), j * 24 + (j > 0 ? 22 : 18.5));
  for (let i = -6; i < 7; i++) field(i * 26 + (i >= 0 ? 17 : -5.5), i * 26 + (i >= 0 ? 43 : 20.5), -.5, 22);
  /* roads on the west and south, with joints */
  const rd = (x0, x1, n0, n1, h) => { const o = plane(tm(tex(512, 512, [(x1 - x0) / 4, (n1 - n0) / 4], speck('#aaa89f', '#8f8d85', '#c2c0b8', 6000)), .78), x0, x1, n0, n1, h); return o; };
  rd(-4.6, -.6, -300, 300, .005); rd(-.6, 300, -4.6, -.6, .006);
  for (let n = -60; n < 90; n += 4) if (n > 0 || n < -5) box(land, M.plinth, -4.6, -.6, n, n + .02, 0, .008, false);
  for (let x = 1; x < 90; x += 4) box(land, M.plinth, x, x + .02, -4.6, -.6, 0, .009, false);
  box(land, M.plinth, -2.61, -2.59, -300, 300, 0, .0085, false);
  /* distant tree line and hills */
  const far = [], fg = new T.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 1100; i++) { const a = rr(0, 6.283), d = rr(95, 190), s = rr(1.6, 4.2); far.push({p: new T.Vector3(7 + Math.cos(a) * d, s * .6, -10 + Math.sin(a) * d), q: new T.Quaternion(), s: new T.Vector3(s * 1.4, s, s * 1.4), c: col('#33492b', '#556b3e')}); }
  inst(land, fg, mat('#fff', 1), far, false);
  const hill = (d, hh, c) => { const v = [], ix = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.28318, y = hh * (.45 + .3 * Math.sin(a * 3 + d) + .2 * Math.sin(a * 7 + 1) + .09 * Math.sin(a * 17 + d)); v.push(Math.cos(a) * d, -3, Math.sin(a) * d, Math.cos(a) * d, Math.max(1, y), Math.sin(a) * d); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new T.MeshBasicMaterial({color: new T.Color(c).convertSRGBToLinear(), side: 2, fog: false}); land.add(new T.Mesh(g, m)); return m; };
  const hills = [hill(700, 62, '#a3b7c2'), hill(480, 34, '#8fa69f')];

  /* sky */
  const sky = new T.Mesh(new T.SphereGeometry(900, 32, 24), new T.ShaderMaterial({side: 1, depthWrite: false, uniforms: {a: {value: new T.Color()}, b: {value: new T.Color()}, c: {value: 1}},
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b; uniform float c;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float s=0.,w=.5; for(int i=0;i<6;i++){ s+=w*n(p); p=p*2.03+3.1; w*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 k=mix(b,a,pow(y,.45)); vec2 p=v.xz/(y+.14)*1.1; float q=smoothstep(.5,.78,fb(p+4.))*smoothstep(.02,.16,y)*c; gl_FragColor=vec4(mix(k,vec3(1.05)*max(b.r,.25),q*.8),1.); }`}));
  S.add(sky);

  /* lot line marker, shown only in the live model */
  const lot = new T.LineLoop(new T.BufferGeometry().setFromPoints([[0, 0], [15, 0], [15, 20], [0, 20]].map(([x, n]) => new T.Vector3(x, .12, -n))), new T.LineBasicMaterial({color: 0xffffff})); lot.visible = false; garden.add(lot);

  /* evening lights */
  const pt = (x, h, n, i, d) => { const l = new T.PointLight(0xffc98a, i, d, 2); l.position.set(x, h, -n); l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.004; l.shadow.camera.near = .04; l.shadow.radius = 4; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; dusk.add(l); };
  const bulb = (x, h, n, r = .05) => { const b = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshBasicMaterial({color: new T.Color(4, 2.9, 1.7)})); b.position.set(x, h, -n); dusk.add(b); };
  if (opt.dusk) {
    pt(X0 + 2, F + 2.6, N0 + 1.9, 2.2, 9); pt(X0 + 2, F + 2.6, N0 + 5.3, 2, 9); pt(X0 + 1.9, F + 2.6, N0 + 8, 2, 8);
    pt(PX0 + 1, F + 2.6, PN0 + 1.5, 1.7, 8); bulb(PX0 + 1, F + 2.73, PN0 + 1.5, .07);
    pt(X0 + 5.1, F + 2.6, N0 + 1.6, 1.8, 8);
    for (const [x, n] of [[2.2, N0 + 2.35], [2.9, 1.4], [2.75, 12.6]]) { box(garden, M.dark, x - .04, x + .04, n - .04, n + .04, 0, .5); bulb(x, .54, n, .045); const l = new T.SpotLight(0xffc98a, 1.1, 4, 1.25, .7, 1.6); l.position.set(x, .62, -n); l.target.position.set(x, 0, -n); dusk.add(l, l.target); }
  }
  return {scene: S, house, garden, land, sky, hills, lot, M, leaves: leaves.length};
}

/* Renders a frame by averaging many passes: soft sun plus light from random directions of the sky. */
class SoftRenderer {
  constructor(canvas, {shadow = 2048, dusk = false} = {}) {
    const T = THREE, r = this.r = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true});
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.autoClear = false; this.dusk = dusk; this.n = 0;
    this.sun = new T.DirectionalLight(); this.dome = new T.DirectionalLight(); this.amb = new T.AmbientLight();
    for (const l of [this.sun, this.dome]) { l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); const c = l.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 90; l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.target.position.set(7.5, 1, -9.5); }
    const q = (fs, u) => { const s = new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: u, depthTest: false, depthWrite: false, transparent: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: fs}))); return s; };
    this.uM = {a: {value: null}, b: {value: null}, k: {value: 1}}; this.mix = q('varying vec2 u; uniform sampler2D a,b; uniform float k; void main(){ gl_FragColor=mix(texture2D(a,u),min(texture2D(b,u),vec4(12.)),k); }', this.uM);
    this.uO = {a: {value: null}, e: {value: 1}}; this.out = q('varying vec2 u; uniform sampler2D a; uniform float e; vec3 t(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); } void main(){ vec3 c=t(texture2D(a,u).rgb*e); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }', this.uO);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  use(w) { const T = THREE, s = w.scene, c = x => new T.Color(x).convertSRGBToLinear(); this.w = w; s.add(this.sun, this.dome, this.amb, this.sun.target, this.dome.target);
    const u = w.sky.material.uniforms; this.sunDir = new T.Vector3(-.62, .72, .52).normalize();
    if (this.dusk) { u.a.value.copy(c('#2f4670')).multiplyScalar(.55); u.b.value.copy(c('#e8a98c')).multiplyScalar(.5); u.c.value = .5; this.sunI = 0; this.skyI = .26; this.skyC = c('#a9b8e0'); this.amb.intensity = .035; w.hills.forEach(h => h.color.multiplyScalar(.22)); s.fog = new T.Fog(c('#6f6470').multiplyScalar(.5), 60, 420); this.uO.e.value = 1.25; }
    else { u.a.value.copy(c('#4f8fd0')); u.b.value.copy(c('#dbe8ee')); this.sunI = 2.5; this.skyI = 1.25; this.skyC = c('#dfeaf8'); this.amb.intensity = .2; s.fog = new T.Fog(c('#cfdde0'), 60, 520); this.uO.e.value = .82; }
    this.sun.color.copy(c('#fff1dc')); this.dome.color.copy(this.skyC); this.amb.color.copy(c('#e9e4d4'));
    const pm = new T.PMREMGenerator(this.r), es = new T.Scene(), sk = w.sky.clone(); es.add(sk); const gr = new T.Mesh(new T.CircleGeometry(800, 32), new T.MeshBasicMaterial({color: this.dusk ? 0x11140e : 0x56683a})); gr.rotation.x = -Math.PI / 2; gr.position.y = -6; es.add(gr);
    this.env = pm.fromScene(es, 0, .1, 2000).texture; for (const m of [w.M.glass, w.M.panel, w.M.dark, w.M.cell]) { m.envMap = this.env; m.envMapIntensity = m === w.M.glass ? 1.3 : m === w.M.panel ? .55 : .35; m.needsUpdate = true; } }
  size(w, h) { const T = THREE, o = {type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false}; this.r.setPixelRatio(1); this.r.setSize(w, h, false); for (const t of [this.a, this.b, this.c]) t && t.dispose(); this.a = new T.WebGLRenderTarget(w, h, o); this.b = new T.WebGLRenderTarget(w, h, o); this.c = new T.WebGLRenderTarget(w, h, {...o, depthBuffer: true, samples: 4}); this.W = w; this.H = h; this.n = 0; }
  halton(i, b) { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
  pass(cam) { const n = this.n, T = THREE, t = this.sun.target.position, i = n + 1, h1 = this.halton(i, 2), h2 = this.halton(i, 3), h3 = this.halton(i, 5), h4 = this.halton(i, 7);
    const s = this.sunDir.clone().add(new T.Vector3(h1 - .5, h2 - .5, h3 - .5).multiplyScalar(.022)).normalize(); this.sun.intensity = this.sunI; this.sun.castShadow = this.sunI > 0; this.sun.position.copy(t).addScaledVector(s, 45);
    const y = .06 + .94 * h1, q = Math.sqrt(1 - y * y), a = h2 * 6.28318; this.dome.intensity = this.skyI; this.dome.position.copy(t).add(new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(45));
    cam.setViewOffset(this.W, this.H, h3 - .5, h4 - .5, this.W, this.H); const r = this.r;
    r.setRenderTarget(this.c); r.clear(); r.render(this.w.scene, cam); cam.clearViewOffset();
    this.uM.a.value = this.a.texture; this.uM.b.value = this.c.texture; this.uM.k.value = 1 / (n + 1); r.setRenderTarget(this.b); r.render(this.mix, this.cam); [this.a, this.b] = [this.b, this.a];
    this.uO.a.value = this.a.texture; r.setRenderTarget(null); r.render(this.out, this.cam); this.n++; }
  reset() { this.n = 0; }
}
if (typeof window !== 'undefined') Object.assign(window, {HOUSE, buildScene, SoftRenderer});
