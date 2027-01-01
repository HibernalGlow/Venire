import { mount } from "nsh";
import { RossiBarsParity } from "./RossiBarsParity";
function BarsDesktopDark() {
  return <RossiBarsParity width={1280} height={800} appearance="dark" showThumbnailStrip />;
}
export default BarsDesktopDark;
mount(BarsDesktopDark);
