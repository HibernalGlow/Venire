import { mount } from "nsh";
import { SettingsHarness } from "./src/WidgetSettingsFixture";

mount(() => <SettingsHarness capture fromHome withShell />);
