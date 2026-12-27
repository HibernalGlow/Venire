/**
 * Canvas icon adapter for Shaft Discover channels, metric pills, and empty/error states.
 * Independent Group C adapter matching `search_workspace/SearchPillIcon.tsx` conventions.
 */

import { Canvas } from "nsh";
import type { ShaftDiscoverIconName } from "./ptilo_shaft_rank_models";

export interface ShaftDiscoverIconProps {
  readonly name: ShaftDiscoverIconName;
  readonly size: number;
  readonly color: () => string;
}

export function ShaftDiscoverIcon(props: ShaftDiscoverIconProps) {
  return (
    <Canvas
      style={{ width: props.size, height: props.size }}
      draw={(ctx, size) => {
        const u = Math.min(size.width, size.height) / 24;
        const c = props.color();
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineWidth = 2 * u;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        switch (props.name) {
          case "emoji_events_rounded": {
            ctx.beginPath();
            ctx.moveTo(7 * u, 4 * u);
            ctx.lineTo(17 * u, 4 * u);
            ctx.lineTo(16 * u, 11 * u);
            ctx.arc(12 * u, 11 * u, 4 * u, 0, Math.PI, false);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(10.8 * u, 14.5 * u, 2.4 * u, 3.5 * u);
            ctx.fillRect(7.5 * u, 18 * u, 9 * u, 2.2 * u);
            break;
          }
          case "auto_graph_rounded":
          case "trending_up_rounded": {
            ctx.beginPath();
            ctx.moveTo(3.5 * u, 16.5 * u);
            ctx.lineTo(9.5 * u, 10.5 * u);
            ctx.lineTo(13.5 * u, 14.5 * u);
            ctx.lineTo(20.5 * u, 7.5 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15.5 * u, 7.5 * u);
            ctx.lineTo(20.5 * u, 7.5 * u);
            ctx.lineTo(20.5 * u, 12.5 * u);
            ctx.stroke();
            break;
          }
          case "favorite_rounded": {
            ctx.beginPath();
            ctx.moveTo(12 * u, 20 * u);
            ctx.bezierCurveTo(4 * u, 14.5 * u, 3 * u, 7.5 * u, 7.5 * u, 5.5 * u);
            ctx.bezierCurveTo(9.8 * u, 4.6 * u, 11.4 * u, 6.2 * u, 12 * u, 7.6 * u);
            ctx.bezierCurveTo(12.6 * u, 6.2 * u, 14.2 * u, 4.6 * u, 16.5 * u, 5.5 * u);
            ctx.bezierCurveTo(21 * u, 7.5 * u, 20 * u, 14.5 * u, 12 * u, 20 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "visibility_rounded": {
            ctx.beginPath();
            ctx.moveTo(2.5 * u, 12 * u);
            ctx.quadraticCurveTo(12 * u, 4.5 * u, 21.5 * u, 12 * u);
            ctx.quadraticCurveTo(12 * u, 19.5 * u, 2.5 * u, 12 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(12 * u, 12 * u, 3 * u, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case "collections_bookmark_rounded":
          case "auto_stories_outlined":
          case "menu_book_rounded": {
            ctx.strokeRect(5 * u, 4.5 * u, 14 * u, 15 * u);
            ctx.beginPath();
            ctx.moveTo(12 * u, 4.5 * u);
            ctx.lineTo(12 * u, 19.5 * u);
            ctx.stroke();
            break;
          }
          case "calendar_month_rounded": {
            ctx.strokeRect(4 * u, 6 * u, 16 * u, 14 * u);
            ctx.beginPath();
            ctx.moveTo(4 * u, 10 * u);
            ctx.lineTo(20 * u, 10 * u);
            ctx.moveTo(8 * u, 3.5 * u);
            ctx.lineTo(8 * u, 6.5 * u);
            ctx.moveTo(16 * u, 3.5 * u);
            ctx.lineTo(16 * u, 6.5 * u);
            ctx.stroke();
            break;
          }
          case "local_offer_rounded": {
            ctx.beginPath();
            ctx.moveTo(4 * u, 12 * u);
            ctx.lineTo(11.5 * u, 4.5 * u);
            ctx.lineTo(19.5 * u, 4.5 * u);
            ctx.lineTo(19.5 * u, 12.5 * u);
            ctx.lineTo(12 * u, 20 * u);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(15.5 * u, 8.5 * u, 1.5 * u, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case "wallpaper_rounded":
          case "photo_library_outlined": {
            ctx.strokeRect(4 * u, 5 * u, 16 * u, 14 * u);
            ctx.beginPath();
            ctx.moveTo(6.5 * u, 16 * u);
            ctx.lineTo(10.5 * u, 11.5 * u);
            ctx.lineTo(13.5 * u, 14.5 * u);
            ctx.lineTo(16 * u, 12 * u);
            ctx.lineTo(18 * u, 16 * u);
            ctx.stroke();
            break;
          }
          case "auto_awesome_rounded": {
            ctx.beginPath();
            ctx.moveTo(12 * u, 3.5 * u);
            ctx.lineTo(14.2 * u, 9.8 * u);
            ctx.lineTo(20.5 * u, 12 * u);
            ctx.lineTo(14.2 * u, 14.2 * u);
            ctx.lineTo(12 * u, 20.5 * u);
            ctx.lineTo(9.8 * u, 14.2 * u);
            ctx.lineTo(3.5 * u, 12 * u);
            ctx.lineTo(9.8 * u, 9.8 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "bolt_rounded": {
            ctx.beginPath();
            ctx.moveTo(13.5 * u, 3 * u);
            ctx.lineTo(6 * u, 13 * u);
            ctx.lineTo(11.5 * u, 13 * u);
            ctx.lineTo(10.5 * u, 21 * u);
            ctx.lineTo(18 * u, 11 * u);
            ctx.lineTo(12.5 * u, 11 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "local_fire_department_rounded": {
            ctx.beginPath();
            ctx.moveTo(12 * u, 3.5 * u);
            ctx.quadraticCurveTo(19 * u, 9.5 * u, 17.5 * u, 16 * u);
            ctx.quadraticCurveTo(15.5 * u, 20.5 * u, 12 * u, 20.5 * u);
            ctx.quadraticCurveTo(8.5 * u, 20.5 * u, 6.5 * u, 16 * u);
            ctx.quadraticCurveTo(5 * u, 9.5 * u, 12 * u, 3.5 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "verified_user_rounded": {
            ctx.beginPath();
            ctx.moveTo(12 * u, 3.5 * u);
            ctx.lineTo(19 * u, 6.5 * u);
            ctx.lineTo(18 * u, 13.5 * u);
            ctx.quadraticCurveTo(16 * u, 18.5 * u, 12 * u, 20.5 * u);
            ctx.quadraticCurveTo(8 * u, 18.5 * u, 6 * u, 13.5 * u);
            ctx.lineTo(5 * u, 6.5 * u);
            ctx.closePath();
            ctx.stroke();
            break;
          }
          case "animation_rounded": {
            ctx.beginPath();
            ctx.arc(8.5 * u, 12 * u, 4 * u, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(15.5 * u, 12 * u, 4 * u, 0, Math.PI * 2);
            ctx.stroke();
            break;
          }
          case "layers_outlined": {
            ctx.beginPath();
            ctx.moveTo(12 * u, 4.5 * u);
            ctx.lineTo(20 * u, 9 * u);
            ctx.lineTo(12 * u, 13.5 * u);
            ctx.lineTo(4 * u, 9 * u);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(4 * u, 13.5 * u);
            ctx.lineTo(12 * u, 18 * u);
            ctx.lineTo(20 * u, 13.5 * u);
            ctx.stroke();
            break;
          }
          case "person_rounded": {
            ctx.beginPath();
            ctx.arc(12 * u, 8.2 * u, 3.6 * u, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(5.5 * u, 19 * u);
            ctx.quadraticCurveTo(5.5 * u, 13.8 * u, 12 * u, 13.8 * u);
            ctx.quadraticCurveTo(18.5 * u, 13.8 * u, 18.5 * u, 19 * u);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case "cloud_off_rounded": {
            ctx.beginPath();
            ctx.moveTo(6.8 * u, 17.5 * u);
            ctx.lineTo(17.2 * u, 17.5 * u);
            ctx.quadraticCurveTo(20.5 * u, 17.5 * u, 20.5 * u, 14.3 * u);
            ctx.quadraticCurveTo(20.5 * u, 11.4 * u, 17.6 * u, 11.0 * u);
            ctx.quadraticCurveTo(16.7 * u, 6.5 * u, 12.2 * u, 6.5 * u);
            ctx.quadraticCurveTo(9.8 * u, 6.5 * u, 8.2 * u, 8.1 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(6.8 * u, 17.5 * u);
            ctx.quadraticCurveTo(3.5 * u, 17.5 * u, 3.5 * u, 14.2 * u);
            ctx.quadraticCurveTo(3.5 * u, 11.6 * u, 6.0 * u, 11.1 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(4 * u, 4 * u);
            ctx.lineTo(20 * u, 20 * u);
            ctx.stroke();
            break;
          }
        }
      }}
    />
  );
}
