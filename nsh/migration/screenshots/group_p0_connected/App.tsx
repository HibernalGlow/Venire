import { mount } from "nsh";
import { ConnectedScene } from "./ConnectedScene";

export function App() {
  return <ConnectedScene availableWidth={920} />;
}

mount(App);
