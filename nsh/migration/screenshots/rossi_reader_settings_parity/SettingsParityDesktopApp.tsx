import { mount } from "nsh";
import { createSettingsParityHarness } from "./SettingsParityHarness";

const DesktopApp = createSettingsParityHarness(1280, 800);
export default DesktopApp;
mount(DesktopApp);
