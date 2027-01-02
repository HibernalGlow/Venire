import { mount } from "nsh";
import { ThemeProvider } from "nsh-m3";
import { VenireExpressiveThemeProvider } from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import { Nsh94StageInner } from "./Nsh94StageInner";

export default function Nsh94MobileApp() {
  return (
    <ThemeProvider appearance="dark">
      <VenireExpressiveThemeProvider preset="ptiloSage" appearanceOverride="dark">
        <Nsh94StageInner mobile />
      </VenireExpressiveThemeProvider>
    </ThemeProvider>
  );
}

mount(Nsh94MobileApp);
