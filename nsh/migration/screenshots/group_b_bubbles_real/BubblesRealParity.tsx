/**
 * Isolated Group B 1:1 parity harness against the REAL running Ptilo capture:
 * `flutter_latest/ptilo/desktop/tab-recommend.png` (left rail crop: 140x1208 @ 2x = 70x604dp).
 *
 * Faithful to local `~/.Freya` real defaults (`material_3_expressive` / `ptiloSage` dark,
 * `sidebarExpanded = false`, `dockTabOrder = [recommend, discover, following, search, me, settings]`,
 * bottom embedded bubble capsule + sliders customize + sidebar toggle).
 */

import { Canvas, Image, mount, View } from "nsh";

const RAIL = {
  bg: "#1E211A",
  contentBg: "#11140E",
  logoBg: "#222B20",
  activeBg: "#2E3129",
  activeBlob: "#49533E",
  activeIndicator: "#B4D88C",
  activeIcon: "#E2E3D9",
  icon: "#C4C8BA",
  divider: "#33362E",
  capsuleBg: "#282B24",
  capsuleBorder: "#3A3E35",
} as const;

function rr(
  cx: any,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  cx.beginPath();
  cx.moveTo(x + rad, y);
  cx.lineTo(x + w - rad, y);
  cx.quadraticCurveTo(x + w, y, x + w, y + rad);
  cx.lineTo(x + w, y + h - rad);
  cx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  cx.lineTo(x + rad, y + h);
  cx.quadraticCurveTo(x, y + h, x, y + h - rad);
  cx.lineTo(x, y + rad);
  cx.quadraticCurveTo(x, y, x + rad, y);
  cx.closePath();
}

function RealLeftRailCanvas() {
  return (
    <View class="w-[80px] h-[614px] items-center justify-center" style={{ backgroundColor: RAIL.bg }}>
    <View class="w-[70px] h-[604px] relative" style={{ backgroundColor: RAIL.bg }}>
      <Canvas
        style={{ width: 70, height: 604 }}
        draw={(cx, sz) => {
          const w = sz.width;
          const h = sz.height;

          // 1. Rail base fill
          cx.fillStyle = RAIL.bg;
          cx.fillRect(0, 0, w, h);

          // 2. Right main content surface (#11140E) with rounded left corners
          cx.save();
          cx.fillStyle = RAIL.contentBg;
          cx.beginPath();
          cx.moveTo(w, 1.5);
          cx.lineTo(58.5 + 16, 1.5);
          cx.quadraticCurveTo(58.5, 1.5, 58.5, 1.5 + 16);
          cx.lineTo(58.5, 595.5 - 16);
          cx.quadraticCurveTo(58.5, 595.5, 58.5 + 16, 595.5);
          cx.lineTo(w, 595.5);
          cx.closePath();
          cx.fill();
          cx.restore();

          // 3. Top Ptilo 'P' emblem (x=9..49.5, y=30..66, w=40.5, h=36)
          cx.save();
          rr(cx, 9, 30, 40.5, 36, 11);
          cx.fillStyle = RAIL.logoBg;
          cx.fill();
          cx.strokeStyle = RAIL.activeIcon;
          cx.lineWidth = 1.6;
          cx.lineCap = "round";
          cx.lineJoin = "round";
          cx.beginPath();
          cx.moveTo(26.4, 41.4);
          cx.lineTo(26.4, 54.8);
          cx.stroke();
          cx.beginPath();
          cx.moveTo(24.7, 42.5);
          cx.lineTo(26.4, 41.4);
          cx.stroke();
          cx.beginPath();
          cx.arc(30.6, 45.6, 4.3, -Math.PI * 0.72, Math.PI * 0.72);
          cx.stroke();
          cx.restore();

          // 4. Active nav item: 推荐 (x=9..49.5, y=72..102, w=40.5, h=30)
          cx.save();
          rr(cx, 9, 72, 40.5, 30, 10);
          cx.fillStyle = RAIL.activeBg;
          cx.fill();
          cx.clip();
          cx.fillStyle = RAIL.activeBlob;
          cx.beginPath();
          cx.ellipse(42.8, 91.2, 15.2, 14.2, -0.35, 0, Math.PI * 2);
          cx.fill();
          cx.restore();

          // Active left vertical pill indicator (x=9..11.2, y=81..93)
          cx.save();
          rr(cx, 9, 81, 2.2, 12, 1.1);
          cx.fillStyle = RAIL.activeIndicator;
          cx.fill();
          cx.restore();

          // Filled sparkle icon centered at (29.25, 87)
          cx.save();
          cx.fillStyle = RAIL.activeIcon;
          const sx = 27.9, sy = 88.0;
          cx.beginPath();
          cx.moveTo(sx, sy - 5.8);
          cx.quadraticCurveTo(sx + 0.9, sy - 0.9, sx + 5.8, sy);
          cx.quadraticCurveTo(sx + 0.9, sy + 0.9, sx, sy + 5.8);
          cx.quadraticCurveTo(sx - 0.9, sy + 0.9, sx - 5.8, sy);
          cx.quadraticCurveTo(sx - 0.9, sy - 0.9, sx, sy - 5.8);
          cx.closePath();
          cx.fill();
          const tx = 33.4, ty = 82.8;
          cx.beginPath();
          cx.moveTo(tx, ty - 2.4);
          cx.quadraticCurveTo(tx + 0.4, ty - 0.4, tx + 2.4, ty);
          cx.quadraticCurveTo(tx + 0.4, ty + 0.4, tx, ty + 2.4);
          cx.quadraticCurveTo(tx - 0.4, ty + 0.4, tx - 2.4, ty);
          cx.quadraticCurveTo(tx - 0.4, ty - 0.4, tx, ty - 2.4);
          cx.closePath();
          cx.fill();
          cx.restore();

          const icx = 29.25;
          cx.strokeStyle = RAIL.icon;
          cx.lineWidth = 1.35;
          cx.lineCap = "round";
          cx.lineJoin = "round";

          // 5. Discover (gridView) at y=120
          {
            const cy = 120;
            const b = 5.0, g = 2.4, r = 1.4;
            const x0 = icx - b - g / 2, x1 = icx + g / 2;
            const y0 = cy - b - g / 2, y1 = cy + g / 2;
            for (const [bx, by] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
              rr(cx, bx, by, b, b, r);
              cx.stroke();
            }
          }

          // 6. Following (two stacked horizontal capsules) at y=153
          {
            const cy = 153;
            rr(cx, icx - 5.8, cy - 5.2, 11.6, 4.1, 1.9);
            cx.stroke();
            rr(cx, icx - 5.8, cy + 1.1, 11.6, 4.1, 1.9);
            cx.stroke();
          }

          // 7. Search at y=186
          {
            const cy = 186;
            cx.beginPath();
            cx.arc(icx - 1.2, cy - 1.2, 5.1, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(icx + 2.5, cy + 2.5);
            cx.lineTo(icx + 6.3, cy + 6.3);
            cx.stroke();
          }

          // 8. Account (Me) at y=219
          {
            const cy = 219;
            cx.beginPath();
            cx.arc(icx, cy, 6.7, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(icx, cy - 1.6, 2.0, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(icx - 4.1, cy + 4.3);
            cx.quadraticCurveTo(icx, cy + 1.2, icx + 4.1, cy + 4.3);
            cx.stroke();
          }

          // 9. Settings (smooth 6-lobe gear) at y=252
          {
            const cy = 252;
            cx.beginPath();
            cx.arc(icx, cy, 2.4, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            const steps = 48;
            for (let i = 0; i <= steps; i++) {
              const a = (i / steps) * Math.PI * 2;
              const rad = 5.7 + 1.25 * Math.cos(6 * a);
              const px = icx + Math.cos(a) * rad;
              const py = cy + Math.sin(a) * rad;
              if (i === 0) cx.moveTo(px, py);
              else cx.lineTo(px, py);
            }
            cx.closePath();
            cx.stroke();
          }

          // 10. Bottom hairline divider at y=479 (x=5..54)
          cx.fillStyle = RAIL.divider;
          cx.fillRect(5, 479, 49, 0.5);

          // 11. Bottom embedded bubble capsule (x=10.5..48, y=483..526.5, w=37.5, h=43.5)
          cx.save();
          rr(cx, 10.5, 483, 37.5, 43.5, 18.75);
          cx.fillStyle = RAIL.capsuleBg;
          cx.fill();
          cx.strokeStyle = RAIL.capsuleBorder;
          cx.lineWidth = 0.5;
          cx.stroke();
          cx.restore();

          // 12. Sliders / customize icon at y=546 (x=21.5..37)
          {
            const cy = 546;
            cx.strokeStyle = RAIL.icon;
            cx.lineWidth = 1.35;
            const rows: readonly [number, number][] = [
              [cy - 4.5, icx + 2.3],
              [cy, icx - 2.3],
              [cy + 4.5, icx + 2.3],
            ];
            for (const [ry, kx] of rows) {
              cx.beginPath();
              cx.moveTo(icx - 6.4, ry);
              cx.lineTo(kx - 2.0, ry);
              cx.moveTo(kx + 2.0, ry);
              cx.lineTo(icx + 6.4, ry);
              cx.stroke();
              cx.beginPath();
              cx.arc(kx, ry, 1.9, 0, Math.PI * 2);
              cx.stroke();
            }
          }

          // 13. Sidebar toggle icon at y=585 (x=21.5..37, h=13)
          {
            const cy = 585;
            rr(cx, icx - 6.6, cy - 5.4, 13.2, 10.8, 2.6);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(icx - 2.0, cy - 5.4);
            cx.lineTo(icx - 2.0, cy + 5.4);
            cx.stroke();
            cx.fillStyle = RAIL.icon;
            for (const dy of [-2.2, 0, 2.2]) {
              cx.beginPath();
              cx.arc(icx - 4.3, cy + dy, 0.7, 0, Math.PI * 2);
              cx.fill();
            }
          }
        }}
      />

      {/* Exact 25x25dp inner avatar image centered at (31, 502.5) -> outer 27x27 with 1dp border */}
      <View
        class="absolute overflow-hidden"
        style={{
          left: 17.5,
          top: 488.5,
          width: 27,
          height: 27,
          borderRadius: 13.5,
          borderWidth: 1,
          borderColor: "#11140E",
        }}
      >
        <Image
          src="file:///Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_b_bubbles_real/assets/real_bubble_avatar.png"
          class="w-full h-full object-cover"
        />
      </View>
    </View>
    </View>
  );
}

mount(RealLeftRailCanvas);
