import { mount } from "nsh";
import { createSettingsParityHarness } from "./SettingsParityHarness";

const MobileApp = createSettingsParityHarness(585, 1040);
export default MobileApp;
mount(MobileApp);
