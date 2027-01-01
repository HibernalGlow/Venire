import { mount } from "nsh";
import { RossiBarsParity } from "./RossiBarsParity";
function BarsPanelLayoutDark() {
  return <RossiBarsParity width={1280} height={800} appearance="dark" activePanel="layout" showThumbnailStrip />;
}
export default BarsPanelLayoutDark;
mount(BarsPanelLayoutDark);
