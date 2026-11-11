// 洞洞板布局：放元件 → 按实物尺寸查碰撞 → 底面自动走线（走不通就加顶面跳线）→ 校验 → 输出 layout.json
// 坐标：列 1..W 从左到右，行 1..H 从上到下（正面视角），孔名 = 行字母 + 列号，如 C12
const fs = require('fs');
const W = 30, H = 24, ROWS = 'ABCDEFGHIJKLMNOPQRSTUVWX';
const K = (c, r) => c + ',' + r, NM = (c, r) => ROWS[r - 1] + c;

// ---------- 固定母线：底面整排镀锡线 ----------
const RAILS = [
  ['VBAT', 1, 1, 30, 1],
  ['GND', 1, 7, 27, 7], ['GND', 1, 24, 30, 24], ['GND', 1, 7, 1, 24],
  ['V5', 29, 3, 29, 14], ['V5', 3, 14, 29, 14],
];

// ---------- 元件 ----------
const parts = [];
const line = (c1, r1, c2, r2) => { const o = [], dc = Math.sign(c2 - c1), dr = Math.sign(r2 - r1); let c = c1, r = r1; for (;;) { o.push([c, r]); if (c === c2 && r === r2) return o; c += dc; r += dr; } };
const box = (c1, r1, c2, r2) => { const o = []; for (let c = c1; c <= c2; c++) for (let r = r1; r <= r2; r++) o.push([c, r]); return o; };
const add = (ref, kind, val, pins, body, extra) => parts.push(Object.assign({ ref, kind, val, pins: pins.map(([p, c, r, n]) => ({ p, c, r, n })), body: body || pins.map(([, c, r]) => [c, r]) }, extra || {}));
const R = (ref, val, c1, r1, n1, c2, r2, n2) => add(ref, 'R', val, [['1', c1, r1, n1], ['2', c2, r2, n2]], line(c1, r1, c2, r2));
const C = (ref, val, c1, r1, n1, c2, r2, n2, extra) => add(ref, 'C', val, [['1', c1, r1, n1], ['2', c2, r2, n2]], line(c1, r1, c2, r2), extra);
const CE = (ref, val, cp, rp, np, cm, rm, nn, b, rad) => add(ref, 'CE', val, [['+', cp, rp, np], ['-', cm, rm, nn]], b, { rad });
const D = (ref, val, ca, ra, na, ck, rk, nk) => add(ref, 'D', val, [['A', ca, ra, na], ['K', ck, rk, nk]], line(ca, ra, ck, rk));
const TP = (ref, val, c, r, n) => add(ref, 'TP', val, [['1', c, r, n]]);
// 3296W：三只脚直列，间距 2.54 mm，中间是滑动端。另留一个错开一格的备用孔（2b），买到品字形脚位的也能插
const POT = (ref, val, c, r, vert, n) => add(ref, 'POT', val, vert ? [['1', c, r, n[0]], ['2', c, r + 1, n[1]], ['3', c, r + 2, n[2]], ['2b', c + 1, r + 1, n[1]]] : [['1', c, r, n[0]], ['2', c + 1, r, n[1]], ['3', c + 2, r, n[2]], ['2b', c + 1, r + 1, n[1]]], vert ? box(c, r, c, r + 2) : box(c, r, c + 2, r));
function DIP8(ref, val, c, r, n) { add(ref, 'DIP8', val, [1, 2, 3, 4].map(i => [String(i), c + i - 1, r + 3, n[i - 1]]).concat([5, 6, 7, 8].map(i => [String(i), c + 8 - i, r, n[i - 1]])), box(c, r, c + 3, r + 3)); }

// 电源与 5 V 基准、电机驱动（A 区，第 2–6 行）
add('J1', 'PAD2', '电池', [['+', 2, 3, 'VBAT'], ['-', 2, 4, 'GND']]);
CE('C1', '470µF 16V', 4, 3, 'VBAT', 4, 5, 'GND', box(3, 3, 5, 5), 1.6);
R('R20', '4.7k', 7, 2, 'VBAT', 7, 5, 'LEDA');
add('LED1', 'LED', '红色 3mm', [['A', 8, 5, 'LEDA'], ['K', 8, 6, 'GND']]);
TP('TP1', 'GND', 6, 6, 'GND');
add('J2', 'HDR', '电机', [['M+', 9, 1, 'VBAT'], ['M-', 9, 2, 'MOTN']]);
R('R14', '1k', 11, 2, 'OUT', 11, 5, 'GATE');
R('R15', '100k', 14, 6, 'GATE', 10, 6, 'GND');
add('Q5', 'TO220', 'IRLZ44N', [['G', 15, 5, 'GATE'], ['D', 16, 5, 'MOTN'], ['S', 17, 5, 'GND']], null, { dir: [0, -1] });   // 散热片朝 A 行
D('D4', '1N5819', 21, 4, 'MOTN', 21, 1, 'VBAT');
R('R1', '470', 23, 2, 'VBAT', 23, 5, 'ZEN');
D('D1', '1N4734A', 19, 6, 'GND', 23, 6, 'ZEN');
add('Q1', 'TO92', 'S8050', [['C', 25, 3, 'VBAT'], ['B', 26, 3, 'ZEN'], ['E', 27, 3, 'V5']], box(25, 3, 27, 4), { dir: [0, -1] });   // 平面朝 A 行
CE('C2', '100µF 16V', 28, 5, 'V5', 28, 6, 'GND', box(27, 5, 28, 6), 1.3);
TP('TP2', 'V5', 28, 3, 'V5');

// 编码器输入 + 单稳态定宽脉冲（B 区，第 8–13 行）
add('J3', 'HDR', '编码器', [['GND', 3, 10, 'GND'], ['A', 3, 11, 'ENC'], ['B', 3, 12, 'NC'], ['VCC', 3, 13, 'V5']]);
R('R3', '10k', 5, 14, 'V5', 5, 11, 'ENC');
TP('TP3', 'ENC', 4, 12, 'ENC');
C('C6', '4.7nF', 6, 11, 'ENC', 8, 11, 'TRIG');
R('R17', '10k', 9, 11, 'TRIG', 9, 8, 'GND');
D('D2', '1N4148', 11, 13, 'Q3B', 8, 13, 'TRIG');
add('Q3', 'TO92', 'S8050', [['E', 13, 8, 'GND'], ['B', 13, 9, 'Q3B'], ['C', 13, 10, 'PULSE']], null, { dir: [-1, 0] });   // 平面朝左
R('R18', '10k', 12, 14, 'V5', 12, 11, 'Q3B');
R('R19', '2.2k', 14, 14, 'V5', 14, 11, 'PULSE');
TP('TP4', 'PUL', 15, 10, 'PULSE');
R('R5', '10k', 14, 8, 'PULSE', 18, 8, 'Q2B');
add('Q2', 'TO92', 'S8050', [['E', 19, 8, 'GND'], ['B', 19, 9, 'Q2B'], ['C', 19, 10, 'Q2C']], null, { dir: [-1, 0] });
R('R4', '1k', 19, 14, 'V5', 19, 11, 'Q2C');
R('R6', '47k', 20, 9, 'Q2B', 23, 9, 'GND');
C('C12', '22nF', 17, 12, 'Q2C', 15, 12, 'Q3B');
C('C3', '100nF 独石', 28, 10, 'V5', 28, 8, 'GND', { mono: true });

// 运放：A 组做 PI，B 组做低通滤波；速度设定（C 区，第 15–23 行）
DIP8('U1', 'LM358', 10, 16, ['OUT', 'INV', 'SET', 'GND', 'SK2', 'FB', 'FB', 'V5']);
POT('RV3', '100k', 3, 16, false, ['PIB', 'PIC', 'PIC']);
R('R13', '100k', 7, 19, 'OUT', 3, 19, 'PIB');
R('R12', '100k', 8, 17, 'FB', 8, 20, 'INV');
C('C10', '1µF', 7, 22, 'INV', 5, 22, 'PIC');
R('R21', '10k', 9, 20, 'FB', 9, 23, 'GND');
TP('TP7', 'OUT', 9, 18, 'OUT');
TP('TP5', 'FB', 14, 15, 'FB');
TP('TP6', 'SET', 12, 21, 'SET');
C('C8', '220nF', 16, 15, 'FB', 18, 15, 'SK1');
R('R8', '47k', 15, 17, 'SK2', 18, 17, 'SK1');
R('R7', '47k', 19, 19, 'PULSE', 19, 16, 'SK1');
C('C7', '100nF', 15, 19, 'SK2', 15, 21, 'GND');
C('C9', '1µF', 18, 20, 'SET', 18, 22, 'GND');
R('R11', '100k', 20, 18, 'SET', 23, 18, 'SEL');
add('JP1', 'HDR', '速度选择', [['V2', 24, 17, 'W2'], ['S', 24, 18, 'SEL'], ['V1', 24, 19, 'W1']]);
R('R9', '10k', 26, 15, 'V5', 26, 18, 'SA');
POT('RV1', '10k', 26, 19, true, ['SA', 'W1', 'GND']);
R('R10', '10k', 29, 15, 'V5', 29, 18, 'SB');
POT('RV2', '10k', 29, 19, true, ['SB', 'W2', 'GND']);

// ---------- 实物尺寸（单位：孔距 2.54 mm）与碰撞检查 ----------
const errs = [], warns = [];
const CTH = { '1µF': 1.57, '220nF': 1.1, '100nF': 0.85, '22nF': 0.75, '4.7nF': 0.75 };   // 薄膜电容厚度的一半
function phys(p) {
  const P = p.pins, Rc = (x0, x1, y0, y1) => ({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1) });
  const axial = (hl, hw, lead) => { const a = P[0], b = P[1], cx = (a.c + b.c) / 2, cy = (a.r + b.r) / 2, h = a.r === b.r; const o = [h ? Rc(cx - hl, cx + hl, cy - hw, cy + hw) : Rc(cx - hw, cx + hw, cy - hl, cy + hl)]; if (lead) o.push(h ? Rc(a.c, b.c, cy - .12, cy + .12) : Rc(cx - .12, cx + .12, a.r, b.r)); return o; };
  const cs = P.map(q => q.c), rs = P.map(q => q.r), c0 = Math.min(...cs), c1 = Math.max(...cs), r0 = Math.min(...rs), r1 = Math.max(...rs);
  switch (p.kind) {
    case 'R': return axial(1.3, .47, true);
    case 'D': return p.val === '1N4148' ? axial(.8, .4, true) : axial(1.05, .55, true);
    case 'C': return p.mono ? axial(1.0, .6) : axial(1.45, CTH[p.val] || .8);
    case 'CE': return [Rc((c0 + c1) / 2 - p.rad, (c0 + c1) / 2 + p.rad, (r0 + r1) / 2 - p.rad, (r0 + r1) / 2 + p.rad)];
    case 'LED': return [Rc(c0 - .62, c1 + .62, (r0 + r1) / 2 - .62, (r0 + r1) / 2 + .62)];
    case 'TO92': case 'TO220': { const m = P[1], [dx, dy] = p.dir, a = p.kind === 'TO92' ? .95 : 2.05, f = p.kind === 'TO92' ? .6 : 1.05, b = p.kind === 'TO92' ? .9 : .75; return dx ? [Rc(m.c + dx * f, m.c - dx * b, m.r - a, m.r + a)] : [Rc(m.c - a, m.c + a, m.r + dy * f, m.r - dy * b)]; }
    case 'DIP8': return [Rc(c0 - .5, c1 + .5, r0 - .5, r1 + .5)];
    case 'POT': return P[0].c === P[2].c ? [Rc(P[0].c - .95, P[0].c + 1.45, (r0 + r1) / 2 - 1.87, (r0 + r1) / 2 + 1.87)] : [Rc((c0 + c1) / 2 - 1.87, (c0 + c1) / 2 + 1.87, P[0].r - .95, P[0].r + 1.45)];
    case 'HDR': return [Rc(c0 - .5, c1 + .5, r0 - .5, r1 + .5)];
    case 'TP': return [Rc(c0 - .2, c0 + .2, r0 - .2, r0 + .2)];
    default: return P.map(q => Rc(q.c - .3, q.c + .3, q.r - .3, q.r + .3));
  }
}
const ZONES = [{ name: 'Q5 散热片', owner: 'Q5', x0: 12.1, x1: 19.9, y0: 0.1, y1: 3.95 }];
parts.forEach(p => { p.rects = phys(p); p.rects.forEach(r => { if (r.x0 < .4 || r.x1 > W + .6 || r.y0 < .4 || r.y1 > H + .6) errs.push(p.ref + ' 超出板边'); }); });
let minGap = [9, ''];
for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) for (const a of parts[i].rects) for (const b of parts[j].rects) {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox > .02 && oy > .02) errs.push(`实物碰撞 ${parts[i].ref}/${parts[j].ref} 重叠 ${(Math.min(ox, oy) * 2.54).toFixed(1)} mm`);
  else { const g = Math.max(-ox, -oy); if (g < minGap[0]) minGap = [g, parts[i].ref + '/' + parts[j].ref]; }
}
for (const z of ZONES) for (const p of parts) if (p.ref !== z.owner) for (const a of p.rects) { const ox = Math.min(a.x1, z.x1) - Math.max(a.x0, z.x0), oy = Math.min(a.y1, z.y1) - Math.max(a.y0, z.y0); if (ox > .02 && oy > .02) errs.push('占了' + z.name + '的位置：' + p.ref); }
parts.push({ ref: '#zone', kind: 'ZONE', val: '', pins: [], body: [], rects: ZONES });
const blocked = new Set();   // 被元件实物盖住的孔，跳线不能落在这里
for (let c = 1; c <= W; c++) for (let r = 1; r <= H; r++) if (parts.some(p => p.rects.some(q => c > q.x0 - .3 && c < q.x1 + .3 && r > q.y0 - .3 && r < q.y1 + .3))) blocked.add(K(c, r));

// ---------- 校验与布线 ----------
const occ = new Map(), edges = {}, jumpers = {};
const addEdge = (n, a, b) => { (edges[n] = edges[n] || []).push([a[0], a[1], b[0], b[1]]); };
for (const [n, c1, r1, c2, r2] of RAILS) { const L = line(c1, r1, c2, r2); L.forEach(([c, r], i) => { const k = K(c, r); if (occ.has(k) && occ.get(k) !== n) errs.push('母线冲突 ' + NM(c, r)); occ.set(k, n); if (i) addEdge(n, L[i - 1], [c, r]); }); }
const body = new Map();
for (const p of parts) {
  for (const [c, r] of p.body) body.set(K(c, r), p.ref);
  for (const q of p.pins) { const k = K(q.c, q.r); if (q.c < 1 || q.c > W || q.r < 1 || q.r > H) errs.push(p.ref + ' 引脚出界'); if (q.n === 'NC') { if (occ.has(k)) errs.push('引脚冲突 @' + NM(q.c, q.r)); occ.set(k, '#NC'); continue; } if (occ.has(k) && occ.get(k) !== q.n) errs.push('引脚冲突 ' + p.ref + '.' + q.p + ' ' + q.n + ' vs ' + occ.get(k) + ' @' + NM(q.c, q.r)); occ.set(k, q.n); }
}
const pinCells = new Map(); parts.forEach(p => p.pins.forEach(q => { const k = K(q.c, q.r); if (pinCells.has(k)) errs.push('两只脚插同一个孔 ' + NM(q.c, q.r)); pinCells.set(k, p.ref); }));
const nets = {};
for (const p of parts) for (const q of p.pins) if (q.n !== 'NC') (nets[q.n] = nets[q.n] || []).push([q.c, q.r]);
Object.entries(nets).forEach(([n, a]) => { if (a.length < 2) errs.push('网络只有一只脚 ' + n); });
function comps(n) {
  const par = new Map(), f = x => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  const cells = new Set(); (edges[n] || []).forEach(e => { cells.add(K(e[0], e[1])); cells.add(K(e[2], e[3])); }); (nets[n] || []).forEach(([c, r]) => cells.add(K(c, r)));
  (jumpers[n] || []).forEach(e => { cells.add(K(e[0], e[1])); cells.add(K(e[2], e[3])); });
  cells.forEach(k => par.set(k, k));
  [...(edges[n] || []), ...(jumpers[n] || [])].forEach(e => par.set(f(K(e[0], e[1])), f(K(e[2], e[3]))));
  return { f, cells };
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function route(n, from, targets) {   // Dijkstra，转弯加罚分，只能走空孔或本网络的孔
  const best = new Map(), Q = [[0, from[0], from[1], -1, null]];
  while (Q.length) {
    Q.sort((a, b) => a[0] - b[0]); const [d, c, r, dir, prev] = Q.shift(), k = K(c, r) + '|' + dir;
    if (best.has(k)) continue; best.set(k, prev);
    if ((c !== from[0] || r !== from[1]) && targets.has(K(c, r))) { const path = [[c, r]]; let p = prev; while (p) { path.push([p[1], p[2]]); p = best.get(K(p[1], p[2]) + '|' + p[3]); } return path.reverse(); }
    DIRS.forEach(([dc, dr], i) => { const nc = c + dc, nr = r + dr; if (nc < 1 || nc > W || nr < 1 || nr > H) return; const o = occ.get(K(nc, nr)); if (o && o !== n) return; if (o === n && !targets.has(K(nc, nr))) return; Q.push([d + 1 + (dir >= 0 && dir !== i ? 0.6 : 0), nc, nr, i, [d, c, r, dir]]); });
  }
  return null;
}
const railNets = [...new Set(RAILS.map(x => x[0]))];
const order = railNets.concat(Object.keys(nets).filter(n => !railNets.includes(n)).sort((a, b) => nets[a].length - nets[b].length));
for (const n of order) {
  for (let guard = 0; guard < 40; guard++) {
    const { f, cells } = comps(n), roots = new Map();
    cells.forEach(k => { const r = f(k); if (!roots.has(r)) roots.set(r, []); roots.get(r).push(k); });
    const live = [...roots.values()];
    if (live.length <= 1) break;
    live.sort((a, b) => b.length - a.length);
    const main = new Set(live[0]), src = live[1].find(k => nets[n].some(([c, r]) => K(c, r) === k)) || live[1][0];
    const [sc, sr] = src.split(',').map(Number), path = route(n, [sc, sr], main);
    if (path) { for (let i = 1; i < path.length; i++) { addEdge(n, path[i - 1], path[i]); occ.set(K(...path[i]), n); } continue; }
    const near = (set) => { const out = []; set.forEach(k => { const [c, r] = k.split(',').map(Number); DIRS.forEach(([dc, dr]) => { const nc = c + dc, nr = r + dr; if (nc >= 1 && nc <= W && nr >= 1 && nr <= H && !occ.has(K(nc, nr)) && !blocked.has(K(nc, nr))) out.push([nc, nr, c, r]); }); }); return out; };
    const A = near(new Set(live[1])), B = near(main); let bestPair = null;
    for (const a of A) for (const b of B) { if (a[0] === b[0] && a[1] === b[1]) continue; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!bestPair || d < bestPair[0]) bestPair = [d, a, b]; }
    if (!bestPair) { errs.push('无法连接 ' + n); break; }
    const [, a, b] = bestPair; occ.set(K(a[0], a[1]), n); occ.set(K(b[0], b[1]), n);
    addEdge(n, [a[2], a[3]], [a[0], a[1]]); addEdge(n, [b[2], b[3]], [b[0], b[1]]);
    (jumpers[n] = jumpers[n] || []).push([a[0], a[1], b[0], b[1]]);
  }
}
// 最终独立复查：每个网络连通；任何一个孔只属于一个网络；不同网络的走线不共孔
for (const n of Object.keys(nets)) { const { f } = comps(n); const s = new Set(nets[n].map(([c, r]) => f(K(c, r)))); if (s.size > 1) errs.push('未连通 ' + n); }
const cellNet = new Map();
const claim = (k, n) => { if (cellNet.has(k) && cellNet.get(k) !== n) errs.push('短路 ' + n + '/' + cellNet.get(k) + ' @' + k); cellNet.set(k, n); };
parts.forEach(p => p.pins.forEach(q => claim(K(q.c, q.r), q.n === 'NC' ? '#NC' : q.n)));
Object.entries(edges).forEach(([n, es]) => es.forEach(e => { claim(K(e[0], e[1]), n); claim(K(e[2], e[3]), n); if (Math.abs(e[0] - e[2]) + Math.abs(e[1] - e[3]) !== 1) errs.push('走线不是相邻孔 ' + n); }));
Object.entries(jumpers).forEach(([n, js]) => js.forEach(e => { claim(K(e[0], e[1]), n); claim(K(e[2], e[3]), n); }));
const jn = Object.values(jumpers).reduce((s, a) => s + a.length, 0);
parts.pop();
const out = { W, H, rows: ROWS, rails: RAILS, zones: ZONES, parts: parts.map(p => { const q = Object.assign({}, p); delete q.rects; return q; }), edges, jumpers, nets: Object.keys(nets), errs };
fs.writeFileSync(__dirname + '/layout.json', JSON.stringify(out));
console.log('errors:', errs.length ? '\n  ' + errs.join('\n  ') : 'none');
console.log('min gap:', (minGap[0] * 2.54).toFixed(2), 'mm', minGap[1]);
console.log('jumpers:', jn, JSON.stringify(Object.fromEntries(Object.entries(jumpers).map(([n, a]) => [n, a.map(e => NM(e[0], e[1]) + '-' + NM(e[2], e[3]))]))));
console.log('parts:', parts.length, 'nets:', Object.keys(nets).length);
if (process.argv[2] === 'netlist') for (const n of Object.keys(nets)) console.log(n.padEnd(6), parts.flatMap(p => p.pins.filter(q => q.n === n).map(q => p.ref + '.' + q.p)).join(' '));
