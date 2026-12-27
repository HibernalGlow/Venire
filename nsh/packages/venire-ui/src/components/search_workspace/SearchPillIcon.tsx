import { Canvas } from "nsh";

// Icons used by PtiloSearchHeaderTogglePill in ptilo_search_board_widgets.dart.
export type SearchPillIconName = "category_outlined" | "timeline_rounded";

export function SearchPillIcon(props: {
  readonly name: SearchPillIconName;
  readonly size: number;
  readonly color: () => string;
}) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(context, size) => {
        const u = Math.min(size.width, size.height) / 24;
        context.lineWidth = 2 * u;
        context.strokeStyle = context.fillStyle = props.color();
        context.lineJoin = "round";
        if (props.name === "category_outlined") {
          context.beginPath();
          context.moveTo(12 * u, 3 * u);
          context.lineTo(8 * u, 10 * u);
          context.lineTo(16 * u, 10 * u);
          context.closePath();
          context.stroke();
          context.strokeRect(4 * u, 14 * u, 6 * u, 6 * u);
          context.beginPath();
          context.arc(17.5 * u, 17 * u, 3.5 * u, 0, Math.PI * 2);
          context.stroke();
        } else {
          const points = [[3, 17], [9, 11], [13, 15], [21, 7]];
          context.beginPath();
          context.moveTo(3 * u, 17 * u);
          for (const [x, y] of points) context.lineTo(x * u, y * u);
          context.stroke();
          for (const [x, y] of points) {
            context.beginPath();
            context.arc(x * u, y * u, 2 * u, 0, Math.PI * 2);
            context.fill();
          }
        }
      }}
    />
  );
}
