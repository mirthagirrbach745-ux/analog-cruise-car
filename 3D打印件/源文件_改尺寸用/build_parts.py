# -*- coding: utf-8 -*-
# 定速巡航小车 3D 打印件生成脚本（FreeCAD 1.x） · 第 2 版：按实际买到的件修改
# 运行方法一：FreeCADCmd.exe build_parts.py   （输出目录用环境变量 CARPARTS_OUT 指定，默认 ~/carparts_out）
# 运行方法二：打开 FreeCAD → 宏 → 宏... → 选这个文件 → 执行
# 改尺寸：只改下面"可改参数"一段，再运行一次，STL / STEP / DXF 会全部重新生成，
#         并自动把所有零件和买来的件按装车位置摆在一起，做一遍干涉检查（结果写在 report.txt）。
# 建模用车身坐标：x 横向（电机一侧为正）、y 向上、z 向车头，单位 mm；导出时自动转成打印朝向。
import os
import FreeCAD as App
import Part
import MeshPart

V = App.Vector

# ============================ 可改参数 ============================
M3_FREE, M3_TAP = 3.4, 2.7          # M3 穿孔 / M3 螺丝直接拧进去的孔
WHEEL_D, WHEEL_W = 43.0, 19.0       # 驱动轮直径、宽度。电机轴高 = WHEEL_D / 2
CHASSIS_Y = 35.0                    # 底盘底面离地高度（= 买到的定向轮安装高 35 mm）
AXLE_Z = -140.0                     # 后轮轴的位置
N20_W, N20_H = 12.0, 10.0           # N20 截面 12 × 10
N20_FIT_W, N20_FIT_H = 0.3, 0.4     # 隧道比电机宽 0.3、高 0.4（打印时隧道顶是搭桥，会往下垂一点）
N20_X0 = 12.5                       # 模块靠轮子一侧的端面
N20_STOP = 1.2                      # 端面上的限位框厚度：电机从外侧推进去，减速箱端面顶到它就到位
N20_BODY, N20_TUNNEL = 24.0, 23.0   # 电机长（减速箱 9 + 电机 15）、隧道长
ENC_L, ENC_H = 8.0, 22.0            # 编码器小板的外形包络（只用来做干涉检查）：长 8，高、宽各 22
TRIM = dict(x0=12.5, x1=46.0, z0=-160.0, z1=-120.0, t=5.0)   # 微调板，5 mm 厚
PIVOT, SLOT, SLOT_LEN = (40.0, -124.0), (40.0, -156.0), 8.0
PUSH = dict(x0=14.5, x1=30.0, z0=-119.0, z1=-107.0, depth=11.0, sx=22.25)  # 顶丝座，离轮子 3 mm
PUSH_HOLES = [(17.5, -110.0), (27.0, -110.0)]
PLATE_W, PLATE_L, PLATE_T = 110.0, 320.0, 4.0   # 打印底盘 4 mm 厚
NOTCH_X0, NOTCH_X1, NOTCH_L = -13.0, 14.5, 50.0   # 车尾后轮槽口：电机一侧多让 1.5 mm，微调 ±3° 时轮子不擦边
RIB_W, RIB_H = 2.5, 5.0             # 底盘上表面两侧的加强筋
CASTER_X, CASTER_Z = 40.0, 140.0    # 定向轮中心
CASTER_SLOT = (8.0, 16.0)           # 两孔定向轮：孔中心离轮中心 8–16 mm，即孔距 16–32 mm 都能装
CASTER_SHIM = (16.0, 44.0)          # 垫片 宽 × 长
# 洞洞板 7 × 9 cm（30 × 24 孔）：长边沿车身前后，A1 角在车尾、电机一侧，元件面朝上
PB = dict(w=70.0, l=90.0, t=1.6, z=20.0, gap=0.5, ledge_h=6.0, ledge_w=3.5, wall=3.0)
PB_CLIP_X = 22.0                    # 4 个压片的横向位置
CLIP_T, CLIP_W, CLIP_REACH = 2.0, 7.0, 4.0   # 压片厚 2、宽 7，压住板边 4 mm（板边 7 mm 以内没有焊盘）
# 电池盒（2 节 18650 并排，约 77 × 41 × 21）：放在电机对侧、靠后，两根扎带绑在底盘上
BATT = dict(x=-22.0, z=-72.0, w=41.0, l=77.0, h=21.0)
TIE_W, TIE_L, TIE_OFF, TIE_DZ = 2.6, 6.0, 3.5, 22.0
SWITCH = (36.0, -100.0, 6.3)        # MTS-102 拨动开关，M6 螺纹
SWITCH_POCKET = (12.0, 16.0, 1.5)   # 开关处从底面挖薄 1.5 mm，螺纹够拧螺母
WIRE_SLOT = (46.0, -115.0, -108.0, 8.0)   # 电机线、编码器线穿上来的长孔 8 × 15（插头能过）
TRAY = dict(z=108.0, wx=64.0, wz=66.0, rim=12.0, wall=2.0, floor=2.0)
TRAY_HOLES = [(-16.0, 108.0), (16.0, 108.0)]
SPLICE = dict(x=50.0, z=30.0, t=3.0)
SPLICE_HOLES = [(-45.0, -15.0), (45.0, -15.0), (-45.0, 15.0), (45.0, 15.0)]
SPLICE_PEGS = [(-18.0, -22.0), (18.0, -22.0), (-18.0, 22.0), (18.0, 22.0)]
OUT = os.environ.get('CARPARTS_OUT') or os.path.join(os.path.expanduser('~'), 'carparts_out')
# =================================================================

# ---------- 由上面参数推出来的量（不用改） ----------
TOP = CHASSIS_Y + PLATE_T                                   # 底盘上表面
PB_Y = TOP + PB['ledge_h']                                  # 洞洞板底面
PB_YT = PB_Y + PB['t']                                      # 洞洞板顶面 = 托架墙顶
PX, PZ = PB['w'] / 2 + PB['gap'], PB['l'] / 2 + PB['gap']   # 托架槽的半宽、半长
OX, OZ = PX + PB['wall'], PZ + PB['wall']                   # 托架外形
IX, IZ = PX - PB['ledge_w'], PZ - PB['ledge_w']             # 托边内口
PB_MOUNT = [(sx * (PX - 0.25), PB['z'] + sz * (PZ - 0.25)) for sz in (-1, 1) for sx in (-1, 1)]
PB_CLIPS = [(sx * PB_CLIP_X, PB['z'] + sz * (PZ + 2.0), -sz) for sz in (-1, 1) for sx in (-1, 1)]
XS = N20_X0 + N20_STOP                                      # 减速箱端面
X1 = XS + N20_TUNNEL                                        # 隧道外端
AY = WHEEL_D / 2                                            # 电机轴高
PUSH_Y = CHASSIS_Y - TRIM['t'] + 1.6                        # 顶丝高度：顶在微调板前沿偏下，锁紧螺母不碰底盘


# 车身坐标 → FreeCAD 坐标：X = z（向车头），Y = x（横向），Z = y（向上）
def cbox(x0, x1, y0, y1, z0, z1):
    return Part.makeBox(z1 - z0, x1 - x0, y1 - y0, V(z0, x0, y0))


def cyl_y(d, x, z, y0, y1):   # 竖直孔 / 柱
    return Part.makeCylinder(d / 2, y1 - y0, V(z, x, y0), V(0, 0, 1))


def cyl_z(d, x, y, z0, z1):   # 前后方向
    return Part.makeCylinder(d / 2, z1 - z0, V(z0, x, y), V(1, 0, 0))


def cyl_x(d, y, z, x0, x1):   # 横向（电机轴方向）
    return Part.makeCylinder(d / 2, x1 - x0, V(z, x0, y), V(0, 1, 0))


def slot_y(cx, cz, length, w, y0, y1):   # 竖直长条孔，沿横向，总长 length
    h = length / 2 - w / 2
    s = cbox(cx - h, cx + h, y0, y1, cz - w / 2, cz + w / 2)
    return s.fuse([cyl_y(w, cx - h, cz, y0, y1), cyl_y(w, cx + h, cz, y0, y1)])


def slot_zdir(cx, za, zb, w, y0, y1):   # 竖直长条孔，沿前后方向，za、zb 是两端圆心
    z0, z1 = min(za, zb), max(za, zb)
    s = cbox(cx - w / 2, cx + w / 2, y0, y1, z0, z1)
    return s.fuse([cyl_y(w, cx, z0, y0, y1), cyl_y(w, cx, z1, y0, y1)])


def fuse_all(base, others):
    return base.fuse(others).removeSplitter()


def cut_all(base, tools):
    for t in tools:
        base = base.cut(t)
    return base.removeSplitter()


def caster_slots(y0, y1, side=None):   # 每个定向轮前后各一条长条孔
    a, b = CASTER_SLOT
    sides = (-1, 1) if side is None else (side,)
    return [slot_zdir(sx * CASTER_X, CASTER_Z + sz * a, CASTER_Z + sz * b, M3_FREE, y0, y1)
            for sx in sides for sz in (-1, 1)]


# ---------- 01 后轮驱动模块：微调板 + N20 电机隧道一体 ----------
def rear_module():
    T = TRIM
    yb, yt = CHASSIS_Y - T['t'], CHASSIS_Y
    tw, th, wall = N20_W + N20_FIT_W, N20_H + N20_FIT_H, 2.4
    cb = AY - th / 2 - wall                      # 隧道外壳底面
    bx = XS + 16.0                               # 压电机的顶丝：顶在电机外壳中部
    body = fuse_all(cbox(T['x0'], T['x1'], yb, yt, T['z0'], T['z1']), [
        cbox(N20_X0, X1, cb, yb + 0.5, AXLE_Z - tw / 2 - wall, AXLE_Z + tw / 2 + wall),
        cbox(bx - 4, bx + 4, cb - 4.5, cb + 0.5, AXLE_Z - 4, AXLE_Z + 4)])
    return cut_all(body, [
        cbox(XS, X1 + 1, AY - th / 2, AY + th / 2, AXLE_Z - tw / 2, AXLE_Z + tw / 2),        # 电机隧道
        cbox(N20_X0 - 1, XS + 0.5, AY - 4, AY + 4, AXLE_Z - 4, AXLE_Z + 4),                # 限位框中间的窗口（让出轴和轴套）
        cyl_y(M3_TAP, bx, AXLE_Z, cb - 5, AY - th / 2 + 0.5),                              # 压电机的 M3 顶丝
        cyl_y(M3_FREE, PIVOT[0], PIVOT[1], yb - 1, yt + 1),                                # 转轴孔
        slot_y(SLOT[0], SLOT[1], SLOT_LEN, M3_FREE, yb - 1, yt + 1),                       # 长条孔
        cbox(X1 - 1, T['x1'] + 1, yb - 1, yb + 3, AXLE_Z - 11.5, AXLE_Z + 11.5)])            # 编码器让位槽


# ---------- 02 微调顶丝座：挂在底盘下面，顶丝从前往后顶微调板 ----------
def push_block():
    P = PUSH
    yt = CHASSIS_Y
    yb = yt - P['depth']
    blk = cbox(P['x0'], P['x1'], yb, yt, P['z0'], P['z1'])
    return cut_all(blk, [cyl_z(M3_TAP, P['sx'], PUSH_Y, P['z0'] - 1, P['z1'] + 1)] +
                   [cyl_y(M3_TAP, x, z, yt - 8, yt + 1) for x, z in PUSH_HOLES])


# ---------- 03 载重托盘 ----------
def load_tray():
    T = TRAY
    ax, az, z = T['wx'] / 2, T['wz'] / 2, T['z']
    yt = TOP + T['floor'] + T['rim']
    outer = cbox(-ax, ax, TOP, yt, z - az, z + az)
    inner = cbox(-ax + T['wall'], ax - T['wall'], TOP + T['floor'], yt + 1, z - az + T['wall'], z + az - T['wall'])
    return cut_all(outer, [inner] + [cyl_y(M3_FREE, x, zz, TOP - 1, TOP + T['floor'] + 1) for x, zz in TRAY_HOLES])


# ---------- 04/05 前轮调平垫片 ----------
def caster_shim(t, side=1):
    y1 = CHASSIS_Y
    y0 = y1 - t
    w, l, cx = CASTER_SHIM[0] / 2, CASTER_SHIM[1] / 2, side * CASTER_X
    s = cbox(cx - w, cx + w, y0, y1, CASTER_Z - l, CASTER_Z + l)
    return cut_all(s, caster_slots(y0 - 1, y1 + 1, side))


# ---------- 底盘上的孔（打印底盘和激光切割 DXF 共用） ----------
def chassis_features():
    circles = [(x, z, M3_FREE) for x, z in PB_MOUNT + PUSH_HOLES + TRAY_HOLES + [PIVOT, SLOT]]
    circles.append(SWITCH)
    a, b = CASTER_SLOT
    slots = [(sx * CASTER_X, CASTER_Z + sz * a, CASTER_Z + sz * b, M3_FREE) for sx in (-1, 1) for sz in (-1, 1)]
    slots.append(WIRE_SLOT)
    h = (TIE_L - TIE_W) / 2
    for x in (BATT['x'] - BATT['w'] / 2 - TIE_OFF, BATT['x'] + BATT['w'] / 2 + TIE_OFF):   # 电池盒扎带孔
        for z in (BATT['z'] - TIE_DZ, BATT['z'] + TIE_DZ):
            slots.append((x, z - h, z + h, TIE_W))
    return circles, slots


def feature_tools(y0, y1, inside=None):
    circles, slots = chassis_features()
    ok = inside or (lambda x, z, r: True)
    t = [cyl_y(d, x, z, y0, y1) for x, z, d in circles if ok(x, z, d / 2)]
    t += [slot_zdir(cx, za, zb, w, y0, y1) for cx, za, zb, w in slots if ok(cx, (za + zb) / 2, w / 2 + abs(zb - za) / 2)]
    return t


# ---------- 06/07 底盘（两半） ----------
def chassis_half(front):
    y0, y1 = CHASSIS_Y, TOP
    hw, hl = PLATE_W / 2, PLATE_L / 2
    za, zb = (0.0, hl) if front else (-hl, 0.0)
    rz = (0.0, 118.0) if front else (-140.0, 0.0)          # 加强筋避开定向轮螺母和后轮总成
    s = fuse_all(cbox(-hw, hw, y0, y1, za, zb), [
        cbox(hw - RIB_W, hw, y1 - 0.5, y1 + RIB_H, rz[0], rz[1]),
        cbox(-hw, -hw + RIB_W, y1 - 0.5, y1 + RIB_H, rz[0], rz[1])])
    inside = lambda x, z, r: za - r - 1 < z < zb + r + 1
    tools = feature_tools(y0 - 1, y1 + 1, inside)
    tools += [cyl_y(M3_FREE, x, z, y0 - 1, y1 + 1) for x, z in SPLICE_HOLES]
    tools += [cyl_y(3.2, x, z, y0 - 1, y0 + 3) for x, z in SPLICE_PEGS]       # 拼接板定位销孔（盲孔，从底面开）
    if not front:
        sx, sz, sd = SWITCH_POCKET
        tools.append(cbox(SWITCH[0] - sx / 2, SWITCH[0] + sx / 2, y0 - 1, y0 + sd, SWITCH[1] - sz / 2, SWITCH[1] + sz / 2))
        tools.append(cbox(NOTCH_X0, NOTCH_X1, y0 - 1, y1 + 1, -hl - 1, -hl + NOTCH_L))
    return cut_all(s, tools)


# ---------- 08 底盘拼接板 ----------
def splice_plate():
    S = SPLICE
    y1 = CHASSIS_Y
    y0 = y1 - S['t']
    s = fuse_all(cbox(-S['x'], S['x'], y0, y1, -S['z'], S['z']), [cyl_y(2.9, x, z, y1 - 0.5, y1 + 2.5) for x, z in SPLICE_PEGS])
    tools = [cyl_y(M3_FREE, x, z, y0 - 1, y1 + 1) for x, z in SPLICE_HOLES]
    # 底盘上落在拼接板范围里的孔，拼接板上也开（洞洞板托架后面两颗螺丝要穿过来）
    tools += feature_tools(y0 - 1, y1 + 1, lambda x, z, r: abs(x) - r < S['x'] and abs(z) - r < S['z'])
    return cut_all(s, tools)


# ---------- 09 洞洞板托架：7 × 9 cm 板放进槽里，四边搭在 3 mm 宽的托边上，背面悬空 6 mm ----------
def pb_frame():
    zc = PB['z']
    body = fuse_all(cbox(-OX, OX, TOP, PB_YT, zc - OZ, zc + OZ),
                    [cyl_y(CLIP_W, x, z, TOP, PB_YT) for x, z, _ in PB_CLIPS])               # 压片螺丝座
    tools = [cbox(-PX, PX, PB_Y, PB_YT + 1, zc - PZ, zc + PZ),                                 # 放板子的槽
             cbox(-IX, IX, TOP - 1, PB_YT + 1, zc - IZ, zc + IZ)]                              # 中间镂空
    tools += [cyl_y(M3_TAP, x, z, TOP - 1, PB_Y - 0.6) for x, z in PB_MOUNT]                  # 底盘下面拧上来的螺丝
    tools += [cyl_y(M3_TAP, x, z, PB_YT - 7, PB_YT + 1) for x, z, _ in PB_CLIPS]              # 压片螺丝
    tools.append(cyl_y(2.5, (PX + OX) / 2, zc - (PZ + OZ) / 2, PB_YT - 0.8, PB_YT + 1))      # A1 角记号（小圆坑）
    return cut_all(body, tools)


# ---------- 10 洞洞板压片：拧松螺丝转开就能取板 ----------
def pb_clip(x, zs, d):
    tip = zs + d * (CLIP_REACH + PB['gap'] + 2.0 - CLIP_W / 2)
    s = slot_zdir(x, zs, tip, CLIP_W, PB_YT, PB_YT + CLIP_T)
    return cut_all(s, [cyl_y(M3_FREE, x, zs, PB_YT - 1, PB_YT + CLIP_T + 1)])


# ---------- 买来的件（只用来做干涉检查，不打印） ----------
def reference_parts():
    r = []
    add = lambda n, g, s: r.append((n, g, s))
    for D in sorted({WHEEL_D, 45.0}):
        add('wheel_%d' % D, 'drive', cyl_x(D, AY, AXLE_Z, N20_X0 - 1 - WHEEL_W, N20_X0 - 1))
    add('motor', 'drive', cbox(XS, XS + N20_BODY, AY - N20_H / 2, AY + N20_H / 2, AXLE_Z - N20_W / 2, AXLE_Z + N20_W / 2))
    add('motor_shaft', 'drive', cyl_x(3.0, AY, AXLE_Z, XS - 10, XS))
    add('motor_bushing', 'drive', cyl_x(4.5, AY, AXLE_Z, XS - 1, XS))
    add('encoder', 'drive', cbox(XS + N20_BODY, XS + N20_BODY + ENC_L, AY - ENC_H / 2, AY + ENC_H / 2, AXLE_Z - ENC_H / 2, AXLE_Z + ENC_H / 2))
    add('battery_box', 'batt', cbox(BATT['x'] - BATT['w'] / 2, BATT['x'] + BATT['w'] / 2, TOP, TOP + BATT['h'],
                                    BATT['z'] - BATT['l'] / 2, BATT['z'] + BATT['l'] / 2))
    zc, e = PB['z'], 4.5
    add('perfboard', 'board', cbox(-PB['w'] / 2, PB['w'] / 2, PB_Y, PB_YT, zc - PB['l'] / 2, zc + PB['l'] / 2))
    add('board_parts_top', 'board', cbox(-PB['w'] / 2 + e, PB['w'] / 2 - e, PB_YT, PB_YT + 25, zc - PB['l'] / 2 + e, zc + PB['l'] / 2 - e))
    add('board_solder_bottom', 'board', cbox(-30.5, 30.5, PB_Y - 2.5, PB_Y, zc - 38.5, zc + 38.5))
    nut = lambda x, z, y0: cyl_y(6.4, x, z, y0, y0 + 2.4)
    for i, (x, z) in enumerate(SPLICE_HOLES):
        add('nut_splice_%d' % i, 'hw%d' % i, nut(x, z, TOP))
    add('nut_pivot_below', 'hw_p', nut(PIVOT[0], PIVOT[1], CHASSIS_Y - TRIM['t'] - 2.9))
    add('head_pivot_top', 'hw_p', cyl_y(5.6, PIVOT[0], PIVOT[1], TOP, TOP + 3))
    for dx in (-SLOT_LEN / 2 + M3_FREE / 2, SLOT_LEN / 2 - M3_FREE / 2):          # 长条孔螺丝在两头时都查一遍
        add('nut_slot_below_%+.0f' % dx, 'hw_s', nut(SLOT[0] + dx, SLOT[1], CHASSIS_Y - TRIM['t'] - 2.9))
    add('head_slot_top', 'hw_s', cyl_y(5.6, SLOT[0], SLOT[1], TOP, TOP + 3))
    for i, (x, z) in enumerate(PUSH_HOLES):
        add('head_push_%d' % i, 'hw_u%d' % i, cyl_y(5.6, x, z, TOP, TOP + 3))
    for i, (x, z) in enumerate(TRAY_HOLES):
        add('nut_tray_%d' % i, 'hw_t%d' % i, nut(x, z, CHASSIS_Y - 2.4))
    for i, (x, z) in enumerate(PB_MOUNT):
        y1 = CHASSIS_Y - (SPLICE['t'] if abs(z) < SPLICE['z'] else 0)
        add('head_frame_%d' % i, 'hw_f%d' % i, cyl_y(5.6, x, z, y1 - 3, y1))
    for sx in (-1, 1):
        a, b = CASTER_SLOT
        add('caster_nuts_%+d' % sx, 'cn%d' % sx, cbox(sx * CASTER_X - 3.2, sx * CASTER_X + 3.2, TOP, TOP + 2.4,
                                                       CASTER_Z - b - 3.2, CASTER_Z + b + 3.2))
        add('caster_%+d' % sx, 'cw%d' % sx, cbox(sx * CASTER_X - 10, sx * CASTER_X + 10, 0, CHASSIS_Y, CASTER_Z - 23, CASTER_Z + 23))
    sp = CHASSIS_Y + SWITCH_POCKET[2]
    add('switch_body', 'sw', cbox(SWITCH[0] - 4, SWITCH[0] + 4, sp - 10, sp, SWITCH[1] - 6.5, SWITCH[1] + 6.5))
    add('switch_lugs', 'sw', cbox(SWITCH[0] - 4, SWITCH[0] + 4, sp - 16, sp - 10, SWITCH[1] - 5, SWITCH[1] + 5))
    add('switch_top', 'sw', cyl_y(10.0, SWITCH[0], SWITCH[1], TOP, TOP + 12))
    add('push_screw', 'hw_ps', cyl_z(2.6, PUSH['sx'], PUSH_Y, PUSH['z0'] - 0.9, PUSH['z1'] + 6))
    add('push_screw_nut', 'hw_ps', cyl_z(6.4, PUSH['sx'], PUSH_Y, PUSH['z1'], PUSH['z1'] + 2.4))
    return r


# ---------- 激光切割用 DXF（3 mm 亚克力一整块底盘，俯视，车头朝上） ----------
def write_dxf(path):
    hw, hl, a, b = PLATE_W / 2, PLATE_L / 2, NOTCH_X0, NOTCH_X1
    pts = [(-hw, -hl), (a, -hl), (a, -hl + NOTCH_L), (b, -hl + NOTCH_L), (b, -hl), (hw, -hl), (hw, hl), (-hw, hl)]
    tx = lambda x, z: (-x, z)          # 俯视图：电机一侧在左
    L = ['0', 'SECTION', '2', 'ENTITIES']

    def line(a, b, layer):
        L.extend(['0', 'LINE', '8', layer, '10', '%.3f' % a[0], '20', '%.3f' % a[1], '30', '0',
                  '11', '%.3f' % b[0], '21', '%.3f' % b[1], '31', '0'])

    def arc(c, r, a0, a1):
        L.extend(['0', 'ARC', '8', 'HOLES', '10', '%.3f' % c[0], '20', '%.3f' % c[1], '30', '0',
                  '40', '%.3f' % r, '50', '%d' % a0, '51', '%d' % a1])

    for i in range(len(pts)):
        line(tx(*pts[i]), tx(*pts[(i + 1) % len(pts)]), 'OUTLINE')
    circles, slots = chassis_features()
    for x, z, d in circles:
        c = tx(x, z)
        L.extend(['0', 'CIRCLE', '8', 'HOLES', '10', '%.3f' % c[0], '20', '%.3f' % c[1], '30', '0', '40', '%.3f' % (d / 2)])
    for cx, za, zb, w in slots:        # 长条孔：两条直线 + 两段半圆
        X, r = tx(cx, 0)[0], w / 2
        z0, z1 = sorted((za, zb))
        for dx in (-r, r):
            line((X + dx, z0), (X + dx, z1), 'HOLES')
        arc((X, z1), r, 0, 180)
        arc((X, z0), r, 180, 360)
    L += ['0', 'ENDSEC', '0', 'EOF']
    with open(path, 'w', encoding='ascii') as f:
        f.write('\n'.join(L) + '\n')


def to_bed(shape, flip=False):
    s = shape.copy()
    if flip:
        s.rotate(V(0, 0, 0), V(1, 0, 0), 180)
    bb = s.BoundBox
    s.translate(V(-(bb.XMin + bb.XMax) / 2, -(bb.YMin + bb.YMax) / 2, -bb.ZMin))
    return s


def grid(shape, nx, ny, gap, flip=False):   # 同一个小零件摆几份在一个文件里
    base = to_bed(shape, flip)
    bb = base.BoundBox
    out = []
    for i in range(nx):
        for j in range(ny):
            c = base.copy()
            c.translate(V(i * (bb.XLength + gap), j * (bb.YLength + gap), 0))
            out.append(c)
    comp = Part.makeCompound(out)
    b2 = comp.BoundBox
    comp.translate(V(-(b2.XMin + b2.XMax) / 2, -(b2.YMin + b2.YMax) / 2, -b2.ZMin))
    return comp


def vol_common(a, b):
    if not a.BoundBox.intersect(b.BoundBox):
        return 0.0
    try:
        return a.common(b).Volume
    except Exception:
        return -1.0


# ============================ 生成 ============================
mod, push, tray = rear_module(), push_block(), load_tray()
shim1, shim2 = caster_shim(1.0, 1), caster_shim(2.0, 1)
rear, front, splice = chassis_half(False), chassis_half(True), splice_plate()
frame = pb_frame()
clips = [pb_clip(x, z, d) for x, z, d in PB_CLIPS]

ASSEMBLED = [('01_rear_drive_module', mod), ('02_trim_push_block', push), ('03_load_tray', tray),
             ('06_chassis_rear_half', rear), ('07_chassis_front_half', front), ('08_chassis_splice_plate', splice),
             ('09_perfboard_frame', frame)] + [('10_clip_%d' % i, c) for i, c in enumerate(clips)]
for name, s in ASSEMBLED + [('04_shim', shim1), ('05_shim', shim2)]:
    if not s.isValid() or len(s.Solids) != 1:
        raise RuntimeError('%s: valid=%s solids=%d' % (name, s.isValid(), len(s.Solids)))

PRINT = [   # 文件名, 打印朝向的形状, 实心体积 mm3, 估重系数（实心 → 实际打印，粗估）
    ('01_rear_drive_module', to_bed(mod, True), mod.Volume, 0.8),
    ('02_trim_push_block', to_bed(push, True), push.Volume, 0.85),
    ('03_load_tray', to_bed(tray), tray.Volume, 0.75),
    ('04_caster_shim_1mm_x2', grid(shim1, 1, 2, 5), 2 * shim1.Volume, 1.0),
    ('05_caster_shim_2mm_x2', grid(shim2, 1, 2, 5), 2 * shim2.Volume, 1.0),
    ('06_chassis_rear_half', to_bed(rear), rear.Volume, 0.6),
    ('07_chassis_front_half', to_bed(front), front.Volume, 0.6),
    ('08_chassis_splice_plate', to_bed(splice), splice.Volume, 0.75),
    ('09_perfboard_frame', to_bed(frame), frame.Volume, 0.75),
    ('10_perfboard_clips_x4', grid(clips[0], 2, 2, 4), 4 * clips[0].Volume, 1.0),
]

os.makedirs(OUT, exist_ok=True)
rep = ['== parts (print orientation) ==']
total = 0.0
for name, pr, vol, k in PRINT:
    pr.exportStep(os.path.join(OUT, name + '.step'))
    MeshPart.meshFromShape(Shape=pr, LinearDeflection=0.02, AngularDeflection=0.15, Relative=False).write(
        os.path.join(OUT, name + '.stl'))
    bb = pr.BoundBox
    g = vol / 1000 * 1.24 * k
    total += g
    rep.append('%-26s %6.1f x %6.1f x %5.1f mm  solid %6.2f cm3  ~%5.1f g  %s' % (
        name, bb.XLength, bb.YLength, bb.ZLength, vol / 1000, g, 'OK' if max(bb.XLength, bb.YLength) <= 175 else 'TOO BIG'))
rep.append('printed parts total ~%.0f g (PLA)' % total)

# ---------- 干涉检查：所有零件和买来的件按装车位置摆在一起 ----------
REFS = reference_parts()
items = [(n, 'print', s) for n, s in ASSEMBLED] + REFS
issues = []
for i in range(len(items)):
    for j in range(i + 1, len(items)):
        ni, gi, si = items[i]
        nj, gj, sj = items[j]
        if gi == gj and gi != 'print':
            continue
        v = vol_common(si, sj)
        if v > 0.01 or v < 0:
            issues.append('%s x %s : %.3f mm3' % (ni, nj, v))
# 微调 ±3°：后轮总成绕转轴转动后，不能碰到底盘
for ang in (-3.0, 3.0):
    moved = [('01_rear_drive_module', mod)] + [(n, s) for n, g, s in REFS if g == 'drive']
    for n, s in moved:
        m = s.copy()
        m.rotate(V(PIVOT[1], PIVOT[0], 0), V(0, 0, 1), ang)
        for on, o in (('06_chassis_rear_half', rear), ('08_chassis_splice_plate', splice), ('switch_body', REFS[[r[0] for r in REFS].index('switch_body')][2])):
            v = vol_common(m, o)
            if v > 0.01 or v < 0:
                issues.append('trim %+.0f deg: %s x %s : %.3f mm3' % (ang, n, on, v))
rep.append('')
rep.append('== interference check: %d pairs, %d issues ==' % (len(items) * (len(items) - 1) // 2, len(issues)))
rep += issues or ['none']

# 关键间隙
named = dict((n, s) for n, s in ASSEMBLED)
named.update(dict((n, s) for n, g, s in REFS))
rep.append('')
rep.append('== key clearances (mm) ==')
for a, b in [('wheel_43', '06_chassis_rear_half'), ('wheel_45', '06_chassis_rear_half'), ('wheel_43', '02_trim_push_block'),
             ('wheel_45', '02_trim_push_block'), ('wheel_43', '01_rear_drive_module'), ('encoder', '01_rear_drive_module'),
             ('encoder', 'nut_pivot_below'), ('encoder', 'nut_slot_below_-2'), ('encoder', 'nut_slot_below_+2'),
             ('battery_box', '09_perfboard_frame'), ('battery_box', '06_chassis_rear_half'), ('switch_body', '02_trim_push_block'),
             ('switch_top', 'battery_box'), ('board_parts_top', '10_clip_0'), ('board_solder_bottom', '09_perfboard_frame'),
             ('03_load_tray', '09_perfboard_frame'), ('03_load_tray', 'caster_nuts_+1'), ('nut_splice_0', '09_perfboard_frame'),
             ('nut_splice_0', 'battery_box'), ('push_screw_nut', 'switch_body')]:
    try:
        d = named[a].distToShape(named[b])[0]
        rep.append('%-22s <-> %-26s %6.2f' % (a, b, d))
    except Exception as ex:
        rep.append('%-22s <-> %-26s error %s' % (a, b, ex))

doc = App.newDocument('CarParts')
for name, shp in ASSEMBLED + [('04_caster_shim_1mm', shim1), ('05_caster_shim_2mm', shim2)]:
    doc.addObject('Part::Feature', 'P' + name).Shape = shp
for name, g, shp in REFS:
    doc.addObject('Part::Feature', 'REF_' + name.replace('+', 'p').replace('-', 'm')).Shape = shp
doc.recompute()
doc.saveAs(os.path.join(OUT, 'car_parts.FCStd'))
MeshPart.meshFromShape(Shape=Part.makeCompound([s for _, s in ASSEMBLED]), LinearDeflection=0.05,
                       AngularDeflection=0.3, Relative=False).write(os.path.join(OUT, 'assembly_preview.stl'))
AD = os.path.join(OUT, 'asm')                       # 按装车位置单独导出，给看图检查用
os.makedirs(AD, exist_ok=True)
for name, shp in ASSEMBLED + [(n, s) for n, g, s in REFS if n in (
        'wheel_43', 'motor', 'encoder', 'battery_box', 'perfboard', 'board_parts_top', 'switch_body', 'switch_top', 'caster_-1', 'caster_+1')]:
    MeshPart.meshFromShape(Shape=shp, LinearDeflection=0.05, AngularDeflection=0.3, Relative=False).write(
        os.path.join(AD, name.replace('+', 'p').replace('-', 'm') + '.stl'))
write_dxf(os.path.join(OUT, 'chassis_3mm_acrylic.dxf'))
with open(os.path.join(OUT, 'report.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(rep) + '\n')
print('ISSUES %d' % len(issues))
print('DONE ->', OUT)
