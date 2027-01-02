import { mount } from "nsh";
import { renderFollowingParityView } from "./FollowingDesktopDark";

export function FollowingDesktopLight() {
  return renderFollowingParityView("light", 960);
}

mount(FollowingDesktopLight);
