/**
 * Isolated Group C 1:1 parity harness against the REAL running Ptilo capture:
 * `flutter_latest/ptilo/desktop/tab-recommend.png` (top bar crop: 1740x72 @ 2x = 870x36dp).
 */

import { Canvas, mount, Text, View } from "nsh";

const TOP = {
  bg: "#11140E",
  badgeBack: "#1E4E4D",
  badgeFront: "#B0CC8C",
  badgeInk: "#1B3704",
  title: "#E2E3D8",
  activeBtn: "#3F4A34",
  activeIcon: "#DAE7C9",
  btn: "#282B24",
  icon: "#C4C8BA",
} as const;

function asymRR(
  cx: any,
  x: number,
  y: number,
  w: number,
  h: number,
  tl: number,
  tr: number,
  br: number,
  bl: number,
) {
  const maxR = Math.min(w, h) / 2;
  const rTL = Math.min(tl, maxR);
  const rTR = Math.min(tr, maxR);
  const rBR = Math.min(br, maxR);
  const rBL = Math.min(bl, maxR);
  cx.beginPath();
  cx.moveTo(x + rTL, y);
  cx.lineTo(x + w - rTR, y);
  cx.quadraticCurveTo(x + w, y, x + w, y + rTR);
  cx.lineTo(x + w, y + h - rBR);
  cx.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
  cx.lineTo(x + rBL, y + h);
  cx.quadraticCurveTo(x, y + h, x, y + h - rBL);
  cx.lineTo(x, y + rTL);
  cx.quadraticCurveTo(x, y, x + rTL, y);
  cx.closePath();
}

function TopBarRealParity() {
  return (
    <View
      class="w-[880px] h-[46px] items-center justify-center"
      style={{ backgroundColor: TOP.bg }}
    >
      <View class="w-[870px] h-[36px] relative" style={{ backgroundColor: TOP.bg }}>
        <Canvas
          style={{ width: 870, height: 36 }}
          draw={(cx, sz) => {
            cx.fillStyle = TOP.bg;
            cx.fillRect(0, 0, sz.width, sz.height);

            // 1. Left Overlap Badge (back teal circle + front 8-lobe sunny green + compass)
            cx.save();
            cx.fillStyle = TOP.badgeBack;
            cx.beginPath();
            cx.arc(10.8, 14.8, 6.8, 0, Math.PI * 2);
            cx.fill();

            // 8-lobe sunny polygon centered at (15.5, 18.8)
            const bx = 15.5, by = 18.8;
            cx.fillStyle = TOP.badgeFront;
            cx.beginPath();
            for (let i = 0; i <= 64; i++) {
              const a = (i / 64) * Math.PI * 2;
              const r = 7.4 + 0.9 * Math.cos(8 * a);
              const px = bx + Math.cos(a) * r;
              const py = by + Math.sin(a) * r;
              if (i === 0) cx.moveTo(px, py);
              else cx.lineTo(px, py);
            }
            cx.closePath();
            cx.fill();

            // Inner compass circle + diamond
            cx.fillStyle = TOP.badgeInk;
            cx.beginPath();
            cx.arc(bx, by, 3.8, 0, Math.PI * 2);
            cx.fill();
            cx.fillStyle = TOP.badgeFront;
            cx.beginPath();
            cx.moveTo(bx + 1.6, by - 1.6);
            cx.lineTo(bx + 0.5, by + 0.5);
            cx.lineTo(bx - 1.6, by + 1.6);
            cx.lineTo(bx - 0.5, by - 0.5);
            cx.closePath();
            cx.fill();
            cx.restore();

            // 2. Left 2-button ConnectedButtonGroup (y=2.5..32.5, h=30)
            // Button 1: active circle (x=66.5..98, w=31.5)
            asymRR(cx, 66.5, 2.5, 31.5, 30, 15, 15, 15, 15);
            cx.fillStyle = TOP.activeBtn;
            cx.fill();
            // Filled sparkle at (82.25, 17.5)
            cx.save();
            cx.fillStyle = TOP.activeIcon;
            const sx = 81.2, sy = 18.3;
            cx.beginPath();
            cx.moveTo(sx, sy - 4.4);
            cx.quadraticCurveTo(sx + 0.7, sy - 0.7, sx + 4.4, sy);
            cx.quadraticCurveTo(sx + 0.7, sy + 0.7, sx, sy + 4.4);
            cx.quadraticCurveTo(sx - 0.7, sy + 0.7, sx - 4.4, sy);
            cx.quadraticCurveTo(sx - 0.7, sy - 0.7, sx, sy - 4.4);
            cx.closePath();
            cx.fill();
            const tx = 85.4, ty = 14.2;
            cx.beginPath();
            cx.moveTo(tx, ty - 2.0);
            cx.quadraticCurveTo(tx + 0.35, ty - 0.35, tx + 2.0, ty);
            cx.quadraticCurveTo(tx + 0.35, ty + 0.35, tx, ty + 2.0);
            cx.quadraticCurveTo(tx - 0.35, ty + 0.35, tx - 2.0, ty);
            cx.quadraticCurveTo(tx - 0.35, ty - 0.35, tx, ty - 2.0);
            cx.closePath();
            cx.fill();
            cx.restore();

            // Button 2: tag icon (x=99.5..131, w=31.5)
            asymRR(cx, 99.5, 2.5, 31.5, 30, 4, 15, 15, 4);
            cx.fillStyle = TOP.btn;
            cx.fill();
            cx.save();
            cx.strokeStyle = TOP.icon;
            cx.lineWidth = 1.25;
            cx.lineCap = "round";
            cx.lineJoin = "round";
            const tcx = 115.25, tcy = 17.5;
            cx.beginPath();
            cx.moveTo(tcx - 4.8, tcy - 4.8);
            cx.lineTo(tcx - 0.5, tcy - 4.8);
            cx.lineTo(tcx + 4.8, tcy + 0.5);
            cx.lineTo(tcx + 0.5, tcy + 4.8);
            cx.lineTo(tcx - 4.8, tcy - 0.5);
            cx.closePath();
            cx.stroke();
            cx.fillStyle = TOP.icon;
            cx.beginPath();
            cx.arc(tcx - 2.4, tcy - 2.4, 0.9, 0, Math.PI * 2);
            cx.fill();
            cx.restore();

            // 3. Right 6-button ConnectedButtonGroup (y=2.5..32.5, h=30)
            const rightBtns: readonly [number, number, number, number, number, number][] = [
              [672.5, 31.5, 15, 4, 4, 15],
              [705.5, 31.5, 4, 4, 4, 4],
              [738.5, 31.5, 4, 4, 4, 4],
              [771.5, 31.5, 4, 4, 4, 4],
              [804.5, 31.5, 4, 4, 4, 4],
              [837.5, 30.0, 4, 15, 15, 4],
            ];
            for (const [bx0, bw, tl, tr, br, bl] of rightBtns) {
              asymRR(cx, bx0, 2.5, bw, 30, tl, tr, br, bl);
              cx.fillStyle = TOP.btn;
              cx.fill();
            }

            cx.strokeStyle = TOP.icon;
            cx.fillStyle = TOP.icon;
            cx.lineWidth = 1.2;
            cx.lineCap = "round";
            cx.lineJoin = "round";

            // Right btn 1: layout bars at x=688.25
            {
              const x = 688.25, y = 17.5;
              for (const dy of [-4.2, -1.4, 1.4, 4.2]) {
                asymRR(cx, x - 5.2, y + dy - 0.9, 10.4, 1.8, 0.9, 0.9, 0.9, 0.9);
                cx.stroke();
              }
            }
            // Right btn 2: 18+ square badge at x=721.25
            {
              const x = 721.25, y = 17.5;
              asymRR(cx, x - 5.6, y - 5.0, 11.2, 10.0, 2.2, 2.2, 2.2, 2.2);
              cx.stroke();
              cx.save();
              cx.font = '700 5.8px "PingFang SC", -apple-system, sans-serif';
              cx.textAlign = "center";
              cx.textBaseline = "middle";
              cx.fillText("18+", x, y + 0.4);
              cx.restore();
            }
            // Right btn 3: refresh arrow at x=754.25
            {
              const x = 754.25, y = 17.5;
              cx.beginPath();
              cx.arc(x, y, 4.8, 0.35, Math.PI * 1.85);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(x + 2.5, y - 4.8);
              cx.lineTo(x + 4.8, y - 2.2);
              cx.lineTo(x + 1.8, y - 2.0);
              cx.stroke();
            }
            // Right btn 4: filter funnel at x=787.25
            {
              const x = 787.25, y = 17.5;
              cx.beginPath();
              cx.moveTo(x - 5.0, y - 4.4);
              cx.lineTo(x + 5.0, y - 4.4);
              cx.lineTo(x + 1.4, y + 0.2);
              cx.lineTo(x + 1.4, y + 4.8);
              cx.lineTo(x - 1.4, y + 3.6);
              cx.lineTo(x - 1.4, y + 0.2);
              cx.closePath();
              cx.stroke();
            }
            // Right btn 5: search glass at x=820.25
            {
              const x = 820.25, y = 17.5;
              cx.beginPath();
              cx.arc(x - 1.0, y - 1.0, 4.2, 0, Math.PI * 2);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(x + 2.2, y + 2.2);
              cx.lineTo(x + 5.2, y + 5.2);
              cx.stroke();
            }
            // Right btn 6: moreCircle at x=852.5
            {
              const x = 852.5, y = 17.5;
              cx.beginPath();
              cx.arc(x, y, 5.4, 0, Math.PI * 2);
              cx.stroke();
              for (const dx of [-2.4, 0, 2.4]) {
                cx.beginPath();
                cx.arc(x + dx, y, 0.75, 0, Math.PI * 2);
                cx.fill();
              }
            }
          }}
        />

        {/* Title "推荐" positioned directly at x=27.5, y=10.5 */}
        <View class="absolute" style={{ left: 27.5, top: 10 }}>
          <Text
            class="text-[12px] font-extrabold leading-[16px]"
            style={{ color: TOP.title }}
          >
            推荐
          </Text>
        </View>
      </View>
    </View>
  );
}

mount(TopBarRealParity);
export default TopBarRealParity;
