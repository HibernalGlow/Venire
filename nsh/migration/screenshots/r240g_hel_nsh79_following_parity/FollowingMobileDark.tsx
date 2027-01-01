import { mount } from "nsh";
import { renderFollowingParityView } from "./FollowingDesktopDark";

export function FollowingMobileDark() {
  return renderFollowingParityView("dark", 390);
}

mount(FollowingMobileDark);
