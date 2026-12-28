import { mount } from "nsh";
import { ConnectedScene } from "./ConnectedScene";

export function AppMobile() {
  return <ConnectedScene compact availableWidth={252.5} initialSelected="home" />;
}

mount(AppMobile);
