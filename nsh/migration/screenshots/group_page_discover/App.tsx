import { mount } from "nsh";
import { DiscoverHarness } from "./DiscoverHarness";

export function App() {
  return <DiscoverHarness width={1920} isDark={true} />;
}

mount(App);
