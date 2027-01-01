import { mount } from "nsh";
import { RossiBarsParity } from "./RossiBarsParity";
function BarsDesktopLight() {
  return <RossiBarsParity width={1280} height={800} appearance="light" showThumbnailStrip />;
}
export default BarsDesktopLight;
mount(BarsDesktopLight);
