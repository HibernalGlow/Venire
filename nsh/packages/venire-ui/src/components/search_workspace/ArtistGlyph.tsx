import { Canvas } from "nsh";

export function ArtistGlyph(props: {
  name: "person" | "close";
  size: number;
  color: () => string;
}) {
  return <Canvas style={{ width: props.size, height: props.size }} draw={(ctx, size) => {
    const u = Math.min(size.width, size.height) / 24;
    ctx.fillStyle = ctx.strokeStyle = props.color();
    ctx.beginPath();
    if (props.name === "close") {
      ctx.lineWidth = 2 * u;
      ctx.moveTo(5 * u, 5 * u);
      ctx.lineTo(19 * u, 19 * u);
      ctx.moveTo(19 * u, 5 * u);
      ctx.lineTo(5 * u, 19 * u);
      ctx.stroke();
    } else {
      ctx.arc(12 * u, 8 * u, 4 * u, 0, 2 * Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4 * u, 20 * u);
      ctx.lineTo(4 * u, 18 * u);
      ctx.bezierCurveTo(4 * u, 12.5 * u, 20 * u, 12.5 * u, 20 * u, 18 * u);
      ctx.lineTo(20 * u, 20 * u);
      ctx.fill();
    }
  }} />;
}
