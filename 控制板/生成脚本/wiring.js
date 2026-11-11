(function () {
  const L = window.LAYOUT, P = 24, M = 36, NS = 'http://www.w3.org/2000/svg';
  const ROW = L.rows, NM = (c, r) => ROW[r - 1] + c, K = (c, r) => c + ',' + r;
  const NET = {
    VBAT: ['电池正极 7.4 V', '#FF4D3D', '电池经过开关、保险丝后进板'], GND: ['地', '#9AA9B4', '所有地连在一起'],
    V5: ['5 V 基准', '#FF9A2E', 'S8050 射极跟随输出，给编码器、运放、设定电位器供电'], ZEN: ['稳压管 5.6 V', '#E8C547', 'R1 给 1N4734A 供电，作为 Q1 的基准'],
    LEDA: ['电源灯', '#F08A8A', 'R20 限流'], ENC: ['编码器 A 相', '#58C4DD', '编码器方波，R3 上拉到 5 V'],
    TRIG: ['触发', '#9AE6B4', '编码器下降沿经 C6 变成负尖脉冲'], Q3B: ['单稳态定时点', '#B794F4', 'R18 × C12 决定脉冲宽度'],
    Q2C: ['Q2 集电极', '#F6AD55', '翻转时通过 C12 把 Q3 关断'], Q2B: ['Q2 基极', '#FBB6CE', ''],
    PULSE: ['定宽脉冲', '#C77DFF', '每个编码器脉冲变成一个约 170 µs 的固定宽度脉冲'], SK1: ['滤波中间点', '#F2F2F2', '二阶低通'],
    SK2: ['滤波输入', '#38B2AC', '接运放 B 同相端'], FB: ['速度反馈', '#4FD1FF', '滤波后的直流电压，和车速成正比'],
    SA: ['V1 分压', '#B7791F', ''], SB: ['V2 分压', '#805AD5', ''], W1: ['V1 设定（RV1）', '#D4A017', '调 0.5 m/s'],
    W2: ['V2 设定（RV2）', '#3182CE', '调 1 m/s'], SEL: ['跳线选中的设定', '#FBB6CE', 'JP1 选 V1 或 V2'],
    SET: ['软启动后的设定', '#A6FF3D', 'R11 × C9 让设定值慢慢升上去'], INV: ['PI 反相输入', '#3B6FE0', ''],
    PIB: ['PI 反馈 1', '#F687B3', 'R13 和 RV3（调比例）'], PIC: ['PI 反馈 2', '#ED64A6', 'RV3 和 C10（积分）'],
    OUT: ['运放输出', '#FFD23F', 'PI 调节器输出，经 R14 推 MOS 管'], GATE: ['MOS 管栅极', '#F6E05E', ''],
    MOTN: ['电机负端', '#FC8181', 'MOS 管漏极，接电机 M−，1N5819 续流'],
  };
  const PART = {
    J1: '电池接口：焊 XH2.54 线（接开关、保险丝之后的电池线），上 + 下 −', C1: '电源滤波，长脚是 +', R20: 'LED 限流', LED1: '电源灯，长脚 A 在上',
    TP1: '测试点 地：焊一根排针，万用表黑表笔夹这里', R1: '稳压管限流（没有 470 可用 510）', D1: '5.6 V 稳压管，色环（K）朝右', Q1: '5 V 射极跟随。平面朝 A 行（板子上边），从正面看左 C、中 B、右 E', C2: '5 V 滤波，长脚 + 在上', TP2: '测试点 5 V',
    J2: '电机接口（2 针排针），上 M+ 下 M−，接编码器板上的 M1、M2', Q5: 'MOS 管：金属散热片朝 A 行（板子上边），印字面朝板子中间；从正面看左 G、中 D、右 S。要装散热片：它是线性调速，正常行驶也会发热。散热片和漏极相通，不能碰到任何别的元件脚或焊点', D4: '续流二极管，色环（K）在上，接电池正极', R15: '栅极下拉', R14: '栅极串联电阻',
    J3: '编码器 4 针排针：自上而下 GND、A、B（板上不连）、VCC，按编码器板上的字对应接', R3: '编码器上拉', TP3: '测试点 编码器 A（万用表 Hz 档测这里）', C6: '触发电容', R17: '触发下拉',
    D2: '触发二极管，色环（K）朝左', Q3: '单稳态 Q3。平面朝左（第 1 列方向），自上而下 E、B、C', R18: '定时电阻（决定脉冲宽度）', R19: 'Q3 集电极电阻（没有 2.2k 可用 2k）', TP4: '测试点 定宽脉冲', R5: '交叉耦合',
    Q2: '单稳态 Q2。平面朝左（第 1 列方向），自上而下 E、B、C', R4: 'Q2 集电极电阻', R6: 'Q2 基极下拉', C12: '定时电容（决定脉冲宽度）', C3: '5 V 去耦，用黄色小独石电容 104',
    U1: 'LM358：先焊 IC 座，缺口朝左；A 组做 PI，B 组做滤波', R12: 'PI 输入电阻', R13: 'PI 比例电阻', R21: '运放 B 输出下拉，让滤波输出更干净', RV3: '调比例（PI 的 P）。3296W 三只脚直列，插 P3、P4、P5，中间是滑动端。如果实物中间脚是错开的，中间脚改插备用孔 Q4', C10: 'PI 积分电容', TP7: '测试点 运放输出',
    TP5: '测试点 速度反馈', C8: '低通滤波', R8: '低通滤波', C7: '低通滤波', R7: '低通滤波输入', C9: '软启动电容', TP6: '测试点 设定值', R11: '软启动电阻',
    JP1: '速度选择跳线：跳线帽插上面两针 = V2，插下面两针 = V1', R9: 'V1 分压', RV1: '调 V1（0.5 m/s）。三只脚直列，中间是滑动端。如果实物中间脚是错开的，中间脚改插右边的备用孔 2b', R10: 'V2 分压', RV2: '调 V2（1 m/s）。三只脚直列，中间是滑动端。如果实物中间脚是错开的，中间脚改插右边的备用孔 2b',
  };
  const COLOR = { R: '#C9B38A', C: '#3D74D9', CE: '#1E2A44', D: '#2A2A2A', LED: 'rgba(255,60,60,.75)', TO92: '#2B2B2B', TO220: '#2B2B2B', DIP8: '#222', HDR: '#111', POT: '#2F6FD6', TP: '#E6C34A', PAD2: '#444' };
  const svg = document.getElementById('board'), stage = document.getElementById('stage');
  let side = 'top', zoom = 1, sel = null;   // sel: {type:'net'|'part', id}

  // ---------- 预处理 ----------
  const railCells = new Set();
  L.rails.forEach(([n, c1, r1, c2, r2]) => { for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) railCells.add(n + '|' + K(c, r)); });
  const isRail = (n, e) => L.rails.some(([rn, c1, r1, c2, r2]) => rn === n && ((r1 === r2 && e[1] === r1 && e[3] === r1 && Math.min(e[0], e[2]) >= Math.min(c1, c2) && Math.max(e[0], e[2]) <= Math.max(c1, c2)) || (c1 === c2 && e[0] === c1 && e[2] === c1 && Math.min(e[1], e[3]) >= Math.min(r1, r2) && Math.max(e[1], e[3]) <= Math.max(r1, r2))));
  const pinAt = new Map(), netAt = new Map();
  L.parts.forEach(p => p.pins.forEach(q => { pinAt.set(K(q.c, q.r), { p, q }); if (q.n !== 'NC') netAt.set(K(q.c, q.r), q.n); }));
  Object.entries(L.edges).forEach(([n, es]) => es.forEach(e => { netAt.set(K(e[0], e[1]), n); netAt.set(K(e[2], e[3]), n); }));
  Object.entries(L.jumpers).forEach(([n, js]) => js.forEach(e => { netAt.set(K(e[0], e[1]), n); netAt.set(K(e[2], e[3]), n); }));
  function runs(n) {   // 合并成直线段（不含母线）
    const es = (L.edges[n] || []).filter(e => !isRail(n, e)), H = {}, V = {}, out = [];
    es.forEach(e => { if (e[1] === e[3]) (H[e[1]] = H[e[1]] || []).push([Math.min(e[0], e[2]), Math.max(e[0], e[2])]); else (V[e[0]] = V[e[0]] || []).push([Math.min(e[1], e[3]), Math.max(e[1], e[3])]); });
    const merge = (map, horiz) => Object.entries(map).forEach(([k, iv]) => { iv.sort((a, b) => a[0] - b[0]); let cur = null; iv.forEach(([a, b]) => { if (cur && a <= cur[1]) cur[1] = Math.max(cur[1], b); else { if (cur) out.push(seg(cur)); cur = [a, b]; } }); if (cur) out.push(seg(cur)); function seg([a, b]) { const k2 = +k; return horiz ? [a, k2, b, k2] : [k2, a, k2, b]; } });
    merge(H, true); merge(V, false);
    return out.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  const NETORDER = ['VBAT', 'GND', 'V5', 'ZEN', 'LEDA', 'MOTN', 'GATE', 'ENC', 'TRIG', 'Q3B', 'Q2C', 'Q2B', 'PULSE', 'SK1', 'SK2', 'FB', 'SA', 'SB', 'W1', 'W2', 'SEL', 'SET', 'INV', 'PIB', 'PIC', 'OUT'].filter(n => L.nets.includes(n));
  const refSort = (a, b) => { const m = s => s.match(/^([A-Z]+)(\d+)/); const x = m(a.ref), y = m(b.ref); return x[1] === y[1] ? x[2] - y[2] : x[1] < y[1] ? -1 : 1; };
  const PARTS = [...L.parts].sort(refSort);

  // ---------- 画板 ----------
  const X = c => side === 'bottom' ? M + (L.W - c) * P : M + (c - 1) * P, Y = r => M + (r - 1) * P;
  const el = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; };
  const txt = (x, y, s, a, parent) => { const t = el('text', Object.assign({ x, y, 'font-size': 10, fill: '#F3EEE8', 'font-family': 'JetBrains Mono, monospace', 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'paint-order': 'stroke', stroke: '#0B0A0C', 'stroke-width': 3 }, a), parent); t.textContent = s; return t; };
  const lit = n => !sel || (sel.type === 'net' && sel.id === n) || (sel.type === 'part' && L.parts.find(p => p.ref === sel.id).pins.some(q => q.n === n));
  const litPart = p => !sel || (sel.type === 'part' && sel.id === p.ref) || (sel.type === 'net' && p.pins.some(q => q.n === sel.id));
  function draw() {
    const w = M * 2 + (L.W - 1) * P, h = M * 2 + (L.H - 1) * P;
    svg.innerHTML = ''; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w * zoom); svg.setAttribute('height', h * zoom);
    el('rect', { x: M - P * 0.8, y: M - P * 0.8, width: (L.W - 1) * P + P * 1.6, height: (L.H - 1) * P + P * 1.6, rx: 6, fill: '#16201A', stroke: '#2C3A30', 'stroke-width': 2 });
    for (let c = 1; c <= L.W; c++) { txt(X(c), M - P * 1.15, c, { fill: '#A39A94', 'font-size': 9 }); txt(X(c), M + (L.H - 1) * P + P * 1.15, c, { fill: '#A39A94', 'font-size': 9 }); }
    for (let r = 1; r <= L.H; r++) { txt(M - P * 1.15, Y(r), ROW[r - 1], { fill: '#A39A94', 'font-size': 9 }); txt(M + (L.W - 1) * P + P * 1.15, Y(r), ROW[r - 1], { fill: '#A39A94', 'font-size': 9 }); }
    const holes = el('g', {});
    for (let c = 1; c <= L.W; c++) for (let r = 1; r <= L.H; r++) { el('circle', { cx: X(c), cy: Y(r), r: 6, fill: 'none', stroke: '#5E4E33', 'stroke-width': 2, opacity: .55 }, holes); el('circle', { cx: X(c), cy: Y(r), r: 2.2, fill: '#050505' }, holes); }
    const showTraces = side !== 'top', tr = el('g', { opacity: side === 'xray' ? .45 : 1 });
    if (showTraces || side === 'top') {
      Object.entries(L.edges).forEach(([n, es]) => { if (!NET[n]) return; const on = lit(n); es.forEach(e => { el('line', { x1: X(e[0]), y1: Y(e[1]), x2: X(e[2]), y2: Y(e[3]), stroke: NET[n][1], 'stroke-width': side === 'top' ? 3 : 9, 'stroke-linecap': 'round', opacity: side === 'top' ? (on && sel ? .55 : .12) : (on ? 1 : .12), 'data-net': n, class: 'hit' }, tr); }); });
    }
    // 元件
    const pg = el('g', {});
    PARTS.forEach(p => drawPart(p, pg));
    (L.zones || []).forEach(z => { const xa = X(z.x0), xb = X(z.x1); el('rect', { x: Math.min(xa, xb), y: Y(z.y0), width: Math.abs(xb - xa), height: Y(z.y1) - Y(z.y0), fill: 'rgba(154,169,180,.10)', stroke: '#9AA9B4', 'stroke-width': 1.2, 'stroke-dasharray': '5 4', 'pointer-events': 'none' }); if (side !== 'bottom') txt((xa + xb) / 2, Y(z.y0) + 12, z.name + '（留空）', { fill: '#9AA9B4', 'font-size': 9 }); });
    // 跳线（顶面）
    Object.entries(L.jumpers).forEach(([n, js]) => js.forEach(e => {
      const x1 = X(e[0]), y1 = Y(e[1]), x2 = X(e[2]), y2 = Y(e[3]), mx = (x1 + x2) / 2 + (y2 - y1) * .18, my = (y1 + y2) / 2 - (x2 - x1) * .18, on = lit(n);
      const d = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
      if (side === 'bottom') { el('path', { d, fill: 'none', stroke: NET[n][1], 'stroke-width': 2, 'stroke-dasharray': '4 4', opacity: on ? .7 : .15 }); }
      else { el('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 8, opacity: on ? .8 : .2 }); el('path', { d, fill: 'none', stroke: NET[n][1], 'stroke-width': 5, opacity: on ? 1 : .2, 'data-net': n, class: 'hit' }); }
      [[x1, y1], [x2, y2]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 5, fill: NET[n][1], stroke: '#000', 'stroke-width': 1.5, opacity: on ? 1 : .25, 'data-net': n, class: 'hit' }));
      if (side !== 'bottom') txt(mx, my - 8, '跳线', { fill: NET[n][1], opacity: on ? 1 : .3 });
    }));
  }
  function drawPart(p, g) {
    const on = litPart(p), op = side === 'bottom' ? (on ? .45 : .1) : (on ? 1 : .18), gg = el('g', { opacity: op, 'data-part': p.ref, class: 'hit', style: 'cursor:pointer' }, g);
    const xs = p.body.map(([c]) => X(c)), ys = p.body.map(([, r]) => Y(r)), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const pin = n => p.pins.find(q => q.p === n), dashed = side === 'bottom' ? { 'stroke-dasharray': '3 3', fill: 'none' } : {};
    const fill = (p.ref === 'C3') ? '#E2B93B' : COLOR[p.kind];
    const st = Object.assign({ stroke: '#F3EEE8', 'stroke-width': 1.2 }, dashed);
    if (p.kind === 'R' || p.kind === 'C' || p.kind === 'D') {
      const a = p.pins[0], b = p.pins[1], ax = X(a.c), ay = Y(a.r), bx = X(b.c), by = Y(b.r), horiz = ay === by, t = p.kind === 'C' ? 12 : 10;
      el('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: '#B8B8B8', 'stroke-width': 2 }, gg);
      const len = Math.hypot(bx - ax, by - ay) - (p.kind === 'C' ? 6 : 14);
      el('rect', Object.assign({ x: (ax + bx) / 2 - (horiz ? len / 2 : t / 2), y: (ay + by) / 2 - (horiz ? t / 2 : len / 2), width: horiz ? len : t, height: horiz ? t : len, rx: 4, fill }, st), gg);
      if (p.kind === 'D' && side !== 'bottom') { const k = pin('K'), f = .78, kx = ax + (X(k.c) - ax) * f + (X(k.c) === ax ? 0 : 0), bxk = X(k.c), byk = Y(k.r), oth = p.pins.find(q => q.p === 'A'), px = X(oth.c) + (bxk - X(oth.c)) * .74, py = Y(oth.r) + (byk - Y(oth.r)) * .74; el('rect', { x: px - (horiz ? 2 : t / 2), y: py - (horiz ? t / 2 : 2), width: horiz ? 4 : t, height: horiz ? t : 4, fill: '#DDD' }, gg); }
    } else if (p.kind === 'CE') {
      const r = Math.max(x1 - x0, y1 - y0) / 2 + P * .35; el('circle', Object.assign({ cx, cy, r, fill }, st), gg);
      const pl = pin('+'); if (side !== 'bottom') txt(X(pl.c) + (X(pl.c) === cx ? 0 : 0) + 9, Y(pl.r) - 7, '+', { fill: '#FF9A2E', 'font-size': 12 }, gg);
    } else if (p.kind === 'LED') { el('circle', Object.assign({ cx, cy, r: P * .62, fill }, st), gg); }
    else if (p.kind === 'TO92' || p.kind === 'TO220') {
      const e = p.kind === 'TO92' ? pin('E') : p.pins[0], c2 = p.kind === 'TO92' ? pin('C') : p.pins[2], vx = X(c2.c) - X(e.c), vy = Y(c2.r) - Y(e.r), len = Math.hypot(vx, vy), ux = vx / len, uy = vy / len, nx = -uy, ny = ux, b = p.pins[1], bx = X(b.c), by = Y(b.r);
      if (p.kind === 'TO92') { const R = P * 1.15, a0 = Math.atan2(uy, ux); const d = `M${bx + ux * R},${by + uy * R} A${R},${R} 0 0 ${side === 'bottom' ? 1 : 0} ${bx - ux * R},${by - uy * R} Z`; el('path', Object.assign({ d: side === 'bottom' ? d : `M${bx + ux * R},${by + uy * R} A${R},${R} 0 0 0 ${bx - ux * R},${by - uy * R} Z`, fill, transform: '' }, st), gg); el('line', { x1: bx + ux * R, y1: by + uy * R, x2: bx - ux * R, y2: by - uy * R, stroke: '#FF9A2E', 'stroke-width': 2.5 }, gg); }
      else { const hw = P * 1.45, f = P * .5, bk = P * .7; el('rect', Object.assign({ x: Math.min(bx - ux * hw - nx * bk, bx + ux * hw + nx * f), y: Math.min(by - uy * hw - ny * bk, by + uy * hw + ny * f), width: Math.abs(ux * hw * 2) + Math.abs(nx * (f + bk)), height: Math.abs(uy * hw * 2) + Math.abs(ny * (f + bk)), rx: 2, fill }, st), gg); el('line', { x1: bx - ux * hw - nx * bk, y1: by - uy * hw - ny * bk, x2: bx + ux * hw - nx * bk, y2: by + uy * hw - ny * bk, stroke: '#9AA9B4', 'stroke-width': 4 }, gg); }
    } else if (p.kind === 'DIP8') {
      el('rect', Object.assign({ x: x0 - P * .45, y: y0 + P * .3, width: x1 - x0 + P * .9, height: y1 - y0 - P * .6, rx: 3, fill }, st), gg);
      const nx = side === 'bottom' ? x1 + P * .45 : x0 - P * .45; if (side !== 'bottom') el('path', { d: `M${nx},${cy - 6} A6,6 0 0 1 ${nx},${cy + 6}`, fill: '#0B0A0C', stroke: '#F3EEE8' }, gg);
      p.pins.forEach(q => { if (side !== 'bottom') txt(X(q.c), Y(q.r) + (q.r === Math.min(...p.pins.map(z => z.r)) ? 13 : -13), q.p, { 'font-size': 8, fill: '#A39A94' }, gg); });
    } else if (p.kind === 'POT') { el('rect', Object.assign({ x: x0 - P * .45, y: y0 - P * .45, width: x1 - x0 + P * .9, height: y1 - y0 + P * .9, rx: 3, fill }, st), gg); if (side !== 'bottom') txt(cx, cy, '↻', { 'font-size': 14 }, gg); }
    else if (p.kind === 'HDR') { p.pins.forEach(q => { el('rect', Object.assign({ x: X(q.c) - P * .48, y: Y(q.r) - P * .48, width: P * .96, height: P * .96, fill }, st), gg); if (side !== 'bottom') txt(X(q.c) + (p.pins[0].r === p.pins[p.pins.length - 1].r ? 0 : -P * 1.05), Y(q.r) + (p.pins[0].r === p.pins[p.pins.length - 1].r ? -P * .9 : 0), q.p, { 'font-size': 8, fill: '#FFD23F', 'text-anchor': p.pins[0].r === p.pins[p.pins.length - 1].r ? 'middle' : 'end' }, gg); }); }
    else if (p.kind === 'PAD2') { p.pins.forEach(q => { el('circle', { cx: X(q.c), cy: Y(q.r), r: 8, fill: 'none', stroke: '#FF4D3D', 'stroke-width': 2 }, gg); if (side !== 'bottom') txt(X(q.c) - 14, Y(q.r), q.p, { fill: q.p === '+' ? '#FF4D3D' : '#9AA9B4', 'font-size': 12 }, gg); }); }
    else if (p.kind === 'TP') { const q = p.pins[0]; el('circle', { cx: X(q.c), cy: Y(q.r), r: 7, fill: 'none', stroke: fill, 'stroke-width': 2 }, gg); }
    // 引脚
    p.pins.forEach(q => { const col = q.n === 'NC' ? '#555' : NET[q.n][1]; el('circle', { cx: X(q.c), cy: Y(q.r), r: side === 'bottom' ? 6 : 4, fill: q.p === '2b' && side !== 'bottom' ? 'none' : col, 'stroke-dasharray': q.p === '2b' ? '2 2' : 'none', stroke: q.p === '2b' && side !== 'bottom' ? col : '#000', 'stroke-width': q.p === '2b' ? 1.5 : 1, 'data-net': q.n, class: 'hit' }, gg); });
    // 标签
    const lx = p.kind === 'TP' ? X(p.pins[0].c) : cx, ly = p.kind === 'TP' ? Y(p.pins[0].r) - 13 : (p.kind === 'R' || p.kind === 'D' || p.kind === 'C') && p.pins[0].r === p.pins[1].r ? cy - 13 : cy;
    const lbl = p.kind === 'TP' ? p.val : p.ref, lx2 = (p.kind === 'R' || p.kind === 'D' || p.kind === 'C') && p.pins[0].c === p.pins[1].c ? cx + 15 : lx;
    txt(lx2, ly, lbl, { 'font-size': p.kind === 'TP' ? 9 : 10, fill: p.kind === 'TP' ? '#E6C34A' : '#FFFFFF', 'font-weight': 600, 'text-anchor': lx2 !== lx ? 'start' : 'middle' }, gg);
    if (side !== 'bottom' && ['R', 'C', 'CE', 'D', 'POT'].includes(p.kind)) txt(lx2, ly + 11, p.val.replace(' 16V', ''), { 'font-size': 8, fill: '#A39A94', 'text-anchor': lx2 !== lx ? 'start' : 'middle' }, gg);
  }

  // ---------- 交互 ----------
  const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.appendChild(tip);
  function cellFromEvent(ev) { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); let c = Math.round((p.x - M) / P) + 1; if (side === 'bottom') c = L.W + 1 - c; const r = Math.round((p.y - M) / P) + 1; return c >= 1 && c <= L.W && r >= 1 && r <= L.H ? [c, r] : null; }
  svg.addEventListener('mousemove', ev => { const cr = cellFromEvent(ev); if (!cr) { tip.hidden = true; return; } const k = K(...cr), pa = pinAt.get(k), n = netAt.get(k); tip.innerHTML = `<b>${NM(...cr)}</b>` + (pa ? ` · ${pa.p.ref}.${pa.q.p}` : '') + (n && NET[n] ? `<br>${NET[n][0]}` : '<br><span style="color:#A39A94">空孔</span>'); tip.style.left = ev.clientX + 14 + 'px'; tip.style.top = ev.clientY + 14 + 'px'; tip.hidden = false; });
  svg.addEventListener('mouseleave', () => { tip.hidden = true; });
  svg.addEventListener('click', ev => { const t = ev.target.closest('[data-part],[data-net]'); if (!t) { select(null); return; } const pr = ev.target.closest('[data-part]'); if (ev.target.dataset.net && ev.target.dataset.net !== 'NC' && !(pr && ev.target.tagName === 'rect')) select({ type: 'net', id: ev.target.dataset.net }); else if (pr) select({ type: 'part', id: pr.dataset.part }); });
  function select(s) { if (s && sel && s.type === sel.type && s.id === sel.id) s = null; sel = s; draw(); card(); list(); }
  function card() {
    const c = document.getElementById('card');
    if (!sel) { c.innerHTML = '<span class="k">SELECT</span><h3>点一下看详情</h3><p class="muted">点板上的元件、焊盘，或者下面列表里的条目。再点一次取消高亮。</p>'; return; }
    if (sel.type === 'part') { const p = L.parts.find(x => x.ref === sel.id); c.innerHTML = `<span class="k">PART</span><h3>${p.ref} · ${p.val}</h3><p class="muted">${PART[p.ref] || ''}</p><p class="mono" style="font-size:12px;margin-top:6px">${p.pins.map(q => `${q.p} → ${NM(q.c, q.r)} ${q.n === 'NC' ? '不接' : NET[q.n][0]}`).join('<br>')}</p>`; return; }
    const n = sel.id, pins = []; L.parts.forEach(p => p.pins.forEach(q => { if (q.n === n) pins.push(`${p.ref}.${q.p}(${NM(q.c, q.r)})`); }));
    c.innerHTML = `<span class="k">NET</span><h3><span class="dot" style="display:inline-block;background:${NET[n][1]};margin-right:6px"></span>${NET[n][0]}</h3><p class="muted">${NET[n][2] || ''}</p><p class="mono" style="font-size:12px;margin-top:6px">${pins.join('、')}</p>`;
  }
  let tab = 'parts';
  function list() {
    const box = document.getElementById('list');
    if (tab === 'parts') box.innerHTML = PARTS.map(p => `<button type="button" class="item" data-part="${p.ref}" aria-pressed="${!!(sel && sel.type === 'part' && sel.id === p.ref)}"><span class="dot" style="background:${p.ref === 'C3' ? '#E2B93B' : COLOR[p.kind]};border-radius:2px"></span><span>${p.ref} <span class="muted">${p.val}</span></span><small>${NM(p.pins[0].c, p.pins[0].r)}</small></button>`).join('');
    else box.innerHTML = NETORDER.map(n => `<button type="button" class="item" data-net="${n}" aria-pressed="${!!(sel && sel.type === 'net' && sel.id === n)}"><span class="dot" style="background:${NET[n][1]}"></span><span>${NET[n][0]}</span><small>${L.parts.reduce((s, p) => s + p.pins.filter(q => q.n === n).length, 0)} 脚</small></button>`).join('');
  }
  document.getElementById('list').addEventListener('click', ev => { const b = ev.target.closest('.item'); if (!b) return; select(b.dataset.part ? { type: 'part', id: b.dataset.part } : { type: 'net', id: b.dataset.net }); });
  document.querySelectorAll('[role=tab]').forEach(b => b.addEventListener('click', () => { tab = b.id === 'tab-parts' ? 'parts' : 'nets'; document.querySelectorAll('[role=tab]').forEach(x => x.setAttribute('aria-selected', String(x === b))); list(); }));
  const notes = { top: '正面：元件、顶面跳线。底面走线只在选中网络时淡淡显示。', bottom: '反面：已左右镜像，列号从右往左。照这个焊底面连线。', xray: '透视：从正面看，底面走线半透明叠在下面。' };
  document.querySelectorAll('[data-side]').forEach(b => b.addEventListener('click', () => { side = b.dataset.side; document.querySelectorAll('[data-side]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); document.getElementById('side-note').textContent = notes[side]; draw(); }));
  document.getElementById('zoom-in').addEventListener('click', () => { zoom = Math.min(2.4, zoom + .2); draw(); });
  document.getElementById('zoom-out').addEventListener('click', () => { zoom = Math.max(.6, zoom - .2); draw(); });
  document.getElementById('side-note').textContent = notes.top;

  // ---------- 清单、步骤、表格 ----------
  const jn = Object.values(L.jumpers).reduce((s, a) => s + a.length, 0), allRuns = NETORDER.reduce((s, n) => s + runs(n).length, 0);
  document.getElementById('chips').innerHTML = [[L.parts.filter(p => p.kind !== 'TP').length, '个元件'], [L.parts.filter(p => p.kind === 'TP').length, '个测试点'], [allRuns, '段底面连线'], [jn, '根顶面跳线'], [NETORDER.length, '个网络']].map(([b, s]) => `<div class="chip"><b>${b}</b><span>${s}</span></div>`).join('');
  const railTxt = L.rails.map(([n, c1, r1, c2, r2]) => `${NET[n][0]}：${NM(c1, r1)} → ${NM(c2, r2)}`).join('；');
  const steps = [
    ['认方向、标 A1', '正面朝上、长边横放，在左上角孔旁边用记号笔写 A1。整块 7×9 cm 板的 30×24 个孔全部用到。'],
    ['先焊母线', '底面用镀锡线（或剪下的电阻脚）沿整排焊好：' + railTxt + '。'],
    ['从矮到高装元件', '电阻、二极管 → IC 座、排针、测试针 → 瓷片/薄膜电容 → 三极管、电位器 → 电解电容、MOS 管。注意方向：二极管色环、电解电容长脚、三极管平面朝向、IC 座缺口，点元件看说明。'],
    ['焊底面连线', '照反面图和下面的接线清单，一个网络一个网络地焊，焊完打勾。标"拉锡"的是相邻两孔用焊锡连，标"铺线"的用裸铜线。不同颜色的线不能碰到一起。'],
    ['飞顶面跳线', `正面用带皮导线连 ${jn} 根跳线：` + Object.entries(L.jumpers).map(([n, js]) => js.map(e => `${NET[n][0]} ${NM(e[0], e[1])} ↔ ${NM(e[2], e[3])}`).join('；')).join('；') + '。'],
    ['不插 LM358 先通电', '接电池，量 TP2 对 TP1 应该是 4.5–5.1 V，电源灯亮，Q1 不烫。有问题先断电查。'],
    ['插 LM358、接编码器和电机', '断电插上 LM358（缺口朝左），接 J3 编码器、J2 电机，跳线帽插到 V1。按下表逐个测试点核对，再调 RV3 和 RV1/RV2。'],
  ];
  document.getElementById('steps').innerHTML = steps.map(([b, p]) => `<li><b>${b}</b><p>${p}</p></li>`).join('');
  let done = {}; try { done = JSON.parse(localStorage.getItem('wiring-done-v1') || '{}'); } catch (e) { }
  const nets = document.getElementById('nets');
  nets.innerHTML = NETORDER.map(n => {
    const rs = runs(n), js = L.jumpers[n] || [], pins = []; L.parts.forEach(p => p.pins.forEach(q => { if (q.n === n) pins.push(p.ref + '.' + q.p); }));
    if (!rs.length && !js.length && !L.rails.some(x => x[0] === n)) return '';
    const items = rs.map(e => { const id = n + ':' + e.join(','), d = done[id]; const lenH = Math.abs(e[2] - e[0]) + Math.abs(e[3] - e[1]); return `<label class="${d ? 'done' : ''}"><input type="checkbox" data-id="${id}" ${d ? 'checked' : ''}><span><span class="seg-tag">${lenH === 1 ? '拉锡' : '铺线'}</span>${NM(e[0], e[1])} → ${NM(e[2], e[3])}（${e[1] === e[3] ? '横' : '竖'} ${lenH} 格）</span></label>`; })
      .concat(js.map(e => { const id = n + ':J' + e.join(','), d = done[id]; return `<label class="${d ? 'done' : ''}"><input type="checkbox" data-id="${id}" ${d ? 'checked' : ''}><span><span class="seg-tag">跳线</span>${NM(e[0], e[1])} ↔ ${NM(e[2], e[3])}（正面带皮线）</span></label>`; }));
    const rail = L.rails.filter(x => x[0] === n).map(x => `${NM(x[1], x[2])}→${NM(x[3], x[4])}`).join('、');
    return `<div class="net" data-net="${n}"><header><span class="dot" style="background:${NET[n][1]}"></span><h3>${NET[n][0]}</h3></header><p class="who">${rail ? '母线 ' + rail + '；' : ''}连到 ${pins.join('、')}</p>${items.join('')}</div>`;
  }).join('');
  nets.addEventListener('change', ev => { const i = ev.target; if (!i.dataset.id) return; done[i.dataset.id] = i.checked; i.closest('label').classList.toggle('done', i.checked); try { localStorage.setItem('wiring-done-v1', JSON.stringify(done)); } catch (e) { } });
  nets.addEventListener('click', ev => { const h = ev.target.closest('.net header'); if (h) { select({ type: 'net', id: h.parentElement.dataset.net }); document.getElementById('h-board').scrollIntoView({ behavior: 'smooth' }); } });
  const TPV = { GND: '0 V，作参考', V5: '4.5–5.1 V（不插运放时也应如此）', ENC: '轮子转动时 0/5 V 方波，万用表 Hz 档读频率（标定就看它）', PUL: '示波器：每个编码器脉冲对应一个正脉冲，宽度约 165 µs（初始参考，以实测为准）', FB: '随车速变化。约 0.55 V（0.5 m/s）、1.1 V（1 m/s）只是初始参考，以实测为准', SET: '稳定后应等于 FB', OUT: '正常行驶约 1.8–2.6 V（初始参考）。LM358 最高只能输出到约 5 V 基准减 1.5 V；顶在最高不动时，要再量 Q5 的 D–S 压降和电机两端电压才能判断原因' };
  document.getElementById('tps').innerHTML = '<caption style="text-align:left;padding:0 0 8px"><h3>测试点（黑表笔接 TP1）</h3></caption><tr><th>测试点</th><th>孔</th><th>正常值</th></tr>' + PARTS.filter(p => p.kind === 'TP').map(p => `<tr><td>${p.ref} ${p.val}</td><td class="mono">${NM(p.pins[0].c, p.pins[0].r)}</td><td>${TPV[p.val] || ''}</td></tr>`).join('');
  document.getElementById('bom').innerHTML = '<caption style="text-align:left;padding:0 0 8px"><h3>板上元件：每只脚插哪个孔</h3></caption><tr><th>位号</th><th>型号 / 值</th><th>脚 → 孔</th><th>说明</th></tr>' + PARTS.filter(p => p.kind !== 'TP').map(p => `<tr><td class="mono">${p.ref}</td><td>${p.val}</td><td class="mono" style="white-space:normal">${p.pins.map(q => (/^[12]$/.test(q.p) && p.pins.length === 2 ? '' : q.p + ' ') + NM(q.c, q.r)).join('、')}</td><td class="muted">${PART[p.ref] || ''}</td></tr>`).join('');
  document.getElementById('foot').textContent = `布局由脚本生成并自动校验：所有网络连通，没有两个网络共用一个孔。共 ${L.parts.length} 个位号。元件值按这次买到的器件选；单稳态脉宽 ≈ 0.76 × R18 × C12，若编码器频率高于 2.5 kHz，把 C12 换成 10 nF。元件之间按实物尺寸查过碰撞。`;
  ['top', 'bottom'].forEach(sd => { const box = document.getElementById('print-' + sd); if (!box) return; side = sd; draw(); const c = svg.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('height'); c.setAttribute('width', '100%'); box.appendChild(c); });
  side = 'top'; draw(); card(); list();
})();
