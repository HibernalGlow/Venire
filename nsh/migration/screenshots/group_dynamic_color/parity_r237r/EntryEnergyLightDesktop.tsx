import { mount } from "nsh";
import { DynamicColorParity } from "./DynamicColorParity";

mount(() => <DynamicColorParity initialDark={false} compact={false} initialPreset="energy" />);
